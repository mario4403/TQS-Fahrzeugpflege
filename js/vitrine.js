/* vitrine.js – Aussehen der App („Vitrine“): Das Bild steht im Vordergrund, daran erkennt man das Auto sofort.
   Hier stehen Startseite, Fahrzeugkarten, Fahrzeugliste und Fahrzeugakte, dazu die Bausteine, die sie gemeinsam haben.
   Regeln: Jedes Fahrzeug erscheint mit Bild. Es gibt nur drei Lagen, sichtbar als schmale Linie unter dem Bild:
   rot = überfällig, gelb = in den nächsten 7 Tagen, grau = im Plan. Reihenfolge der Angaben überall gleich:
   Bild, Name, FIN, Stellplatz, nächste Maßnahme, Fälligkeit. Farben, Schrift und Abstände: css/vitrine.css */
const pl=(n,one,many)=>`${n} ${n===1?one:many}`;

/* ---------- Fahrzeuge: nächste Maßnahme, Lage, Reihenfolge ---------- */
S.hSort=['due',1];
const SORTS=[['due','Dringend zuerst'],['name','Marke und Modell'],['place','Stellplatz'],['v12','12V-Batterie'],['deliv','Eingang']];
/* OT: nächste offene Maßnahme je Fahrzeug, RB: 12V-Messungen je Fahrzeug */
function hIdx(){const OT={},RB={};S.tasks.forEach(t=>{if(t.status!=='Erledigt'&&!t.removed&&(!OT[t.fin]||t.due<OT[t.fin].due))OT[t.fin]=t});readings().forEach(r=>{if(r.cat==='b12')(RB[r.t.fin]=RB[r.t.fin]||[]).push(r)});return{OT,RB}}
function hOrder(l,{OT,RB}){const[k,d]=S.hSort;if(!k)return l;const g={name:v=>`${v.brand} ${v.model}`,place:v=>place(v),due:v=>paused(v)||!OT[v.fin]?'':OT[v.fin].due,v12:v=>RB[v.fin]?RB[v.fin][RB[v.fin].length-1].v:'',deliv:v=>v.deliv||''}[k];
 return l.slice().sort((a,b)=>{const x=g(a),y=g(b);if(x===''||y==='')return(x==='')-(y==='');return(typeof x==='number'?x-y:NAT.compare(x,y))*d})}
function vSt(v,X){const t=paused(v)?null:X.OT[v.fin];if(!t)return{k:'none',t:null,d:null,l:paused(v)?'Wartung ausgesetzt':'nichts offen'};const d=dayDiff(t.due,TD());return{k:d<0?'late':d<=7?'soon':'ok',t,d,l:dueLbl(t.due)[1]}}
/* Lage nach der ersten Maßnahme einer Liste (Startseite, Rundgang, Kalender) */
const tSt=l=>{const o=l.filter(t=>t.status!=='Erledigt');if(!o.length)return'ok';const d=Math.min(...o.map(t=>dayDiff(t.due,TD())));return d<0?'late':d<=7?'soon':'ok'};

/* ---------- Gemeinsame Bausteine ---------- */
/* Fahrzeugname; kurze Wörter mit Bindestrich („e-tron“, „T-Roc“) nicht umbrechen */
const nameH=v=>vname(v).replace(/[^\s<>&;]*-[^\s<>&;]*/g,m=>m.length<13?`<span class="nb">${m}</span>`:m);
/* Bildfeld: Foto oder Zeichnung; ohne Foto mit kleinem Kamera-Knopf */
const picV=(v,x)=>`<div class="vk-w${picOf(v)?'':' dr'}">${carSVG(v)}${x||''}${picOf(v)||S.selMode||!v.fin?'':`<button class="vk-c" onclick="event.stopPropagation();photoAdd('${v.fin}')" title="Foto hinzufügen" aria-label="Foto von ${E(v.brand)} ${E(v.model)} hinzufügen">${IC.camera}</button>`}</div>`;
/* Öffnet das Fahrzeug zum Bearbeiten gleich mit der Fotoauswahl; wer die Auswahl abbricht, ist wieder in der Liste */
function photoAdd(fin){vehModal(fin);const i=$('vph');if(!i)return;const c=()=>closeM();i.addEventListener('cancel',c,{once:true});i.addEventListener('change',()=>i.removeEventListener('cancel',c),{once:true});i.click()}
/* 12V-Spannung in der Liste: nur wenn gemessen; „lädt“ steht nur hier */
function voltV(v,rs){const x=rs&&rs.length?rs[rs.length-1].v:null,t=x==null?'':String(x.toFixed(2)).replace('.',',')+' V';if(v.chg)return`<span class="vk-v ok">${['lädt',t].filter(Boolean).join(', ')}</span>`;
 return t?`<span class="vk-v${x<MEAS.b12.thr()?' low':''}">${t}${x<MEAS.b12.thr()?', laden':''}</span>`:''}
/* Hinweise, die man in der Liste sehen muss (nur wenn es etwas gibt) */
const flagsV=v=>[!v.used&&v.hand==='open'?'Übergabe ausständig':'',S.site==='*'?E(siteOf(v)):''].filter(Boolean).map(t=>`<span class="flg">${t}</span>`).join('')+missTag(v);
/* Maßnahmen einer Karte: höchstens o.max zeigen, der Rest ist aufklappbar */
function tasksH(v,tl,o){const G=tGroup(tl),cut=o.max&&!S.selMode&&!S.openG.has(v.fin)&&G.length>o.max+1,sh=cut?G.slice(0,o.max):G,r=G.length-sh.length;return`<ul class="tl">${sh.map(([t,n])=>taskLi(t,{cmp:1,vt:1,n})).join('')}</ul>${r?`<button class="vt-m" onclick="S.openG.add('${v.fin}');render()">${r} weitere anzeigen</button>`:''}`}
/* „Fahrzeug hinzufügen“ als kompaktes Menü (Startseite) */
const addDd=()=>dd(IC.plus+'<span class="l-d">Fahrzeug</span>'+IC.chevd,[[IC.plus,'Fahrzeug anlegen','vehModal()'],[IC.scan,'FIN scannen','scanModal()'],'-',[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()']],{b:'addb',title:'Fahrzeug hinzufügen'});
const headD=(h,sub,go)=>`<div class="head"><h2>${h}<span class="eye">${sub}</span></h2>${addDd()}${go?`<button class="btn p go" onclick="S.tourR='due';S.tourL='';go('tour')">${IC.route}<span>Rundgang starten</span></button>`:''}</div>`;
const selB=()=>S.selMode?'':`<button class="btn sm ib" onclick="selStart()" aria-label="Mehrere auswählen">${IC.sel}<span>Auswählen</span></button>`;
const dlH=(c,L)=>`<dl class="${c}">${L.map(([k,h])=>`<div><dt>${k}</dt><dd>${h}</dd></div>`).join('')}</dl>`;
const firstVeh=()=>`<section class="panel first"><h3>Noch keine Fahrzeuge</h3><p>Lege das erste Fahrzeug an. Sein Pflegeplan entsteht automatisch.</p><button class="btn p" onclick="vehModal()">${IC.plus} Erstes Fahrzeug anlegen</button></section>`;
/* Ladegerüst, solange noch keine Daten da sind */
const skelH=()=>`<div class="skel" role="status"><span class="sr">Daten werden geladen</span><i class="s-h"></i><i></i><div class="s-b"><i></i><i></i><i></i><i></i></div><div class="s-g">${'<div><i></i><i></i><i></i></div>'.repeat(8)}</div></div>`;

/* ---------- Karte mit Aufgaben (Startseite, Rundgang, Kalender) ----------
   o.max: höchstens so viele Maßnahmen zeigen · o.big: über die ganze Breite (Handy) · o.spot: Text statt des Stellplatzes
   o.k: Kennung der Liste, wenn dasselbe Auto auf einer Seite mehrmals vorkommt (überfällig und diese Woche, mehrere Tage) */
function rowV(v,tl,o){o=o||{};const sp=o.spot!==undefined?o.spot:place(v);
 return`<article class="vk st-${tSt(tl)}${o.big?' big':''}" data-k="${o.k||'v'}:${v.fin}" data-f="${v.fin}"><div class="vk-o" onclick="openVeh('${v.fin}')">${picV(v)}<div class="vk-l"><button class="vt-b" title="Fahrzeug öffnen">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div>${sp?`<div class="vk-p">${E(sp)}</div>`:''}</div></div>${tasksH(v,tl,o)}</article>`}

/* ---------- Startseite ---------- */
const stockL=(a,bl,pr)=>[['Batterie laden',bl.length,"goVeh('low')",1],['Übergabe ausständig',a.filter(v=>!v.used&&v.hand==='open').length,"goVeh('hopen')"],['Am Ladegerät',a.filter(v=>v.chg).length,"goVeh('chg')"],['Offene Probleme',pr.length,"go('prob')",1]];
function dash(){const T=TD(),a=S.veh.filter(v=>!v.archived),op=activeTasks().filter(t=>t.status!=='Erledigt'),bl=battLow(),pr=S.prob.filter(p=>p.status==='Offen'&&!veh(p.fin).archived),dstr=new Date().toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 if(!a.length)return headD('Willkommen',dstr)+firstVeh();
 const od=(x,y)=>x.due<y.due?-1:x.due>y.due?1:0,late=op.filter(t=>t.due<T).sort(od),nxA=op.filter(t=>t.due>=T).sort(od),glA=byVeh(late);
 const nv=glA.length,okI=okIc('dash|'+S.site,nv),td=op.filter(t=>t.due===T).length,wide=innerWidth>=2000,max=S.selMode?999:wide?13:7,mw=S.selMode?999:wide?16:innerWidth>760?10:6,gl=glA.slice(0,max),wk=nxA.filter(t=>dayDiff(t.due,T)<=7),W=byVeh(wk.length?wk:nxA.slice(0,4));
 return`${headD(nv?`${pl(nv,'Fahrzeug ist','Fahrzeuge sind')} überfällig`:td?`${pl(td,'Maßnahme','Maßnahmen')} heute fällig`:'Alles im Plan',dstr,nv||td)}
 <div class="bst">${stockL(a,bl,pr).map(([l,n,go,w])=>`<button class="${n?'':'z'}${w&&n?' w':''}" onclick="${go}"><b class="num" data-num>${n}</b><span>${l}</span></button>`).join('')}</div>
 ${gl.length?`<section class="panel wl" data-k="s:late"><div class="ph"><h3>Überfällig</h3>${selB()}${nv>gl.length?`<button class="btn sm" onclick="S.tourR='due';S.tourL='';go('tour')">Alle ${nv} Fahrzeuge</button>`:''}</div>${gl.map(([f,l],i)=>rowV(veh(f),l,{k:'l',max:2,big:!i&&!S.selMode})).join('')}</section>`:`<section class="panel wl-ok">${okI}<div><b>Nichts überfällig</b><span class="muted">${nxA.length?`Als Nächstes: ${E(nxA[0].title)}, ${dueLbl(nxA[0].due)[1]}`:'Keine offenen Maßnahmen'}</span></div></section>`}
 ${W.length?`<section class="panel wl" data-k="s:week"><div class="ph"><h3>${wk.length?'Diese Woche':'Als Nächstes'}</h3><button class="btn sm" onclick="go('cal')">Kalender</button>${W.length>mw&&wk.length?`<button class="btn sm" onclick="S.tourR='week';S.tourL='';go('tour')">Alle ${W.length} Fahrzeuge</button>`:''}</div>${W.slice(0,mw).map(([f,l])=>rowV(veh(f),l,{k:'w',max:2})).join('')}</section>`:''}${pkDash()}`}

/* ---------- Fahrzeuge: alle Karten ---------- */
const noVeh=()=>S.q||S.fl?`Kein Fahrzeug passt zu dieser Auswahl. <button class="link" onclick="S.q='';S.fl='';render()">Filter zurücksetzen</button>`:'Noch keine Fahrzeuge.';
const lBar=l=>`<div class="lbar"><span>${pl(l.length,'Fahrzeug','Fahrzeuge')}${S.fl||S.q?' in dieser Auswahl':''}</span><label>Sortieren<select id="hso" onchange="S.hSort=[this.value,1];render()">${SORTS.map(([k,n])=>`<option value="${k}" ${S.hSort[0]===k?'selected':''}>${n}</option>`).join('')}</select></label></div>`;
function fleetV(l,NT){const X=hIdx(),L=hOrder(l,X);if(!L.length)return`<p class="empty">${noVeh()}</p>`;
 return`${lBar(l)}<div class="vfg">${L.map(v=>{const s=vSt(v,X),f=flagsV(v);return`<article class="vk cl st-${s.k}" data-k="v:${v.fin}" data-f="${v.fin}" onclick="openVeh('${v.fin}')">${picV(v,NT[v.fin]?noteTag(v.fin,NT[v.fin]):'')}
 <div class="vk-l"><button class="fn-b">${nameH(v)}</button>${vrole(v)}<div>${finP(v.fin)}</div></div>
 <div class="vk-s"><b>${s.l}</b><span>${s.t?E(s.t.title):'&nbsp;'}</span></div><div class="vk-i"><span>${E(place(v))||'kein Stellplatz'}</span>${voltV(v,X.RB[v.fin])}</div>${f?`<div class="vk-f">${f}</div>`:''}</article>`}).join('')}</div>`}

/* ---------- Fahrzeugakte: großes Bild, daneben die Eckdaten ---------- */
/* Eckdaten: überall dieselben Angaben in derselben Reihenfolge */
const factsL=(v,b12,days)=>[['Stellplatz',`<button class="fx-b" onclick="spotModal('${v.fin}')" title="Stellplatz ändern">${E(place(v))||'festlegen'}${IC.edit}</button>`],['FIN',finP(v.fin)],v.plate?['Kennzeichen',E(v.plate)]:null,['Eingang',v.deliv?`<span class="num">${fmt(v.deliv)}</span>${days>0?`<small>${pl(days,'Tag','Tage')}</small>`:''}`:'–'],['12V-Batterie',`<button class="fx-b" onclick="S.tab='batt';render()" title="Verlauf zeigen">${b12.length?voltCell(v,b12):'keine Messung'}</button>`]].filter(Boolean);
function vdetV(v,{op,rs,tabH,body,more}){const T=TD(),nx=paused(v)?null:op.slice().sort((a,b)=>a.due<b.due?-1:1)[0],d=nx?dayDiff(nx.due,T):null,k=!nx?'none':d<0?'late':d<=7?'soon':'ok',od=op.filter(t=>t.due<T).length,b12=rs.filter(r=>r.cat==='b12'),ms=missingOf(v);
 const sub=[[v.variant,v.color,artL(v)].filter(Boolean).map(E).join(', '),v.archived?'Archiviert':'',v.chg?'Am Ladegerät':'',v.ev?'Elektro':v.hyb?'Hybrid':'',v.solar?'Solarpanel':''].filter(Boolean).join(', ');
 return`<div class="vtop"><button class="link" onclick="vBack()">${IC.chev}<span>${backL()}</span></button><span style="flex:1"></span><button class="btn" onclick="vehModal('${v.fin}')">${IC.edit}<span>Bearbeiten</span></button>${more}</div>
 <section class="vs st-${k}">${picV(v).replace('class="vk-w','class="vs-w')}<div class="vs-l"><h2>${nameH(v)}${vrole(v)}</h2><p>${sub}</p>${dlH('fx',factsL(v,b12,v.deliv?dayDiff(T,v.deliv):null))}</div></section>
 <div class="nxb st-${k}" data-k="nx:${nx?nx._id:''}"${nx?` data-nx="${nx._id}"`:''}>${nx?`${icon(catOf(nx))}<div class="nxb-t"><span>Als Nächstes</span><b>${E(nx.title)}</b></div><div class="nxb-d"><b>${dueP(nx)[1]}</b><span class="num">${fmt(nx.due)}${od>1?`, ${od-1} weitere überfällig`:''}</span></div><button class="btn p" onclick="quickDone('${nx._id}')">${IC.check} Erledigen</button>`:`<div class="nxb-t"><span>Als Nächstes</span><b>${paused(v)?'Wartung ausgesetzt':syncing[v.fin]&&!tasksOf(v.fin).length?'Pflegeplan wird erstellt …':'Keine offene Maßnahme'}</b></div>`}</div>
 ${ms.length?`<div class="vh-m">${IC.warn}<span>Es fehlt: ${E(ms.join(', '))}</span><button class="btn sm" onclick="vehModal('${v.fin}')">Ergänzen</button></div>`:''}<div class="acts rh">${chgToggle(v)}${v.used?'':handToggle(v)}</div><div class="rec"><div class="tabs" role="tablist">${tabH}</div><div class="rec-b">${body}</div></div>`}
/* Breite der Verläufe in der Akte, damit die Beschriftung lesbar bleibt (h: halbe Breite) */
const chartW=h=>{const W=innerWidth,a=Math.min(1100,W-(W>760?176:32));return Math.round(h?(a-40)/2:a)};

/* ---------- Anmeldung: drei Karten als Bild ---------- */
function loginPic(){const a=document.querySelector('#auth .a-side'),o=a.querySelector('.lp');if(o)return;a.querySelector('.brand').insertAdjacentHTML('afterend',`<div class="lp" aria-hidden="true">${[['late','kombi','#c0281e'],['soon','suv','#1f5f9c'],['ok','kompakt','#e8e6df']].map(([k,b,c])=>`<div class="vk st-${k}"><div class="vk-w dr">${carSVG({brand:'',model:'',body:b,colorHex:c})}</div></div>`).join('')}</div>`)}
