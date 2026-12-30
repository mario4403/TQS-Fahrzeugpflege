/* arbeitsliste.js – Fälligkeit in Worten, Rundgang und Tageslisten im Kalender (die Karten selbst: js/vitrine.js) */

/* Fälligkeit überall in denselben Worten: „11 Tage überfällig“ · „heute“ · „morgen“ · „in 4 Tagen“ */
const dayDiff=(a,b)=>Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
function dueLbl(d){const n=dayDiff(d,TD());return[n<0?'s-ba':n<=7?'s-wa':'s-gr',n<0?`${-n} ${n===-1?'Tag':'Tage'} überfällig`:n===0?'heute':n===1?'morgen':`in ${n} Tagen`]}
function dueP(t){if(t.status==='Erledigt')return['s-ok','Erledigt'];if(t.status==='In Bearbeitung'&&t.due>=TD())return['s-wa','In Bearbeitung'];return dueLbl(t.due)}
const byVeh=l=>{const m=new Map();l.forEach(t=>{m.has(t.fin)?m.get(t.fin).push(t):m.set(t.fin,[t])});return[...m]};

/* ---------- Rundgang: alles Fällige in der Reihenfolge der Stellplätze ---------- */
const tourTs=()=>{const end=S.tourR==='week'?addD(TD(),7):TD();return activeTasks().filter(t=>t.status!=='Erledigt'&&t.due<=end)};
const tourDn=()=>{const T=TD();return activeTasks().filter(t=>t.status==='Erledigt'&&t.done===T&&(!S.tourL||placeZone(veh(t.fin))===S.tourL)).length};
/* Fortschritt des Tages, zählt beim Abhaken sofort mit (zahlen() in js/start.js) */
const tourPg=(dn,tot)=>tot?`<div class="tpg" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${dn}" aria-label="Heute erledigt"><span><b class="num" data-num>${dn}</b> von <span class="num" data-num>${tot}</span> erledigt</span><i class="tpg-b"><i style="transform:scaleX(${(dn/tot).toFixed(3)})"></i></i></div>`:'';
function tour(){const T=TD(),end=S.tourR==='week'?addD(T,7):T,ts=tourTs();
 const by={};ts.forEach(t=>{(by[t.fin]=by[t.fin]||[]).push(t)});
 const allLocs=uniq(S.veh.filter(v=>!v.archived).map(placeZone));if(S.tourL&&!allLocs.includes(S.tourL))S.tourL='';
 const vs=Object.keys(by).map(veh).filter(v=>v.fin&&(!S.tourL||placeZone(v)===S.tourL)).sort((a,b)=>NAT.compare(placeZone(a)||'~',placeZone(b)||'~')||NAT.compare(place(a)||'~',place(b)||'~')||hofOrd(a,b));
 const n=vs.reduce((s,v)=>s+by[v.fin].length,0),dn=tourDn(),tot=dn+n,okI=okIc('tour|'+S.site+'|'+S.tourR+'|'+(S.tourL||''),n);
 const week=S.tourR==='week',Z=new Map();vs.forEach(v=>{const z=placeZone(v);Z.has(z)?Z.get(z).push(v):Z.set(z,[v])});
 return`<div class="head"><h2>Rundgang${S.site&&S.site!=='*'?` <span class="hst">${E(S.site)}</span>`:''}<span class="hst pr-d"> ${fmt(T)}</span></h2><button class="btn np ib" onclick="go('hof')" aria-label="Hofplan">${IC.hof}<span>Hofplan</span></button><button class="btn np" onclick="scanModal()">${IC.scan} FIN scannen</button>${n&&!S.selMode?`<button class="btn np ib" onclick="selStart()" aria-label="Mehrere auswählen">${IC.sel}<span>Auswählen</span></button>`:''}<button class="btn np ib" onclick="window.print()" aria-label="Drucken">${IC.print}<span>Drucken</span></button></div>
 <div class="tbar np"><div class="pf-seg" role="radiogroup" aria-label="Zeitraum">${[['due','Fällig'],['week','7 Tage']].map(o=>`<button role="radio" aria-checked="${S.tourR===o[0]}" class="${S.tourR===o[0]?'on':''}" onclick="S.tourR='${o[0]}';render()">${o[1]}</button>`).join('')}</div>
 <select id="tourL" aria-label="Stellplatz"><option value="">Alle Stellplätze</option>${allLocs.map(l=>`<option ${S.tourL===l?'selected':''}>${E(l)}</option>`).join('')}</select>
 ${tourPg(dn,tot)}</div>
 ${n?`<div class="tzs">${[...Z].map(([z,l])=>`<section class="panel wl tz" data-k="z:${E(z)}"><h3 class="tloc">${E(z)||'Ohne Stellplatz'}<span class="hn">${l.length} ${l.length===1?'Fahrzeug':'Fahrzeuge'}</span></h3>${l.map(v=>rowV(v,by[v.fin].sort((x,y)=>x.due<y.due?-1:1),{spot:[/^\d+$/.test(placeSplit(place(v)).r)?'Platz '+placeSplit(place(v)).r:placeSplit(place(v)).r,v.plate].filter(Boolean).join(' · ')})).join('')}</section>`).join('')}</div>`
  :`<section class="panel wl-ok">${okI}<div><b>${dn?'Rundgang erledigt':'Nichts fällig'}</b><span class="muted">${week?`Bis ${fmt(end)} ist nichts offen.`:'Heute ist nichts fällig und nichts überfällig.'}</span></div>${week?'':`<button class="btn sm" onclick="S.tourR='week';render()">Nächste 7 Tage</button>`}</section>`}
 ${dn&&!S.selMode?`<div class="tfin np"><button class="btn p" onclick="toast('${n?`Rundgang beendet: ${dn} von ${tot} erledigt, ${n} noch offen.`:`Rundgang abgeschlossen: alle ${tot} Maßnahmen erledigt.`}');go('dash')">${IC.check} Rundgang abschließen</button></div>`:''}`}
document.addEventListener('change',e=>{if(e.target.id==='tourL'){S.tourL=e.target.value;render()}});

/* ---------- Kalender: Tag und Liste mit derselben Arbeitszeile ---------- */
const calRows=(l,k)=>byVeh(l).map(([f,x])=>rowV(veh(f),x,{k})).join('');
function calWeekP(a,on){return'<section class="panel agenda wl">'+[...Array(7)].map((_,i)=>{const d=new Date(a);d.setDate(a.getDate()+i);const k=iso(d),x=on(k),T=k===TD();
 return`<h4${T?' class="t"':x.length?'':' class="nil"'}>${d.toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long'})}${T?' <span class="hn">heute</span>':x.length?'':' <span class="hn">frei</span>'}</h4>${x.length?calRows(x,k):''}`}).join('')+'</section>'}
