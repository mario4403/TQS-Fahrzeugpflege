/* vitrine.js – Design „Vitrine“ (data-skin="vitrine"): Das Bild steht im Vordergrund, daran erkennt man das Auto sofort.
   Bildfeld im Format der gespeicherten Fotos (520 x 240), darunter eine schmale Linie für die Lage:
   rot = überfällig, gelb = in den nächsten 7 Tagen, grau = im Plan. Aussehen: css/vitrine.css */
/* Bildfeld: Foto oder Zeichnung; ohne Foto mit kleinem Kamera-Knopf */
const picV=(v,x)=>`<div class="vk-w${okPhoto(v.photo)?'':' dr'}">${carSVG(v)}${x||''}${okPhoto(v.photo)||S.selMode||!v.fin?'':`<button class="vk-c" onclick="event.stopPropagation();photoAdd('${v.fin}')" title="Foto hinzufügen" aria-label="Foto von ${E(v.brand)} ${E(v.model)} hinzufügen">${IC.camera}</button>`}</div>`;
/* Öffnet das Fahrzeug zum Bearbeiten gleich mit der Fotoauswahl; wer die Auswahl abbricht, ist wieder in der Liste */
function photoAdd(fin){vehModal(fin);const i=$('vph');if(!i)return;const c=()=>closeM();i.addEventListener('cancel',c,{once:true});i.addEventListener('change',()=>i.removeEventListener('cancel',c),{once:true});i.click()}
/* 12V-Spannung in der Liste: nur wenn gemessen; „lädt“ steht nur hier */
function voltV(v,rs){const x=rs&&rs.length?rs[rs.length-1].v:null,t=x==null?'':String(x.toFixed(2)).replace('.',',')+' V';if(v.chg)return`<span class="vk-v ok">${['lädt',t].filter(Boolean).join(', ')}</span>`;
 return t?`<span class="vk-v${x<MEAS.b12.thr()?' low':''}">${t}${x<MEAS.b12.thr()?', laden':''}</span>`:''}
/* ---------- Karte mit Aufgaben (Startseite, Rundgang, Kalender) ---------- */
function rowV(v,tl,o){o=o||{};const sp=o.spot!==undefined?o.spot:place(v);
 return`<article class="vk st-${tSt(tl)}${o.big?' big':''}"><div class="vk-o" onclick="openVeh('${v.fin}')">${picV(v)}<div class="vk-l"><button class="vt-b" title="Fahrzeug öffnen">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div>${sp?`<div class="vk-p">${E(sp)}</div>`:''}</div></div>${tasksH(v,tl,o)}</article>`}

/* ---------- Startseite ---------- */
function dashV({T,a,op,bl,pr,late,nxA,glA,dstr}){if(!a.length)return headD('Willkommen',dstr)+firstVeh();
 const nv=glA.length,td=op.filter(t=>t.due===T).length,wide=innerWidth>=2000,max=S.selMode?999:wide?13:7,mw=S.selMode?999:wide?16:innerWidth>760?10:6,gl=glA.slice(0,max),wk=nxA.filter(t=>dayDiff(t.due,T)<=7),W=byVeh(wk.length?wk:nxA.slice(0,4));
 return`${headD(nv?`${pl(nv,'Fahrzeug ist','Fahrzeuge sind')} überfällig`:td?`${pl(td,'Maßnahme','Maßnahmen')} heute fällig`:'Alles im Plan',dstr,nv||td)}
 <div class="bst">${stockL(a,bl,pr).map(([l,n,go,w])=>`<button class="${n?'':'z'}${w&&n?' w':''}" onclick="${go}"><b class="num">${n}</b><span>${l}</span></button>`).join('')}</div>
 ${gl.length?`<section class="panel wl"><div class="ph"><h3>Überfällig</h3>${selB()}${nv>gl.length?`<button class="btn sm" onclick="S.tourR='due';S.tourL='';go('tour')">Alle ${nv} Fahrzeuge</button>`:''}</div>${gl.map(([f,l],i)=>rowV(veh(f),l,{max:2,big:!i&&!S.selMode})).join('')}</section>`:`<section class="panel wl-ok">${IC.check}<div><b>Nichts überfällig</b><span class="muted">${nxA.length?`Als Nächstes: ${E(nxA[0].title)}, ${dueLbl(nxA[0].due)[1]}`:'Keine offenen Maßnahmen'}</span></div></section>`}
 ${W.length?`<section class="panel wl"><div class="ph"><h3>${wk.length?'Diese Woche':'Als Nächstes'}</h3><button class="btn sm" onclick="go('cal')">Kalender</button>${W.length>mw&&wk.length?`<button class="btn sm" onclick="S.tourR='week';S.tourL='';go('tour')">Alle ${W.length} Fahrzeuge</button>`:''}</div>${W.slice(0,mw).map(([f,l])=>rowV(veh(f),l,{max:2})).join('')}</section>`:''}${pkDash()}`}

/* ---------- Fahrzeuge: alle Karten ---------- */
const flagsV=v=>[!v.used&&v.hand==='open'?'Übergabe ausständig':'',S.site==='*'?E(siteOf(v)):''].filter(Boolean).map(t=>`<span class="flg">${t}</span>`).join('')+missTag(v);
function fleetV(l,NT){const X=hIdx(),L=hOrder(l,X);if(!L.length)return`<p class="empty">${noVeh()}</p>`;
 return`${lBar(l)}<div class="vfg">${L.map(v=>{const s=vSt(v,X),f=flagsV(v);return`<article class="vk cl st-${s.k}" onclick="openVeh('${v.fin}')">${picV(v,NT[v.fin]?noteTag(v.fin,NT[v.fin]):'')}
 <div class="vk-l"><button class="fn-b">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div></div>
 <div class="vk-s"><b>${s.l}</b><span>${s.t?E(s.t.title):'&nbsp;'}</span></div><div class="vk-i"><span>${E(place(v))||'kein Stellplatz'}</span>${voltV(v,X.RB[v.fin])}</div>${f?`<div class="vk-f">${f}</div>`:''}</article>`}).join('')}</div>`}

/* ---------- Fahrzeugakte: großes Bild, daneben die Eckdaten ---------- */
function vdetV(v,{op,rs,tabH,body,more}){const x=recX(v,{op,rs});
 return`${vtopH(v,more)}<section class="vs st-${x.k}">${picV(v).replace('class="vk-w','class="vs-w')}<div class="vs-l"><h2>${nameH(v)}${vrole(v)}</h2><p>${[x.sub,...x.tags].filter(Boolean).join(', ')}</p>${dlH('fx',factsL(v,x))}</div></section>
 ${nextH(x)}${missH(v,x.ms)}<div class="acts rh">${chgToggle(v)}${v.used?'':handToggle(v)}</div><div class="rec"><div class="tabs" role="tablist">${tabH}</div><div class="rec-b">${body}</div></div>`}

SK.vitrine={nav:navL,navFix:navFixN,row:rowV,dash:dashV,fleet:fleetV,vdet:vdetV,skel:()=>skelN('f'),login:()=>[['late','kombi','#c0281e'],['soon','suv','#1f5f9c'],['ok','kompakt','#e8e6df']].map(([k,b,c])=>`<div class="vk st-${k}"><div class="vk-w dr">${carSVG({brand:'',model:'',body:b,colorHex:c})}</div></div>`).join(''),meta:()=>'#3d1b3a',width:()=>(innerWidth>760)+'|'+(innerWidth>=2000),
 chartW:h=>{const W=innerWidth,a=Math.min(1100,W-(W>760?176:32));return Math.round(h?(a-40)/2:a)},
 /* Erledigt: Die Karte blendet aus */
 outKf:[{opacity:1},{opacity:1,offset:.35},{opacity:0}]};
