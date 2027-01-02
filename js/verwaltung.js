/* verwaltung.js – Mitarbeiterverwaltung, Entwickler-Bereich, Excel-Export, Kundenübersicht */
/* ---------- Mitarbeiterverwaltung (Admin eines Autohauses und Entwickler) ----------
   members/{uid}: registrierte Mitarbeiter mit Rolle (admin|member) · blocked/{email}: entfernte Adressen, die sich nicht
   mehr anmelden oder registrieren können · invites/{email} (ganz oben): vom Admin hinzugefügte Adressen, auch fremde
   Domains, die sich ohne Aktivierungscode registrieren können. Abgesichert durch die Firestore-Regeln. */
const canTeam=()=>!!TEN&&(S.dev||S.role==='admin');
let TEAM=null;
async function loadTeam(tid,tname,ctx){TEAM={tid,tname,ctx,list:TEAM&&TEAM.tid===tid?TEAM.list:null,inv:TEAM&&TEAM.tid===tid?TEAM.inv:[],blk:TEAM&&TEAM.tid===tid?TEAM.blk:[],err:''};teamPaint();
 try{const base='autohaeuser/'+tid;const[m,b,i]=await Promise.all([rootDb.collection(base+'/members').get(),rootDb.collection(base+'/blocked').get(),rootDb.collection('invites').where('tid','==',tid).get()]);
  if(!TEAM||TEAM.tid!==tid)return;
  /* Konto gelöscht und neu registriert: Zur selben Adresse gibt es dann zwei Einträge. Gezeigt wird der neuere, „Entfernen“ löscht beide. */
  const per=new Map();m.docs.map(d=>({...cleanD(d.data()),uid:d.id})).sort((a,b)=>(a.at||'').localeCompare(b.at||'')).forEach(x=>{const k=(x.email||x.uid).toLowerCase(),a=per.get(k);per.set(k,a?{...x,alt:[...(a.alt||[]),a.uid]}:x)});
  TEAM.list=[...per.values()].sort((a,b)=>(a.role==='admin'?0:1)-(b.role==='admin'?0:1)||(a.name||a.email||'').localeCompare(b.name||b.email||'','de'));
  TEAM.blk=b.docs.map(d=>({...cleanD(d.data()),email:d.id})).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  const reg=new Set(TEAM.list.map(x=>(x.email||'').toLowerCase()));TEAM.inv=i.docs.map(d=>({...cleanD(d.data()),email:d.id})).filter(x=>!reg.has(x.email)).sort((a,b)=>(b.at||'').localeCompare(a.at||''))}
 catch(e){console.error(e);if(TEAM)TEAM.err='Die Mitarbeiter konnten nicht geladen werden ('+(e.code||e.message||e)+'). Sind die neuen Firestore-Regeln eingetragen?'}
 teamPaint()}
function teamPaint(){if(!TEAM)return;if(TEAM.ctx==='dev')devPaint();else if(S.view==='team')render()}
function teamBody(){const T=TEAM;if(!T||!T.list)return T&&T.err?`<p class="tm-hint">${E(T.err)}</p>`:'<p class="tm-hint">Wird geladen …</p>';
 const meUid=S.acct&&S.acct.uid,dom=TEN&&TEN.id===T.tid?TEN.domain:((DEVL&&DEVL.list.find(x=>x.id===T.tid))||{}).domain;
 const row=(x,i)=>`<div class="tm-row"><div class="dv-ic">${E(initials(x.name||x.email||'?'))}</div><div class="tm-t"><b>${E(x.name||x.email)}${x.uid===meUid?' <span class="dv-pill">Du</span>':''}</b><small>${E(x.email||'')} · seit ${dAT(x.at)}</small></div>
  ${S.dev?`<select aria-label="Rolle von ${E(x.name||x.email)}" onchange="teamRole(${i},this.value)"><option value="member" ${x.role!=='admin'?'selected':''}>Mitarbeiter</option><option value="admin" ${x.role==='admin'?'selected':''}>Admin</option></select>`:`<span class="dv-pill">${x.role==='admin'?'Admin':'Mitarbeiter'}</span>`}
  ${x.uid===meUid&&!S.dev?'':`<button class="btn sm" onclick="teamRemove(${i})">${IC.trash||''} Entfernen</button>`}</div>`;
 return`${T.err?`<p class="msg err" style="display:block">${E(T.err)}</p>`:''}
 <p class="tm-hint">${dom?`Mitarbeiter mit einer Adresse <b>@${E(dom)}</b> registrieren sich selbst mit dem Aktivierungscode. `:''}„Mitarbeiter hinzufügen“ braucht es nur für gesperrte Adressen oder Adressen mit einer anderen Domain.</p>
 <div class="tm-sec"><h3>Registriert (${T.list.length})</h3>${T.list.length?T.list.map(row).join(''):'<div class="dv-empty">Noch niemand registriert.</div>'}</div>
 ${T.inv.length?`<div class="tm-sec"><h3>Hinzugefügt, noch nicht registriert (${T.inv.length})</h3>${T.inv.map((x,i)=>`<div class="tm-row"><div class="dv-ic">${IC.user||''}</div><div class="tm-t"><b>${E(x.person||x.email)}</b><small>${E(x.email)} · hinzugefügt ${dAT(x.at)}${x.by?' von '+E(x.by):''}</small></div><button class="btn sm" onclick="teamRevoke(${i})">Zurückziehen</button></div>`).join('')}</div>`:''}
 ${T.blk.length?`<div class="tm-sec"><h3>Gesperrt (${T.blk.length})</h3>${T.blk.map((x,i)=>`<div class="tm-row"><div class="dv-ic">${IC.warn||''}</div><div class="tm-t"><b>${E(x.name||x.email)}</b><small>${E(x.email)} · gesperrt ${dAT(x.at)}${x.by?' von '+E(x.by):''}</small></div><button class="btn sm" onclick="teamUnblock(${i})">Wieder freigeben</button></div>`).join('')}</div>`:''}`}
function teamPage(){if(!canTeam())return dash();if(!TEAM||TEAM.tid!==TEN.id||TEAM.ctx!=='app')setTimeout(()=>loadTeam(TEN.id,TEN.name,'app'));
 const cd=S.ten&&S.ten.code;
 return`<div class="head"><h2>Mitarbeiter</h2><button class="btn p ib" onclick="teamAddModal()" aria-label="Mitarbeiter hinzufügen">${IC.plus}<span>Mitarbeiter hinzufügen</span></button></div>${cd?`<section class="panel" style="margin-bottom:14px"><div class="pb" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><span>Aktivierungscode für neue Kollegen:</span><button class="dv-code" style="margin:0;font-size:15px" onclick="copyCode('${J(cd)}')">${E(fmtCode(cd))} <span>kopieren</span></button><button class="btn sm" onclick="obCopyInv()">Einladungstext kopieren</button></div></section>`:''}<section class="panel"><div class="pb" style="display:flex;flex-direction:column;gap:12px">${TEAM&&TEAM.tid===TEN.id?teamBody():'<p class="tm-hint">Wird geladen …</p>'}</div></section>`}
const tLog=(tid,text)=>rootDb.collection('autohaeuser/'+tid+'/log').add({fin:'',text,by:me(),at:new Date().toISOString()}).catch(()=>{});
async function teamRemove(i){const T=TEAM,x=T&&T.list[i];if(!x)return;const mail=(x.email||'').toLowerCase();
 if(!confirm(`${x.name||mail} entfernen?\n\n${mail} kann sich danach nicht mehr bei ${T.tname} anmelden oder neu registrieren. Wieder freigeben geht jederzeit über „Mitarbeiter hinzufügen“.`))return;
 try{const base='autohaeuser/'+T.tid;if(mail)await rootDb.doc(base+'/blocked/'+mail).set({email:mail,name:x.name||'',by:me(),at:new Date().toISOString()});
  if(mail){try{const iv=await rootDb.doc('invites/'+mail).get();if(iv.exists&&iv.data().tid===T.tid)await rootDb.doc('invites/'+mail).delete()}catch(e){}}
  for(const u of[...(x.alt||[]),x.uid])await rootDb.doc(base+'/members/'+u).delete();tLog(T.tid,'Mitarbeiter entfernt und gesperrt: '+(x.name||'')+' ('+mail+')');toast((x.name||mail)+' wurde entfernt.')}
 catch(e){console.error(e);toast('Entfernen nicht möglich ('+(e.code||e.message)+').')}loadTeam(T.tid,T.tname,T.ctx)}
async function teamRole(i,role){const T=TEAM,x=T&&T.list[i];if(!x||!S.dev)return;
 try{await rootDb.doc('autohaeuser/'+T.tid+'/members/'+x.uid).update({role});tLog(T.tid,'Rolle geändert: '+(x.name||x.email)+' ist jetzt '+(role==='admin'?'Admin':'Mitarbeiter'));toast((x.name||x.email)+' ist jetzt '+(role==='admin'?'Admin':'Mitarbeiter')+'.')}
 catch(e){console.error(e);toast('Rolle konnte nicht geändert werden ('+(e.code||e.message)+').')}loadTeam(T.tid,T.tname,T.ctx)}
async function teamRevoke(i){const T=TEAM,x=T&&T.inv[i];if(!x)return;if(!confirm(x.email+' wieder entfernen? Die Adresse kann sich dann nicht mehr ohne Aktivierungscode registrieren.'))return;
 try{await rootDb.doc('invites/'+x.email).delete();tLog(T.tid,'Hinzufügen zurückgezogen: '+x.email)}catch(e){toast('Nicht möglich ('+(e.code||e.message)+').')}loadTeam(T.tid,T.tname,T.ctx)}
function teamUnblock(i){const x=TEAM&&TEAM.blk[i];if(x)teamAddModal(x.email,x.name)}
function teamAddModal(mail,name){if(!TEAM)return;modal(`<header><div style="flex:1"><h3>Mitarbeiter hinzufügen</h3><span class="muted">${E(TEAM.tname)}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p class="msg" id="mTm" role="alert"></p>
 <label class="f">E-Mail-Adresse<input id="tmMail" type="email" autocomplete="off" value="${E(mail||'')}" placeholder="vorname.nachname@firma.at"></label>
 <label class="f">Name (optional)<input id="tmName" value="${E(name||'')}" placeholder="z. B. Anna Berger"></label>
 <span class="hint">Die Person kann sich danach mit genau dieser Adresse registrieren und anmelden – ohne Aktivierungscode, auch mit einer anderen Domain. Eine gesperrte Adresse wird damit wieder freigegeben.</span></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="tmSave" onclick="teamAdd()">Hinzufügen</button></footer>`);setTimeout(()=>{const f=$('tmMail');if(f&&!f.value)f.focus({preventScroll:true})},50)}
async function teamAdd(){const T=TEAM,mail=$('tmMail').value.trim().toLowerCase(),person=nameRein($('tmName').value);if(!T)return;
 if(!okMail(mail))return msg('mTm','Bitte eine gültige E-Mail-Adresse eingeben.');
 if(person&&!nameOk(person))return msg('mTm',NAME_NO);
 if(T.list&&T.list.some(x=>(x.email||'').toLowerCase()===mail))return msg('mTm','Diese Adresse ist bereits als Mitarbeiter registriert.');
 if(await isDevMail(mail))return msg('mTm','Diese Adresse ist der Entwickler-Zugang und hat schon Zugriff.');
 busy('tmSave',true,'Speichern …');
 try{const iv=await rootDb.doc('invites/'+mail).get();if(iv.exists&&iv.data().tid!==T.tid){busy('tmSave',false,'Hinzufügen');return msg('mTm','Diese Adresse ist bereits einem anderen Autohaus zugeordnet.')}
  const dm=await rootDb.doc('domains/'+domOf(mail)).get();if(dm.exists&&dm.data().tid!==T.tid){busy('tmSave',false,'Hinzufügen');return msg('mTm','Diese E-Mail-Domain gehört zu einem anderen Autohaus.')}
  await rootDb.doc('invites/'+mail).set({tid:T.tid,name:T.tname,person,by:me(),at:new Date().toISOString()});
  try{await rootDb.doc('autohaeuser/'+T.tid+'/blocked/'+mail).delete()}catch(e){}
  tLog(T.tid,'Mitarbeiter hinzugefügt: '+(person?person+' ':'')+'('+mail+')');closeM();toast(mail+' kann sich jetzt registrieren und anmelden.')}
 catch(e){console.error(e);busy('tmSave',false,'Hinzufügen');return msg('mTm','Speichern nicht möglich ('+(e.code||e.message)+').')}
 loadTeam(T.tid,T.tname,T.ctx)}

/* ---------- Entwickler: Seite eines Autohauses (Übersicht · Mitarbeiter · Historie) ---------- */
let DEVT=null;
function devTenant(id,tab){const t=DEVL&&DEVL.list.find(x=>x.id===id);if(!t)return;DEVT={id,tab:tab||'ov',ov:null,log:null,lim:200,q:''};devPaint();
 const h=$('devhome');if(h)h.scrollTop=0;devLoadOv(t);devLoadLog(t);loadTeam(id,t.name||id,'dev')}
function devTab(tab){if(!DEVT)return;DEVT.tab=tab;devPaint();const t=DEVL.list.find(x=>x.id===DEVT.id);if(t&&tab==='log')devLoadLog(t);if(t&&tab==='ov'){devLoadOv(t);devLoadLog(t)}if(t&&tab==='team')loadTeam(t.id,t.name||t.id,'dev')}
function devBackList(){DEVT=null;TEAM=null;devPaint()}
async function devLoadOv(t){const base='autohaeuser/'+t.id,ov={};
 try{const[vs,pr,cf,up]=await Promise.all([rootDb.collection(base+'/vehicles').get(),rootDb.collection(base+'/problems').where('status','==','Offen').get(),rootDb.doc(base+'/settings/cfg').get(),rootDb.doc(base+'/settings/upgrade').get()]);ov.upg=up.exists?up.data():null;
  const all=vs.docs.map(d=>d.data());ov.active=all.filter(v=>!v.archived).length;ov.arch=all.length-ov.active;ov.used=all.filter(v=>!v.archived&&v.used).length;ov.ev=all.filter(v=>!v.archived&&v.ev).length;
  ov.prob=pr.size;ov.sites=((cf.data()||{}).sites||[]).filter(Boolean);ov.names=Object.fromEntries(all.map(v=>[v.fin,[v.brand,v.model].filter(Boolean).join(' ')+(v.plate?' · '+v.plate:'')]))}
 catch(e){console.error(e);ov.err='Übersicht nicht ladbar ('+(e.code||e.message)+').'}
 if(DEVT&&DEVT.id===t.id){DEVT.ov=ov;devPaint()}}
async function devLoadLog(t){try{const s=await rootDb.collection('autohaeuser/'+t.id+'/log').orderBy('at','desc').limit(DEVT.lim).get();if(DEVT&&DEVT.id===t.id){DEVT.log=s.docs.map(d=>d.data());DEVT.more=s.size>=DEVT.lim;devPaint()}}
 catch(e){console.error(e);if(DEVT&&DEVT.id===t.id){DEVT.log=[];DEVT.logErr='Historie nicht ladbar ('+(e.code||e.message)+').';devPaint()}}}
function devMoreLog(){if(!DEVT)return;DEVT.lim+=300;const t=DEVL.list.find(x=>x.id===DEVT.id);if(t)devLoadLog(t)}
function devLogQ(v){if(!DEVT)return;DEVT.q=v;const sel=document.activeElement&&document.activeElement.id==='dvLogQ';devPaint();if(sel){const i=$('dvLogQ');if(i){i.focus();i.setSelectionRange(v.length,v.length)}}}
function devTenantHtml(){const t=DEVL.list.find(x=>x.id===DEVT.id)||{},ov=DEVT.ov,p=planOf(t.plan),term=planTerm(t),c=t.contact||{};
 const tabs=[['ov','Übersicht'],['team','Mitarbeiter'+(TEAM&&TEAM.list&&TEAM.tid===t.id?' ('+TEAM.list.length+')':'')],['log','Historie']];
 let body='';
 if(DEVT.tab==='ov'){const lim=p&&p.limit,act=ov&&ov.active,pct=lim&&ov?Math.min(100,Math.round(act/lim*100)):0,over=lim&&ov&&act>lim,admins=TEAM&&TEAM.list&&TEAM.tid===t.id?TEAM.list.filter(x=>x.role==='admin').length:null;
  const last=DEVT.log&&DEVT.log[0];
  body=`${ov&&ov.err?`<p class="msg err" style="display:block">${E(ov.err)}</p>`:''}<div class="dv-grid">
  <div class="dv-card"><h3>Abo</h3><div class="dv-big">${E(p?p.name:'Kein Abo gewählt')}</div>${p?`<small class="muted">${E(p.txt)}</small>`:''}
   <div class="dv-kv"><span>Aktive Fahrzeuge</span><span><b>${ov?act:'…'}</b>${lim?' / '+lim:''}${over?' <span class="dv-pill warn">über dem Limit</span>':''}</span></div>${lim?`<div class="dv-bar${over?' over':''}"><i style="width:${pct}%"></i></div>`:''}
   ${ov&&ov.upg?`<p class="msg okm" style="display:block;margin:0"><b>Upgrade angefragt:</b> ${E((planOf(ov.upg.plan)||{}).name||ov.upg.plan)} · ${E(ov.upg.by||'')} (${E(ov.upg.email||'')}) am ${dAT(ov.upg.at)}</p>`:''}
   <div class="dv-kv"><span>Abostart</span><span>${dAT(t.start)}</span></div>
   <div class="dv-kv"><span>Status</span><span>${aboPill(t)}</span></div>
   ${untilOf(t)?`<div class="dv-kv"><span>Zugang bis</span><span>${dAT(ymd(untilOf(t)))}</span></div>`:''}
   ${term&&!untilOf(t)?`<div class="dv-kv"><span>${term.label}</span><span>${dAT(ymd(term.end))}${term.over?' <span class="dv-pill warn">abgelaufen</span>':term.left<=30?` <span class="dv-pill warn">in ${term.left} Tagen</span>`:''}</span></div>`:''}</div>
  <div class="dv-card"><h3>Bestand</h3><div class="dv-big">${ov?act:'…'} <small class="muted" style="font-size:15px;font-weight:500">aktiv</small></div>
   <div class="dv-kv"><span>davon Gebrauchtwagen</span><span>${ov?ov.used:'…'}</span></div><div class="dv-kv"><span>davon Elektro</span><span>${ov?ov.ev:'…'}</span></div>
   <div class="dv-kv"><span>Archiviert</span><span>${ov?ov.arch:'…'}</span></div><div class="dv-kv"><span>Offene Probleme</span><span>${ov?ov.prob:'…'}</span></div>
   <div class="dv-kv"><span>Standorte</span><span>${ov?E(ov.sites.join(', ')||'–'):'…'}</span></div></div>
  <div class="dv-card"><h3>Kontakt</h3><div class="dv-big" style="font-size:20px">${E(c.name||'–')}</div>
   <div class="dv-kv"><span>E-Mail</span><span>${c.email?`<a href="mailto:${E(c.email)}">${E(c.email)}</a>`:'–'}</span></div>
   <div class="dv-kv"><span>Telefon</span><span>${c.phone?`<a href="tel:${E(c.phone.replace(/[^+0-9]/g,''))}">${E(c.phone)}</a>`:'–'}</span></div>
   <div class="dv-kv"><span>E-Mail-Domain</span><span>@${E(t.domain||'–')}</span></div></div>
  <div class="dv-card"><h3>Zugang</h3>
   <div class="dv-kv"><span>Mitarbeiter</span><span>${TEAM&&TEAM.list&&TEAM.tid===t.id?TEAM.list.length+(admins?' (davon '+admins+' Admin'+(admins>1?'s':'')+')':' · noch kein Admin'):'…'}</span></div>
   <div class="dv-kv"><span>Aktivierungscode</span><span>${t.code?`<button class="dv-code" style="margin:0" onclick="copyCode('${J(t.code)}')">${E(fmtCode(t.code))} <span>kopieren</span></button>`:'–'}</span></div>
   <div class="dv-kv"><span>Letzte Änderung</span><span>${last?dtAT(last.at)+'<br><small class="muted">'+E(last.by||'')+'</small>':DEVT.log?'–':'…'}</span></div>
   <div class="dv-kv"><span>Angelegt</span><span>${dAT(t.created)}</span></div></div></div>`}
 else if(DEVT.tab==='team')body=`<div class="dv-h"><h2>Mitarbeiter</h2><button class="btn p sm" onclick="teamAddModal()">${IC.plus||''} Mitarbeiter hinzufügen</button></div>${TEAM&&TEAM.tid===t.id?teamBody():'<p class="tm-hint">Wird geladen …</p>'}`;
 else{const q=(DEVT.q||'').toLowerCase(),nm=(ov&&ov.names)||{},L=(DEVT.log||[]).filter(x=>!q||((x.text||'')+' '+(x.by||'')+' '+(nm[x.fin]||'')+' '+(x.fin||'')).toLowerCase().includes(q));
  body=`<input id="dvLogQ" class="act-in" style="font:inherit;font-size:15px;letter-spacing:0;text-align:left;text-transform:none;padding:10px 12px" placeholder="Historie durchsuchen (Text, Person, Fahrzeug) …" value="${E(DEVT.q||'')}" oninput="devLogQ(this.value)" aria-label="Historie durchsuchen">
  ${DEVT.logErr?`<p class="msg err" style="display:block">${E(DEVT.logErr)}</p>`:''}
  <div>${!DEVT.log?'<p class="tm-hint">Wird geladen …</p>':!L.length?'<div class="dv-empty">Keine Einträge.</div>':L.map(x=>`<div class="lg-row"><small>${dtAT(x.at)}<br>${E(x.by||'')}</small><div>${E(x.text||'')}${x.fin?`<br><small>${E(nm[x.fin]||'')} · …${E(String(x.fin).slice(-6))}</small>`:''}</div></div>`).join('')}</div>
  ${DEVT.more?`<button class="btn sm" style="align-self:center" onclick="devMoreLog()">Ältere Einträge laden</button>`:''}`}
 return`<div class="dv-box"><button class="dv-back" onclick="devBackList()">← Alle Autohäuser</button>
 <div class="dv-top"><div class="dv-ic" style="width:48px;height:48px;font-size:17px;flex:none">${E(initials(t.name||'?'))}</div><div><h1>${E(t.name||t.id)}</h1><p class="muted">@${E(t.domain||'–')}${p?' · '+E(p.name):''}</p></div>
  <button class="btn sm" id="dvExp" onclick="devExport('${J(t.id)}')" title="Alle Daten als ZIP herunterladen: Excel-Liste und Pflegeprotokolle aller Fahrzeuge (PDF)">${IC.dl} Export</button><button class="btn sm" onclick="devEdit('${J(t.id)}')">Bearbeiten</button><button class="btn p sm" onclick="devOpen('${J(t.id)}')">Autohaus öffnen</button></div>
 <div class="dv-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" aria-selected="${DEVT.tab===k}" class="${DEVT.tab===k?'on':''}" onclick="devTab('${k}')">${l}</button>`).join('')}</div>
 ${body}</div>`}

/* ---------- Excel-Datei (.xlsx) schreiben, ohne Bibliothek ----------
   sheets: [{name, cols:[[Überschrift, Breite]], rows:[[Wert,…]]}]. Datumstexte (JJJJ-MM-TT[THH:MM…]) werden echte Excel-Daten. */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}})();
function zipStore(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;
 const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
 for(const[name,data]of files){const nb=enc.encode(name),db=typeof data==='string'?enc.encode(data):data,crc=CRC(db);
  const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(db.length),...u32(db.length),...u16(nb.length),...u16(0)]);
  parts.push(lh,nb,db);cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(db.length),...u32(db.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nb);
  off+=lh.length+nb.length+db.length}
 const cs=cen.reduce((a,b)=>a+b.length,0),n=files.length;
 return new Blob([...parts,...cen,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(n),...u16(n),...u32(cs),...u32(off),...u16(0)])],{type:files.mime||'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function xlsxBlob(sheets){const X=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
 const col=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
 const serial=d=>(d.getTime()-d.getTimezoneOffset()*6e4)/864e5+25569;
 const cell=(v,r,c,st)=>{const ref=col(c)+r;if(v==null||v==='')return'';
  if(typeof v==='number'&&isFinite(v))return`<c r="${ref}"${st?` s="${st}"`:''}><v>${v}</v></c>`;
  if(typeof v==='boolean')return`<c r="${ref}" t="inlineStr"><is><t>${v?'ja':'nein'}</t></is></c>`;
  const t=String(v),m=!st&&/^(\d{4})-(\d{2})-(\d{2})(T(\d{2}):(\d{2}))?/.exec(t);
  if(m&&t.length<=29){const d=m[4]?new Date(t):new Date(+m[1],+m[2]-1,+m[3]);if(!isNaN(d))return`<c r="${ref}" s="${m[4]?3:2}"><v>${m[4]?serial(d):serial(d)}</v></c>`}
  return`<c r="${ref}" t="inlineStr"${st?` s="${st}"`:''}><is><t xml:space="preserve">${X(t)}</t></is></c>`};
 const ws=sh=>{const last=col(sh.cols.length-1)+(sh.rows.length+1);
  return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`+
  `<cols>${sh.cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c[1]||14}" customWidth="1"/>`).join('')}</cols><sheetData>`+
  `<row r="1">${sh.cols.map((c,i)=>cell(c[0],1,i,1)).join('')}</row>`+sh.rows.map((r,j)=>`<row r="${j+2}">${r.map((v,i)=>cell(v,j+2,i,0)).join('')}</row>`).join('')+
  `</sheetData>${sh.rows.length?`<autoFilter ref="A1:${last}"/>`:''}</worksheet>`};
 const nm=sheets.map(s=>s.name.replace(/[\\\/?*\[\]:]/g,'').slice(0,31));
 const files=[['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nm.map((n,i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${(d=>d?`<definedNames>${d}</definedNames>`:'')(sheets.map((s,i)=>s.rows.length?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${X(nm[i])}'!$A$1:$${col(s.cols.length-1)}$${s.rows.length+1}</definedName>`:'').join(''))}</workbook>`],
  ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/><numFmt numFmtId="165" formatCode="dd.mm.yyyy hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0C6FA4"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Standard" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
  ...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',ws(s)])];
 return zipStore(files)}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}

/* ---------- Entwickler: alle Daten eines Autohauses als Excel ---------- */
function devExport(id){const t=DEVL&&DEVL.list.find(x=>x.id===id);if(t)exportTenant(t,'dvExp',devPaint)}
/* Admin eines Autohauses: derselbe Export für das eigene Autohaus (DSGVO: Herausgabe der Daten) */
function adminExport(){if(!TEN||!canTeam())return;exportTenant({...(S.ten||{}),id:TEN.id,name:(S.ten&&S.ten.name)||TEN.name,domain:(S.ten&&S.ten.domain)||TEN.domain},'exExp',()=>{applySite();render()})}
async function exportTenant(t,btn,done){const id=t.id,base='autohaeuser/'+id,/* geprüft wie beim normalen Laden: Die Daten landen für das PDF kurz im Zustand der App und könnten dabei angezeigt werden */
 g=c=>rootDb.collection(base+'/'+c).get().then(s=>c==='vehicles'?cleanL(s.docs,true):s.docs.map(d=>({...cleanD(d.data()),_id:d.id})));
 busy(btn,true,'Export wird erstellt …');
 try{const[V,T,P,N,L,M,B,I,cf]=await Promise.all([g('vehicles'),g('tasks'),g('problems'),g('notes'),g('log'),g('members'),g('blocked'),rootDb.collection('invites').where('tid','==',id).get().then(s=>s.docs.map(d=>({...cleanD(d.data()),email:d.id}))),rootDb.doc(base+'/settings/cfg').get().then(s=>cleanCfg(s.data()))]);
  const vn=Object.fromEntries(V.map(v=>[v.fin,[v.brand,v.model].filter(Boolean).join(' ')])),pl=Object.fromEntries(V.map(v=>[v.fin,v.plate||'']));
  const bySort=(a,k)=>a.slice().sort((x,y)=>String(y[k]||'').localeCompare(String(x[k]||'')));
  const pkDue=v=>{try{const r=pkCalc(v);return r&&r.due?r.due:''}catch(e){return''}};
  const p=planOf(t.plan),u=untilOf(t),c=t.contact||{};
  const sheets=[
   {name:'Übersicht',cols:[['Feld',28],['Wert',46]],rows:[['Autohaus',t.name||id],['E-Mail-Domain','@'+(t.domain||'')],['Abo',p?p.name:''],['Abostart',t.start||''],['Status',({active:'aktiv',ending:'gekündigt',blocked:'gesperrt'})[t.status||'active']],['Zugang bis',u?ymd(u):''],
    ['Kontakt',c.name||''],['Kontakt E-Mail',c.email||''],['Kontakt Telefon',c.phone||''],['Standorte',(cf.sites||[]).join(', ')],
    ['Fahrzeuge aktiv',V.filter(v=>!v.archived).length],['Fahrzeuge archiviert',V.filter(v=>v.archived).length],['Maßnahmen',T.filter(x=>!x.removed).length],['Probleme',P.length],['Notizen',N.length],['Historie-Einträge',L.length],['Mitarbeiter',M.length],['Exportiert am',new Date().toISOString()],['Exportiert von',S.acct.name||S.acct.email]]},
   {name:'Fahrzeuge',cols:[['FIN',21],['Marke',14],['Modell',16],['Ausstattung',18],['Karosserie',12],['Farbe',14],['Kennzeichen',13],['Standort',14],['Stellplatz',18],['Eingang',12],['Erstzulassung',13],['Baujahr',9],['km',10],['Gebrauchtwagen',10],['Elektro',9],['Hybrid',9],['Verwendung',12],['Übergabe',18],['Erhaltungsladung',16],['Nächstes Pickerl',14],['Archiviert',10],['Interne Nr.',12]],
    rows:V.slice().sort((a,b)=>(a.archived?1:0)-(b.archived?1:0)||String(a.brand||'').localeCompare(String(b.brand||''),'de')).map(v=>[v.fin,v.brand||'',v.model||'',v.variant||'',(BODIES[v.body]||{}).l||v.body||'',v.color||'',v.plate||'',v.site||'',place(v),v.deliv||'',v.ez||'',v.bj?+v.bj||v.bj:'',v.km===''||v.km==null?'':+v.km,!!v.used,!!v.ev,!!v.hyb,ROLES[v.role]?ROLES[v.role][0]:'',handTxt(v),chgTxt(v),pkDue(v),!!v.archived,v.nr||''])},
   {name:'Maßnahmen',cols:[['FIN',21],['Fahrzeug',20],['Kennzeichen',13],['Kategorie',14],['Maßnahme',34],['Fällig',12],['Status',14],['Erledigt am',12],['Erledigt von',18],['Messwert',10],['Bemerkung',40],['Entfernt',9]],
    rows:T.slice().sort((a,b)=>String(a.fin).localeCompare(String(b.fin))||String(a.due||'').localeCompare(String(b.due||''))).map(x=>[x.fin,vn[x.fin]||'',pl[x.fin]||'',CAT[x.cat]||x.cat||'',x.title||'',x.due||'',x.status||'',x.done||'',x.who||'',x.val===''||x.val==null?'':(isNaN(+String(x.val).replace(',','.'))?x.val:+String(x.val).replace(',','.')),x.note||'',!!x.removed])},
   {name:'Probleme',cols:[['Datum',12],['FIN',21],['Fahrzeug',20],['Art',18],['Ort',16],['Beschreibung',44],['Status',12],['Behoben am',12],['Gemeldet von',18]],
    rows:bySort(P,'date').map(x=>[x.date||'',x.fin||'',vn[x.fin]||'',x.type||'',x.place||'',x.desc||'',x.status||'',x.fixed||'',x.by||''])},
   {name:'Notizen',cols:[['Zeitpunkt',17],['Von',18],['Standort',14],['FIN',21],['Fahrzeug',20],['Notiz',60]],
    rows:bySort(N,'at').map(x=>[x.at||'',x.by||'',x.site||'',x.fin||'',vn[x.fin]||'',x.text||''])},
   {name:'Historie',cols:[['Zeitpunkt',17],['Von',18],['FIN',21],['Fahrzeug',20],['Eintrag',70]],
    rows:bySort(L,'at').map(x=>[x.at||'',x.by||'',x.fin||'',vn[x.fin]||'',x.text||''])},
   {name:'Mitarbeiter',cols:[['Name',22],['E-Mail',30],['Rolle',12],['Status',26],['Seit',12]],
    rows:[...M.map(x=>[x.name||'',x.email||'',x.role==='admin'?'Admin':'Mitarbeiter','registriert',x.at||'']),...I.map(x=>[x.person||'',x.email,'','hinzugefügt, nicht registriert',x.at||'']),...B.map(x=>[x.name||'',x.email,'','gesperrt',x.at||''])]}];
  const tag=(t.name||id).replace(/[^\wÄÖÜäöüß-]+/g,'_')+'_'+ymd(new Date());
  const xl=new Uint8Array(await xlsxBlob(sheets).arrayBuffer());
  /* Pflegeprotokolle aller Fahrzeuge in einem PDF: die Protokoll-Funktion arbeitet mit den Daten der App,
     deshalb kurz die Daten dieses Autohauses einsetzen und danach den vorherigen Zustand zurückholen */
  const vs=V.slice().sort((a,b)=>(a.archived?1:0)-(b.archived?1:0)||(String(a.brand||'')+a.model).localeCompare(String(b.brand||'')+b.model,'de')||String(a.fin).localeCompare(String(b.fin)));
  const keep={cfg:S.cfg,tasks:S.tasks,taskAll:S.taskAll,veh:S.veh,rv:RAW.veh,rt:RAW.tasks,db};let pdf=null;
  try{S.cfg={...DEF,...cf};RAW.veh=V;S.veh=V;RAW.tasks=T;S.taskAll=T;S.tasks=T.filter(x=>!x.removed);db=scopedDb(rootDb,base);
   const doc=PDFDoc(842,595);
   for(let i=0;i<vs.length;i++){const b=$(btn);if(b)b.textContent=`Protokolle ${i+1} / ${vs.length} …`;let ph=null;try{ph=await pdfPhoto(vs[i],640,.8)}catch(e){}protoPages(doc,vs[i],ph);if(i%10===9)await new Promise(r=>setTimeout(r))}
   pdf=vs.length?doc.bytes('Pflegeprotokolle '+(t.name||id)):null}
  finally{S.cfg=keep.cfg;S.tasks=keep.tasks;S.taskAll=keep.taskAll;S.veh=keep.veh;RAW.veh=keep.rv;RAW.tasks=keep.rt;db=keep.db}
  const files=[['Fahrzeugliste_'+tag+'.xlsx',xl],...(pdf?[['Pflegeprotokolle_'+tag+'.pdf',pdf]]:[])];files.mime='application/zip';
  const fn='Export_'+tag+'.zip';download(zipStore(files),fn);
  tLog(id,'Datenexport erstellt'+(S.dev?' (Entwickler)':'')+': Excel-Liste'+(pdf?' und Pflegeprotokolle von '+vs.length+' Fahrzeugen':''));toast('Export „'+fn+'“ wird heruntergeladen.')}
 catch(e){console.error(e);toast('Export nicht möglich ('+(e.code||e.message)+').')}
 done()}

/* ---------- Entwickler: Kundenübersicht ----------
   Nur für den Entwickler-Zugang: alle Autohäuser sehen, neue anlegen, bearbeiten und jedes wie ein Mitarbeiter öffnen. */
let DEVL=null;
const FREEMAIL=['gmail.com','googlemail.com','gmx.at','gmx.net','gmx.de','outlook.com','hotmail.com','live.com','live.at','yahoo.com','yahoo.de','icloud.com','me.com','web.de','aon.at','a1.net','chello.at','t-online.de','proton.me','protonmail.com'];
const aboPill=t=>tenExpired(t)?`<span class="dv-pill warn">${t.status==='blocked'?'gesperrt':'abgelaufen'}</span>`:t.status==='ending'?'<span class="dv-pill warn">gekündigt</span>':'<span class="dv-pill">aktiv</span>';
const devBar=()=>S.dev&&!DEMO?`<div class="demobar devbar">${IC.set||''}<span><b>Entwicklermodus</b> – ${E(TEN?TEN.name:'Erstes Autohaus (alter Bestand)')}</span><button class="btn sm" onclick="devBack()">Zur Kundenübersicht</button></div>`:'';
function devHtml(){const L=DEVL&&DEVL.list,mig=DEVL&&DEVL.legacy&&!L.some(t=>t.domain===LEGACY_DOM);
 return`<div class="dv-box"><div class="dv-top">${LOGO}<div><h1>Kundenübersicht</h1><p class="muted">Entwickler-Zugang · ${E(S.acct?S.acct.email:'')}</p></div><button class="btn sm" onclick="logout()">Abmelden</button></div>
 ${mig?`<div class="dv-mig"><b>Bestehende Daten übernehmen</b><p>Die Daten des ersten Autohauses (<b>@${LEGACY_DOM}</b>) liegen noch im alten Bereich. Übernimm sie in einen eigenen Autohaus-Bereich – danach arbeiten alle Mitarbeiter automatisch dort. Die alten Daten bleiben als Sicherung erhalten.</p>
  <div><button class="btn p sm" onclick="devMigModal()">Daten übernehmen …</button><button class="btn sm" onclick="devOpen('legacy')">Alten Bestand öffnen</button></div></div>`:''}
 <div class="dv-h"><h2>Autohäuser${L?' ('+L.length+')':''}</h2><button class="btn p sm" onclick="devEdit()">${IC.plus||''} Neues Autohaus</button></div>
 <div class="dv-list">${!L?'<div class="dv-empty">Wird geladen …</div>':DEVL.err?`<div class="dv-empty">${E(DEVL.err)}</div>`:!L.length?'<div class="dv-empty">Noch keine Autohäuser angelegt.</div>':L.map(t=>{const p=planOf(t.plan);return`<div class="dv-row" style="cursor:pointer" onclick="devTenant('${J(t.id)}')"><div class="dv-ic">${E(initials(t.name))}</div><div class="dv-t"><b>${E(t.name||t.id)}${p?` <span class="dv-pill">${E(p.name)}</span>`:''}${tenExpired(t)||t.status==='ending'?' '+aboPill(t):''}</b><small>@${E(t.domain||'–')} · ${t.n==null?'…':t.n+(p&&p.limit?' / '+p.limit:'')+' Fahrzeuge'}${t.m==null?'':' · '+t.m+(t.m===1?' Mitarbeiter:in':' Mitarbeiter:innen')}</small></div><button class="btn sm" onclick="event.stopPropagation();devTenant('${J(t.id)}')">Verwalten</button><button class="btn p sm" onclick="event.stopPropagation();devOpen('${J(t.id)}')">Öffnen</button></div>`}).join('')}</div>${devErrHtml()}</div>`}
function devPaint(){const h=$('devhome');if(!h.hidden){h.innerHTML=DEVT&&DEVL&&DEVL.list?devTenantHtml():devHtml();navSave()}}
async function devHome(){const keep=DEVT&&DEVT.id,keepTab=DEVT&&DEVT.tab;dataReset();useTenant(null);DEVT=null;TEAM=null;$('auth').hidden=true;$('boot').hidden=true;const h=$('devhome');h.hidden=false;DEVL=null;devPaint();
 try{const[ts,leg]=await Promise.all([rootDb.collection('autohaeuser').get(),rootDb.collection('vehicles').limit(1).get().catch(()=>null)]);
  DEVL={list:ts.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(a.name||'').localeCompare(b.name||'','de')),legacy:!!(leg&&leg.docs.length)}}
 catch(e){console.error(e);DEVL={list:[],legacy:false,err:'Kein Zugriff auf die Autohäuser. Sind die neuen Firestore-Regeln eingetragen?'}}
 const st=navPending;navPending=null;
 if(!keep&&st&&st.dev&&st.mode==='app'&&st.ten&&DEVL.list.some(x=>x.id===st.ten)){devOpen(st.ten);navApply(st);render()}
 else if(!keep&&st&&st.dev&&st.mode==='devpage'&&st.dvt&&DEVL.list.some(x=>x.id===st.dvt)){devTenant(st.dvt,st.dvTab);if(st.y)setTimeout(()=>{$('devhome').scrollTop=st.y},300)}
 else if(keep&&DEVL.list.some(x=>x.id===keep))devTenant(keep,keepTab);else devPaint();
 devErrLoad();
 const cnt=async p=>{const q=rootDb.collection(p);return q.count?(await q.count().get()).data().count:(await q.get()).size};
 for(const t of DEVL.list){try{const vs=await rootDb.collection('autohaeuser/'+t.id+'/vehicles').get();t.n=vs.docs.filter(d=>!d.data().archived).length}catch(e){t.n='?'}try{t.m=await cnt('autohaeuser/'+t.id+'/members')}catch(e){t.m=null}devPaint()}}
function devOpen(id){const t=id==='legacy'?'legacy':DEVL&&DEVL.list.find(x=>x.id===id);if(!t)return;
 useTenant(t==='legacy'?null:{id:t.id,name:t.name||t.id,domain:t.domain});$('devhome').hidden=true;S.view='dash';S.pickSite=true;enterApp()}
function devBack(){if(typeof sdDirty==='function'&&S.view==='set'&&sdDirty()&&!confirm('Ungespeicherte Änderungen in den Einstellungen verwerfen?'))return;devHome()}
const slugOf=t=>(t||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'autohaus';
const normDom=d=>(d||'').trim().toLowerCase().replace(/^.*@/,'').replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/^www\./,'');
function devEdit(id){const t=id&&DEVL.list.find(x=>x.id===id);
 modal(`<header><div style="flex:1"><h3>${t?'Autohaus bearbeiten':'Neues Autohaus'}</h3>${t?`<span class="muted">ID: <span class="mono">${E(t.id)}</span></span>`:''}</div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p class="msg" id="mDv" role="alert"></p>
 <label class="f">Name<input id="dvName" value="${E(t?t.name||'':'')}" placeholder="z. B. Autohaus Muster"></label>
 <label class="f">E-Mail-Domain der Mitarbeiter<input id="dvDom" value="${E(t?t.domain||'':'')}" placeholder="z. B. autohaus-muster.at" autocapitalize="off" spellcheck="false"></label>
 <span class="hint">Nur wer eine E-Mail-Adresse mit dieser Domain hat (z. B. vorname.nachname@autohaus-muster.at), kann sich bei diesem Autohaus registrieren und anmelden.</span>
 <b style="margin-top:6px">Kontakt</b>
 <label class="f">Name<input id="dvCName" value="${E(t&&t.contact?t.contact.name||'':'')}" placeholder="z. B. Thomas Muster"></label>
 <div class="g2"><label class="f">E-Mail<input id="dvCMail" type="email" value="${E(t&&t.contact?t.contact.email||'':'')}" placeholder="name@autohaus-muster.at"></label>
 <label class="f">Telefon<input id="dvCTel" type="tel" value="${E(t&&t.contact?t.contact.phone||'':'')}" placeholder="+43 …"></label></div>
 <b style="margin-top:6px">Abo</b>
 <div class="g2"><label class="f">Gewähltes Abo<select id="dvPlan"><option value="">– bitte wählen –</option>${PLANS.map(p=>`<option value="${p.id}" ${t&&t.plan===p.id?'selected':''}>${E(p.name)} – ${E(p.txt)}</option>`).join('')}</select></label>
 <label class="f">Abostart<input id="dvStart" type="date" value="${E(t&&t.start?t.start:ymd(new Date()))}"></label></div>
 <label class="f">Status<select id="dvStatus"><option value="active" ${!t||!t.status||t.status==='active'?'selected':''}>Aktiv – Jahresabo verlängert sich automatisch</option><option value="ending" ${t&&t.status==='ending'?'selected':''}>Gekündigt – läuft bis zum Laufzeitende</option><option value="blocked" ${t&&t.status==='blocked'?'selected':''}>Gesperrt – sofort kein Zugriff</option></select></label>
 <span class="hint">Die Testphase sperrt automatisch nach 30 Tagen. Gesperrt heißt: niemand im Autohaus kommt mehr hinein, alle Daten bleiben erhalten.</span>
 ${t?`<hr style="border:0;border-top:1px solid var(--bd);width:100%;margin:4px 0"><b>Aktivierungscode</b>${t.code?`<div class="code-big" style="font-size:26px;padding:12px">${E(fmtCode(t.code))}</div>`:'<p class="muted" style="margin:0">Noch kein Code vorhanden.</p>'}<div style="display:flex;gap:8px;flex-wrap:wrap">${t.code?`<button class="btn sm" onclick="copyCode('${J(t.code)}')">Kopieren</button>`:''}<button class="btn sm" onclick="devNewCode('${J(t.id)}')">${t.code?'Neuen Code erzeugen':'Code erzeugen'}</button></div><span class="hint">Ein neuer Code gilt nur für künftige Registrierungen – bereits freigeschaltete Mitarbeiter bleiben freigeschaltet.</span>`:`<label class="f">Erster Standort<input id="dvSite" placeholder="z. B. Salzburg"></label><span class="hint">Weitere Standorte kann das Autohaus später selbst hinzufügen.</span><p class="hint" style="margin:0">Nach dem Anlegen bekommst du den Aktivierungscode angezeigt und zusätzlich per E-Mail.</p>`}</div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="dvSave" onclick="devSave(${t?`'${J(t.id)}'`:''})">${t?'Speichern':'Anlegen'}</button></footer>`)}
async function devSave(id){const t=id&&DEVL.list.find(x=>x.id===id),name=$('dvName').value.trim(),dom=normDom($('dvDom').value),site=$('dvSite')?$('dvSite').value.trim():'',err=x=>msg('mDv',x);
 if(!name)return err('Bitte einen Namen eingeben.');
 if(!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dom))return err('Bitte eine gültige Domain eingeben, z. B. autohaus-muster.at');
 if(FREEMAIL.includes(dom))return err('@'+dom+' ist ein öffentlicher E-Mail-Anbieter – dann könnte sich jeder registrieren. Bitte die Firmen-Domain des Autohauses verwenden.');
 const other=DEVL.list.find(x=>x.domain===dom&&x.id!==id);if(other)return err('Diese Domain gehört schon zu „'+(other.name||other.id)+'“.');
 if(!t&&dom===LEGACY_DOM&&DEVL.legacy)return err('Für @'+LEGACY_DOM+' bitte „Daten übernehmen“ verwenden, damit der bestehende Bestand mitkommt.');
 const contact={name:$('dvCName').value.trim(),email:$('dvCMail').value.trim(),phone:$('dvCTel').value.trim()},plan=$('dvPlan').value,start=$('dvStart').value;
 if(contact.email&&!okMail(contact.email))return err('Bitte eine gültige Kontakt-E-Mail eingeben.');
 if(!plan)return err('Bitte ein Abo wählen.');const status=$('dvStatus').value,uD=aboUntil(plan,start,status),until=uD?firebase.firestore.Timestamp.fromDate(uD):null;if(!/^\d{4}-\d{2}-\d{2}$/.test(start))return err('Bitte den Abostart eingeben.');
 busy('dvSave',true,'Speichern …');
 try{const d=await rootDb.doc('domains/'+dom).get();if(d.exists&&d.data().tid!==id){busy('dvSave',false,t?'Speichern':'Anlegen');return err('Diese Domain ist schon einem Autohaus zugeordnet.')}
  if(t){await rootDb.doc('autohaeuser/'+id).set({name,domain:dom,contact,plan,start,status,until},{merge:true});if((t.status||'active')!==status)tLog(id,'Abo-Status: '+({active:'aktiv',ending:'gekündigt zum Laufzeitende',blocked:'gesperrt'})[status]);tLog(id,'Autohausdaten geändert (Entwickler)'+(t.plan!==plan?': Abo '+((planOf(t.plan)||{}).name||'–')+' → '+((planOf(plan)||{}).name||plan):''));
   if(t.plan!==plan){try{await rootDb.doc('autohaeuser/'+id+'/settings/upgrade').delete()}catch(e){}}await rootDb.doc('domains/'+dom).set({tid:id,name});if(t.domain&&t.domain!==dom)await rootDb.doc('domains/'+t.domain).delete();toast('Gespeichert.')}
  else{const ids=new Set(DEVL.list.map(x=>x.id));let nid=slugOf(name),k=2;while(ids.has(nid))nid=slugOf(name)+'-'+k++;
   const code=newCode();
   await rootDb.doc('autohaeuser/'+nid).set({name,domain:dom,code,contact,plan,start,status,until,created:new Date().toISOString(),by:S.acct.email});
   if(site)await rootDb.doc('autohaeuser/'+nid+'/settings/cfg').set({sites:[site]},{merge:true});
   await rootDb.doc('domains/'+dom).set({tid:nid,name});await codeMail(nid,name,dom,code);
   await devHome();devCodeModal(name,code,true);return}
  closeM();devHome()}
 catch(e){console.error(e);busy('dvSave',false,t?'Speichern':'Anlegen');err('Speichern nicht möglich ('+(e.code||e.message||e)+'). Sind die neuen Firestore-Regeln eingetragen?')}}
/* Code-E-Mail an den Entwickler: Auftrag in devmail/{id}. Verschickt wird er von der Firebase-Funktion „aktivierungscode“ (sofort)
   bzw. bis zur Umstellung auf Blaze vom stündlichen Erinnerungs-Lauf über GitHub (tools/reminder/send.mjs). */
async function codeMail(id,name,domain,code){try{await rootDb.doc('devmail/'+id).set({to:S.acct.email,name,domain,code,at:new Date().toISOString(),sent:false})}catch(e){console.warn('Code-E-Mail nicht vorgemerkt',e)}}
function copyCode(c){const t=fmtCode(c);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Code '+t+' kopiert.'),()=>toast('Code: '+t))}
function devCodeModal(name,code,fresh,note){modal(`<header><div style="flex:1"><h3>Aktivierungscode</h3><span class="muted">${E(name)}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb">${note?`<p class="msg okm" style="display:block">${E(note)}</p>`:''}<div class="code-big">${E(fmtCode(code))}</div>
 <p>Die Mitarbeiter von <b>${E(name)}</b> geben diesen Code einmalig bei der Registrierung ein.</p>
 ${fresh?`<p class="hint">Du bekommst den Code zusätzlich per E-Mail an <b>${E(S.acct.email)}</b>.</p>`:''}</div>
 <footer><button class="btn" onclick="copyCode('${J(code)}')">Kopieren</button><button class="btn p" onclick="closeM()">Fertig</button></footer>`)}
async function devNewCode(id){const t=DEVL.list.find(x=>x.id===id);if(!t)return;if(t.code&&!confirm('Neuen Code erzeugen? Der alte Code funktioniert dann für neue Registrierungen nicht mehr.'))return;
 const code=newCode();try{await rootDb.doc('autohaeuser/'+id).set({code},{merge:true});await codeMail(id,t.name||id,t.domain,code);await devHome();devCodeModal(t.name||id,code,true)}
 catch(e){console.error(e);toast('Code konnte nicht gespeichert werden ('+(e.code||e.message)+').')}}
/* Bestand vor der Aufteilung (alte Sammlungen ganz oben) in einen eigenen Autohaus-Bereich kopieren.
   Erst wenn alles kopiert ist, wird domains/{LEGACY_DOM} angelegt – das ist der Umschalter für die Mitarbeiter. */
const MIG_COLS=['vehicles','tasks','problems','log','notes','photos','settings'];
function devMigModal(){modal(`<header><div style="flex:1"><h3>Bestehende Daten übernehmen</h3><span class="muted">@${LEGACY_DOM}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p class="msg" id="mDv" role="alert"></p>
 <label class="f">Name des Autohauses<input id="dvName" value="Autohaus Reiser"></label>
 <p>Kopiert werden alle Fahrzeuge, Maßnahmen, Probleme, Notizen, Fotos, die Historie und die Einstellungen. Die alten Daten bleiben unverändert als Sicherung erhalten.</p>
 <p class="hint">Am besten dann machen, wenn gerade niemand in der App arbeitet. Wer die App offen hat, wird nach dem Umschalten automatisch neu geladen.</p>
 <p id="dvProg" class="muted" aria-live="polite"></p></div>
 <footer><button class="btn" id="dvCancel" onclick="closeM()">Abbrechen</button><button class="btn p" id="dvSave" onclick="devMigrate()">Jetzt übernehmen</button></footer>`)}
async function devMigrate(){const name=$('dvName').value.trim()||'Autohaus Reiser',prog=t=>{const p=$('dvProg');if(p)p.textContent=t};
 if(DEVL.list.some(x=>x.domain===LEGACY_DOM))return msg('mDv','Die Daten wurden bereits übernommen.');
 const ids=new Set(DEVL.list.map(x=>x.id));let id=slugOf(name),k=2;while(ids.has(id))id=slugOf(name)+'-'+k++;
 busy('dvSave',true,'Wird übernommen …');busy('dvCancel',true);modalLock=true;let n=0,fail=0,total=0;
 try{for(const c of MIG_COLS){const s=await rootDb.collection(c).get();total+=s.docs.length;
   await pool(s.docs.map(d=>async()=>{try{await rootDb.doc('autohaeuser/'+id+'/'+c+'/'+d.id).set(d.data());n++}catch(e){fail++;console.error(c,d.id,e)}prog(`${n} von ${total} Einträgen kopiert …`)}),12)}
  if(fail)throw new Error(fail+' Einträge konnten nicht kopiert werden');
  const code=newCode();
  await rootDb.doc('autohaeuser/'+id).set({name,domain:LEGACY_DOM,code,created:new Date().toISOString(),by:S.acct.email,migrated:new Date().toISOString(),copied:n});
  await rootDb.doc('domains/'+LEGACY_DOM).set({tid:id,name});await codeMail(id,name,LEGACY_DOM,code);
  modalLock=false;await devHome();devCodeModal(name,code,true,n+(n===1?' Eintrag':' Einträge')+' übernommen – „'+name+'“ arbeitet ab jetzt im eigenen Bereich. Bestehende Mitarbeiter geben den Code einmalig bei der nächsten Anmeldung ein.')}
 catch(e){console.error(e);modalLock=false;busy('dvSave',false,'Erneut versuchen');busy('dvCancel',false);msg('mDv','Übernahme abgebrochen: '+(e.message||e.code||e)+'. Es wurde noch nichts umgeschaltet – einfach erneut versuchen.')}}
/* Nach dem Anmelden: Standort wählen */
function sitePickHtml(){const L=SITES(),n=x=>RAW.veh.filter(v=>!v.archived&&siteOf(v)===x).length;
 return`<div class="sp-box">${LOGO.replace('class="mk"','class="mk" style="width:46px;height:46px"')}<h1>Standort wählen</h1><p class="muted">Hallo ${E((S.acct&&S.acct.name||'').split(' ')[0])}, an welchem Standort arbeitest du heute?</p>
 ${S.cfgOk?`<div class="sp-list">${L.map((x,i)=>`<button class="sp-btn" onclick="pickSite(${i})">${IC.pin}<b>${E(x)}</b>${S.ready.veh?`<small>${n(x)} ${n(x)===1?'Fahrzeug':'Fahrzeuge'}</small>`:''}</button>`).join('')}</div>
 ${L.length>1?`<button class="link" onclick="pickSite(-1)">Alle Standorte anzeigen</button>`:''}`:'<p class="muted">Wird geladen …</p>'}
 ${S.dev?`<button class="link sp-out" onclick="devBack()">← Zur Kundenübersicht</button>`:`<button class="link sp-out" onclick="logout()">Abmelden</button>`}</div>`}
function pickSite(i){S.pickSite=false;$('sitepick').hidden=true;$('sitepick').innerHTML='';S.view='dash';setSite(i<0?'*':SITES()[i],true)}
function profileModal(){const a=S.acct;modal(`<header><div class="av" style="width:44px;height:44px;font-size:16px">${E(initials(a.name))}</div><div style="flex:1"><h3>${E(a.name)}</h3><span class="muted">${E(a.email)}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p class="msg" id="mP" role="alert"></p>
 <label class="f">Anzeigename<input id="pName" value="${E(a.name)}"></label>
 <div><button class="btn sm" onclick="saveName()">Namen speichern</button></div>
 <hr style="border:0;border-top:1px solid var(--bd);width:100%;margin:4px 0">
 <h3 style="font-size:16px">Passwort ändern oder Konto löschen</h3>
 <div class="fg"><label class="f full">Aktuelles Passwort<input id="pOld" type="password" autocomplete="current-password"></label><label class="f">Neues Passwort<input id="pNew" type="password" autocomplete="new-password"></label><label class="f">Wiederholen<input id="pNew2" type="password" autocomplete="new-password"></label></div>
 <div><button class="btn sm" onclick="changePw()">Passwort ändern</button></div></div>
 <footer style="justify-content:space-between"><button class="btn d" id="delBtn" onclick="delAcct(this)">Konto löschen</button><button class="btn p" onclick="logout()">${IC.out} Abmelden</button></footer>`)}
async function reauth(){const pw=$('pOld').value;if(!pw)throw{code:'need-pw'};const u=auth.currentUser;await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,pw))}
async function saveName(){const n=nameRein($('pName').value);if(!n)return msg('mP','Bitte einen Namen eingeben.');if(!nameOk(n))return msg('mP',NAME_NO);try{await auth.currentUser.updateProfile({displayName:n});S.acct.name=n;$('pName').value=n;msg('mP','Name gespeichert.',1);renderNav()}catch(e){msg('mP',errText(e))}}
async function changePw(){const n=$('pNew').value,n2=$('pNew2').value;if(!pwOk(n))return msg('mP','Das neue Passwort braucht mindestens 8 Zeichen, mit Buchstaben und Ziffern.');if(n!==n2)return msg('mP','Die neuen Passwörter stimmen nicht überein.');
 try{await reauth();await auth.currentUser.updatePassword(n);['pOld','pNew','pNew2'].forEach(i=>$(i).value='');msg('mP','Passwort geändert.',1)}catch(e){msg('mP',e.code==='need-pw'?'Bitte das aktuelle Passwort eingeben.':errText(e))}}
/* Konto löschen: zuerst, was im Autohaus auf die Person läuft (Erinnerungs-Mails, Einladung, Eintrag in der Mitarbeiterliste), dann das Konto.
   Umgekehrt ginge es nicht, ohne Konto hat die App keine Rechte mehr. Lehnt der Server einen Teil ab, wird das Konto trotzdem gelöscht,
   der Admin sieht den Eintrag dann noch und kann ihn entfernen. Gewartet wird auf den Server, weil danach der Speicher des Geräts geleert wird. */
async function acctRest(u){if(!TEN||S.dev)return;const mail=(u.email||'').toLowerCase(),
 weg=async(was,f)=>{let t;try{await Promise.race([f(),new Promise((_,no)=>{t=setTimeout(()=>no(new Error('keine Antwort')),8000)})])}catch(e){console.warn(was+' nicht entfernt',(e&&e.code)||e)}clearTimeout(t)};
 if(S.rem&&S.rem.r&&S.rem.r[u.uid])await weg('Erinnerung',async()=>{await db.doc('settings/reminders').set({r:{[u.uid]:firebase.firestore.FieldValue.delete()}},{merge:true});await rootDb.waitForPendingWrites()});
 await weg('Einladung',async()=>{const d=rootDb.doc('invites/'+mail),s=await d.get();if(s.exists&&s.data().tid===TEN.id)await d.delete()});
 selbstWeg=true;await weg('Mitarbeitereintrag',()=>memRef(TEN,u.uid).delete())}
async function delAcct(b){if(b.disabled)return;if(!b.dataset.c){b.dataset.c=1;b.textContent='Wirklich löschen? Nochmal klicken';msg('mP','Zum Löschen bitte oben das aktuelle Passwort eingeben und nochmal auf den Knopf klicken. Du verschwindest damit auch aus der Mitarbeiterliste und bekommst keine Erinnerungen mehr.'+(S.role==='admin'?' Du bist Admin: Gibt es keinen zweiten, kann danach niemand mehr Mitarbeiter verwalten.':''));return}
 b.disabled=true;
 try{await reauth();wipeOut=true;await acctRest(auth.currentUser);kontoWeg=true;await auth.currentUser.delete()}catch(e){wipeOut=kontoWeg=false;b.disabled=false;msg('mP',e.code==='need-pw'?'Bitte das aktuelle Passwort eingeben.':errText(e))}}

