/* heft.js – Design „Serviceheft“ (data-skin="heft"): Navigation, Startseite mit Wochenleiste, Fahrzeugtabelle mit Sortierung,
   Fahrzeugakte mit Liste daneben, Stempelfelder. Farben, Schrift und Abstände stehen in css/heft.css.
   Rundgang, Kalender und Hofplan verwenden denselben Aufbau wie „Prüfstand“ (js/arbeitsliste.js, js/hofplan.js). */
/* ---------- Navigation: links am Computer, oben/unten am Handy ---------- */
function navH(late,pr){const on=v=>S.view===v||(v==='veh_l'&&S.view==='veh'),pkc=pkCount(),n=S.veh.filter(v=>!v.archived).length;
 const b=(v,l,ic,c,k,act)=>`<button class="nv${on(v)?' on':''}"${on(v)?' aria-current="page"':''} onclick="${act||`go('${v}')`}" title="${l}">${ic}<span class="lb">${l}</span>${c?`<span class="nv-c${k?' '+k:''}">${c}</span>`:''}</button>`;
 return`<div class="ng" role="group" aria-label="Arbeit">${b('dash','Start',IC.dash,late,'r')}${b('tour','Rundgang',IC.route)}${b('hof','Hofplan',IC.hof)}${b('cal','Kalender',IC.cal)}</div>
 <div class="ng" role="group" aria-label="Bestand">${b('veh_l','Fahrzeuge',IC.car,n,'',"goVeh('')")}${b('pk','Pickerl',IC.pk,pkc,'r')}${b('prob','Probleme',IC.warn,pr,'r')}${b('notes','Notizen',IC.note)}</div>
 <div class="ng ng-e" role="group" aria-label="Verwaltung">${b('imp','Liste importieren',IC.up,0,'','importModal()')}${canTeam()?b('stat','Auswertung',IC.stat)+b('team','Mitarbeiter',IC.user):''}${b('set','Einstellungen',IC.set)}</div>`}

/* Reihenfolge wie am Bildschirm: Standort und Scannen vor den Seiten (auch für die Tastatur) */
function navFix(){const n=$('nav'),l=n.querySelector('.nl');n.insertBefore(n.querySelector('.sitem'),l);n.insertBefore(n.querySelector('.scanb'),l)}

/* ---------- Wochenleiste: Rückstand und die nächsten Tage als Strichliste (fünf Striche = ein Bündel) ---------- */
function tally(n,max=15){const m=Math.min(n,max);let h='';for(let i=0;i<m;i+=5){const k=Math.min(5,m-i);h+=`<i class="ty${k===5?' v':''}">${'<b></b>'.repeat(Math.min(k,4))}</i>`}return`<span class="tally" aria-hidden="true">${h}${n>max?'<em>+</em>':''}</span>`}
function weekH(op,late){const T=TD(),D=x=>new Date(x+'T12:00:00');
 return`<div class="wk" role="group" aria-label="Fällige Maßnahmen je Tag"><button class="wk-c wk-l${late.length?' on':''}" onclick="S.tourR='due';S.tourL='';go('tour')"><span class="wk-d">überfällig</span><span class="wk-n num">${late.length}<span class="sr"> ${late.length===1?'Maßnahme':'Maßnahmen'}</span></span>${tally(late.length)}</button>
 ${[...Array(14)].map((_,i)=>{const d=addD(T,i),n=op.filter(t=>t.due===d).length,x=D(d),w=x.toLocaleDateString('de-AT',{weekday:'short'}).replace('.','').slice(0,2),we=[0,6].includes(x.getDay());
  return`<button class="wk-c${i?'':' td'}${we?' we':''}${n?'':' z'}" onclick="S.cv='day';S.cd='${d}';go('cal')" title="${x.toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long'})}"><span class="wk-d">${i?`${w} <small>${x.getDate()}.</small>`:'heute'}</span><span class="wk-n num">${n}<span class="sr"> ${n===1?'Maßnahme':'Maßnahmen'}</span></span>${tally(n,10)}</button>`}).join('')}</div>`}

/* ---------- Startseite: die Überschrift sagt, was los ist; darunter die Arbeit ---------- */
function dashH({T,a,op,bl,pr,late,nxA,glA,greet,dstr}){const nv=glA.length,td=op.filter(t=>t.due===T).length,gl=S.selMode?glA:glA.slice(0,6),nx=byVeh(nxA.slice(0,6));
 const ti=!a.length?'Noch keine Fahrzeuge':nv?`${pl(nv,'Fahrzeug ist','Fahrzeuge sind')} überfällig`:td?`${pl(td,'Maßnahme','Maßnahmen')} heute fällig`:'Alles im Plan';
 const add=dd(IC.plus+'<span class="l-d">Fahrzeug</span>'+IC.chevd,[[IC.plus,'Fahrzeug anlegen','vehModal()'],[IC.scan,'FIN scannen','scanModal()'],'-',[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()']],{b:'addb',title:'Fahrzeug hinzufügen'});
 const ho=a.filter(v=>!v.used&&v.hand==='open').length,chg=a.filter(v=>v.chg).length,ne=a.filter(v=>!v.used).length,thr=String(MEAS.b12.thr()).replace('.',',');
 const q=(l,s,n,go,w)=>`<button class="qr${n?'':' z'}" onclick="${go}"><span>${l}${s?`<small>${s}</small>`:''}</span><b class="num${w&&n?' w':''}">${n}</b></button>`;
 return`<div class="head"><h2>${ti}<span class="eye">${greet}, ${E(me().split(' ')[0])}. ${dstr}</span></h2>${add}${nv||td?`<button class="btn p l-d" onclick="S.tourR='due';S.tourL='';go('tour')">${IC.route} Rundgang starten</button>`:''}</div>
 ${a.length?weekH(op,late):''}
 <div class="dashp"><div class="dp-m">
 ${gl.length?`<section class="panel wl"><div class="ph"><h3>Überfällig</h3>${S.selMode?'':`<button class="btn sm ib" onclick="selStart()" aria-label="Auswählen (mehrere)">${IC.sel}<span class="l-d">Auswählen</span></button>`}<button class="btn sm" onclick="S.tourL='';go('tour')">${glA.length>gl.length?`Alle ${glA.length} Fahrzeuge`:'Zum Rundgang'}</button></div>${gl.map(([f,l])=>vtRow(veh(f),l,{max:2})).join('')}</section>`
  :a.length?`<section class="panel wl-ok">${IC.check}<div><b>Nichts überfällig</b><span class="muted">${nxA.length?`Als Nächstes: ${E(nxA[0].title)}, ${dueLbl(nxA[0].due)[1]}`:'Keine offenen Maßnahmen'}</span></div></section>`:''}
 <section class="panel wl"><div class="ph"><h3>Als Nächstes</h3><button class="btn sm" onclick="go('cal')">Kalender</button></div>
 ${nx.length?nx.map(([f,l])=>vtRow(veh(f),l)).join(''):`<p class="empty">${a.length?'Keine anstehenden Maßnahmen.':`Lege das erste Fahrzeug an, dann entsteht sein Pflegeplan automatisch.<br><button class="btn p" style="margin-top:12px" onclick="vehModal()">${IC.plus} Erstes Fahrzeug anlegen</button>`}</p>`}</section></div>
 <aside class="dp-s">${pkDash()}${a.length?`<section class="panel ql"><div class="ph"><h3>Bestand</h3></div>${q('Batterie laden',`unter ${thr} V`,bl.length,"goVeh('low')",1)}${q('Am Ladegerät','',chg,"goVeh('chg')")}${q('Übergabe ausständig','',ho,"goVeh('hopen')")}${q('Offene Probleme','',pr.length,"go('prob')",1)}${q('Fahrzeuge',`${ne} neu, ${a.length-ne} gebraucht`,a.length,"goVeh('')")}</section>`:''}${zonesP()}</aside></div>`}

/* ---------- Fahrzeuge: sortierbare Tabelle ---------- */
function fleetTableH(l,NT){const X=hIdx(),T=TD(),L=hOrder(l,X);
 const rows=L.map(v=>{const nx=X.OT[v.fin],d=v.deliv?dayDiff(T,v.deliv):null,[k,x]=nx?dueLbl(nx.due):[];
  return`<tr class="cl" onclick="openVeh('${v.fin}')"><td class="f-name"><div class="fn">${carSVG(v,'thumb')}<div><button class="fn-b">${vname(v)}</button>${vrole(v)}${missTag(v)}${S.site==='*'?`<span class="tag tag-site">${E(siteOf(v))}</span>`:''}<small>${[v.variant,v.color].filter(Boolean).map(E).join(', ')}</small></div></div></td>
<td class="f-fin">${finP(v.fin)}</td><td class="f-loc">${E(place(v))||'<span class="muted">kein Platz</span>'}</td>
${paused(v)?'<td class="f-nx muted">Wartung ausgesetzt</td><td class="f-due"></td>':nx?`<td class="f-nx"><span class="tt">${icon(catOf(nx))}<span>${E(nx.title)}</span></span></td><td class="f-due"><span class="pill ${k}">${x}</span><small class="num">${fmt(nx.due)}</small></td>`:'<td class="f-nx muted">keine offene Maßnahme</td><td class="f-due"></td>'}
<td class="f-v">${voltCell(v,X.RB[v.fin])}</td><td class="f-in"><span class="num">${v.deliv?fmt(v.deliv):'–'}</span><small>${artL(v)}${d!=null&&d>=0?`, ${pl(d,'Tag','Tage')}`:''}</small></td><td class="f-hd">${handP(v)}</td><td class="f-nt">${NT[v.fin]?noteTag(v.fin,NT[v.fin]):''}</td></tr>`}).join('');
 return`<section class="panel ftp"><div class="scroll"><table class="ftab"><thead><tr>${sortTh('name','Fahrzeug')}<th scope="col">FIN</th>${sortTh('place','Stellplatz')}<th scope="col">Nächste Maßnahme</th>${sortTh('due','Fällig')}${sortTh('v12','12V','r')}${sortTh('deliv','Eingang')}<th scope="col">Übergabe</th><th scope="col"><span class="sr">Notizen</span></th></tr></thead>
<tbody>${rows||`<tr><td colspan="9" class="empty">${S.q||S.fl?`Kein Fahrzeug passt zu dieser Auswahl. <button class="link" onclick="S.q='';S.fl='';render()">Filter zurücksetzen</button>`:'Noch keine Fahrzeuge.'}</td></tr>`}</tbody></table></div>
<p class="tfoot">${pl(l.length,'Fahrzeug','Fahrzeuge')}${S.fl||S.q?' in dieser Auswahl':''}</p></section>`}

/* ---------- Fahrzeugakte: am breiten Bildschirm mit der Fahrzeugliste daneben ---------- */
const hWide=()=>innerWidth>=1360,hAside=()=>innerWidth>=1900;let hIxY=0;
document.addEventListener('scroll',e=>{if(e.target.classList&&e.target.classList.contains('ix'))hIxY=e.target.scrollTop},true);
document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('.ix-r');if(!b||(e.key!=='ArrowDown'&&e.key!=='ArrowUp'))return;const li=b.parentNode[e.key==='ArrowDown'?'nextElementSibling':'previousElementSibling'];if(li){e.preventDefault();li.firstElementChild.focus()}});
function vidxH(cur){const X=hIdx();let l=hOrder(vsel().filter(v=>v.fin!==cur.fin||1),X);if(!l.some(v=>v.fin===cur.fin))l=[cur,...l];
 return`<aside class="md-l" aria-label="Fahrzeuge"><div class="ix-h"><input id="q" placeholder="Fahrzeug suchen" value="${E(S.q)}" aria-label="Fahrzeug suchen"><p class="muted">${pl(l.length,'Fahrzeug','Fahrzeuge')}${S.fl||S.q?` in dieser Auswahl <button class="link" onclick="S.q='';S.fl='';render()">Alle zeigen</button>`:''}</p></div>
 <ul class="ix">${l.map(v=>{const nx=X.OT[v.fin],[k,x]=nx&&!paused(v)?dueLbl(nx.due):['s-gr',paused(v)?'ausgesetzt':'nichts offen'],on=v.fin===cur.fin;return`<li><button class="ix-r${on?' on':''}"${on?' aria-current="true"':''} data-f="${v.fin}" onclick="hOpen('${v.fin}')"><b>${vname(v)}${vrole(v)}</b><span class="ix-f num">${v.fin.slice(-6)}</span><span class="ix-p">${E(place(v))||'kein Platz'}</span><span class="pill ${k}">${x}</span></button></li>`}).join('')}</ul></aside>`}
/* In der Liste weiterklicken: Reiter bleibt gleich, damit man z. B. alle Batterien der Reihe nach ansehen kann */
function hOpen(f){openVeh(f,S.tab)}
/* Nach jedem Zeichnen: Liste an derselben Stelle lassen, gewähltes Fahrzeug sichtbar halten */
let hIxF='';function heftAfter(){const ix=document.querySelector('.ix');if(!ix)return;ix.scrollTop=hIxY;const on=ix.querySelector('.ix-r.on');if(on&&hIxF!==S.sel){hIxF=S.sel;const r=on.getBoundingClientRect(),p=ix.getBoundingClientRect();if(r.top<p.top||r.bottom>p.bottom){ix.scrollTop+=r.top-p.top-p.height/3;hIxY=ix.scrollTop}}}
/* Diagrammbreite in echten Pixeln, damit die Beschriftung immer gleich groß bleibt */
const hCW=half=>{const W=innerWidth,a=Math.min(980,W-(W>=1180?296:128)-(W>=1900?720:W>=1360?296:0));return Math.round(half?(a-28)/2:a)};
function vdetH(v,{op,rs,tabH,body,more}){const wide=hWide(),T=TD(),nx=paused(v)?null:op.slice().sort((a,b)=>a.due<b.due?-1:1)[0],od=op.filter(t=>t.due<T).length,b12=rs.filter(r=>r.cat==='b12'),d=v.deliv?dayDiff(T,v.deliv):null,ms=missingOf(v),[c,l]=nx?dueP(nx):[],p=place(v);
 const tags=[v.archived?'Archiviert':'',v.chg?'Am Ladegerät':'',v.ev?'Elektro':v.hyb?'Hybrid':'',v.solar?'Solarpanel':''].filter(Boolean);
 const f=(k,h,c)=>`<div${c?` class="${c}"`:''}><dt>${k}</dt><dd>${h}</dd></div>`;
 const side=hAside()?`<aside class="rec-s">${S.tab==='data'?'':`<section class="panel"><div class="ph"><h3>Stammdaten</h3><button class="btn sm" onclick="vehModal('${v.fin}')">Bearbeiten</button></div>${dataH(v)}</section>`}${S.tab==='notes'?'':(n=>`<section class="panel"><div class="ph"><h3>Notizen</h3><button class="btn sm" onclick="S.tab='notes';render()">${n.length?'Alle':'Schreiben'}</button></div>${n.length?noteList(n.slice(0,3),0):'<p class="empty">Noch keine Notizen.</p>'}</section>`)(S.notes.filter(n=>n.fin===v.fin).sort((a,b)=>(b.at||'').localeCompare(a.at||'')))}</aside>`:'';
 const rec=`<div class="vtop">${wide?'':`<button class="link" onclick="go('veh_l')">${IC.chev}Fahrzeuge</button>`}<span style="flex:1"></span><button class="btn ib" onclick="vehModal('${v.fin}')" aria-label="Bearbeiten">${IC.edit}<span>Bearbeiten</span></button>${more}</div>
 <section class="rec"><header class="rh" style="--carbg:var(--bg)">${carSVG(v)}<div class="rh-n"><h2>${vname(v)}${vrole(v)}</h2><p>${[v.variant,v.color,artL(v)].filter(Boolean).map(E).join(', ')}</p>${tags.length?`<div class="chips">${tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>`:''}</div><div class="acts">${chgToggle(v)}${v.used?'':handToggle(v)}</div></header>
 <dl class="fx">${f('Stellplatz',`<button class="fx-b" onclick="spotModal('${v.fin}')" title="Stellplatz ändern">${E(p)||'festlegen'}${IC.edit}</button>`)}${f('FIN',finP(v.fin))}${v.plate?f('Kennzeichen',`<span class="kz">${E(v.plate)}</span>`):''}${f('Eingang',v.deliv?`<span class="num">${fmt(v.deliv)}</span>${d>0?`<small>${pl(d,'Tag','Tage')}</small>`:''}`:'–')}${f('12V-Batterie',`<button class="fx-b" onclick="S.tab='batt';render()" title="Verlauf zeigen">${b12.length?voltCell(v,b12):'keine Messung'}</button>`,'fx-v')}</dl>
 ${ms.length?`<div class="vh-m">${IC.warn}<span>Es fehlt: ${E(ms.join(', '))}</span><button class="btn sm" onclick="vehModal('${v.fin}')">Ergänzen</button></div>`:''}
 <div class="nxt-b">${nx?`<span class="nb-i">${icon(catOf(nx))}</span><div><b>${E(nx.title)}</b><span class="nb-d"><span class="pill ${c}">${l}</span><span class="muted num">${fmt(nx.due)}</span>${od>1?`<span class="nb-o">und ${od-1} weitere überfällig</span>`:''}</span></div><button class="btn p" onclick="quickDone('${nx._id}')">${IC.check} Erledigen</button>`:`<span class="nb-i ok">${IC.check}</span><div><b>${paused(v)?'Wartung ausgesetzt':'Keine offene Maßnahme'}</b></div>`}</div>
 <div class="tabs" role="tablist">${tabH}</div><div class="rec-b">${body}</div></section>`;
 return wide?`<div class="md${side?' md3':''}">${vidxH(v)}<div class="md-r">${rec}</div>${side}</div>`:rec}

/* ---------- Ladezustand: Gerüst der Seite statt leerer Fläche ---------- */
const skelH=()=>`<div class="skel" role="status"><span class="sr">Daten werden geladen</span><i class="s-h"></i><i class="s-w"></i>${'<div><i></i><i></i><i></i></div>'.repeat(6)}</div>`;


/* Anmelden: welche Ansichten dieses Design selbst zeichnet (siehe js/designs.js) */
SK.heft={nav:navH,navFix,dash:dashH,fleet:fleetTableH,facets:facH,vdet:vdetH,after:heftAfter,skel:skelH,chartW:hCW,meta:()=>'#083829',width:()=>S.view==='veh'?hWide()+'|'+hAside():''};
