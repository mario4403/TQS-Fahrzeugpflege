/* armatur.js – Design „Armaturenbrett“ (data-skin="armatur"): lackiertes Blech, runde Instrumente, Drucktasten.
   Die Rundinstrumente zeigen, wie viel zu tun ist. Jedes Fahrzeug hat eine Tankuhr: voll = noch viel Zeit bis zur
   nächsten Maßnahme, leer = überfällig. Aussehen: css/armatur.css */
/* Rundinstrument. o: v Wert, min, max, red [von,bis] roter Bereich, t Text in der Mitte, u Einheit */
function dial(o){const A=x=>-120+240*(Math.min(o.max,Math.max(o.min,x))-o.min)/(o.max-o.min),P=(a,r)=>{const w=(a-90)*Math.PI/180;return[(100+r*Math.cos(w)).toFixed(1),(100+r*Math.sin(w)).toFixed(1)]},n=o.n||10;
 let t='';for(let i=0;i<=n;i++){const a=-120+240*i/n,m=!(i%(o.m||2)),[x,y]=P(a,84),[p,q]=P(a,m?70:77);t+=`<path d="M${x} ${y}L${p} ${q}" class="${m?'mj':'mn'}"/>`;if(m){const[c,d]=P(a,55);t+=`<text class="nb" x="${c}" y="${+d+6}" text-anchor="middle">${o.e&&(!i||i===n)?'':(o.f||(z=>z))(o.min+(o.max-o.min)*i/n)}</text>`}}
 let z='';if(o.red){const[a,b]=o.red.map(A),[x,y]=P(a,84),[p,q]=P(b,84);if(b>a)z=`<path class="rz" d="M${x} ${y}A84 84 0 ${b-a>180?1:0} 1 ${p} ${q}"/>`}
 return`<svg class="dial" viewBox="0 0 200 200" aria-hidden="true"><circle class="rim" cx="100" cy="100" r="98"/><circle class="fc" cx="100" cy="100" r="92"/>${z}${t}${o.v==null?'':`<g transform="rotate(${A(o.v).toFixed(1)} 100 100)"><path class="nd" d="M97.500 108 99 28h2l1.500 80z"/></g><circle class="hb" cx="100" cy="100" r="8"/>`}<text class="tx${String(o.t).length>3?' lg':''}" x="100" y="${o.u?158:152}" text-anchor="middle">${o.t}</text>${o.u?`<text class="un" x="100" y="177" text-anchor="middle">${o.u}</text>`:''}</svg>`}
/* Tankuhr: Tage bis zur nächsten Maßnahme, sechs Wochen = voll */
const tank=d=>d==null?'<span class="tnk na" aria-hidden="true"></span>':`<span class="tnk" aria-hidden="true"><i style="left:${(d<0?5:14+Math.min(42,d)/42*82).toFixed(1)}%"></i></span>`;
const minD=l=>{const o=l.filter(t=>t.status!=='Erledigt');return o.length?Math.min(...o.map(t=>dayDiff(t.due,TD()))):42};

/* ---------- Zeile mit Aufgaben ---------- */
function rowA(v,tl,o){o=o||{};const sp=o.spot!==undefined?o.spot:place(v);
 return`<div class="aw st-${tSt(tl)}"><div class="vt-v" onclick="openVeh('${v.fin}')">${carSVG(v,'thumb')}<div class="vt-n"><button class="vt-b" title="Fahrzeug öffnen">${nameH(v)}</button>${vrole(v)}<div class="vt-s">${finP(v.fin)}${sp?`<span class="plz">${E(sp)}</span>`:''}</div></div></div><div class="vt-t">${tasksH(v,tl,o)}${tank(minD(tl))}</div></div>`}

/* ---------- Startseite ---------- */
function dashA({T,a,op,bl,pr,late,nxA,glA,dstr}){if(!a.length)return`<div class="ap">${headD('Willkommen',dstr)}</div>`+firstVeh();
 const nv=glA.length,td=op.filter(t=>t.due===T).length,max=S.selMode?999:6,wk=byVeh(nxA.filter(t=>dayDiff(t.due,T)<=7)),N=byVeh(nxA.slice(0,5)),mx=Math.max(10,Math.ceil(a.length/10)*10),
  D=(l,n,go,red)=>`<button class="ins" onclick="${go}">${dial({v:n,min:0,max:mx,n:10,m:mx>=100?5:2,t:n,red:red?[mx*.6,mx]:null})}<span>${l}</span></button>`,[lo,ho,ch,pb]=stockL(a,bl,pr);
 return`<div class="ap">${headD(nv?`${pl(nv,'Fahrzeug ist','Fahrzeuge sind')} überfällig`:td?`${pl(td,'Maßnahme','Maßnahmen')} heute fällig`:'Alles im Plan',dstr,nv||td)}
 <div class="inst">${D('Überfällig',nv,"S.tourR='due';S.tourL='';go('tour')",1)}${D('Diese Woche',wk.length,"S.tourR='week';S.tourL='';go('tour')")}${D('Batterie laden',lo[1],lo[2],1)}${D('Übergabe ausständig',ho[1],ho[2])}
 <div class="lmp">${[ch,pb].map(([l,n,go])=>`<button class="${n?'on':''}" onclick="${go}"><i></i>${l}<b class="num">${n}</b></button>`).join('')}</div></div></div>
 <div class="ax">${nv?`<section class="panel wl"><div class="ph"><h3>Jetzt dran</h3>${selB()}${nv>max?`<button class="btn sm" onclick="S.tourR='due';S.tourL='';go('tour')">Alle ${nv} Fahrzeuge</button>`:''}</div>${glA.slice(0,max).map(([f,l])=>rowA(veh(f),l,{max:2})).join('')}</section>`:`<section class="panel wl-ok">${IC.check}<div><b>Nichts überfällig</b><span class="muted">Alle Fahrzeuge sind im Plan.</span></div></section>`}
 <section class="panel wl"><div class="ph"><h3>Als Nächstes</h3><button class="btn sm" onclick="go('cal')">Kalender</button></div>${N.length?N.map(([f,l])=>rowA(veh(f),l,{max:2})).join(''):'<p class="empty">Keine Termine geplant.</p>'}</section></div>${pkDash()}`}

/* ---------- Fahrzeuge ---------- */
function fleetA(l,NT){const X=hIdx(),L=hOrder(l,X);if(!L.length)return`<p class="empty">${noVeh()}</p>`;
 return`${lBar(l)}<ul class="cg">${L.map(v=>{const s=vSt(v,X);return`<li class="cr cl st-${s.k}" onclick="openVeh('${v.fin}')">${carSVG(v,'thumb')}<div class="cr-n"><button class="fn-b">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div><div class="cr-i"><span class="plz">${E(place(v))||'kein Platz'}</span>${flagsH(v)}${NT[v.fin]?noteTag(v.fin,NT[v.fin]):''}</div></div>
 <div class="cr-t"><b>${s.l}</b><span>${s.t?E(s.t.title):''}</span>${tank(s.d)}</div><div class="cr-v">${voltCell(v,X.RB[v.fin])}</div></li>`}).join('')}</ul>`}

/* ---------- Fahrzeugakte: Fahrzeug am Blech, daneben seine Instrumente ---------- */
function vdetA(v,{op,rs,tabH,body,more}){const x=recX(v,{op,rs}),b=x.b12.length?x.b12[x.b12.length-1].v:null,thr=MEAS.b12.thr(),n1=z=>String(+z.toFixed(1)).replace('.',',');
 return`<div class="ap ap-v">${vtopH(v,more)}<div class="as"><div class="as-c">${carSVG(v)}</div><div class="as-n"><h2>${nameH(v)}${vrole(v)}</h2><p>${[x.sub,...x.tags].filter(Boolean).join(', ')}</p></div>
 <div class="inst"><div class="ins">${dial({v:x.nx?Math.max(0,x.d):null,min:0,max:42,n:12,m:4,red:[0,2],t:x.nx?Math.abs(x.d):'–',u:x.nx?'Tage':''})}<span>${!x.nx?'Nächste Pflege':x.d<0?'überfällig':'bis zur Pflege'}</span></div>
 <button class="ins" onclick="S.tab='batt';render()">${dial({v:b,min:11.5,max:13,n:15,m:5,f:n1,red:[11.5,thr],e:1,t:b==null?'–':String(b.toFixed(2)).replace('.',','),u:b==null?'keine Messung':'Volt'})}<span>12V-Batterie</span></button>
 <div class="ins odo"><div class="odz" aria-hidden="true">${String(Math.max(0,x.days||0)).padStart(4,'0').split('').map(z=>`<i>${z}</i>`).join('')}</div><span>${x.days==null?'Kein Eingangsdatum':`${pl(Math.max(0,x.days),'Tag','Tage')} bei uns`}</span></div></div></div>${dlH('fx',factsL(v,x).filter(f=>f[0]!=='12V-Batterie'))}</div>
 ${nextH(x)}${missH(v,x.ms)}<div class="acts rh">${chgToggle(v)}${v.used?'':handToggle(v)}</div><div class="rec"><div class="tabs" role="tablist">${tabH}</div><div class="rec-b">${body}</div></div>`}

SK.armatur={nav:navL,navFix:navFixN,row:rowA,dash:dashA,fleet:fleetA,vdet:vdetA,skel:skelN,login:()=>[{v:3,min:0,max:10,t:'',red:[6,10]},{v:7,min:0,max:10,t:''},{v:12.62,min:11.5,max:13,n:15,m:5,f:z=>String(+z.toFixed(1)).replace('.',','),t:'',red:[11.5,12.5]}].map(dial).join(''),meta:()=>getTheme()==='dark'||getTheme()==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches?'#1d3a37':'#86c9c1',width:()=>innerWidth>760?'1':'',
 chartW:h=>{const W=innerWidth,a=Math.min(1100,W-(W>760?96:32));return Math.round(h?(a-40)/2:a)},
 /* Erledigt: Der Zeiger springt auf voll, dann verschwindet die Zeile */
 outKf:[{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:.35},{opacity:0,transform:'scale(.98)'}]};
