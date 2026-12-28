/* designwahl.js – Umschalter zum Vergleichen der Designs A, B und C auf jeder Seite (nur zum Testen).
   Erscheint nur auf Geräten, auf denen er unter Einstellungen → Allgemein → Design eingeschaltet wurde (oder mit ?vergleich=1 in der Adresse).
   Seite, Fahrzeug, Reiter, Filter, Entwürfe und offene Fenster bleiben beim Wechseln erhalten.
   Entfernen: diese Datei, ihre Zeilen in index.html und sw.js und den Schalter dswOpt() in js/einstellungen.js löschen. */
const DSW=[['vitrine','A','Vitrine'],['wegweiser','B','Wegweiser'],['armatur','C','Armaturenbrett']];
const dswOn=()=>{try{return localStorage.getItem('tqs_dsw')==='1'}catch(e){return false}};
if(/[?&]vergleich=1/.test(location.search))try{localStorage.setItem('tqs_dsw','1')}catch(e){}
function dswSet(on){try{localStorage.setItem('tqs_dsw',on?'1':'0')}catch(e){}dswDraw();if(S.view==='set')render()}
function dswPick(k){setSkin(k,1);dswDraw();const b=document.querySelector('#dsw [aria-pressed=true]');if(b)b.focus({preventScroll:true})}
function dswDraw(){let d=$('dsw');if(!dswOn()||!S.acct||$('app').hidden){if(d)d.remove();document.documentElement.classList.remove('dsw-on');return}
 if(!d){d=document.createElement('div');d.id='dsw';d.className='np';d.setAttribute('role','group');d.setAttribute('aria-label','Design vergleichen');document.body.appendChild(d);
  const s=document.createElement('style');s.id='dsw-css';s.textContent='#dsw{position:fixed;z-index:61;right:12px;bottom:var(--dsw-b,12px);display:flex;font:600 13px/1 system-ui,sans-serif;background:#fff;color:#111;border:1px solid #111;border-radius:0;box-shadow:0 0 0 3px rgba(255,255,255,.75)}#dsw button{all:unset;box-sizing:border-box;cursor:pointer;min-width:34px;height:32px;padding:0 9px;display:flex;align-items:center;justify-content:center;gap:6px;border-left:1px solid #999}#dsw button:first-child{border-left:0}#dsw button[aria-pressed=true]{background:#111;color:#fff}#dsw button:focus-visible{outline:3px solid #06f;outline-offset:1px}#dsw span{font-weight:400}@media(max-width:760px){#dsw{bottom:var(--dsw-m,calc(72px + env(safe-area-inset-bottom,0px)));right:8px}#dsw span{display:none}#dsw button{height:36px}}@media print{#dsw{display:none}}';
  if(!$('dsw-css'))document.head.appendChild(s)}
 document.documentElement.classList.add('dsw-on');
 d.innerHTML=DSW.map(([k,b,n])=>`<button type="button" aria-pressed="${getSkin()===k}" onclick="dswPick('${k}')" title="Design ${b}: ${n}">${b} <span>${n}</span></button>`).join('')+'<button onclick="dswSet(0)" aria-label="Umschalter ausblenden" title="Umschalter ausblenden">×</button>'}
