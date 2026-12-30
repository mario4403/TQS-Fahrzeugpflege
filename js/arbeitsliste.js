/* arbeitsliste.js – Design „Prüfstand“ und die drei neuen Designs: eine einheitliche Arbeitszeile (Fahrzeug links, seine Maßnahmen rechts) für
   Startseite, Rundgang und Kalender, dazu Startseite, Rundgang und Fahrzeugkopf in diesem Design.
   Das klassische Design verwendet diese Datei nicht. */

/* Fälligkeit überall in denselben Worten: „11 Tage überfällig“ · „heute“ · „morgen“ · „in 4 Tagen“ */
function dueLbl(d){const n=dayDiff(d,TD());return[n<0?'s-ba':n<=7?'s-wa':'s-gr',n<0?`${-n} ${n===-1?'Tag':'Tage'} überfällig`:n===0?'heute':n===1?'morgen':`in ${n} Tagen`]}
function dueP(t){if(t.status==='Erledigt')return['s-ok','Erledigt'];if(t.status==='In Bearbeitung'&&t.due>=TD())return['s-wa','In Bearbeitung'];return dueLbl(t.due)}

const plateP=(v,click)=>{const p=place(v),c=`class="plate${p?'':' none'}"`,i=`<i>A</i><span>${E(p)||'–'}</span>`;return click?`<button ${c} onclick="event.stopPropagation();spotModal('${v.fin}')" title="Stellplatz ändern" aria-label="Stellplatz ${E(p)||'nicht eingetragen'} – ändern">${i}</button>`:`<span ${c} title="Stellplatz ${E(p)||'nicht eingetragen'}">${i}</span>`};
const byVeh=l=>{const m=new Map();l.forEach(t=>{m.has(t.fin)?m.get(t.fin).push(t):m.set(t.fin,[t])});return[...m]};

/* Arbeitszeile. o.max: höchstens so viele Maßnahmen zeigen (Rest aufklappbar) · o.spot: Text beim Fahrzeug statt des Stellplatzes ('' = keiner) */
function vtRow(v,tl,o){o=o||{};if(sk('row'))return sk('row')(v,tl,o);const G=tGroup(tl),cut=o.max&&!S.selMode&&!S.openG.has(v.fin)&&G.length>o.max+1,sh=cut?G.slice(0,o.max):G,sp=o.spot!==undefined?o.spot:place(v),od=cut?G.slice(o.max).filter(([t])=>t.due<TD()).length:0;
 return`<div class="aw" style="--carbg:var(--sf)"><div class="vt-v" onclick="openVeh('${v.fin}')">${carSVG(v,'thumb')}<div class="vt-n"><button class="vt-b" title="Fahrzeug öffnen">${vname(v)}</button>${vrole(v)}<div class="vt-s">${finP(v.fin)}${sp?`<span class="vt-p">${IC.pin}${E(sp)}</span>`:''}</div></div></div>
 <div class="vt-t"><ul class="tl">${sh.map(([t,n])=>taskLi(t,{cmp:1,vt:1,n})).join('')}</ul>${cut?`<button class="vt-m" onclick="S.openG.add('${v.fin}');render()">${G.length-sh.length} weitere${od===G.length-sh.length?' überfällige':''} anzeigen</button>`:''}</div></div>`}

/* ---------- Startseite ---------- */
function dashP({T,a,op,bl,pr,late,nxA,glA,greet,dstr}){const first=E(me().split(' ')[0]),gl=S.selMode?glA:glA.slice(0,5),nx=byVeh(nxA.slice(0,6)),due=op.filter(t=>t.due<=T).length;
 const add=dd(IC.plus+'<span class="l-d">Fahrzeug</span>'+IC.chevd,[[IC.plus,'Fahrzeug anlegen','vehModal()'],[IC.scan,'FIN scannen','scanModal()'],'-',[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()']],{b:'addb',title:'Fahrzeug hinzufügen'});
 return`<div class="head"><h2><span class="eye">${dstr}</span>${greet}, ${first}</h2>${a.length?add+(due?`<button class="btn p l-d" onclick="S.tourR='due';S.tourL='';go('tour')">${IC.route} Rundgang starten</button>`:''):addBtn()}</div>${dashKbar({T,a,op,bl,pr,late})}
 <div class="dashp">
  <div class="dp-m">
  ${gl.length?`<section class="panel wl"><div class="ph"><h3>Überfällig <span class="hn ba">${late.length}</span></h3>${S.selMode?'':`<button class="btn sm ib" onclick="selStart()" aria-label="Mehrere auswählen">${IC.sel}<span class="l-d">Auswählen</span></button>`}<button class="btn sm" onclick="S.tourL='';go('tour')">${glA.length>gl.length?`Alle ${glA.length} Fahrzeuge`:'Zum Rundgang'}</button></div>${gl.map(([f,l])=>vtRow(veh(f),l,{max:2})).join('')}</section>`
   :a.length?`<section class="panel wl-ok">${IC.check}<div><b>Nichts überfällig</b><span class="muted">${nxA.length?`Als Nächstes: ${E(nxA[0].title)} ${dueLbl(nxA[0].due)[1]}`:'Keine offenen Maßnahmen'}</span></div></section>`:''}
  <section class="panel wl"><div class="ph"><h3>Als Nächstes</h3><button class="btn sm" onclick="go('cal')">Kalender</button></div>
   ${nx.length?nx.map(([f,l])=>vtRow(veh(f),l)).join(''):`<p class="empty">${a.length?'Keine anstehenden Maßnahmen.':`Noch keine Fahrzeuge. Lege das erste an, dann erscheint hier sein Pflegeplan.<br><button class="btn p" style="margin-top:12px" onclick="vehModal()">${IC.plus} Erstes Fahrzeug anlegen</button>`}</p>`}</section>
  </div>
  <aside class="dp-s">${pkDash()}${zonesP()}</aside>
 </div>`}

/* Seitenspalte: Wo am Hof ist etwas zu tun? Tippen öffnet den Stellplatz im Hofplan */
function zonesP(){const Z=hofZones();if(!Z.length)return'';const st_={};S.veh.forEach(v=>st_[v.fin]=hofSt(v.fin).k);
 const R=Z.map(z=>({z,l:z.vs.filter(v=>st_[v.fin]==='late').length,s:z.vs.filter(v=>st_[v.fin]==='soon').length})),sh=R.length>8?R.slice().sort((x,y)=>y.l-x.l||y.s-x.s).slice(0,8):R;
 return`<section class="panel zl"><div class="ph"><h3>Hof</h3><button class="btn sm" onclick="S.hofZ='';go('hof')">Hofplan</button></div>
 ${sh.map(({z,l,s})=>`<button class="zr" data-k="${E(z.k)}" onclick="S.hofZ=this.dataset.k;S.hofSel=null;go('hof')"><span class="zr-n"><b>${E(hofZName(z))}</b>${z.site?`<span class="tag tag-site">${E(z.site)}</span>`:''}<small>${z.vs.length} ${z.vs.length===1?'Fahrzeug':'Fahrzeuge'}</small></span><span class="zr-d" aria-hidden="true">${['late','soon','ok','none'].flatMap(k=>z.vs.filter(v=>st_[v.fin]===k).map(()=>`<i class="st-${k}"></i>`)).slice(0,12).join('')}</span>${l?`<span class="pill s-ba">${l} überfällig</span>`:s?`<span class="pill s-wa">${s} bald</span>`:'<span class="zr-o">im Plan</span>'}</button>`).join('')}</section>`}

/* ---------- Rundgang ---------- */
function tourP(d){return(sk('tour')||tourBase)(d)}
function tourBase({n,vs,by,dn,tot,pc,allLocs,end}){const T=TD(),week=S.tourR==='week',Z=new Map();vs.forEach(v=>{const z=placeZone(v);Z.has(z)?Z.get(z).push(v):Z.set(z,[v])});
 return`<div class="head"><h2>Rundgang${S.site&&S.site!=='*'?` <span class="hst">${E(S.site)}</span>`:''}<span class="hst pr-d"> ${fmt(T)}</span></h2><button class="btn np ib" onclick="go('hof')" aria-label="Hofplan">${IC.hof}<span>Hofplan</span></button><button class="btn np" onclick="scanModal()">${IC.scan} FIN scannen</button>${n&&!S.selMode?`<button class="btn np ib" onclick="selStart()" aria-label="Mehrere auswählen">${IC.sel}<span>Auswählen</span></button>`:''}<button class="btn np ib" onclick="window.print()" aria-label="Drucken">${IC.print}<span>Drucken</span></button></div>
 <div class="tbar np"><div class="pf-seg" role="radiogroup" aria-label="Zeitraum">${[['due','Fällig'],['week','7 Tage']].map(o=>`<button role="radio" aria-checked="${S.tourR===o[0]}" class="${S.tourR===o[0]?'on':''}" onclick="S.tourR='${o[0]}';render()">${o[1]}</button>`).join('')}</div>
 <select id="tourL" aria-label="Stellplatz"><option value="">Alle Stellplätze</option>${allLocs.map(l=>`<option ${S.tourL===l?'selected':''}>${E(l)}</option>`).join('')}</select>
 ${tot?`<div class="tpg" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${dn}" aria-label="Heute erledigt"><span><b class="num">${dn}</b> von <span class="num">${tot}</span> erledigt</span><i class="tpg-b"><i style="transform:scaleX(${pc/100})"></i></i></div>`:''}</div>
 ${n?`<div class="tzs">${[...Z].map(([z,l])=>`<section class="panel wl tz"><h3 class="tloc">${E(z)||'Ohne Stellplatz'}<span class="hn">${l.length} ${l.length===1?'Fahrzeug':'Fahrzeuge'}</span></h3>${l.map(v=>vtRow(v,by[v.fin].sort((x,y)=>x.due<y.due?-1:1),{spot:[/^\d+$/.test(placeSplit(place(v)).r)?'Platz '+placeSplit(place(v)).r:placeSplit(place(v)).r,v.plate].filter(Boolean).join(' · ')})).join('')}</section>`).join('')}</div>`
  :`<section class="panel wl-ok">${IC.check}<div><b>${dn?'Rundgang erledigt':'Nichts fällig'}</b><span class="muted">${week?`Bis ${fmt(end)} ist nichts offen.`:'Heute ist nichts fällig und nichts überfällig.'}</span></div>${week?'':`<button class="btn sm" onclick="S.tourR='week';render()">Nächste 7 Tage</button>`}</section>`}
 ${dn&&!S.selMode?`<div class="tfin np"><button class="btn p" onclick="toast('${n?`Rundgang beendet: ${dn} von ${tot} erledigt, ${n} noch offen.`:`Rundgang abgeschlossen: alle ${tot} Maßnahmen erledigt.`}');go('dash')">${IC.check} Rundgang abschließen</button></div>`:''}`}

/* ---------- Fahrzeugkopf: Wer ist es, was ist als Nächstes zu tun, zwei Schalter ---------- */
function vheadP(v,op,rs,chips,more){const nx=paused(v)?null:op.slice().sort((a,b)=>a.due<b.due?-1:1)[0],T=TD(),od=op.filter(t=>t.due<T).length,b12=rs.filter(r=>r.cat==='b12'),d=v.deliv?dayDiff(T,v.deliv):null,ms=missingOf(v),[c,l]=nx?dueP(nx):[];
 return{top:`<div class="vtop"><button class="link" onclick="go('veh_l')">${IC.chev}Fahrzeuge</button><span style="flex:1"></span><button class="btn ib" onclick="vehModal('${v.fin}')" aria-label="Fahrzeug bearbeiten">${IC.edit}<span>Bearbeiten</span></button>${more}</div>`,
 hero:`<div class="vh" style="--carbg:var(--sf)">${carSVG(v)}<div class="vh-n"><h2>${vname(v)}${vrole(v)}</h2><div class="vh-i">${plateP(v,1)}${finP(v.fin)}${v.plate?`<span class="kz">${E(v.plate)}</span>`:''}</div><p class="muted">${[v.variant,v.color,artL(v)].filter(Boolean).map(E).join(' · ')}${v.deliv?` · <span title="Eingang ${fmt(v.deliv)}">seit ${fmt(v.deliv)}${d>0?` (${d}&nbsp;${d===1?'Tag':'Tage'})`:''}</span>`:''}</p>${chips?`<div class="chips">${chips}</div>`:''}</div>
  <div class="acts">${chgToggle(v)}${v.used?'':handToggle(v)}</div></div>
 ${ms.length?`<div class="vh-m">${IC.warn}<span>Es fehlt: ${E(ms.join(', '))}</span><button class="btn sm" onclick="vehModal('${v.fin}')">Ergänzen</button></div>`:''}
 <div class="vnx"><div class="vnx-t">${nx?`<span class="vnx-i">${icon(catOf(nx))}</span><div><span class="vnx-l">Als Nächstes</span><b>${E(nx.title)}</b><span class="vnx-d"><span class="pill ${c}">${l}</span><span class="muted">${fmt(nx.due)}</span>${od>1?`<span class="vnx-o">+${od-1} weitere überfällig</span>`:''}</span></div><button class="btn p" onclick="quickDone('${nx._id}')">${IC.check} Erledigen</button>`
  :`<span class="vnx-i ok">${IC.check}</span><div><span class="vnx-l">Als Nächstes</span><b>${paused(v)?'Wartung ausgesetzt':'Keine offene Maßnahme'}</b></div>`}</div>
 <button class="vnx-v" onclick="S.tab='batt';render()" title="Verlauf der 12V-Batterie zeigen"><span class="vnx-l">12V-Batterie${b12.length?`, gemessen ${fmt(b12[b12.length-1].d).slice(0,6)}`:''}</span>${voltCell(v,b12)}</button></div>`}}

/* ---------- Kalender: Tag und Liste mit derselben Arbeitszeile ---------- */
const calRows=l=>byVeh(l).map(([f,x])=>vtRow(veh(f),x)).join('');
function calWeekP(a,on){return'<section class="panel agenda wl">'+[...Array(7)].map((_,i)=>{const d=new Date(a);d.setDate(a.getDate()+i);const k=iso(d),x=on(k),T=k===TD();
 return`<h4${T?' class="t"':x.length?'':' class="nil"'}>${d.toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long'})}${T?' <span class="hn">heute</span>':x.length?'':' <span class="hn">frei</span>'}</h4>${x.length?calRows(x):''}`}).join('')+'</section>'}
