/* fahrzeuge.js – Maßnahmen- und Fahrzeug-Dialoge, Fotos, FIN-Auswertung, Erhaltungsladung */
/* ---------- Aufgaben-Modal ---------- */
function taskModal(id){const t=S.tasks.find(x=>x._id===id);if(!t)return;const v=veh(t.fin),c=catOf(t),[sc,sl]=st(t),bat=isMeas(c);
 modal(`<header><div style="flex:1"><span class="tag ac">${icon(c)} ${CAT[c]}</span><h3 style="margin-top:8px">${E(t.title)}</h3><span class="muted">${E(t.when||'')}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb">
  <div class="prev">${carSVG(v)}<div><b>${vname(v)}${vrole(v)}</b><br><span class="mono">${E(t.fin)}</span><br><small>Fällig ${fmt(t.due)} · ${rel(t.due)}</small> <span class="pill ${sc}">${sl}</span></div></div>
  ${bat?`<div class="meas"><label class="f">${MEAS[c].lbl}<input id="tv" inputmode="decimal" placeholder="${measPh(c,v)}" value="${E(t.val)}"></label>
   <span class="hint">${MEAS[c].hint(v)}</span><span class="warn" id="tvw"></span></div>`:''}
  <div class="fg"><label class="f">Status<select id="ts">${['Offen','In Bearbeitung','Erledigt'].map(s=>`<option ${(t.status==='Offen'?'Erledigt':t.status)===s?'selected':''}>${s}</option>`).join('')}</select></label>
  <label class="f">Durchgeführt am<input type="date" id="td" value="${t.done||TD()}"></label>
  <label class="f full">Mitarbeiter:in<input id="tw" value="${E(t.who||me())}"></label>
  <label class="f full">Bemerkung<textarea id="tn" rows="2">${E(t.note)}</textarea></label></div>
 </div>
 <footer>${t.manual?`<button class="btn" style="margin-right:auto;color:var(--ba)" onclick="delManual('${t._id}')">Löschen</button>`:t.status!=='Erledigt'&&t.due<TD()?`<button class="btn" style="margin-right:auto;color:var(--ba)" onclick="closeM();removeTasks(['${t._id}'])">Löschen</button>`:''}<button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="tsv" onclick="saveTask('${t._id}')">Speichern</button></footer>`);
 if(bat){const chk=()=>{const n=pnum($('tv').value);$('tvw').textContent=lowV(c,n,v)?MEAS[c].warn:''};$('tv').addEventListener('input',chk);chk()}}
async function saveTask(id){const t=S.tasks.find(x=>x._id===id),c=catOf(t),bat=isMeas(c),s=$('ts').value;let d=$('td').value;if(s==='Erledigt'&&!d)d=TD();
 let val='';if(bat){const raw=$('tv').value.trim();if(raw){const n=pnum(raw);if(!valOk(c,n)){$('tvw').textContent=MEAS[c].err;return}val=String(n)}}
 const neu={status:s,done:s==='Erledigt'?d:'',who:$('tw').value,val,note:$('tn').value,cat:c},alt={status:t.status||'Offen',done:t.done||'',who:t.who||'',val:t.val||'',note:t.note||'',cat:c};busy('tsv',true);
 try{await db.doc('tasks/'+id).update(neu)}catch(e){busy('tsv',false);toast('Speichern nicht möglich: keine Schreibrechte.');return}
 log(t.fin,`${t.title}: ${s}${val?' ('+valTxt(c,val)+')':''}`);mHide();mReturn();if(s==='Erledigt'&&t.status!==s)tick([id]);
 const n=pnum(val);if(lowV(c,n,veh(t.fin)))chargeAlert(c,n,t.fin);else soon();
 toast(s==='Erledigt'&&alt.status!==s?`„${t.title}“ erledigt${val?' · '+valTxt(c,val):''}`:'Gespeichert.',async()=>{await db.doc('tasks/'+id).update(alt);log(t.fin,`${t.title}: Änderung rückgängig gemacht`)})}

/* ---------- Eigene Maßnahme (außerhalb des TQS-Intervalls) ---------- */
const MANUAL=[['reinigung','Fahrzeugwäsche'],['b12','12V-Batterie prüfen / laden'],['hv','HV-Batterie prüfen / laden'],['reifen','Reifendruck kontrollieren'],['bremse','Bremsen freibremsen'],['folie','Folie applizieren'],['sonst','Sonstige Maßnahme']];
function manualModal(fin){const v=veh(fin);if(!v.fin)return;
 const hv=v.hyb||v.ev,opts=MANUAL.filter(o=>o[0]!=='hv'||hv);
 modal(`<header><div style="flex:1"><h3>Maßnahme hinzufügen</h3><span class="muted">${vname(v)}${vrole(v)} · <span class="mono">${E(fin)}</span></span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><div class="fg">
  <label class="f full">Art der Maßnahme<select id="mc">${opts.map((o,i)=>`<option value="${i}">${o[1]}</option>`).join('')}</select></label>
  <label class="f full">Bezeichnung<input id="mt" value="${E(opts[0][1])}"></label>
  <label class="f">Status<select id="ms"><option>Erledigt</option><option value="Offen">Geplant (offen)</option></select></label>
  <label class="f"><span id="mdl">Durchgeführt am</span><input type="date" id="md" value="${TD()}"></label>
  <label class="f full" id="mvw" hidden><span id="mvl"></span><input id="mv" inputmode="decimal"></label>
  <span class="warn" id="mvx"></span>
  <label class="f full">Mitarbeiter:in<input id="mw" value="${E(me())}"></label>
  <label class="f full">Bemerkung<textarea id="mn" rows="2"></textarea></label>
 </div><span class="hint">Eigene Maßnahmen ändern den TQS-Pflegeplan nicht und werden bei einer Neuberechnung nicht gelöscht.</span></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="mnsv" onclick="saveManual('${fin}')">Hinzufügen</button></footer>`);manualModal.k='m'+newId();
 let last=opts[0][1];
 const upd=()=>{const o=opts[+$('mc').value],c=o[0],bat=isMeas(c),done=$('ms').value==='Erledigt';
  if($('mt').value===last||!$('mt').value.trim())$('mt').value=o[1];last=o[1];
  $('mdl').textContent=done?'Durchgeführt am':'Geplant für';
  $('mvw').hidden=!(bat&&done);if(bat){$('mvl').textContent=MEAS[c].ql.replace(')',', optional)');$('mv').placeholder=measPh(c,v)}};
 $('mc').addEventListener('change',upd);$('ms').addEventListener('change',upd);upd();
 manualModal.opts=opts}
async function saveManual(fin){const o=manualModal.opts[+$('mc').value],c=o[0],bat=isMeas(c),done=$('ms').value==='Erledigt',d=$('md').value||TD(),title=$('mt').value.trim()||o[1];
 let val='';if(bat&&done){const raw=$('mv').value.trim();if(raw){const n=pnum(raw);if(!valOk(c,n)){$('mvx').textContent=MEAS[c].err;return}val=String(n)}}
 const k=manualModal.k,id=fin+'_'+k;busy('mnsv',true);
 try{await db.doc('tasks/'+id).set({fin,k,cat:c,title,when:'Eigene Maßnahme',manual:true,due:d,status:done?'Erledigt':'Offen',done:done?d:'',who:$('mw').value,val,note:$('mn').value,by:me(),created:new Date().toISOString()})}catch(e){busy('mnsv',false);return toast('Speichern nicht möglich: keine Schreibrechte.')}
 log(fin,`Eigene Maßnahme ${done?'durchgeführt':'geplant'}: ${title}${val?' ('+valTxt(c,val)+')':''}`);
 if(done&&S.planF==='open')S.planF='all';
 mHide();mReturn();const n=pnum(val);if(lowV(c,n,veh(fin)))chargeAlert(c,n,fin);else render();
 toast('Maßnahme hinzugefügt.',async()=>{await db.doc('tasks/'+id).delete();log(fin,'Eigene Maßnahme wieder entfernt: '+title)})}
async function removeTasks(ids){const ts=ids.map(id=>S.tasks.find(t=>t._id===id)).filter(t=>t&&t.status!=='Erledigt');if(!ts.length)return;tick(ts.map(t=>t._id),'li-del');
 const now=new Date().toISOString(),bad=await writeAll(ts.map(t=>[...(t.manual?['delete','tasks/'+t._id,undefined]:['update','tasks/'+t._id,{removed:true,removedAt:now,removedBy:me()}]),t.fin,`Überfällige Maßnahme gelöscht: ${t.title} (geplant ${fmt(t.due)})`])),done=ts.filter(t=>!bad.has('tasks/'+t._id));
 if(done.length<ts.length){holdR=0;render();toast('Löschen nicht möglich: keine Schreibrechte.')}soon();
 if(!done.length)return;
 toast(done.length===1?`„${done[0].title}“ gelöscht`:`${done.length} Maßnahmen gelöscht`,async()=>{
  await writeAll(done.map(t=>{const{_id,...d}=t;return[...(t.manual?['set','tasks/'+_id,d]:['update','tasks/'+_id,{removed:false,removedAt:'',removedBy:''}]),t.fin,`Löschen rückgängig gemacht: ${t.title}`]}));toast('Wiederhergestellt.')})}
async function restoreTasks(ids){const ts=ids.map(id=>(S.taskAll||[]).find(t=>t._id===id)).filter(t=>t&&t.removed);if(!ts.length)return;
 const bad=await writeAll(ts.map(t=>['update','tasks/'+t._id,{removed:false,removedAt:'',removedBy:''},t.fin,`Gelöschte Maßnahme wiederhergestellt: ${t.title}`]));if(bad.size===ts.length)return toast('Wiederherstellen nicht möglich: keine Schreibrechte.');
 const fins=[...new Set(ts.map(t=>t.fin))];for(const f of fins){const v=veh(f);if(v.fin)await sync(v)}
 toast(ts.length===1?`„${ts[0].title}“ wiederhergestellt`:`${ts.length} Maßnahmen wiederhergestellt`)}
async function delManual(id){const t=S.tasks.find(x=>x._id===id);if(!t||!t.manual)return;const{_id,...d}=t;closeM();tick([id],'li-del');
 try{await db.doc('tasks/'+id).delete()}catch(e){holdR=0;render();return toast('Löschen nicht möglich: keine Schreibrechte.')}
 log(t.fin,'Eigene Maßnahme gelöscht: '+t.title);soon();toast(`„${t.title}“ gelöscht`,async()=>{await db.doc('tasks/'+id).set(d);log(t.fin,'Löschen rückgängig gemacht: '+t.title)})}

/* ---------- Fahrzeug-Modal ---------- */
/* Marken: Gesamtliste (markenoffen), im Formular als feste Auswahl; welche angezeigt werden, steht in den Einstellungen */
/* Konzerne und ihre Marken (alphabetisch, kein Hersteller bevorzugt) */
const BRAND_GROUPS=[['Aston Martin',['Aston Martin']],['BMW Group',['BMW','Mini','Rolls-Royce']],['BYD',['BYD']],['Ferrari',['Ferrari']],['Ford',['Ford']],
 ['Geely',['Lynk & Co','Polestar','smart','Volvo','Zeekr']],['Honda',['Honda']],['Hyundai Motor Group',['Genesis','Hyundai','Kia']],['Isuzu',['Isuzu']],['Iveco',['Iveco']],['KGM',['KGM (SsangYong)']],
 ['Mazda',['Mazda']],['Mercedes-Benz Group',['Mercedes-Benz']],['Mitsubishi',['Mitsubishi']],['Nissan',['Nissan']],['Renault Group',['Alpine','Dacia','Renault']],['SAIC',['MG']],
 ['Stellantis',['Abarth','Alfa Romeo','Citroën','DS','Fiat','Jeep','Lancia','Leapmotor','Maserati','Opel','Peugeot']],['Subaru',['Subaru']],['Suzuki',['Suzuki']],['Tata (JLR)',['Jaguar','Land Rover']],
 ['Tesla',['Tesla']],['Toyota',['Lexus','Toyota']],['Volkswagen AG',['Audi','Bentley','Cupra','Lamborghini','Porsche','Seat','Škoda','Volkswagen','VW Nutzfahrzeuge']],['Xpeng',['Xpeng']]];
const BRAND_ALL=BRAND_GROUPS.flatMap(g=>g[1]).sort((a,b)=>a.localeCompare(b,'de'));
/* Modelle je Marke (Auswahlliste im Fahrzeugformular). Marken ohne Liste (eigene Marken) bekommen ein Textfeld. */
const MODELS={"Audi":["50","80","90","100","200","A1","A2","A3","A4","A4 allroad","A5","A6","A6 allroad","A6 e-tron","A7","A8","Cabriolet","Coupé","e-tron","e-tron GT","Q2","Q3","Q4 e-tron","Q5","Q6 e-tron","Q7","Q8","Q8 e-tron","quattro","R8","RS2","RS3","RS4","RS5","RS6","RS7","RS Q3","RS Q8","RS e-tron GT","S1","S2","S3","S4","S5","S6","S7","S8","SQ2","SQ5","SQ6","SQ7","SQ8","TT","TTS","TT RS","V8"],"Bentley":["Arnage","Azure","Bentayga","Brooklands","Continental","Continental GT","Continental GTC","Continental Flying Spur","Eight","Flying Spur","Mulsanne","Turbo R"],"Cupra":["Ateca","Born","Formentor","Leon","Leon Sportstourer","Raval","Tavascan","Terramar"],"Lamborghini":["350 GT","400 GT","Aventador","Countach","Diablo","Espada","Gallardo","Huracán","Jalpa","Jarama","LM002","Miura","Murciélago","Revuelto","Sián","Temerario","Urraco","Urus"],"Porsche":["356","718 Boxster","718 Cayman","911","912","914","918 Spyder","924","928","944","959","968","Boxster","Carrera GT","Cayenne","Cayman","Macan","Panamera","Taycan"],"Seat":["Alhambra","Altea","Altea XL","Arona","Arosa","Ateca","Cordoba","Exeo","Ibiza","Inca","Leon","Leon ST","Malaga","Marbella","Mii","Ronda","Tarraco","Terra","Toledo"],"Škoda":["105","120","130","135","136","Citigo","Elroq","Enyaq","Enyaq Coupé","Fabia","Favorit","Felicia","Kamiq","Karoq","Kodiaq","Octavia","Rapid","Roomster","Scala","Superb","Yeti"],"Volkswagen":["181","Amarok","Arteon","Beetle","Bora","Caddy","CC","Corrado","Eos","Fox","Golf","Golf Plus","Golf Sportsvan","ID.3","ID.4","ID.5","ID.6","ID.7","Jetta","Käfer","Karmann Ghia","Lupo","New Beetle","Passat","Passat CC","Phaeton","Polo","Santana","Scirocco","Sharan","T-Cross","T-Roc","Taigo","Tayron","Tiguan","Tiguan Allspace","Touareg","Touran","up!","Vento","XL1"],"VW Nutzfahrzeuge":["Amarok","Caddy","Caddy Cargo","Caddy California","California","Caravelle","Crafter","Grand California","ID. Buzz","ID. Buzz Cargo","LT","Multivan","T1","T2","T3","T4","T5","T6","T6.1","T7","Transporter"],"Abarth":["124 Spider","500","500C","500e","595","595C","600e","695","695C","Grande Punto","Punto Evo"],"Alfa Romeo":["33","75","90","145","146","147","155","156","159","164","166","4C","8C","Alfasud","Alfetta","Brera","Giulia","Giulietta","GT","GTV","Junior","MiTo","Montreal","Spider","Stelvio","Tonale"],"Citroën":["2CV","Ami","AX","Axel","Berlingo","BX","C1","C2","C3","C3 Aircross","C3 Picasso","C3 Pluriel","C4","C4 Aircross","C4 Cactus","C4 Picasso","C4 SpaceTourer","C4 X","C5","C5 Aircross","C5 X","C6","C8","CX","DS","ë-C3","ë-C3 Aircross","ë-C4","ë-C4 X","Evasion","Grand C4 Picasso","Grand C4 SpaceTourer","GS","GSA","Jumper","Jumpy","Nemo","Saxo","SM","SpaceTourer","Visa","Xantia","XM","Xsara","Xsara Picasso","ZX"],"DS":["DS 3","DS 3 Crossback","DS 4","DS 4 Crossback","DS 5","DS 7","DS 7 Crossback","DS 9","DS N°4","DS N°8"],"Fiat":["124","124 Spider","126","127","128","130","131","132","500","500C","500e","500L","500X","600","600e","850","Barchetta","Brava","Bravo","Cinquecento","Coupé","Croma","Doblo","Ducato","Fiorino","Freemont","Fullback","Grande Panda","Grande Punto","Idea","Linea","Marea","Multipla","Panda","Punto","Punto Evo","Qubo","Regata","Ritmo","Scudo","Sedici","Seicento","Stilo","Talento","Tempra","Tipo","Topolino","Ulysse","Uno","X1/9"],"Jeep":["Avenger","Cherokee","CJ","Commander","Compass","Gladiator","Grand Cherokee","Grand Wagoneer","Patriot","Renegade","Wagoneer","Wagoneer S","Willys","Wrangler"],"Lancia":["Beta","Dedra","Delta","Flaminia","Flavia","Fulvia","Gamma","Kappa","Lybra","Musa","Phedra","Prisma","Stratos","Thema","Thesis","Voyager","Y","Ypsilon","Zeta"],"Leapmotor":["B10","C01","C10","C11","C16","T03"],"Maserati":["3200 GT","4200 GT","Barchetta","Biturbo","Bora","Coupé","Ghibli","GranCabrio","GranSport","GranTurismo","Grecale","Indy","Karif","Khamsin","Kyalami","Levante","MC12","MC20","MCPura","Merak","Quattroporte","Shamal","Spyder"],"Opel":["Adam","Admiral","Agila","Ampera","Ampera-e","Antara","Arena","Ascona","Astra","Calibra","Campo","Cascada","Combo","Commodore","Corsa","Crossland","Crossland X","Diplomat","Frontera","Grandland","Grandland X","GT","Insignia","Kadett","Karl","Kapitän","Manta","Meriva","Mokka","Mokka X","Monterey","Monza","Movano","Omega","Rekord","Rocks-e","Senator","Signum","Sintra","Speedster","Tigra","Vectra","Vivaro","Zafira","Zafira Life","Zafira Tourer"],"Peugeot":["104","106","107","108","204","205","206","206+","207","208","304","305","306","307","308","309","404","405","406","407","408","504","505","508","604","605","607","806","807","1007","2008","3008","4007","4008","5008","Bipper","Boxer","e-208","e-308","e-408","e-2008","e-3008","e-5008","Expert","iOn","Partner","RCZ","Rifter","Traveller"],"BMW":["114","116","118","120","123","125","128","130","135","140","1502","1602","1802","2002","214","216","218","220","223","225","228","230","235","240","315","316","318","320","323","324","325","328","330","335","340","418","420","425","428","430","435","440","518","520","523","524","525","528","530","535","540","545","550","628","630","633","635","640","645","650","725","728","730","732","735","740","745","750","760","840","850","i3","i4","i5","i7","i8","iX","iX1","iX2","iX3","M1","M2","M3","M4","M5","M6","M8","X1","X2","X3","X3 M","X4","X4 M","X5","X5 M","X6","X6 M","X7","XM","Z1","Z3","Z4","Z8"],"Mini":["Clubman","Cooper","Cooper S","Cooper SE","Cooper D","Cooper SD","Countryman","Coupé","John Cooper Works","One","One D","Paceman","Roadster","Aceman"],"Rolls-Royce":["Camargue","Corniche","Cullinan","Dawn","Ghost","Phantom","Silver Cloud","Silver Dawn","Silver Seraph","Silver Shadow","Silver Spirit","Silver Spur","Silver Wraith","Spectre","Wraith"],"Mercedes-Benz":["170","180","190","200","220","230","240","250","260","280","300","350","380","420","450","500","560","600","A-Klasse","B-Klasse","C-Klasse","CE-Klasse","Citan","CL-Klasse","CLA","CLC","CLK","CLE","CLS","E-Klasse","EQA","EQB","EQC","EQE","EQE SUV","EQS","EQS SUV","EQT","EQV","G-Klasse","GL-Klasse","GLA","GLB","GLC","GLE","GLK","GLS","AMG GT","M-Klasse","Marco Polo","R-Klasse","S-Klasse","SL","SLC","SLK","SLR McLaren","SLS AMG","Sprinter","T-Klasse","V-Klasse","Vaneo","Viano","Vito","X-Klasse"],"Alpine":["A106","A108","A110","A290","A310","A390","A610","GTA"],"Dacia":["1300","1310","Bigster","Dokker","Duster","Jogger","Lodgy","Logan","Logan MCV","Sandero","Sandero Stepway","Spring"],"Renault":["4","5","6","8","9","10","11","12","14","15","16","17","18","19","20","21","25","30","Alpine","Arkana","Austral","Avantime","Captur","Clio","Espace","Express","Fluence","Fuego","Grand Espace","Grand Kangoo","Grand Modus","Grand Scénic","Kadjar","Kangoo","Koleos","Laguna","Latitude","Master","Mégane","Mégane E-Tech","Modus","Rafale","Safrane","Scénic","Scénic E-Tech","Spider","Symbioz","Talisman","Trafic","Twingo","Twizy","Vel Satis","Wind","Zoe"],"Genesis":["G70","G80","G90","GV60","GV70","GV80","GV80 Coupé","Electrified G80","Electrified GV70"],"Hyundai":["Accent","Atos","Bayon","Coupé","Elantra","Galloper","Genesis","Genesis Coupé","Getz","Grandeur","H-1","H100","i10","i20","i20 N","i30","i30 N","i40","Ioniq","Ioniq 5","Ioniq 5 N","Ioniq 6","Ioniq 9","Inster","ix20","ix35","ix55","Kona","Kona N","Lantra","Matrix","Nexo","Pony","Santa Fe","Santamo","Sonata","Staria","Terracan","Trajet","Tucson","Veloster","XG"],"Kia":["Besta","Carens","Carnival","Ceed","Ceed SW","Cerato","Clarus","e-Niro","e-Soul","EV2","EV3","EV4","EV5","EV6","EV9","Joice","Magentis","Mentor","Niro","Opirus","Optima","Picanto","Pregio","Pride","ProCeed","Rio","Sephia","Shuma","Sorento","Soul","Sportage","Stinger","Stonic","Venga","XCeed"],"Lynk & Co":["01","02","03","05","06","07","08","09"],"Polestar":["1","2","3","4","5"],"smart":["City-Coupé","Crossblade","Forfour","Fortwo","Fortwo Cabrio","Roadster","Roadster Coupé","#1","#3","#5"],"Volvo":["240","242","244","245","260","262","264","340","360","440","460","480","740","760","780","850","940","960","Amazon","C30","C40","C70","EC40","EM90","ES90","EX30","EX40","EX90","P1800","S40","S60","S70","S80","S90","V40","V50","V60","V70","V90","XC40","XC60","XC70","XC90"],"Zeekr":["001","007","009","7X","X","Mix"],"Lexus":["CT","ES","GS","GX","IS","LBX","LC","LFA","LM","LS","LX","NX","RC","RX","RZ","SC","UX"],"Toyota":["4Runner","Auris","Avensis","Aygo","Aygo X","bZ4X","Camry","Carina","Celica","C-HR","Corolla","Corolla Cross","Corolla Verso","Crown","Dyna","FJ Cruiser","GR86","GR Supra","GR Yaris","GT86","Hiace","Highlander","Hilux","iQ","Land Cruiser","LiteAce","Mirai","MR2","Paseo","Picnic","Previa","Prius","Prius+","Proace","Proace City","Proace Max","RAV4","Sequoia","Starlet","Supra","Tacoma","Tercel","Tundra","Urban Cruiser","Verso","Verso-S","Yaris","Yaris Cross"],"Jaguar":["Daimler","E-Pace","E-Type","F-Pace","F-Type","I-Pace","Mark II","S-Type","X-Type","XE","XF","XJ","XJ220","XJS","XK","XK8","XKR"],"Land Rover":["Defender","Discovery","Discovery Sport","Freelander","Range Rover","Range Rover Evoque","Range Rover Sport","Range Rover Velar","Series I","Series II","Series III"],"MG":["MGA","MGB","MGC","MG F","MG TF","MG ZR","MG ZS","MG ZT","MG3","MG4","MG5","MG6","MG7","Cyberster","EHS","HS","Marvel R","Midget","S5 EV","ZS EV"],"KGM (SsangYong)":["Actyon","Actyon Sports","Chairman","Family","Korando","Korando Sports","Kyron","Musso","Rexton","Rodius","Tivoli","Torres","XLV"],"Aston Martin":["Cygnet","DB4","DB5","DB6","DB7","DB9","DB11","DB12","DBS","DBX","Lagonda","One-77","Rapide","Valhalla","Valkyrie","Vanquish","Vantage","Virage","Vulcan"],"BYD":["Atto 2","Atto 3","Dolphin","Dolphin Surf","E6","Han","Seal","Seal 5","Seal 6","Seal U","Sealion 7","Tang"],"Ferrari":["208","246","250","275","288 GTO","296 GTB","296 GTS","308","328","330","348","360","365","400","412","430","456","458","488","512","550","575","599","612","812","California","Daytona SP3","Enzo","F8 Tributo","F8 Spider","F12 Berlinetta","F40","F50","F80","FF","GTC4Lusso","LaFerrari","Mondial","Monza SP1","Monza SP2","Portofino","Purosangue","Roma","SF90","Testarossa","12Cilindri"],"Ford":["Aerostar","B-Max","Bronco","Bronco Sport","C-Max","Capri","Cougar","Courier","Crown Victoria","EcoSport","Edge","Escape","Escort","Excursion","Expedition","Explorer","F-150","F-250","F-350","Fairlane","Falcon","Fiesta","Focus","Fusion","Galaxy","Granada","Grand C-Max","Grand Tourneo Connect","GT","Ka","Ka+","Kuga","Maverick","Mondeo","Mustang","Mustang Mach-E","Orion","Probe","Puma","Ranger","S-Max","Scorpio","Sierra","Streetka","Taunus","Thunderbird","Tourneo Connect","Tourneo Courier","Tourneo Custom","Transit","Transit Connect","Transit Courier","Transit Custom","Windstar"],"Honda":["Accord","Aerodeck","Beat","City","Civic","Civic Type R","Concerto","CR-V","CR-Z","CRX","e","e:Ny1","Element","FR-V","HR-V","Insight","Integra","Jazz","Legend","Logo","NSX","Odyssey","Passport","Pilot","Prelude","Ridgeline","S2000","Shuttle","Stream","ZR-V"],"Isuzu":["Amigo","Ascender","Aska","Campo","D-Max","Gemini","Midi","MU","MU-X","Piazza","Rodeo","Trooper","VehiCROSS"],"Iveco":["Daily","eDaily","Eurocargo","Massif","S-Way","Stralis","T-Way","Trakker","X-Way"],"Mazda":["121","323","626","929","2","3","5","6","6e","B-Serie","BT-50","CX-3","CX-5","CX-7","CX-9","CX-30","CX-50","CX-60","CX-70","CX-80","CX-90","Demio","MPV","MX-3","MX-5","MX-6","MX-30","Premacy","RX-7","RX-8","Tribute","Xedos 6","Xedos 9"],"Mitsubishi":["3000 GT","ASX","Attrage","Carisma","Colt","Cordia","Eclipse","Eclipse Cross","Endeavor","FTO","Galant","Grandis","i-MiEV","L200","L300","L400","Lancer","Lancer Evolution","Mirage","Outlander","Pajero","Pajero Pinin","Pajero Sport","Sapporo","Sigma","Space Gear","Space Runner","Space Star","Space Wagon","Starion","Tredia"],"Nissan":["100 NX","200 SX","240 SX","280 ZX","300 ZX","350 Z","370 Z","Almera","Almera Tino","Ariya","Bluebird","Cabstar","Cube","Evalia","GT-R","Juke","Kubistar","Leaf","Maxima","Micra","Murano","Navara","Note","NV200","NV250","NV300","NV400","Pathfinder","Patrol","Pixo","Prairie","Primastar","Primera","Pulsar","Qashqai","Qashqai+2","Serena","Silvia","Skyline","Sunny","Terrano","Tiida","Townstar","Trade","Interstar","X-Trail","Z"],"Subaru":["Ascent","Baja","BRZ","Crosstrek","Forester","Impreza","Justy","Legacy","Levorg","Libero","Outback","SVX","Solterra","Trezia","Tribeca","Vivio","WRX","WRX STI","XT","XV"],"Suzuki":["Across","Alto","Baleno","Cappuccino","Carry","Celerio","e Vitara","Grand Vitara","Ignis","Jimny","Kizashi","Liana","LJ","Samurai","S-Cross","SJ","Splash","Swace","Swift","Swift Sport","SX4","SX4 S-Cross","Vitara","Wagon R+","X-90"],"Tesla":["Cybertruck","Model 3","Model S","Model X","Model Y","Roadster"],"Xpeng":["G3","G6","G9","P5","P7","P7+","X9"]};
const mkey=m=>String(m||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+#]/g,'');
const modelList=b=>{const L=MODELS[b];return L?L.slice().sort(new Intl.Collator('de',{numeric:true}).compare):null};
/* Schreibweise an die Liste angleichen ("golf" → "Golf", "ID4" → "ID.4"); unbekannte Modelle bleiben, wie sie sind */
function modelCanon(b,m){const t=String(m||'').trim().replace(/\s+/g,' ');const L=MODELS[b];if(!L||!t)return t;const k=mkey(t);return L.find(x=>mkey(x)===k)||t}
const BRAND_ALIAS={vw:'Volkswagen',volkswagen:'Volkswagen',vwpkw:'Volkswagen',vwn:'VW Nutzfahrzeuge',vwnutzfahrzeuge:'VW Nutzfahrzeuge',volkswagennutzfahrzeuge:'VW Nutzfahrzeuge',skoda:'Škoda',mercedes:'Mercedes-Benz',mercedesbenz:'Mercedes-Benz',benz:'Mercedes-Benz',citroen:'Citroën',landrover:'Land Rover',rangerover:'Land Rover',alfa:'Alfa Romeo',ssangyong:'KGM (SsangYong)',kgm:'KGM (SsangYong)',kgmssangyong:'KGM (SsangYong)',lynkco:'Lynk & Co',lynk:'Lynk & Co',rollsroyce:'Rolls-Royce',astonmartin:'Aston Martin',mgmotor:'MG',bmwmini:'Mini',dsautomobiles:'DS'};
const bkey=b=>String(b||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
/* Schreibweise vereinheitlichen: "VW" → "Volkswagen", "skoda" → "Škoda", unbekannte Marken bleiben, werden aber sauber geschrieben */
function brandCanon(b){const k=bkey(b);if(!k)return'';if(BRAND_ALIAS[k])return BRAND_ALIAS[k];
 const own=[...BRAND_ALL,...(S.cfg.brandsCustom||[])].find(x=>bkey(x)===k);if(own)return own;
 const t=String(b).trim().replace(/\s+/g,' ');return t.length<=3?t.toUpperCase():t.replace(/(^|[\s-])(\p{L})/gu,(m,a,c)=>a+c.toUpperCase())}
/* Marken, die im Formular zur Auswahl stehen (Standard: alle) */
/* brandSel: null = alle Marken, Liste = genau diese (auch leer). Ältere Einstellung „brands“ wird übernommen. */
const brandSel=(c=S.cfg)=>c.brandSel!==undefined?c.brandSel:(Array.isArray(c.brands)&&c.brands.length?c.brands:null);
const BRANDS_ON=(cf=S.cfg)=>{const c=brandSel(cf),all=[...BRAND_ALL,...(cf.brandsCustom||[])];return Array.isArray(c)?all.filter(b=>c.includes(b)):all};
const brandSave=n=>{const all=[...BRAND_ALL,...(CV().brandsCustom||[])];sdCfg({brandSel:all.every(b=>n.includes(b))?null:n})};
function brandOptions(cur){const on=BRANDS_ON().slice().sort((a,b)=>a.localeCompare(b,'de')),has=cur&&!on.includes(cur),o=b=>`<option ${b===cur?'selected':''}>${E(b)}</option>`;
 return `<option value="" ${cur?'':'selected'} disabled>${on.length?'Marke wählen …':'Keine Marken ausgewählt (Einstellungen → Marken)'}</option>${has?`<option selected>${E(cur)}</option>`:''}${on.map(o).join('')}<option value="__add">＋ Andere Marke …</option>`}
/* Auswahlfeld: Option anlegen, falls die Marke (z. B. aus der FIN) nicht in der Liste steht */
function modelField(b,cur){const L=modelList(b),c=modelCanon(b,cur);
 if(!L)return`<input id="vm" value="${E(cur||'')}" placeholder="${b?'Modell eintragen':'Zuerst die Marke wählen'}">`;
 return`<select id="vm" data-prev="${E(c)}" onchange="modelPick(this)"><option value="" ${c?'':'selected'} disabled>Modell wählen …</option>${c&&!L.includes(c)?`<option selected>${E(c)}</option>`:''}${L.map(m=>`<option ${m===c?'selected':''}>${E(m)}</option>`).join('')}<option value="__add">＋ Anderes Modell …</option></select>`}
/* Marke gewechselt: Modellliste neu aufbauen, passendes Modell behalten */
function modelRefresh(){const el=$('vm'),b=$('vb');if(!el||!b)return;const nb=b.value==='__add'?'':b.value,L=MODELS[nb];let cur=el.value==='__add'?'':el.value,auto=el.dataset.auto,weg=false;
 /* Modell passt nicht zur neuen Marke → leeren statt falsch übernehmen */if(L&&cur&&!L.includes(modelCanon(nb,cur))){cur='';auto='';weg=true}
 const w=document.createElement('div');w.innerHTML=modelField(nb,cur);const n=w.firstElementChild;if(auto)n.dataset.auto=auto;el.replaceWith(n);
 /* Modell geleert: Hinweis „automatisch eingefügt“ und die daraus erkannte Karosserie gelten nicht mehr */
 if(weg){const h=n.closest('label')&&n.closest('label').querySelector('.autob');if(h)h.remove();modelHook()}}
function modelSet(val){const el=$('vm');if(!el||!val)return;const b=($('vb')||{}).value||'',m=modelCanon(b,val);
 if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===m)){const op=document.createElement('option');op.textContent=m;el.options[0].insertAdjacentElement('afterend',op)}
 el.value=m;if(el.dataset)el.dataset.prev=m}
function modelPick(el){if(el.value!=='__add'){el.dataset.prev=el.value;return}
 const n=prompt('Welches Modell? Bitte nur verwenden, wenn es nicht in der Liste steht.');
 if(!n||!n.trim()){el.value=el.dataset.prev||'';return}modelSet(n.trim());modelHook();vPrev()}
function brandSet(val){const el=$('vb');if(!el||!val)return;const b=brandCanon(val);if(![...el.options].some(o=>o.value===b)){const op=document.createElement('option');op.textContent=b;el.options[0]?el.options[0].insertAdjacentElement('afterend',op):el.appendChild(op)}const ch=el.value!==b;el.value=b;if(ch)modelRefresh()}
async function brandPick(el){if(el.value!=='__add')return;const prev=el.dataset.prev||'';const n=prompt('Welche Marke? (wird für alle zur Auswahl gespeichert)');
 if(!n||!n.trim()){el.value=prev;modelRefresh();return}const b=brandCanon(n);brandSet(b);el.dataset.prev=b;modelRefresh();
 if(!BRAND_ALL.includes(b)&&!(S.cfg.brandsCustom||[]).includes(b))await brandCfg({brandsCustom:[...(S.cfg.brandsCustom||[]),b]},true);
 {const c=brandSel();if(Array.isArray(c)&&!c.includes(b))await brandCfg({brandSel:[...c,b]},true)}}
function brandPanel(){const cf=CV(),cus=cf.brandsCustom||[],all=[...BRAND_ALL,...cus],on=BRANDS_ON(cf),cnt={};RAW.veh.forEach(v=>{const b=brandCanon(v.brand);cnt[b]=(cnt[b]||0)+1});
 const q=J;
 const box=b=>`<label class="chk brk"><input type="checkbox" ${on.includes(b)?'checked':''} ${DEMO?'disabled':''} onchange="brandToggle('${q(b)}',this.checked)"> <span>${E(b)}${cnt[b]?` <small class="muted">${cnt[b]}</small>`:''}</span>${cus.includes(b)&&!DEMO?`<button class="del-x" title="Eigene Marke entfernen" aria-label="${E(b)} entfernen" onclick="event.preventDefault();brandDel('${q(b)}')">×</button>`:''}</label>`;
 const grp=([g,bs],i)=>{const n=bs.filter(b=>on.includes(b)).length;return`<div class="brgrp"><label class="chk brh"><input type="checkbox" ${n===bs.length?'checked':''} ${DEMO?'disabled':''} data-mixed="${n>0&&n<bs.length}" onchange="brandGroup(${i},this.checked)"> <b>${E(g)}</b> <small class="muted">${n} von ${bs.length}</small></label><div class="brgrid">${bs.map(box).join('')}</div></div>`};
 const multi=BRAND_GROUPS.map((g,i)=>[g,i]).filter(([g])=>g[1].length>1),single=BRAND_GROUPS.filter(g=>g[1].length===1).flatMap(g=>g[1]).sort((a,b)=>a.localeCompare(b,'de'));
 return`<section class="panel" style="max-width:720px"><div class="ph"><h3>Marken</h3><span class="muted">${on.length} von ${all.length} zur Auswahl</span></div><div class="pb" style="display:flex;flex-direction:column;gap:14px">
 <p class="hint" style="margin:0">Diese Marken stehen beim Anlegen eines Fahrzeugs zur Auswahl. Ganze Konzerne lassen sich mit einem Haken an- oder abwählen. Die kleine Zahl zeigt, wie viele Fahrzeuge die Marke schon haben.</p>
 ${DEMO?'':`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" onclick="sdCfg({brandSel:null})">Alle auswählen</button><button class="btn sm" onclick="sdCfg({brandSel:[]})">Alle abwählen</button></div>`}
 ${multi.map(([g,i])=>grp(g,i)).join('')}
 <div class="brgrp"><b class="brh2">Einzelmarken</b><div class="brgrid">${single.map(box).join('')}</div></div>
 ${cus.length?`<div class="brgrp"><b class="brh2">Eigene Marken</b><div class="brgrid">${cus.map(box).join('')}</div></div>`:''}
 ${DEMO?'':`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="f" style="flex:1 1 220px">Eigene Marke hinzufügen<input id="br_new" placeholder="z. B. Microlino" autocomplete="off" onkeydown="if(event.key==='Enter')brandAdd()"></label><button class="btn" onclick="brandAdd()">${IC.plus} Hinzufügen</button></div>`}
 </div></section>`}
async function brandGroup(i,on){const bs=BRAND_GROUPS[i][1],cur=BRANDS_ON(CV());let n=on?[...new Set([...cur,...bs])]:cur.filter(b=>!bs.includes(b));
 await brandSave(n)}
async function brandToggle(b,on){const cur=BRANDS_ON(CV());let n=on?[...new Set([...cur,b])]:cur.filter(x=>x!==b);
 await brandSave(n)}
async function brandAdd(){const el=$('br_new'),b=brandCanon(el&&el.value),cf=CV();if(!b)return;
 if([...BRAND_ALL,...(cf.brandsCustom||[])].includes(b)){if(!BRANDS_ON(cf).includes(b))await brandToggle(b,true);else toast(`„${b}“ steht schon zur Auswahl.`);return}
 const p={brandsCustom:[...(cf.brandsCustom||[]),b]},c=brandSel(cf);if(Array.isArray(c))p.brandSel=[...c,b];sdCfg(p)}
async function brandDel(b){const n=RAW.veh.filter(v=>brandCanon(v.brand)===b).length,cf=CV();if(!confirm(`Eigene Marke „${b}“ aus der Auswahl entfernen?${n?` ${n} Fahrzeug(e) behalten die Marke.`:''}`))return;
 const c=brandSel(cf);sdCfg({brandsCustom:(cf.brandsCustom||[]).filter(x=>x!==b),...(Array.isArray(c)?{brandSel:c.filter(x=>x!==b)}:{})})}
/* Einmalig: Schreibweise der Marken bei allen Fahrzeugen vereinheitlichen (z. B. „VW“ → „Volkswagen“) */
async function brandMigrate(){if(DEMO||S.cfg.brandMig)return;const ch=RAW.veh.filter(v=>v.brand&&brandCanon(v.brand)!==v.brand);let n=0,fail=0;
 await pool(ch.map(v=>async()=>{const b=brandCanon(v.brand);try{await db.doc('vehicles/'+v.fin).update({brand:b});log(v.fin,`Marke vereinheitlicht: „${v.brand}“ → „${b}“`);v.brand=b;n++}catch(e){fail++}}),6);
 if(!fail)try{await db.doc('settings/cfg').set({brandMig:new Date().toISOString(),brandMigN:n},{merge:true})}catch(e){}
 if(n)toast(`Marke bei ${n} ${n===1?'Fahrzeug':'Fahrzeugen'} vereinheitlicht.`)}
async function brandCfg(p,quiet){if(needAdmin())return false;try{await db.doc('settings/cfg').set(p,{merge:true})}catch(e){toast('Speichern nicht möglich: keine Schreibrechte.');return false}S.cfg={...S.cfg,...p};if(!quiet)render();return true}
let curV=null;
const uniq=a=>[...new Set(a.filter(Boolean))].sort(new Intl.Collator('de',{numeric:true}).compare);
let vPhoto='',vPhotoL=null,crop=null;
function vehModal(fin,pre){if(!fin&&demoFull())return;if(!fin&&vFree()<1)return limitModal();const v=RAW.veh.find(x=>x.fin===fin)||{...(S.cfg.usedDef?{used:true}:{}),...(pre||{})};curV=v;vPhoto=okPhoto(v.photo)?v.photo:'';vPhotoL=null;crop=null;const cn=v.color||'',isC=cn&&!COLORS.some(c=>c[0]===cn);
 modal(`<header><h3>${fin?'Fahrzeug bearbeiten':'Neues Fahrzeug'}</h3><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><div class="prev" id="vprev"></div>
 <div class="phrow"><input type="file" id="vph" accept="image/*" hidden><button class="btn sm" type="button" onclick="$('vph').click()">${IC.camera} <span id="vphl">${vPhoto?'Foto ändern':'Foto hinzufügen'}</span></button><button class="btn sm" type="button" id="vphe" hidden onclick="cropOpen()">Ausschnitt ändern</button><button class="btn sm" type="button" id="vphx" style="color:var(--ba)" ${vPhoto?'':'hidden'} onclick="vPhoto='';vPhotoL='';this.hidden=true;$('vphl').textContent='Foto hinzufügen';$('vphs').textContent='Foto wird beim Speichern entfernt – dann ist wieder die Skizze zu sehen.';vPrev()">Foto entfernen</button><span class="hint" id="vphs">${vPhoto?'':'Optional: 1 Foto, wird statt der Skizze angezeigt.'}</span></div>
 <div class="crop" id="vcrop" hidden><div class="crop-st" id="vcst"><canvas id="vccv"></canvas><div class="crop-fr"></div></div>
  <div class="crop-z"><button class="btn sm" type="button" onclick="cropFit('contain')" title="Ganzes Foto zeigen">Ganzes Foto</button><input type="range" id="vczr" min="0" max="1000" value="0" aria-label="Zoom"><button class="btn sm" type="button" onclick="cropFit('cover')" title="Rahmen ausfüllen">Füllen</button><button class="btn sm" type="button" onclick="cropRot()" title="Drehen" aria-label="Um 90° drehen">↻</button></div>
  <span class="hint">Mit dem Finger verschieben, mit zwei Fingern, dem Regler oder dem Mausrad zoomen. So erscheint das Foto überall in der App.</span>
  <div class="crop-b"><button class="btn sm" type="button" onclick="cropClose()">Abbrechen</button><button class="btn sm p" type="button" onclick="cropApply()">${IC.check} Ausschnitt übernehmen</button></div></div>
 <div class="fg">
  <label class="f full">FIN (17 Zeichen)<input id="vf" class="mono" value="${E(v.fin)}" ${fin?'disabled':''} autocomplete="off" autocapitalize="characters" spellcheck="false" oninput="finClean(this);vinAuto()" style="text-transform:uppercase"></label>
  <div class="full vinfo" id="vinfo" hidden></div>
  <label class="f">Marke<select id="vb" data-prev="${E(brandCanon(v.brand))}" onchange="if(this.value!=='__add')this.dataset.prev=this.value;brandPick(this);modelRefresh()">${brandOptions(brandCanon(v.brand))}</select></label>
  <label class="f">Modell${modelField(brandCanon(v.brand),v.model)}</label>
  <label class="f">Ausstattung / Variante<input id="vv" value="${E(v.variant)}"></label>
  <label class="f">Karosserie<select id="vbody"><option value="">Automatisch erkennen</option>${Object.entries(BODIES).map(([k,b])=>`<option value="${k}" ${v.body===k?'selected':''}>${b.l}</option>`).join('')}</select></label>
  <label class="f">Farbe<select id="vcol"><option value="">Bitte wählen</option>${COLORS.map(c=>`<option ${cn===c[0]?'selected':''}>${c[0]}</option>`).join('')}<option value="__c" ${isC?'selected':''}>Andere Farbe …</option></select></label>
  <label class="f" id="vcw" ${isC?'':'hidden'}>Eigene Farbe<span style="display:flex;gap:8px"><input id="vcn" placeholder="Name, z. B. Kings Red" value="${isC?E(cn):''}"><input id="vcc" type="color" value="${E(v.colorHex||'#7a8590')}" style="width:52px;padding:3px"></span></label>
  <label class="f">Standort<select id="vsite">${SITES().map(x=>`<option ${(v.fin&&RAW.veh.some(y=>y.fin===v.fin)?siteOf(v):(S.site!=='*'?S.site:SITES()[0]))===x?'selected':''}>${E(x)}</option>`).join('')}</select></label>
  <label class="f">Stellplatz<input id="vsp" list="spots" value="${E(place(v))}" placeholder="z. B. GW Platz oder Halle 2 · 14"><datalist id="spots">${uniq(S.veh.map(place)).map(x=>`<option value="${E(x)}">`).join('')}</datalist></label>
  <label class="f">Eingangsdatum<input type="date" id="vd" value="${v.deliv||TD()}" min="2000-01-01" max="${new Date().getFullYear()+1}-12-31" oninput="pastShow()" onchange="pastShow()"></label>
  ${!fin||!v.deliv?`<label class="f" id="vpw" style="grid-column:1/-1" ${(v.deliv||TD())<=addD(TD(),-14)?'':'hidden'}>Pflegetermine vor heute (das Fahrzeug steht schon länger)<select id="vpast">${PASTM.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><span class="hint">Abgelegte Termine stehen im Pflegeplan unter „Gelöscht“ und lassen sich wiederherstellen.</span></label>`:''}
  <label class="f">Kennzeichen<input id="vk" value="${E(v.plate)}"></label>
  <label class="f">Interne Nr.<input id="vn" value="${E(v.nr)}"></label>
  <label class="f">Kilometerstand<input id="vkm" inputmode="numeric" autocomplete="off" value="${hasKm(v)?kmFmt(v.km):''}" placeholder="z. B. 12.500"></label>
  <label class="f">Baujahr<input id="vbj" inputmode="numeric" maxlength="4" autocomplete="off" value="${E(v.bj||'')}" placeholder="z. B. ${new Date().getFullYear()-1}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,4)"></label>
 </div>
 <div class="vkind">
  <div class="f"><span>Fahrzeugart</span><div class="th-seg rsegs" role="radiogroup" aria-label="Fahrzeugart">
   <label class="rseg"><input type="radio" name="vart" id="vnew" ${v.used?'':'checked'} onchange="hoShow()"><span>Neuwagen</span></label>
   <label class="rseg"><input type="radio" name="vart" id="vused" ${v.used?'checked':''} onchange="hoShow()"><span>Gebraucht&shy;wagen</span></label></div></div>
  <div class="f"><span>Verwendung <small class="muted">optional</small></span><div class="th-seg rsegs" role="group" aria-label="Verwendung">
   <label class="rseg"><input type="checkbox" name="vrole" id="vsef" ${v.role==='sef'?'checked':''} onchange="roleOne(this)"><span>Service&shy;ersatz&shy;fahrzeug <small>SEF</small></span></label>
   <label class="rseg"><input type="checkbox" name="vrole" id="vvfw" ${v.role==='vfw'?'checked':''} onchange="roleOne(this)"><span>Vorführ&shy;wagen <small>VFW</small></span></label>
   <label class="rseg"><input type="checkbox" name="vrole" id="vlzm" ${v.role==='lzm'?'checked':''} onchange="roleOne(this)"><span>Langzeit&shy;miete</span></label>
   <label class="rseg"><input type="checkbox" name="vrole" id="vsonst" ${v.role==='sonst'?'checked':''} onchange="roleOne(this)"><span>Sonstiges</span></label></div>
   <label class="chk vpause"><input type="checkbox" id="vpause" ${v.pause?'checked':''}><span><b>Wartung aussetzen</b><small class="muted">Wenn das Auto gerade nicht bei euch steht – z. B. beim Kunden, in Langzeitmiete oder unterwegs. Es bleibt in der Liste, aber seine Termine erscheinen nicht im Dashboard, Rundgang, Kalender und in den E-Mails.</small></span></label></div>
  <div class="f" id="vhw" ${v.used?'hidden':''}><span>Übergabe <small class="muted">nur Neuwagen</small></span><div class="th-seg rsegs" role="radiogroup" aria-label="Übergabe">
   <label class="rseg"><input type="radio" name="vho" id="vhdone" ${v.hand==='done'?'checked':''} onchange="hoShow()"><span>Erledigt</span></label>
   <label class="rseg"><input type="radio" name="vho" id="vhopen" ${v.hand==='open'||(!fin&&v.hand!=='done')?'checked':''} onchange="hoShow()"><span>Ausständig</span></label></div>
   <input type="date" id="vhd" value="${v.handAt||TD()}" min="2000-01-01" max="${TD()}" aria-label="Übergabe erledigt am" ${v.hand==='done'?'':'hidden'}></div>
 </div>
 ${!fin?`<label class="chk used-chk"><input type="checkbox" id="vchg" ${v.chg?'checked':''}><span><b>Erhaltungsladung aktiv</b><small>Die 12V-Batterie hängt dauerhaft an einem Ladegerät, z. B. im Schauraum. Solange das so ist, plant die App keine 12V-Ladetermine. Wird das Ladegerät abgesteckt, schaltest du die Erhaltungsladung in der Fahrzeugansicht aus – ab dann wird die Batterie alle ${Math.round((+S.cfg.wk||42)/7)} Wochen eingeplant.</small></span></label>`:''}
 <div style="display:flex;gap:18px;flex-wrap:wrap"><label class="chk"><input type="checkbox" id="c3" ${v.hyb?'checked':''}>Hybrid</label><label class="chk"><input type="checkbox" id="c4" ${v.ev?'checked':''}>Elektro</label><label class="chk"><input type="checkbox" id="c2" ${v.solar?'checked':''}>Solarpanel</label></div>
 <p class="hint" id="vhint"></p>
 <p class="hint" id="vplan"></p><p class="msg err" id="verr"></p></div>
 <footer>${DEMO&&!fin?`<button class="btn" onclick="demoSample()" title="Nur in der Demo: legt ein zufälliges Fahrzeug an">🎲 Beispielfahrzeug</button><span style="flex:1"></span>`:''}<button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="vsave" onclick="saveVeh('${fin||''}')">${fin?'Speichern':'Fahrzeug anlegen'}</button></footer>`);vPrev();modalLock=true;if(!fin)setTimeout(vinAuto,30);else(v.auto||[]).forEach(k=>{const el=$(AUTOF[k]);if(el){el.dataset.auto='1';const l=el.closest('label');if(l&&!l.querySelector('.autob'))l.insertAdjacentHTML('beforeend','<span class="autob">automatisch eingefügt</span>')}});
 $('vph').addEventListener('change',e=>{pickPhoto(e.target.files&&e.target.files[0]);e.target.value=''});
 vAuf=fin?{fin,v:{...v},f:formVeh()}:null}
/* Zwei Geräte gleichzeitig: Was im Fenster unverändert blieb, ein Kollege inzwischen aber geändert hat (Stellplatz, Kilometer …),
   bleibt bei seinem Stand. Beim Öffnen werden dafür Fahrzeug und Formular gemerkt. */
let vAuf=null;
function vMisch(f,o){const a=vAuf;if(!a||a.fin!==o.fin)return f;const j=x=>JSON.stringify(x===undefined?null:x);
 for(const k in f)if(j(f[k])===j(a.f[k])&&j(o[k])!==j(a.v[k])){if(o[k]===undefined)delete f[k];else f[k]=o[k]}return f}
/* ---------- Foto vergrößern (Fahrzeugseite) ---------- */
const PHL={};/* geladene große Fotos */
/* Großes Foto holen. Das Laden beginnt schon beim Antippen, nicht erst beim Loslassen. */
const phLade={};const phL=fin=>PHL[fin]?Promise.resolve(PHL[fin]):phLade[fin]=phLade[fin]||db.doc('photos/'+fin).get().then(s=>{const d=s.exists&&s.data().data;return okPhotoL(d)?PHL[fin]=d:null}).finally(()=>{delete phLade[fin]});
document.addEventListener('pointerdown',e=>{const im=e.target.closest&&e.target.closest('.vs-w img.photo');if(im&&S.sel&&veh(S.sel).photoL)phL(S.sel).catch(()=>{})},{passive:true});
async function photoBig(fin){const v=veh(fin);if(!picOf(v))return;
 let o=$('lb');if(!o){o=document.createElement('div');o.id='lb';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');document.body.appendChild(o)}
 o.innerHTML=`<i class="hgr"></i><div class="lb-top"><div><b>${vname(v)}${vrole(v)}</b><span class="mono">${E(fin)}</span></div><button class="lb-x" onclick="photoClose()" aria-label="Schließen">×</button></div>
 <div class="lb-st" id="lbst"><img id="lbim" src="${picOf(v)}" alt="Foto ${E(v.brand)} ${E(v.model)}" draggable="false"></div>
 <div class="lb-hint" id="lbh">${v.photoL?'Große Ansicht wird geladen …':''}${matchMedia('(pointer:coarse)').matches?' Mit zwei Fingern zoomen, doppelt tippen zum Vergrößern.':' Mausrad zum Zoomen, Doppelklick zum Vergrößern.'}</div>`;
 o.hidden=false;sperre();lbWire();lbAuf($('lbim'));histSync();
 if(v.photoL){try{const d=await phL(fin);if(d&&$('lbim'))lbTausch($('lbim'),d);
   if($('lbh'))$('lbh').textContent=$('lbh').textContent.replace('Große Ansicht wird geladen …',d?'':'Große Ansicht nicht verfügbar.')}catch(e){if($('lbh'))$('lbh').textContent='Große Ansicht nicht verfügbar (offline?).'}}}
const okPhotoL=p=>typeof p==='string'&&p.length<1000000&&/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(p);
function photoClose(){const o=$('lb');if(!o||o.hidden)return;if(mvOn()&&!KEYIN)lbZu(o,$('lbim'));o.hidden=true;o.innerHTML='';sperre()}
function lbWire(){const st=$('lbst'),im=$('lbim');if(!st)return;let z=1,tx=0,ty=0,last=null,lastTap=0,zug=null;const pts=new Map(),bd=$('lb').querySelector('.hgr');
 const ap=()=>{z=Math.max(1,Math.min(5,z));const r=st.getBoundingClientRect(),w=im.clientWidth*z,hh=im.clientHeight*z,mx=Math.max(0,(w-r.width)/2),my=Math.max(0,(hh-r.height)/2);
  tx=Math.max(-mx,Math.min(mx,tx));ty=Math.max(-my,Math.min(my,ty));im.style.transform=`translate(${tx}px,${ty}px) scale(${z})`;st.classList.toggle('zoomed',z>1.01)};
 const zoomAt=(nz,px,py)=>{const r=st.getBoundingClientRect(),cx=px-r.left-r.width/2,cy=py-r.top-r.height/2,f=Math.max(1,Math.min(5,nz))/z;tx=cx-(cx-tx)*f;ty=cy-(cy-ty)*f;z*=f;ap()};
 const mid=()=>{const a=[...pts.values()];return{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
 st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,t:Date.now(),x0:e.clientX,y0:e.clientY});if(pts.size===2&&zug){zug=null;bd.style.opacity='';lbQ1();ap()}last=pts.size===2?mid():{x:e.clientX,y:e.clientY}});
 st.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);p.x=e.clientX;p.y=e.clientY;
  if(pts.size===2){const m=mid();if(last&&last.d){tx+=m.x-last.x;ty+=m.y-last.y;zoomAt(z*m.d/last.d,m.x,m.y)}last=m}
  else if(pts.size===1&&last&&z>1.01){tx+=e.clientX-last.x;ty+=e.clientY-last.y;last={x:e.clientX,y:e.clientY};ap()}
  /* Finger zieht das Bild nach oben oder unten weg: Es folgt dem Finger, der Hintergrund wird durchsichtig */
  else if(pts.size===1&&e.pointerType!=='mouse'){const dx=p.x-p.x0,dy=p.y-p.y0;if(!zug&&(Math.hypot(dx,dy)<9||Math.abs(dy)<Math.abs(dx)))return;if(!zug){zug=[];lbQ1(1)}zug.push([e.timeStamp,e.clientY]);const f=Math.min(1,Math.abs(dy)/(st.clientHeight*.6));im.style.transform=`translate(${dx}px,${dy}px) scale(${1-f*.2})`;bd.style.opacity=String(1-f*.9)}});
 const up=e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);
  if(zug&&p){const v=tempo(zug),dy=p.y-p.y0,t=im.style.transform;zug=null;last=null;if(e.type!=='pointercancel'&&(Math.abs(dy)>90||(Math.abs(v)>.45&&Math.abs(dy)>14&&v*dy>0)))return photoClose();
   bd.style.opacity='';lbQ1();im.style.transform='';if(mvOn())im.animate([{transform:t},{transform:'none'}],{duration:260,easing:EZ.out});return}
  if(p&&!pts.size&&Math.hypot(p.x-p.x0,p.y-p.y0)<8&&Date.now()-p.t<300){const now=Date.now();
   if(now-lastTap<320){zoomAt(z>1.01?1:2.5,e.clientX,e.clientY);if(z<=1.01){tx=ty=0;ap()}lastTap=0}
   else{lastTap=now;const onImg=e.target===im;setTimeout(()=>{if(lastTap===now&&!onImg&&z<=1.01)photoClose()},330)}}
  const a=[...pts.values()];last=a.length===1?{x:a[0].x0=a[0].x,y:a[0].y0=a[0].y}:null};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 st.addEventListener('wheel',e=>{e.preventDefault();zoomAt(z*Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)},{passive:false})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('lb')&&!$('lb').hidden)photoClose()});
document.addEventListener('click',e=>{const im=e.target.closest&&e.target.closest('.vs-w img.photo');if(im&&S.sel)photoBig(S.sel)});

/* ---------- Foto: laden, Ausschnitt wählen, verkleinern ----------
   Ausgabe 520×240 (gleiches Seitenverhältnis wie alle Anzeigen), JPEG meist 30–70 KB, direkt beim Fahrzeug gespeichert */
const PW=520,PH=240;
async function pickPhoto(f){const s=$('vphs');if(!f||!s)return;s.textContent='Foto wird geladen …';
 try{let src;try{src=await createImageBitmap(f,{imageOrientation:'from-image'})}catch(e){src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(f)})}
  /* Original auf max. 1600 px verkleinern, damit das Verschieben flüssig bleibt */
  const k=Math.min(1,1600/Math.max(src.width,src.height)),c=document.createElement('canvas');c.width=Math.round(src.width*k);c.height=Math.round(src.height*k);
  const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,c.width,c.height);crop={img:c};cropBg();cropFit('contain');cropOpen();s.textContent='Ausschnitt wählen und übernehmen.'}
 catch(e){s.textContent='Dieses Bild konnte nicht gelesen werden. Bitte ein JPG- oder PNG-Foto wählen.'}}
/* Hintergrund für leere Ränder: unscharfe, abgedunkelte Version des Fotos (oder Durchschnittsfarbe) */
function cropBg(){const im=crop.img,b=document.createElement('canvas');b.width=PW;b.height=PH;const x=b.getContext('2d'),sc=Math.max(PW/im.width,PH/im.height);
 if('filter' in x){x.filter='blur(14px) brightness(.8)';x.drawImage(im,(PW-im.width*sc)/2,(PH-im.height*sc)/2,im.width*sc,im.height*sc);x.filter='none'}
 else{const t=document.createElement('canvas');t.width=t.height=1;const y=t.getContext('2d');y.drawImage(im,0,0,1,1);const d=y.getImageData(0,0,1,1).data;x.fillStyle=`rgb(${d[0]*.8|0},${d[1]*.8|0},${d[2]*.8|0})`;x.fillRect(0,0,PW,PH)}
 crop.bg=b}
const cropBase=()=>Math.min(PW/crop.img.width,PH/crop.img.height);/* Zoom 1 = ganzes Foto sichtbar */
const cropMax=()=>Math.max(PW/crop.img.width,PH/crop.img.height)/cropBase()*4;
function cropFit(m){if(!crop)return;const im=crop.img;crop.cx=im.width/2;crop.cy=im.height/2;crop.z=m==='cover'?Math.max(PW/im.width,PH/im.height)/cropBase():1;cropDraw()}
function cropRot(){const im=crop.img,c=document.createElement('canvas');c.width=im.height;c.height=im.width;const x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(im,0,0);crop.img=c;cropBg();cropFit('contain')}
function cropPaint(x,W,H){const im=crop.img,k=crop.z*cropBase()*(W/PW);x.clearRect(0,0,W,H);x.drawImage(crop.bg,0,0,W,H);x.imageSmoothingQuality='high';
 x.drawImage(im,W/2-crop.cx*k,H/2-crop.cy*k,im.width*k,im.height*k)}
function cropDraw(){if(!crop)return;const cv=$('vccv');if(!cv)return;const st=$('vcst'),w=st.clientWidth||PW,dpr=Math.min(2,devicePixelRatio||1);
 cv.width=Math.round(w*dpr);cv.height=Math.round(w*PH/PW*dpr);
 const im=crop.img;crop.z=Math.max(.6,Math.min(cropMax(),crop.z));crop.cx=Math.max(0,Math.min(im.width,crop.cx));crop.cy=Math.max(0,Math.min(im.height,crop.cy));
 cropPaint(cv.getContext('2d'),cv.width,cv.height);
 const zr=$('vczr');if(zr){const lo=Math.log(.6),hi=Math.log(cropMax());zr.value=Math.round((Math.log(crop.z)-lo)/(hi-lo)*1000)}}
function cropOpen(){if(!crop)return;$('vcrop').hidden=false;$('vprev').hidden=true;cropWire();requestAnimationFrame(cropDraw);$('vcrop').scrollIntoView({block:'nearest'})}
function cropClose(){$('vcrop').hidden=true;$('vprev').hidden=false}
function cropApply(){if(!crop)return;const c=document.createElement('canvas');c.width=PW;c.height=PH;cropPaint(c.getContext('2d'),PW,PH);
 let q=.84,d=c.toDataURL('image/jpeg',q);while(d.length>130000&&q>.45){q-=.08;d=c.toDataURL('image/jpeg',q)}
 if(!okPhoto(d))return $('vphs').textContent='Das Foto konnte nicht verarbeitet werden.';
 /* große Version für die Vergrößerung (3-fach), max. ca. 450 KB */
 const L=document.createElement('canvas');L.width=PW*3;L.height=PH*3;cropPaint(L.getContext('2d'),L.width,L.height);
 let ql=.82,dl=L.toDataURL('image/jpeg',ql);while(dl.length>600000&&ql>.4){ql-=.08;dl=L.toDataURL('image/jpeg',ql)}
 vPhotoL=dl.length<900000?dl:'';
 vPhoto=d;cropClose();$('vphx').hidden=false;$('vphe').hidden=false;$('vphl').textContent='Anderes Foto';
 $('vphs').textContent=`Foto übernommen (${Math.round(d.length*.75/1024)} KB) – wird mit „Speichern“ gesichert.`;vPrev()}
/* Verschieben (1 Finger / Maus), Zoomen (2 Finger, Regler, Mausrad) */
function cropWire(){const st=$('vcst');if(!st||st.dataset.w)return;st.dataset.w=1;const pts=new Map();let last=null;
 const k=()=>crop.z*cropBase()*(st.clientWidth/PW);
 const zoomAt=(nz,px,py)=>{const r=st.getBoundingClientRect(),kx=k(),ix=crop.cx+(px-r.left-r.width/2)/kx,iy=crop.cy+(py-r.top-r.height/2)/kx;
  crop.z=Math.max(.6,Math.min(cropMax(),nz));const k2=k();crop.cx=ix-(px-r.left-r.width/2)/k2;crop.cy=iy-(py-r.top-r.height/2)/k2;cropDraw()};
 const mid=()=>{const a=[...pts.values()];return{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
 st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});last=pts.size===2?mid():{x:e.clientX,y:e.clientY}});
 st.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!crop)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2){const m=mid();if(last&&last.d){crop.cx-=(m.x-last.x)/k();crop.cy-=(m.y-last.y)/k();zoomAt(crop.z*m.d/last.d,m.x,m.y)}last=m}
  else if(pts.size===1&&last){crop.cx-=(e.clientX-last.x)/k();crop.cy-=(e.clientY-last.y)/k();last={x:e.clientX,y:e.clientY};cropDraw()}});
 const up=e=>{pts.delete(e.pointerId);const a=[...pts.values()];last=a.length===1?{x:a[0].x,y:a[0].y}:null};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 st.addEventListener('wheel',e=>{if(!crop)return;e.preventDefault();zoomAt(crop.z*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
 $('vczr').addEventListener('input',e=>{if(!crop)return;const lo=Math.log(.6),hi=Math.log(cropMax()),r=st.getBoundingClientRect();zoomAt(Math.exp(lo+(hi-lo)*e.target.value/1000),r.left+r.width/2,r.top+r.height/2)});
 addEventListener('resize',()=>{if($('vcrop')&&!$('vcrop').hidden)cropDraw()})}
const hasKm=v=>v&&v.km!==''&&v.km!=null&&!isNaN(+v.km);
const kmFmt=n=>Number(n).toLocaleString('de-DE');
const kmTxt=v=>hasKm(v)?`${kmFmt(v.km)} km${v.kmAt?` (Stand ${fmt(v.kmAt)})`:''}`:'–';
/* Kilometerstand aus der Eingabe: Punkte, Leerzeichen und „km" werden ignoriert; das Datum wird nur bei Änderung neu gesetzt */
function kmF(t){const d=String(t||'').replace(/km/i,'').replace(/[\s.,']/g,'');if(!d)return{km:'',kmAt:''};if(!/^\d{1,7}$/.test(d))return{km:NaN,kmAt:''};
 const n=+d;return{km:n,kmAt:curV&&hasKm(curV)&&+curV.km===n?(curV.kmAt||''):TD()}}
/* FIN-Eingabe: Leerzeichen (auch beim Einfügen) still entfernen, max. 17 Zeichen; Cursor bleibt an seiner Stelle */
function finClean(el){const v=el.value,c=el.selectionStart??v.length,n=v.replace(/\s+/g,'').slice(0,17);if(n===v)return;
 const pos=Math.min(n.length,v.slice(0,c).replace(/\s+/g,'').length);el.value=n;try{el.setSelectionRange(pos,pos)}catch(e){}}
/* ---------- Fahrzeugdaten aus der FIN (beim Neuanlegen) ----------
   Nur Marke und Modell:
   1. Marke aus den ersten 3 Stellen (offline, sofort)
   2. Modell von einem Fahrzeug aus dem eigenen Bestand mit gleichem Hersteller- und Typcode (Stelle 1–3 + 7–8)
   3. Ergänzend die freie FIN-Datenbank der US-Verkehrsbehörde NHTSA (vPIC) – kennt europäische Modelle oft nicht
   Nur leere Felder werden befüllt und mit „automatisch eingefügt“ markiert. */
/* Herstellercode (erste 3 Stellen der FIN) → Marke. Unbekannte Codes fragt die App online ab (NHTSA). */
const WMIB={
 WVW:'Volkswagen',WVG:'Volkswagen',WV1:'VW Nutzfahrzeuge',WV2:'VW Nutzfahrzeuge',WV3:'VW Nutzfahrzeuge',LSV:'Volkswagen',LFV:'Volkswagen','3VW':'Volkswagen','9BW':'Volkswagen',AAV:'Volkswagen',
 WAU:'Audi',WUA:'Audi',WA1:'Audi',TRU:'Audi',TMB:'Škoda',TMP:'Škoda',VSS:'Seat',WP0:'Porsche',WP1:'Porsche',SCB:'Bentley',ZHW:'Lamborghini',
 WBA:'BMW',WBS:'BMW',WBY:'BMW',WBX:'BMW','5UX':'BMW',WMW:'Mini',SCA:'Rolls-Royce',
 WDB:'Mercedes-Benz',WDC:'Mercedes-Benz',WDD:'Mercedes-Benz',WDF:'Mercedes-Benz',W1K:'Mercedes-Benz',W1N:'Mercedes-Benz',W1V:'Mercedes-Benz',W1W:'Mercedes-Benz',VSA:'Mercedes-Benz',WME:'smart',
 WF0:'Ford',WF1:'Ford',VS6:'Ford',NM0:'Ford',
 W0L:'Opel',W0V:'Opel',VXK:'Opel',VF3:'Peugeot',VR3:'Peugeot',VF7:'Citroën',VR7:'Citroën',VR1:'DS',ZFA:'Fiat',ZAR:'Alfa Romeo',ZLA:'Lancia',ZAM:'Maserati',ZAC:'Jeep','1C4':'Jeep',
 VF1:'Renault',VF6:'Renault',UU1:'Dacia',VGA:'Alpine',ZFF:'Ferrari',SCF:'Aston Martin',
 JTD:'Toyota',JTE:'Toyota',JTM:'Toyota',JTN:'Toyota',SB1:'Toyota',VNK:'Toyota',NMT:'Toyota',MR0:'Toyota',AHT:'Toyota',JTH:'Lexus',JTJ:'Lexus',
 JN1:'Nissan',JN8:'Nissan',SJN:'Nissan',VSK:'Nissan',JMZ:'Mazda',JM1:'Mazda',JHM:'Honda',SHH:'Honda',SHS:'Honda',JF1:'Subaru',JF2:'Subaru',
 JS1:'Suzuki',JSA:'Suzuki',TSM:'Suzuki',MA3:'Suzuki',JMB:'Mitsubishi',JMY:'Mitsubishi',MMB:'Mitsubishi',
 KMH:'Hyundai',TMA:'Hyundai',NLH:'Hyundai',MAL:'Hyundai',KNA:'Kia',KND:'Kia',KNE:'Kia',U5Y:'Kia',U6Y:'Kia',KMT:'Genesis',
 YV1:'Volvo',YV4:'Volvo',LPS:'Polestar',SAL:'Land Rover',SAJ:'Jaguar',
 '5YJ':'Tesla','7SA':'Tesla',LRW:'Tesla',XP7:'Tesla',LGX:'BYD',LC0:'BYD',LSJ:'MG',KPT:'KGM (SsangYong)',MPA:'Isuzu',ZCF:'Iveco'};
/* Cupra und Seat teilen sich den Herstellercode VSS – das Modell entscheidet */
const CUPRA_M=['formentor','born','tavascan','terramar','raval','ateca cupra'];
const VYC='ABCDEFGHJKLMNPRSTVWXY123456789';
function vinYear(f){const i=VYC.indexOf(f[9]);if(i<0)return null;const now=new Date().getFullYear();let y=1980+i;while(y+30<=now+1)y+=30;return y}
const vinAutoDone={};
function vinFill(id,val,lab){const el=$(id);if(!el||val==null||val==='')return false;if(el.type==='checkbox'){if(el.checked||!val)return false;el.checked=true}else{if(el.value)return false;
  if(el.id==='vb'){brandSet(val);val=el.value}else if(el.id==='vm'){modelSet(val);val=el.value}else{if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===val))return false;el.value=val}}
 el.dataset.auto='1';const l=el.closest('label');if(l&&!l.querySelector('.autob'))l.insertAdjacentHTML('beforeend','<span class="autob">automatisch eingefügt</span>');return true}
async function vinAuto(){const el=$('vf');if(!el||el.disabled)return;const f=el.value.trim().toUpperCase(),box=$('vinfo');
 if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(f)){if(box)box.hidden=true;return}if(box&&box.dataset.fin===f)return;if(box)box.dataset.fin=f;
 const info=[],got=[],w=f.slice(0,3),yr=vinYear(f);
 /* eigener Bestand: gleicher Hersteller- und Typcode */
 const same=RAW.veh.filter(v=>v.fin&&v.fin!==f&&v.fin.slice(0,3)===w&&v.fin.slice(6,8)===f.slice(6,8)&&v.model);
 const top=k=>{const c={};same.forEach(v=>{if(v[k])c[v[k]]=(c[v[k]]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||''};
 if(vinFill('vb',top('brand')||WMIB[w]||WMIB[w.slice(0,2)+'*'],'Marke'))got.push('Marke');
 if(same.length){if(vinFill('vm',top('model'))){got.push('Modell');modelHook();if(($('vbody')||{}).dataset.auto)got.push('Karosserie')}
  info.push(`Modell wie ${same.length===1?'ein Fahrzeug':same.length+' Fahrzeuge'} im eigenen Bestand mit gleichem Typcode (${f.slice(6,8)})`)}
 const show=(extra)=>{if(!box)return;box.hidden=!(info.length||got.length||extra);box.innerHTML=`${IC.info||'ℹ'} <span>${got.length?`<b>${got.join(', ')}</b> automatisch eingefügt – bitte prüfen. `:''}${[...info,extra].filter(Boolean).join(' · ')}</span>`};
 show(navigator.onLine?'suche online …':'');if(got.length)vPrev();
 /* online ergänzen (nur wenn noch etwas fehlt) */
 if(navigator.onLine&&(!$('vm').value||!$('vb').value)){try{
  /* Ergebnis je FIN merken, damit nicht bei jedem Öffnen erneut gefragt wird */
  /* Nur die ersten 11 Stellen (Hersteller, Modell, Baujahr, Werk) – die Seriennummer verlässt die App nicht */
  vinAutoDone[f]=vinAutoDone[f]||(async()=>{const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),6000);
   const r=await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(f.slice(0,11))}?format=json`,{signal:ctl.signal});clearTimeout(tm);return((await r.json()).Results||[])[0]||{}})();
  vinAutoDone[f].catch(()=>{delete vinAutoDone[f]});const d=await vinAutoDone[f];if(($('vf')||{}).value!==f)return;
  const tc=t=>String(t||'').toLowerCase().replace(/(^|[\s-])\S/g,c=>c.toUpperCase());
  if(vinFill('vb',brandCanon(IMPB[hkey(d.Make)]||tc(d.Make))))got.push('Marke');
  if(d.Model&&vinFill('vm',d.Model))got.push('Modell');
  {const before=($('vbody')||{}).value;modelHook(bodyNhtsa(d.BodyClass));if(($('vbody')||{}).value&&($('vbody')||{}).value!==before)got.push('Karosserie')}
  show('');if(got.length)vPrev()}
  catch(e){show('')}}
 else show('')}
/* Nach Modell-Eingabe: Karosserie vorbelegen (solange nicht selbst gewählt) und Cupra/Seat richtigstellen */
function modelHook(nh){const m=$('vm'),bd=$('vbody'),vb=$('vb');if(!m||!bd)return;
 if(vb&&vb.value==='Seat'&&vb.dataset.auto&&CUPRA_M.some(x=>new RegExp('(^|\\s)'+x+'($|\\s)').test(m.value.toLowerCase())))brandSet('Cupra');
 const g=bodyGuess(m.value,($('vv')||{}).value)||nh||'';if(!bd.value||bd.dataset.auto){if(g&&bd.value!==g){bd.value=g;bd.dataset.auto='1';const l=bd.closest('label');if(l&&!l.querySelector('.autob'))l.insertAdjacentHTML('beforeend','<span class="autob">automatisch eingefügt</span>')}
  else if(!g&&bd.dataset.auto){bd.value='';delete bd.dataset.auto;const b=bd.closest('label')&&bd.closest('label').querySelector('.autob');if(b)b.remove()}}}
const AUTOF={brand:'vb',model:'vm'},AUTOL={Marke:'brand',Modell:'model',Karosserie:'body',Antrieb:'ev'};
function autoList(){return Object.entries(AUTOF).filter(([k,id])=>$(id)&&$(id).dataset.auto).map(([k])=>k)}
function formVeh(){const sel=$('vcol').value,cus=sel==='__c';return{photo:vPhoto,photoL:vPhotoL===null?((curV&&curV.photoL)||0):(vPhotoL&&vPhoto?Date.now():0),fin:$('vf').value.replace(/\s+/g,'').toUpperCase().slice(0,17),brand:brandCanon($('vb').value==='__add'?'':$('vb').value),model:$('vm').value==='__add'?'':$('vm').value.trim(),variant:$('vv').value.trim(),body:$('vbody').value,color:cus?($('vcn').value.trim()||'Sonderfarbe'):sel,colorHex:cus?$('vcc').value:((COLORS.find(c=>c[0]===sel)||[])[1]||''),loc:'',spot:$('vsp').value.trim(),deliv:$('vd').value,plate:$('vk').value.trim(),nr:$('vn').value.trim(),bj:$('vbj')?$('vbj').value.trim():'',auto:autoList(),site:$('vsite')?$('vsite').value:siteOf(curV),...kmF($('vkm').value),solar:$('c2').checked,hyb:$('c3').checked,ev:$('c4').checked,used:$('vused').checked,role:$('vsef').checked?'sef':$('vvfw').checked?'vfw':$('vlzm').checked?'lzm':$('vsonst').checked?'sonst':'',pause:$('vpause').checked,...(!$('vused').checked&&$('vhdone')&&($('vhdone').checked||$('vhopen').checked)?{hand:$('vhdone').checked?'done':'open',handAt:$('vhdone').checked?$('vhd').value:''}:{}),...($('vchg')?{chg:$('vchg').checked}:{})}}
function vPrev(){if(!$('vprev'))return;$('vcw').hidden=$('vcol').value!=='__c';const v=formVeh();$('vprev').innerHTML=carSVG(v,'',1)+`<div><b>${vname(v)}${vrole(v)}</b><br><small>${BODIES[bodyOf(v)].l}${v.color?' · '+E(v.color):''}</small></div>`;
 const n=planFor({...v,archived:false}).length,b=planFor({...v,archived:false}).filter(x=>x.cat==='b12').length;$('vplan').textContent=v.deliv&&!okDeliv(v.deliv)?`Bitte ein gültiges Eingangsdatum eingeben (Jahr 2000 bis ${new Date().getFullYear()+1}).`:v.deliv?`Pflegeplan: ${n} Termine bis ${fmt(planEnd(v))}, davon ${b}× 12V-Batterie (${(curV&&curV.fin?curV.chg:v.chg)?'keine, solange die Erhaltungsladung aktiv ist':'alle '+Math.round((+S.cfg.wk||42)/7)+' Wochen'}).`:'Ohne Eingangsdatum wird kein Pflegeplan erstellt.';
 $('vhint').innerHTML=curV&&curV.fin?`Erhaltungsladung: <b>${chgTxt(curV)}</b> · ändern in der Fahrzeugansicht.`:''}
async function saveVeh(old){if(crop&&$('vcrop')&&!$('vcrop').hidden)cropApply();const jetzt=old&&RAW.veh.find(v=>v.fin===old),f=jetzt?vMisch(formVeh(),jetzt):formVeh(),fin=old||f.fin,err=t=>{$('verr').textContent=t};
 if(old&&!jetzt)return err('Dieses Fahrzeug wurde inzwischen gelöscht.');
 if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(fin))return err('Die FIN muss 17 Zeichen haben (Buchstaben ohne I, O, Q und Ziffern).');
 if(!old&&vFree()<1)return err('Dein Limit von '+vLimit()+' Fahrzeugen ist erreicht. Archiviere ein Fahrzeug oder frag ein Upgrade an.');
 if(!old&&RAW.veh.some(v=>v.fin===fin))return err((x=>x&&siteOf(x)!==S.site&&S.site!=='*'?`Diese FIN gibt es schon am Standort ${siteOf(x)}. `:'')(veh(fin))+'Ein Fahrzeug mit dieser FIN gibt es bereits.');
 if(!f.brand||!f.model)return err('Bitte Marke und Modell angeben.');
 if(!f.deliv)return err('Bitte das Eingangsdatum angeben: daraus entsteht der Pflegeplan.');
 if(f.hand==='done'&&!(okDeliv(f.handAt)&&f.handAt<=TD()))return err('Bitte ein gültiges Datum für die Übergabe angeben (bis heute).');
 if(!okDeliv(f.deliv))return err(`Das Eingangsdatum ist ungültig (${f.deliv}). Bitte ein Datum zwischen 2000 und ${new Date().getFullYear()+1} eingeben.`);
 if(f.bj&&!(+f.bj>=1950&&+f.bj<=new Date().getFullYear()+1))return err(`Baujahr bitte vierstellig eintragen, z. B. ${new Date().getFullYear()-1}.`);
 if(Number.isNaN(f.km))return err('Kilometerstand bitte nur als Zahl eintragen, z. B. 12500.');
 const pm=$('vpast')&&$('vpw')&&!$('vpw').hidden?$('vpast').value:null;
 const o=RAW.veh.find(v=>v.fin===old)||{},v={...o,...f,fin,archived:!!o.archived};delete v.zp8s;
 /* Neue Fahrzeuge: neues System (pv 2). Beim Bearbeiten bleibt die Erhaltungsladung, wie sie ist (geändert wird sie in der Fahrzeugansicht). */
 if(!old){v.pv=2;v.chg=!!f.chg;v.chgOn=v.chg?v.deliv:'';v.chgIv=[]}delete v.zp8i;delete v._id;
 busy('vsave',true,'Speichern …');
 try{await geduld(()=>db.doc('vehicles/'+fin).set(v))}catch(e){busy('vsave',false,'Speichern');return err('Speichern nicht möglich: keine Schreibrechte.')}
 /* Das große Foto lädt im Hintergrund hoch, darauf wartet niemand */
 if(vPhotoL!==null){const big=vPhotoL&&vPhoto,data=vPhotoL;delete PHL[fin];(async()=>{try{if(big)await db.doc('photos/'+fin).set({fin,data,at:new Date().toISOString()});else await db.doc('photos/'+fin).delete()}
  catch(e){if(big){await db.doc('vehicles/'+fin).update({photoL:0}).catch(()=>{});toast('Foto gespeichert. Die große Ansicht konnte nicht gespeichert werden (Firebase-Regeln für „photos“ fehlen) – es wird die kleine Version vergrößert.')}}})()}
 if(old&&!!o.pause!==!!v.pause)log(fin,v.pause?'Wartung ausgesetzt':'Wartung wieder aufgenommen');
 if(old&&siteOf(o)!==siteOf(v))log(fin,`Standort gewechselt: ${siteOf(o)} → ${siteOf(v)}`);
 /* Fahrzeug liegt an einem anderen Standort als der angezeigte: Ansicht mitnehmen */
 if(S.site!=='*'&&siteOf(v)!==S.site){S.site=siteOf(v);try{localStorage.setItem('tqsSite',S.site)}catch(e){}setTimeout(()=>toast(`Standort gewechselt: ${S.site}`),900)}
 log(fin,old?'Stammdaten geändert':'Fahrzeug angelegt');if(!f.used&&f.hand&&(f.hand!==o.hand||(f.hand==='done'&&f.handAt!==o.handAt)))log(fin,f.hand==='done'?`Übergabe erledigt am ${fmt(f.handAt)}`:'Übergabe ausständig');if(hasKm(f)&&(!old||+o.km!==f.km||!hasKm(o)))log(fin,`Kilometerstand: ${kmFmt(f.km)} km`);
 /* Gespeichert: Fenster sofort zu, das Fahrzeug steht da. Der Pflegeplan entsteht dahinter, bis dahin stehen Platzhalter in der Liste. */
 const abgl=sync(v);for(let i=0;i<40&&!RAW.veh.some(x=>x.fin===fin);i++)await new Promise(r=>setTimeout(r,20));
 mHide();if(!old){S.sel=fin;S.view='veh';S.tab='plan'}render();mReturn();
 const r=await abgl;let hr=null;if(pm&&pm!=='over'&&(!old||!o.deliv))hr=await applyHistory(v,[],pm);soon();
 toast((old?`Gespeichert · Pflegeplan aktualisiert (+${r.add} / −${r.del})`:`Fahrzeug angelegt · ${r.total} Pflegetermine bis ${fmt(planEnd(v))} eingetragen`)+(hr&&hr.old?` · ${hr.old} vergangene ${hr.old===1?'Termin':'Termine'} abgelegt${hr.catch?`, ${hr.catch} ${hr.catch===1?'Nachholtermin':'Nachholtermine'} in den nächsten 7 Tagen`:''}`:''))}
document.addEventListener('input',e=>{if(['vb','vm','vv','vbody','vcol','vcn','vcc','vd','c1','c3','c4','vused','vnew','vsef','vvfw','vchg'].includes(e.target.id)){if(e.target.dataset.auto){delete e.target.dataset.auto;const b=e.target.closest('label')&&e.target.closest('label').querySelector('.autob');if(b)b.remove()}if(e.target.id==='vm'||e.target.id==='vv')modelHook();vPrev()}});
/* 'vb' und 'vm' auch hier: Die Marke leert erst beim change-Ereignis ein unpassendes Modell, danach muss die Vorschau neu gezeichnet werden */
document.addEventListener('change',e=>{if(['vb','vm','vbody','vcol','c1','c3','c4','vd','vused','vnew','vsef','vvfw','vlzm','vsonst','vchg'].includes(e.target.id))vPrev()});
/* ---------- Erhaltungsladung (12V-Batterie am Ladegerät) ----------
   Ein: keine 12V-Ladetermine ab dem Tag. Aus: ab dem Tag wieder alle X Wochen. Jeder Zeitraum bleibt in chgIv erhalten. */
function hoShow(){const n=$('vnew'),w=$('vhw'),d=$('vhd');if(w&&n)w.hidden=!n.checked;if(d)d.hidden=!($('vhdone')&&$('vhdone').checked)}
function chgToggle(v){const wk=Math.round((+S.cfg.wk||42)/7);if(S.chgEdit===v.fin)return chgInline(v,wk);
 return v.chg?`<button class="toggle on" onclick="chgEdit('${v.fin}',this)" aria-pressed="true"><span class="sw-t"></span><span><b>Erhaltungs&shy;ladung aktiv</b><small>seit ${fmt(v.chgOn||v.deliv)} · keine 12V-Ladetermine · zum Ausschalten tippen</small></span></button>`
  :`<button class="toggle" onclick="chgEdit('${v.fin}',this)" aria-pressed="false"><span class="sw-t"></span><span><b>Erhaltungs&shy;ladung aus</b><small>12V-Batterie alle ${wk} Wochen${(v.chgIv||[]).length?' · '+chgTxt(v):''} · zum Einschalten tippen</small></span></button>`}
/* Tippen auf den Schalter: an derselben Stelle erscheint das Datumsfeld (statt eines eigenen Fensters) */
function chgInline(v,wk){const T=TD(),on=!!v.chg,last=(v.chgIv||[]).slice(-1)[0],min=on?(v.chgOn||v.deliv||''):((last&&last.b)||v.deliv||'');
 return`<div class="toggle chg-edit inl-edit ${on?'on':''}" role="group" aria-label="${on?'Erhaltungsladung beenden':'Erhaltungsladung einschalten'}">
 <label class="f ce-l"><span class="ce-t">${on?'Ladegerät abgesteckt am':'Ladegerät angesteckt am'}</span><input type="date" id="chgd" value="${S.chgDate||T}" ${min&&okDeliv(min)?`min="${min}"`:''} max="${T}" oninput="S.chgDate=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();saveChg('${v.fin}')}else if(event.key==='Escape')chgCancel()"></label>
 <small class="ce-h">${on?`Danach wieder alle ${wk} Wochen 12V-Termine.`:'Offene 12V-Ladetermine ab diesem Tag entfallen.'}</small>
 <p class="msg err" id="chge"></p>
 <div class="ce-b"><button class="btn sm" onclick="chgCancel()">Abbrechen</button><button class="btn sm p" id="chgs" onclick="saveChg('${v.fin}')">${on?'Beenden':'Einschalten'}</button></div></div>`}
/* Übergang Schalter → Datumsfeld:
   1.+2. der Punkt fährt hinüber und geht dabei fließend in eine Linie über, Text blendet aus,
   3. die Linie wandert an die Unterkante des Datumsfelds, 4. das Feld baut sich von der Linie nach oben auf, Rest blendet ein.
   „Bewegung reduzieren“: sofort das Datumsfeld. */
let chgAnim=false;
const inlFocus=()=>{const e=document.querySelector('.inl-edit'),i=e&&e.querySelector('input[type=date]:not([hidden])');if(i)i.focus({preventScroll:true})};
function chgEdit(fin,btn){return inlineMorph(btn,()=>{S.chgEdit=fin;S.chgDate=TD();render()})}
function handEdit(fin,btn){return inlineMorph(btn,()=>{S.handEdit=fin;render()})}
async function inlineMorph(btn,open){
 const show=()=>{open();inlFocus()};
 if(!btn||RM()||chgAnim||!btn.animate)return show();
 chgAnim=true;const E2='cubic-bezier(.23,1,.32,1)',IO='cubic-bezier(.65,0,.35,1)',wait=ms=>new Promise(r=>setTimeout(r,ms));
 const tr=btn.querySelector('.sw-t');let dot=null;
 try{
  /* 1+2. Punkt fährt hinüber und geht dabei fließend in eine Linie über (eine durchgehende Bewegung) */
  const t=tr.getBoundingClientRect(),b=btn.getBoundingClientRect(),was=btn.classList.contains('on');
  const sx=was?t.right-21:t.left+3,ex=was?t.left+3:t.right-21,ky=t.top+3,knob=getComputedStyle(tr,'::after').backgroundColor||'#fff';
  btn.classList.add('ce-hide');const tt=tr.style.transition;tr.style.transition='none';btn.classList.toggle('on');const col=getComputedStyle(tr).backgroundColor;tr.offsetWidth;tr.style.transition=tt;
  dot=document.createElement('div');dot.className='ce-dot';Object.assign(dot.style,{left:sx+'px',top:ky+'px',width:'18px',height:'18px',background:knob});document.body.appendChild(dot);
  btn.classList.add('ce-fade');
  const L={x:b.left+14,y:b.top+b.height/2-1,w:b.width-28,h:2};
  await dot.animate([
   {left:sx+'px',top:ky+'px',width:'18px',height:'18px',borderRadius:'9px',background:knob},
   {offset:.38,left:ex+'px',top:ky+'px',width:'18px',height:'18px',borderRadius:'9px',background:knob},
   {offset:.62,left:Math.min(ex,L.x+L.w*.35)+'px',top:(ky+5)+'px',width:Math.max(18,L.w*.45)+'px',height:'8px',borderRadius:'4px',background:col},
   {left:L.x+'px',top:L.y+'px',width:L.w+'px',height:L.h+'px',borderRadius:'1px',background:col}],{duration:340,easing:IO,fill:'forwards'}).finished;
  Object.assign(dot.style,{left:L.x+'px',top:L.y+'px',width:L.w+'px',height:L.h+'px',borderRadius:'1px',background:col});
  /* Datumsfeld vorbereiten (unsichtbar), Höhe weich vom Schalter auf das Feld */
  open();
  const ed=document.querySelector('.inl-edit'),inp=ed&&ed.querySelector('input[type=date]');if(!ed||!inp)throw 0;
  ed.classList.add('ce-enter');const h1=ed.offsetHeight;
  ed.animate([{height:b.height+'px'},{height:h1+'px'}],{duration:200,easing:E2});
  const ir=inp.getBoundingClientRect(),T2={x:ir.left,y:ir.bottom-2,w:ir.width,h:2};
  /* 3. Linie an die Unterkante des Feldes */
  await dot.animate([{left:L.x+'px',top:L.y+'px',width:L.w+'px'},{left:T2.x+'px',top:T2.y+'px',width:T2.w+'px'}],{duration:180,easing:IO,fill:'forwards'}).finished;
  /* 4. Feld baut sich von der Linie nach oben auf, Rest blendet ein */
  ed.classList.remove('ce-enter');ed.classList.add('ce-build');inp.focus({preventScroll:true});
  await dot.animate([{opacity:1},{opacity:0}],{duration:200,easing:'ease-out',fill:'forwards'}).finished;dot.remove();dot=null;
  await wait(100);ed.classList.remove('ce-build');
 }catch(e){if(dot)dot.remove();if(!document.querySelector('.inl-edit'))show()}
 finally{chgAnim=false;if(dot)dot.remove()}}
function chgCancel(){S.chgEdit=null;S.chgDate='';render()}
function handToggle(v){const d=v.hand==='done';if(S.handEdit===v.fin)return handInline(v);
 return`<button class="toggle ${d?'on':''}" onclick="handEdit('${v.fin}',this)" aria-pressed="${d}"><span class="sw-t"></span><span><b>${d?'Übergabe erledigt':v.hand==='open'?'Übergabe ausständig':'Übergabe: nicht erfasst'}</b><small>${d?`am ${fmt(v.handAt)} · zum Ändern tippen`:v.hand==='open'?'zum Erledigen tippen':'zum Festlegen tippen'}</small></span></button>`}
/* Übergabe: Schalter verwandelt sich (wie bei der Erhaltungsladung) direkt in Auswahl + Datumsfeld */
function handInline(v){const T=TD(),fin=v.fin;
 return`<div class="toggle chg-edit inl-edit ${v.hand==='done'?'on':''}" role="group" aria-label="Übergabe">
 <div class="th-seg rsegs ce-t" role="radiogroup" aria-label="Übergabe"><label class="rseg"><input type="radio" name="hmo" id="hmd" checked onchange="$('hmdt').hidden=!this.checked"><span>Erledigt</span></label><label class="rseg"><input type="radio" name="hmo" id="hmo" onchange="$('hmdt').hidden=this.checked"><span>Ausständig</span></label></div>
 <label class="f ce-l" id="hmdt"><span class="ce-t">Übergabe erledigt am</span><input type="date" id="hmdate" value="${v.handAt||T}" min="2000-01-01" max="${T}" onkeydown="if(event.key==='Enter'){event.preventDefault();saveHand('${fin}')}else if(event.key==='Escape')handCancel()"></label>
 <p class="msg err" id="hme"></p>
 <div class="ce-b"><button class="btn sm" onclick="handCancel()">Abbrechen</button><button class="btn sm p" id="hms" onclick="saveHand('${fin}')">Speichern</button></div></div>`}
function handCancel(){S.handEdit=null;render()}
async function saveHand(fin){const v=veh(fin);if(!v.fin)return;const dn=$('hmd').checked,dt=$('hmdate').value;
 if(dn&&!(okDeliv(dt)&&dt<=TD()))return $('hme').textContent='Bitte ein gültiges Datum bis heute wählen.';
 const upd={hand:dn?'done':'open',handAt:dn?dt:''};if(upd.hand===v.hand&&upd.handAt===(v.handAt||''))return handCancel();
 busy('hms',true,'Speichern …');try{await db.doc('vehicles/'+fin).update(upd)}catch(e){busy('hms',false,'Erneut versuchen');return $('hme').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 Object.assign(v,upd);const r0=RAW.veh.find(x=>x.fin===fin);if(r0&&r0!==v)Object.assign(r0,upd);log(fin,dn?`Übergabe erledigt am ${fmt(dt)}`:'Übergabe ausständig');S.handEdit=null;render();toast(dn?`Übergabe erledigt am ${fmt(dt)}.`:'Übergabe als ausständig markiert.')}
async function saveChg(fin){const v=veh(fin);if(!v.fin)return;const d=$('chgd').value,T=TD(),wk=Math.round((+S.cfg.wk||42)/7),err=t=>{$('chge').textContent=t};
 if(!okDeliv(d)||d>T)return err('Bitte ein gültiges Datum bis heute wählen.');
 let upd,txt;
 if(v.chg){const a=v.chgOn||v.deliv;if(a&&d<a)return err(`Das Datum darf nicht vor dem Einschalten (${fmt(a)}) liegen.`);
  upd={chg:false,chgOn:'',chgIv:[...(v.chgIv||[]),{a:a||d,b:d}]};txt=`Erhaltungsladung beendet am ${fmt(d)}: 12V-Batterie ab jetzt alle ${wk} Wochen`}
 else{const l=(v.chgIv||[]).slice(-1)[0];if(l&&d<l.b)return err(`Das Datum darf nicht vor dem letzten Abstecken (${fmt(l.b)}) liegen.`);
  upd={chg:true,chgOn:d};txt=`Erhaltungsladung eingeschaltet am ${fmt(d)}: keine 12V-Ladetermine`}
 busy('chgs',true,'Speichern …');try{await db.doc('vehicles/'+fin).update(upd)}catch(e){busy('chgs',false,'Erneut versuchen');return err('Speichern nicht möglich: keine Schreibrechte.')}
 Object.assign(v,upd);const r0=RAW.veh.find(x=>x.fin===fin);if(r0&&r0!==v)Object.assign(r0,upd);log(fin,txt);S.chgEdit=null;S.chgDate='';render();const r=await sync(v);toast(`${txt} · 12V-Termine angepasst (+${r.add} / −${r.del})`)}
function kmModal(fin){const v=veh(fin);if(!v.fin)return;
 modal(`<header><div style="flex:1"><h3>Kilometerstand</h3><span class="muted">${vname(v)}${vrole(v)} · <span class="mono">${E(fin)}</span></span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">Aktueller Kilometerstand<input id="kmv" inputmode="numeric" autocomplete="off" value="${hasKm(v)?kmFmt(v.km):''}" placeholder="z. B. 12.500" onkeydown="if(event.key==='Enter')saveKm('${fin}')"></label>
 <span class="hint">Bisher: ${kmTxt(v)}</span><p class="msg err" id="kmerr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="kmsv" onclick="saveKm('${fin}')">Speichern</button></footer>`);fok('kmv',1)}
async function saveKm(fin){const v=veh(fin);curV=v;const f=kmF($('kmv').value);curV=null;if(Number.isNaN(f.km))return $('kmerr').textContent='Bitte nur eine Zahl eintragen, z. B. 12500.';
 if(f.km!==''&&hasKm(v)&&f.km<+v.km&&!confirm(`Der neue Stand (${kmFmt(f.km)} km) ist niedriger als der bisherige (${kmFmt(v.km)} km). Trotzdem speichern?`))return;
 busy('kmsv',true,'Speichern …');try{await db.doc('vehicles/'+fin).update(f)}catch(e){busy('kmsv',false,'Speichern');return $('kmerr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 Object.assign(v,f);if(f.km!=='')log(fin,`Kilometerstand: ${kmFmt(f.km)} km`);mHide();render();toast(f.km===''?'Kilometerstand entfernt.':`Kilometerstand ${kmFmt(f.km)} km gespeichert.`)}
function spotModal(fin){const v=veh(fin);if(!v.fin)return;
 modal(`<header><div style="flex:1"><h3>Umparken</h3><span class="muted">${vname(v)}${vrole(v)} · <span class="mono">${E(fin)}</span></span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">Stellplatz<input id="sps" list="spots2" value="${E(place(v))}" placeholder="z. B. GW Platz oder Halle 2 · 14"><datalist id="spots2">${uniq(S.veh.map(place)).map(x=>`<option value="${E(x)}">`).join('')}</datalist></label>
 <span class="hint">Bisher: ${E(place(v))||'kein Stellplatz'}</span></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="spsv" onclick="saveSpot('${fin}')">Speichern</button></footer>`);fok('sps',1);
 $('sps').addEventListener('keydown',e=>{if(e.key==='Enter')saveSpot(fin)})}
async function saveSpot(fin){const v=veh(fin),loc='',spot=$('sps').value.trim();if(spot===place(v)&&!v.loc)return closeM();
 const alt={loc:v.loc||'',spot:v.spot||'',site:v.site||''},von=place(v);busy('spsv',true,'Speichern …');try{await db.doc('vehicles/'+fin).update({loc,spot,site:siteOf(v)})}catch(e){busy('spsv',false,'Speichern');return toast('Speichern nicht möglich: keine Schreibrechte.')}
 log(fin,`Umgeparkt: ${von||'–'} → ${spot||'–'}`);v.site=siteOf(v);v.loc=loc;v.spot=spot;closeM();
 toast('Stellplatz gespeichert.',async()=>{await db.doc('vehicles/'+fin).update(alt);Object.assign(veh(fin),alt);log(fin,`Umparken rückgängig: zurück auf ${von||'–'}`);render()})}
function delVehModal(fin){const v=veh(fin);if(!v.fin||!v.archived)return;const key=fin.slice(-6),n=RAW.tasks.filter(t=>t.fin===fin).length,np=RAW.prob.filter(p=>p.fin===fin).length;
 modal(`<header><div style="flex:1"><h3>Fahrzeug endgültig löschen</h3><span class="muted">${vname(v)}${vrole(v)} · <span class="mono">${E(fin)}</span></span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p class="msg err" style="display:block">Das kann <b>nicht rückgängig</b> gemacht werden.</p>
 <p>Gelöscht werden das Fahrzeug, ${n} ${n===1?'Pflegetermin':'Pflegetermine'} (inkl. Batterie-Messwerte), ${np} ${np===1?'Problemmeldung':'Problemmeldungen'}${v.photo?' und das Foto':''}. Die Historie bleibt als Nachweis gespeichert. Ein PDF-Protokoll danach ist nicht mehr möglich – lade es vorher herunter, falls du es brauchst.</p>
 <div><button class="btn sm" onclick="pdfProtokoll('${fin}')">${IC.pdf} PDF-Protokoll vorher sichern</button></div>
 <label class="f" style="margin-top:14px"><span>Zum Bestätigen die letzten 6 Zeichen der FIN eingeben: <b class="mono">${key}</b></span><input id="dvk" autocomplete="off" autocapitalize="characters" class="mono"></label><p class="msg err" id="dverr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn" style="background:#c62828;border-color:#c62828;color:#fff" id="dvsv" disabled onclick="delVeh('${fin}')">Endgültig löschen</button></footer>`);
 setTimeout(()=>{const i=$('dvk');if(i){i.focus({preventScroll:true});i.oninput=()=>{$('dvsv').disabled=i.value.trim().toUpperCase()!==key}}},50)}
async function delVeh(fin){const v=veh(fin);if(!v.fin||!v.archived)return;busy('dvsv',true,'Löschen …');
 const ops=[...RAW.tasks.filter(t=>t.fin===fin).map(t=>['delete','tasks/'+t._id]),...RAW.prob.filter(p=>p.fin===fin).map(p=>['delete','problems/'+p._id])];/* Historie bleibt erhalten (nur ergänzbar, nie löschbar) */log(fin,'Fahrzeug endgültig gelöscht: '+vname(v)+(v.plate?' · '+v.plate:''));
 try{if((await writeAll(ops)).size)throw new Error('nicht alles gelöscht');
  await db.doc('photos/'+fin).delete().catch(()=>{});await db.doc('vehicles/'+fin).delete()}
 catch(e){console.error(e);busy('dvsv',false,'Endgültig löschen');return $('dverr').textContent='Löschen nicht möglich: keine Berechtigung (Firestore-Regeln) oder keine Verbindung.'}
 delete PHL[fin];mHide();S.sel=null;S.view='veh_l';render();toast('Fahrzeug gelöscht.')}
async function archive(fin){const v=veh(fin);if(!v.fin)return;if(v.archived&&vFree()<1)return limitModal('Das Fahrzeug kann erst wieder aktiviert werden, wenn ein Platz frei ist.');const an=!v.archived;
 try{await db.doc('vehicles/'+fin).update({archived:an})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}
 v.archived=an;render();log(fin,an?'Archiviert':'Reaktiviert');await sync(v);toast(an?'Archiviert. Offene Termine wurden entfernt.':'Reaktiviert. Pflegeplan neu erstellt.',()=>archive(fin))}

/* Verwendung: höchstens eine Option */
function roleOne(el){if(el.checked)document.querySelectorAll('input[name="vrole"]').forEach(x=>{if(x!==el)x.checked=false})}
async function pauseOff(fin){const v=veh(fin);try{await db.doc('vehicles/'+fin).update({pause:false})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}v.pause=false;log(fin,'Wartung wieder aufgenommen');render();toast('Wartung wieder aufgenommen.')}
async function pauseOn(fin){const v=veh(fin);try{await db.doc('vehicles/'+fin).update({pause:true})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}v.pause=true;log(fin,'Wartung ausgesetzt');render();toast('Wartung ausgesetzt – die Termine zählen jetzt nirgends.',()=>pauseOff(fin))}

/* Fahrzeug an einen anderen Standort verschieben (Fahrzeug > Mehr) */
function vehSiteModal(fin){const v=veh(fin);if(!v.fin)return;const cur=siteOf(v),other=SITES().filter(x=>x!==cur);
 if(!other.length)return modal(`<header><div style="flex:1"><h3>Standort wechseln</h3></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p style="margin:0">Es gibt bisher nur den Standort <b>${E(cur)}</b>. Lege zuerst unter Einstellungen → Standorte einen weiteren an.</p></div>
 <footer><button class="btn" onclick="closeM()">Schließen</button>${canCfg()?`<button class="btn p" onclick="closeM();go('set')">Zu den Einstellungen</button>`:''}</footer>`);
 const pl=x=>uniq(RAW.veh.filter(y=>!y.archived&&siteOf(y)===x).map(place)).sort(NAT.compare);
 modal(`<header><div style="flex:1"><h3>Standort wechseln</h3><span class="muted">${vname(v)}${vrole(v)} · <span class="mono">${E(fin)}</span></span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><div class="f"><span>Neuer Standort <small class="muted">bisher ${E(cur)}</small></span><div class="site-pick" role="radiogroup" aria-label="Neuer Standort">${other.map((x,i)=>`<label class="so"><input type="radio" name="nsite" value="${E(x)}" ${i?'':'checked'} onchange="sitePl()"><span>${IC.pin} ${E(x)}</span></label>`).join('')}</div></div>
 <label class="f">Stellplatz am neuen Standort <small class="muted">optional</small><input id="nsp" list="nspl" placeholder="z. B. GW Platz"><datalist id="nspl"></datalist></label>
 <span class="hint">Pflegeplan, Historie, Notizen und Probleme ziehen mit um.</span></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="nsv" onclick="vehSiteSave('${fin}')">Verschieben</button></footer>`);
 window.sitePl=()=>{const t=(document.querySelector('input[name="nsite"]:checked')||{}).value;$('nspl').innerHTML=pl(t).map(x=>`<option value="${E(x)}">`).join('')};sitePl();
 $('nsp').addEventListener('keydown',e=>{if(e.key==='Enter')vehSiteSave(fin)})}
async function vehSiteSave(fin){const v=veh(fin),to=(document.querySelector('input[name="nsite"]:checked')||{}).value,spot=$('nsp').value.trim();if(!to||!v.fin)return;
 const from=siteOf(v),old={site:v.site||from,loc:v.loc||'',spot:v.spot||'',ord:typeof v.ord==='number'?v.ord:null};busy('nsv',true,'Verschieben …');
 try{await db.doc('vehicles/'+fin).update({site:to,loc:'',spot,ord:null})}catch(e){busy('nsv',false,'Verschieben');return toast('Speichern nicht möglich: keine Schreibrechte.')}
 Object.assign(v,{site:to,loc:'',spot,ord:null});log(fin,`Standort gewechselt: ${from} → ${to}${spot?` (Stellplatz ${spot})`:''}`);closeM();applySite();
 if(S.site!=='*'&&S.site!==to){S.view='veh_l';S.sel=null}render();
 toast(`${vname(v).replace(/&amp;/g,'&')} ist jetzt in ${to}.`,async()=>{await db.doc('vehicles/'+fin).update(old);Object.assign(v,old);log(fin,`Standortwechsel rückgängig: zurück nach ${from}`);applySite();render()})}
