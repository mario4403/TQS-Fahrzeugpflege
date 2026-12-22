/* hofplan.js – Hofplan: Stellplätze als Karte, Status je Fahrzeug, Rundgang-Route, Umparken per Antippen oder Ziehen.
   Nutzt nur das Feld Stellplatz (ältere Fahrzeuge: „Bereich · Stellplatz“). Gruppen kommen aus dem Namen, freie Plätze aus den Nummern (A01 … A16). */
IC.hof=SV('<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M9.5 17V7h3.2a3 3 0 0 1 0 6H9.5"/>');
S.hofSel=null;S.hofMove=null;S.hofZ='';S.hofQ='';S.hofRoute=false;

/* Draufsicht eines Autos in seiner Farbe */
const hofCar=v=>`<svg class="hcar" viewBox="0 0 40 72" aria-hidden="true"><rect x="3" y="10" width="4" height="12" rx="2" fill="#1d1f22"/><rect x="33" y="10" width="4" height="12" rx="2" fill="#1d1f22"/><rect x="3" y="50" width="4" height="12" rx="2" fill="#1d1f22"/><rect x="33" y="50" width="4" height="12" rx="2" fill="#1d1f22"/><rect x="5" y="3" width="30" height="66" rx="11" fill="${E(colHex(v))}" stroke="rgba(0,0,0,.38)"/><path d="M9 22Q20 16 31 22L29 31Q20 28 11 31Z" fill="#2c3846"/><path d="M11 52Q20 55 29 52L30 58Q20 62 10 58Z" fill="#2c3846"/><rect x="11" y="32" width="18" height="19" rx="3" fill="rgba(255,255,255,.14)"/></svg>`;

/* Status je Fahrzeug: late (überfällig), soon (bis 3 Tage), ok (geplant), none */
function hofSt(fin){const T=TD(),o=S.tasks.filter(t=>t.fin===fin&&t.status!=='Erledigt').sort((a,b)=>a.due<b.due?-1:1);
 if(!o.length)return{k:'none',o};if(o[0].due<T)return{k:'late',o};if(o[0].due<=addD(T,3))return{k:'soon',o};return{k:'ok',o}}
const HOFL={late:'überfällig',soon:'in den nächsten 3 Tagen fällig',ok:'im Plan',none:'keine offene Maßnahme'};

/* Art der Gruppe aus dem Namen: Halle, Schauraum oder Freifläche */
const hofKind=l=>/schau|show|ausstell/i.test(l)?'show':/frei|au(ss|ß)en|hof|parkpl|platz|wiese|deck/i.test(l)?'open':'hall';

/* Plätze einer Gruppe: Nummern-Reihen mit Lücken auffüllen (A01 … A16), Plätze ohne Nummer (z. B. „GW Platz“) einzeln plus ein freier Platz */
function hofSlots(z,vs){const G=new Map(),other=new Map(),loose=[];
 vs.forEach(v=>{const sp=placeSplit(place(v));if(!sp.r){loose.push(v);return}const m=sp.r.match(/^(.*?)(\d{1,3})$/);
  if(m){const p=m[1],n=+m[2],k=sp.dot+'|'+p;let g=G.get(k);if(!g)G.set(k,g={p,dot:sp.dot,max:0,min:1e9,pad:0,by:new Map()});g.max=Math.max(g.max,n);g.min=Math.min(g.min,n);if(m[2].length>1&&m[2][0]==='0')g.pad=Math.max(g.pad,m[2].length);(g.by.get(n)||(g.by.set(n,[]),g.by.get(n))).push(v)}
  else{const k=place(v);(other.get(k)||(other.set(k,[]),other.get(k))).push(v)}});
 const full=(g,r)=>g.dot?z.z+' · '+r:r;
 const rows=[...G.values()].sort((a,b)=>NAT.compare(a.p,b.p)).map(g=>{const from=g.max<=80?Math.min(1,g.min):g.min,sl=[];
  for(let n=from;n<=g.max;n++){if(g.max>80&&!g.by.has(n))continue;const num=g.pad?String(n).padStart(g.pad,'0'):String(n),r=g.p+num;sl.push({spot:full(g,r),lab:g.dot||g.p.length<=3?r:num,vs:g.by.get(n)||[]})}
  const hp=g.dot?g.p.replace(/[\s·\-–,:/#]+$/,''):'';return{h:hp.length>3?hp:'',sl}});
 if(other.size)rows.push({h:G.size?'Weitere Plätze':'',sl:[...other.entries()].sort((a,b)=>NAT.compare(a[0],b[0])).map(([s,l])=>({spot:s,lab:placeSplit(s).r||s,vs:l}))});
 if(loose.length||(!rows.length&&z.z))rows.push({h:rows.length?'Ohne Nummer':'',sl:[...loose.map(v=>({spot:z.z,lab:'',vs:[v]})),...(z.z?[{spot:z.z,lab:'',vs:[]}]:[])]});
 return rows}

/* Gruppen des gewählten Standorts aus dem Stellplatz (bei „Alle Standorte“ je Standort getrennt) */
function hofZones(){const all=S.veh.length&&S.site==='*',Z=new Map();
 S.veh.filter(v=>!v.archived).forEach(v=>{const pl=place(v),zn=pl?placeSplit(pl).z:'',site=all?siteOf(v):'',k=site+'|'+(pl?zn:'∅');let z=Z.get(k);if(!z)Z.set(k,z={k,site,z:zn,none:!pl,vs:[]});z.vs.push(v)});
 return[...Z.values()].sort((a,b)=>NAT.compare(a.site,b.site)||(a.none-b.none)||(!a.z)-(!b.z)||NAT.compare(a.z,b.z))}
const hofZName=z=>z.none?'Ohne Stellplatz':z.z||'Stellplätze';

function hofMatch(v){const q=S.hofQ.trim().toLowerCase();if(!q)return true;const h=[v.fin,v.brand,v.model,v.plate,v.nr,v.color,place(v)].join(' ').toLowerCase();return q.split(/\s+/).every(w=>h.includes(w))}

function hofPage(){const Z=hofZones(),T=TD(),stOf={},route=[];
 S.veh.forEach(v=>stOf[v.fin]=hofSt(v.fin));
 if(S.hofSel&&!S.veh.some(v=>v.fin===S.hofSel&&!v.archived))S.hofSel=null;
 if(!Z.some(z=>z.k===S.hofZ))S.hofZ=(Z.find(z=>z.vs.some(v=>stOf[v.fin].k==='late'))||Z[0]||{}).k||'';
 /* Rundgang heute: alle Fahrzeuge mit heute fälligen oder überfälligen Maßnahmen, in der Reihenfolge der Stellplätze */
 Z.forEach(z=>z.vs.filter(v=>stOf[v.fin].o.some(t=>t.due<=T)).sort((a,b)=>NAT.compare(place(a)||'~',place(b)||'~')).forEach(v=>route.push(v.fin)));
 const rn=f=>route.indexOf(f)+1,mv=S.hofMove&&veh(S.hofMove);
 const tile=(s,z)=>{const v=s.vs[0],free=!v,sel=v&&s.vs.some(x=>x.fin===S.hofSel),tgt=mv&&free&&!!s.spot&&(!z.site||z.site===siteOf(mv)),k=v?stOf[v.fin].k:'',n=v?rn(v.fin):0,dim=v&&!s.vs.some(hofMatch);
  const da=`data-spot="${E(s.spot)}" data-site="${E(z.site)}"`;
  return`<button class="hs${free?' free':' full st-'+k}${sel?' sel':''}${tgt?' tgt':''}${dim?' dim':''}${mv&&mv.fin===(v||{}).fin?' moving':''}" ${da} ${v?`data-fin="${v.fin}" draggable="true"`:''} onclick="hofTap(this)" ondragover="hofOver(event,this)" ondragleave="this.classList.remove('over')" ondrop="hofDrop(event,this)" ondragstart="hofDrag(event,this)" ondragend="hofDragEnd()"
   title="${E(s.spot)||'ohne Stellplatz'}${v?' · '+s.vs.map(x=>vname(x)).join(', ')+' · '+HOFL[k]:' · frei'}" aria-label="Stellplatz ${E(s.spot)||'–'}${v?': '+s.vs.map(x=>vname(x)).join(', ')+', '+HOFL[k]:', frei'}">
   ${v?hofCar(v)+`<i class="dot"></i>`+(v.chg?`<i class="plug" title="am Ladegerät">${IC.b12}</i>`:'')+(s.vs.length>1?`<i class="dup" title="${s.vs.length} Fahrzeuge auf diesem Platz">${s.vs.length}</i>`:'')+(n&&S.hofRoute&&!mv?`<i class="rn">${n}</i>`:''):(tgt?'<span class="here">hierher</span>':s.lab?'':'<span class="here fr">frei</span>')}${s.lab?`<span class="lab">${E(s.lab)}</span>`:''}</button>`};
 const zone=z=>{const rows=z.none?[{h:'',sl:z.vs.map(v=>({spot:'',lab:'',vs:[v]}))}]:hofSlots(z,z.vs),nl=z.vs.filter(v=>stOf[v.fin].k==='late').length,kind=z.none?'none':hofKind(z.z);
  return`<section class="hz hz-${kind}${z.k===S.hofZ?' on':''}" data-z="${E(z.k)}"><h3>${E(hofZName(z))}${z.site?`<span class="tag tag-site">${E(z.site)}</span>`:''}<small>${z.vs.length} ${z.vs.length===1?'Fahrzeug':'Fahrzeuge'}${nl?` · <b>${nl} überfällig</b>`:''}</small></h3>
  ${rows.map(r=>`${r.h?`<div class="hrow-h">${E(r.h)}</div>`:''}<div class="hgrid">${r.sl.map(s=>tile(s,z)).join('')}</div>`).join('')}</section>`};
 const sv=S.hofSel&&veh(S.hofSel),panel=sv?(()=>{const s=stOf[sv.fin],nx=s.o.slice(0,3);
  return`<div class="hp-in"><button class="x hp-x" onclick="S.hofSel=null;S.hofMove=null;render()" aria-label="Schließen">×</button><div class="hp-car" style="--carbg:var(--sf)">${carSVG(sv)}</div>
  <div class="hp-b"><div class="hp-w"><span class="plate"><i>A</i><span>${E(place(sv))||'–'}</span></span></div><h3>${vname(sv)}${vrole(sv)}</h3><div class="hp-f">${finCopy(sv.fin)}${sv.color?`<span class="muted">${E(sv.color)}</span>`:''}</div>
  <p class="hp-s hs-${s.k}"><i class="dot"></i>${s.k==='none'?'Keine offene Maßnahme':s.k==='late'?`${s.o.filter(t=>t.due<T).length} ${s.o.filter(t=>t.due<T).length===1?'Maßnahme':'Maßnahmen'} überfällig`:s.k==='soon'?'Bald fällig':'Im Plan'}</p>
  ${nx.length?`<ul class="tl">${nx.map(t=>taskLi(t,{cmp:1})).join('')}</ul>`:''}
  <div class="hp-a"><button class="btn p" onclick="openVeh('${sv.fin}')">Öffnen</button><button class="btn" onclick="hofMoveStart('${sv.fin}')">${IC.pin} Umparken</button></div></div></div>`})()
  :`<div class="hp-in hp-empty"><h3>Hof auf einen Blick</h3><p class="muted">Fahrzeug antippen, um Maßnahmen zu sehen oder es umzuparken. Am Computer kannst du Autos auch direkt auf einen freien Platz ziehen.</p>
  <ul class="hp-sum">${['late','soon','ok','none'].map(k=>{const n=S.veh.filter(v=>!v.archived&&stOf[v.fin].k===k).length;return`<li class="hs-${k}"><i class="dot"></i><span>${HOFL[k][0].toUpperCase()+HOFL[k].slice(1)}</span><b class="num">${n}</b></li>`}).join('')}</ul>
  ${route.length?`<p class="muted">Rundgang heute: ${route.length} ${route.length===1?'Fahrzeug':'Fahrzeuge'} – die Nummern im Plan zeigen die Reihenfolge.</p>`:''}</div>`;
 return`<div class="head"><h2>Hofplan${S.site&&S.site!=='*'?` – ${E(S.site)}`:''}</h2><button class="btn np" onclick="go('tour')">${IC.route} Rundgang</button><button class="btn np" onclick="window.print()">${IC.print} Drucken</button></div>
 ${Z.length?`<div class="tools hof-tools np"><input id="hq" placeholder="Suchen: FIN, Modell, Kennzeichen, Stellplatz …" value="${E(S.hofQ)}">${route.length?`<button class="btn${S.hofRoute?' on':''}" aria-pressed="${S.hofRoute}" onclick="S.hofRoute=!S.hofRoute;render()">${IC.route} Route${S.hofRoute?' ausblenden':' zeigen'} <span class="muted">${route.length}</span></button>`:''}
  <div class="hlegend"><span class="hs-late"><i class="dot"></i>überfällig</span><span class="hs-soon"><i class="dot"></i>bald</span><span class="hs-ok"><i class="dot"></i>im Plan</span></div></div>
 ${mv?`<div class="hmove np" role="status">${IC.pin}<span><b>${vname(mv)}</b> umparken: freien Platz antippen${matchMedia('(pointer:fine)').matches?' oder das Auto hinziehen':''}.</span><button class="btn sm" onclick="S.hofMove=null;spotModal('${mv.fin}')">Anderer Platz …</button><button class="btn sm" onclick="hofMoveEnd()">Abbrechen</button></div>`:''}
 ${Z.length>1?`<div class="hztabs np" role="tablist" aria-label="Stellplatz-Gruppe">${Z.map(z=>{const nl=z.vs.filter(v=>stOf[v.fin].k==='late').length;return`<button role="tab" aria-selected="${z.k===S.hofZ}" class="${z.k===S.hofZ?'on':''}" onclick="S.hofZ=this.dataset.k;render()" data-k="${E(z.k)}">${nl?'<i class="dot"></i>':''}${E(hofZName(z))}${z.site?' · '+E(z.site):''}<span class="n">${z.vs.length}</span></button>`}).join('')}</div>`:''}
 <div class="hof${sv?' has-sel':''}${mv?' is-move':''}"><div class="hof-lot" id="hlot">${Z.map(zone).join('')}<svg class="hroute" id="hroute" aria-hidden="true"></svg></div><aside class="hpanel${sv?' open':''}">${panel}</aside></div>`:`<section class="panel"><p class="empty">Noch keine Fahrzeuge. Trage bei den Fahrzeugen einen Stellplatz ein, z. B. „GW Platz“ oder „Halle 2 · 14“ – dann erscheint hier der Hofplan.</p></section>`}`}

/* Route als gestrichelte Linie durch die nummerierten Fahrzeuge (nur sichtbare Plätze) */
function hofDraw(){const lot=$('hlot'),svg=$('hroute');if(!lot||!svg)return;const L=lot.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${L.width} ${L.height}`);
 if(!S.hofRoute||S.hofMove){svg.innerHTML='';return}
 const pts=[...lot.querySelectorAll('.hs .rn')].filter(e=>e.offsetParent).map(e=>({n:+e.textContent,r:e.parentNode.getBoundingClientRect()})).sort((a,b)=>a.n-b.n).map(p=>[p.r.left-L.left+p.r.width/2,p.r.top-L.top+p.r.height/2]);
 svg.innerHTML=pts.length>1?`<polyline points="${pts.map(p=>p.map(Math.round).join(',')).join(' ')}"/>`:''}
addEventListener('resize',()=>{if(S.view==='hof')hofDraw()});

/* Antippen: Fahrzeug auswählen – im Umpark-Modus den Platz als Ziel nehmen */
function hofTap(b){const f=b.dataset.fin;
 if(S.hofMove){if(f===S.hofMove){hofMoveEnd();return}if(b.classList.contains('tgt'))return hofMoveTo(S.hofMove,b);if(f){S.hofSel=f;render()}return}
 if(!f)return;S.hofSel=S.hofSel===f?null:f;render()}
function hofMoveStart(fin){S.hofMove=fin;S.hofSel=fin;render()}
function hofMoveEnd(){S.hofMove=null;render()}
let hofDragFin=null;
function hofDrag(e,b){if(!b.dataset.fin){e.preventDefault();return}hofDragFin=b.dataset.fin;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',b.dataset.fin)}catch(x){}
 const v=veh(hofDragFin);document.querySelectorAll('#hlot .hs').forEach(t=>{if(!t.dataset.fin&&t.dataset.spot&&(!t.dataset.site||t.dataset.site===siteOf(v)))t.classList.add('tgt')});b.classList.add('moving')}
function hofDragEnd(){hofDragFin=null;document.querySelectorAll('#hlot .hs').forEach(t=>t.classList.remove('tgt','over','moving'))}
function hofOver(e,b){if(hofDragFin&&b.classList.contains('tgt')){e.preventDefault();b.classList.add('over')}}
function hofDrop(e,b){e.preventDefault();const f=hofDragFin;hofDragEnd();if(f&&b.dataset.fin!==f)hofMoveTo(f,b)}

/* Speichern wie „Umparken“ im Fahrzeug, mit Rückgängig */
async function hofMoveTo(fin,b){const v=veh(fin),spot=b.dataset.spot||'',old={loc:v.loc||'',spot:v.spot||''},was=place(v);
 if(!spot)return;if(was===spot&&!v.loc)return hofMoveEnd();
 const occ=b.dataset.fin?S.veh.filter(x=>!x.archived&&x.fin!==fin&&place(x)===spot):[];
 if(occ.length&&!confirm(`Auf ${spot} steht schon ${occ.map(x=>vname(x).replace(/&amp;/g,'&')).join(', ')}. Trotzdem hierher umparken?`))return;
 try{await db.doc('vehicles/'+fin).update({loc:'',spot})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}
 log(fin,`Umgeparkt: ${was||'–'} → ${spot}`);v.loc='';v.spot=spot;S.hofMove=null;S.hofSel=fin;render();
 toast(`${vname(v).replace(/&amp;/g,'&')} steht jetzt auf ${spot}.`,async()=>{await db.doc('vehicles/'+fin).update(old);log(fin,`Umparken rückgängig: zurück auf ${was||'–'}`);v.loc=old.loc;v.spot=old.spot;render()})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.view==='hof'&&$('mod').hidden){if(S.hofMove){S.hofMove=null;render()}else if(S.hofSel){S.hofSel=null;render()}}});
/* Aus dem Fahrzeug heraus: Hofplan mit diesem Auto ausgewählt öffnen */
function hofShow(fin){const v=veh(fin);if(!v.fin)return;S.hofSel=fin;S.hofMove=null;S.hofQ='';S.hofZ=(S.site==='*'?siteOf(v):'')+'|'+(place(v)?placeZone(v):'∅');go('hof')}
