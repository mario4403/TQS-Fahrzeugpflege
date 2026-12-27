/* designs.js – gemeinsame Grundlage der neuen Designs („Serviceheft“, „Stecktafel“, „Fahrplan“).
   Jedes Design hat eine eigene Datei (js/heft.js, js/tafel.js, js/fahrplan.js) und meldet dort seine Ansichten an:
     SK.<id> = { nav, dash, tour, row, fleet, vdet, … }
   Die übrigen Dateien fragen mit sk('dash') nach, ob das gewählte Design eine eigene Ansicht hat; sonst gilt die gemeinsame.
   Daten, Regeln und Speichern liegen außerhalb und sind für alle Designs dieselben. Aussehen: css/<id>.css */
const SK={},sk=n=>(SK[SKN()]||{})[n];
const pl=(n,one,many)=>`${n} ${n===1?one:many}`;

/* ---------- Fahrzeuge: Schnellfilter, Reihenfolge, nächste Maßnahme je Fahrzeug ---------- */
function facets(){const A=S.veh.filter(v=>!v.archived),T=TD(),lt=new Set(activeTasks().filter(t=>t.status!=='Erledigt'&&t.due<T).map(t=>t.fin)),c=f=>A.filter(f).length;
 return[['late','Überfällig',c(v=>lt.has(v.fin))],['low','Batterie laden',battLow().length],['hopen','Übergabe ausständig',c(v=>!v.used&&v.hand==='open')],['chg','Am Ladegerät',c(v=>v.chg)],['prob','Offenes Problem',new Set(S.prob.filter(p=>p.status==='Offen'&&!veh(p.fin).archived).map(p=>p.fin)).size],['notes','Mit Notiz',new Set(S.notes.filter(n=>n.fin).map(n=>n.fin)).size]].filter(x=>x[2]||S.fl===x[0])}
function facH(){const F=facets();return F.length?`<div class="fac" role="group" aria-label="Schnellfilter">${F.map(([k,l,n])=>`<button aria-pressed="${S.fl===k}" class="${S.fl===k?'on':''}" onclick="S.fl='${S.fl===k?'':k}';render()">${l} <b class="num">${n}</b></button>`).join('')}</div>`:''}
S.hSort=['',1];
function hSort(k){S.hSort=S.hSort[0]===k?(S.hSort[1]>0?[k,-1]:['',1]):[k,1];render()}
function hIdx(){const OT={},RB={};S.tasks.forEach(t=>{if(t.status!=='Erledigt'&&!t.removed&&(!OT[t.fin]||t.due<OT[t.fin].due))OT[t.fin]=t});readings().forEach(r=>{if(r.cat==='b12')(RB[r.t.fin]=RB[r.t.fin]||[]).push(r)});return{OT,RB}}
function hOrder(l,{OT,RB}){const[k,d]=S.hSort;if(!k)return l;const g={name:v=>`${v.brand} ${v.model}`,place:v=>place(v),due:v=>paused(v)||!OT[v.fin]?'':OT[v.fin].due,v12:v=>RB[v.fin]?RB[v.fin][RB[v.fin].length-1].v:'',deliv:v=>v.deliv||''}[k];
 return l.slice().sort((a,b)=>{const x=g(a),y=g(b);if(x===''||y==='')return(x==='')-(y==='');return(typeof x==='number'?x-y:NAT.compare(x,y))*d})}
const sortTh=(k,n,c)=>`<th scope="col" class="${c||''}" aria-sort="${S.hSort[0]===k?(S.hSort[1]>0?'ascending':'descending'):'none'}"><button onclick="hSort('${k}')" title="Sortieren">${n}${IC.chevd}</button></th>`;
const noVeh=()=>S.q||S.fl?`Kein Fahrzeug passt zu dieser Auswahl. <button class="link" onclick="S.q='';S.fl='';render()">Filter zurücksetzen</button>`:'Noch keine Fahrzeuge.';
/* „Fahrzeug hinzufügen“ als kompaktes Menü (Startseite) */
const addDd=()=>dd(IC.plus+'<span class="l-d">Fahrzeug</span>'+IC.chevd,[[IC.plus,'Fahrzeug anlegen','vehModal()'],[IC.scan,'FIN scannen','scanModal()'],'-',[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()']],{b:'addb',title:'Fahrzeug hinzufügen'});
const wdS=d=>new Date(d+'T12:00:00').toLocaleDateString('de-AT',{weekday:'short'}).replace('.','').slice(0,2);
const dLong=d=>new Date(d+'T12:00:00').toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long'});

/* Seltene Seiten stehen am Computer im Menü rechts, am Handy im gemeinsamen Menü oben */
const restMenu=o=>dd(IC.menu+'<span class="lb">Mehr</span>',[[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()'],canTeam()?[IC.stat,'Auswertung',"go('stat')"]:null,canTeam()?[IC.user,'Mitarbeiter',"go('team')"]:null,[IC.set,'Einstellungen',"go('set')"],'-',[IC.user,E(me())+`<small>${E(S.acct.email||'')}</small>`,'profileModal()']],{b:'mnb'+(['stat','team','set'].includes(S.view)?' on':''),title:'Mehr',...o});

/* Neu zeichnen, wenn sich beim Ändern der Fenstergröße die Aufteilung des Designs ändert (z. B. Zahl der Tagesspalten) */
let skW='';addEventListener('resize',()=>{const f=sk('width'),k=f?f():'';if(k!==skW){skW=k;if(f)soon()}});

/* ---------- Vorschau in den Einstellungen: So sieht das jeweilige Design aus ---------- */
const skinPic=k=>{const r=(x,y,w,h,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`,L=(x,w,c,y0,n,g)=>[...Array(n)].map((_,i)=>r(x,y0+i*g,w,2,c)).join('');
 return`<svg viewBox="0 0 96 56" aria-hidden="true">${k==='klassisch'?r(0,0,96,56,'#f2f5f8')+r(0,0,22,56,'#0e1a24')+L(4,14,'#5d7080',8,5,7)+r(27,6,20,9,'#fff','rx="2"')+r(50,6,20,9,'#fff','rx="2"')+r(73,6,19,9,'#0c6fa4','rx="2"')+r(27,19,65,32,'#fff','rx="3"')+L(31,40,'#c7d1da',25,4,7)
 :k==='pruef'?r(0,0,96,56,'#f3f5f8')+r(0,0,96,9,'#0f2236')+r(6,7.5,12,1.5,'#f9c23c')+r(5,14,86,10,'#fff','rx="2"')+r(5,28,60,24,'#fff','rx="2"')+r(69,28,22,24,'#fff','rx="2"')+L(9,34,'#c3ccd6',33,3,7)+r(74,16.5,14,5,'#f9c23c','rx="1"')
 :k==='tafel'?r(0,0,96,56,'#d9dedc')+r(0,48,96,8,'#20272a')+[0,1,2,3,4,5].map(i=>r(5+i*15,6,13,38,'#c6cdca')).join('')+[[0,0,'#f7d038'],[0,1,'#54a6e8'],[0,2,'#fff'],[0,3,'#e8662e'],[1,0,'#f7d038'],[2,0,'#3fa37a'],[2,1,'#f7d038'],[3,0,'#fff'],[4,0,'#f0a8da'],[4,1,'#54a6e8'],[5,0,'#f7d038']].map(([x,y,c])=>r(5.5+x*15,8+y*7,12,5.5,c,'stroke="#20272a" stroke-width=".5"')).join('')+[8,23,38,53].map((x,i)=>r(x,51,9,2,i?'#7d878b':'#fff')).join('')
 :k==='fahrplan'?r(0,0,96,56,'#fff')+r(0,0,96,24,'#ffd400')+r(6,4,8,1.5,'#000')+r(18,4,8,1.5,'#000')+r(30,4,8,1.5,'#000')+r(6,11,30,8,'#000')+r(6,28,84,1.5,'#000')+[0,1,2].map(i=>r(6,32+i*8,9,5,'#000')+r(24,33+i*8,34,2,'#000')+r(80,32+i*8,10,4,'#000')+r(24,38.4+i*8,66,.5,'#999')).join('')
 :r(0,0,96,56,'#fff')+r(0,0,20,56,'#083829')+L(4,12,'#7fa393',10,5,7)+r(26,7,34,4,'#12211a')+[...Array(8)].map((_,i)=>r(26+i*8.2,15,7,7,i?'#e7ecea':'#b3221b')).join('')+r(26,27,64,1,'#12211a')+[0,1,2].map(i=>r(26,32+i*8,30,2,'#8d9c94')+r(84,30.5+i*8,5,5,'none','stroke="#0b4a36" stroke-width="1"')+r(26,37.5+i*8,64,.5,'#d9e0dc')).join('')}</svg>`};
