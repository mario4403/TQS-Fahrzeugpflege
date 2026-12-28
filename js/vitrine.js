/* vitrine.js – Design „Vitrine“ (data-skin="vitrine"): Die Fahrzeuge stehen wie Modellautos in einem Sammlerschrank.
   Jedes Fahrzeug hat ein Fach mit großem Bild und einem Schild darunter. Die Rückwand zeigt die Lage:
   rot = überfällig, gelb = diese Woche, grau = im Plan. Farbe haben sonst nur die Autos. Aussehen: css/vitrine.css */
/* ---------- Fach mit Aufgaben (Startseite, Rundgang, Kalender) ---------- */
function rowV(v,tl,o){o=o||{};const sp=o.spot!==undefined?o.spot:place(v);
 return`<article class="vk st-${tSt(tl)}${o.big?' big':''}"><div class="vk-o" onclick="openVeh('${v.fin}')"><div class="vk-w">${carSVG(v)}${sp?`<span class="vk-p">${E(sp)}</span>`:''}</div><div class="vk-l"><button class="vt-b" title="Fahrzeug öffnen">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div></div></div>${tasksH(v,tl,o)}</article>`}

/* ---------- Startseite ---------- */
function dashV({T,a,op,bl,pr,late,nxA,glA,dstr}){if(!a.length)return headD('Willkommen',dstr)+firstVeh();
 const nv=glA.length,td=op.filter(t=>t.due===T).length,wide=innerWidth>=2000,max=S.selMode?999:wide?13:7,mw=S.selMode?999:wide?16:innerWidth>760?10:6,gl=glA.slice(0,max),wk=nxA.filter(t=>dayDiff(t.due,T)<=7),W=byVeh(wk.length?wk:nxA.slice(0,4));
 return`${headD(nv?`${pl(nv,'Fahrzeug ist','Fahrzeuge sind')} überfällig`:td?`${pl(td,'Maßnahme','Maßnahmen')} heute fällig`:'Alles im Plan',dstr,nv||td)}
 <div class="bst">${stockL(a,bl,pr).map(([l,n,go,w])=>`<button class="${n?'':'z'}${w&&n?' w':''}" onclick="${go}"><b class="num">${n}</b><span>${l}</span></button>`).join('')}</div>
 ${gl.length?`<section class="panel wl"><div class="ph"><h3>Überfällig</h3>${selB()}${nv>gl.length?`<button class="btn sm" onclick="S.tourR='due';S.tourL='';go('tour')">Alle ${nv} Fahrzeuge</button>`:''}</div>${gl.map(([f,l],i)=>rowV(veh(f),l,{max:2,big:!i&&!S.selMode})).join('')}</section>`:`<section class="panel wl-ok">${IC.check}<div><b>Nichts überfällig</b><span class="muted">${nxA.length?`Als Nächstes: ${E(nxA[0].title)}, ${dueLbl(nxA[0].due)[1]}`:'Keine offenen Maßnahmen'}</span></div></section>`}
 ${W.length?`<section class="panel wl"><div class="ph"><h3>${wk.length?'Diese Woche':'Als Nächstes'}</h3><button class="btn sm" onclick="go('cal')">Kalender</button>${W.length>mw&&wk.length?`<button class="btn sm" onclick="S.tourR='week';S.tourL='';go('tour')">Alle ${W.length} Fahrzeuge</button>`:''}</div>${W.slice(0,mw).map(([f,l])=>rowV(veh(f),l,{max:2})).join('')}</section>`:''}${pkDash()}`}

/* ---------- Fahrzeuge: alle Fächer ---------- */
function fleetV(l,NT){const X=hIdx(),L=hOrder(l,X);if(!L.length)return`<p class="empty">${noVeh()}</p>`;
 return`${lBar(l)}<div class="vfg">${L.map(v=>{const s=vSt(v,X);return`<article class="vk cl st-${s.k}" onclick="openVeh('${v.fin}')"><div class="vk-w">${carSVG(v)}<span class="vk-p">${E(place(v))||'kein Platz'}</span>${NT[v.fin]?noteTag(v.fin,NT[v.fin]):''}</div>
 <div class="vk-l"><button class="fn-b">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div></div>
 <div class="vk-s"><b>${s.l}</b><span>${s.t?E(s.t.title):'&nbsp;'}</span></div><div class="vk-i">${voltCell(v,X.RB[v.fin])}${flagsH(v)}</div></article>`}).join('')}</div>`}

/* ---------- Fahrzeugakte: ein großes Fach, daneben das Schild ---------- */
function vdetV(v,{op,rs,tabH,body,more}){const x=recX(v,{op,rs});
 return`${vtopH(v,more)}<section class="vs st-${x.k}"><div class="vs-w">${carSVG(v)}</div><div class="vs-l"><h2>${nameH(v)}${vrole(v)}</h2><p>${[x.sub,...x.tags].filter(Boolean).join(', ')}</p>${dlH('fx',factsL(v,x))}</div></section>
 ${nextH(x)}${missH(v,x.ms)}<div class="acts rh">${chgToggle(v)}${v.used?'':handToggle(v)}</div><div class="rec"><div class="tabs" role="tablist">${tabH}</div><div class="rec-b">${body}</div></div>`}

SK.vitrine={nav:navL,navFix:navFixN,row:rowV,dash:dashV,fleet:fleetV,vdet:vdetV,skel:()=>skelN('f'),login:()=>[['late','kombi','#c0281e'],['soon','suv','#1f5f9c'],['ok','kompakt','#e8e6df']].map(([k,b,c])=>`<div class="vk st-${k}"><div class="vk-w">${carSVG({brand:'',model:'',body:b,colorHex:c})}</div></div>`).join(''),meta:()=>'#3d1b3a',width:()=>(innerWidth>760)+'|'+(innerWidth>=2000),
 chartW:h=>{const W=innerWidth,a=Math.min(1100,W-(W>760?176:32));return Math.round(h?(a-40)/2:a)},
 /* Erledigt: Das Licht im Fach geht aus */
 outKf:[{opacity:1},{opacity:1,offset:.35},{opacity:0}]};
