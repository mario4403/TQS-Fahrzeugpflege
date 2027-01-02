/* TQS Fahrzeugpflege: Offline-Zwischenspeicher für die App selbst.
   Die Daten (Fahrzeuge, Maßnahmen) speichert Firebase offline selbst. */
const N='73',V='tqs-shell-v'+N,L='tqs-lib'; // L: große Bibliotheken aus lib/ (Ordnername enthält die Version) bleiben über Updates hinweg gespeichert
const SHELL=['./','./index.html',...['css/app.css','css/vitrine.css',
 ...['zeichnungen','basis','bewegung','konto','verwaltung','fahrzeuge','import','pdf','ansichten','einstellungen','scan','hofplan','schluessel','arbeitsliste','vitrine','aktualisieren','suche','verlauf','start'].map(x=>'js/'+x+'.js')].map(x=>'./'+x+'?v='+N),
 './fonts/red-hat-text.woff2','./fonts/red-hat-text-ext.woff2','./manifest.webmanifest','./favicon-32.png','./favicon-192.png','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
const FB=['app','auth','firestore'].map(x=>'./lib/firebase-10.12.2/firebase-'+x+'-compat.js'); // ohne diese Dateien startet die App offline nicht
const NEU=u=>new Request(u,{cache:u.includes('?v=')?'default':'no-cache'}); // Dateien ohne Version nie aus dem Browser-Zwischenspeicher übernehmen
self.addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(V).then(c=>c.addAll(SHELL.map(NEU))),caches.open(L).then(c=>c.addAll(FB))]).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==L).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const merke=(c,r,res)=>{if(res.ok){const k=res.clone();caches.open(c).then(x=>x.put(r,k))}return res};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 /* Seite selbst: zuerst aus dem Netz (damit Updates sofort ankommen). Dauert das länger als 1,5 s, öffnet die gespeicherte Seite, und die neue
    liegt beim nächsten Start bereit. Ohne Netz sofort aus dem Speicher. */
 if(r.mode==='navigate'){const alt=()=>caches.match('./index.html').then(m=>m||caches.match('./')),
   netz=fetch(r.url.split('?')[0],{cache:'no-cache'}).then(res=>/\/(index\.html)?$/.test(u.pathname)?merke(V,'./index.html',res):res);
  e.waitUntil(netz.catch(()=>{}));e.respondWith(new Promise((ok,no)=>{netz.then(ok,x=>alt().then(m=>m?ok(m):no(x)));setTimeout(()=>alt().then(m=>m&&ok(m)),1500)}));return}
 if(u.origin!==location.origin)return; // Firebase-Datenverkehr nicht anfassen
 /* Dateien mit Version im Namen, Bibliotheken und Schriften ändern sich nie: aus dem Speicher, ohne beim Server nachzufragen */
 const lib=u.pathname.includes('/lib/');
 if(lib||u.search.startsWith('?v=')||u.pathname.endsWith('.woff2')){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(res=>merke(lib?L:V,r,res))));return}
 /* Der Rest (Symbole, Manifest): sofort aus dem Speicher, im Hintergrund auffrischen */
 e.respondWith(caches.match(r).then(h=>{const n=fetch(r).then(res=>merke(V,r,res));if(h){n.catch(()=>{});return h}return n}))});
