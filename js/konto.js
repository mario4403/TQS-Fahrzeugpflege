/* konto.js – Anmeldung, Autohäuser (Mandanten), Demo, Sitzung, Abos, Fehlerberichte, Auswertung, Ersteinrichtung, Fahrzeuglimit */
/* ---------- Konto (Firebase Authentication) ---------- */
const LEGACY_DOM='autohaus-reiser.at'; /* Domain des ersten Autohauses (Bestand vor der Aufteilung in Autohäuser) */
/* Logo: Siegel mit 12 Monatssegmenten (Prüfintervall), ein Segment gelocht, Haken */
const LOGO='<svg class="mk" viewBox="0 0 120 120" role="img" aria-label="Fahrzeugpflege"><rect width="120" height="120" rx="27" fill="#0c6fa4"/><g transform="translate(13.2 13.2) scale(.78)"><path d="M48.96 7.14A54 54 0 0 1 71.04 7.14L68.18 20.85A40 40 0 0 0 51.82 20.85Z" fill="#ffffff"/><path d="M76.87 8.70A54 54 0 0 1 95.99 19.74L86.66 30.18A40 40 0 0 0 72.49 22.00Z" fill="#ffffff"/><path d="M100.26 24.01A54 54 0 0 1 111.30 43.13L98.00 47.51A40 40 0 0 0 89.82 33.34Z" fill="#f2a93b"/><path d="M112.86 48.96A54 54 0 0 1 112.86 71.04L99.15 68.18A40 40 0 0 0 99.15 51.82Z" fill="#ffffff"/><path d="M111.30 76.87A54 54 0 0 1 100.26 95.99L89.82 86.66A40 40 0 0 0 98.00 72.49Z" fill="#ffffff"/><path d="M95.99 100.26A54 54 0 0 1 76.87 111.30L72.49 98.00A40 40 0 0 0 86.66 89.82Z" fill="#ffffff"/><path d="M71.04 112.86A54 54 0 0 1 48.96 112.86L51.82 99.15A40 40 0 0 0 68.18 99.15Z" fill="#ffffff"/><path d="M43.13 111.30A54 54 0 0 1 24.01 100.26L33.34 89.82A40 40 0 0 0 47.51 98.00Z" fill="#ffffff"/><path d="M19.74 95.99A54 54 0 0 1 8.70 76.87L22.00 72.49A40 40 0 0 0 30.18 86.66Z" fill="#ffffff"/><path d="M7.14 71.04A54 54 0 0 1 7.14 48.96L20.85 51.82A40 40 0 0 0 20.85 68.18Z" fill="#ffffff"/><path d="M8.70 43.13A54 54 0 0 1 19.74 24.01L30.18 33.34A40 40 0 0 0 22.00 47.51Z" fill="#ffffff"/><path d="M24.01 19.74A54 54 0 0 1 43.13 8.70L47.51 22.00A40 40 0 0 0 33.34 30.18Z" fill="#ffffff"/><circle cx="60" cy="60" r="33" fill="#ffffff"/><path d="M45.5 61l9.5 9.5 20-21" fill="none" stroke="#0c6fa4" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
/* ---------- Autohäuser (Mandanten) ----------
   Jedes Autohaus hat einen eigenen Bereich in der Datenbank: autohaeuser/{id}/vehicles, …/tasks, …/settings usw.
   Zu welchem Autohaus eine E-Mail gehört, steht in domains/{domain} → {tid,name}.
   Der Entwickler-Zugang wird nur über einen Hash erkannt (die Adresse steht nicht im Code).
   Abgesichert wird das Ganze durch die Firestore-Regeln (firestore.rules), nicht durch diesen Code. */
const DEV_H='0dee6b94f15dfdbabe98d92b8fe7d78687859720e6af831b7a6dfab33c8d129d';
let rootDb=null,TEN=null;
const domOf=e=>((e||'').trim().toLowerCase().split('@')[1]||'');
async function sha256(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function isDevMail(e){try{return(await sha256((e||'').trim().toLowerCase()))===DEV_H}catch(x){return false}}
/* 'dev' = Entwickler · {id,name,domain} = Autohaus · 'legacy' = erstes Autohaus, Daten noch nicht übernommen · null = kein Firmenkonto */
/* Kam keine Antwort vom Server (kein Netz, sehr langsames Netz), heißt es nicht „kein Firmenkonto“, sondern „keine Verbindung“ */
let tenNet=false;const noTen=()=>tenNet?'Keine Verbindung zum Server. Bitte Internet prüfen und erneut versuchen.':NOT_COMPANY;
async function tenantOf(e){tenNet=false;if(await isDevMail(e))return'dev';const d=domOf(e);if(!d||!rootDb)return null;const key='tqsTen:'+d;
 /* Vom Admin hinzugefügte Adresse (auch fremde Domain): invites/{email} → {tid,name} – hat Vorrang vor der Domain */
 const mail=(e||'').trim().toLowerCase(),ik='tqsInv:'+mail,dP=rootDb.doc('domains/'+d).get();dP.catch(()=>{}); /* beide Fragen gleichzeitig stellen */
 try{const iv=await rootDb.doc('invites/'+mail).get();if(iv.exists&&iv.data().tid){const t={id:iv.data().tid,name:iv.data().name||'',domain:d,invited:true};
  /* Gehört die Domain einem anderen Autohaus, zieht die Einladung nicht von selbst (siehe homeTenant) */
  const dm=await dP;if(dm.exists&&dm.data().tid&&dm.data().tid!==t.id)t.home={id:dm.data().tid,name:dm.data().name||'',domain:d};try{localStorage.setItem(ik,JSON.stringify(t))}catch(x){}return t}try{localStorage.removeItem(ik)}catch(x){}}
 catch(err){let t=null;try{t=JSON.parse(localStorage.getItem(ik)||'null')}catch(x){}if(t)return t}
 try{const s=await dP;
  if(s.exists&&s.data().tid){const t={id:s.data().tid,name:s.data().name||'',domain:d};try{localStorage.setItem(key,JSON.stringify(t))}catch(x){}return t}
  try{localStorage.removeItem(key)}catch(x){}return d===LEGACY_DOM?'legacy':null}
 catch(err){console.warn('Autohaus nicht ermittelbar',err);tenNet=!err||err.code!=='permission-denied';let t=null;try{t=JSON.parse(localStorage.getItem(key)||'null')}catch(x){}return t||(d===LEGACY_DOM?'legacy':null)}}
/* Einladungen können von jedem Autohaus-Admin kommen. Ohne diese Prüfung könnte ein Autohaus Mitarbeiter eines anderen zu sich umleiten:
   Sie würden beim nächsten Anmelden dort Mitglied und trügen ihre Daten im fremden Bereich ein. Wer dort schon Mitglied ist, bleibt es. */
async function homeTenant(u,t){if(!t||!t.home)return t;try{const s=await memRef(t,u.uid).get();return s.exists?t:t.home}catch(e){return e&&e.code==='permission-denied'?t.home:t}}
/* Datenbank-Zugriff auf den Bereich eines Autohauses: db.collection('vehicles') → autohaeuser/{id}/vehicles */
function scopedDb(base,pre){const w={collection:n=>base.collection(pre+'/'+n),doc:p=>base.doc(pre+'/'+p),batch:()=>base.batch(),__pre:pre};
 ['enablePersistence','enableNetwork','disableNetwork','waitForPendingWrites','terminate','clearPersistence'].forEach(m=>w[m]=(...a)=>base[m](...a));return w}
function useTenant(t){TEN=t&&typeof t==='object'?t:null;db=TEN?scopedDb(rootDb,'autohaeuser/'+TEN.id):rootDb}
/* Aktivierungscode je Autohaus: 6 Zeichen ohne verwechselbare (0/O, 1/I/L) */
const CODE_AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode(){const a=new Uint32Array(6);crypto.getRandomValues(a);return[...a].map(x=>CODE_AB[x%CODE_AB.length]).join('')}
const normCode=c=>(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fmtCode=c=>c?c.slice(0,3)+'-'+c.slice(3):'';
const memRef=(t,uid)=>rootDb.doc('autohaeuser/'+t.id+'/members/'+uid);
const NOT_COMPANY='Kein Firmenkonto! Für diese E-Mail-Adresse ist kein Autohaus freigeschaltet.';
const okMail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const pwOk=p=>p.length>=8&&/[A-Za-zÄÖÜäöüß]/.test(p)&&/\d/.test(p);
function pwScore(p){let s=0;if(p.length>=8)s++;if(p.length>=12)s++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))s++;if(/\d/.test(p)&&/[^A-Za-z0-9]/.test(p))s++;return p?Math.max(1,s):0}
function msg(id,t,ok){const m=$(id);if(!m)return;m.textContent=t||'';m.className='msg '+(ok?'okm':'err')}
function authTab(t){$('fLogin').hidden=t!=='login';$('fReg').hidden=t!=='reg';$('fReset').hidden=t!=='reset';$('tbL').classList.toggle('on',t!=='reg');$('tbR').classList.toggle('on',t==='reg');['mLogin','mReg','mReset'].forEach(i=>msg(i,''))}
function togglePw(id,b){const i=$(id);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?'Zeigen':'Verbergen'}
function busy(id,on,txt){const b=$(id);if(!b)return;b.disabled=on;if(txt)b.textContent=txt}
const ERR={'auth/invalid-credential':'E-Mail oder Passwort ist falsch.','auth/wrong-password':'E-Mail oder Passwort ist falsch.','auth/user-not-found':'E-Mail oder Passwort ist falsch.','auth/invalid-email':'Bitte eine gültige E-Mail-Adresse eingeben.','auth/email-already-in-use':'Für diese E-Mail gibt es bereits ein Konto. Bitte melde dich an.','auth/weak-password':'Das Passwort ist zu schwach. Mindestens 8 Zeichen, mit Buchstaben und Ziffern.','auth/too-many-requests':'Zu viele Versuche. Bitte warte ein paar Minuten und versuche es dann erneut.','auth/network-request-failed':'Keine Internetverbindung. Bitte prüfen und erneut versuchen.','auth/requires-recent-login':'Aus Sicherheitsgründen bitte ab- und wieder anmelden, dann erneut versuchen.','auth/user-disabled':'Dieses Konto wurde deaktiviert.','auth/operation-not-allowed':'Die Anmeldung mit E-Mail und Passwort ist in Firebase noch nicht aktiviert.','auth/unauthorized-domain':'Diese Webadresse ist in Firebase noch nicht freigegeben (Authentication → Einstellungen → Autorisierte Domains).'};
ERR['tqs/code']='Der Aktivierungscode stimmt nicht. Bitte bei deinem Autohaus nachfragen.';
ERR['tqs/blocked']='Diese E-Mail-Adresse wurde vom Autohaus gesperrt. Bitte wende dich an den Admin deines Autohauses.';
const errText=e=>ERR[e&&e.code]||('Das hat nicht geklappt'+(e&&e.code?' ('+e.code+')':'')+'. Bitte erneut versuchen.');
let holdAuth=false;

$('rPw').addEventListener('input',e=>{const s=pwScore(e.target.value),col=['var(--ba)','var(--ba)','var(--wa)','var(--ok)','var(--ok)'];[...$('rMeter').children].forEach((i,k)=>i.style.background=k<s?col[s]:'');$('rPwHint').textContent=e.target.value?(['','Sehr schwach','Schwach','Gut','Stark'][s]+(pwOk(e.target.value)?'':' · mindestens 8 Zeichen, Buchstaben und Ziffern')):'Mindestens 8 Zeichen, mit Buchstaben und Ziffern.'});
$('rEmail').addEventListener('blur',async e=>{const v=e.target.value.trim();if(v&&okMail(v)&&!$('rBtn').disabled&&!(await tenantOf(v))&&!$('rBtn').disabled)msg('mReg',noTen())});

/* Namen: Buchstaben (auch ä, ß, Đ …) und Ziffern, zwischen zwei Teilen ein Leerzeichen oder Bindestrich („Anna Müller-Huber“).
   In so einen Namen passt kein Programmcode. Die Firestore-Regeln prüfen es ein zweites Mal (okName). */
const NAME_NO='Im Namen sind nur Buchstaben und Ziffern erlaubt, dazwischen Leerzeichen oder Bindestrich, z. B. Anna Müller-Huber.';
const nameRein=s=>String(s||'').normalize('NFC').replace(/[\u2010-\u2015]/g,'-').replace(/\s*-[\s-]*/g,'-').replace(/\s+/g,' ').trim();
const nameOk=s=>s.length<=80&&/^[\p{L}\p{M}\p{N}]+(?:[ -][\p{L}\p{M}\p{N}]+)*$/u.test(s);
/* Namen von früher oder an der App vorbei geändert: was nicht erlaubt ist, fällt weg */
const nameFrei=s=>nameRein(nameRein(s).replace(/['’`´]/g,'').replace(/[^\p{L}\p{M}\p{N} -]+/gu,' ')).slice(0,80).replace(/^[ -]+|[ -]+$/g,'');
const kontoName=u=>nameFrei(u.displayName)||nameFrei((u.email||'').split('@')[0])||'Mitarbeiter';
/* Der Knopf ist ab dem ersten Tippen gesperrt, auch während die Domain nachgeschlagen wird. Sonst startet ein Doppeltippen zwei Anmeldungen. */
$('fReg').addEventListener('submit',async e=>{e.preventDefault();if($('rBtn').disabled)return;msg('mReg','');const stop=t=>{busy('rBtn',false,'Registrieren');msg('mReg',t)};
 const first=nameRein($('rFirst').value),last=nameRein($('rLast').value),email=$('rEmail').value.trim().toLowerCase(),pw=$('rPw').value,pw2=$('rPw2').value;
 if(!first||!last)return msg('mReg','Bitte Vor- und Nachnamen eingeben.');
 if(!nameOk(first)||!nameOk(last))return msg('mReg',NAME_NO);
 if(!okMail(email))return msg('mReg','Bitte eine gültige E-Mail-Adresse eingeben.');
 busy('rBtn',true,'Wird geprüft …');let ten=await tenantOf(email);if(!ten)return stop(noTen());if(ten.home)ten=ten.home;
 const code=normCode($('rCode').value);if(typeof ten==='object'&&!ten.invited&&code.length<6)return stop('Bitte den Aktivierungscode deines Autohauses eingeben (6 Zeichen).');
 if(!pwOk(pw))return stop('Das Passwort braucht mindestens 8 Zeichen, mit Buchstaben und Ziffern.');
 if(pw!==pw2)return stop('Die Passwörter stimmen nicht überein.');
 if(!$('rAgree').checked)return stop('Bitte bestätige die dienstliche Nutzung.');
 busy('rBtn',true,'Konto wird erstellt …');holdAuth=true;
 try{const c=await auth.createUserWithEmailAndPassword(email,pw);await c.user.updateProfile({displayName:first+' '+last});
  if(typeof ten==='object'){try{await memRef(ten,c.user.uid).set({...(ten.invited?{}:{code}),email,name:first+' '+last,at:new Date().toISOString(),role:'member'})}
   catch(x){console.warn('Aktivierung abgelehnt',x);let why=x&&x.code==='permission-denied'?'tqs/code':(x&&x.code);
    try{const b=await rootDb.doc('autohaeuser/'+ten.id+'/blocked/'+email).get();if(b.exists)why='tqs/blocked'}catch(y){}
    try{await c.user.delete()}catch(y){}throw{code:why}}}
  await c.user.sendEmailVerification();await auth.signOut();
  $('fReg').reset();authTab('login');$('lEmail').value=email;msg('mLogin','Fast geschafft! Wir haben dir eine Bestätigungs-E-Mail an '+email+' geschickt. Klicke auf den Link darin und melde dich dann hier an.',1)}
 catch(err){msg('mReg',errText(err))}
 finally{holdAuth=false;busy('rBtn',false,'Registrieren')}});

$('fLogin').addEventListener('submit',async e=>{e.preventDefault();if($('lBtn').disabled)return;msg('mLogin','');
 const email=$('lEmail').value.trim().toLowerCase(),pw=$('lPw').value;
 if(!okMail(email))return msg('mLogin','Bitte eine gültige E-Mail-Adresse eingeben.');
 if(!pw)return msg('mLogin','Bitte das Passwort eingeben.');
 busy('lBtn',true,'Anmelden …');const ten=await tenantOf(email);busy('lBtn',false,'Anmelden');
 if(!ten)return msg('mLogin',noTen());
 busy('lBtn',true,'Anmelden …');holdAuth=true;
 try{await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  const c=await auth.signInWithEmailAndPassword(email,pw);
  if(!c.user.emailVerified){try{await c.user.sendEmailVerification()}catch(x){}await auth.signOut();msg('mLogin','Bitte bestätige zuerst deine E-Mail-Adresse. Wir haben dir den Bestätigungslink erneut geschickt (auch im Spam-Ordner nachsehen).');return}
  $('lPw').value='';holdAuth=false;actNow(true);S.pickSite=true;signedIn(c.user,ten)}
 catch(err){msg('mLogin',errText(err))}
 finally{holdAuth=false;busy('lBtn',false,'Anmelden')}});

$('fReset').addEventListener('submit',async e=>{e.preventDefault();if($('xBtn').disabled)return;msg('mReset','');
 const email=$('xEmail').value.trim().toLowerCase();
 if(!okMail(email))return msg('mReset','Bitte eine gültige E-Mail-Adresse eingeben.');
 busy('xBtn',true,'Wird gesendet …');
 try{if(!(await tenantOf(email)))return msg('mReset',noTen());
  await auth.sendPasswordResetEmail(email);msg('mReset','Falls zu '+email+' ein Konto existiert, ist der Link zum Zurücksetzen jetzt unterwegs. Bitte Postfach prüfen.',1)}
 catch(err){msg('mReset',err.code==='auth/user-not-found'?'Falls zu dieser E-Mail ein Konto existiert, ist der Link jetzt unterwegs.':errText(err))}
 finally{busy('xBtn',false,'Link senden')}});

/* Erster Buchstabe der ersten zwei Wörter. Zeichen davor (Emoji, Klammern) zählen nicht, ein Emoji wird nie in der Mitte zerschnitten. */
const initials=n=>{const w=String(n||'').trim().split(/\s+/);return w.map(x=>(x.match(/[\p{L}\p{N}]/u)||[''])[0]).filter(Boolean).slice(0,2).join('').toUpperCase()||Array.from(w[0]||'?')[0]};
/* Abmelden: Der auf diesem Gerät gespeicherte Datenstand (Offline-Speicher) wird danach gelöscht – außer es warten noch
   eigene Änderungen auf die Übertragung, die sonst verloren gingen. */
let wipeOut=false,kontoWeg=false,selbstWeg=false;
async function logout(){if(DEMO)return endDemo();
 try{await Promise.race([rootDb.waitForPendingWrites(),new Promise((_,no)=>setTimeout(()=>no(new Error('pending')),4000))]);wipeOut=true}catch(e){wipeOut=false}
 return auth.signOut()}
async function wipeLocal(txt,ok){try{sessionStorage.setItem('fzOut',JSON.stringify({t:txt,ok}))}catch(e){}
 try{for(const k of Object.keys(localStorage))if(/^tqs(Ten|Inv|Mem|Go):/.test(k))localStorage.removeItem(k)}catch(e){}
 try{await rootDb.terminate();await rootDb.clearPersistence()}catch(e){console.warn('Offline-Speicher nicht gelöscht',e&&e.code)}
 location.reload()}
/* Hinweis nach dem Neuladen wieder anzeigen */
function outMsg(){try{const o=JSON.parse(sessionStorage.getItem('fzOut')||'null');sessionStorage.removeItem('fzOut');if(o&&o.t){authTab('login');msg('mLogin',String(o.t),o.ok)}}catch(e){}}
/* ---------- Demo-Version ----------
   Läuft komplett mit einer lokalen Datenbank im Browser-Speicher: keine Verbindung zu Firebase,
   kein Zugriff auf echte Autohäuser, Standorte oder Fahrzeuge. Beim Beenden/Neuladen ist alles weg. */
let DEMO=false;
function localDb(){const st=new Map(),subs=new Set(),meta={fromCache:false,hasPendingWrites:false},cl=o=>o==null?o:JSON.parse(JSON.stringify(o));
 const gid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);let qt=0;const queue=()=>{clearTimeout(qt);qt=setTimeout(()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}}),0)};
 const mg=(a,b)=>{const o={...(a||{})};for(const k in b){const v=b[k];o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])?mg(o[k],v):v}return o};
 const sd=p=>({id:p.split('/').pop(),exists:st.has(p),data:()=>cl(st.get(p)),metadata:meta});
 const doc=p=>({id:p.split('/').pop(),path:p,get:async()=>sd(p),
  set:async(d,o)=>{st.set(p,o&&o.merge?mg(st.get(p),cl(d)):cl(d));queue()},
  update:async d=>{if(!st.has(p))throw Object.assign(new Error('not-found'),{code:'not-found'});const o=cl(st.get(p));
   for(const [k,v] of Object.entries(d)){const ks=k.split('.');let t=o;ks.slice(0,-1).forEach(x=>{if(!t[x]||typeof t[x]!=='object')t[x]={};t=t[x]});t[ks[ks.length-1]]=cl(v)}st.set(p,o);queue()},
  delete:async()=>{st.delete(p);queue()},
  onSnapshot:(a,b)=>{const f=typeof a==='function'?a:b,g=()=>f(sd(p));subs.add(g);setTimeout(g);return()=>subs.delete(g)}});
 const list=(c,w)=>[...st.keys()].filter(k=>k.startsWith(c+'/')&&k.split('/').length===2&&w.every(([f,v])=>(st.get(k)||{})[f]===v)).map(sd);
 const qy=(c,w)=>({where:(f,o,v)=>qy(c,[...w,[f,v]]),get:async()=>({docs:list(c,w)}),
  onSnapshot:(a,b)=>{const f=typeof a==='function'?a:b,g=()=>f({docs:list(c,w),metadata:meta,docChanges:()=>[{}]});subs.add(g);setTimeout(g);return()=>subs.delete(g)}});
 const col=c=>({...qy(c,[]),doc:id=>doc(c+'/'+(id||gid())),add:async d=>{const r=doc(c+'/'+gid());await r.set(d);return r}});
 const batch=()=>{const L=[],w={commit:async()=>{for(const f of L)await f()}};for(const m of['set','update','delete'])w[m]=(r,...a)=>{L.push(()=>r[m](...a));return w};return w};
 const ok=async()=>{};return{doc,collection:col,batch,enablePersistence:ok,enableNetwork:ok,disableNetwork:ok,waitForPendingWrites:ok,terminate:ok,clearPersistence:ok,__local:1}}
const DEMO_SITE='Demo-Standort';
async function startDemo(){if(S.acct)return;DEMO=true;db=localDb();await db.doc('settings/cfg').set({sites:[DEMO_SITE]});
 S.acct={email:'demo@beispiel.at',uid:'demo',name:'Demo'};S.site=DEMO_SITE;S.view='dash';S.pickSite=false;document.body.classList.add('demo');
 enterApp();setTimeout(()=>toast('Demo-Version gestartet – nichts davon wird gespeichert.'),400)}
function endDemo(){DEMO=false;try{sessionStorage.setItem('tqsDemoEnd','1')}catch(e){}location.reload()}
const demoBar=()=>DEMO?`<div class="demobar">${IC.info||''}<span><b>Demo-Version</b> – alle Funktionen zum Ausprobieren, max. 1 Fahrzeug. Nichts wird gespeichert.</span><button class="btn sm p" onclick="endDemo()">Zur Anmeldung / Registrierung</button></div>`:'';
/* Demo: nur 1 Fahrzeug */
function demoFull(){if(!DEMO||RAW.veh.length<1)return false;
 modal(`<header><div style="flex:1"><h3>Demo: nur 1 Fahrzeug</h3></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p>In der Demo-Version kann nur <b>ein Fahrzeug</b> angelegt werden. Bitte melde dich an oder registriere dich, um weitere Fahrzeuge hinzuzufügen.</p></div>
 <footer><button class="btn" onclick="closeM()">Weiter testen</button><button class="btn p" onclick="endDemo()">Anmelden / Registrieren</button></footer>`);return true}
/* Beispielfahrzeug mit zufälligen Daten, Eingang immer heute */
const DEMO_CARS=[['Volkswagen','Golf','Life 1.5 eTSI','kompakt','WVW','CD'],['Volkswagen','Tiguan','Elegance 2.0 TDI','suv','WVG','CT'],['Volkswagen','ID.4','Pro 77 kWh','suv','WVG','E2','ev'],
 ['Volkswagen','Passat Variant','Business 2.0 TDI','kombi','WVW','CJ'],['Škoda','Octavia Combi','Style 2.0 TDI','kombi','TMB','NX'],['Škoda','Enyaq','85','suv','TMB','E1','ev'],['Škoda','Fabia','Selection 1.0 TSI','kompakt','TMB','PJ'],
 ['Seat','Ibiza','FR 1.0 TSI','kompakt','VSS','KJ'],['Seat','Ateca','Xperience 1.5 TSI','suv','VSS','KH'],['Cupra','Formentor','VZ e-Hybrid','suv','VSS','KM','hyb'],['Cupra','Born','e-Boost 79 kWh','kompakt','VSS','K1','ev'],
 ['Audi','A4 Avant','40 TDI quattro','kombi','WAU','F4'],['Audi','Q4 e-tron','45 quattro','suv','WAU','FZ','ev'],['VW Nutzfahrzeuge','Caddy','Life 2.0 TDI','van','WV2','SK'],['VW Nutzfahrzeuge','Multivan','Style eHybrid','van','WV2','ST','hyb']];
function demoSample(){if(!DEMO||demoFull())return;const r=a=>a[Math.floor(Math.random()*a.length)],c=r(DEMO_CARS),y=new Date().getFullYear();
 const fin=(c[4]+'ZZZ'+c[5]+'Z'+VYC[(y-2010+30)%30]+r(['W','X','R','K','N','P'])+String(Math.floor(Math.random()*1e6)).padStart(6,'0')).toUpperCase();
 const set=(id,v)=>{const e=$(id);if(e){e.value=v}};set('vf',fin);brandSet(c[0]);modelSet(c[1]);set('vv',c[2]);set('vbody',c[3]);set('vcol',r(COLORS)[0]);set('vd',TD());set('vbj',String(y-Math.floor(Math.random()*2)));
 set('vkm',String(Math.round(Math.random()*30)*500));set('vsp',`Reihe ${r(['A','B','C','D'])} · ${1+Math.floor(Math.random()*30)}`);set('vl',r(['Hof','Halle 1','Halle 2','Schauraum']));
 if($('c3'))$('c3').checked=c[6]==='hyb';if($('c4'))$('c4').checked=c[6]==='ev';saveVeh('')}
/* ---------- Sitzung: 4 Stunden ohne Nutzung → automatisch abmelden (auch wenn die App geschlossen oder minimiert war) ---------- */
const SESS=4*3600e3;let actW=0,autoOut=false;
function actNow(force){if(DEMO)return;const t=Date.now();if(!force&&t-actW<30e3)return;actW=t;try{localStorage.setItem('tqsAct',String(t))}catch(e){}}
function actAge(){let t=0;try{t=+localStorage.getItem('tqsAct')||0}catch(e){}return Date.now()-t}
function sessCheck(){if(DEMO||autoOut)return;if(S.acct&&actAge()>SESS){autoOut=true;logout()}}
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>{if(S.acct&&!document.hidden)actNow()},{passive:true,capture:true}));
setInterval(sessCheck,30e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sessCheck()});
/* ---------- Abos (Platzhalter – Namen, Grenzen und Laufzeiten hier anpassen) ---------- */
const PLANS=[{id:'test',name:'Testphase',limit:25,days:30,txt:'30 Tage kostenlos · bis 25 Fahrzeuge'},
 {id:'start',name:'Start',limit:50,months:12,txt:'bis 50 Fahrzeuge · jährlich'},
 {id:'business',name:'Business',limit:150,months:12,txt:'bis 150 Fahrzeuge · jährlich'},
 {id:'premium',name:'Premium',limit:null,months:12,txt:'unbegrenzt · jährlich'}];
const planOf=id=>PLANS.find(p=>p.id===id)||null;
const dAT=v=>{if(!v)return'–';const d=new Date(v.length===10?v+'T12:00:00':v);return isNaN(d)?'–':d.toLocaleDateString('de-AT',{day:'2-digit',month:'2-digit',year:'numeric'})};
const dtAT=v=>{const d=new Date(v);return isNaN(d)?'–':d.toLocaleString('de-AT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})};
/* Laufzeit: Testphase endet nach X Tagen; Jahresabos verlängern sich – nächste Verlängerung nach heute */
function planTerm(t){const p=planOf(t.plan);if(!p||!t.start)return null;const st=new Date(t.start+'T12:00:00'),now=new Date();
 if(p.days){const end=new Date(st);end.setDate(end.getDate()+p.days);const left=Math.ceil((end-now)/864e5);return{end,label:'Endet am',left,over:left<0}}
 const nx=new Date(st);while(nx<=now)nx.setMonth(nx.getMonth()+p.months);return{end:nx,label:'Nächste Verlängerung',left:Math.ceil((nx-now)/864e5),over:false}}
/* Zugang laut Abo: status 'active' | 'ending' (gekündigt zum Laufzeitende) | 'blocked' (sofort gesperrt);
   until = Zeitpunkt, ab dem gesperrt ist (Testphase: Start + 30 Tage; gekündigt: Laufzeitende). Jahresabos ohne until verlängern sich. */
const untilOf=d=>{const u=d&&d.until;if(!u)return null;const x=u.toDate?u.toDate():new Date(u.seconds?u.seconds*1000:u);return isNaN(x)?null:x};
const tenExpired=d=>!!d&&(d.status==='blocked'||(!!untilOf(d)&&untilOf(d)<=new Date()));
function aboUntil(plan,start,status){const p=planOf(plan);if(status==='blocked')return new Date();if(!p||!start)return null;
 if(p.days){const e=new Date(start+'T00:00:00');e.setDate(e.getDate()+p.days);return e}
 if(status==='ending'){const t=planTerm({plan,start});return t?new Date(t.end.getFullYear(),t.end.getMonth(),t.end.getDate()):null}return null}
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

/* Einstellungen des Autohauses (Pflegeplan, Grenzwerte, Standorte, Marken, Fahrzeug-Vorgaben) ändern nur Admins.
   Ohne Rollen (Demo, alter Bestand) dürfen alle. Persönliches (Anzeige, eigene Erinnerungen) darf jeder. */
const canCfg=()=>!TEN||S.dev||S.role==='admin';
const needAdmin=()=>{if(canCfg())return false;toast('Nur Admins können die Einstellungen des Autohauses ändern.');return true};
/* Admins sehen 14 Tage vor dem Ende einen Hinweis */
const aboBar=()=>{if(!TEN||!S.ten||S.dev||S.role!=='admin')return'';const u=untilOf(S.ten);if(!u)return'';const left=Math.ceil((u-new Date())/864e5);if(left>14||left<0)return'';
 const p=planOf(S.ten.plan),trial=p&&p.days;return`<div class="demobar devbar">${IC.warn||''}<span><b>${trial?'Testphase':'Abo'} endet ${left<=1?'morgen':'in '+left+' Tagen'}</b> (${dAT(ymd(u))}). Danach ist die App für alle gesperrt, die Daten bleiben erhalten.</span>${S.upg?'<span class="dv-pill">angefragt</span>':`<button class="btn sm" onclick="askUpgrade('${trial?'start':(p?p.id:'start')}')">${trial?'Abo abschließen':'Verlängerung anfragen'}</button>`}</div>`};

/* ---------- Fehlerberichte an den Entwickler ----------
   Unbehandelte Fehler im Browser landen in errors/{id} (nur angemeldet, höchstens 8 pro Sitzung, gleiche Meldung nur einmal).
   Der Entwickler sieht sie in der Kundenübersicht. */
let ERRN=0;const ERRK=new Set();
const ERR_IGN=/ResizeObserver loop|^Script error\.?$|Failed to fetch|NetworkError|Load failed|client is offline|unavailable|AbortError|The operation was aborted|QuotaExceeded|Extension context|chrome-extension:|moz-extension:/i;
function errReport(m,stk,src){try{
 const u=auth&&auth.currentUser;m=String(m||'Unbekannter Fehler').slice(0,400);stk=String(stk||'').slice(0,2000);src=String(src||'').slice(0,200);
 if(!u||DEMO||!rootDb||ERRN>=8||ERR_IGN.test(m)||ERR_IGN.test(src))return;const k=m+'|'+src;if(ERRK.has(k))return;ERRK.add(k);ERRN++;
 rootDb.collection('errors').add({msg:m,stack:stk,src,url:(location.pathname+location.hash).slice(0,200),ua:navigator.userAgent.slice(0,200),ver:APPV,
  tid:TEN?String(TEN.id).slice(0,60):(S.dev?'dev':'legacy'),tname:TEN?String(TEN.name||'').slice(0,80):'',uid:u.uid,who:String(u.email||'').slice(0,100),view:String(S.view||'').slice(0,40),at:new Date().toISOString()}).catch(()=>{})}catch(e){}}
window.addEventListener('error',e=>{if(e.target&&e.target!==window&&!e.error)return;errReport(e.message||(e.error&&e.error.message),e.error&&e.error.stack,(e.filename||'').replace(location.origin,'')+(e.lineno?':'+e.lineno+':'+e.colno:''))});
window.addEventListener('unhandledrejection',e=>{const r=e.reason||{};errReport((r.code?r.code+': ':'')+(r.message||String(r)),r.stack,'Promise')});
let DERR=null;
async function devErrLoad(){try{const q=await rootDb.collection('errors').orderBy('at','desc').limit(200).get();DERR=q.docs.map(d=>({...d.data(),id:d.id}))}catch(e){DERR={err:e.code||e.message}}devPaint()}
function devErrHtml(){if(!DERR)return'';if(DERR.err)return`<div class="dv-h" style="margin-top:28px"><h2>Fehlerberichte</h2></div><div class="dv-empty">Fehlerberichte nicht lesbar (${E(DERR.err)}). Sind die Regeln für <span class="mono">errors</span> eingetragen?</div>`;
 const g={};DERR.forEach(x=>{const k=x.msg+'|'+(x.src||'');const o=g[k]=g[k]||{msg:x.msg,src:x.src,stack:x.stack,ids:[],last:x,who:new Set(),ten:new Set()};o.ids.push(x.id);o.who.add(x.who);o.ten.add(x.tname||x.tid);if(x.at>o.last.at)o.last=x});
 const G=Object.values(g).sort((a,b)=>b.last.at>a.last.at?1:-1);window.__derr=G;
 const ago=t=>{const m=Math.round((Date.now()-new Date(t))/6e4);return m<60?'vor '+Math.max(1,m)+' Min.':m<1440?'vor '+Math.round(m/60)+' Std.':dAT(t.slice(0,10))};
 return`<div class="dv-h" style="margin-top:28px"><h2>Fehlerberichte${G.length?' ('+G.length+')':''}</h2>${G.length?`<button class="btn sm" onclick="devErrDel()">Alle löschen</button>`:''}</div>
 <div class="dv-list">${!G.length?'<div class="dv-empty">Keine Fehler gemeldet – alles läuft.</div>':G.map((o,i)=>`<details class="dv-row" style="display:block"><summary style="display:flex;gap:12px;align-items:center;cursor:pointer;list-style:none"><div class="dv-ic" style="background:color-mix(in srgb,var(--ba) 14%,transparent);color:var(--ba)">${o.ids.length}×</div><div class="dv-t" style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">${E(o.msg)}</b><small>${ago(o.last.at)} · ${E([...o.ten].filter(Boolean).join(', '))} · ${E([...o.who].filter(Boolean).length)} Benutzer · Ansicht ${E(o.last.view||'–')} · v${E(o.last.ver||'?')}</small></div><button class="btn sm" onclick="event.preventDefault();devErrDel(${i})">Erledigt</button></summary>
  <div style="margin-top:10px;font-size:12.5px;display:flex;flex-direction:column;gap:6px"><div class="muted">${E(o.src||'')} · ${E([...o.who].filter(Boolean).join(', '))}</div><div class="muted" style="overflow-wrap:anywhere">${E(o.last.ua||'')}</div>${o.stack?`<pre class="mono" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:10px;border-radius:8px;background:var(--grb);max-height:240px;overflow:auto">${E(o.stack)}</pre>`:''}</div></details>`).join('')}</div>`}
async function devErrDel(i){const G=window.__derr||[],ids=i==null?G.flatMap(o=>o.ids):(G[i]||{ids:[]}).ids;if(i==null&&!confirm('Alle '+ids.length+' Fehlerberichte löschen?'))return;
 try{for(let k=0;k<ids.length;k+=50)await Promise.all(ids.slice(k,k+50).map(id=>rootDb.doc('errors/'+id).delete()));DERR=Array.isArray(DERR)?DERR.filter(x=>!ids.includes(x.id)):DERR;devPaint();toast(ids.length===1?'Fehlerbericht gelöscht.':ids.length+' Fehlerberichte gelöscht.')}catch(e){toast('Löschen nicht möglich ('+(e.code||e.message)+').')}}

/* ---------- Auswertung (Admins) ----------
   Zeitraum 3/6/12 Monate, aktueller Standort (oder alle). Pünktlich = erledigt spätestens am Fälligkeitstag. */
function statPage(){if(!canTeam())return dash();const P=S.stP||6,T=TD(),d0=new Date();d0.setDate(1);d0.setMonth(d0.getMonth()-(P-1));const from=ymd(d0);
 const all=S.tasks,done=all.filter(t=>t.status==='Erledigt'&&t.done&&t.done>=from&&t.done<=T),onT=t=>t.done<=t.due;
 const late=done.filter(t=>!onT(t)),pct=n=>done.length?Math.round(n/done.length*100):0,over=all.filter(t=>t.status!=='Erledigt'&&t.due<T);
 const dly=late.map(t=>Math.round((new Date(t.done)-new Date(t.due))/864e5)),avg=dly.length?Math.round(dly.reduce((a,b)=>a+b,0)/dly.length):0;
 const rs=readings().filter(r=>r.d>=from&&r.d<=T),rl=rs.filter(low);
 /* Monate */
 const ms=[];for(let i=0;i<P;i++){const d=new Date(d0);d.setMonth(d0.getMonth()+i);ms.push(ymd(d).slice(0,7))}
 const mon=ms.map(m=>{const x=done.filter(t=>t.done.slice(0,7)===m);return{m,ok:x.filter(onT).length,lt:x.filter(t=>!onT(t)).length,due:all.filter(t=>t.due.slice(0,7)===m&&t.due<=T).length}});
 const mx=Math.max(1,...mon.map(x=>Math.max(x.ok+x.lt,x.due))),ph=innerWidth<=560,W=ph?340:720,H=ph?210:230,L=ph?26:34,B=28,cw=(W-L-8)/P,bw=Math.min(46,cw*.56),sy=v=>H-B-(v/mx)*(H-B-22);
 const nice=mx<=5?1:mx<=10?2:mx<=25?5:mx<=50?10:mx<=100?20:mx<=250?50:100,ticks=[];for(let v=0;v<=mx;v+=nice)ticks.push(v);
 const MN=['Jän','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
 const chart=`<svg class="st-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Erledigte Maßnahmen pro Monat, pünktlich und verspätet">
  ${ticks.map(v=>`<line x1="${L}" x2="${W-4}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--bd)" stroke-width="1"/><text x="${L-6}" y="${sy(v)+4}" text-anchor="end">${v}</text>`).join('')}
  ${mon.map((x,i)=>{const cx=L+cw*i+cw/2,yo=sy(x.ok),yl=sy(x.ok+x.lt);return`<rect x="${cx-bw/2}" y="${yo}" width="${bw}" height="${H-B-yo}" rx="3" fill="var(--ok)"/>${x.lt?`<rect x="${cx-bw/2}" y="${yl}" width="${bw}" height="${yo-yl}" rx="3" fill="var(--wa)"/>`:''}
   ${x.due?`<line x1="${cx-bw/2-5}" x2="${cx+bw/2+5}" y1="${sy(x.due)}" y2="${sy(x.due)}" stroke="var(--tx)" stroke-width="2" stroke-dasharray="4 3"/>`:''}
   ${x.ok+x.lt?`<text class="v" x="${cx}" y="${yl-6}" text-anchor="middle">${x.ok+x.lt}</text>`:''}<text x="${cx}" y="${H-9}" text-anchor="middle">${MN[+x.m.slice(5)-1]}${ph?'':' '+x.m.slice(2,4)}</text>`}).join('')}</svg>`;
 /* Mitarbeiter */
 const ppl={};done.forEach(t=>{const k=t.who||'unbekannt';const o=ppl[k]=ppl[k]||{n:0,ok:0,last:''};o.n++;if(onT(t))o.ok++;if(t.done>o.last)o.last=t.done});
 const pr=Object.entries(ppl).sort((a,b)=>b[1].n-a[1].n),pmax=Math.max(1,...pr.map(x=>x[1].n));
 /* Kategorien */
 const cats=Object.keys(CAT).map(c=>{const d=done.filter(t=>catOf(t)===c);return{c,n:d.length,ok:d.filter(onT).length,ov:over.filter(t=>catOf(t)===c).length}}).filter(x=>x.n||x.ov);
 /* Batterie */
 const bv={};rl.forEach(r=>{const o=bv[r.t.fin]=bv[r.t.fin]||{n:0,last:null};o.n++;if(!o.last||r.d>o.last.d)o.last=r});
 const bl=Object.entries(bv).sort((a,b)=>b[1].n-a[1].n||(b[1].last.d>a[1].last.d?1:-1)).slice(0,10);
 const per=[3,6,12].map(n=>`<button role="tab" aria-selected="${P===n}" class="${P===n?'on':''}" onclick="S.stP=${n};render()">${n} Monate</button>`).join('');
 return`<div class="head"><h2>Auswertung</h2><div class="tabs" role="tablist" style="margin:0">${per}</div></div>
 <p class="muted" style="margin:-6px 0 14px">${S.site==='*'?'Alle Standorte':'Standort '+E(S.site)} · ${dAT(from)} bis heute</p>
 <div class="st-kpis">
  <div class="st-k"><b>${done.length}</b><span>Maßnahmen erledigt</span></div>
  <div class="st-k"><b style="color:${pct(done.length-late.length)>=90?'var(--ok)':pct(done.length-late.length)>=70?'var(--wa)':'var(--ba)'}">${done.length?pct(done.length-late.length)+' %':'–'}</b><span>pünktlich erledigt</span>${late.length?`<small>${late.length} verspätet, im Schnitt ${avg} ${avg===1?'Tag':'Tage'}</small>`:''}</div>
  <div class="st-k"><b style="color:${over.length?'var(--ba)':'var(--ok)'}">${over.length}</b><span>aktuell überfällig</span></div>
  <div class="st-k"><b style="color:${rl.length?'var(--ba)':'var(--ok)'}">${rl.length}</b><span>Messwerte unter dem Grenzwert</span><small>von ${rs.length} Messungen</small></div>
 </div>
 <section class="panel" style="margin-bottom:14px"><div class="ph"><h3>Erledigt pro Monat</h3></div><div class="pb" style="display:flex;flex-direction:column;gap:10px">${chart}
  <div class="st-leg"><span><i style="background:var(--ok)"></i>pünktlich</span><span><i style="background:var(--wa)"></i>verspätet</span><span><i style="background:none;border-top:2px dashed var(--tx);border-radius:0;height:0;width:14px"></i>in diesem Monat fällig</span></div></div></section>
 <div class="dv-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px">
 <section class="panel"><div class="ph"><h3>Nach Mitarbeiter:in</h3></div><div class="pb" style="overflow-x:auto">${pr.length?`<table class="st-tbl"><tr><th>Name</th><th class="n">Erledigt</th><th class="n">Pünktlich</th><th class="n">Zuletzt</th></tr>${pr.map(([k,o])=>`<tr><td>${E(k)}</td><td class="n">${o.n}<span class="st-bar" style="width:${Math.round(o.n/pmax*60)}px"></span></td><td class="n">${Math.round(o.ok/o.n*100)} %</td><td class="n">${dAT(o.last)}</td></tr>`).join('')}</table>`:'<p class="muted" style="margin:0">Im Zeitraum wurde noch nichts erledigt.</p>'}</div></section>
 <section class="panel"><div class="ph"><h3>Nach Bereich</h3></div><div class="pb" style="overflow-x:auto">${cats.length?`<table class="st-tbl"><tr><th>Bereich</th><th class="n">Erledigt</th><th class="n">Pünktlich</th><th class="n">Überfällig</th></tr>${cats.map(x=>`<tr><td>${E(CAT[x.c])}</td><td class="n">${x.n}</td><td class="n">${x.n?Math.round(x.ok/x.n*100)+' %':'–'}</td><td class="n" style="${x.ov?'color:var(--ba);font-weight:700':''}">${x.ov}</td></tr>`).join('')}</table>`:'<p class="muted" style="margin:0">Noch keine Daten.</p>'}</div></section>
 </div>
 <section class="panel" style="margin-top:14px"><div class="ph"><h3>Batterie & Reifendruck im Blick</h3><span class="muted">Fahrzeuge mit Werten unter dem Grenzwert</span></div><div class="pb" style="overflow-x:auto">${bl.length?`<table class="st-tbl"><tr><th>Fahrzeug</th><th class="n">Unter&shy;schrei&shy;tungen</th><th class="n">Letzter niedriger Wert</th><th class="n">Am</th></tr>${bl.map(([f,o])=>{const v=veh(f);return`<tr style="cursor:pointer" onclick="openVeh('${f}','batt')"><td><button class="fn-b">${vname(v)||E(f)}</button>${vrole(v)}<br><small class="muted mono">${E(v.plate||'…'+f.slice(-6))}</small></td><td class="n">${o.n}</td><td class="n" style="color:var(--ba);font-weight:700">${valTxt(o.last.cat,o.last.v)} <small class="muted">${E(CAT[o.last.cat]||'')}</small></td><td class="n">${dAT(o.last.d)}</td></tr>`}).join('')}</table>`:'<p class="muted" style="margin:0">Keine Werte unter dem Grenzwert im Zeitraum – sehr gut.</p>'}</div></section>`}

/* ---------- Ersteinrichtung für ein neues Autohaus ----------
   Startet einmal für den Admin, solange das Autohaus noch keine Fahrzeuge hat und nicht eingerichtet ist (cfg.onboarded).
   Schritte: Willkommen · Standorte · Marken · Kollegen einladen · Fahrzeuge. Später erneut über Einstellungen → Allgemein. */
let OB=null,obShown=false;
const OB_N=['Willkommen','Standorte','Marken','Kollegen einladen','Fahrzeuge'];
function obCheck(){if(obShown||!TEN||S.dev||S.role!=='admin'||S.cfg.onboarded||RAW.veh.length||DEMO)return;obShown=true;setTimeout(()=>{if($('mod').hidden&&!S.pickSite)obStart()},600)}
const SITES_REAL=()=>((S.cfg&&S.cfg.sites)||[]).filter(Boolean);
function obStart(){OB={step:0,sites:SITES_REAL().slice(),newSite:'',groups:new Set(BRAND_GROUPS.map((g,i)=>i).filter(i=>BRAND_GROUPS[i][1].some(b=>BRANDS_ON().includes(b))))};obPaint()}
const appUrl=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const inviteText=()=>{const t=S.ten||{},d=t.domain||(TEN&&TEN.domain)||'';return`Hallo!\n\nWir verwenden ab sofort die Fahrzeugpflege-App für die Standzeitpflege unserer Fahrzeuge.\n\nSo kommst du hinein:\n1. ${appUrl()} öffnen\n2. „Registrieren“ wählen und deine Firmen-E-Mail${d?' (@'+d+')':''} eintragen\n3. Aktivierungscode: ${fmtCode(t.code||'')}\n4. Bestätigungs-E-Mail öffnen und den Link anklicken – fertig.\n\nTipp: Die App lässt sich am Handy und am PC wie eine App installieren.`};
function obPaint(){if(!OB)return;const st=OB.step,last=OB_N.length-1;let body='';
 if(st===0)body=`<p style="margin:0;font-size:16px">Willkommen bei der Fahrzeugpflege, <b>${E((S.acct.name||'').split(' ')[0])}</b>!</p><p style="margin:0">In vier kurzen Schritten ist <b>${E(TEN.name||'euer Autohaus')}</b> startklar: Standorte festlegen, Marken auswählen, Kollegen einladen und die ersten Fahrzeuge anlegen. Das dauert etwa drei Minuten, und alles lässt sich später in den Einstellungen ändern.</p>`;
 if(st===1)body=`<p style="margin:0">An welchen Standorten stehen eure Fahrzeuge? Jeder Standort hat seinen eigenen Bestand.</p>
  ${OB.sites.map((x,i)=>`<div class="tm-row" style="padding:8px 12px">${IC.pin}<div class="tm-t"><b>${E(x)}</b></div>${SITES_REAL().includes(x)?'':`<button class="btn sm" onclick="OB.sites.splice(${i},1);obPaint()">Entfernen</button>`}</div>`).join('')}
  <div style="display:flex;gap:8px"><input id="obSite" class="act-in" style="font:inherit;font-size:15px;letter-spacing:0;text-align:left;text-transform:none;padding:10px 12px" placeholder="${OB.sites.length?'Weiterer Standort, z. B. Salzburg':'Name des Standorts, z. B. Salzburg'}" onkeydown="if(event.key==='Enter'){event.preventDefault();obAddSite()}"><button class="btn" onclick="obAddSite()">${IC.plus} Hinzufügen</button></div>`;
 if(st===2)body=`<p style="margin:0">Welche Marken führt ihr? Nur diese erscheinen beim Anlegen eines Fahrzeugs in der Auswahl.</p>
  <div style="display:flex;gap:8px"><button class="btn sm" onclick="OB.groups=new Set(BRAND_GROUPS.map((g,i)=>i));obPaint()">Alle</button><button class="btn sm" onclick="OB.groups=new Set();obPaint()">Keine</button></div>
  <div class="ob-grid">${BRAND_GROUPS.map((g,i)=>`<label><input type="checkbox" ${OB.groups.has(i)?'checked':''} onchange="this.checked?OB.groups.add(${i}):OB.groups.delete(${i})"><span><b>${E(g[0])}</b>${g[1].length>1||g[1][0]!==g[0]?`<small>${E(g[1].join(', '))}</small>`:''}</span></label>`).join('')}</div>`;
 if(st===3){const t=S.ten||{};body=`<p style="margin:0">Deine Kollegen registrieren sich selbst mit ihrer Firmen-E-Mail${t.domain?` (<b>@${E(t.domain)}</b>)`:''} und diesem Aktivierungscode:</p>
  <div class="code-big">${E(fmtCode(t.code||''))}</div>
  <div class="ob-inv" id="obInv">${E(inviteText())}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="obCopyInv()">Einladungstext kopieren</button><a class="btn" style="text-decoration:none;color:inherit" href="mailto:?subject=${encodeURIComponent('Fahrzeugpflege-App: dein Zugang')}&body=${encodeURIComponent(inviteText())}">Per E-Mail senden</a></div>
  <span class="hint">Kollegen mit einer anderen E-Mail-Domain fügst du später unter „Mitarbeiter“ hinzu. Dort siehst du auch alle registrierten Kollegen.</span>`}
 if(st===4)body=`<p style="margin:0">Wie kommen eure Fahrzeuge in die App?</p>
  <button class="ob-opt" onclick="obFinish('imp')">${IC.up}<span><b>Excel-, CSV- oder PDF-Liste importieren</b><small>Am schnellsten: z. B. die Lagerliste aus dem Händlersystem</small></span></button>
  <button class="ob-opt" onclick="obFinish('scan')">${IC.scan}<span><b>FIN scannen</b><small>Mit der Handykamera direkt am Fahrzeug</small></span></button>
  <button class="ob-opt" onclick="obFinish('add')">${IC.plus}<span><b>Fahrzeug von Hand anlegen</b><small>Marke, Modell und Karosserie erkennt die App aus der FIN</small></span></button>`;
 modal(`<header><div style="flex:1"><h3>${OB_N[st]}</h3><span class="muted">Einrichtung · Schritt ${st+1} von ${OB_N.length}</span></div><button class="x" onclick="obLater()" aria-label="Später fortsetzen">×</button></header>
 <div class="sb"><div class="ob-dots" aria-hidden="true">${OB_N.map((x,i)=>`<i class="${i===st?'on':i<st?'done':''}"></i>`).join('')}</div><p class="msg" id="mOb" role="alert"></p>${body}</div>
 <footer>${st?`<button class="btn" onclick="obGo(-1)">Zurück</button>`:`<button class="btn" onclick="obLater()">Später</button>`}${st<last?`<button class="btn p" id="obNext" onclick="obGo(1)">${st?'Weiter':'Los geht’s'}</button>`:`<button class="btn p" onclick="obFinish()">Fertig</button>`}</footer>`)}
function obAddSite(){const el=$('obSite'),n=(el&&el.value||'').trim().replace(/\s+/g,' ');if(!n)return;if(n==='*'||OB.sites.some(x=>x.toLowerCase()===n.toLowerCase()))return msg('mOb','Diesen Standort gibt es schon.');OB.sites.push(n);obPaint();setTimeout(()=>{const i=$('obSite');if(i)i.focus()},30)}
function obCopyInv(){(navigator.clipboard?navigator.clipboard.writeText(inviteText()):Promise.reject()).then(()=>toast('Einladungstext kopiert.'),()=>toast('Kopieren nicht möglich – bitte markieren und kopieren.'))}
async function obGo(d){if(!OB)return;
 if(d>0&&OB.step===1){const el=$('obSite');if(el&&el.value.trim())obAddSite();if(!OB.sites.length)return msg('mOb','Bitte mindestens einen Standort eintragen.');
  const L=SITES_REAL();if(OB.sites.join('|')!==L.join('|')){try{await db.doc('settings/cfg').set({sites:OB.sites},{merge:true});S.cfg={...S.cfg,sites:OB.sites};OB.sites.filter(x=>!L.includes(x)).forEach(x=>log('','Standort angelegt: '+x));if(!SITES().includes(S.site))setSite(OB.sites[0],true)}catch(e){return msg('mOb','Speichern nicht möglich ('+(e.code||e.message)+').')}}}
 if(d>0&&OB.step===2){if(!OB.groups.size)return msg('mOb','Bitte mindestens eine Marke bzw. einen Konzern wählen.');
  const all=OB.groups.size===BRAND_GROUPS.length,sel=all?null:[...new Set([...[...OB.groups].flatMap(i=>BRAND_GROUPS[i][1]),...(S.cfg.brandsCustom||[])])];
  if(JSON.stringify(sel)!==JSON.stringify(brandSel())){try{await db.doc('settings/cfg').set({brandSel:sel},{merge:true});S.cfg={...S.cfg,brandSel:sel};log('','Marken bei der Einrichtung gewählt: '+(all?'alle':[...OB.groups].map(i=>BRAND_GROUPS[i][0]).join(', ')))}catch(e){return msg('mOb','Speichern nicht möglich ('+(e.code||e.message)+').')}}}
 OB.step=Math.max(0,Math.min(OB_N.length-1,OB.step+d));obPaint()}
function obLater(){OB=null;closeM();toast('Die Einrichtung findest du jederzeit unter Einstellungen → Allgemein.')}
async function obFinish(next){OB=null;closeM();try{await db.doc('settings/cfg').set({onboarded:new Date().toISOString()},{merge:true});S.cfg={...S.cfg,onboarded:new Date().toISOString()};log('','Einrichtung abgeschlossen')}catch(e){}
 render();if(next==='imp')importModal();else if(next==='scan')scanModal();else if(next==='add')vehModal();else toast('Alles eingerichtet – viel Erfolg mit der Fahrzeugpflege!')}

/* ---------- Fahrzeuglimit laut Abo ----------
   Aktive (nicht archivierte) Fahrzeuge aller Standorte zählen. Ohne Abo (Demo, alter Bestand) kein Limit. */
const vLimit=()=>{const p=TEN&&S.ten?planOf(S.ten.plan):null;return p&&p.limit?p.limit:null};
const vActive=()=>RAW.veh.filter(v=>!v.archived).length;
const vFree=()=>{const l=vLimit();return l==null?Infinity:Math.max(0,l-vActive())};
const nextPlan=()=>{const l=vLimit()||0;return PLANS.filter(p=>!p.days&&(p.limit==null||p.limit>l)).sort((a,b)=>(a.limit||1e9)-(b.limit||1e9))[0]||null};
function limitModal(extra){const l=vLimit(),np=nextPlan(),u=S.upg,cur=planOf(S.ten&&S.ten.plan);
 modal(`<header><div style="flex:1"><h3>Fahrzeuglimit erreicht</h3><span class="muted">Abo ${E(cur?cur.name:'')}: ${vActive()} von ${l} Fahrzeugen aktiv</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><div class="dv-bar over" style="height:10px"><i style="width:100%"></i></div>
 <p style="margin:0"><b>Dein Limit von ${l} Fahrzeugen ist erreicht.</b>${extra?' '+E(extra):''}</p>
 ${np?`<p style="margin:0">Jetzt auf <b>${E(np.name)}</b> upgraden und ${np.limit?'bis zu '+np.limit:'unbegrenzt viele'} Fahrzeuge verwalten.</p>`:''}
 <p class="hint" style="margin:0">Archivierte Fahrzeuge zählen nicht zum Limit – ein verkauftes Fahrzeug zu archivieren schafft sofort Platz.</p>
 ${u?`<p class="msg okm" style="display:block">Upgrade auf ${E((planOf(u.plan)||{}).name||u.plan)} wurde am ${dAT(u.at)} von ${E(u.by||'')} angefragt.</p>`:''}<p class="msg" id="mUp" role="alert"></p></div>
 <footer><button class="btn" onclick="closeM()">Schließen</button>${np&&!(u&&u.plan===np.id)?`<button class="btn p" id="upBtn" onclick="askUpgrade('${np.id}')">Upgrade auf ${E(np.name)} anfragen</button>`:''}</footer>`)}
async function askUpgrade(plan){busy('upBtn',true,'Wird gesendet …');
 try{await db.doc('settings/upgrade').set({plan,from:S.ten&&S.ten.plan||'',by:me(),email:S.acct.email,at:new Date().toISOString()});log('','Upgrade angefragt: '+((planOf(plan)||{}).name||plan));closeM();toast('Anfrage gesendet – wir melden uns bei dir.')}
 catch(e){busy('upBtn',false,'Upgrade anfragen');msg('mUp','Senden nicht möglich ('+(e.code||e.message)+').')}}

