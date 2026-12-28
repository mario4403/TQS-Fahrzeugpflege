/* designs.js – gemeinsame Grundlage der neuen Designs („Vitrine“, „Wegweiser“, „Armaturenbrett“).
   Jedes Design hat eine eigene Datei (js/vitrine.js, js/wegweiser.js, js/armatur.js) und meldet dort seine Ansichten an:
     SK.<id> = { nav, dash, row, fleet, vdet, … }
   Die übrigen Dateien fragen mit sk('dash') nach, ob das gewählte Design eine eigene Ansicht hat; sonst gilt die gemeinsame.
   Regeln für alle drei: Jedes Fahrzeug erscheint mit Bild. Es gibt nur drei Lagen (überfällig, diese Woche, im Plan).
   Reihenfolge der Angaben überall gleich: Bild, Name, FIN, Stellplatz, nächste Maßnahme, Fälligkeit.
   Daten, Regeln und Speichern liegen außerhalb und sind für alle Designs dieselben. Aussehen: css/neu.css und css/<id>.css */
const SK={},sk=n=>(SK[SKN()]||{})[n];
const pl=(n,one,many)=>`${n} ${n===1?one:many}`;

/* ---------- Fahrzeuge: Reihenfolge, nächste Maßnahme je Fahrzeug ---------- */
S.hSort=['due',1];
function hIdx(){const OT={},RB={};S.tasks.forEach(t=>{if(t.status!=='Erledigt'&&!t.removed&&(!OT[t.fin]||t.due<OT[t.fin].due))OT[t.fin]=t});readings().forEach(r=>{if(r.cat==='b12')(RB[r.t.fin]=RB[r.t.fin]||[]).push(r)});return{OT,RB}}
function hOrder(l,{OT,RB}){const[k,d]=S.hSort;if(!k)return l;const g={name:v=>`${v.brand} ${v.model}`,place:v=>place(v),due:v=>paused(v)||!OT[v.fin]?'':OT[v.fin].due,v12:v=>RB[v.fin]?RB[v.fin][RB[v.fin].length-1].v:'',deliv:v=>v.deliv||''}[k];
 return l.slice().sort((a,b)=>{const x=g(a),y=g(b);if(x===''||y==='')return(x==='')-(y==='');return(typeof x==='number'?x-y:NAT.compare(x,y))*d})}
const noVeh=()=>S.q||S.fl?`Kein Fahrzeug passt zu dieser Auswahl. <button class="link" onclick="S.q='';S.fl='';render()">Filter zurücksetzen</button>`:'Noch keine Fahrzeuge.';
/* „Fahrzeug hinzufügen“ als kompaktes Menü (Startseite) */
const addDd=()=>dd(IC.plus+'<span class="l-d">Fahrzeug</span>'+IC.chevd,[[IC.plus,'Fahrzeug anlegen','vehModal()'],[IC.scan,'FIN scannen','scanModal()'],'-',[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()']],{b:'addb',title:'Fahrzeug hinzufügen'});

/* Fahrzeugname; kurze Wörter mit Bindestrich („e-tron“, „T-Roc“) nicht umbrechen */
const nameH=v=>vname(v).replace(/[^\s<>&;]*-[^\s<>&;]*/g,m=>m.length<13?`<span class="nb">${m}</span>`:m);

/* Seltene Seiten stehen am Computer im Menü rechts, am Handy im gemeinsamen Menü oben */
const restMenu=o=>dd(IC.menu+'<span class="lb">Mehr</span>',[[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()'],canTeam()?[IC.stat,'Auswertung',"go('stat')"]:null,canTeam()?[IC.user,'Mitarbeiter',"go('team')"]:null,[IC.set,'Einstellungen',"go('set')"],'-',[IC.user,E(me())+`<small>${E(S.acct.email||'')}</small>`,'profileModal()']],{b:'mnb'+(['stat','team','set'].includes(S.view)?' on':''),title:'Mehr',...o});

/* Neu zeichnen, wenn sich beim Ändern der Fenstergröße die Aufteilung des Designs ändert (z. B. Zahl der Tagesspalten) */
let skW='';addEventListener('resize',()=>{const f=sk('width'),k=f?f():'';if(k!==skW){skW=k;if(f)soon()}});

/* ---------- Gemeinsam: Lage eines Fahrzeugs, Kopfdaten der Akte, Bestand, Reihenfolge ---------- */
const LAGE={late:'Überfällig',soon:'Diese Woche',ok:'Im Plan',none:'Ohne Termin'};
function vSt(v,X){const t=paused(v)?null:X.OT[v.fin];if(!t)return{k:'none',t:null,d:null,l:paused(v)?'Wartung ausgesetzt':'nichts offen'};const d=dayDiff(t.due,TD());return{k:d<0?'late':d<=7?'soon':'ok',t,d,l:dueLbl(t.due)[1]}}
/* Lage nach der ersten Maßnahme einer Liste (Startseite, Rundgang, Kalender) */
const tSt=l=>{const o=l.filter(t=>t.status!=='Erledigt');if(!o.length)return'ok';const d=Math.min(...o.map(t=>dayDiff(t.due,TD())));return d<0?'late':d<=7?'soon':'ok'};
function recX(v,{op,rs}){const T=TD(),nx=paused(v)?null:op.slice().sort((a,b)=>a.due<b.due?-1:1)[0],d=nx?dayDiff(nx.due,T):null;
 return{v,nx,d,k:!nx?'none':d<0?'late':d<=7?'soon':'ok',l:nx?dueP(nx)[1]:paused(v)?'Wartung ausgesetzt':'nichts offen',c:nx?dueP(nx)[0]:'s-gr',od:op.filter(t=>t.due<T).length,b12:rs.filter(r=>r.cat==='b12'),hv:rs.filter(r=>r.cat==='hv'),days:v.deliv?dayDiff(T,v.deliv):null,ms:missingOf(v),
  sub:[v.variant,v.color,artL(v)].filter(Boolean).map(E).join(', '),tags:[v.archived?'Archiviert':'',v.chg?'Am Ladegerät':'',v.ev?'Elektro':v.hyb?'Hybrid':'',v.solar?'Solarpanel':''].filter(Boolean)}}
const missH=(v,ms)=>ms.length?`<div class="vh-m">${IC.warn}<span>Es fehlt: ${E(ms.join(', '))}</span><button class="btn sm" onclick="vehModal('${v.fin}')">Ergänzen</button></div>`:'';
const stockL=(a,bl,pr)=>[['Batterie laden',bl.length,"goVeh('low')",1],['Übergabe ausständig',a.filter(v=>!v.used&&v.hand==='open').length,"goVeh('hopen')"],['Am Ladegerät',a.filter(v=>v.chg).length,"goVeh('chg')"],['Offene Probleme',pr.length,"go('prob')",1]];
const SORTS=[['due','Dringend zuerst'],['name','Marke und Modell'],['place','Stellplatz'],['v12','12V-Batterie'],['deliv','Eingang']];
/* Eckdaten der Akte: überall dieselben Angaben in derselben Reihenfolge */
const factsL=(v,x)=>[['Stellplatz',`<button class="fx-b" onclick="spotModal('${v.fin}')" title="Stellplatz ändern">${E(place(v))||'festlegen'}${IC.edit}</button>`],['FIN',finP(v.fin)],v.plate?['Kennzeichen',E(v.plate)]:null,['Eingang',v.deliv?`<span class="num">${fmt(v.deliv)}</span>${x.days>0?`<small>${pl(x.days,'Tag','Tage')}</small>`:''}`:'–'],['12V-Batterie',`<button class="fx-b" onclick="S.tab='batt';render()" title="Verlauf zeigen">${x.b12.length?voltCell(v,x.b12):'keine Messung'}</button>`]].filter(Boolean);
const dlH=(c,L)=>`<dl class="${c}">${L.map(([k,h])=>`<div><dt>${k}</dt><dd>${h}</dd></div>`).join('')}</dl>`;
const nextH=x=>`<div class="nxb st-${x.k}">${x.nx?`${icon(catOf(x.nx))}<div class="nxb-t"><span>Als Nächstes</span><b>${E(x.nx.title)}</b></div><div class="nxb-d"><b>${x.l}</b><span class="num">${fmt(x.nx.due)}${x.od>1?`, ${x.od-1} weitere überfällig`:''}</span></div><button class="btn p" onclick="quickDone('${x.nx._id}')">${IC.check} Erledigen</button>`:`<div class="nxb-t"><span>Als Nächstes</span><b>${paused(x.v)?'Wartung ausgesetzt':'Keine offene Maßnahme'}</b></div>`}</div>`;
const vtopH=(v,more)=>`<div class="vtop"><button class="link" onclick="go('veh_l')">${IC.chev}<span>Alle<i> Fahrzeuge</i></span></button><span style="flex:1"></span><button class="btn" onclick="vehModal('${v.fin}')">${IC.edit}<span>Bearbeiten</span></button>${more}</div>`;
/* Hinweise, die man in der Liste sehen muss (nur wenn es etwas gibt) */
const flagsH=v=>[v.chg?'Am Ladegerät':'',!v.used&&v.hand==='open'?'Übergabe ausständig':'',S.site==='*'?E(siteOf(v)):''].filter(Boolean).map(t=>`<span class="flg">${t}</span>`).join('')+missTag(v);
/* Maßnahmen einer Zeile: höchstens o.max zeigen, der Rest ist aufklappbar */
function tasksH(v,tl,o){const cut=o.max&&!S.selMode&&!S.openG.has(v.fin)&&tl.length>o.max+1,sh=cut?tl.slice(0,o.max):tl,r=tl.length-sh.length;return`<ul class="tl">${sh.map(t=>taskLi(t,{cmp:1,vt:1})).join('')}</ul>${r?`<button class="vt-m" onclick="S.openG.add('${v.fin}');render()">${r} weitere anzeigen</button>`:''}`}
const lBar=l=>`<div class="lbar"><span>${pl(l.length,'Fahrzeug','Fahrzeuge')}${S.fl||S.q?' in dieser Auswahl':''}</span><label>Sortieren<select id="hso" onchange="S.hSort=[this.value,1];render()">${SORTS.map(([k,n])=>`<option value="${k}" ${S.hSort[0]===k?'selected':''}>${n}</option>`).join('')}</select></label></div>`;
const firstVeh=()=>`<section class="panel first"><h3>Noch keine Fahrzeuge</h3><p>Lege das erste Fahrzeug an. Sein Pflegeplan entsteht automatisch.</p><button class="btn p" onclick="vehModal()">${IC.plus} Erstes Fahrzeug anlegen</button></section>`;
const headD=(h,sub,go)=>`<div class="head"><h2>${h}<span class="eye">${sub}</span></h2>${addDd()}${go?`<button class="btn p go" onclick="S.tourR='due';S.tourL='';go('tour')">${IC.route}<span>Rundgang starten</span></button>`:''}</div>`;
const selB=()=>S.selMode?'':`<button class="btn sm ib" onclick="selStart()" aria-label="Mehrere auswählen">${IC.sel}<span>Auswählen</span></button>`;
/* Navigation: dieselben Punkte in allen drei Designs, seltene Seiten unter „Mehr“ */
const navL=(late,pr)=>[['dash','Start',IC.dash,late],['tour','Rundgang',IC.route],['hof','Hofplan',IC.hof],['cal','Kalender',IC.cal],['veh_l','Fahrzeuge',IC.car],['pk','Pickerl',IC.pk,pkCount()],['prob','Probleme',IC.warn,pr],['notes','Notizen',IC.note]].map(([v,l,ic,c])=>{const on=S.view===v||(v==='veh_l'&&S.view==='veh');
 return`<button class="nv${on?' on':''}"${on?' aria-current="page"':''} title="${l}" onclick="${v==='veh_l'?"goVeh('')":`go('${v}')`}">${ic}<span class="lb">${l}</span>${c?`<span class="nv-c num">${c}</span>`:''}</button>`}).join('');
function navFixN(){const n=$('nav');if(innerWidth>760){n.querySelector('.mnav').innerHTML=restMenu();n.querySelector('.me').remove()}}
/* Ladegerüst: f = Fächer (Vitrine), r = Zeilen */
const skelN=c=>`<div class="skel" role="status"><span class="sr">Daten werden geladen</span><i class="s-h"></i><div class="s-g ${c||'r'}">${'<div><i></i><i></i><i></i><i></i></div>'.repeat(7)}</div></div>`;
/* Bild auf der Anmeldeseite; nur die neuen Designs haben eines */
function loginPic(){const a=document.querySelector('#auth .a-side'),o=a.querySelector('.lp'),f=sk('login');if(o)o.remove();if(f)a.querySelector('.brand').insertAdjacentHTML('afterend',`<div class="lp" aria-hidden="true">${f()}</div>`)}

/* ---------- Vorschau in den Einstellungen: So sieht das jeweilige Design aus ---------- */
const skinPic=k=>{const r=(x,y,w,h,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`,L=(x,w,c,y0,n,g)=>[...Array(n)].map((_,i)=>r(x,y0+i*g,w,2,c)).join('');
 return`<svg viewBox="0 0 96 56" aria-hidden="true">${k==='klassisch'?r(0,0,96,56,'#f2f5f8')+r(0,0,22,56,'#0e1a24')+L(4,14,'#5d7080',8,5,7)+r(27,6,20,9,'#fff','rx="2"')+r(50,6,20,9,'#fff','rx="2"')+r(73,6,19,9,'#0c6fa4','rx="2"')+r(27,19,65,32,'#fff','rx="3"')+L(31,40,'#c7d1da',25,4,7)
 :k==='pruef'?r(0,0,96,56,'#f3f5f8')+r(0,0,96,9,'#0f2236')+r(6,7.5,12,1.5,'#f9c23c')+r(5,14,86,10,'#fff','rx="2"')+r(5,28,60,24,'#fff','rx="2"')+r(69,28,22,24,'#fff','rx="2"')+L(9,34,'#c3ccd6',33,3,7)+r(74,16.5,14,5,'#f9c23c','rx="1"')
 :k==='vitrine'?r(0,0,96,56,'#fff')+r(0,0,11,56,'#3d1b3a')+L(3,5,'#cdb4ca',7,6,8)+[['#f7c9c1','#c0392b'],['#f7c9c1','#fff'],['#ffe39a','#2b5f8f'],['#e6e9e7','#333']].map(([b,c],i)=>r(15+i*20,6,19,15,b)+r(18+i*20,14,13,4,c,'rx="1.5" stroke="#222" stroke-width=".5"')).join('')+r(15,21,79,2,'#3d1b3a')+[0,1,2,3].map(i=>r(15+i*20,25.5,13,1.6,'#555')+r(15+i*20,29,9,1.4,'#aaa')).join('')+[0,1,2,3].map(i=>r(15+i*20,35,19,13,'#e6e9e7')+r(18+i*20,42,13,4,['#777','#fff','#b33','#2a6'][i],'rx="1.5" stroke="#222" stroke-width=".5"')).join('')+r(15,48,79,2,'#3d1b3a')
 :k==='wegweiser'?r(0,0,96,56,'#fff')+r(4,0,2,56,'#a9b0b3')+[0,1,2,3,4].map(i=>r(2,5+i*9,21,7,i?'#0b4ea2':'#fff','rx="1" stroke="#0b4ea2" stroke-width=".8"')).join('')+'<path d="M31.5 5h5l3.5 3.5v5L36.500 17h-5L28 13.500v-5z" fill="#c1121c"/><path d="m61 5 6.500 12h-13z" fill="#ffc600" stroke="#111" stroke-width=".6"/>'+r(76,5,12,12,'#0b4ea2','rx="1"')+[0,1,2].map(i=>[28,52,76].map(x=>r(x,23+i*10,8,4,i%2?'#c33':'#789','rx="1"')+r(x+10,23+i*10,8,1.500,'#333')+r(x+10,26+i*10,6,1.300,'#aaa')).join('')).join('')
 :r(0,0,96,56,'#f3f5f4')+r(0,0,96,32,'#86c9c1')+[0,1,2,3,4,5].map(i=>r(6+i*11,3,10,4,i?'#fbfaf2':'#141414','rx="1"')).join('')+[17,40,63].map((x,i)=>`<circle cx="${x}" cy="20" r="9" fill="#141414" stroke="#e8ebea" stroke-width="1.500"/><path d="M${x} 20 ${x+[5,-4,1][i]} ${20-[3,5,7][i]}" stroke="#e23b2a" stroke-width="1.200"/>`).join('')+[0,1].map(i=>r(6,36+i*9,12,5,i?'#c33':'#789','rx="1.500"')+r(22,36+i*9,26,1.800,'#333')+r(22,39.500+i*9,18,1.400,'#aaa')+r(62,37+i*9,28,3,'#141414','rx="1"')+r(66+i*12,36+i*9,1.200,5,'#e23b2a')).join('')}</svg>`};
