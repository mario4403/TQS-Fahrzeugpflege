/* wegweiser.js – Design „Wegweiser“ (data-skin="wegweiser"): Die Seiten sind beschildert wie die Straße.
   Drei Zeichen, die jeder kennt: rotes Achteck = überfällig, gelbes Dreieck = diese Woche, grünes Schild = im Plan.
   Stellplätze sind Ortstafeln, Navigation und Fahrzeugkopf sind blaue Wegweiser. Aussehen: css/wegweiser.css */
/* Zeichen je Lage; n = Zahl im Schild */
const sgn=(k,n)=>`<svg class="sg sg-${k}" viewBox="0 0 48 48" aria-hidden="true">${k==='late'?`<path d="M15 2h18l13 13v18L33 46H15L2 33V15z"/><path class="w" d="M16.200 5h15.600L43 16.200v15.600L31.800 43H16.200L5 31.800V16.200z"/>`:k==='soon'?'<path d="M24 3.500 46.500 43a2 2 0 0 1-1.800 3H3.300a2 2 0 0 1-1.800-3z"/><path class="w" d="M24 9.500 42 41.500H6z"/>':k==='ok'?'<rect x="2" y="2" width="44" height="44" rx="5"/><rect class="w" x="5" y="5" width="38" height="38" rx="3"/>':'<rect x="2" y="2" width="44" height="44" rx="22"/>'}${n!==undefined?`<text x="24" y="${k==='soon'?39:32.500}" text-anchor="middle">${n}</text>`:k==='late'?'<path class="s" d="M12 20h24v8H12z"/>':k==='soon'?'<path class="s" d="M22 19h4l-.8 12h-2.400z"/><circle class="s" cx="24" cy="35.500" r="2.300"/>':k==='ok'?'<path class="c" d="m14 25 7 7 14-16"/>':'<path class="s" d="M14 21.500h20v5H14z"/>'}</svg>`;
const ort=p=>`<span class="ort">${p?E(p):'kein Platz'}</span>`;

/* ---------- Zeile mit Aufgaben ---------- */
function rowW(v,tl,o){o=o||{};const sp=o.spot!==undefined?o.spot:place(v);
 return`<div class="aw"><div class="vt-v" onclick="openVeh('${v.fin}')">${carSVG(v,'thumb')}<div class="vt-n"><button class="vt-b" title="Fahrzeug öffnen">${nameH(v)}</button>${vrole(v)}<div class="vt-s">${finP(v.fin)}</div>${sp?ort(sp):''}</div></div><div class="vt-t">${tasksH(v,tl,o)}</div></div>`}

/* ---------- Startseite: drei Schilder, darunter jeweils die Fahrzeuge ---------- */
S.wD='late';
function dashW({T,a,op,bl,pr,late,nxA,glA,dstr}){if(!a.length)return headD('Willkommen',dstr)+firstVeh();
 const nv=glA.length,td=op.filter(t=>t.due===T).length,max=S.selMode?999:6,wk=byVeh(nxA.filter(t=>dayDiff(t.due,T)<=7)),nx=nxA.find(t=>dayDiff(t.due,T)>7);
 const col=(k,n,h,b,f)=>`<section class="wc wc-${k}${S.wD===k?' on':''}"><h3>${sgn(k,n)}<span>${h}</span></h3>${b}${f||''}</section>`,
  ok=(t)=>`<p class="empty">${t}</p>`,rows=(l,m)=>l.slice(0,m).map(([f,x])=>rowW(veh(f),x,{max:2})).join('');
 return`${headD('Heute am Hof',dstr,nv||td)}
 <div class="wt" role="group" aria-label="Bereich">${[['late',nv,'Überfällig'],['soon',wk.length,'Diese Woche'],['ok','','Übersicht']].map(([k,n,l])=>`<button aria-pressed="${S.wD===k}" class="${S.wD===k?'on':''}" onclick="S.wD='${k}';render()">${k==='ok'?sgn(k):sgn(k,n)}<span>${l}</span></button>`).join('')}</div>
 <div class="wx">${col('late',nv,'Überfällig',nv?rows(glA,max):ok('Nichts überfällig.'),`<div class="wf">${nv?selB():''}${nv>max?`<button class="btn sm" onclick="S.tourR='due';S.tourL='';go('tour')">Alle ${nv} Fahrzeuge</button>`:''}</div>`)}
 ${col('soon',wk.length,'Diese Woche',wk.length?rows(wk,max):ok(nx?`In den nächsten sieben Tagen ist nichts fällig. Danach: ${E(nx.title)}, ${dueLbl(nx.due)[1]}.`:'Keine Termine geplant.'),`<div class="wf"><button class="btn sm" onclick="go('cal')">Kalender</button></div>`)}
 <section class="wc wc-ok${S.wD==='ok'?' on':''}"><div class="wb"><h3>Übersicht</h3>${[['Fahrzeuge',a.length,"goVeh('')"],...stockL(a,bl,pr)].map(([l,n,go])=>`<button onclick="${go}"><span>${l}</span><b class="num">${n}</b></button>`).join('')}</div>${pkDash()}${zonesP()}</section></div>`}

/* ---------- Fahrzeuge: nach Lage beschildert ---------- */
function fleetW(l,NT){const X=hIdx(),L=hOrder(l,X);if(!L.length)return`<p class="empty">${noVeh()}</p>`;
 const row=v=>{const s=vSt(v,X);return`<li class="wr cl" onclick="openVeh('${v.fin}')">${carSVG(v,'thumb')}<div class="wr-n"><button class="fn-b">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div></div><div class="wr-p">${ort(place(v))}</div><div class="wr-t st-${s.k}">${sgn(s.k)}<div><b>${s.l}</b><span>${s.t?E(s.t.title):''}</span></div></div><div class="wr-v">${voltCell(v,X.RB[v.fin])}</div><div class="wr-f">${flagsH(v)}${NT[v.fin]?noteTag(v.fin,NT[v.fin]):''}</div></li>`};
 const G=S.hSort[0]==='due'?['late','soon','ok','none'].map(k=>[k,L.filter(v=>vSt(v,X).k===k)]).filter(g=>g[1].length):[['',L]];
 return`${lBar(l)}${G.map(([k,x])=>`<section class="wg wg-${k}">${k?`<h3>${sgn(k,x.length)}<span>${LAGE[k]}</span></h3>`:''}<ul>${x.map(row).join('')}</ul></section>`).join('')}`}

/* ---------- Fahrzeugakte: der Kopf ist ein großer Vorwegweiser ---------- */
function vdetW(v,{op,rs,tabH,body,more}){const x=recX(v,{op,rs});
 return`${vtopH(v,more)}<section class="ws"><div class="ws-c">${carSVG(v)}</div><div class="ws-n"><h2>${nameH(v)}${vrole(v)}</h2><p>${[x.sub,...x.tags].filter(Boolean).join(', ')}</p></div>${dlH('ws-f',factsL(v,x))}</section>
 <div class="ws-x">${sgn(x.k)}${nextH(x)}</div>${missH(v,x.ms)}<div class="acts rh">${chgToggle(v)}${v.used?'':handToggle(v)}</div><div class="rec"><div class="tabs" role="tablist">${tabH}</div><div class="rec-b">${body}</div></div>`}

SK.wegweiser={nav:navL,navFix:navFixN,row:rowW,dash:dashW,fleet:fleetW,vdet:vdetW,skel:skelN,login:()=>[['late'],['soon'],['ok']].map(([k])=>`<div>${sgn(k)}<span>${LAGE[k]}</span></div>`).join(''),meta:()=>'#0b4ea2',width:()=>innerWidth>760?'1':'',
 chartW:h=>{const W=innerWidth,a=Math.min(1100,W-(W>=1180?340:W>760?176:32));return Math.round(h?(a-40)/2:a)},
 /* Erledigt: Die Zeile fährt nach rechts ab */
 outKf:[{transform:'none',opacity:1},{transform:'none',opacity:1,offset:.3},{transform:'translateX(60px)',opacity:0}]};
