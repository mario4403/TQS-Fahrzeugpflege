/* TQS Fahrzeugpflege: Offline-Zwischenspeicher für die App selbst.
   Die Daten (Fahrzeuge, Maßnahmen) speichert Firebase offline selbst. */
const N='71',V='tqs-shell-v'+N,L='tqs-lib'; // L: große Bibliotheken aus lib/ (Ordnername enthält die Version) bleiben über Updates hinweg gespeichert
const SHELL=['./','./index.html',...['css/app.css','css/vitrine.css',
 ...['zeichnungen','bewegung','basis','konto','verwaltung','fahrzeuge','import','pdf','ansichten','einstellungen','scan','hofplan','schluessel','arbeitsliste','vitrine','aktualisieren','start'].map(x=>'js/'+x+'.js')].map(x=>'./'+x+'?v='+N),
 './fonts/red-hat-text.woff2','./fonts/red-hat-text-ext.woff2','./manifest.webmanifest','./favicon-32.png','./favicon-192.png','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
const FB=['app','auth','firestore'].map(x=>'./lib/firebase-10.12.2/firebase-'+x+'-compat.js'); // ohne diese Dateien startet die App offline nicht
self.addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(V).then(c=>c.addAll(SHELL)),caches.open(L).then(c=>c.addAll(FB))]).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==L).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 // Seite selbst: immer zuerst aus dem Netz, am Browser-Zwischenspeicher vorbei (damit Updates sofort ankommen), ohne Netz aus dem Speicher
 if(r.mode==='navigate'){e.respondWith(fetch(r.url.split('?')[0],{cache:'no-cache'}).then(res=>{if(res.ok&&/\/(index\.html)?$/.test(u.pathname)){const c=res.clone();caches.open(V).then(x=>x.put('./index.html',c))}return res}).catch(()=>caches.match('./index.html').then(m=>m||caches.match('./'))));return}
 const stat=u.origin===location.origin;
 if(u.origin===location.origin&&u.pathname.includes('/lib/')){e.respondWith(caches.open(L).then(c=>c.match(r).then(h=>h||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
 if(!stat)return; // Firebase-Datenverkehr nicht anfassen
 e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>hit);return hit||net}))});
