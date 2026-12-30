/* suche.js – Suchen und springen: Strg+K oder / öffnet ein Feld für Fahrzeuge, Seiten und Aktionen. Dazu die Tastenkürzel der App. */
IC.search=SV('<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>');
const MAC=/Mac|iPhone|iPad/.test(navigator.platform||''),ALT=MAC?'⌥':'Alt ',CTRL=MAC?'⌘':'Strg ',KBD=()=>matchMedia('(any-pointer:fine) and (hover:hover)').matches;
const SEITEN=[['dash','Start',IC.dash],['tour','Rundgang',IC.route],['hof','Hofplan',IC.hof],['cal','Kalender',IC.cal,'termine woche monat'],['veh_l','Fahrzeuge',IC.car,'bestand liste autos'],['pk','Pickerl',IC.pk,'57a begutachtung plakette'],['prob','Probleme',IC.warn,'schaden mangel'],['notes','Notizen',IC.note]];
/* Kürzel einer Seite: Alt und ihre Nummer im Menü */
const keyOf=v=>{const i=SEITEN.findIndex(s=>s[0]===v);return i<0?'':ALT+(i+1)};
/* Zuletzt geöffnete Fahrzeuge (nur in diesem Browser-Tab, nur bis zum Abmelden) */
const recAdd=fin=>{const l=ls.get('tqsRec',1)||[];if(l[0]!==fin)ls.set('tqsRec',[fin,...l.filter(x=>x!==fin)].slice(0,5),1)};
let CM=null;
const cmPage=([v,l,ic,k])=>({t:l,ic,h:keyOf(v),s:(l+' '+(k||'')).toLowerCase(),run:()=>v==='veh_l'?goVeh(''):go(v)});
const cmActs=()=>[['Fahrzeug anlegen',IC.plus,()=>vehModal(),'neu hinzufügen auto',ALT+'N'],['FIN scannen',IC.scan,()=>scanModal(),'kamera barcode'],['Liste importieren',IC.up,()=>importModal(),'excel csv pdf'],['Problem melden',IC.warn,()=>probModal(),'schaden'],['Notiz schreiben',IC.note,()=>{go('notes');const n=$('ntx');if(n)n.focus()},'neu'],
 canTeam()&&['Auswertung',IC.stat,()=>go('stat'),'statistik'],canTeam()&&['Mitarbeiter',IC.user,()=>go('team'),'team benutzer einladen'],['Einstellungen',IC.set,()=>go('set'),'design hell dunkel pflegeplan erinnerungen'],KBD()&&['Tastenkürzel',IC.bolt,()=>keysModal(),'tastatur shortcuts hilfe']].filter(Boolean).map(([t,ic,run,k,h])=>({t,ic,run,h:h||'',s:(t+' '+k).toLowerCase()}));
/* Fahrzeug als Treffer: Bild, Name, FIN, Stellplatz und Lage. Fahrzeuge anderer Standorte stehen mit ihrem Standort dabei */
const cmVeh=(v,X)=>{const s=X&&!v.archived&&(S.site==='*'||siteOf(v)===S.site)?vSt(v,X):null;return{v,run:()=>openVeh(v.fin),st:v.archived?['none','archiviert']:s?[s.k,s.l]:['none',siteOf(v)]}};
/* Treffer nach Güte: FIN- oder Kennzeichen-Ende genau getippt, dann Wortanfang im Namen, dann der Rest; Archiv zuletzt */
function cmFind(q){const w=q.toLowerCase().trim().split(/\s+/).filter(Boolean),X=hIdx();
 if(!w.length){const R=(ls.get('tqsRec',1)||[]).map(f=>RAW.veh.find(v=>v.fin===f)).filter(v=>v&&!(S.view==='veh'&&v.fin===S.sel));return[['Zuletzt geöffnet',R.map(v=>cmVeh(v,X))],['Seiten',SEITEN.map(cmPage)],['Aktionen',cmActs()]]}
 const roh=w.join('').replace(/[-·]/g,''),hit=s=>w.every(x=>s.includes(x)),V=[];
 RAW.veh.forEach(v=>{const fin=v.fin.toLowerCase(),kz=String(v.plate||'').toLowerCase().replace(/[\s-]/g,''),name=[v.brand,v.model,v.variant].join(' ').toLowerCase(),h=[name,fin,v.plate,v.nr,v.color,place(v),siteOf(v),(ROLES[v.role]||[])[0]].join(' ').toLowerCase();
  const zn=roh.length>2&&(fin.includes(roh)||kz.includes(roh));if(!zn&&!hit(h))return;
  V.push([(v.archived?100:0)+(S.site!=='*'&&siteOf(v)!==S.site?20:0)+(roh.length>2&&(fin.endsWith(roh)||kz===roh)?0:zn?1:w.every(x=>name.split(/\s+/).some(n=>n.startsWith(x)))?2:5),v])});
 V.sort((a,b)=>a[0]-b[0]||NAT.compare(a[1].brand+a[1].model,b[1].brand+b[1].model));
 return[['Fahrzeuge',V.slice(0,8).map(x=>cmVeh(x[1],X)),V.length],['Seiten',SEITEN.map(cmPage).filter(x=>hit(x.s))],['Aktionen',cmActs().filter(x=>hit(x.s))]]}
function cmPaint(){const G=cmFind($('cmq').value).filter(g=>g[1].length),L=[];CM.i=0;
 $('cml').innerHTML=G.map(([t,l,n])=>`<div class="cm-g" role="group" aria-label="${t}"><h4>${t}${n>l.length?`<span>${l.length} von ${n}</span>`:''}</h4>${l.map(x=>{const i=L.push(x)-1,v=x.v;return`<div class="cm-i" role="option" id="cm${i}" data-i="${i}" aria-selected="${!i}">${v?`<span class="cm-p">${carSVG(v,'thumb')}</span><span class="cm-t"><b>${nameH(v)}</b>${vrole(v)}<span><s>${E(v.fin.slice(0,-6))}</s><i>${E(v.fin.slice(-6))}</i>${place(v)?', '+E(place(v)):''}</span></span><span class="cm-s st-${x.st[0]}">${E(x.st[1])}</span>`:`<span class="cm-c">${x.ic}</span><span class="cm-t"><b>${x.t}</b></span>${x.h&&KBD()?`<kbd>${x.h}</kbd>`:''}`}</div>`}).join('')}</div>`).join('')||`<p class="empty">Nichts gefunden. Suche nach FIN, Modell, Kennzeichen, Farbe oder Stellplatz.</p>`;
 CM.L=L;$('cml').scrollTop=0;cmSel(0,1)}
function cmSel(i,still){const n=CM.L.length;if(!n){$('cmq').removeAttribute('aria-activedescendant');return}i=(i+n)%n;const a=$('cm'+CM.i),b=$('cm'+i);if(a)a.setAttribute('aria-selected','false');CM.i=i;b.setAttribute('aria-selected','true');$('cmq').setAttribute('aria-activedescendant','cm'+i);
 if(!still){const l=$('cml'),t=b.offsetTop-(i?6:40),u=b.offsetTop+b.offsetHeight+6;if(t<l.scrollTop)l.scrollTop=Math.max(0,t);else if(u>l.scrollTop+l.clientHeight)l.scrollTop=u-l.clientHeight}}
function cmGo(i){const x=CM&&CM.L[i];if(!x)return;closeM();x.run()}
function cmdOpen(kb){if(!S.acct||S.pickSite||$('app').hidden||!$('alrt').hidden||(!$('mod').hidden&&modalLock)||($('lb')&&!$('lb').hidden))return;CM={i:0,L:[]};ddClose();
 modal(`<h3 class="sr">Suchen</h3><div class="cm-h">${IC.search}<input id="cmq" type="text" role="combobox" aria-expanded="true" aria-controls="cml" aria-autocomplete="list" aria-label="Fahrzeug, Seite oder Aktion" placeholder="Fahrzeug, Seite oder Aktion" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button class="x" onclick="closeM()" aria-label="Schließen">×</button></div>
 <div class="cm-l" id="cml" role="listbox" aria-label="Treffer"></div>${KBD()?`<div class="cm-f"><span><kbd>↑</kbd><kbd>↓</kbd> auswählen</span><span><kbd>Enter</kbd> öffnen</span><span><kbd>Esc</kbd> schließen</span></div>`:''}`,{cls:'cmd',still:kb});
 const q=$('cmq'),l=$('cml');q.focus({preventScroll:true});cmPaint();q.addEventListener('input',cmPaint);
 q.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowUp:-1,PageDown:5,PageUp:-5}[e.key];if(d){e.preventDefault();const n=CM.L.length;cmSel(Math.abs(d)>1?Math.max(0,Math.min(n-1,CM.i+d)):CM.i+d)}else if(e.key==='Enter'&&!e.isComposing){e.preventDefault();cmGo(CM.i)}});
 let mx=-1,my=-1;l.addEventListener('mousemove',e=>{if(e.clientX===mx&&e.clientY===my)return;mx=e.clientX;my=e.clientY;const t=e.target.closest('.cm-i');if(t&&+t.dataset.i!==CM.i)cmSel(+t.dataset.i,1)});
 l.addEventListener('click',e=>{const t=e.target.closest('.cm-i');if(t)cmGo(+t.dataset.i)})}
/* ---------- Tastenkürzel ---------- */
function keysModal(){const R=[['Suchen',[CTRL+'K','/']],...SEITEN.map(s=>[s[1],[keyOf(s[0])]]),['Fahrzeug anlegen',[ALT+'N']],['Fenster speichern',[CTRL+'Enter']],['Fenster schließen',['Esc']]];
 modal(`<header><div style="flex:1"><h3>Tastenkürzel</h3></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header><div class="sb"><dl class="keys">${R.map(([t,k])=>`<div><dt>${t}</dt><dd>${k.map(x=>`<kbd>${x}</kbd>`).join(' oder ')}</dd></div>`).join('')}</dl></div><footer><button class="btn p" onclick="closeM()">Schließen</button></footer>`)}
document.addEventListener('keydown',e=>{if(!S.acct||$('app').hidden||S.pickSite||e.isComposing)return;const t=e.target,tippt=t&&t.matches&&(t.matches('textarea,select,[contenteditable]')||t.matches('input:not([type=checkbox]):not([type=radio]):not([type=button])')),frei=$('mod').hidden&&$('alrt').hidden&&!($('lb')&&!$('lb').hidden),strg=e.ctrlKey||e.metaKey;
 if(strg&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('mod').hidden&&$('mb').classList.contains('cmd'))closeM();else cmdOpen(1);return}
 /* Speichern: der Hauptknopf im offenen Fenster, sonst die Notiz, die gerade geschrieben wird */
 if(strg&&e.key==='Enter'){const b=!$('mod').hidden?[...$('mb').querySelectorAll('footer .btn.p')].pop():t&&t.id==='ntx'?$('nsv'):null;if(b&&!b.disabled){e.preventDefault();b.click()}return}
 if(!frei)return;
 if(e.key==='/'&&!strg&&!e.altKey&&!tippt){e.preventDefault();cmdOpen(1);return}
 if(e.altKey&&!strg&&!e.shiftKey){const n=/^Digit([1-8])$/.exec(e.code);if(n){e.preventDefault();const v=SEITEN[n[1]-1][0];v==='veh_l'?goVeh(''):go(v)}else if(e.code==='KeyN'){e.preventDefault();vehModal()}}});
