/* start.js – Navigation, Menüs, Notizen, Ansicht merken, Offline – und der Start der App (muss als letzte Datei geladen werden) */
/* ---------- Rahmen ---------- */
/* Seltene Seiten stehen unter „Mehr“ (Computer) bzw. im Menü oben rechts (Handy) */
const wideNav=()=>innerWidth>760;
const navL=(late,pr)=>SEITEN.map(([v,l,ic])=>{const c={dash:late,pk:pkCount(),prob:pr}[v],on=S.view===v||(v==='veh_l'&&S.view==='veh');
 return`<button class="nv${on?' on':''}"${on?' aria-current="page"':''} title="${l} (${keyOf(v)})" onclick="${v==='veh_l'?"goVeh('')":`go('${v}')`}">${ic}<span class="lb">${l}</span>${c?`<span class="nv-c num" data-num>${c}</span>`:''}</button>`}).join('');
const navMe=()=>[IC.user,E(me())+`<small>${E(S.acct.email||'')}</small>`,'profileModal()'];
const navMore=()=>[[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()'],canTeam()?[IC.stat,'Auswertung',"go('stat')"]:null,canTeam()?[IC.user,'Mitarbeiter',"go('team')"]:null,[IC.set,'Einstellungen',"go('set')"],'-',navMe()];
function renderNav(o={}){const late=activeTasks().filter(t=>t.status!=='Erledigt'&&t.due<TD()).length,pr=S.prob.filter(p=>p.status==='Offen').length,pk=pkCount(),n=(x,c)=>c?` <b class="mn-c">${c}</b>`:'';
 morph($('nav'),`<div class="brand" data-own><button class="brand-r" onclick="appReload(this)" title="Seite aktualisieren (neueste Version und Daten laden)" aria-label="Fahrzeugpflege – Seite aktualisieren">${LOGO}<div><b>Fahrzeugpflege</b>${DEMO?'<small>Demo-Version</small>':''}</div></button></div>
 <div class="nl">${navL(late,pr)}</div>
 <button class="scanb srch" onclick="cmdOpen()" title="Suchen (${CTRL}K)" aria-label="Suchen">${IC.search}<span class="lb">Suchen</span></button>
 <button class="scanb" onclick="scanModal()" title="FIN scannen oder suchen">${IC.scan}<span class="lb">FIN scannen</span></button>
 <div class="sitem">${DEMO?`<button class="btn sm sitebtn" onclick="endDemo()">Demo beenden</button>`:dd(IC.pin+'<span>'+E(siteLbl())+'</span>'+IC.chevd,[...SITES().map(x=>[IC.pin,E(x)+(S.site===x?' ✓':''),`setSite('${J(x)}')`]),SITES().length>1?[IC.pin,'Alle Standorte'+(S.site==='*'?' ✓':''),"setSite('*')"]:null,...(canCfg()?['-',[IC.plus,'Standort hinzufügen','siteModal()']]:[])],{b:'sm sitebtn',title:'Standort '+E(siteLbl())+', wechseln'})}</div>
 <button class="relb relb-m${syncWait.size?' spin':''}" onclick="appReload(this)" title="App aktualisieren" aria-label="App aktualisieren">${IC.reload}</button>
 <div class="mnav">${wideNav()?dd(IC.menu+'<span class="lb">Mehr</span>',navMore(),{b:'mnb'+(['stat','team','set'].includes(S.view)?' on':''),title:'Mehr'})
  :dd(IC.menu+(pr?`<span class="mn-n">${pr}</span>`:''),[[IC.hof,'Hofplan',"go('hof')"],[IC.pk,'§57a-Pickerl'+n(0,pk),"go('pk')"],[IC.warn,'Probleme'+n(0,pr),"go('prob')"],[IC.note,'Notizen',"go('notes')"],...navMore()],{b:'mnb',title:'Menü'})}</div>`,{bg:o.bg,roll:mvOn()});rlAttach();
 const on=v=>S.view===v||(S.view==='veh'&&v==='veh_l'),TB=[['dash','Start',IC.dash,late],['tour','Rundgang',IC.route],['scan','Scannen',IC.scan],['cal','Kalender',IC.cal],['veh_l','Fahrzeuge',IC.car]];
 morph($('tabbar'),TB.map(([v,l,ic,c])=>v==='scan'?`<button class="tb-scan" onclick="scanModal()" aria-label="FIN scannen"><span class="tb-c">${ic}</span><span>${l}</span></button>`:
  `<button class="${on(v)?'on':''}" aria-current="${on(v)?'page':'false'}" onclick="go('${v}')">${ic}<span>${l}</span>${c?`<span class="tb-n" data-num>${c>99?'99+':c}</span>`:''}</button>`).join(''),{bg:o.bg,roll:mvOn()})}
/* Neu zeichnen, wenn sich beim Ändern der Fenstergröße die Aufteilung ändert */
let layK='';const layout=()=>wideNav()+'|'+(innerWidth>=2000);
addEventListener('resize',()=>{const k=layout();if(k!==layK){layK=k;soon()}});
/* Neueste Version laden: Browser-Zwischenspeicher für die Seite umgehen, dann neu laden (Daten bleiben erhalten) */
async function appReload(b){if(RL)return;const lg=b&&b.classList.contains('brand-r')&&!RM();if(lg)rlStart();if(DEMO){render();rlEnd();return toast('Demo: Ansicht aktualisiert.')}if(b&&!lg)b.classList.add('spin');
 try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)await reg.update().catch(()=>{});
  await Promise.all([fetch('./',{cache:'reload'}),fetch('./index.html',{cache:'reload'})].map(p=>p.catch(()=>{})));
  if(window.caches)for(const k of await caches.keys()){const c=await caches.open(k);await c.delete('./');await c.delete('./index.html')}}catch(e){}
 /* Gespeicherten Datenstand verwerfen, damit nach dem Neuladen alles frisch vom Server kommt.
    Vorher warten, bis alle eigenen Änderungen beim Server angekommen sind – sonst gingen sie verloren. */
 if(db){try{await Promise.race([db.waitForPendingWrites(),new Promise((_,no)=>setTimeout(()=>no(new Error('pending')),5000))]);
   await db.terminate();await db.clearPersistence()}
  catch(e){if(e&&e.message==='pending'){if(b)b.classList.remove('spin');rlEnd();
    toast('Es gibt noch Änderungen, die nicht beim Server angekommen sind (keine Verbindung?). Bitte Internet prüfen und erneut aktualisieren.');return}}}
 if(lg)await rlHandover();location.reload()}
/* ---------- Aufklapp-Menüs ---------- */
function dd(label,items,o={}){return`<div class="dd${o.cls?' '+o.cls:''}"><button class="btn${o.b?' '+o.b:''}" onclick="ddT(event,this)" aria-haspopup="menu" aria-expanded="false"${o.title?` title="${o.title}" aria-label="${o.title}"`:''}>${label}</button><div class="ddm" role="menu">${items.filter(Boolean).map(i=>i==='-'?'<hr>':`<button role="menuitem" class="${i[3]||''}" onclick="ddClose();${i[2]}">${i[0]||''}<span>${i[1]}</span></button>`).join('')}</div></div>`}
function ddT(e,b){e.stopPropagation();const d=b.parentNode,on=!d.classList.contains('open');ddClose();if(on){d.classList.add('open');b.setAttribute('aria-expanded','true');
 const m=d.querySelector('.ddm'),r=m.getBoundingClientRect();d.classList.toggle('left',r.left<8);const f=m.querySelector('button');if(f&&e.detail===0)f.focus()}}
function ddClose(){document.querySelectorAll('.dd.open').forEach(d=>{d.classList.remove('open','left');d.firstElementChild.setAttribute('aria-expanded','false')})}
document.addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('.dd'))ddClose()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.dd.open')){e.stopImmediatePropagation();ddClose()}},true);
/* „Fahrzeug hinzufügen“ mit Menü: anlegen, scannen, Liste importieren */
const addBtn=()=>`<div class="split"><button class="btn p" onclick="vehModal()">${IC.plus} Fahrzeug hinzufügen</button>${dd(IC.chevd,[[IC.plus,'Fahrzeug anlegen','vehModal()'],[IC.scan,'FIN scannen','scanModal()'],'-',[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()']],{b:'p',title:'Weitere Möglichkeiten zum Hinzufügen'})}</div>`;
function siteModal(){if(DEMO)return toast('In der Demo-Version gibt es nur einen Standort.');if(needAdmin())return;modal(`<header><div style="flex:1"><h3>Standort hinzufügen</h3><span class="muted">z. B. ein weiterer Betrieb oder eine Filiale</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">Name des Standorts<input id="sitn" placeholder="z. B. Salzburg" maxlength="35" onkeydown="if(event.key==='Enter')saveSite()"></label>
 <p class="hint">Der neue Standort startet leer: Dashboard, Fahrzeuge und Maßnahmen zeigen dann nur seine Fahrzeuge. Die Fahrzeuge der anderen Standorte bleiben gespeichert und sind jederzeit über „Standort“ oder „Alle Standorte“ erreichbar.</p><p class="msg err" id="siterr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="sitsv" onclick="saveSite()">Standort anlegen</button></footer>`);fok('sitn')}
async function saveSite(){const n=$('sitn').value.trim().replace(/\s+/g,' '),L=SITES();if(!n)return $('siterr').textContent='Bitte einen Namen eingeben.';
 if(n==='*'||L.some(x=>x.toLowerCase()===n.toLowerCase()))return $('siterr').textContent='Diesen Standort gibt es schon.';
 try{await db.doc('settings/cfg').set({sites:[...L,n]},{merge:true})}catch(e){return $('siterr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 S.cfg={...S.cfg,sites:[...L,n]};log('',`Standort angelegt: ${n}`);closeM();S.view='dash';setSite(n,true);toast(`Standort „${n}“ angelegt – jetzt kannst du hier Fahrzeuge eintragen.`)}
function siteRenModal(i){const L=SITES(),o=L[i];modal(`<header><div style="flex:1"><h3>Standort umbenennen</h3><span class="muted">${E(o)}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">Neuer Name<input id="sitn" value="${E(o)}" maxlength="35" onkeydown="if(event.key==='Enter')saveSiteRen(${i})"></label><p class="msg err" id="siterr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="sitsv" onclick="saveSiteRen(${i})">Speichern</button></footer>`)}
async function saveSiteRen(i){if(needAdmin())return;const L=SITES(),o=L[i],n=$('sitn').value.trim().replace(/\s+/g,' ');if(!n||n===o)return closeM();
 if(n==='*'||L.some((x,j)=>j!==i&&x.toLowerCase()===n.toLowerCase()))return $('siterr').textContent='Diesen Standort gibt es schon.';
 const nl=L.map((x,j)=>j===i?n:x),mv=RAW.veh.filter(v=>v.site===o||locSite(v)===o).map(v=>({v,u:locSite(v)===o?{site:siteOf(v)===o?n:v.site||'',loc:''}:{site:n}}));busy('sitsv',true,'Speichern …');
 try{await db.doc('settings/cfg').set({sites:nl},{merge:true});if((await writeAll(mv.map(({v,u})=>['update','vehicles/'+v.fin,u]))).size)throw 0}catch(e){busy('sitsv',false,'Speichern');return $('siterr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 S.cfg={...S.cfg,sites:nl};mv.forEach(({v,u})=>Object.assign(v,u));if(S.site===o)S.site=n;try{localStorage.setItem('tqsSite',S.site)}catch(e){}log('',`Standort umbenannt: ${o} → ${n}`);closeM();render();toast('Standort umbenannt.')}
async function delSite(i){if(needAdmin())return;const L=SITES(),o=L[i];if(L.length<2)return;if(RAW.veh.some(v=>siteOf(v)===o))return toast('Der Standort hat noch Fahrzeuge. Bitte zuerst verschieben oder löschen.');
 if(!confirm(`Standort „${o}“ entfernen?`))return;const nl=L.filter((x,j)=>j!==i);
 try{await db.doc('settings/cfg').set({sites:nl},{merge:true})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}
 S.cfg={...S.cfg,sites:nl};log('',`Standort entfernt: ${o}`);render();toast('Standort entfernt.')}
/* ---------- Notizen (eigene Seite + Reiter am Fahrzeug; nicht im Dashboard) ---------- */
function noteForm(fin){const vs=S.veh.filter(v=>!v.archived).sort((a,b)=>vname(a).localeCompare(vname(b)));
 return`<div class="nform"><textarea id="ntx" rows="3" placeholder="Notiz schreiben …" maxlength="4000">${E((S.nDraft=S.nDraft||{})[S.view+'|'+S.sel]||'')}</textarea>
 <div class="nrow">${fin===undefined?`<select id="nfin" aria-label="Fahrzeug"><option value="">Ohne Fahrzeug (allgemein)</option>${vs.map(v=>`<option value="${v.fin}" ${S.nFin===v.fin?'selected':''}>${E(vname(v))}${vroleT(v)} · …${v.fin.slice(-6)}${v.plate?' · '+E(v.plate):''}</option>`).join('')}</select>`:`<input type="hidden" id="nfin" value="${fin}">`}
 <span style="flex:1"></span><button class="btn p" id="nsv" onclick="saveNote()">${IC.plus} Notiz speichern</button></div></div>`}
function noteList(ns,showVeh){if(!ns.length)return'<p class="empty">Noch keine Notizen.</p>';
 return`<div class="nlist">${ns.map(n=>{const v=n.fin?veh(n.fin):null,mine=n.uid===(S.acct&&S.acct.uid);return`<article class="note" data-k="n:${n._id}" data-sw="${n._id}" data-swr="nedit" data-swl="ndel">
 <div class="nhd">${showVeh?(v&&v.fin?`<button class="link" onclick="openVeh('${v.fin}');S.tab='notes';render()">${IC.car} ${E(vname(v))}${vrole(v)} <span class="mono muted">…${v.fin.slice(-6)}</span></button>`:'<span class="muted">Allgemein</span>'):''}
 <span class="muted">${E(n.by||'')} · ${new Date(n.at).toLocaleString('de-AT',{dateStyle:'short',timeStyle:'short'})}${n.upd?' · bearbeitet':''}</span><span style="flex:1"></span>
 ${dd(IC.more,[[IC.edit,'Bearbeiten',`noteEdit('${n._id}')`],[IC.trash||'','Löschen',`delNote('${n._id}')`,'d']],{b:'sm ghost',title:'Notiz bearbeiten oder löschen'})}</div>
 <div class="ntx" id="nt_${n._id}">${E(n.text)}</div></article>`}).join('')}</div>`}
function notesPage(){const q=(S.nq||'').toLowerCase(),f=S.nF||'';
 let ns=S.notes;if(f==='none')ns=ns.filter(n=>!n.fin);else if(f)ns=ns.filter(n=>n.fin===f);
 if(q)ns=ns.filter(n=>(n.text+' '+(n.by||'')+' '+(n.fin?vname(veh(n.fin))+' '+n.fin:'')).toLowerCase().includes(q));
 const vs=[...new Set(S.notes.filter(n=>n.fin).map(n=>n.fin))].map(veh).filter(v=>v.fin).sort((a,b)=>vname(a).localeCompare(vname(b)));
 return`<div class="head"><h2>Notizen</h2></div>
 <section class="panel"><div class="pb">${noteForm()}</div></section>
 <div class="tools"><input id="nq" placeholder="Notizen durchsuchen …" value="${E(S.nq||'')}"><select id="nF" aria-label="Fahrzeug filtern"><option value="">Alle Notizen (${S.notes.length})</option><option value="none" ${f==='none'?'selected':''}>Ohne Fahrzeug</option>${vs.map(v=>`<option value="${v.fin}" ${f===v.fin?'selected':''}>${E(vname(v))}${vroleT(v)} · …${v.fin.slice(-6)}</option>`).join('')}</select></div>
 <section class="panel"><div class="pb">${noteList(ns,1)}</div></section>`}
async function saveNote(){const t=$('ntx').value.trim(),fin=$('nfin')?$('nfin').value:'';if(!t){$('ntx').focus();return toast('Bitte zuerst eine Notiz schreiben.')}
 if($('nsv').disabled)return;const id=S.nId=S.nId||newId(),n={text:t,fin,site:fin?siteOf(veh(fin)):(S.site!=='*'?S.site:SITES()[0]),by:me(),uid:S.acct.uid,at:new Date().toISOString()};
 busy('nsv',true,'Speichern …');try{await db.doc('notes/'+id).set(n)}catch(e){busy('nsv',false,'Notiz speichern');return toast('Speichern nicht möglich: keine Schreibrechte (Firestore-Regeln für „notes“ fehlen?).')}
 S.nFin=fin;S.nId='';delete S.nDraft[S.view+'|'+S.sel];render();toast('Notiz gespeichert.')}
function noteEdit(id){const n=RAW.notes.find(x=>x._id===id);if(!n)return;
 modal(`<header><div style="flex:1"><h3>Notiz bearbeiten</h3><span class="muted">${n.fin?E(vname(veh(n.fin))):'Allgemein'}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><textarea id="netx" rows="6" maxlength="4000" style="width:100%">${E(n.text)}</textarea></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="nesv" onclick="saveNoteEdit('${id}')">Speichern</button></footer>`);modalLock=true;fok('netx')}
async function saveNoteEdit(id){const t=$('netx').value.trim();if(!t)return toast('Die Notiz ist leer. Zum Entfernen bitte „Löschen“ verwenden.');
 busy('nesv',true,'Speichern …');try{await db.doc('notes/'+id).update({text:t,upd:new Date().toISOString(),updBy:me()})}catch(e){busy('nesv',false,'Speichern');return toast('Speichern nicht möglich: keine Schreibrechte.')}
 const n=RAW.notes.find(x=>x._id===id);if(n){n.text=t;n.upd=1}closeM();render();toast('Notiz gespeichert.')}
/* Eigene Notiz: sofort weg, mit „Rückgängig“. Die eines Kollegen erst nach Rückfrage (die Regeln erlauben nur ihm, sie wieder anzulegen) */
async function delNote(id){const n=RAW.notes.find(x=>x._id===id);if(!n)return;const mine=n.uid&&n.uid===S.acct.uid;if(!mine&&!confirm(`Die Notiz${n.by?' von '+n.by:''} wirklich löschen?`))return;const{_id,...d}=n;
 RAW.notes=RAW.notes.filter(x=>x._id!==id);render();try{await db.doc('notes/'+id).delete()}catch(e){RAW.notes.push(n);render();return toast('Löschen nicht möglich: keine Schreibrechte.')}
 toast('Notiz gelöscht.',mine?async()=>{await db.doc('notes/'+id).set(d)}:null)}
function goVeh(f){S.fl=f;S.q='';go('veh_l')}
/* Nochmal auf dieselbe Seite: nach oben rollen, im Hofplan zurück zur Übersicht */
function go(v){const same=S.view===v;if(same&&v==='hof'&&S.hofZ){S.hofZ='';S.hofSel=S.hofMove=null;return render({dir:-1,scroll:()=>scrollTo(0,0)})}S.view=v;render();if(same&&scrollY>0)scrollTo({top:0,behavior:RM()?'auto':'smooth'})}
/* Datenänderungen kommen oft in Schüben: einmal gesammelt neu zeichnen, und nie mitten im Antippen,
   damit sich nichts unter dem Finger verschiebt */
let rT=0,touching=false,pend=false,touchT=0,blocked=false;
function soon(){if(touching){pend=true;return}clearTimeout(rT);rT=setTimeout(()=>{pend=false;render({bg:1})},90)}
const touchEnd=()=>{touching=false;clearTimeout(touchT);if(pend)setTimeout(soon,250)};
/* Sicherheitsnetz: kommt das Loslassen nie an (Maus aus dem Fenster gezogen, App gewechselt), nach 2 s trotzdem weiterzeichnen */
addEventListener('pointerdown',()=>{touching=true;clearTimeout(touchT);touchT=setTimeout(touchEnd,2000)},{passive:true,capture:true});
['pointerup','pointercancel'].forEach(e=>addEventListener(e,touchEnd,{passive:true,capture:true}));
addEventListener('blur',touchEnd);document.addEventListener('visibilitychange',touchEnd);
/* Während ein Fenster offen ist, wird die Seite dahinter nicht neu gezeichnet – sobald es zu ist, sofort nachholen,
   sonst bleiben alte Zahlen stehen (z. B. nach dem Abhaken einer Maßnahme im Fenster) */
{const mo=new MutationObserver(()=>{if(blocked&&$('mod').hidden&&$('alrt').hidden){blocked=false;soon()}});['mod','alrt'].forEach(id=>mo.observe($(id),{attributes:true,attributeFilter:['hidden']}))}
let holdR=0;
/* ---------- Ansicht beim Neuladen behalten ----------
   Merkt sich (nur in diesem Browser-Tab) Seite, Fahrzeug, Reiter und Scrollposition; nach „Aktualisieren“ geht es dort weiter. */
const NAVK='tqsNav';let navPending=null,navScroll=0;
function navSave(){if(!S.acct||DEMO)return;const dp=S.dev&&!$('devhome').hidden;
 try{sessionStorage.setItem(NAVK,JSON.stringify({u:S.acct.uid,dev:!!S.dev,mode:dp?'devpage':'app',ten:TEN?TEN.id:null,view:S.view,sel:S.sel,tab:S.tab,setTab:S.setTab||null,cv:S.cv,dvt:DEVT?DEVT.id:null,dvTab:DEVT?DEVT.tab:null,y:dp?($('devhome').scrollTop||0):(window.scrollY||0)}))}catch(e){}}
function navLoad(uid){try{const st=JSON.parse(sessionStorage.getItem(NAVK)||'null');return st&&st.u===uid?st:null}catch(e){return null}}
function navApply(st){S.view=st.view||'dash';S.sel=st.sel||null;S.tab=st.tab||'plan';if(st.setTab)S.setTab=st.setTab;if(st.cv)S.cv=st.cv;navScroll=st.y||0;S.pickSite=false;const sp=$('sitepick');if(sp&&!ACT){sp.hidden=true;sp.innerHTML=''}}
addEventListener('pagehide',navSave);
/* Titel des Fensters: die aktuelle Seite, beim Fahrzeug sein Name */
function pageT(){if(S.view==='veh'){const v=veh(S.sel);if(v.fin)return[v.brand,v.model].filter(Boolean).join(' ')||'Fahrzeug'}return{dash:'Start',tour:'Rundgang',hof:'Hofplan',cal:'Kalender',veh_l:'Fahrzeuge',veh:'Fahrzeug',notes:'Notizen',pk:'Pickerl',prob:'Probleme',set:'Einstellungen',team:'Mitarbeiter',stat:'Auswertung'}[S.view]||'Start'}
/* Zahlen im Menü und der Fortschritt im Rundgang zählen beim Abhaken sofort mit, auch wenn die Liste noch still hält */
function zahlen(){applySite();renderNav({bg:1});const e=S.view==='tour'&&document.querySelector('#main .tpg');if(e){const d=tourDn(),n=tourTs().filter(t=>!S.tourL||placeZone(veh(t.fin))===S.tourL).length;morphEl(e,tourPg(d,d+n),{roll:mvOn()})}}
/* o.bg: neue Daten im Hintergrund (nichts zurücksetzen, was gerade jemand eingibt) · o.still: Tippen in einem Suchfeld (nichts bewegen) */
function render(o){o=o||{};if(!db||!S.acct||$('app').hidden)return;navSave();
 /* Gerade wird abgehakt oder ein Schalter verwandelt sich: Daten aus dem Hintergrund so lange zurückhalten */
 if(o.bg&&(Date.now()<holdR||chgAnim)){if(Date.now()<holdR)zahlen();clearTimeout(rT);rT=setTimeout(()=>render(o),Math.max(60,holdR-Date.now()+20));return}
 if(sdWasSet&&S.view!=='set'&&sdDirty()){if(confirm('Es gibt ungespeicherte Änderungen in den Einstellungen. Verwerfen?')){if(S.sd.theme)applyTheme(getTheme());S.sd=null}else S.view='set'}sdWasSet=S.view==='set';applySite();
 if(S.pickSite){$('sitepick').hidden=false;$('sitepick').innerHTML=sitePickHtml();return}if(!$('mod').hidden||!$('alrt').hidden){blocked=true;return}
 S.vis=[];if(S.selMode&&S.selKey!==S.view+'|'+S.sel+'|'+S.tab){S.selMode=false;S.pick=new Set()}
 if(logSub&&(S.view!=='veh'||S.sel!==logSub.fin))logEnd();
 const fm=fMark(),sg=mvOn()&&!o.still?segSnap():null;renderNav(o);
 /* Noch keine Daten (z. B. direkt nach „Aktualisieren“, Zwischenspeicher leer): Ladeanzeige statt lauter Nullen */
 if((syncWait.has('veh')&&!S.veh.length)||(syncWait.has('tasks')&&!S.tasks.length)){if(!$('main').querySelector('.skel'))$('main').innerHTML=skelH();pgPv='';return}
 if(S.view==='veh'&&S.ready.veh&&!RAW.veh.some(v=>v.fin===S.sel)){S.view='veh_l';S.sel=null}
 const f={dash,tour,hof:hofPage,cal,veh_l:vlist,veh:vdet,notes:notesPage,pk:pkPage,prob:()=>`<div class="head"><h2>Probleme</h2><button class="btn p ib" onclick="probModal()" aria-label="Problem melden">${IC.plus}<span>Problem melden</span></button></div><section class="panel">${probTbl(S.prob.slice(),1)}</section>`,set:sett,team:teamPage,stat:statPage}[S.view]||dash;
 if(navScroll&&S.ready.veh&&S.ready.tasks){const y=navScroll;navScroll=0;setTimeout(()=>window.scrollTo(0,y),60)}
 document.title=pageT()+' – Fahrzeugpflege';$('main').dataset.view=S.view;
 histKeep();pageDraw(demoBar()+devBar()+aboBar()+f()+(S.selMode?selBar():''),pKey(),o);
 document.querySelectorAll('#main input[data-mixed="true"]').forEach(e=>e.indeterminate=true);document.body.classList.toggle('has-sel',S.selMode);
 if(sg)segPlay(sg);if(S.view==='hof')requestAnimationFrame(hofDraw);if(TS.length)tsHoch();if(S.view==='cal')calMv(o.still||o.bg);if(S.view==='veh'&&mUp()&&!ls.get('tqsWisch'))setTimeout(swZeig,900);fBack(fm);histSync()}
document.addEventListener('input',e=>{const k={q:'q',nq:'nq',pkq:'pkQ',hq:'hofQ'}[e.target.id];if(k){S[k]=e.target.value;render({still:1})}else if(e.target.id==='ntx')S.nDraft[S.view+'|'+S.sel]=e.target.value});
document.addEventListener('change',e=>{if(e.target.id==='fl'){S.fl=e.target.value==='all'?'':e.target.value;render()}else if(e.target.id==='nF'){S.nF=e.target.value;render()}else if(e.target.id==='nfin')S.nFin=e.target.value});

let subscribed=false,unsubs=[];
/* Aktualität: Beim Öffnen zeigt Firebase sofort den gespeicherten Stand und holt dann den neuen vom Server.
   Solange der Server noch nicht geantwortet hat, dreht sich das Aktualisieren-Symbol. */
const SYNC_K=['veh','tasks','prob'];let syncWait=new Set(SYNC_K),syncTO=0;
function syncMark(){const on=syncWait.size>0;document.querySelectorAll('.relb').forEach(b=>b.classList.toggle('spin',on));soon()}
function syncStart(){syncWait=new Set(SYNC_K);syncMark();clearTimeout(syncTO);syncTO=setTimeout(()=>{syncWait.clear();syncMark()},20000)}
function syncSeen(k,s){if(!s.metadata.fromCache&&syncWait.delete(k))syncMark()}
/* App kommt aus dem Hintergrund zurück (Handy): Verbindung neu aufbauen, damit sofort der aktuelle Stand geladen wird,
   statt des Stands vom letzten Mal. Nach langer Pause oder an einem neuen Tag die App ganz neu laden. */
let hiddenAt=0,hiddenDay='';
function appResume(){if(!hiddenAt||!S.acct)return;const away=Date.now()-hiddenAt;hiddenAt=0;
 if((away>6*3600e3||hiddenDay!==TD())&&$('mod').hidden&&!scanRun){location.reload();return}
 render();if(away<15e3)return;syncStart();
 try{db.disableNetwork().then(()=>db.enableNetwork()).catch(()=>{})}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();hiddenDay=TD()}else appResume()});
addEventListener('pageshow',e=>{if(e.persisted){hiddenAt=hiddenAt||Date.now()-6*3600e3-1;appResume()}});
addEventListener('online',()=>{if(S.acct){syncStart();try{db.enableNetwork()}catch(e){}}});
function enterApp(){$('auth').hidden=true;$('boot').hidden=true;$('app').hidden=false;
 if(!subscribed){subscribed=true;syncStart();S.ten=null;S.upg=null;
  if(TEN){unsubs.push(rootDb.doc('autohaeuser/'+TEN.id).onSnapshot(s=>{S.ten=s.exists?s.data():null;if(!S.dev&&tenExpired(S.ten)&&!known&&!s.metadata.fromCache)return location.reload();soon()},()=>{}));unsubs.push(db.doc('settings/upgrade').onSnapshot(s=>{S.upg=s.exists?cleanD(s.data()):null},()=>{}))}
  const sub=(n,k)=>{let L=null;unsubs.push(db.collection(n).onSnapshot({includeMetadataChanges:true},s=>{syncSeen(k,s);if(!s.metadata.fromCache&&k in srvOk)srvOk[k]=1;const ch=s.docChanges();/* nur Statuswechsel (Cache → Server), keine geänderten Daten: nicht neu zeichnen */if(L&&!ch.length){migrate();return}
   /* Nur geänderte Einträge übernehmen. Alle umzuwandeln dauert bei tausenden Maßnahmen am Handy mehrere zehntel Sekunden – bei jedem Abhaken */
   if(L&&ch.every(c=>c&&c.doc))ch.forEach(c=>{if(c.type!=='added')L.splice(c.oldIndex,1);if(c.type!=='removed')L.splice(c.newIndex,0,cleanL([c.doc],k==='veh')[0]||null)});else L=s.docs.map(d=>cleanL([d],k==='veh')[0]||null);
   RAW[k]=L.filter(Boolean);applySite();if(k in S.ready)S.ready[k]=1;migrate();soon();if(k==='veh')setTimeout(picVor,500)},e=>{console.error(n,e);if(e.code==='permission-denied')toast('Kein Zugriff auf die Datenbank. Sind die Firestore-Regeln eingetragen?')}));}
  sub('vehicles','veh');sub('tasks','tasks');sub('problems','prob');sub('notes','notes');
  unsubs.push(db.doc('settings/cfg').onSnapshot({includeMetadataChanges:true},s=>{S.cfg={...DEF,...cleanCfg(s.data())};S.cfgOk=1;if(S.pickSite)render();if(!s.metadata.fromCache){srvOk.cfg=1;migrate()}soon()},e=>console.error(e)),db.doc('settings/reminders').onSnapshot(s=>{S.rem=cleanD(s.data());if(S.view==='set')soon()},e=>console.warn('Erinnerungen',e)))}
 render()}
/* Pflegeplan-Abgleich erst, wenn Fahrzeuge, Maßnahmen UND Einstellungen frisch vom Server da sind. Vorher liegt nur der
   gespeicherte (evtl. veraltete) Stand vor – ein Abgleich darauf hat Maßnahmen gelöscht bzw. wieder angelegt (Zahl sprang hin und her).
   Die Einstellungen sind nötig, weil der 12V-Pflegeabstand (cfg.wk) die Termine bestimmt: ohne sie würde mit dem
   Standardwert (6 Wochen) gerechnet und der Plan bei jedem Neuladen umgeschrieben. */
const srvOk={veh:0,tasks:0,cfg:0};
/* Einmalige Umstellung (Dezember 2026): Transport- und Schauraummodus entfallen.
   Bestehende Fahrzeuge bekommen pv:2 und pvAt = heute; ein eingeschalteter Schauraummodus wird zur aktiven Erhaltungsladung.
   Termine vor heute bleiben unverändert (siehe sync). */
async function pv2Migrate(){const T=TD(),todo=RAW.veh.filter(v=>v.pv!==2);if(!todo.length)return;let n=0,c=0;
 await pool(todo.map(v=>async()=>{const sh=!!v.show&&!v.used,past=!v.show&&v.showOn&&v.showOff&&v.showOff>v.showOn;
  const u={pv:2,pvAt:T,role:v.role||'',chg:sh,chgOn:sh?(v.showOn&&v.showOn<=T?v.showOn:T):'',chgIv:past?[{a:v.showOn,b:v.showOff}]:[]};
  try{await db.doc('vehicles/'+v.fin).update(u);Object.assign(v,u);n++;if(sh){c++;log(v.fin,`Umstellung: Schauraummodus wird zu „Erhaltungsladung aktiv“ (seit ${fmt(u.chgOn)})`)}}catch(e){console.warn('Umstellung',v.fin,e)}}),6);
 if(n)log('',`Umstellung: Transport- und Schauraummodus entfallen bei ${n} ${n===1?'Fahrzeug':'Fahrzeugen'}${c?`, davon ${c} mit Schauraummodus → Erhaltungsladung aktiv`:''}. 12V-Batterie ab ${fmt(T)} alle ${Math.round((+S.cfg.wk||42)/7)} Wochen.`)}
async function migrate(){if(S.migrated||!S.ready.veh||!S.ready.tasks||!srvOk.veh||!srvOk.tasks||!srvOk.cfg)return;S.migrated=true;obCheck();S.migY=new Date().getFullYear();setTimeout(async()=>{await tireMigrate();await tireNoteClean();await brandMigrate()},2000);try{await pv2Migrate();for(const v of RAW.veh)await sync(v)}catch(e){console.warn('Plan-Abgleich übersprungen',e)}}
/* Sofort öffnen: War das Konto beim letzten Mal Mitglied, die App gleich mit dem Stand zeigen, der auf dem Gerät liegt (wie ohne Internet),
   und gleichzeitig den Server fragen. Sonst wartet jeder Start auf mehrere Antworten nacheinander, am Handy oft sekundenlang.
   Was angezeigt und gespeichert werden darf, entscheiden weiterhin die Firestore-Regeln. */
let known=null;
function openKnown(u){if(S.pickSite||subscribed)return;const mail=(u.email||'').toLowerCase(),t=ls.get('tqsInv:'+mail)||ls.get('tqsTen:'+domOf(mail));let go='',r='';try{go=localStorage.getItem('tqsGo:'+u.uid);r=localStorage.getItem('tqsMem:'+(t&&t.id)+':'+u.uid)}catch(e){}
 if(!t||!t.id||t.home||go!==t.id||!r)return;known=t.id;const st=navLoad(u.uid);S.acct={email:u.email,uid:u.uid,name:kontoName(u)};S.dev=false;S.role=r==='admin'?'admin':'member';useTenant({id:t.id,name:t.name,domain:t.domain});
 if(st&&st.mode==='app'&&!st.dev&&(st.ten||null)===t.id)navApply(st);enterApp()}
function signedIn(u,t){const same=S.acct&&S.acct.uid===u.uid;const nav=S.pickSite?null:navLoad(u.uid);navPending=nav;S.acct={email:u.email,uid:u.uid,name:kontoName(u)};S.dev=t==='dev';
 if(S.dev){if(!same||!subscribed)devHome();return}
 const navOk=st=>st&&st.mode==='app'&&!st.dev&&(st.ten||null)===(t&&typeof t==='object'?t.id:null);
 if(t&&t.home){homeTenant(u,t).then(h=>{if(auth&&auth.currentUser===u)signedIn(u,h===t?{...t,home:null}:h)});return}
 if(t&&typeof t==='object'){memberState(u,t).then(m=>{if(!auth||auth.currentUser!==u)return;const q=known;known=null;
  /* Schon mit dem gespeicherten Stand geöffnet: Rolle übernehmen und weiterarbeiten. Hat sich etwas geändert: leeren und wie gewohnt weiter. */
  if(q&&subscribed){if(m.state==='ok'&&q===t.id){if(S.role!==m.role){S.role=m.role;render()}memberWatch(u,t);return}const v=navLoad(u.uid);dataReset();if(navOk(v))navPending=v}
  if(m.state==='ok'){S.role=m.role;useTenant(t);if(navOk(navPending))navApply(navPending);navPending=null;enterApp();memberWatch(u,t)}else if(m.state==='expired')expiredScreen(t,m);else if(m.state==='blocked')blockedScreen(t);else activateScreen(u,t)});return}
 S.role=null;useTenant(t);if(navOk(navPending))navApply(navPending);navPending=null;enterApp();if(t==='legacy')legacyWatch()}
/* Mitgliedschaft im Autohaus: ok (+ Rolle) · blocked (vom Admin entfernt) · none (Code noch nicht eingegeben). Offline: zuletzt bekannter Stand. */
async function memberState(u,t){const m=await memberAsk(u,t);try{m.state==='ok'?localStorage.setItem('tqsGo:'+u.uid,t.id):localStorage.removeItem('tqsGo:'+u.uid)}catch(e){}return m}
async function memberAsk(u,t){const k='tqsMem:'+t.id+':'+u.uid,mail=(u.email||'').toLowerCase(),tdP=rootDb.doc('autohaeuser/'+t.id).get();tdP.catch(()=>{}); /* beide Fragen gleichzeitig stellen */
 try{const s=await memRef(t,u.uid).get();
  if(s.exists){const role=s.data().role==='admin'?'admin':'member';try{localStorage.setItem(k,role)}catch(e){}
   try{const td=await tdP;if(td.exists&&tenExpired(td.data()))return{state:'expired',role,ten:td.data()}}catch(e){}
   return{state:'ok',role}}
  try{localStorage.removeItem(k)}catch(e){}
  try{const b=await rootDb.doc('autohaeuser/'+t.id+'/blocked/'+mail).get();if(b.exists)return{state:'blocked'}}catch(e){}
  if(t.invited){try{await memRef(t,u.uid).set({email:mail,name:nameFrei(u.displayName),at:new Date().toISOString(),role:'member'});return{state:'ok',role:'member'}}catch(e){console.warn('Einladung nicht einlösbar',e)}}
  return{state:'none'}}
 catch(e){console.warn('Freischaltung nicht prüfbar',e);let r=null;try{r=localStorage.getItem(k)}catch(x){}return r?{state:'ok',role:r==='admin'?'admin':'member'}:{state:'none'}}}
/* Rolle live mitführen; wird die Mitgliedschaft gelöscht (Admin hat entfernt), sofort abmelden */
let kicked=false;
function memberWatch(u,t){unsubs.push(memRef(t,u.uid).onSnapshot(s=>{if(s.metadata.fromCache)return;
 if(!s.exists){if(selbstWeg)return; /* löscht gerade selbst das Konto */try{localStorage.removeItem('tqsMem:'+t.id+':'+u.uid)}catch(e){}kicked=true;auth.signOut();return}
 const r=s.data().role==='admin'?'admin':'member';if(r!==S.role){S.role=r;try{localStorage.setItem('tqsMem:'+t.id+':'+u.uid,r)}catch(e){}if(S.view==='team'&&r!=='admin')S.view='dash';render()}},()=>{}))}
function expiredScreen(t,m){const h=$('sitepick'),d=m.ten||{},p=planOf(d.plan),trial=p&&p.days&&d.status!=='blocked',u=untilOf(d);S.role=m.role;
 document.title='Fahrzeugpflege';$('auth').hidden=true;$('boot').hidden=true;$('app').hidden=true;h.hidden=false;
 h.innerHTML=`<div class="sp-box">${LOGO.replace('class="mk"','class="mk" style="width:46px;height:46px"')}<h1>${trial?'Testphase beendet':d.status==='blocked'?'Zugang pausiert':'Abo beendet'}</h1>
 <p class="muted">${trial?`Die kostenlose Testphase von <b>${E(t.name)}</b> ist ${u?'am '+dAT(ymd(u))+' ':''}abgelaufen.`:d.status==='blocked'?`Der Zugang von <b>${E(t.name)}</b> ist derzeit pausiert.`:`Das Abo von <b>${E(t.name)}</b> ist ${u?'am '+dAT(ymd(u))+' ':''}ausgelaufen.`} Alle Daten bleiben gespeichert und sind nach der Verlängerung sofort wieder da.</p>
 ${m.role==='admin'?`<p class="msg" id="mExp" role="alert" style="width:100%"></p><button class="btn p" id="expBtn" style="width:100%;justify-content:center;padding:12px" onclick="askRenew('${J(t.id)}')">${trial?'Abo abschließen':'Verlängerung anfragen'}</button>`:'<p class="hint" style="margin:0">Bitte wende dich an den Admin deines Autohauses.</p>'}
 <button class="link sp-out" onclick="logout()">Abmelden</button></div>`}
/* Auch ohne aktives Abo erlaubt: Anfrage in settings/upgrade (siehe Firestore-Regeln) */
async function askRenew(tid){busy('expBtn',true,'Wird gesendet …');
 try{const td=await rootDb.doc('autohaeuser/'+tid).get(),d=td.data()||{},p=planOf(d.plan);
  await rootDb.doc('autohaeuser/'+tid+'/settings/upgrade').set({plan:p&&!p.days?p.id:'start',from:d.plan||'',kind:'renew',by:S.acct.name,email:S.acct.email,at:new Date().toISOString()});
  busy('expBtn',false,'Angefragt');$('expBtn').disabled=true;msg('mExp','Anfrage gesendet – wir melden uns bei dir.',1)}
 catch(e){busy('expBtn',false,'Erneut versuchen');msg('mExp','Senden nicht möglich ('+(e.code||e.message)+').')}}
function blockedScreen(t){const h=$('sitepick');document.title='Fahrzeugpflege';$('auth').hidden=true;$('boot').hidden=true;$('app').hidden=true;h.hidden=false;
 h.innerHTML=`<div class="sp-box">${LOGO.replace('class="mk"','class="mk" style="width:46px;height:46px"')}<h1>Zugang gesperrt</h1>
 <p class="muted">Dein Zugang zu <b>${E(t.name||'diesem Autohaus')}</b> wurde entfernt. Wenn das ein Irrtum ist, wende dich an den Admin deines Autohauses.</p>
 <button class="btn p" style="width:100%;justify-content:center;padding:12px" onclick="logout()">Abmelden</button></div>`}
/* Einmalig: Aktivierungscode eingeben (z. B. Konten von vor der Einführung der Codes) */
let ACT=null;
function activateScreen(u,t){ACT={u,t};const h=$('sitepick');document.title='Fahrzeugpflege';$('auth').hidden=true;$('boot').hidden=true;$('app').hidden=true;h.hidden=false;
 h.innerHTML=`<div class="sp-box">${LOGO.replace('class="mk"','class="mk" style="width:46px;height:46px"')}<h1>Konto freischalten</h1>
 <p class="muted">Hallo ${E(kontoName(u).split(' ')[0])}, gib einmalig den Aktivierungscode von <b>${E(t.name||'deinem Autohaus')}</b> ein.</p>
 <p class="msg" id="mAct" role="alert" style="width:100%"></p>
 <input id="actCode" class="act-in" maxlength="9" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="ABC-123" aria-label="Aktivierungscode" onkeydown="if(event.key==='Enter')activate()">
 <button class="btn p" id="actBtn" style="width:100%;justify-content:center;padding:12px" onclick="activate()">Freischalten</button>
 <p class="hint" style="margin:0">Den Code bekommst du von deinem Autohaus.</p>
 <button class="link sp-out" onclick="logout()">Abmelden</button></div>`;setTimeout(()=>{const i=$('actCode');if(i)i.focus()},50)}
async function activate(){if(!ACT)return;const{u,t}=ACT,code=normCode($('actCode').value);if(code.length<6)return msg('mAct','Bitte den 6-stelligen Code eingeben.');
 busy('actBtn',true,'Wird geprüft …');
 try{await memRef(t,u.uid).set({code,email:(u.email||'').toLowerCase(),name:nameFrei(u.displayName),at:new Date().toISOString(),role:'member'});try{localStorage.setItem('tqsMem:'+t.id+':'+u.uid,'member')}catch(e){}
  ACT=null;$('sitepick').hidden=true;$('sitepick').innerHTML='';S.pickSite=true;S.role='member';useTenant(t);enterApp();memberWatch(u,t);toast('Konto freigeschaltet.')}
 catch(e){busy('actBtn',false,'Freischalten');
  if(e&&e.code==='permission-denied'){try{const b=await rootDb.doc('autohaeuser/'+t.id+'/blocked/'+(u.email||'').toLowerCase()).get();if(b.exists){ACT=null;return blockedScreen(t)}}catch(x){}}
  msg('mAct',e&&e.code==='permission-denied'?'Der Code stimmt nicht. Bitte prüfen oder beim Autohaus nachfragen.':errText(e))}}
/* Erstes Autohaus, noch im alten Bestand: sobald der Entwickler die Daten übernommen hat, neu laden → ab dann neuer Bereich */
function legacyWatch(){unsubs.push(rootDb.doc('domains/'+LEGACY_DOM).onSnapshot(s=>{if(s.exists&&!S.dev&&!TEN)location.reload()},()=>{}))}
/* Daten des geöffneten Autohauses abbestellen und leeren (beim Abmelden und beim Wechsel in der Kundenübersicht) */
function dataReset(){known=null;histEnd();unsubs.forEach(f=>{try{f()}catch(e){}});unsubs=[];picReset();subscribed=false;S.migrated=false;srvOk.veh=srvOk.tasks=srvOk.cfg=0;S.ready={veh:0,tasks:0};S.veh=[];S.tasks=[];S.taskAll=[];S.prob=[];RAW.veh=[];RAW.tasks=[];RAW.prob=[];RAW.notes=[];logEnd();S.notes=[];
 S.cfg={...DEF};S.rem={};if(S.sd&&S.sd.theme)applyTheme(getTheme());S.sd=null;S.sel=null;S.view='dash';S.pickSite=false;S.cfgOk=0;document.title='Fahrzeugpflege – Anmeldung';$('sitepick').hidden=true;$('sitepick').innerHTML='';$('mod').hidden=true;$('mb').innerHTML='';$('app').hidden=true;pgPv=''}
/* Jahreswechsel bei offener App: Pflegepläne aller Fahrzeuge sofort um ein Jahr verlängern */
setInterval(()=>{if(S.migrated&&S.migY&&new Date().getFullYear()!==S.migY){S.migrated=false;migrate().then(()=>render())}},6e4);
function signedOut(){try{sessionStorage.removeItem(NAVK)}catch(e){}dataReset();S.dev=false;S.role=null;useTenant(null);DEVL=null;DEVT=null;$('devhome').hidden=true;$('devhome').innerHTML='';
 const was=!!S.acct||autoOut;S.acct=null;try{localStorage.removeItem('tqsAct')}catch(e){}$('boot').hidden=true;loginPic();$('auth').hidden=false;if(was){const tx=kicked?'Dein Zugang zu diesem Autohaus wurde entfernt. Bitte wende dich an den Admin deines Autohauses.':kontoWeg?'Dein Konto wurde gelöscht.':autoOut?'Du wurdest nach 4 Stunden ohne Nutzung automatisch abgemeldet. Bitte neu anmelden.':'Du wurdest abgemeldet.',ok=kicked?0:1,w=wipeOut||kicked;wipeOut=false;authTab('login');msg('mLogin',tx,ok);if(w)wipeLocal(tx,ok)}else outMsg();autoOut=false;kicked=false;kontoWeg=selbstWeg=false}

/* ---------- Speichern ohne Warten, Offline ----------
   Firebase übernimmt jede Änderung sofort auf dem Gerät und überträgt sie im Hintergrund, auch später, wenn gerade kein Netz da ist.
   Auf die Antwort des Servers warten Knöpfe und Fenster deshalb höchstens 0,3 s, danach gilt die Änderung als gespeichert.
   Lehnt der Server sie doch noch ab, nimmt Firebase sie zurück, und lateErr() sagt es. Bei allem anderen (Freischaltung mit Code,
   Mitarbeiter, Einladungen, Anfragen an den Entwickler, Fotos in voller Größe) zählt die Antwort des Servers, da wird wie bisher gewartet. */
const QUICK=/^(autohaeuser\/[^/]+\/)?(vehicles|tasks|problems|notes|log|settings\/(cfg|reminders))(\/|$)/;
let lateT=0;
function lateErr(e){console.warn('Änderung vom Server abgelehnt',e);clearTimeout(lateT);/* „erledigt“ stimmt dann nicht mehr */TS.slice().forEach(t=>t.undo&&tsWeg(t));lateT=setTimeout(()=>toast('Nicht gespeichert: Der Server hat die letzte Änderung abgelehnt. Sie wurde zurückgenommen.'),200)}
let qMs=300;function quick(p){return new Promise((ok,no)=>{let done=0;const t=setTimeout(()=>{done=1;ok()},qMs);p.then(v=>{if(!done){clearTimeout(t);ok(v)}},e=>{if(done)lateErr(e);else{clearTimeout(t);no(e)}})})}
/* Langes Formular: etwas länger auf den Server warten. Lehnt er ab, steht alles Eingetippte noch im Fenster. */
const geduld=fn=>{qMs=navigator.onLine?1500:300;try{return fn()}finally{qMs=300}};
function patchOffline(){const F=firebase.firestore;if(!F||!F.DocumentReference||F.__tqsOff)return;F.__tqsOff=1;
 const D=F.DocumentReference.prototype;['set','update','delete'].forEach(m=>{const o=D[m];D[m]=function(...a){const p=o.apply(this,a);return QUICK.test(this.path)||!navigator.onLine?quick(p):p}});
 const C=F.CollectionReference&&F.CollectionReference.prototype;if(C&&C.add){const oa=C.add;C.add=function(d){if(navigator.onLine&&!QUICK.test(this.path))return oa.call(this,d);const r=this.doc();return r.set(d).then(()=>r)}}
 const W=F.WriteBatch&&F.WriteBatch.prototype;if(W&&W.commit){const oc=W.commit;W.commit=function(){return quick(oc.call(this))}}}
function netState(){const o=$('offl');if(o)o.hidden=navigator.onLine;document.body.classList.toggle('is-off',!navigator.onLine)}
addEventListener('offline',netState);addEventListener('online',()=>{netState();if(S.acct)toast('Wieder online – Änderungen werden übertragen.')});netState();
if('serviceWorker' in navigator&&isSecureContext&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(e=>console.warn('Service Worker',e)));

let auth=null;
(()=>{const fail=t=>{document.documentElement.classList.remove('in');$('boot').innerHTML=`<p style="max-width:520px">${t}</p>`};
 if(location.protocol!=='file:'&&!APP_HOSTS.includes(location.hostname))return fail('Das ist eine nicht autorisierte Kopie dieser App. Bitte hier keine Zugangsdaten eingeben. Das Original: <a href="https://mario4403.github.io/TQS-Fahrzeugpflege/">mario4403.github.io/TQS-Fahrzeugpflege</a>');
 if(typeof firebase==='undefined')return fail('Firebase konnte nicht geladen werden. Bitte Internetverbindung prüfen und die Seite neu laden.');
 if(!firebaseConfig.apiKey||/HIER/.test(firebaseConfig.apiKey))return fail('Firebase ist noch nicht eingerichtet: Bitte den <b>firebaseConfig</b>-Block oben in der index.html mit den Werten aus der Firebase-Konsole ersetzen.');
 firebase.initializeApp(firebaseConfig);auth=firebase.auth();auth.languageCode='de';rootDb=db=firebase.firestore();
 try{if(db.enablePersistence)db.enablePersistence({synchronizeTabs:false}).catch(e=>console.warn('Offline-Speicher nicht verfügbar:',e&&e.code))}catch(e){}
 patchOffline();
 auth.onAuthStateChanged(async u=>{if(holdAuth)return;if(u&&u.emailVerified){if(actAge()>SESS){autoOut=true;logout();return}openKnown(u);const t=await tenantOf(u.email);if(holdAuth||auth.currentUser!==u)return;if(!t){/* Keine Antwort vom Server: angemeldet bleiben, beim nächsten Öffnen geht es weiter */if(tenNet){let a=null;try{a=localStorage.getItem('tqsAct')}catch(e){}signedOut();try{if(a)localStorage.setItem('tqsAct',a)}catch(e){}return msg('mLogin',noTen())}auth.signOut();signedOut();return}signedIn(u,t)}else{if(u)auth.signOut();signedOut()}})})();
