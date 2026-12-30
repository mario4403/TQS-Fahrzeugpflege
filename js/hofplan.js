/* hofplan.js – Hofplan: Stellplätze als Karte, Status je Fahrzeug, Rundgang-Route, Umparken per Antippen oder Ziehen.
   Nutzt nur das Feld Stellplatz (ältere Fahrzeuge: „Bereich · Stellplatz“). Gruppen kommen aus dem Namen, freie Plätze aus den Nummern (A01 … A16). */
IC.hof=SV('<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M9.5 17V7h3.2a3 3 0 0 1 0 6H9.5"/>');
S.hofSel=null;S.hofMove=null;S.hofZ='';S.hofQ='';S.hofRoute=false;
/* Darstellung: „Fotos“ (Standard) oder „Draufsicht“, je Gerät gemerkt */
S.hofV=(()=>{try{return localStorage.getItem('tqsHofV')==='oben'?'oben':'foto'}catch(e){return'foto'}})();
function hofView(v){S.hofV=v;try{localStorage.setItem('tqsHofV',v)}catch(e){}render()}

/* Draufsicht eines Autos in seiner Farbe */
const hofCar=v=>`<img class="hcar" src="${zeichURL('oben',bodyOf(v),carCol(v))}" alt="">`;

/* Status je Fahrzeug: late (überfällig), soon (bis 7 Tage, gleiche Grenze wie vSt in vitrine.js), ok (geplant), none */
function hofSt(fin){if(paused(veh(fin)))return{k:'none',o:[],p:1};const T=TD(),o=tasksOf(fin).filter(t=>t.status!=='Erledigt').sort((a,b)=>a.due<b.due?-1:1);
 if(!o.length)return{k:'none',o};if(o[0].due<T)return{k:'late',o};if(o[0].due<=addD(T,7))return{k:'soon',o};return{k:'ok',o}}
const HOFL={late:'überfällig',soon:'in den nächsten 7 Tagen fällig',ok:'im Plan',none:'keine offene Maßnahme'};

/* Plätze einer Gruppe: Nummern-Reihen mit Lücken auffüllen (A01 … A16), Plätze ohne Nummer (z. B. „GW Platz“) einzeln plus ein freier Platz */
function hofSlots(z,vs){const G=new Map(),other=new Map(),loose=[],L=hofLay(z);
 vs.forEach(v=>{const sp=placeSplit(place(v));if(!sp.r){loose.push(v);return}const m=sp.r.match(/^(.*?)(\d{1,3})$/);
  if(m){const p=m[1],n=+m[2],k=sp.dot+'|'+p;let g=G.get(k);if(!g)G.set(k,g={p,dot:sp.dot,max:0,min:1e9,pad:0,by:new Map()});g.max=Math.max(g.max,n);g.min=Math.min(g.min,n);if(m[2].length>1&&m[2][0]==='0')g.pad=Math.max(g.pad,m[2].length);(g.by.get(n)||(g.by.set(n,[]),g.by.get(n))).push(v)}
  else{const k=place(v);(other.get(k)||(other.set(k,[]),other.get(k))).push(v)}});
 const full=(g,r)=>g.dot?z.z+' · '+r:r;
 const rows=[...G.values()].sort((a,b)=>NAT.compare(a.p,b.p)).map(g=>{const from=g.max<=80?Math.min(1,g.min):g.min,sl=[],to=L&&G.size===1?Math.max(g.max,from+L.c*L.r-1):g.max;
  for(let n=from;n<=to;n++){if(g.max>80&&!g.by.has(n))continue;const num=g.pad?String(n).padStart(g.pad,'0'):String(n),r=g.p+num;sl.push({spot:full(g,r),lab:g.dot||g.p.length<=3?r:num,vs:g.by.get(n)||[]})}
  const hp=g.dot?g.p.replace(/[\s·\-–,:/#]+$/,''):'';return{h:hp.length>3?hp:'',sl,c:L&&G.size===1?L.c:0,r:L&&G.size===1?Math.ceil(sl.length/L.c):0}});
 if(other.size)rows.push({h:G.size?'Weitere Plätze':'',sl:[...other.entries()].sort((a,b)=>NAT.compare(a[0],b[0])).map(([s,l])=>({spot:s,lab:placeSplit(s).r||s,vs:l}))});
 if(L&&!G.size&&!other.size){const cap=L.c*L.r,P=hofGridPos(loose,cap,L.x),n=Math.max(cap,...[...P.values()].map(x=>x+1)),sl=[...Array(n)].map((_,i)=>({spot:z.z,lab:'',vs:[],pos:i,c:L.c,grid:1,off:L.x.has(i)}));
  loose.forEach(v=>sl[P.get(v.fin)].vs=[v]);rows.push({h:'',sl,c:L.c,r:Math.ceil(n/L.c)});return rows}
 if(loose.length||(!rows.length&&z.z))rows.push({h:rows.length?'Ohne Nummer':'',sl:[...loose.sort(hofOrd).map(v=>({spot:z.z,lab:'',vs:[v],loose:1})),...(z.z?[{spot:z.z,lab:'',vs:[]}]:[])]});
 return rows}

/* Reihenfolge auf einem Platz ohne Nummer (Feld ord, wie die Autos in echt stehen) */
const hofOrdN=v=>typeof v.ord==='number'?v.ord:1e9;
const hofOrd=(a,b)=>hofOrdN(a)-hofOrdN(b)||NAT.compare(a.fin,b.fin);

/* Raster je Platz (Einstellungen des Autohauses, nur Admins): hofLay[„Standort|Platz“] = {c: Plätze pro Reihe, r: Reihen} */
const hofLayKey=z=>(z.site||(S.site&&S.site!=='*'?S.site:SITES()[0]))+'|'+z.z;
const hofLay=z=>{const l=z&&!z.none&&z.z&&S.cfg.hofLay&&S.cfg.hofLay[hofLayKey(z)];if(!(l&&l.c>0&&l.r>0))return null;const c=Math.min(30,l.c|0),r=Math.min(30,l.r|0),x=new Set();
 (l.x||[]).forEach(k=>{const[a,b]=String(k).split('-').map(Number);if(a<r&&b<c)x.add(a*c+b)});return{c,r,x,cap:c*r-x.size}};
/* Positionen im Raster: gespeicherte Plätze (ord) zuerst, alle anderen auf die ersten freien Felder */
function hofGridPos(cars,cap,x){const M=new Map(),used=new Set(x||[]);
 cars.slice().sort(hofOrd).forEach(v=>{const o=v.ord;if(Number.isInteger(o)&&o>=0&&o<cap&&!used.has(o)){M.set(v.fin,o);used.add(o)}});
 let i=0;cars.slice().sort(hofOrd).forEach(v=>{if(M.has(v.fin))return;while(used.has(i))i++;M.set(v.fin,i);used.add(i)});return M}

/* Gruppen des gewählten Standorts aus dem Stellplatz (bei „Alle Standorte“ je Standort getrennt) */
function hofZones(){const all=S.veh.length&&S.site==='*',Z=new Map();
 S.veh.filter(v=>!v.archived).forEach(v=>{const pl=place(v),zn=pl?placeSplit(pl).z:'',site=all?siteOf(v):'',k=site+'|'+(pl?zn:'∅');let z=Z.get(k);if(!z)Z.set(k,z={k,site,z:zn,none:!pl,vs:[]});z.vs.push(v)});
 return[...Z.values()].sort((a,b)=>NAT.compare(a.site,b.site)||(a.none-b.none)||(!a.z)-(!b.z)||NAT.compare(a.z,b.z))}
const hofZName=z=>z.none?'Ohne Stellplatz':z.z||'Stellplätze';

function hofMatch(v){const q=S.hofQ.trim().toLowerCase();if(!q)return true;const h=[v.fin,v.brand,v.model,v.plate,v.nr,v.color,place(v)].join(' ').toLowerCase();return q.split(/\s+/).every(w=>h.includes(w))}

let HOFZ=[];
function hofPage(){const Z=HOFZ=hofZones(),T=TD(),stOf={},route=[];
 S.veh.forEach(v=>stOf[v.fin]=hofSt(v.fin));
 if(S.hofSel&&!S.veh.some(v=>v.fin===S.hofSel&&!v.archived))S.hofSel=null;
 if(S.hofZ&&!Z.some(z=>z.k===S.hofZ))S.hofZ='';const oz=Z.find(z=>z.k===S.hofZ);
 /* Rundgang heute: alle Fahrzeuge mit heute fälligen oder überfälligen Maßnahmen, in der Reihenfolge der Stellplätze */
 (oz?[oz]:[]).forEach(z=>z.vs.filter(v=>stOf[v.fin].o.some(t=>t.due<=T)).sort((a,b)=>NAT.compare(place(a)||'~',place(b)||'~')||hofOrd(a,b)).forEach(v=>route.push(v.fin)));
 const rn=f=>route.indexOf(f)+1,mv=S.hofMove&&veh(S.hofMove);
 const tile=(s,z)=>{if(s.off)return'<div class="hs off" aria-hidden="true" title="kein Stellplatz"></div>';const v=s.vs[0],free=!v,sel=v&&s.vs.some(x=>x.fin===S.hofSel),tgt=mv&&free&&!!s.spot&&(s.grid||s.spot!==place(mv))&&(!z.site||z.site===siteOf(mv)),k=v?stOf[v.fin].k:'',n=v?rn(v.fin):0,dim=v&&!s.vs.some(hofMatch);
  const da=`data-spot="${E(s.spot)}" data-site="${E(z.site)}"${s.loose?' data-loose="1"':''}${s.grid?` data-pos="${s.pos}"`:''}`,nm=v?s.vs.map(x=>vname(x)+' '+x.fin.slice(-6)).join(', '):'',wo=s.spot?E(s.spot)+(s.grid?`, Reihe ${Math.floor(s.pos/s.c)+1}, Platz ${s.pos%s.c+1}`:''):'ohne Stellplatz';
  if(free)return`<button class="hs free${tgt?' tgt':''}" ${da} onclick="hofTap(this)" ${tgt?'':'tabindex="-1" aria-disabled="true"'} title="${wo} · frei" aria-label="${wo}, frei${tgt?', hierher umparken':''}">${tgt?'<span class="here">Hierher</span>':s.lab||s.grid?'':'<span class="here fr">frei</span>'}${s.lab?`<span class="lab">${E(s.lab)}</span>`:''}</button>`;
  return`<button data-k="h:${v.fin}" class="hs full st-${k}${sel?' sel':''}${dim?' dim':''}${mv&&mv.fin===v.fin?' moving':''}" ${da} data-fin="${v.fin}" onclick="hofTap(this)" aria-pressed="${!!sel}"
   title="${nm} · ${wo} · ${HOFL[k]}" aria-label="${E(v.model||v.brand)||'–'} ${E(v.fin.slice(-6))}${s.lab?' '+E(s.lab):''}, ${E(v.brand)}, ${wo}, ${HOFL[k]}${v.chg?', am Ladegerät':''}${s.vs.length>1?`, ${s.vs.length} Fahrzeuge auf diesem Platz`:''}${n&&S.hofRoute?`, Rundgang Nummer ${n}`:''}">
   <span class="hs-b">${S.hofV==='oben'?hofCar(v):carSVG(v)}${v.chg?`<i class="plug" title="am Ladegerät">${IC.b12}</i>`:''}${s.vs.length>1?`<i class="dup" data-n="${s.vs.length}" title="${s.vs.length} Fahrzeuge auf diesem Platz"></i>`:''}${n&&S.hofRoute&&!mv?`<i class="rn" data-n="${n}"></i>`:''}</span><i class="hs-l"></i>
   <span class="hs-t"><b>${E(v.model||v.brand)||'–'}</b> <span>${E(v.fin.slice(-6))}${s.lab?` <em class="lab">${E(s.lab)}</em>`:''}</span></span></button>`};
 const zone=z=>{const rows=z.none?[{h:'',sl:z.vs.map(v=>({spot:'',lab:'',vs:[v]}))}]:hofSlots(z,z.vs),nl=z.vs.filter(v=>stOf[v.fin].k==='late').length,fr=rows.flatMap(r=>r.sl).filter(s=>!s.off&&!s.vs.length&&(s.grid||s.lab)).length;
  const L=hofLay(z),zi=Z.indexOf(z),menu=!z.none&&z.z&&canCfg()?dd(IC.more,[[IC.edit,'Bearbeiten',`hofLayM(${zi})`]],{b:'sm hz-m',title:'Optionen für '+E(hofZName(z))}):'';
  return`<section class="hz${z.none?' hz-none':''}" data-z="${E(z.k)}"><h3>${E(hofZName(z))}${z.site?`<span class="tag tag-site">${E(z.site)}</span>`:''}<small>${z.vs.length} ${z.vs.length===1?'Fahrzeug':'Fahrzeuge'}${nl?`, ${nl} überfällig`:''}${fr?`, ${fr} ${fr===1?'Platz':'Plätze'} frei`:''}</small>${menu}</h3>
  ${rows.map(r=>`${r.h?`<div class="hrow-h">${E(r.h)}</div>`:''}${r.c?`<div class="hscroll"><div class="hgrid fix" style="--hc:${r.c};--hr:${r.r||1}">`:'<div class="hgrid">'}${r.sl.map(s=>tile(s,z)).join('')}</div>${r.c?'</div>':''}`).join('')}</section>`};
 /* Übersicht: alle Plätze als gleich große Kacheln mit Mini-Vorschau */
 const card=z=>{const L=hofLay(z),nl=z.vs.filter(v=>stOf[v.fin].k==='late').length,hit=S.hofQ.trim()?z.vs.filter(hofMatch).length:-1,dot=v=>`<i class="hd st-${stOf[v.fin].k}"></i>`;
  let pv;if(L&&!z.none&&z.vs.every(v=>!placeSplit(place(v)).r)){const P=hofGridPos(z.vs,L.c*L.r,L.x),at=new Map();z.vs.forEach(v=>at.set(P.get(v.fin),v));const n=Math.max(L.c*L.r,...[...at.keys()].map(x=>x+1));
   pv=`<span class="hpv g" style="--hc:${L.c}">${[...Array(n)].map((_,i)=>L.x.has(i)?'<i class="hd off"></i>':at.has(i)?dot(at.get(i)):'<i class="hd fr"></i>').join('')}</span>`}
  else pv=`<span class="hpv">${z.vs.slice().sort(hofOrd).slice(0,60).map(dot).join('')}${z.vs.length>60?`<b>+${z.vs.length-60}</b>`:''}</span>`;
  return`<button class="hcard${z.none?' hz-none':''}${hit===0?' dim':''}${hit>0?' hit':''}" onclick="hofOpen(${Z.indexOf(z)})" title="Öffnen">
  <span class="hc-h"><b>${E(hofZName(z))}</b>${z.site?`<span class="tag tag-site">${E(z.site)}</span>`:''}</span>
  <span class="hc-n"><span class="num">${z.vs.length}</span> ${z.vs.length===1?'Fahrzeug':'Fahrzeuge'}${L?` · ${L.cap} Plätze`:''}${nl?` · <b>${nl} überfällig</b>`:''}${hit>0?` · <b class="hc-q">${hit} Treffer</b>`:''}</span>${pv}</button>`};
 /* Seitenteil: Bild, wer und wo, was diese Woche zu tun ist, Öffnen und Umparken */
 const sv=S.hofSel&&veh(S.hofSel),panel=sv?(()=>{const s=stOf[sv.fin],wk=s.o.filter(t=>dayDiff(t.due,T)<=7),nx=s.o[0],zz=Z.find(z=>z.vs.includes(sv)),L=hofLay(zz),P=L&&!placeSplit(place(sv)).r?hofGridPos(zz.vs,L.c*L.r,L.x).get(sv.fin):null,ls=P==null?hofLoose(sv):[],i=ls.findIndex(x=>x.fin===sv.fin);
  return`<div class="hp-in"><button class="x hp-x" onclick="S.hofSel=null;S.hofMove=null;render()" aria-label="Schließen">×</button><div class="hp-car">${carSVG(sv)}</div>
  <div class="hp-b"><h3>${vname(sv)}${vrole(sv)}</h3><p class="hp-f">${finP(sv.fin)}<span>${E(place(sv))||'ohne Stellplatz'}${P!=null?`, Reihe ${Math.floor(P/L.c)+1}, Platz ${P%L.c+1}`:''}</span></p>
  ${wk.length?`<ul class="tl">${tGroup(wk).slice(0,4).map(([t,n])=>taskLi(t,{cmp:1,vt:1,n})).join('')}</ul>`:`<p class="hp-n">${s.p?'Wartung ausgesetzt':`Diese Woche nichts zu tun${nx?`<span class="muted">Als Nächstes: ${E(nx.title)}, ${dueLbl(nx.due)[1]}</span>`:''}`}</p>`}
  ${ls.length>1?`<div class="hp-o"><span class="muted">Reihenfolge: <b>${i+1}</b> von ${ls.length}</span><button class="btn sm" ${i?'':'disabled'} onclick="hofShift('${sv.fin}',-1)">Einen Platz vor</button><button class="btn sm" ${i<ls.length-1?'':'disabled'} onclick="hofShift('${sv.fin}',1)">Einen Platz zurück</button></div>`:''}
  <div class="hp-a"><button class="btn p" onclick="openVeh('${sv.fin}')">Öffnen</button>${mv?`<button class="btn" onclick="hofMoveEnd()">Abbrechen</button>`:`<button class="btn" onclick="hofMoveStart('${sv.fin}')">Umparken</button>`}</div></div></div>`})()
  :`<div class="hp-in hp-empty"><h3>Hof auf einen Blick</h3><p class="muted">Stellplatz antippen, um die Autos dort zu sehen. Auto antippen für Maßnahmen. Zum Umparken oder Umsortieren ein Auto ziehen – am Handy kurz gedrückt halten und dann ziehen.</p>
  <ul class="hp-sum">${['late','soon','ok','none'].map(k=>{const n=S.veh.filter(v=>!v.archived&&stOf[v.fin].k===k).length;return`<li class="st-${k}"><i class="ln"></i><span>${HOFL[k][0].toUpperCase()+HOFL[k].slice(1)}</span><b class="num">${n}</b></li>`}).join('')}</ul>
  ${route.length?`<p class="muted">Rundgang heute: ${route.length} ${route.length===1?'Fahrzeug':'Fahrzeuge'} – die Nummern im Plan zeigen die Reihenfolge.</p>`:''}</div>`;
 return`<div class="head"><h2>Hofplan${S.site&&S.site!=='*'?` <span class="hst">${E(S.site)}</span>`:''}</h2><button class="btn np ib" onclick="window.print()" aria-label="Drucken">${IC.print}<span>Drucken</span></button><button class="btn np ib p" onclick="go('tour')" aria-label="Rundgang starten">${IC.route}<span>Rundgang starten</span></button></div>
 ${Z.length?`<div class="tools hof-tools"><input id="hq" class="np" aria-label="Fahrzeug suchen" placeholder="Suchen: FIN, Modell, Kennzeichen, Stellplatz …" value="${E(S.hofQ)}">${oz?`<div class="pf-seg np" role="radiogroup" aria-label="Darstellung">${[['foto','Fotos'],['oben','Draufsicht']].map(([k,l])=>`<button role="radio" aria-checked="${S.hofV===k}" class="${S.hofV===k?'on':''}" onclick="hofView('${k}')">${l}</button>`).join('')}</div>`:''}${route.length?`<button class="btn np${S.hofRoute?' on':''}" aria-pressed="${S.hofRoute}" onclick="S.hofRoute=!S.hofRoute;render()">${IC.route} Route<span class="l-d">${S.hofRoute?' ausblenden':' zeigen'}</span> <span class="muted">${route.length}</span></button>`:''}
  <div class="hlegend"><span class="st-late"><i class="ln"></i>überfällig</span><span class="st-soon"><i class="ln"></i>diese Woche</span><span class="st-ok"><i class="ln"></i>im Plan</span></div></div>
 ${mv?`<div class="hmove np" role="status">${IC.pin}<span><b>${vname(mv)}</b> umparken: freien Platz antippen.</span><button class="btn sm" onclick="S.hofMove=null;spotModal('${mv.fin}')">Anderer Platz …</button><button class="btn sm" onclick="hofMoveEnd()">Abbrechen</button></div>`:''}
 ${oz&&Z.length?`<div class="hztabs np" role="group" aria-label="Stellplatz-Gruppe"><button class="hz-back" onclick="S.hofZ='';S.hofSel=null;render({dir:-1,scroll:()=>scrollTo(0,0)})">‹ Alle Stellplätze</button>${Z.map(z=>{const nl=z.vs.filter(v=>stOf[v.fin].k==='late').length;return`<button aria-pressed="${z.k===S.hofZ}" class="${z.k===S.hofZ?'on':''}" onclick="S.hofZ=this.dataset.k;render()" data-k="${E(z.k)}"${!z.none&&z.z&&z.vs.every(v=>!placeSplit(place(v)).r)?` data-spot="${E(z.z)}" data-site="${E(z.site)}"`:''}>${nl?'<i class="dot"></i>':''}${E(hofZName(z))}${z.site?' · '+E(z.site):''}<span class="n">${z.vs.length}</span></button>`}).join('')}</div>`:''}
 <div class="hof v-${S.hofV}${sv?' has-sel':''}${mv?' is-move':''}${oz?'':' is-ov'}">${oz?`<div class="hof-lot one" id="hlot">${zone(oz)}<svg class="hroute" id="hroute" data-own aria-hidden="true"></svg></div>`:`<div class="hov" id="hlot">${Z.map(card).join('')}</div>`}<aside class="hpanel${sv?' open':''}">${panel}</aside></div>`:`<section class="panel"><p class="empty">Noch keine Fahrzeuge. Trage bei den Fahrzeugen einen Stellplatz ein, z. B. „GW Platz“ oder „Halle 2 · 14“ – dann erscheint hier der Hofplan.</p></section>`}`}

/* Route als gestrichelte Linie durch die nummerierten Fahrzeuge (nur sichtbare Plätze) */
function hofDraw(){const lot=$('hlot'),svg=$('hroute'),pn=document.querySelector('#main .hpanel');
 /* Berührungen nur hier abfangen: So rollen alle anderen Seiten, ohne auf die App zu warten */
 if(lot&&!lot._tm){lot._tm=1;lot.addEventListener('touchmove',hdFinger,{passive:false})}if(pn&&!pn._tm){pn._tm=1;blatt(pn,()=>pn.matches('.open')?{b:pn,sb:pn,zu(){S.hofSel=null;render()}}:null)}
 if(!lot||!svg)return;hofScroll(lot);const L=lot.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${L.width} ${L.height}`);
 if(!S.hofRoute||S.hofMove){svg.innerHTML='';return}
 const pts=[...lot.querySelectorAll('.hs .rn')].filter(e=>e.offsetParent).map(e=>({n:+e.dataset.n,r:e.closest('.hs').getBoundingClientRect()})).sort((a,b)=>a.n-b.n).map(p=>[p.r.left-L.left+p.r.width/2,p.r.top-L.top+p.r.height/2]);
 svg.innerHTML=pts.length>1?`<polyline points="${pts.map(p=>p.map(Math.round).join(',')).join(' ')}"/>`:''}
addEventListener('resize',()=>{if(S.view==='hof')hofDraw()});
/* Breite Pläne rollen seitlich: Stand beim Neuzeichnen behalten, beim Öffnen zum gewählten Auto rollen */
let hofX=null;
function hofScroll(lot){const sc=lot.querySelector('.hscroll');if(!sc)return;if(hofX&&hofX.k===S.hofZ){if(sc.scrollLeft!==hofX.x)sc.scrollLeft=hofX.x;return}const el=lot.querySelector('.hs.sel');sc.scrollLeft=el?Math.max(0,el.offsetLeft-(sc.clientWidth-el.offsetWidth)/2):0;hofX={k:S.hofZ,x:sc.scrollLeft}}
document.addEventListener('scroll',e=>{const t=e.target;if(t.classList&&t.classList.contains('hscroll')&&t.closest('#hlot')){hofX={k:S.hofZ,x:t.scrollLeft};if(S.hofRoute)hofDraw()}},true);

/* Antippen: Fahrzeug auswählen – im Umpark-Modus den Platz als Ziel nehmen */
let hofNoClick=0;
function hofTap(b){if(Date.now()<hofNoClick)return;const f=b.dataset.fin;
 if(S.hofMove){if(f===S.hofMove){hofMoveEnd();return}if(b.classList.contains('tgt'))return hofPut(S.hofMove,b.dataset.spot,null,0,b.dataset.pos!=null?+b.dataset.pos:null);if(f){S.hofSel=f;render()}return}
 if(!f)return;S.hofSel=S.hofSel===f?null:f;render()}
function hofMoveStart(fin){S.hofMove=fin;S.hofSel=fin;render()}
function hofMoveEnd(){S.hofMove=null;render()}

/* Autos auf demselben Platz ohne Nummer, in ihrer Reihenfolge */
const hofLoose=v=>{const p=place(v);if(!p||placeSplit(p).r)return[];return S.veh.filter(x=>!x.archived&&place(x)===p&&siteOf(x)===siteOf(v)).sort(hofOrd)};

/* Auto auf einen Platz stellen (spot) – optional vor/nach einem anderen Auto (ref, after). Gleicher Platz = nur Reihenfolge. */
async function hofPut(fin,spot,ref,after,pos){const v=veh(fin);if(!v.fin||!spot)return;const was=place(v),same=was===spot;
 const tz={z:placeSplit(spot).z,site:S.site==='*'?siteOf(v):'',none:false},L=!placeSplit(spot).r&&hofLay(tz);
 if(same&&!ref&&!(L&&pos!=null))return hofMoveEnd();
 const loose=!placeSplit(spot).r,ch=[],old=new Map(),keep=x=>{if(!old.has(x.fin))old.set(x.fin,{loc:x.loc||'',spot:x.spot||'',ord:typeof x.ord==='number'?x.ord:null})};
 if(!same||v.loc){keep(v);ch.push([v,{loc:'',spot,site:siteOf(v)}])}
 if(L){const cars=S.veh.filter(x=>!x.archived&&place(x)===spot&&siteOf(x)===siteOf(v)&&(same||x.fin!==fin)),cap=L.c*L.r,P=hofGridPos(cars,cap,L.x);
  if(pos!=null&&L.x.has(pos))return;if(pos==null||pos<0){const used=new Set([...P.values(),...L.x]);pos=0;while(used.has(pos))pos++}
  const oth=cars.find(x=>x.fin!==fin&&P.get(x.fin)===pos);if(oth){if(!same)return toast('Dieser Platz ist belegt.');P.set(oth.fin,P.get(fin))}
  P.set(fin,pos);if(!same)cars.push(v);cars.forEach(x=>{const j=P.get(x.fin);if(x.ord!==j){keep(x);const c=ch.find(c=>c[0]===x);if(c)c[1].ord=j;else ch.push([x,{ord:j}])}})}
 else if(loose){const l=S.veh.filter(x=>!x.archived&&x.fin!==fin&&place(x)===spot&&siteOf(x)===siteOf(v)).sort(hofOrd);let i=ref?l.findIndex(x=>x.fin===ref):-1;i=i<0?l.length:i+(after?1:0);l.splice(i,0,v);
  l.forEach((x,j)=>{if(x.ord!==j){keep(x);const c=ch.find(c=>c[0]===x);if(c)c[1].ord=j;else ch.push([x,{ord:j}])}})}
 if(!ch.length)return hofMoveEnd();
 /* Sofort zeigen, dann speichern. Lehnt der Server ab, steht alles wieder wie vorher. */
 const zurueck=()=>{old.forEach((o,f)=>{const x=veh(f);x.loc=o.loc;x.spot=o.spot;x.ord=o.ord});render()};
 ch.forEach(([x,d])=>Object.assign(x,d));
 /* Am Handy läge das Seitenteil über dem Plan: nach dem Ziehen nur zeigen, wenn es für dieses Auto schon offen war */
 S.hofSel=innerWidth>1100||S.hofMove===fin||S.hofSel===fin?fin:null;S.hofMove=null;render();
 if((await writeAll(ch.map(([x,d])=>['update','vehicles/'+x.fin,d]))).size){zurueck();return toast('Speichern nicht möglich: keine Schreibrechte.')}
 if(!same)log(fin,`Umgeparkt: ${was||'–'} → ${spot}`);
 const nm=vname(v).replace(/&amp;/g,'&');
 toast(same?(L?'Platz gespeichert.':'Reihenfolge gespeichert.'):`${nm} steht jetzt auf ${spot}.`,async()=>{await writeAll([...old].map(([f,o])=>['update','vehicles/'+f,o]));if(!same)log(fin,`Umparken rückgängig: zurück auf ${was||'–'}`);zurueck()})}
function hofShift(fin,d){const l=hofLoose(veh(fin)),i=l.findIndex(x=>x.fin===fin),j=i+d;if(i<0||j<0||j>=l.length)return;hofPut(fin,place(veh(fin)),l[j].fin,d>0)}

/* Ziehen mit Maus (sofort) oder Finger (kurz halten): auf freien Platz = umparken, auf ein Auto ohne Platznummer = davor/dahinter einreihen */
let HD=null;
function hdTargets(){const v=veh(HD.fin),me=place(v),st=siteOf(v);
 document.querySelectorAll('#hlot .hs,.hztabs button[data-spot]').forEach(t=>{const sp=t.dataset.spot,g=t.dataset.pos!=null,site=!t.dataset.site||t.dataset.site===st;if(!sp||!site)return;
  if(!t.dataset.fin){if(g||sp!==me)t.classList.add('tgt')}else if(t.dataset.fin!==HD.fin){if(g){if(sp===me)t.classList.add('tgt')}else if(t.dataset.loose)t.classList.add('rtgt')}})}
function hdStart(){if(!HD||HD.on)return;HD.on=true;hofNoClick=Date.now()+400;const r=HD.el.getBoundingClientRect(),g=document.createElement('div'),i=document.createElement('div');g.className='hghost v-'+S.hofV;i.innerHTML=HD.el.querySelector('.hs-b').outerHTML;g.append(i);g.style.width=r.width+'px';
 /* Das Auto bleibt an der Stelle unter dem Zeiger, an der es gegriffen wurde; am Finger etwas höher, damit man es sieht */
 HD.ox=HD.x0-r.left;HD.oy=HD.y0-r.top+(HD.touch?26:0);HD.r=r;HD.i=i;HD.P=[];g.style.transform=`translate(${r.left}px,${r.top}px)`;document.body.appendChild(g);HD.g=g;i.offsetWidth;g.classList.add('hoch');
 HD.el.classList.add('moving');document.body.classList.add('hof-drag');hdTargets();try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}/* solange gezogen wird, zeichnen neue Daten den Plan nicht um */holdR=Date.now()+6e4;hdMove(HD.x,HD.y);requestAnimationFrame(hdRoll)}
function hdClear(){document.querySelectorAll('.hs.over,.hs.ins-b,.hs.ins-a,.hztabs .over').forEach(t=>t.classList.remove('over','ins-b','ins-a'))}
function hdMove(x,y){HD.x=x;HD.y=y;if(!HD.on)return;HD.P.push([performance.now(),x]);if(HD.P.length>12)HD.P.shift();HD.g.style.transform=`translate(${x-HD.ox}px,${y-HD.oy}px)`;
 /* neigt sich leicht in die Richtung, in die es gezogen wird */if(!RM())HD.i.style.transform=`scale(1.06) rotate(${Math.max(-5,Math.min(5,tempo(HD.P)*7)).toFixed(2)}deg)`;hdClear();HD.t=null;
 const el=document.elementFromPoint(x,y),t=el&&el.closest('.hs.tgt,.hs.rtgt,.hztabs button.tgt');
 if(t){if(t.classList.contains('rtgt')){const r=t.getBoundingClientRect(),after=x>r.left+r.width/2;t.classList.add(after?'ins-a':'ins-b');HD.t={spot:t.dataset.spot,ref:t.dataset.fin,after}}else{t.classList.add('over');HD.t={spot:t.dataset.spot,pos:t.dataset.pos!=null?+t.dataset.pos:null,b:t.closest('.hztabs')?t:null}}}
}
/* Am Rand rollt der Plan weiter, solange das Auto dort gehalten wird, je näher am Rand, desto schneller */
function hdRoll(){if(!HD||!HD.on)return;const{x,y}=HD,sc=document.querySelector('#hlot .hscroll'),k=d=>Math.max(0,Math.min(1,d))*13;let dx=0,dy=k((64-y)/64)*-1||k((y-innerHeight+64)/64);
 if(sc){const r=sc.getBoundingClientRect();dx=k((r.left+40-x)/40)*-1||k((x-r.right+40)/40)}
 const a=scrollY,b=sc?sc.scrollLeft:0;if(dy)scrollBy({top:dy,behavior:'instant'});if(dx&&sc)sc.scrollLeft+=dx;if(scrollY!==a||(sc&&sc.scrollLeft!==b))hdMove(x,y);requestAnimationFrame(hdRoll)}
/* Loslassen: Das Abbild setzt sich auf den Platz des Autos (dem neuen oder, wenn nichts getroffen wurde, dem alten). Das Auto darunter erscheint, sobald es sitzt. */
function hdLand(h,X,Y){const e=document.querySelector(`#hlot .hs[data-k="h:${h.fin}"]`),r=e&&e.getBoundingClientRect(),b=r&&e.querySelector('.hs-b'),von={transform:`translate(${X}px,${Y}px)`};
 if(!r||!r.width)return h.g.animate([{opacity:1},{opacity:0}],{duration:140,fill:'forwards'}).finished.catch(()=>{}).then(()=>h.g.remove());
 b.style.visibility='hidden';h.g.classList.remove('hoch');h.i.style.transform='';
 h.g.animate([von,{transform:`translate(${r.left}px,${r.top}px)`}],{duration:240,easing:EZ.out,fill:'forwards'}).finished.catch(()=>{}).then(()=>{b.style.visibility='';h.g.remove()})}
function hdEnd(drop){if(!HD)return;clearTimeout(HD.tm);const h=HD;HD=null;if(!h.on)return;document.body.classList.remove('hof-drag');hdClear();holdR=0;const X=h.x-h.ox,Y=h.y-h.oy,an=mvOn(),los=drop&&h.t,tab=los&&h.t.b,r=tab&&tab.getBoundingClientRect();
 document.querySelectorAll('#hlot .tgt,#hlot .rtgt,.hztabs .tgt').forEach(t=>t.classList.remove('tgt','rtgt'));hofNoClick=Date.now()+400;
 if(los){mvOhne=an&&!tab?'h:'+h.fin:'';hofPut(h.fin,h.t.spot,h.t.ref,h.t.after,h.t.pos);mvOhne=''}
 document.querySelectorAll('#hlot .moving').forEach(t=>t.classList.remove('moving'));
 if(!an)h.g.remove();else if(!tab)hdLand(h,X,Y);
 else/* auf den Reiter eines anderen Platzes gezogen: Das Auto verschwindet darin */h.g.animate([{transform:`translate(${X}px,${Y}px)`,opacity:1},{transform:`translate(${r.left+r.width/2-h.r.width*.12}px,${r.top}px) scale(.24)`,opacity:0}],{duration:240,easing:EZ.out,fill:'forwards'}).finished.catch(()=>{}).then(()=>h.g.remove());
 soon()}
document.addEventListener('mousedown',e=>{const t=e.button===0&&!S.hofMove&&e.target.closest('#hlot .hs.full');if(!t)return;e.preventDefault();HD={fin:t.dataset.fin,el:t,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,on:false}});
document.addEventListener('mousemove',e=>{if(!HD||HD.touch)return;/* Taste außerhalb des Fensters losgelassen: Das Auto fliegt zurück */if(!(e.buttons&1))return hdEnd(false);if(!HD.on&&Math.hypot(e.clientX-HD.x0,e.clientY-HD.y0)>6){HD.x=e.clientX;HD.y=e.clientY;hdStart()}if(HD&&HD.on)hdMove(e.clientX,e.clientY)});
document.addEventListener('mouseup',()=>{if(HD&&!HD.touch)hdEnd(true)});
document.addEventListener('touchstart',e=>{const t=!S.hofMove&&e.touches.length===1&&e.target.closest('#hlot .hs.full');if(!t)return;const p=e.touches[0];
 HD={fin:t.dataset.fin,el:t,x0:p.clientX,y0:p.clientY,x:p.clientX,y:p.clientY,on:false,touch:true};HD.tm=setTimeout(hdStart,300)},{passive:true});
function hdFinger(e){if(!HD||!HD.touch)return;const p=e.touches[0];if(!HD.on){if(Math.hypot(p.clientX-HD.x0,p.clientY-HD.y0)>8){clearTimeout(HD.tm);HD=null}return}e.preventDefault();hdMove(p.clientX,p.clientY)}
document.addEventListener('touchend',e=>{if(HD&&HD.touch){if(HD.on)e.preventDefault();hdEnd(true)}},{passive:false});
document.addEventListener('touchcancel',()=>{if(HD&&HD.touch)hdEnd(false)});
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#hlot .hs'))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&HD){hdEnd(false);return}if(e.key==='Escape'&&S.view==='hof'&&$('mod').hidden){if(S.hofMove){S.hofMove=null;render()}else if(S.hofSel){S.hofSel=null;render()}else if(S.hofZ){S.hofZ='';render()}}});
/* Aus dem Fahrzeug heraus: Hofplan mit diesem Auto ausgewählt öffnen */
function hofShow(fin){const v=veh(fin);if(!v.fin)return;hofX=null;S.hofSel=fin;S.hofMove=null;S.hofQ='';S.hofZ=(S.site==='*'?siteOf(v):'')+'|'+(place(v)?placeZone(v):'∅');S.view='hof';render()}

/* Raster bearbeiten – Auswahl wie beim Einfügen einer Tabelle in Word */
let HL=null;
function hofLayM(i){const z=HOFZ[i];if(!z||needAdmin())return;const L=hofLay(z)||{c:0,r:0};HL={z,c:L.c,r:L.r,hc:0,hr:0,x:new Set(((S.cfg.hofLay||{})[hofLayKey(z)]||{}).x||[])};
 const W=12,H=10;
 modal(`<header><div style="flex:1"><h3>${E(hofZName(z))} bearbeiten</h3><span class="muted">Wie viele Plätze stehen nebeneinander, und wie viele Reihen gibt es?</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb hl-sb"><div class="hl-lab" id="hlLab"></div>
 <div class="hl-grid" id="hlG" style="--w:${W}" role="grid" aria-label="Raster wählen">${[...Array(W*H)].map((_,k)=>`<span data-c="${k%W+1}" data-r="${Math.floor(k/W)+1}"></span>`).join('')}</div>
 <div class="fg hl-in"><label class="f">Plätze pro Reihe<input id="hlC" type="number" min="1" max="30" inputmode="numeric" value="${L.c||''}" placeholder="z. B. 8"></label><label class="f">Reihen<input id="hlR" type="number" min="1" max="30" inputmode="numeric" value="${L.r||''}" placeholder="z. B. 5"></label></div>
 <p class="hint" id="hlInfo"></p>
 <div class="hl-x" id="hlXw"><b>Felder frei lassen</b><span class="muted">Tippe auf Felder, die kein Stellplatz sind – z. B. Durchfahrt, Säule oder Einfahrt. Nochmal tippen macht sie wieder zum Stellplatz.</span><div class="hscroll"><div class="hl-xg" id="hlX"></div></div></div></div>
 <footer><button class="btn" onclick="hofLaySave(true)" ${hofLay(z)?'':'hidden'}>Ohne Raster</button><span style="flex:1"></span><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="hlOk" onclick="hofLaySave()">Speichern</button></footer>`);
 const g=$('hlG'),pick=(e,set)=>{const t=e.target.closest('#hlG span');if(!t)return;const c=+t.dataset.c,r=+t.dataset.r;if(set){HL.c=c;HL.r=r;$('hlC').value=c;$('hlR').value=r}else{HL.hc=c;HL.hr=r}hlPaint()};
 g.addEventListener('pointermove',e=>pick(e,e.pointerType!=='mouse'&&e.buttons));g.addEventListener('pointerdown',e=>pick(e,1));g.addEventListener('pointerleave',()=>{HL.hc=HL.hr=0;hlPaint()});
 g.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')pick(e,1)});
 ['hlC','hlR'].forEach(id=>$(id).addEventListener('input',()=>{HL.c=Math.max(0,Math.min(30,+$('hlC').value|0));HL.r=Math.max(0,Math.min(30,+$('hlR').value|0));hlPaint()}));
 /* Felder frei lassen: antippen oder darüberziehen */
 const X=$('hlX');let mode=null;const hit=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&t.closest('#hlX i')};
 X.addEventListener('pointerdown',e=>{const t=hit(e);if(!t)return;e.preventDefault();const k=t.dataset.k;mode=!HL.x.has(k);mode?HL.x.add(k):HL.x.delete(k);hlPaint()});
 X.addEventListener('pointermove',e=>{if(mode===null)return;const t=hit(e);if(!t)return;const k=t.dataset.k;if(HL.x.has(k)!==mode){mode?HL.x.add(k):HL.x.delete(k);hlPaint()}});
 addEventListener('pointerup',()=>{mode=null});hlPaint()}
function hlPaint(){const c=HL.hc||HL.c,r=HL.hr||HL.r,n=HL.z.vs.length,xs=[...HL.x].filter(k=>{const[a,b]=k.split('-').map(Number);return a<HL.r&&b<HL.c}).length,cap=HL.c*HL.r-xs;
 document.querySelectorAll('#hlG span').forEach(t=>{const tc=+t.dataset.c,tr=+t.dataset.r;t.className=(tc<=c&&tr<=r?(HL.hc?'h':'on'):'')+(tc<=HL.c&&tr<=HL.r&&HL.hc?' was':'')});
 $('hlLab').textContent=c&&r?`${c} × ${r} – ${c*r} Plätze`:'Raster wählen';
 $('hlInfo').innerHTML=HL.c&&HL.r?(n>cap?`${cap} Stellplätze${xs?` (${xs} frei gelassen)`:''}, hier stehen aber ${n} Fahrzeuge – ${n-cap} davon erscheinen unter dem Raster, bis du sie auf einen Platz ziehst.`:`${cap} Stellplätze${xs?` (${xs} frei gelassen)`:''}, ${n} davon belegt. Autos ziehst du danach im Hofplan auf ihren genauen Platz.`):'Fahre über das Raster und klicke – oder gib die Zahlen unten ein.';
 $('hlXw').hidden=!(HL.c&&HL.r);const X=$('hlX');if(HL.c&&HL.r){X.style.setProperty('--c',HL.c);const want=HL.c+'x'+HL.r;if(X.dataset.s!==want){X.dataset.s=want;X.innerHTML=[...Array(HL.c*HL.r)].map((_,i)=>`<i data-k="${Math.floor(i/HL.c)}-${i%HL.c}"></i>`).join('')}X.querySelectorAll('i').forEach(t=>t.classList.toggle('off',HL.x.has(t.dataset.k)))}
 $('hlOk').disabled=!(HL.c&&HL.r)}
async function hofLaySave(off){if(needAdmin())return;const k=hofLayKey(HL.z),m={...(S.cfg.hofLay||{})};if(off)delete m[k];else{if(!(HL.c&&HL.r))return;const x=[...HL.x].filter(q=>{const[a,b]=q.split('-').map(Number);return a<HL.r&&b<HL.c}).sort();m[k]=x.length?{c:HL.c,r:HL.r,x}:{c:HL.c,r:HL.r}}
 try{await db.doc('settings/cfg').update({hofLay:m})}catch(e){try{await db.doc('settings/cfg').set({hofLay:m},{merge:true})}catch(x){return toast('Speichern nicht möglich: keine Schreibrechte.')}}
 S.cfg={...S.cfg,hofLay:m};log('',off?`Hofplan: Raster für ${HL.z.z} entfernt`:`Hofplan: ${HL.z.z} als ${HL.c} × ${HL.r} eingeteilt`);closeM();render();toast(off?'Raster entfernt.':`${HL.z.z}: ${HL.c} × ${HL.r} Plätze.`)}
function hofOpen(i){const z=HOFZ[i];if(!z)return;S.hofZ=z.k;render({dir:1,scroll:()=>scrollTo(0,0)})}
