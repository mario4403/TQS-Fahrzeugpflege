/* basis.js – Helfer, Symbole, Fahrzeugskizzen, Zustand, Pflegeplan-Berechnung, Status, Dialoge */
/* ---------- Helfer ---------- */
const E=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Text in eine JS-Zeichenkette innerhalb eines onclick="…" einsetzen. E() reicht dort nicht: Der Browser macht aus &#39; wieder ein ',
   bevor er den Code ausführt – ein ' im Wert würde die Zeichenkette beenden. Deshalb dort immer J() statt E(). */
const J=v=>String(v==null?'':v).replace(/[\\'"<>&`\u0000-\u001f\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
/* Daten aus der Datenbank vor der Verwendung prüfen (jeder Mitarbeiter kann dort beliebige Werte ablegen, auch an der App vorbei):
   Freitext (FREE) bleibt unverändert und wird beim Anzeigen mit E() entschärft. Alles andere sind Kennungen, Datumswerte, Zahlen und
   Schlüsselwörter; daraus werden alle Zeichen entfernt, mit denen sich HTML oder Skript einschleusen ließe.
   Neues Freitextfeld in der Datenbank → hier in FREE eintragen und beim Anzeigen E() verwenden. */
const FREE=new Set(['brand','model','variant','color','loc','spot','site','plate','nr','keyLoc','title','note','note0','who','when','by','text','type','place','desc','name','person','email','err','removedBy','upd','stock','fuel']);
/* Felder, mit denen die App als Text rechnet (Datum, Kennung, Schlüsselwort). Steht dort etwas anderes (Zahl, Objekt), würde eine einzige
   kaputte Zeile die Anzeige für das ganze Autohaus abbrechen – deshalb immer in Text umwandeln bzw. leeren. */
const TEXT=new Set([...FREE,'fin','k','cat','due','done','status','deliv','date','fixed','at','uid','role','body','colorHex','photo','hand','handAt','chgOn','pvAt','ez','showOn','showOff','last','plan','a','b']);
const BADC=/['"<>&`\\\u0000-\u001f\u2028\u2029]/g,okId=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!/['"<>&`\\/\u0000-\u001f\u2028\u2029]/.test(x);
function cleanV(v,k,lv){if(v==null)return v;if(typeof v==='number'||typeof v==='boolean')return TEXT.has(k)?(v===false?'':String(v)):v;if(typeof v==='string')return FREE.has(k)?v:v.replace(BADC,'');
 if(typeof v!=='object'||typeof v.toDate==='function')return TEXT.has(k)?'':v;if(TEXT.has(k)||lv>4)return'';
 if(Array.isArray(v))return v.map(x=>cleanV(x,'',lv+1));const o={};for(const n of Object.keys(v))if(okId(n)||lv)o[n]=cleanV(v[n],n,lv+1);return o}
const cleanD=d=>{const o=cleanV(d||{},'',0);if('colorHex'in o&&!/^#[0-9a-fA-F]{3,8}$/.test(o.colorHex))o.colorHex='';return o};
/* Liste von Dokumenten: Einträge mit ungültiger Kennung oder FIN kann nur jemand an der App vorbei angelegt haben → nicht verwenden */
const cleanL=(docs,veh)=>docs.filter(d=>okId(d.id)).map(d=>({...cleanD(d.data()),_id:d.id})).filter(x=>x.fin==null||x.fin===''?!veh:okId(x.fin));
/* Einstellungen: Grenzwerte müssen Zahlen sein, Namenslisten Texte */
function cleanCfg(c){c=c||{};const o=cleanD(c),T=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.trim()).slice(0,300):undefined;
 for(const k of['wk','v12','hv','tire'])if(k in o){const n=typeof o[k]==='number'?o[k]:parseFloat(String(o[k]).replace(',','.'));if(isFinite(n))o[k]=n;else delete o[k]}
 for(const k of['sites','brandsCustom','brandSel'])if(k in o){const a=T(c[k]);if(a)o[k]=a;else delete o[k]}
 if('hofLay'in o){const m={};for(const[k,l]of Object.entries(c.hofLay&&typeof c.hofLay==='object'?c.hofLay:{}))if(l&&typeof l==='object')m[k]={c:+l.c||0,r:+l.r||0,x:Array.isArray(l.x)?l.x.map(String).filter(k=>/^\d{1,2}-\d{1,2}$/.test(k)):[]};o.hofLay=m}
 return o}
/* Bibliotheken liegen im eigenen Ordner lib/ (nicht auf einem fremden Server) und werden erst bei Bedarf geladen */
const LIB=p=>new URL('lib/'+p,document.baseURI).href;
const iso=d=>String(d.getFullYear()).padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const TD=()=>iso(new Date());
const addD=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)};
/* Österreichische gesetzliche Feiertage (Feiertagsruhegesetz) – Karfreitag ist seit 2019 kein Feiertag mehr */
const FT_C={};
function feiertage(y){if(FT_C[y])return FT_C[y];
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;
 const os=`${y}-${String(mo).padStart(2,'0')}-${String(da).padStart(2,'0')}`,p=n=>addD(os,n);
 const L={[`${y}-01-01`]:'Neujahr',[`${y}-01-06`]:'Heilige Drei Könige',[p(1)]:'Ostermontag',[`${y}-05-01`]:'Staatsfeiertag',[p(39)]:'Christi Himmelfahrt',[p(50)]:'Pfingstmontag',[p(60)]:'Fronleichnam',[`${y}-08-15`]:'Mariä Himmelfahrt',[`${y}-10-26`]:'Nationalfeiertag',[`${y}-11-01`]:'Allerheiligen',[`${y}-12-08`]:'Mariä Empfängnis',[`${y}-12-25`]:'Christtag',[`${y}-12-26`]:'Stefanitag'};
 return FT_C[y]=L}
const feiertag=s=>s&&/^\d{4}-/.test(s)?feiertage(+s.slice(0,4))[s]||'':'';
const isSun=s=>new Date(s+'T12:00:00').getDay()===0;
/* Fälligkeit nie auf Sonntag oder Feiertag: auf den letzten Werktag davor vorziehen (so wird kein Intervall überschritten) */
function werktag(s){if(!s||!/^\d{4}-\d\d-\d\d$/.test(s))return s;let n=0;while((isSun(s)||feiertag(s))&&n++<7)s=addD(s,-1);return s}
const addM=(s,n)=>{const d=new Date(s+'T12:00:00'),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return iso(d)};
const fmt=s=>s?s.split('-').reverse().join('.'):'–';
const dDiff=s=>Math.round((new Date(s+'T12:00:00')-new Date(TD()+'T12:00:00'))/864e5);
const rel=s=>{const n=dDiff(s);return n===0?'heute':n===1?'morgen':n===-1?'seit gestern':n<0?`seit ${-n} Tagen`:`in ${n} Tagen`};
const nf=(n,d)=>Number(n).toLocaleString('de-AT',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const pnum=s=>{const n=parseFloat(String(s==null?'':s).replace(',','.'));return isNaN(n)?null:n};
const $=id=>document.getElementById(id);
const ls={get(k,s){try{return JSON.parse((s?sessionStorage:localStorage).getItem(k))}catch(e){return null}},set(k,v,s){try{(s?sessionStorage:localStorage).setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k);sessionStorage.removeItem(k)}catch(e){}}};

/* ---------- Icons ---------- */
const SV=(p,c)=>`<svg class="ic ${c||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={
 note:SV('<path d="M5 4h11l3 3v13H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
 up:SV('<path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>'),
 dl:SV('<path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>'),
 stat:SV('<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>'),
 more:SV('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'),
 chevd:SV('<path d="M6 9l6 6 6-6"/>'),
 edit:SV('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
 arch:SV('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>'),
 menu:SV('<path d="M4 7h16M4 12h16M4 17h16"/>'),
 user:SV('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>'),
 km:SV('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>'),
 clock:SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
 pk:SV('<path d="M6.5 3h11a1.5 1.5 0 0 1 1.5 1.5V13a7 7 0 0 1-14 0V4.5A1.5 1.5 0 0 1 6.5 3z"/><circle cx="12" cy="13" r="3"/>'),
 reload:SV('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
 b12:SV('<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V5h2v2M15 7V5h2v2M6.5 13h3M14.5 13h3M16 11.5v3"/>'),
 hv:SV('<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V5h2v2M15 7V5h2v2M13 9.5l-2.5 3.5h3L11 16.5"/>'),
 reifen:SV('<circle cx="10" cy="13" r="7"/><circle cx="10" cy="13" r="3"/><circle cx="18" cy="5" r="2.5"/><path d="M16.5 7l-2 2.5"/>'),
 bremse:SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/><path d="M12 3a9 9 0 0 1 8.2 5.3"/>'),
 folie:SV('<path d="M4 5h11l5 5v9H4z"/><path d="M15 5v5h5"/><path d="M8 14h6"/>'),
 reinigung:SV('<path d="M12 3c3 4.2 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-6.8 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>'),
 sonst:SV('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>'),
 dash:SV('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
 cal:SV('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
 car:SV('<path d="M3 16v-3l2-5h11l3 4 2 1v3z"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>'),
 warn:SV('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'),
 set:SV('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
 trash:SV('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'),
 plus:SV('<path d="M12 5v14M5 12h14"/>'),
 check:SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
 camera:SV('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
 pin:SV('<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'),
 scan:SV('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M7 9v6M10 9v6M13 9v6M17 9v6"/>'),
 route:SV('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>'),
 print:SV('<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>'),
 restore:SV('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5"/>'),
 chev:SV('<path d="M9 6l6 6-6 6"/>'),
 sel:SV('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'),
 pdf:SV('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M12 11v6M9.5 14.5 12 17l2.5-2.5"/>'),
 out:SV('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'),
 bolt:SV('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
};
const CAT={b12:'12V-Batterie',hv:'HV-Batterie',reifen:'Reifendruck',bremse:'Bremsen',folie:'Folie',reinigung:'Säuberung',sonst:'Sonstiges'};
const catOf=t=>t.cat||(t.k==='pflege'?'folie':(t.k==='hv0'||/^h\d/.test(t.k))?'hv':/^[bwc]\d/.test(t.k)?'b12':/^f\d/.test(t.k)?'bremse':/^r\d/.test(t.k)?'reifen':/^s\d/.test(t.k)?'reinigung':'sonst');
const icon=(c,cls)=>`<span class="cat-${c}" style="display:inline-flex">${IC[c]||IC.sonst}</span>`;

/* ---------- Diagramm: Info beim Darüberfahren / Antippen ---------- */
let lastPT='mouse',lastPD=0;addEventListener('pointerdown',e=>{lastPT=e.pointerType;lastPD=Date.now()},{passive:true,capture:true});
function ctip(g){let t=$('ctip');if(!t){t=document.createElement('div');t.id='ctip';t.setAttribute('role','tooltip');document.body.appendChild(t)}
 if(!g){t.hidden=true;document.querySelectorAll('.pt.on,.bt-tab tr.hl').forEach(e=>e.classList.remove('on','hl'));return}
 let d;try{d=JSON.parse(g.dataset.tip)}catch(e){return}
 document.querySelectorAll('.pt.on,.bt-tab tr.hl').forEach(e=>e.classList.remove('on','hl'));g.classList.add('on');
 const row=document.querySelector(`.bt-tab tr[data-id="${g.dataset.id}"]`);if(row)row.classList.add('hl');
 t.innerHTML=`<div class="ct-h"><b>${E(d.v)}</b><span class="pill ${d.bad?'s-ba':'s-ok'}">${d.bad?E(d.bt||'Bitte Laden!'):'In Ordnung'}</span></div>
 <div class="ct-r"><span>${E(d.b)}</span><span>${E(d.d)}</span></div>
 ${d.diff?`<div class="ct-r"><span>Veränderung</span><span>${E(d.diff)}</span></div>`:''}
 <div class="ct-r"><span>${E(d.gl||'Ladegrenze')}</span><span>${E(d.thr)}</span></div>
 ${d.w?`<div class="ct-r"><span>Gemessen von</span><span>${E(d.w)}</span></div>`:''}
 <div class="ct-t">${E(d.t)}</div>${d.n?`<div class="ct-n">${E(d.n)}</div>`:''}<div class="ct-f">Klicken für Details</div>`;
 t.hidden=false;const r=g.querySelector('.dot').getBoundingClientRect(),tw=t.offsetWidth,th=t.offsetHeight,cx=r.left+r.width/2;
 let x=Math.max(8,Math.min(innerWidth-tw-8,cx-tw/2)),y=r.top-th-12;if(y<8)y=r.bottom+12;t.style.left=x+'px';t.style.top=y+'px'}
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;const g=e.target.closest&&e.target.closest('.chart .pt[data-tip]');if(g)ctip(g)});
document.addEventListener('pointerout',e=>{const g=e.target.closest&&e.target.closest('.chart .pt[data-tip]');if(g&&!(e.relatedTarget&&g.contains(e.relatedTarget))&&e.pointerType==='mouse')ctip(null)});
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('.chart .pt[data-id]');if(g){if((lastPT==='touch'||matchMedia('(hover:none)').matches)&&!g.classList.contains('on')){ctip(g);return}ctip(null);taskModal(g.dataset.id)}else if(!(e.target.closest&&e.target.closest('#ctip')))ctip(null)});
document.addEventListener('focusin',e=>{if(Date.now()-lastPD<600)return;const g=e.target.closest&&e.target.closest('.chart .pt[data-tip]');if(g)ctip(g)});
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('.chart .pt[data-id]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();ctip(null);taskModal(g.dataset.id)}});
addEventListener('scroll',()=>{const t=$('ctip');if(t&&!t.hidden)ctip(null)},{passive:true});
/* Tabellenzeile überfahren = Punkt im Diagramm hervorheben */
document.addEventListener('pointerover',e=>{const tr=e.target.closest&&e.target.closest('.bt-tab tr[data-id]');if(!tr)return;const g=document.querySelector(`.chart .pt[data-id="${tr.dataset.id}"]`);if(g&&e.pointerType==='mouse')ctip(g)});
document.addEventListener('pointerout',e=>{const tr=e.target.closest&&e.target.closest('.bt-tab tr[data-id]');if(tr&&!(e.relatedTarget&&tr.contains(e.relatedTarget))&&e.pointerType==='mouse')ctip(null)});

/* ---------- Fahrzeugskizzen ---------- */
const COLORS=[['Weiß','#f3f3f1'],['Schwarz','#1c1f23'],['Silber','#b8bec5'],['Grau','#6b727a'],['Blau','#1f5096'],['Dunkelblau','#1b2a4a'],['Rot','#b5202b'],['Grün','#2e6a46'],['Gelb','#e6b722'],['Orange','#e06e1c'],['Braun','#6a4a35'],['Beige','#cdbb94']];
/* Skizzen je Karosserieform (Vorlagen vom Autohaus); {C} = Lackfarbe, ohne Farbangabe bleibt die Vorlagenfarbe */
const BODIES={
 kompakt:{l:'Kompakt / Kleinwagen',def:'#f2c14e',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"130\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"40\" y1=\"170\" x2=\"360\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M90 150 L90 128 Q90 114 104 111 L148 104 L178 72 Q183 67 191 67 L272 67 Q284 67 290 78 L306 112 Q310 118 310 128 L310 150 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M158 104 L184 75 L218 75 L218 104 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M226 75 L270 75 Q278 75 282 83 L292 104 L226 104 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M222 104 L222 146 M154 104 L154 146 M287 104 L290 140\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M200 114 L210 114\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M152 103 L146 96 L156 96 Z\"/><ellipse cx=\"100\" cy=\"120\" rx=\"6\" ry=\"5\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#fff6c8\"/><rect x=\"301\" y=\"112\" width=\"7\" height=\"12\" rx=\"2\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d9534f\"/><rect x=\"86\" y=\"136\" width=\"22\" height=\"10\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><rect x=\"292\" y=\"136\" width=\"22\" height=\"10\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><path d=\"M108 150 A27 27 0 0 1 162 150 Z\" fill=\"#2a2a2a\"/><path d=\"M238 150 A27 27 0 0 1 292 150 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"135\" cy=\"148\" r=\"22\" fill=\"#2f2f2f\"/><circle cx=\"265\" cy=\"148\" r=\"22\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"135\" cy=\"148\" r=\"11\"/><circle cx=\"265\" cy=\"148\" r=\"11\"/></g><g fill=\"#262626\"><circle cx=\"135\" cy=\"148\" r=\"3\"/><circle cx=\"265\" cy=\"148\" r=\"3\"/></g>"},
 limousine:{l:'Limousine',def:'#5b7fa6',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"165\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"20\" y1=\"170\" x2=\"380\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M50 150 L50 126 Q52 114 66 112 L130 104 L165 72 Q171 66 181 66 L250 66 Q260 66 266 72 L296 102 L336 106 Q350 108 350 122 L350 150 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M142 104 L172 74 L212 74 L212 104 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M220 74 L250 74 Q256 74 260 78 L284 104 L220 104 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M216 104 L216 146 M138 104 L138 146 M290 104 L286 146\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M192 115 L202 115 M260 115 L270 115\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M60 132 L340 132\" opacity=\".4\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M140 103 L134 96 L144 96 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M54 116 L74 114 L72 122 L54 123 Z\" fill=\"#fff6c8\"/><rect x=\"340\" y=\"111\" width=\"8\" height=\"10\" rx=\"2\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d9534f\"/><rect x=\"46\" y=\"136\" width=\"26\" height=\"10\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><rect x=\"328\" y=\"136\" width=\"26\" height=\"10\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><path d=\"M78 150 A27 27 0 0 1 132 150 Z\" fill=\"#2a2a2a\"/><path d=\"M263 150 A27 27 0 0 1 317 150 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"105\" cy=\"148\" r=\"22\" fill=\"#2f2f2f\"/><circle cx=\"290\" cy=\"148\" r=\"22\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"105\" cy=\"148\" r=\"12\"/><circle cx=\"290\" cy=\"148\" r=\"12\"/></g><g fill=\"#262626\"><circle cx=\"105\" cy=\"148\" r=\"3\"/><circle cx=\"290\" cy=\"148\" r=\"3\"/></g>"},
 kombi:{l:'Kombi',def:'#7aa38a',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"165\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"20\" y1=\"170\" x2=\"380\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path fill=\"none\" stroke=\"#262626\" stroke-linecap=\"round\" d=\"M188 63 L188 59 L326 59 L326 63\" stroke-width=\"3\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M50 150 L50 126 Q52 114 66 112 L130 104 L165 70 Q171 65 181 65 L330 65 Q340 65 342 75 L348 108 Q350 114 350 124 L350 150 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M142 104 L172 73 L212 73 L212 104 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M220 73 L275 73 L275 104 L220 104 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M283 73 L330 73 Q334 73 335 78 L339 104 L283 104 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M216 104 L216 146 M138 104 L138 146 M279 104 L279 146\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M192 115 L202 115 M255 115 L265 115\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M60 132 L340 132\" opacity=\".4\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M140 103 L134 96 L144 96 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M54 116 L74 114 L72 122 L54 123 Z\" fill=\"#fff6c8\"/><rect x=\"341\" y=\"96\" width=\"7\" height=\"22\" rx=\"2\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d9534f\"/><rect x=\"46\" y=\"136\" width=\"26\" height=\"10\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><rect x=\"328\" y=\"136\" width=\"26\" height=\"10\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><path d=\"M78 150 A27 27 0 0 1 132 150 Z\" fill=\"#2a2a2a\"/><path d=\"M263 150 A27 27 0 0 1 317 150 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"105\" cy=\"148\" r=\"22\" fill=\"#2f2f2f\"/><circle cx=\"290\" cy=\"148\" r=\"22\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"105\" cy=\"148\" r=\"12\"/><circle cx=\"290\" cy=\"148\" r=\"12\"/></g><g fill=\"#262626\"><circle cx=\"105\" cy=\"148\" r=\"3\"/><circle cx=\"290\" cy=\"148\" r=\"3\"/></g>"},
 suv:{l:'SUV',def:'#8a8f99',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"165\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"20\" y1=\"170\" x2=\"380\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path fill=\"none\" stroke=\"#262626\" stroke-linecap=\"round\" d=\"M180 43 L180 38 L322 38 L322 43\" stroke-width=\"3\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M50 140 L50 112 Q52 98 68 96 L128 90 L158 52 Q164 46 174 46 L326 46 Q338 46 340 58 L348 96 Q350 102 350 112 L350 140 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#4a4d52\" d=\"M52 128 L348 128 L348 140 L52 140 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M140 90 L166 54 L210 54 L210 90 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M218 54 L272 54 L272 90 L218 90 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M280 54 L326 54 Q331 54 332 60 L337 90 L280 90 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M214 90 L214 127 M136 90 L136 127 M276 90 L276 127\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M190 101 L200 101 M252 101 L262 101\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M138 89 L131 81 L142 81 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M54 102 L78 100 L76 109 L54 110 Z\" fill=\"#fff6c8\"/><rect x=\"340\" y=\"76\" width=\"8\" height=\"24\" rx=\"2\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d9534f\"/><path d=\"M77 140 A31 31 0 0 1 139 140 Z\" fill=\"#2a2a2a\"/><path d=\"M257 140 A31 31 0 0 1 319 140 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"108\" cy=\"144\" r=\"26\" fill=\"#2f2f2f\"/><circle cx=\"288\" cy=\"144\" r=\"26\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"108\" cy=\"144\" r=\"14\"/><circle cx=\"288\" cy=\"144\" r=\"14\"/></g><g fill=\"#262626\"><circle cx=\"108\" cy=\"144\" r=\"3.5\"/><circle cx=\"288\" cy=\"144\" r=\"3.5\"/></g>"},
 van:{l:'Bus / Transporter',def:'#eceff1',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"170\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"15\" y1=\"170\" x2=\"385\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M40 148 L40 118 Q40 104 54 100 L82 92 L112 40 Q118 32 130 32 L350 32 Q360 32 360 42 L360 148 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M94 92 L119 46 Q122 42 128 42 L150 42 L150 92 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M156 38 L156 146 M244 38 L244 146 M90 92 L90 146\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M244 50 L352 50\" opacity=\".5\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M134 104 L144 104 M230 100 L238 100\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M92 91 L85 83 L96 83 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M44 108 L66 104 L66 113 L44 115 Z\" fill=\"#fff6c8\"/><rect x=\"352\" y=\"96\" width=\"7\" height=\"28\" rx=\"2\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d9534f\"/><rect x=\"36\" y=\"134\" width=\"28\" height=\"11\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#6b7075\"/><rect x=\"338\" y=\"134\" width=\"26\" height=\"11\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#6b7075\"/><path d=\"M72 148 A28 28 0 0 1 128 148 Z\" fill=\"#2a2a2a\"/><path d=\"M272 148 A28 28 0 0 1 328 148 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"100\" cy=\"147\" r=\"23\" fill=\"#2f2f2f\"/><circle cx=\"300\" cy=\"147\" r=\"23\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"100\" cy=\"147\" r=\"11\"/><circle cx=\"300\" cy=\"147\" r=\"11\"/></g><g fill=\"#262626\"><circle cx=\"100\" cy=\"147\" r=\"3\"/><circle cx=\"300\" cy=\"147\" r=\"3\"/></g>"},
 coupe:{l:'Coupé / Sportwagen',def:'#c0504d',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"165\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"20\" y1=\"170\" x2=\"380\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M46 150 L46 126 Q46 113 60 110 Q100 101 143 103 Q160 90 184 81 Q200 77 220 77 Q245 77 265 82 Q295 90 321 97 L349 100 Q352 103 352 108 Q356 118 355 130 L355 150 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M150 106 Q166 92 186 84 Q196 82 206 82 L232 82 L236 104 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M240 82 Q262 83 276 88 Q286 92 288 96 L284 100 L242 103 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M145 106 Q140 128 146 148 M238 104 Q246 126 240 148\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M212 114 L224 114\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M60 124 Q200 120 345 112\" opacity=\".4\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M126 143 L258 143\" opacity=\".4\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M160 104 L151 97 L164 98 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M50 125 L76 118 L74 124 L52 129 Z\" fill=\"#fff6c8\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M324 101 L349 102 L349 108 L328 107 Z\" fill=\"#d9534f\"/><rect x=\"42\" y=\"140\" width=\"26\" height=\"9\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#3a3a3a\"/><rect x=\"331\" y=\"140\" width=\"28\" height=\"9\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#3a3a3a\"/><path d=\"M66 150 A28 28 0 0 1 122 150 Z\" fill=\"#2a2a2a\"/><path d=\"M263 150 A28 28 0 0 1 319 150 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"94\" cy=\"147\" r=\"23\" fill=\"#2f2f2f\"/><circle cx=\"291\" cy=\"147\" r=\"23\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"94\" cy=\"147\" r=\"15\"/><circle cx=\"291\" cy=\"147\" r=\"15\"/></g><g fill=\"none\" stroke=\"#262626\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M94 147 l0 -13 M94 147 l12.4 -4 M94 147 l7.6 10.5 M94 147 l-7.6 10.5 M94 147 l-12.4 -4\"/><path d=\"M291 147 l0 -13 M291 147 l12.4 -4 M291 147 l7.6 10.5 M291 147 l-7.6 10.5 M291 147 l-12.4 -4\"/></g><g fill=\"#262626\"><circle cx=\"94\" cy=\"147\" r=\"3\"/><circle cx=\"291\" cy=\"147\" r=\"3\"/></g>"},
 pickup:{l:'Pick-up',def:'#b08a5a',svg:"<ellipse cx=\"200\" cy=\"171\" rx=\"170\" ry=\"6\" fill=\"#000\" opacity=\".12\"/><line x1=\"15\" y1=\"170\" x2=\"385\" y2=\"170\" fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".35\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"{C}\" d=\"M40 142 L40 112 Q42 100 56 98 L112 92 L140 54 Q145 48 154 48 L210 48 Q218 48 220 56 L224 96 L356 96 Q360 96 360 100 L360 142 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M124 92 L148 58 L176 58 L176 92 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d3e6f3\" d=\"M184 58 L206 58 Q212 58 213 64 L216 92 L184 92 Z\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M180 92 L180 138 M118 92 L118 138 M224 96 L224 138 M352 96 L352 138\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M228 106 L348 106\" opacity=\".6\"/><path fill=\"none\" stroke=\"#262626\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M160 102 L170 102\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#262626\" d=\"M121 91 L114 83 L125 83 Z\"/><path stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M44 104 L68 101 L67 110 L44 111 Z\" fill=\"#fff6c8\"/><rect x=\"353\" y=\"100\" width=\"6\" height=\"18\" rx=\"2\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#d9534f\"/><rect x=\"36\" y=\"128\" width=\"30\" height=\"12\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><rect x=\"334\" y=\"128\" width=\"30\" height=\"12\" rx=\"4\" stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"#9aa0a6\"/><path d=\"M70 142 A30 30 0 0 1 130 142 Z\" fill=\"#2a2a2a\"/><path d=\"M265 142 A30 30 0 0 1 325 142 Z\" fill=\"#2a2a2a\"/><g stroke=\"#262626\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle cx=\"100\" cy=\"145\" r=\"25\" fill=\"#2f2f2f\"/><circle cx=\"295\" cy=\"145\" r=\"25\" fill=\"#2f2f2f\"/></g><g fill=\"#c9ced3\" stroke=\"#262626\" stroke-width=\"2\"><circle cx=\"100\" cy=\"145\" r=\"12\"/><circle cx=\"295\" cy=\"145\" r=\"12\"/></g><g fill=\"#262626\"><circle cx=\"100\" cy=\"145\" r=\"3.5\"/><circle cx=\"295\" cy=\"145\" r=\"3.5\"/></g>"}
};
const KW={
 suv:['tiguan','t-roc','troc','t-cross','tcross','taigo','touareg','tayron','id.4','id4','id.5','id5','id.6','q2','q3','q4','q5','q6','q7','q8','e-tron','etron','kodiaq','karoq','kamiq','enyaq','elroq','epiq','ateca','arona','tarraco','formentor','terramar','tavascan','cayenne','macan','bentayga','urus',
  'x1','x2','x3','x4','x5','x6','x7','xm','ix','ix1','ix2','ix3','countryman','cullinan','gla','glb','glc','gle','gls','g-klasse','eqa','eqb','eqc','ml','#1','#3','#5',
  'kuga','puma','explorer','mach-e','ecosport','edge','bronco','mokka','grandland','crossland','frontera','2008','3008','5008','c3 aircross','c5 aircross','ds 3','ds 7','tonale','stelvio','junior','600','500x','renegade','compass','avenger','wrangler','grand cherokee','grecale','levante','purosangue','c10',
  'captur','arkana','austral','rafale','symbioz','scenic','duster','bigster','spring','rav4','c-hr','chr','yaris cross','corolla cross','highlander','land cruiser','bz4x','urban cruiser','ux','nx','rx','lbx','rz',
  'qashqai','juke','x-trail','ariya','cx-3','cx-30','cx-5','cx-60','cx-80','mx-30','hr-v','zr-v','cr-v','e:ny1','forester','outback','solterra','crosstrek','xv','vitara','s-cross','jimny','across','outlander','eclipse cross','asx',
  'tucson','kona','santa fe','bayon','ioniq 5','ioniq 7','inster','sportage','sorento','niro','ev3','ev5','ev9','stonic','xceed','gv60','gv70','gv80',
  'xc40','xc60','xc90','ex30','ex40','ex90','ec40','c40','polestar 3','polestar 4','lynk & co 01','zeekr 7x','zeekr x','model y','model x','atto 2','atto 3','seal u','sealion','tang','zs','hs','ehs','marvel r','zs ev',
  'defender','discovery','range rover','evoque','velar','e-pace','f-pace','i-pace','dbx','torres','tivoli','korando','rexton','g6','g9'],
 van:['transporter','multivan','caravelle','crafter','caddy','buzz','california','touran','sharan','alhambra','bus','grand california','t6','t7','vito','v-klasse','sprinter','citan','eqv','evito','t-klasse',
  'transit','tourneo','custom','kangoo','trafic','master','express','partner','rifter','expert','traveller','boxer','berlingo','jumpy','spacetourer','jumper','combo','vivaro','movano','zafira','doblo','ducato','scudo','ulysse',
  'proace','hiace','nv200','primastar','interstar','townstar','staria','carnival','daily','2er active tourer','active tourer','b-klasse'],
 kombi:['variant','combi','avant','kombi','sportstourer','sports tourer','estate','sportwagen','sportsvan','shooting','alltrack','touring','t-modell','sw','break','v60','v90','cross country','tourer','station wagon','fastback'],
 pickup:['amarok','pick-up','pickup','hilux','ranger','navara','l200','d-max','maverick','gladiator','musso','x-klasse','f-150'],
 coupe:['arteon','tt','r8','a5','a7','taycan','911','718','cayman','boxster','continental','scirocco','e-tron gt','coupe','coupé','cabrio','cabriolet','roadster','spider','spyder','z4','m2','m4','m8','i8','amg gt','sl','slk','slc','clk','cls',
  'gr86','gr yaris','supra','mx-5','mustang','f-type','a110','huracan','huracán','revuelto','temerario','roma','296','sf90','12cilindri','vantage','db12','mc20','gr supra','brz','polestar 1','rcz','4c'],
 limousine:['passat','jetta','a4','a6','a8','superb','octavia','id.7','id7','panamera','flying spur','limousine','3er','5er','7er','i4','i5','i7','c-klasse','e-klasse','s-klasse','cla','eqe','eqs','model 3','model s','polestar 2','seal',
  'camry','mazda6','mazda 6','insignia','mondeo','talisman','giulia','ghibli','quattroporte','ioniq 6','s60','s90','lexus es','lexus ls','lexus is','c5 x','508','mirai','k5','stinger','g70','g80','g90','xe','xf','ghost','phantom','han'],
 kompakt:['polo','golf','up','up!','e-up','id.3','id3','id.2','id. polo','fabia','scala','citigo','ibiza','leon','born','raval','a1','a2','a3','1er','2er','i3','mini','cooper','one','a-klasse','clio','twingo','zoe','megane','mégane','r5','r4','sandero','logan','jogger',
  '108','208','308','c1','c3','c4','corsa','astra','adam','karl','fiesta','focus','ka','yaris','aygo','aygo x','corolla','auris','prius','i10','i20','i30','ioniq','picanto','rio','ceed','proceed','micra','leaf','note','mazda2','mazda3','mazda 2','mazda 3',
  'swift','baleno','ignis','celerio','space star','colt','civic','jazz','honda e','500','500e','panda','tipo','punto','ypsilon','mito','mg3','mg4','dolphin','fortwo','forfour','ds 4','fabia combi','i30 fastback','cooper se']};
/* Karosserie nur aus dem Modell erraten (ohne Rückfall) – für das Vorbelegen im Formular */
function bodyGuess(model,variant){const s=((model||'')+' '+(variant||'')).toLowerCase().trim();if(!s)return'';
 for(const k of ['pickup','van','kombi','suv','coupe','limousine','kompakt'])if(KW[k].some(w=>new RegExp('(^|[^a-z0-9#])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9])').test(s)))return k;return''}
/* NHTSA-Karosserieklasse → eigene Karosserie */
const bodyNhtsa=c=>{c=String(c||'').toLowerCase();return /pickup/.test(c)?'pickup':/van|bus/.test(c)?'van':/wagon/.test(c)?'kombi':/sport utility|suv|crossover/.test(c)?'suv':/coupe|convertible|cabriolet|roadster/.test(c)?'coupe':/sedan|saloon/.test(c)?'limousine':/hatchback/.test(c)?'kompakt':''};
function bodyOf(v){if(v.body&&BODIES[v.body])return v.body;return bodyGuess((v.model||'')+' '+(v.type||''),v.variant)||'kompakt'}
const colHex=v=>v.colorHex||(COLORS.find(c=>c[0]===v.color)||[])[1]||'#9aa3ad';
const okPhoto=p=>typeof p==='string'&&p.length<400000&&/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(p);
const nums=p=>p.match(/-?\d+(\.\d+)?/g).map(Number);
function carSVG(v,cls){
 if(okPhoto(v.photo))return`<img class="${cls||'car'} photo" src="${v.photo}" alt="Foto ${E(v.brand)} ${E(v.model)}" decoding="async">`;
 const t=BODIES[bodyOf(v)],c=v.colorHex||COLORS.some(x=>x[0]===v.color)?colHex(v):t.def;
 return`<svg class="${cls||'car'}" viewBox="12 24 376 158" role="img" aria-label="Skizze ${E(v.brand)} ${E(v.model)}${v.color?', '+E(v.color):''}">${t.svg.replace('{C}',c)}</svg>`}

/* ---------- Zustand ---------- */
const DEF={wk:42,v12:12.5,hv:25,tire:3.5,tireM:2.3};
const S={veh:[],tasks:[],prob:[],log:[],cfg:{...DEF},view:'dash',cv:'month',cd:TD(),q:'',fl:'',sel:null,tab:'plan',planF:'open',selMode:false,pick:new Set(),vis:[],openG:new Set(),tourR:'due',tourL:'',acct:null,uid:null,ready:{veh:0,tasks:0},migrated:false};
let db=null;
const me=()=>S.acct?S.acct.name:'unbekannt';

/* ---------- Pflegeplan (TQS Anlage 1, 3.2) ---------- */
/* Plan reicht immer bis Jahresende in 2 Jahren (2026 → 31.12.2028); am 1. Jänner wird er für alle Fahrzeuge um ein Jahr verlängert. Mindestens 2 Jahre nach Eingang. */
/* Eingangsdatum gültig? Nur JJJJ-MM-TT mit Jahr 2000 bis nächstes Jahr. Beim Eintippen entstehen sonst Werte wie 0001 oder 20261,
   aus denen kein Datum wird – die Plan-Schleifen liefen dann endlos und die Seite hing. */
const okDeliv=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const y=+s.slice(0,4),d=new Date(s+'T12:00:00');return y>=2000&&y<=new Date().getFullYear()+1&&!isNaN(d)&&iso(d)===s};
const planEnd=v=>{const a=addM(okDeliv(v.deliv)?v.deliv:TD(),24),b=(new Date().getFullYear()+2)+'-12-31';return a>b?a:b};
/* Erhaltungsladung: Zeiträume, in denen die 12V-Batterie am Ladegerät hängt (beendete in chgIv, laufender ab chgOn) */
function chgIvs(v){const d=v.deliv,BIG='9999-12-31',L=(Array.isArray(v.chgIv)?v.chgIv:[]).map(x=>[x&&x.a,x&&x.b]);if(v.chg)L.push([v.chgOn||d,BIG]);
 return L.filter(([a,b])=>a&&b).map(([a,b])=>[a<d?d:a,b]).filter(([a,b])=>b>a).sort((x,y)=>x[0]<y[0]?-1:1)}
const ROLES={sef:['SEF','Serviceersatzfahrzeug'],vfw:['VFW','Vorführwagen'],lzm:['LZM','Langzeitmiete'],sonst:['Sonstiges','Sonstiges']};
/* „Wartung aussetzen“ (jedes Fahrzeug, z. B. unterwegs, beim Kunden): Auto bleibt in der Liste, seine Termine zählen nirgends (Dashboard, Rundgang, Kalender, E-Mails) */
const paused=v=>!!(v&&v.pause);
const vrole=v=>v&&ROLES[v.role]?`<span class="vrole" title="${ROLES[v.role][1]}">${ROLES[v.role][0]}</span>`:'';
const vroleT=v=>v&&ROLES[v.role]?` (${ROLES[v.role][0]})`:'';
const roleL=v=>v&&ROLES[v.role]?ROLES[v.role][1]+(ROLES[v.role][0]!==ROLES[v.role][1]?` (${ROLES[v.role][0]})`:'')+(paused(v)?' · Wartung ausgesetzt':''):'–';
const artL=v=>v&&v.used?'Gebrauchtwagen':'Neuwagen';
/* Übergabe (nur Neuwagen): hand 'done' | 'open' | '' (nicht erfasst), handAt = Datum der Übergabe */
const handTxt=v=>v.used?'–':v.hand==='done'?'erledigt'+(v.handAt?' am '+fmt(v.handAt):''):v.hand==='open'?'ausständig':'nicht erfasst';
const handPill=v=>v.used?'<span class="f-dash">–</span>':v.hand==='done'?`<span class="pill s-ok">erledigt${v.handAt?' '+fmt(v.handAt).slice(0,6):''}</span>`:v.hand==='open'?'<span class="pill s-wa">ausständig</span>':'<span class="muted">nicht erfasst</span>';
/* Erhaltungsladung im Protokoll: Zeiträume am Ladegerät mit konstant 12,76 V (laufender Zeitraum bis heute) */
const CHG_V=12.76;
function chgPeriods(v){const T=TD();return okDeliv(v.deliv)?chgIvs(v).filter(([a])=>a<=T).map(([a,b])=>({a,b:b>T?T:b,open:b>T})):[]}
/* Messpunkte + Ladezeiträume für die Grafik, nach Datum sortiert (Abstecken vor einer Messung am selben Tag, Anstecken danach) */
function chgMerge(rs,per){const P=[...rs.map(r=>({...r,rk:1}))];per.forEach(p=>{P.push({v:CHG_V,d:p.a,syn:'a',rk:2,per:p});P.push({v:CHG_V,d:p.b,syn:'b',rk:0,per:p})});
 return P.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:x.rk-y.rk)}
const chgTxt=v=>{if(v.chg)return`aktiv seit ${fmt(v.chgOn||v.deliv)}`;const l=(Array.isArray(v.chgIv)?v.chgIv:[]).slice(-1)[0];return l?`aus seit ${fmt(l.b)}`:'aus'};
function planFor(v){const out=[];if(!okDeliv(v.deliv)||v.archived)return out;const d=v.deliv,hv=v.hyb||v.ev;
 if(hv)out.push({k:'hv0',cat:'hv',t:'HV-Batterie prüfen',w:'≤ 14 Tage nach Eingang',due:addD(d,14)});
 out.push({k:'pflege',cat:'folie',t:'Folie applizieren (falls erforderlich)',w:'≤ 14 Tage nach Eingang',due:addD(d,14)});
 out.push({k:'r30',cat:'reifen',t:'Reifendruck kontrollieren',w:'30 Tage nach Eingang',due:addD(d,30)});
 const pend=planEnd(v),BIG='9999-12-31';
 for(let m=3;m<=600&&addM(d,m)<=pend;m+=3){const due=addM(d,m),w=`${m} Monate nach Eingang`;
  if(hv)out.push({k:'h'+m,cat:'hv',t:'HV-Batterie prüfen / laden',w,due});
  out.push({k:'f'+m,cat:'bremse',t:'Bremsen freibremsen',w,due});
  /* 'r30' ist schon der Reifendruck 30 TAGE nach Eingang – der nach 30 MONATEN braucht einen eigenen Schlüssel.
     Sonst teilten sich beide dieselbe Maßnahme, der Abgleich schrieb sie abwechselnd auf beide Termine um
     und die Zahl der überfälligen Maßnahmen sprang bei jedem Neuladen. */
  if(m%6===0)out.push({k:m===30?'r30m':'r'+m,cat:'reifen',t:'Reifendruck kontrollieren',w,due});
  if(m%12===0)out.push({k:'s'+m,cat:'reinigung',t:'Fahrzeugschmutz entfernen (Säuberung)',w,due});}
 /* 12V-Batterie: alle X Wochen ab Eingang – ausgenommen Zeiträume mit aktiver Erhaltungsladung (Ladegerät angesteckt).
    Nach dem Abstecken beginnt die Reihe neu ab diesem Tag. Schlüssel 'c' (der frühere Transport-/Schauraum-Plan nutzte 'b'/'w'). */
 {const step=Math.max(7,+S.cfg.wk||42),wk=Math.round(step/7),gaps=[];let cur=d;
  for(const [a,b] of chgIvs(v)){if(a>cur)gaps.push([cur,a]);if(b>cur)cur=b}if(cur<pend)gaps.push([cur,BIG]);
  let k=0;for(const [a,b] of gaps){const lab=a===d?'Eingang':'Ende Erhaltungsladung';
   for(let i=1;i<=1000;i++){const due=addD(a,i*step);if(!(due<=pend)||due>=b)break;k++;out.push({k:'c'+k,cat:'b12',t:'12V-Batterie pflegen',w:`alle ${wk} Wochen ab ${lab} (${fmt(a)}) · ${i}. Termin`,due})}}}
 /* Sonntage und österreichische Feiertage vermeiden */
 for(const x of out)x.due=werktag(x.due);
 return out}
async function pool(fns,n){let i=0;const run=async()=>{while(i<fns.length){const f=fns[i++];await f()}};await Promise.all(Array.from({length:Math.min(n||6,fns.length)},run))}
const syncing={};
/* Fahrzeuge aus der Zeit vor der Umstellung (Transport-/Schauraummodus) haben pvAt: Termine davor bleiben, wie sie sind –
   der Abgleich legt nur ab diesem Tag an, ändert und löscht. Ohne Umstellung (pv≠2) kein Abgleich, damit nichts rückwirkend entsteht. */
async function sync(v){if(syncing[v.fin])return syncing[v.fin];if(v.pv!==2)return{add:0,del:0,total:0};
 const p=(async()=>{const cut=v.pvAt||'',want=planFor(v).filter(x=>x.due>=cut),keys=new Set(want.map(x=>x.k)),mine=RAW.tasks.filter(t=>t.fin===v.fin),ops=[];let add=0,del=0;
  for(const t of mine)if(t.status==='Offen'&&!t.manual&&!t.removed&&!keys.has(t.k)&&t.due>=cut){del++;ops.push(()=>db.doc('tasks/'+t._id).delete())}
  for(const x of want){const id=v.fin+'_'+x.k,cur=mine.find(t=>t._id===id);
   /* Neu anlegen nur, wenn es die Maßnahme auf dem Server wirklich noch nicht gibt – sonst würde eine anderswo
      erledigte Maßnahme wieder auf „Offen" zurückgesetzt */
   if(!cur){add++;ops.push(async()=>{const r=db.doc('tasks/'+id),sn=await r.get({source:'server'}).catch(()=>null);if(!sn||sn.exists)return;
    await r.set({fin:v.fin,k:x.k,cat:x.cat,title:x.t,when:x.w,due:x.due,status:'Offen',done:'',who:'',val:'',note:''})})}
   else if(cur.status!=='Erledigt'&&!cur.removed&&cur.due>=cut&&(cur.due!==x.due||cur.title!==x.t||cur.when!==x.w||cur.cat!==x.cat))ops.push(()=>db.doc('tasks/'+id).update({due:x.due,title:x.t,when:x.w,cat:x.cat}))}
  await pool(ops,6);return{add,del,total:want.length}})();
 syncing[v.fin]=p;try{return await p}finally{delete syncing[v.fin]}}

/* ---------- Status ---------- */
const st=t=>{if(t.status==='Erledigt')return['s-ok','Erledigt'];if(t.due<TD())return['s-ba','Überfällig'];if(t.status==='In Bearbeitung')return['s-wa','In Bearbeitung'];if(t.due<=addD(TD(),7))return['s-wa','Bald fällig'];return['s-gr','Geplant']};
/* Standorte (Betriebe): alle Daten liegen roh in RAW, S.veh/S.tasks/S.prob/S.log zeigen nur den gewählten Standort.
   Fahrzeuge ohne Standort gehören zum ersten Standort der Liste. */
const RAW={veh:[],tasks:[],prob:[],log:[],notes:[]};
const SITES=()=>{const s=((S.cfg&&S.cfg.sites)||[]).filter(Boolean);return s.length?s:[TEN&&TEN.domain&&TEN.domain!=='autohaus-reiser.at'?'Hauptstandort':'Mondsee']};
/* Altes Feld „Bereich“ (loc) kann den Standort enthalten (früherer Import/alte Eingabe). Nennt es einen anderen Standort und ist
   im Feld site nichts oder nur der erste Standort (Vorgabe) eingetragen, gilt der Bereich. Ein bewusst gewählter Standort hat Vorrang. */
const locSite=v=>{const l=String(v&&v.loc||'').trim().toLowerCase();return l?SITES().find(x=>x.trim().toLowerCase()===l)||'':''};
const siteOf=v=>{const L=SITES(),s=v&&v.site&&L.includes(v.site)?v.site:L[0];return s===L[0]&&locSite(v)||s};
function applySite(){const L=SITES();if(!S.site&&!DEMO)try{S.site=localStorage.getItem('tqsSite')||''}catch(e){}if(S.site!=='*'&&!L.includes(S.site))S.site=L[0];
 const all=S.site==='*',vs=all?RAW.veh:RAW.veh.filter(v=>siteOf(v)===S.site),fins=new Set(vs.map(v=>v.fin));
 S.veh=vs;S.taskAll=all?RAW.tasks:RAW.tasks.filter(t=>fins.has(t.fin));S.tasks=S.taskAll.filter(t=>!t.removed);
 S.prob=all?RAW.prob:RAW.prob.filter(x=>!x.fin||fins.has(x.fin));
 S.notes=(all?RAW.notes:RAW.notes.filter(x=>x.fin?fins.has(x.fin):(x.site||L[0])===S.site)).slice().sort((a,b)=>(b.at||'').localeCompare(a.at||''));S.log=all?RAW.log:RAW.log.filter(x=>!x.fin||fins.has(x.fin))}
function setSite(x,quiet){if(DEMO)x=DEMO_SITE;S.site=x;if(!DEMO)try{localStorage.setItem('tqsSite',x)}catch(e){}applySite();S.fl='';S.sel=null;if(S.view==='veh')S.view='dash';render();
 if(!quiet)toast(x==='*'?'Alle Standorte werden angezeigt.':`Standort: ${x}`)}
const siteLbl=()=>S.site==='*'?'Alle Standorte':S.site;
const veh=f=>RAW.veh.find(v=>v.fin===f)||{};
/* Stellplatz: ein Feld (spot). Ältere Fahrzeuge haben evtl. noch einen Bereich (loc) – dann „Bereich · Stellplatz“ */
const place=v=>{if(!v)return'';const l=String(v.loc||'').trim(),s=String(v.spot||'').trim(),lk=l.toLowerCase();
 /* alter Bereich zählt nicht, wenn er nur der Standortname ist (früherer Import: Spalte „Standort“) oder schon im Stellplatz steht */
 const skip=!l||isRoleWord(l)||[...SITES(),siteOf(v),v.site].some(x=>String(x||'').trim().toLowerCase()===lk)||s.toLowerCase().startsWith(lk);
 const sp=isRoleWord(s)?'':s;return skip?sp:[l,sp].filter(Boolean).join(' · ')};
/* „VFW“, „SEF“, „Vorführwagen“ … ist eine Verwendung, kein Stellplatz (alte Einträge im Feld Bereich/Stellplatz) */
const isRoleWord=x=>{x=String(x||'').trim().toLowerCase().replace(/[\s.\-]+/g,'');return!!x&&Object.values(ROLES).some(r=>r.some(n=>n.toLowerCase().replace(/[\s.\-]+/g,'')===x))};
/* Gruppe eines Stellplatzes für Rundgang und Hofplan: „Halle 2 · 14“ → Halle 2, „GW Platz 3“ → GW Platz, „A04“ → A, „GW Platz“ → GW Platz */
function placeSplit(s){s=String(s||'').trim();if(!s)return{z:'',r:'',dot:0};const i=s.lastIndexOf('·');if(i>0)return{z:s.slice(0,i).trim(),r:s.slice(i+1).trim(),dot:1};
 const m=s.match(/^(.*?)(\d{1,3})$/);if(m)return{z:m[1].replace(/[\s\-–,:/#]+$/,'').trim(),r:s,dot:0};return{z:s,r:'',dot:0}}
const placeZone=v=>placeSplit(place(v)).z;
const vname=v=>`${E(v.brand)} ${E(v.model)}`.trim()||'Fahrzeug';
const SKN=()=>document.documentElement.dataset.skin||'',NSK=()=>!!SKN(),HSK=()=>['vitrine','wegweiser','armatur'].includes(SKN()),
activeTasks=()=>{const ids=new Set(S.veh.filter(v=>!v.archived&&!paused(v)).map(v=>v.fin));return S.tasks.filter(t=>ids.has(t.fin))};
const log=(fin,text)=>db.collection('log').add({fin,text,by:me(),at:new Date().toISOString()}).catch(()=>{});
/* Messwerte: 12V-Spannung, HV-Ladezustand, Reifendruck.
   Beim Reifendruck gibt es zwei Untergrenzen: stehende Fahrzeuge (tire) und SEF/VFW, die laufend gefahren werden (tireM). */
const moved=v=>!!v&&(v.role==='sef'||v.role==='vfw'),tireThr=v=>moved(v)?(S.cfg.tireM??2.3):(S.cfg.tire??3.5);
const measPh=(c,v)=>c==='reifen'&&moved(v)?'z. B. 2,5':MEAS[c].ph;
const MEAS={
 b12:{u:'V',d:2,lbl:'Gemessene Spannung 12V-Batterie (Volt)',ql:'Gemessene Spannung (Volt)',ph:'z. B. 12,6',max:20,err:'Bitte eine Spannung in Volt eingeben, z. B. 12,6.',thr:()=>S.cfg.v12,td:1,bad:'Bitte Laden!',badS:'Laden!',gl:'Ladegrenze',hint:()=>`Unter ${nf(S.cfg.v12,1)} V muss die Batterie geladen werden.`,warn:'Wert unter der Ladegrenze: Bitte Laden!'},
 hv:{u:'%',d:0,lbl:'Ladezustand HV-Batterie (%)',ql:'Ladezustand HV-Batterie (%)',ph:'z. B. 68',max:100,err:'Bitte einen Prozentwert zwischen 0 und 100 eingeben.',thr:()=>S.cfg.hv,td:0,bad:'Bitte Laden!',badS:'Laden!',gl:'Ladegrenze',hint:()=>`Unter ${nf(S.cfg.hv)} % muss die HV-Batterie geladen werden.`,warn:'Wert unter der Ladegrenze: Bitte Laden!'},
 reifen:{u:'bar',d:1,lbl:'Gemessener Reifendruck (bar)',ql:'Gemessener Reifendruck (bar)',ph:'z. B. 3,5',max:8,err:'Bitte den Reifendruck in bar eingeben, z. B. 3,5.',thr:v=>tireThr(v),td:1,bad:'Bitte Reifendruck erhöhen',badS:'Erhöhen!',gl:'Untergrenze',hint:v=>`${moved(v)?ROLES[v.role][0]+': ':''}Unter ${nf(tireThr(v),1)} bar muss der Reifendruck erhöht werden.`,warn:'Wert unter der Untergrenze: Bitte Reifendruck erhöhen!'}};
/* Skala der Reifendruck-Verläufe: bei SEF/VFW tiefer, damit die Grenzlinie nicht am Rand klebt */
const tireAx=v=>moved(v)?{min:2,max:3.5}:{min:2.5,max:4};
const isMeas=c=>!!MEAS[c],lowV=(c,n,v)=>n!=null&&isMeas(c)&&n<MEAS[c].thr(v);
const valOk=(c,n)=>n!=null&&n>=0&&n<=MEAS[c].max;
/* Einmalig: bei erledigten Reifendruck-Maßnahmen den Wert aus der Bemerkung als Messwert übernehmen */
function tireFromNote(n){if(!n)return null;const s=String(n).replace(/(\d),(\d)/g,'$1.$2');
 const auf=s.match(/auf\s*(\d+(?:\.\d+)?)\s*(?:bar)?/i);if(auf){const x=+auf[1];if(x>=1&&x<=6)return x}
 const xs=[...s.matchAll(/(\d+(?:\.\d+)?)\s*(bar)?/gi)].filter(m=>m[2]||m[1].includes('.')).map(m=>+m[1]).filter(x=>x>=1&&x<=6);
 return xs.length?Math.min(...xs):null}
async function tireMigrate(){if(DEMO||S.cfg.tireMig)return;const ts=RAW.tasks.filter(t=>catOf(t)==='reifen'&&t.status==='Erledigt'&&pnum(t.val)==null&&t.note&&tireFromNote(t.note)!=null);let n=0,fail=0;
 await pool(ts.map(t=>async()=>{const x=tireFromNote(t.note);t.note0=t.note;try{await db.doc('tasks/'+t._id).update({val:String(x),cat:'reifen',note:''});t.val=String(x);t.note='';n++;log(t.fin,`Reifendruck aus der Bemerkung übernommen: ${nf(x,1)} bar (${t.title}, erledigt ${fmt(t.done||t.due)}). Bisherige Bemerkung: „${t.note0||''}“`)}catch(e){fail++}}),6);
 if(!fail)try{await db.doc('settings/cfg').set({tireMig:new Date().toISOString(),tireMigN:n},{merge:true})}catch(e){}
 if(n)toast(`Reifendruck bei ${n} erledigten Maßnahmen aus der Bemerkung übernommen.`)}
/* Einmalig: bei den Maßnahmen, deren Reifendruck aus der Bemerkung übernommen wurde, die Bemerkung leeren (alter Text bleibt in der Historie) */
async function tireNoteClean(){if(DEMO||S.cfg.tireNoteMig)return;const ts=RAW.tasks.filter(t=>catOf(t)==='reifen'&&t.status==='Erledigt'&&t.note&&pnum(t.val)!=null&&tireFromNote(t.note)!=null&&Math.abs(tireFromNote(t.note)-pnum(t.val))<1e-9);let n=0,fail=0;
 await pool(ts.map(t=>async()=>{try{await db.doc('tasks/'+t._id).update({note:''});n++;log(t.fin,`${t.title} (erledigt ${fmt(t.done||t.due)}): Bemerkung entfernt, Reifendruck ${nf(pnum(t.val),1)} bar ist als Messwert eingetragen. Bisherige Bemerkung: „${t.note}“`)}catch(e){fail++}}),6);
 if(!fail)try{await db.doc('settings/cfg').set({tireNoteMig:new Date().toISOString(),tireNoteMigN:n},{merge:true})}catch(e){}
 if(n)toast(`Bemerkung bei ${n} Reifendruck-Maßnahmen entfernt – der Wert steht jetzt in der Spalte „Reifendruck“.`)}
function readings(fin){return S.tasks.filter(t=>(!fin||t.fin===fin)&&t.status==='Erledigt'&&isMeas(catOf(t))&&pnum(t.val)!=null).map(t=>({t,cat:catOf(t),v:pnum(t.val),d:t.done||t.due})).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
const low=r=>lowV(r.cat,r.v,r.cat==='reifen'?RAW.veh.find(v=>v.fin===r.t.fin):null);
/* Hängt die 12V-Batterie gerade am Ladegerät, zählt der letzte (ältere) 12V-Messwert nicht als „Batterie laden“ */
function battLow(){const last={};readings().filter(r=>r.cat==='b12'||r.cat==='hv').forEach(r=>{const v=veh(r.t.fin);if(!v.archived&&!paused(v)&&!(r.cat==='b12'&&v.chg))last[r.t.fin+r.cat]=r});return[...new Set(Object.values(last).filter(low).map(r=>r.t.fin))]}

/* ---------- Modal / Alert / Toast ---------- */
let modalLock=false;
/* Tastatur: Beim Öffnen springt der Fokus ins Fenster, Tab bleibt darin, beim Schließen geht er zurück zur Stelle davor.
   Die Seite wird bei jeder Änderung neu gezeichnet, deshalb wird das Element über seinen onclick-Text wiedergefunden. */
let mBack=null;
const fList=(r,k)=>[...document.querySelectorAll(r+' [onclick]')].filter(e=>e.getAttribute('onclick')===k);
function fMark(){const a=document.activeElement,o=a&&a.matches('button,a,[tabindex]')&&a.closest('#nav,#main,#tabbar')&&a.closest('[onclick]');if(!o)return null;const r='#'+a.closest('#nav,#main,#tabbar').id,k=o.getAttribute('onclick');return{r,k,i:fList(r,k).indexOf(o),me:o===a}}
function fBack(m){const a=document.activeElement;if(!m)return;if(a&&a.closest('#mod[hidden],#alrt[hidden]'))a.blur();if(document.activeElement!==document.body)return;const l=fList(m.r,m.k),o=l[m.i]||l[0],f=o&&(m.me?o:o.querySelector('button'));if(f&&f.offsetParent)f.focus({preventScroll:true})}
function mFocus(el){const m=fMark();if(m)mBack=m;const h=el.querySelector('h3');if(h)el.setAttribute('aria-label',h.textContent.trim());el.focus({preventScroll:true})}
function mReturn(){const m=mBack;mBack=null;fBack(m)}
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const m=!$('alrt').hidden?$('ab'):!$('mod').hidden?$('mb'):null;if(!m)return;
 const l=[...m.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex="0"]')].filter(x=>!x.disabled&&x.offsetParent);if(!l.length)return e.preventDefault();
 const a=document.activeElement,i=l.indexOf(a);if(e.shiftKey?i<=0:i===l.length-1||!m.contains(a)){e.preventDefault();l[e.shiftKey?l.length-1:0].focus()}});
function modal(h){modalLock=false;$('mb').classList.remove('wide');$('mb').innerHTML=h;$('mod').hidden=false;$('mb').scrollTop=0;const s=$('mb').querySelector('.sb');if(s)s.scrollTop=0;mFocus($('mb'))}
['mod','alrt'].forEach(id=>{const el=document.getElementById(id);if(el)new MutationObserver(()=>document.body.classList.toggle('mopen',['mod','alrt'].some(i=>{const x=document.getElementById(i);return x&&!x.hidden}))).observe(el,{attributes:true,attributeFilter:['hidden']})});
function closeM(){modalLock=false;if(typeof stopScan==='function')stopScan();$('mod').hidden=true;$('mb').innerHTML='';render();mReturn()}
/* Gesperrte Fenster (Fahrzeug anlegen/bearbeiten) schließen nur über „Abbrechen“ – Klick daneben oder Esc wackelt nur kurz */
function modalNudge(){const b=$('mb');b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge')}
$('mod').addEventListener('click',e=>{if(e.target.id==='mod'){if(modalLock)modalNudge();else closeM()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('alrt').hidden)closeA();else if(!$('mod').hidden){if(modalLock)modalNudge();else closeM()}}});
function chargeAlert(cat,v,fin){const x=veh(fin),tr=cat==='reifen';$('ab').innerHTML=`<div class="top">${IC.warn}<h3>${tr?'Bitte Reifendruck erhöhen!':'Bitte Laden!'}</h3></div><div class="bd">
 <div class="val num">${valTxt(cat,v)}</div>
 <p style="margin:0">${cat==='b12'?`Die 12V-Batterie liegt unter <b>${nf(S.cfg.v12,1)} V</b>.`:tr?`Der Reifendruck liegt unter <b>${nf(MEAS.reifen.thr(x),1)} bar</b>${moved(x)?` (Grenze für ${ROLES[x.role][0]})`:''}.`:`Die HV-Batterie liegt unter <b>${nf(S.cfg.hv)} %</b>.`}<br>${vname(x)}${vrole(x)} · <span class="mono">${E(fin)}</span></p>
 <button class="btn p" style="justify-content:center" onclick="closeA()">Verstanden</button></div>`;$('alrt').hidden=false;mFocus($('ab'));$('ab').querySelector('button').focus()}
function closeA(){$('alrt').hidden=true;render()}
let tT;function toast(m,undo){const t=$('toast');t.innerHTML='';const s=document.createElement('span');s.textContent=m;t.appendChild(s);
 if(undo){const b=document.createElement('button');b.className='undo';b.textContent='Rückgängig';b.onclick=async()=>{t.hidden=true;clearTimeout(tT);try{await undo()}catch(e){toast('Rückgängig nicht möglich.')}};t.appendChild(b)}
 t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>t.hidden=true,undo?8000:3600)}


/* ---------- Eingabelänge ----------
   Alle einzeiligen Textfelder (Text, Suche, Telefon) nehmen höchstens 35 Zeichen an – auch solche, die erst später
   in Fenstern erscheinen. Ausgenommen: E-Mail, Passwort, Zahlen/Datum und mehrzeilige Felder (Notizen, Beschreibungen).
   Felder mit kleinerer Grenze (Code, Baujahr) behalten ihre. */
const TXT_MAX=35;
function capInputs(){document.querySelectorAll('input:not([type]),input[type=text],input[type=search],input[type=tel]').forEach(i=>{const m=+i.getAttribute('maxlength')||0;if(!m||m>TXT_MAX)i.maxLength=TXT_MAX})}
(()=>{let q=0;const run=()=>{q=0;capInputs()};new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run)}).observe(document.documentElement,{childList:true,subtree:true});document.addEventListener('DOMContentLoaded',capInputs)})();
