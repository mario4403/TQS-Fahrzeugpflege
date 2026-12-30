/* start.js – Rundgang, Navigation, Menüs, Notizen, Ansicht merken, Offline – und der Start der App (muss als letzte Datei geladen werden) */
/* ---------- Rundgang nach Standort / Stellplatz ---------- */
const NAT=new Intl.Collator('de',{numeric:true,sensitivity:'base'});
function tour(){const T=TD(),end=S.tourR==='week'?addD(T,7):T,ts=activeTasks().filter(t=>t.status!=='Erledigt'&&t.due<=end);
 const by={};ts.forEach(t=>{(by[t.fin]=by[t.fin]||[]).push(t)});
 const allLocs=uniq(S.veh.filter(v=>!v.archived).map(placeZone));if(S.tourL&&!allLocs.includes(S.tourL))S.tourL='';
 const vs=Object.keys(by).map(veh).filter(v=>v.fin&&(!S.tourL||placeZone(v)===S.tourL)).sort((a,b)=>NAT.compare(placeZone(a)||'~',placeZone(b)||'~')||NAT.compare(place(a)||'~',place(b)||'~')||hofOrd(a,b));
 const n=vs.reduce((s,v)=>s+by[v.fin].length,0);let last=null,out='';
 vs.forEach(v=>{const l=placeZone(v);if(l!==last){if(last!==null)out+='</div>';last=l;out+=`<h3 class="tloc">${IC.pin} ${E(l)||'Ohne Stellplatz'}<span class="muted">${vs.filter(x=>placeZone(x)===l).length} Fahrzeuge</span></h3><div class="tgrid">`}
  const tl=by[v.fin].sort((a,b)=>a.due<b.due?-1:1);
  out+=`<section class="panel tv"><div class="tvh" style="--carbg:var(--sf)">${carSVG(v,'thumb')}<div style="min-width:0"><span class="spot">${E(placeSplit(place(v)).r||place(v))||'kein Stellplatz'}</span><b>${vname(v)}${vrole(v)}</b><div class="t2">${finCopy(v.fin)}${v.plate?`<span>${E(v.plate)}</span>`:''}${v.color?`<span>${E(v.color)}</span>`:''}</div></div><button class="btn sm np" onclick="openVeh('${v.fin}')">Öffnen</button></div><ul class="tl">${taskLis(tl,{del:1,cmp:1})}</ul></section>`});
 if(last!==null)out+='</div>';
 const dn=activeTasks().filter(t=>t.status==='Erledigt'&&t.done===T&&(!S.tourL||placeZone(veh(t.fin))===S.tourL)).length,tot=dn+n,pc=tot?Math.round(dn/tot*100):100;
 if(NSK())return tourP({n,vs,by,dn,tot,pc,allLocs,end});
 return`<div class="head"><h2><span class="eye">${new Date().toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long'})}</span>Rundgang</h2><button class="btn np" onclick="go('hof')">${IC.hof} Hofplan</button><button class="btn np" onclick="scanModal()">${IC.scan} FIN scannen</button>${n&&!S.selMode?`<button class="btn np" onclick="selStart()">${IC.sel} Auswählen</button>`:''}<button class="btn np" onclick="window.print()">${IC.print} Drucken</button></div>
 <div class="tools np"><div class="pf-seg" role="radiogroup" aria-label="Zeitraum">${[['due','Heute + überfällig'],['week','Nächste 7 Tage']].map(o=>`<button role="radio" aria-checked="${S.tourR===o[0]}" class="${S.tourR===o[0]?'on':''}" onclick="S.tourR='${o[0]}';render()">${o[1]}</button>`).join('')}</div>
 <select id="tourL"><option value="">Alle Stellplätze</option>${allLocs.map(l=>`<option ${S.tourL===l?'selected':''}>${E(l)}</option>`).join('')}</select></div>
 <p class="muted tsum">${n?`${n} ${n===1?'Maßnahme':'Maßnahmen'} bei ${vs.length} ${vs.length===1?'Fahrzeug':'Fahrzeugen'}, sortiert nach Stellplatz${S.tourR==='week'?` (bis ${fmt(end)})`:''}.`:''}</p>
 ${n?out:`<section class="panel"><p class="empty">${S.tourR==='week'?'In den nächsten 7 Tagen ist nichts zu tun.':'Heute ist nichts fällig und nichts überfällig.'}</p></section>`}`}
document.addEventListener('change',e=>{if(e.target.id==='tourL'){S.tourL=e.target.value;render()}});

/* ---------- Rahmen ---------- */
const NAV=[['dash','Dashboard',IC.dash],['tour','Rundgang',IC.route],['hof','Hofplan',IC.hof],['cal','Kalender',IC.cal],['veh_l','Fahrzeuge',IC.car],['pk','§57a-Pickerl',IC.pk],['prob','Probleme',IC.warn],['notes','Notizen',IC.note],['set','Einstellungen',IC.set]];
/* Seitenleiste: Gruppen mit Unterpunkten (am Handy nur die Hauptpunkte) */
function navHtml(late,pr){const pkc=pkCount();const A=S.veh.filter(v=>!v.archived),cnt={'':A.length,new:A.filter(v=>!v.used).length,used:A.filter(v=>v.used).length,chg:A.filter(v=>v.chg).length,sef:A.filter(v=>v.role==='sef').length,vfw:A.filter(v=>v.role==='vfw').length,lzm:A.filter(v=>v.role==='lzm').length,sonst:A.filter(v=>v.role==='sonst').length,miss:A.filter(v=>missingOf(v).length).length,arch:S.veh.length-A.length};
 const a=n=>`<a data-v="${n[0]}" class="${(S.view===n[0]||(S.view==='veh'&&n[0]==='veh_l'))&&!(n[0]==='veh_l'&&S.view==='veh_l'&&S.fl&&VSUB.some(x=>x[0]===S.fl))?'on':''}" onclick="${n[0]==='veh_l'?"goVeh('')":`go('${n[0]}')`}" title="${n[1]}">${n[2]}<span class="lb">${n[1]}</span>${n[0]==='dash'&&late?`<span class="cnt">${late}</span>`:n[0]==='prob'&&pr?`<span class="cnt">${pr}</span>`:n[0]==='pk'&&pkc?`<span class="cnt">${pkc}</span>`:''}</a>`;
 const sub=([f,l])=>VOPT.includes(f)&&!cnt[f]?'':`<a class="sub ${S.view==='veh_l'&&S.fl===f?'on':''}" onclick="goVeh('${f}')">${l}<span class="n${f==='miss'?' r':''}">${cnt[f]}</span></a>`;
 const N=Object.fromEntries(NAV.map(n=>[n[0],n]));
 const cs=x=>RAW.veh.filter(v=>!v.archived&&(x==='*'||siteOf(v)===x)).length,q=J;
 const st=`<div class="nsec">Standort</div>${SITES().map(x=>`<a class="sub site ${S.site===x?'on':''}" onclick="setSite('${q(x)}')">${IC.pin}${E(x)}<span class="n">${cs(x)}</span></a>`).join('')}${SITES().length>1?`<a class="sub site ${S.site==='*'?'on':''}" onclick="setSite('*')">${IC.pin}Alle Standorte<span class="n">${cs('*')}</span></a>`:''}${canCfg()?`<a class="sub site add" onclick="siteModal()">${IC.plus}Standort hinzufügen</a>`:''}`;
 return`${DEMO?`<div class="nsec">Demo</div><a class="sub site on">${IC.pin}${DEMO_SITE}</a><a class="sub site add" onclick="endDemo()">${IC.up}Zur Anmeldung</a>`:st}<div class="nsec">Übersicht</div>${a(N.dash)}${a(N.tour)}${a(N.hof)}${a(N.cal)}
 <div class="nsec">Bestand</div>${a(N.veh_l).replace('</a>',`<button class="ntog ${navVehOpen()?'open':''}" onclick="event.stopPropagation();navVehToggle()" title="${navVehOpen()?'Unterpunkte einklappen':'Neuwagen, Gebrauchtwagen, Schauraum, Archiv anzeigen'}" aria-label="Unterpunkte ein-/ausklappen" aria-expanded="${navVehOpen()}">${IC.chevd}</button></a>`)}${VSUB.filter(([f])=>navVehOpen()||!NVFOLD.includes(f)||(S.view==='veh_l'&&S.fl===f)).map(x=>NVFOLD.includes(x[0])?sub(x).replace('<a class="sub ',`<a data-fold="1" class="${navAnim?'nin ':''}sub `):sub(x)).join('')}${a(N.pk)}${a(N.prob)}${a(N.notes)}
 <div class="nsec">Verwaltung</div><a data-v="imp" onclick="importModal()" title="Fahrzeugliste importieren">${IC.up}<span class="lb">Liste importieren</span></a>${canTeam()?a(['stat','Auswertung',IC.stat])+a(['team','Mitarbeiter',IC.user]):''}${a(N.set)}`}
/* Unterpunkte Neuwagen / Gebrauchtwagen / Am Ladegerät / SEF / VFW / Archiv einklappbar (pro Gerät gemerkt) */
const NVFOLD=['new','used','chg','sef','vfw','lzm','sonst','arch'];
function navVehOpen(){try{return localStorage.getItem('tqsNavVeh')!=='0'}catch(e){return true}}
let navAnim=false;
function navVehToggle(){const open=navVehOpen(),set=()=>{try{localStorage.setItem('tqsNavVeh',open?'0':'1')}catch(e){}navAnim=!open;renderNav();navAnim=false};
 const els=[...document.querySelectorAll('nav a[data-fold]')].filter(a=>!a.classList.contains('on'));
 if(!open||RM()||!els.length)return set();
 Promise.all(els.map(a=>a.animate([{opacity:1,height:a.offsetHeight+'px'},{opacity:0,height:'0px',paddingTop:'0px',paddingBottom:'0px',marginTop:'0px',marginBottom:'0px'}],{duration:180,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).finished)).then(set,set)}
const VSUB=[['new','Neuwagen'],['used','Gebrauchtwagen'],['chg','Am Ladegerät'],['sef','Serviceersatz (SEF)'],['vfw','Vorführwagen (VFW)'],['lzm','Langzeitmiete'],['sonst','Sonstiges'],['miss','Fehlende Daten'],['arch','Archiv']];
const VOPT=['chg','sef','vfw','lzm','sonst','miss'];/* nur sichtbar, wenn es solche Fahrzeuge gibt */
function renderNav(){const late=activeTasks().filter(t=>t.status!=='Erledigt'&&t.due<TD()).length,pr=S.prob.filter(p=>p.status==='Offen').length;
 $('nav').innerHTML=`<div class="brand"><button class="brand-r" onclick="appReload(this)" title="Seite aktualisieren (neueste Version und Daten laden)" aria-label="Fahrzeugpflege – Seite aktualisieren">${LOGO}<div><b>Fahrzeugpflege</b>${DEMO?'<small>Demo-Version</small>':''}</div></button><button class="relb relb-n${syncWait.size?' spin':''}" onclick="appReload(this)" title="App aktualisieren (neueste Version laden)" aria-label="App aktualisieren">${IC.reload}</button></div>
 <div class="nl">${(sk('nav')||navHtml)(late,pr)}</div>
 <button class="scanb" onclick="scanModal()" title="FIN scannen oder suchen">${IC.scan}<span class="lb">FIN scannen</span></button>
 <div class="sitem">${DEMO?`<button class="btn sm sitebtn" onclick="endDemo()">Demo beenden</button>`:dd(IC.pin+'<span>'+E(siteLbl())+'</span>'+IC.chevd,[...SITES().map(x=>[IC.pin,E(x)+(S.site===x?' ✓':''),`setSite('${J(x)}')`]),SITES().length>1?[IC.pin,'Alle Standorte'+(S.site==='*'?' ✓':''),"setSite('*')"]:null,...(canCfg()?['-',[IC.plus,'Standort hinzufügen','siteModal()']]:[])],{b:'sm sitebtn',title:'Standort '+E(siteLbl())+', wechseln'})}</div>
 <button class="relb relb-m${syncWait.size?' spin':''}" onclick="appReload(this)" title="App aktualisieren" aria-label="App aktualisieren">${IC.reload}</button>
 <div class="mnav">${dd(IC.menu+(pr?`<span class="mn-n">${pr}</span>`:''),[[IC.hof,'Hofplan',"go('hof')"],[IC.pk,'§57a-Pickerl'+(pkCount()?` <b class="mn-c">${pkCount()}</b>`:''),"go('pk')"],[IC.warn,'Probleme'+(pr?` <b class="mn-c">${pr}</b>`:''),"go('prob')"],[IC.note,'Notizen',"go('notes')"],[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()'],canTeam()?[IC.stat,'Auswertung',"go('stat')"]:null,canTeam()?[IC.user,'Mitarbeiter',"go('team')"]:null,[IC.set,'Einstellungen',"go('set')"],'-',[IC.user,E(me())+`<small>${E(S.acct.email||'')}</small>`,'profileModal()']],{b:'mnb',title:'Menü'})}</div>
 <button class="me" onclick="profileModal()" title="Profil"><span class="av">${E(initials(me()))}</span><div><b>${E(me())}</b><small>${E(S.acct.email)}</small></div></button>`;if(sk('navFix'))sk('navFix')(late,pr);rlAttach();
 const on=v=>S.view===v||(S.view==='veh'&&v==='veh_l'),TB=[['dash','Start',IC.dash,late],['tour','Rundgang',IC.route],['scan','Scannen',IC.scan],['cal','Kalender',IC.cal],['veh_l','Fahrzeuge',IC.car]];
 $('tabbar').innerHTML=TB.map(([v,l,ic,c])=>v==='scan'?`<button class="tb-scan" onclick="scanModal()" aria-label="FIN scannen"><span class="tb-c">${ic}</span><span>${l}</span></button>`:
  `<button class="${on(v)?'on':''}" aria-current="${on(v)?'page':'false'}" onclick="go('${v}')">${ic}<span>${l}</span>${c?`<span class="tb-n">${c>99?'99+':c}</span>`:''}</button>`).join('')}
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
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="sitsv" onclick="saveSite()">Standort anlegen</button></footer>`);setTimeout(()=>$('sitn')&&$('sitn').focus(),50)}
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
 try{await db.doc('settings/cfg').set({sites:nl},{merge:true});await pool(mv.map(({v,u})=>()=>db.doc('vehicles/'+v.fin).update(u)),6)}catch(e){busy('sitsv',false,'Speichern');return $('siterr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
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
 return`<div class="nlist">${ns.map(n=>{const v=n.fin?veh(n.fin):null,mine=n.uid===(S.acct&&S.acct.uid);return`<article class="note">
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
 const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7),n={text:t,fin,site:fin?siteOf(veh(fin)):(S.site!=='*'?S.site:SITES()[0]),by:me(),uid:S.acct.uid,at:new Date().toISOString()};
 busy('nsv',true,'Speichern …');try{await db.doc('notes/'+id).set(n)}catch(e){busy('nsv',false,'Notiz speichern');return toast('Speichern nicht möglich: keine Schreibrechte (Firestore-Regeln für „notes“ fehlen?).')}
 S.nFin=fin;delete S.nDraft[S.view+'|'+S.sel];render();toast('Notiz gespeichert.')}
function noteEdit(id){const n=RAW.notes.find(x=>x._id===id);if(!n)return;
 modal(`<header><div style="flex:1"><h3>Notiz bearbeiten</h3><span class="muted">${n.fin?E(vname(veh(n.fin))):'Allgemein'}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><textarea id="netx" rows="6" maxlength="4000" style="width:100%">${E(n.text)}</textarea></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="nesv" onclick="saveNoteEdit('${id}')">Speichern</button></footer>`);modalLock=true;setTimeout(()=>$('netx')&&$('netx').focus(),50)}
async function saveNoteEdit(id){const t=$('netx').value.trim();if(!t)return toast('Die Notiz ist leer. Zum Entfernen bitte „Löschen“ verwenden.');
 busy('nesv',true,'Speichern …');try{await db.doc('notes/'+id).update({text:t,upd:new Date().toISOString(),updBy:me()})}catch(e){busy('nesv',false,'Speichern');return toast('Speichern nicht möglich: keine Schreibrechte.')}
 const n=RAW.notes.find(x=>x._id===id);if(n){n.text=t;n.upd=1}closeM();render();toast('Notiz gespeichert.')}
async function delNote(id){if(!confirm('Notiz wirklich löschen?'))return;try{await db.doc('notes/'+id).delete()}catch(e){return toast('Löschen nicht möglich: keine Schreibrechte.')}
 RAW.notes=RAW.notes.filter(x=>x._id!==id);render();toast('Notiz gelöscht.')}
function goVeh(f){S.fl=f;S.q='';go('veh_l')}
function go(v){const same=S.view===v;S.view=v;render();if(!same)window.scrollTo(0,0)}
/* Datenänderungen kommen oft in Schüben: einmal gesammelt neu zeichnen, und nie mitten im Antippen,
   damit sich nichts unter dem Finger verschiebt */
let rT=0,touching=false,pend=false,touchT=0,blocked=false;
function soon(){if(touching){pend=true;return}clearTimeout(rT);rT=setTimeout(()=>{pend=false;render()},90)}
const touchEnd=()=>{touching=false;clearTimeout(touchT);if(pend)setTimeout(soon,250)};
/* Sicherheitsnetz: kommt das Loslassen nie an (Maus aus dem Fenster gezogen, App gewechselt), nach 2 s trotzdem weiterzeichnen */
addEventListener('pointerdown',()=>{touching=true;clearTimeout(touchT);touchT=setTimeout(touchEnd,2000)},{passive:true,capture:true});
['pointerup','pointercancel'].forEach(e=>addEventListener(e,touchEnd,{passive:true,capture:true}));
addEventListener('blur',touchEnd);document.addEventListener('visibilitychange',touchEnd);
/* Während ein Fenster offen ist, wird die Seite dahinter nicht neu gezeichnet – sobald es zu ist, sofort nachholen,
   sonst bleiben alte Zahlen stehen (z. B. nach dem Abhaken einer Maßnahme im Fenster) */
{const mo=new MutationObserver(()=>{if(blocked&&$('mod').hidden&&$('alrt').hidden){blocked=false;soon()}});['mod','alrt'].forEach(id=>mo.observe($(id),{attributes:true,attributeFilter:['hidden']}))}
let holdR=0,lastView='',skForce=false;/* skForce: beim Designwechsel auch hinter einem offenen Fenster neu zeichnen */
/* ---------- Ansicht beim Neuladen behalten ----------
   Merkt sich (nur in diesem Browser-Tab) Seite, Fahrzeug, Reiter und Scrollposition; nach „Aktualisieren“ geht es dort weiter. */
const NAVK='tqsNav';let navPending=null,navScroll=0;
function navSave(){if(!S.acct||DEMO)return;const dp=S.dev&&!$('devhome').hidden;
 try{sessionStorage.setItem(NAVK,JSON.stringify({u:S.acct.uid,dev:!!S.dev,mode:dp?'devpage':'app',ten:TEN?TEN.id:null,view:S.view,sel:S.sel,tab:S.tab,setTab:S.setTab||null,cv:S.cv,dvt:DEVT?DEVT.id:null,dvTab:DEVT?DEVT.tab:null,y:dp?($('devhome').scrollTop||0):(window.scrollY||0)}))}catch(e){}}
function navLoad(uid){try{const st=JSON.parse(sessionStorage.getItem(NAVK)||'null');return st&&st.u===uid?st:null}catch(e){return null}}
function navApply(st){S.view=st.view||'dash';S.sel=st.sel||null;S.tab=st.tab||'plan';if(st.setTab)S.setTab=st.setTab;if(st.cv)S.cv=st.cv;navScroll=st.y||0;S.pickSite=false;const sp=$('sitepick');if(sp&&!ACT){sp.hidden=true;sp.innerHTML=''}}
addEventListener('pagehide',navSave);const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Titel des Fensters: die aktuelle Seite, beim Fahrzeug sein Name */
function pageT(){if(S.view==='veh'){const v=veh(S.sel);if(v.fin)return[v.brand,v.model].filter(Boolean).join(' ')||'Fahrzeug'}return S.view==='dash'?NSK()?'Start':'Dashboard':{tour:'Rundgang',hof:'Hofplan',cal:'Kalender',veh_l:'Fahrzeuge',veh:'Fahrzeug',notes:'Notizen',pk:'Pickerl',prob:'Probleme',set:'Einstellungen',team:'Mitarbeiter',stat:'Auswertung'}[S.view]||'Start'}
function render(){if(!db||!S.acct||$('app').hidden)return;navSave();if(Date.now()<holdR){clearTimeout(rT);rT=setTimeout(render,holdR-Date.now()+20);return}
 if(sdWasSet&&S.view!=='set'&&sdDirty()){if(confirm('Es gibt ungespeicherte Änderungen in den Einstellungen. Verwerfen?')){if(S.sd.theme)applyTheme(getTheme());S.sd=null}else S.view='set'}sdWasSet=S.view==='set';applySite();
 if(S.pickSite){$('sitepick').hidden=false;$('sitepick').innerHTML=sitePickHtml();return}if(!skForce&&(!$('mod').hidden||!$('alrt').hidden)){blocked=true;return}
 S.vis=[];if(S.selMode&&S.selKey!==S.view+'|'+S.sel+'|'+S.tab){S.selMode=false;S.pick=new Set()}
 const fm=fMark();renderNav();dswDraw();
 /* Noch keine Daten (z. B. direkt nach „Aktualisieren“, Zwischenspeicher leer): Ladeanzeige statt lauter Nullen */
 if((syncWait.has('veh')&&!S.veh.length)||(syncWait.has('tasks')&&!S.tasks.length)){$('main').innerHTML=sk('skel')?sk('skel')():'<div style="display:grid;place-items:center;min-height:50vh;color:var(--mu)"><p>Wird geladen …</p></div>';return}
 if(S.view==='veh'&&S.ready.veh&&!RAW.veh.some(v=>v.fin===S.sel)){S.view='veh_l';S.sel=null}
 const f={dash,tour,hof:hofPage,cal,veh_l:vlist,veh:vdet,notes:notesPage,pk:pkPage,prob:()=>`<div class="head"><h2>Probleme</h2><button class="btn p ib" onclick="probModal()" aria-label="Problem melden">${IC.plus}<span>Problem melden</span></button></div><section class="panel">${probTbl(S.prob.slice(),1)}</section>`,set:sett,team:teamPage,stat:statPage}[S.view]||dash;
 const a=document.activeElement&&document.activeElement.id,pv=S.view+'|'+(S.view==='veh'?S.sel:'')+'|'+(S.view==='veh_l'?S.fl:'');if(navScroll&&S.ready.veh&&S.ready.tasks){const y=navScroll;navScroll=0;setTimeout(()=>window.scrollTo(0,y),60)}
 document.title=pageT()+' – Fahrzeugpflege';$('main').dataset.view=S.view;$('main').innerHTML=demoBar()+devBar()+aboBar()+f()+(S.selMode?selBar():'');document.querySelectorAll('#main input[data-mixed="true"]').forEach(e=>e.indeterminate=true);
 if(pv!==lastView){const m=$('main');m.classList.remove('pg-in');if(lastView&&!RM()){void m.offsetWidth;m.classList.add('pg-in');clearTimeout(m._pg);m._pg=setTimeout(()=>m.classList.remove('pg-in'),600)}lastView=pv}document.body.classList.toggle('has-sel',S.selMode);
 if(S.view==='hof')requestAnimationFrame(hofDraw);if(sk('after'))sk('after')();
 if(a&&$(a)&&(a==='q'||a==='nq'||a==='pkq'||a==='hq'||a==='ntx')){const e=$(a);e.focus();try{e.setSelectionRange(e.value.length,e.value.length)}catch(x){}}
 fBack(fm)}
document.addEventListener('input',e=>{if(e.target.id==='q'){S.q=e.target.value;render()}else if(e.target.id==='nq'){S.nq=e.target.value;render()}else if(e.target.id==='pkq'){S.pkQ=e.target.value;render()}else if(e.target.id==='hq'){S.hofQ=e.target.value;render()}else if(e.target.id==='ntx')S.nDraft[S.view+'|'+S.sel]=e.target.value});
document.addEventListener('change',e=>{if(e.target.id==='fl'){S.fl=e.target.value==='all'?'':e.target.value;render()}else if(e.target.id==='nF'){S.nF=e.target.value;render()}else if(e.target.id==='nfin')S.nFin=e.target.value});

let subscribed=false,unsubs=[];
/* Aktualität: Beim Öffnen zeigt Firebase sofort den gespeicherten Stand und holt dann den neuen vom Server.
   Solange der Server noch nicht geantwortet hat, dreht sich das Aktualisieren-Symbol. */
const SYNC_K=['veh','tasks','prob','log'];let syncWait=new Set(SYNC_K),syncTO=0;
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
  if(TEN){unsubs.push(rootDb.doc('autohaeuser/'+TEN.id).onSnapshot(s=>{S.ten=s.exists?s.data():null;if(!S.dev&&tenExpired(S.ten))return location.reload();soon()},()=>{}));unsubs.push(db.doc('settings/upgrade').onSnapshot(s=>{S.upg=s.exists?cleanD(s.data()):null},()=>{}))}
  const sub=(n,k)=>{let got=false;unsubs.push(db.collection(n).onSnapshot({includeMetadataChanges:true},s=>{syncSeen(k,s);if(!s.metadata.fromCache&&k in srvOk)srvOk[k]=1;/* nur Statuswechsel (Cache → Server), keine geänderten Daten: nicht neu zeichnen */if(got&&!s.docChanges().length){migrate();return}got=true;RAW[k]=cleanL(s.docs,k==='veh');applySite();if(k in S.ready)S.ready[k]=1;migrate();soon()},e=>{console.error(n,e);if(e.code==='permission-denied')toast('Kein Zugriff auf die Datenbank. Sind die Firestore-Regeln eingetragen?')}));}
  sub('vehicles','veh');sub('tasks','tasks');sub('problems','prob');sub('log','log');sub('notes','notes');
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
function signedIn(u,t){const same=S.acct&&S.acct.uid===u.uid;const nav=S.pickSite?null:navLoad(u.uid);navPending=nav;S.acct={email:u.email,uid:u.uid,name:u.displayName||u.email.split('@')[0]};S.dev=t==='dev';
 if(S.dev){if(!same||!subscribed)devHome();return}
 const navOk=st=>st&&st.mode==='app'&&!st.dev&&(st.ten||null)===(t&&typeof t==='object'?t.id:null);
 if(t&&t.home){homeTenant(u,t).then(h=>{if(auth&&auth.currentUser===u)signedIn(u,h===t?{...t,home:null}:h)});return}
 if(t&&typeof t==='object'){memberState(u,t).then(m=>{if(!auth||auth.currentUser!==u)return;if(m.state==='ok'){S.role=m.role;useTenant(t);if(navOk(navPending))navApply(navPending);navPending=null;enterApp();memberWatch(u,t)}else if(m.state==='expired')expiredScreen(t,m);else if(m.state==='blocked')blockedScreen(t);else activateScreen(u,t)});return}
 S.role=null;useTenant(t);if(navOk(navPending))navApply(navPending);navPending=null;enterApp();if(t==='legacy')legacyWatch()}
/* Mitgliedschaft im Autohaus: ok (+ Rolle) · blocked (vom Admin entfernt) · none (Code noch nicht eingegeben). Offline: zuletzt bekannter Stand. */
async function memberState(u,t){const k='tqsMem:'+t.id+':'+u.uid,mail=(u.email||'').toLowerCase();
 try{const s=await memRef(t,u.uid).get();
  if(s.exists){const role=s.data().role==='admin'?'admin':'member';try{localStorage.setItem(k,role)}catch(e){}
   try{const td=await rootDb.doc('autohaeuser/'+t.id).get();if(td.exists&&tenExpired(td.data()))return{state:'expired',role,ten:td.data()}}catch(e){}
   return{state:'ok',role}}
  try{localStorage.removeItem(k)}catch(e){}
  try{const b=await rootDb.doc('autohaeuser/'+t.id+'/blocked/'+mail).get();if(b.exists)return{state:'blocked'}}catch(e){}
  if(t.invited){try{await memRef(t,u.uid).set({email:mail,name:u.displayName||'',at:new Date().toISOString(),role:'member'});return{state:'ok',role:'member'}}catch(e){console.warn('Einladung nicht einlösbar',e)}}
  return{state:'none'}}
 catch(e){console.warn('Freischaltung nicht prüfbar',e);let r=null;try{r=localStorage.getItem(k)}catch(x){}return r?{state:'ok',role:r==='admin'?'admin':'member'}:{state:'none'}}}
/* Rolle live mitführen; wird die Mitgliedschaft gelöscht (Admin hat entfernt), sofort abmelden */
let kicked=false;
function memberWatch(u,t){unsubs.push(memRef(t,u.uid).onSnapshot(s=>{if(s.metadata.fromCache)return;
 if(!s.exists){try{localStorage.removeItem('tqsMem:'+t.id+':'+u.uid)}catch(e){}kicked=true;auth.signOut();return}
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
 <p class="muted">Hallo ${E((u.displayName||'').split(' ')[0])}, gib einmalig den Aktivierungscode von <b>${E(t.name||'deinem Autohaus')}</b> ein.</p>
 <p class="msg" id="mAct" role="alert" style="width:100%"></p>
 <input id="actCode" class="act-in" maxlength="9" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="ABC-123" aria-label="Aktivierungscode" onkeydown="if(event.key==='Enter')activate()">
 <button class="btn p" id="actBtn" style="width:100%;justify-content:center;padding:12px" onclick="activate()">Freischalten</button>
 <p class="hint" style="margin:0">Den Code bekommst du von deinem Autohaus.</p>
 <button class="link sp-out" onclick="logout()">Abmelden</button></div>`;setTimeout(()=>{const i=$('actCode');if(i)i.focus()},50)}
async function activate(){if(!ACT)return;const{u,t}=ACT,code=normCode($('actCode').value);if(code.length<6)return msg('mAct','Bitte den 6-stelligen Code eingeben.');
 busy('actBtn',true,'Wird geprüft …');
 try{await memRef(t,u.uid).set({code,email:(u.email||'').toLowerCase(),name:u.displayName||'',at:new Date().toISOString(),role:'member'});try{localStorage.setItem('tqsMem:'+t.id+':'+u.uid,'member')}catch(e){}
  ACT=null;$('sitepick').hidden=true;$('sitepick').innerHTML='';S.pickSite=true;S.role='member';useTenant(t);enterApp();memberWatch(u,t);toast('Konto freigeschaltet.')}
 catch(e){busy('actBtn',false,'Freischalten');
  if(e&&e.code==='permission-denied'){try{const b=await rootDb.doc('autohaeuser/'+t.id+'/blocked/'+(u.email||'').toLowerCase()).get();if(b.exists){ACT=null;return blockedScreen(t)}}catch(x){}}
  msg('mAct',e&&e.code==='permission-denied'?'Der Code stimmt nicht. Bitte prüfen oder beim Autohaus nachfragen.':errText(e))}}
/* Erstes Autohaus, noch im alten Bestand: sobald der Entwickler die Daten übernommen hat, neu laden → ab dann neuer Bereich */
function legacyWatch(){unsubs.push(rootDb.doc('domains/'+LEGACY_DOM).onSnapshot(s=>{if(s.exists&&!S.dev&&!TEN)location.reload()},()=>{}))}
/* Daten des geöffneten Autohauses abbestellen und leeren (beim Abmelden und beim Wechsel in der Kundenübersicht) */
function dataReset(){unsubs.forEach(f=>{try{f()}catch(e){}});unsubs=[];subscribed=false;S.migrated=false;srvOk.veh=srvOk.tasks=srvOk.cfg=0;S.ready={veh:0,tasks:0};S.veh=[];S.tasks=[];S.taskAll=[];S.prob=[];S.log=[];RAW.veh=[];RAW.tasks=[];RAW.prob=[];RAW.log=[];RAW.notes=[];S.notes=[];
 S.cfg={...DEF};S.rem={};if(S.sd&&S.sd.theme)applyTheme(getTheme());S.sd=null;S.sel=null;S.view='dash';S.pickSite=false;S.cfgOk=0;document.title='Fahrzeugpflege – Anmeldung';$('sitepick').hidden=true;$('sitepick').innerHTML='';$('mod').hidden=true;$('mb').innerHTML='';$('app').hidden=true;lastView=''}
/* Jahreswechsel bei offener App: Pflegepläne aller Fahrzeuge sofort um ein Jahr verlängern */
setInterval(()=>{if(S.migrated&&S.migY&&new Date().getFullYear()!==S.migY){S.migrated=false;migrate().then(()=>render())}},6e4);
function signedOut(){try{sessionStorage.removeItem(NAVK)}catch(e){}dataReset();S.dev=false;S.role=null;useTenant(null);DEVL=null;DEVT=null;$('devhome').hidden=true;$('devhome').innerHTML='';
 const was=!!S.acct||autoOut;S.acct=null;try{localStorage.removeItem('tqsAct')}catch(e){}$('boot').hidden=true;loginPic();$('auth').hidden=false;if(was){const tx=kicked?'Dein Zugang zu diesem Autohaus wurde entfernt. Bitte wende dich an den Admin deines Autohauses.':autoOut?'Du wurdest nach 4 Stunden ohne Nutzung automatisch abgemeldet. Bitte neu anmelden.':'Du wurdest abgemeldet.',ok=kicked?0:1,w=wipeOut||kicked;wipeOut=false;authTab('login');msg('mLogin',tx,ok);if(w)wipeLocal(tx,ok)}else outMsg();autoOut=false;kicked=false}

/* ---------- Offline ---------- */
/* Firebase hält Änderungen ohne Netz zurück und überträgt sie später. Damit die Knöpfe dabei nicht "hängen",
   warten Schreibvorgänge offline nur kurz und gelten dann als gespeichert. */
function patchOffline(){const F=firebase.firestore;if(!F||!F.DocumentReference||F.__tqsOff)return;F.__tqsOff=1;
 const quick=p=>navigator.onLine?p:Promise.race([p,new Promise(r=>setTimeout(r,350))]);
 const D=F.DocumentReference.prototype;['set','update','delete'].forEach(m=>{const o=D[m];D[m]=function(...a){const p=o.apply(this,a);if(!navigator.onLine)p.catch(e=>console.warn('Offline-Änderung abgelehnt',e));return quick(p)}});
 const C=F.CollectionReference&&F.CollectionReference.prototype;if(C&&C.add){const oa=C.add;C.add=function(d){if(navigator.onLine)return oa.call(this,d);const r=this.doc();r.set(d);return Promise.resolve(r)}}}
function netState(){const o=$('offl');if(o)o.hidden=navigator.onLine;document.body.classList.toggle('is-off',!navigator.onLine)}
addEventListener('offline',netState);addEventListener('online',()=>{netState();if(S.acct)toast('Wieder online – Änderungen werden übertragen.')});netState();
if('serviceWorker' in navigator&&isSecureContext&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(e=>console.warn('Service Worker',e)));

let auth=null;
(()=>{const fail=t=>{$('boot').innerHTML=`<p style="max-width:520px">${t}</p>`};
 if(location.protocol!=='file:'&&!APP_HOSTS.includes(location.hostname))return fail('Das ist eine nicht autorisierte Kopie dieser App. Bitte hier keine Zugangsdaten eingeben. Das Original: <a href="https://mario4403.github.io/TQS-Fahrzeugpflege/">mario4403.github.io/TQS-Fahrzeugpflege</a>');
 if(typeof firebase==='undefined')return fail('Firebase konnte nicht geladen werden. Bitte Internetverbindung prüfen und die Seite neu laden.');
 if(!firebaseConfig.apiKey||/HIER/.test(firebaseConfig.apiKey))return fail('Firebase ist noch nicht eingerichtet: Bitte den <b>firebaseConfig</b>-Block oben in der index.html mit den Werten aus der Firebase-Konsole ersetzen.');
 firebase.initializeApp(firebaseConfig);auth=firebase.auth();auth.languageCode='de';rootDb=db=firebase.firestore();
 try{if(db.enablePersistence)db.enablePersistence({synchronizeTabs:false}).catch(e=>console.warn('Offline-Speicher nicht verfügbar:',e&&e.code))}catch(e){}
 patchOffline();
 auth.onAuthStateChanged(async u=>{if(holdAuth)return;if(u&&u.emailVerified){const t=await tenantOf(u.email);if(holdAuth||auth.currentUser!==u)return;if(!t){auth.signOut();signedOut();return}if(actAge()>SESS){autoOut=true;logout();return}signedIn(u,t)}else{if(u)auth.signOut();signedOut()}})})();
