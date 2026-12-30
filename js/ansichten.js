/* ansichten.js – Probleme, Ansichten (Dashboard, Liste, Fahrzeug, Kalender …), Schnell-Erledigen, Pickerl */
/* ---------- Probleme ---------- */
function probModal(fin){modal(`<header><h3>Problem melden</h3><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header><div class="sb"><div class="fg">
 <label class="f full">Fahrzeug<select id="pf">${S.veh.filter(v=>!v.archived).map(v=>`<option value="${v.fin}" ${v.fin===fin?'selected':''}>${vname(v)}${vroleT(v)} · ${v.fin}</option>`).join('')}</select></label>
 <label class="f">Art<select id="pt"><option>Fahrzeug nicht startfähig</option><option>Batterie tiefentladen</option><option>Schaden festgestellt</option><option>Sonstiges</option></select></label>
 <label class="f">Festgestellt am<input type="date" id="pd" value="${TD()}"></label><label class="f full">Ort<input id="pl"></label>
 <label class="f full">Beschreibung<textarea id="pb" rows="3"></textarea></label></div></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" onclick="saveProb()">Melden</button></footer>`)}
async function saveProb(){const f=$('pf').value;if(!f)return;try{await db.collection('problems').add({fin:f,type:$('pt').value,date:$('pd').value,place:$('pl').value,desc:$('pb').value,status:'Offen',fixed:'',by:me()})}catch(e){return toast('Speichern nicht möglich.')}log(f,'Problem gemeldet: '+$('pt').value);closeM();toast('Problem gemeldet.')}
async function fixProb(id){const p=S.prob.find(x=>x._id===id),o=p.status==='Offen';await db.doc('problems/'+id).update({status:o?'Behoben':'Offen',fixed:o?TD():''});log(p.fin,'Problem '+(o?'behoben':'wieder geöffnet'))}
function probTbl(ps,showV){return ps.length?`<div class="scroll probw"><table class="probt"><tr>${showV?'<th>Fahrzeug</th>':''}<th>Art</th><th>Festgestellt</th><th>Ort</th><th>Beschreibung</th><th>Status</th><th></th></tr>${ps.sort((a,b)=>a.date<b.date?1:-1).map(p=>`<tr>${showV?`<td class="p-veh"><b>${vname(veh(p.fin))}${vrole(veh(p.fin))}</b><br><span class="mono muted">${p.fin}</span></td>`:''}<td class="p-type"><b>${E(p.type)}</b></td><td class="num p-date" data-l="Festgestellt">${fmt(p.date)}</td><td class="p-place" data-l="Ort">${E(p.place)||'–'}</td><td class="p-desc" style="white-space:normal;min-width:200px">${E(p.desc)||'–'}</td><td class="p-st"><span class="pill ${p.status==='Offen'?'s-ba':'s-ok'}">${p.status}${p.fixed?' '+fmt(p.fixed):''}</span></td><td class="p-act"><button class="btn sm" onclick="fixProb('${p._id}')">${p.status==='Offen'?'Als behoben markieren':'Wieder öffnen'}</button></td></tr>`).join('')}</table></div>`:'<p class="empty">Keine Probleme gemeldet.</p>'}

/* ---------- Ansichten ---------- */
/* Dieselbe Maßnahme mehrfach offen: eine Zeile mit dem ältesten Termin und der Anzahl. Nur Anzeige – abgehakt wird wie immer nur der älteste
   Termin. Beim Auswählen bleibt jede Maßnahme einzeln, im Pflegeplan stehen ohnehin alle Termine. Ergebnis: [[Maßnahme, Anzahl], …] */
function tGroup(l){if(S.selMode)return l.map(t=>[t,1]);const m=new Map(),r=[];l.forEach(t=>{const k=t.fin+'|'+catOf(t)+'|'+t.title,open=t.status!=='Erledigt'&&!t.removed,g=open&&m.get(k);if(g){g[1]++;if(t.due<g[0].due)g[0]=t}else{const x=[t,1];r.push(x);if(open)m.set(k,x)}});return r}
const taskLis=(l,o)=>tGroup(l).map(([t,n])=>taskLi(t,{...o,n})).join('');
function taskLi(t,o){o=o||{};const v=veh(t.fin),c=catOf(t),[sc,sl]=st(t),open=t.status!=='Erledigt'&&!t.removed,od=o.del&&open&&t.due<TD(),selm=S.selMode&&open&&!o.restore,on=selm&&S.pick.has(t._id);
 if(selm)S.vis.push(t._id);
 const click=o.restore?'':selm?`pick('${t._id}')`:`taskModal('${t._id}')`;
 const ra=o.restore?`<button class="btn sm" onclick="event.stopPropagation();restoreTasks(['${t._id}'])">${IC.restore} Wiederherstellen</button>`:
  HSK()&&t.status==='Erledigt'?`<span class="stp" title="Erledigt am ${fmt(t.done||t.due)}${t.who?' von '+E(t.who):''}"><b class="num">${fmt(t.done||t.due).slice(0,6)}</b>${t.who?E(initials(t.who)):'✓'}</span>`:
  S.selMode?'':(open?`<button class="qchk" title="Erledigt (heute, ${E(me())})" aria-label="${o.n>1?'Ältesten Termin als erledigt markieren':'Als erledigt markieren'}" onclick="event.stopPropagation();quickDone('${t._id}')">${IC.check}</button>`:'')+(od?`<button class="del-x" title="Überfällige Maßnahme löschen" aria-label="Löschen" onclick="event.stopPropagation();removeTasks(['${t._id}'])">${IC.trash}</button>`:'');
 return`<li data-c="${c}" class="${selm?'selm':''}${on?' picked':''}${o.restore?' rm':''}${o.cmp?' cmp':''}" ${click?`onclick="${click}"`:''} style="--carbg:var(--sf)">${selm?`<span class="pk" aria-hidden="true">${on?IC.check:''}</span>`:o.cmp?'':carSVG(v,'thumb')}
 <div style="min-width:0"><div class="t1">${icon(c)}${HSK()&&click?`<button class="t1-b">${E(t.title)}</button>`:`<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(t.title)}</span>`}</div><div class="t2">${o.cmp?'':`<span><b style="color:var(--tx);font-weight:500">${vname(v)}${vrole(v)}</b></span>${finCopy(t.fin)}`}${o.spot&&place(v)?`<span>${IC.pin} ${E(place(v))}</span>`:''}${t.when&&!o.vt?`<span>${E(t.when)}</span>`:''}</div></div>
 <div class="due"><b class="num" ${t.status==='Erledigt'&&t.done?`title="geplant ${fmt(t.due)}"`:''}>${fmt(t.status==='Erledigt'&&t.done?t.done:t.due)}</b>${o.restore?`<span class="pill s-gr">${t.removedBy==='Übernahme'?'vor Übernahme':'gelöscht'}</span>`:NSK()?(([k,l])=>`<span class="pill ${k}">${l}</span>`)(dueP(t)):`<span class="pill ${sc}">${t.due<TD()&&t.status!=='Erledigt'?rel(t.due):sl==='Geplant'?rel(t.due):sl}</span>`}${o.n>1?`<span class="due-n">${o.n} Termine offen</span>`:''}</div><div class="ra">${ra}</div></li>`}
/* ---------- Schnell erledigen, Rückgängig, Mehrfachauswahl ---------- */
const isBat=c=>c==='b12'||c==='hv';
const valTxt=(c,v)=>MEAS[c]?nf(v,MEAS[c].d)+' '+MEAS[c].u:String(v);
async function markDone(ts,vals){vals=vals||{};const T=TD(),prev=ts.map(t=>({id:t._id,fin:t.fin,title:t.title,d:{status:t.status,done:t.done||'',who:t.who||'',val:t.val||''}}));let ok=0,fail=false;
 await pool(ts.map(t=>async()=>{const c=catOf(t),val=vals[t._id]||t.val||'';try{await db.doc('tasks/'+t._id).update({status:'Erledigt',done:T,who:me(),val,cat:c});ok++;log(t.fin,`${t.title}: Erledigt${val?' ('+valTxt(c,val)+')':''}`)}catch(e){fail=true}}),6);
 if(fail)toast('Nicht alles gespeichert: keine Schreibrechte.');
 return{ok,undo:async()=>{await pool(prev.map(p=>async()=>{await db.doc('tasks/'+p.id).update(p.d);log(p.fin,`${p.title}: Erledigen rückgängig gemacht`)}),6);toast('Rückgängig gemacht.')}}}
/* Zeile nach dem Abhaken: Haken springt auf, dann gleitet die Zeile nach rechts und klappt zu */
function rowOut(id){const b=document.querySelector(`[onclick*="quickDone('${id}')"]`),li=b&&b.closest('li');if(!li||RM())return Promise.resolve();
 holdR=Date.now()+900;li.classList.add('li-done');const cs=getComputedStyle(li),h=li.offsetHeight;li.style.overflow='hidden';
 return li.animate(sk('outKf')||[{transform:'none',opacity:1},{transform:'none',opacity:1,offset:.35},{transform:'translateX(56px)',opacity:0}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).finished
  .then(()=>li.animate([{height:h+'px',paddingTop:cs.paddingTop,paddingBottom:cs.paddingBottom,marginTop:cs.marginTop,marginBottom:cs.marginBottom},{height:'0px',paddingTop:'0px',paddingBottom:'0px',marginTop:'0px',marginBottom:'0px'}],{duration:220,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).finished).catch(()=>{})}
async function quickDone(id){const t=S.tasks.find(x=>x._id===id);if(!t||t.status==='Erledigt')return;const c=catOf(t);
 if(isMeas(c))return quickMeas(id);
 const an=rowOut(id),r=await markDone([t]);await an;holdR=0;render();if(r.ok)toast(`„${t.title}“ erledigt`,r.undo)}
function quickMeas(id){const t=S.tasks.find(x=>x._id===id);if(!t)return;const v=veh(t.fin),c=catOf(t);
 modal(`<header><div style="flex:1"><span class="tag ac">${icon(c)} ${CAT[c]}</span><h3 style="margin-top:8px">${E(t.title)}</h3><span class="muted">${vname(v)}${vrole(v)} · <span class="mono">${E(t.fin)}</span>${place(v)?' · '+E(place(v)):''}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">${MEAS[c].ql}<input id="qv" class="big-in" inputmode="decimal" enterkeyhint="done" placeholder="${measPh(c,v)}" autocomplete="off"></label>
 <span class="hint">${MEAS[c].hint(v)} Erledigt am ${fmt(TD())} von ${E(me())}.</span><span class="warn" id="qvw"></span></div>
 <footer><button class="btn" style="margin-right:auto" onclick="saveQuick('${id}',true)">Ohne Messwert</button><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="qvs" onclick="saveQuick('${id}')">${IC.check} Erledigt</button></footer>`);
 const i=$('qv');setTimeout(()=>i.focus(),50);
 i.addEventListener('input',()=>{const n=pnum(i.value);$('qvw').textContent=lowV(c,n,v)?MEAS[c].warn:''});
 i.addEventListener('keydown',e=>{if(e.key==='Enter')saveQuick(id)})}
async function saveQuick(id,noVal){const t=S.tasks.find(x=>x._id===id);if(!t)return closeM();const c=catOf(t);let val='';
 if(!noVal){const raw=$('qv').value.trim();if(!raw)return $('qvw').textContent='Bitte einen Messwert eintragen oder „Ohne Messwert“ wählen.';
  const n=pnum(raw);if(!valOk(c,n))return $('qvw').textContent=MEAS[c].err;val=String(n)}
 busy('qvs',true);const r=await markDone([t],{[id]:val});$('mod').hidden=true;$('mb').innerHTML='';
 const n=pnum(val);if(lowV(c,n,veh(t.fin)))chargeAlert(c,n,t.fin);else{const an=rowOut(id);if(r.ok)toast(`„${t.title}“ erledigt${val?' · '+valTxt(c,val):''}`,r.undo);await an;holdR=0;render();return}
 if(r.ok)toast(`„${t.title}“ erledigt${val?' · '+valTxt(c,val):''}`,r.undo)}
function selStart(){S.selMode=true;S.pick=new Set();S.selKey=S.view+'|'+S.sel+'|'+S.tab;render()}
function selEnd(){S.selMode=false;S.pick=new Set();render()}
function pick(id){S.pick.has(id)?S.pick.delete(id):S.pick.add(id);render()}
function pickAll(){const all=S.vis.every(i=>S.pick.has(i));S.vis.forEach(i=>all?S.pick.delete(i):S.pick.add(i));render()}
function selBar(){const n=S.pick.size,all=S.vis.length&&S.vis.every(i=>S.pick.has(i)),od=[...S.pick].filter(id=>{const t=S.tasks.find(x=>x._id===id);return t&&t.due<TD()}).length;
 return`<div class="selbar" role="toolbar" aria-label="Auswahl"><b>${n} ausgewählt</b><button class="btn sm" onclick="pickAll()">${all?'Keine':'Alle'} auswählen</button><span style="flex:1"></span>${od?`<button class="btn sm" style="color:var(--ba)" onclick="bulkDel()">${IC.trash} Löschen</button>`:''}<button class="btn sm" onclick="selEnd()">Abbrechen</button><button class="btn sm p" onclick="bulkDone()" ${n?'':'disabled'}>${IC.check} Erledigen</button></div>`}
async function bulkDone(){const ts=[...S.pick].map(id=>S.tasks.find(t=>t._id===id)).filter(t=>t&&t.status!=='Erledigt');if(!ts.length)return;
 S.selMode=false;S.pick=new Set();render();const r=await markDone(ts);if(r.ok)toast(`${r.ok} ${r.ok===1?'Maßnahme':'Maßnahmen'} erledigt`,r.undo)}
function bulkDel(){const ids=[...S.pick].filter(id=>{const t=S.tasks.find(x=>x._id===id);return t&&t.status!=='Erledigt'&&t.due<TD()});S.selMode=false;S.pick=new Set();removeTasks(ids)}
/* FIN anklicken = in die Zwischenablage kopieren (Cursor wird zum Kopier-Zeichen) */
const finCopy=(fin,label)=>`<span class="mono fin-copy" data-fin="${E(fin)}" title="FIN ${E(fin)} kopieren" role="button" tabindex="0">${E(label||fin)}</span>`;
async function copyFin(el){const fin=el.dataset.fin;let ok=false;
 try{await navigator.clipboard.writeText(fin);ok=true}catch(e){try{const ta=document.createElement('textarea');ta.value=fin;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}catch(x){}}
 if(ok){el.classList.add('copied');setTimeout(()=>el.classList.remove('copied'),1200);toast(`FIN ${fin} kopiert`)}else toast('Kopieren nicht möglich.')}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('.fin-copy');if(!el||el.closest('li.selm'))return;e.preventDefault();e.stopPropagation();copyFin(el)},true);
document.addEventListener('keydown',e=>{const el=e.target.closest&&e.target.closest('.fin-copy');if(!el||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();e.stopPropagation();copyFin(el)},true);
function vCard(v){const nx=S.tasks.filter(t=>t.fin===v.fin&&t.status!=='Erledigt').sort((a,b)=>a.due<b.due?-1:1)[0],late=S.tasks.filter(t=>t.fin===v.fin&&t.status!=='Erledigt'&&t.due<TD()).length;
 return`<button class="vc" onclick="openVeh('${v.fin}')">${carSVG(v)}<span class="meta"><b>${vname(v)}${vrole(v)}</b><span><span class="sw" style="background:${colHex(v)}"></span> ${E(v.color||'Farbe offen')} · ${finCopy(v.fin,'…'+v.fin.slice(-6))}</span>
 ${paused(v)?'<span>Wartung ausgesetzt</span>':nx?`<span class="nx">${icon(catOf(nx))} ${fmt(nx.due)} · ${E(nx.title)}</span>`:'<span>Keine offenen Termine</span>'}
 <span style="display:flex;gap:4px;flex-wrap:wrap">${late&&!paused(v)?`<span class="pill s-ba">${late} überfällig</span>`:''}${v.used?'<span class="tag">Gebrauchtwagen</span>':''}${v.chg?'<span class="tag ac">Am Ladegerät</span>':''}${v.ev?'<span class="tag ac">Elektro</span>':v.hyb?'<span class="tag ac">Hybrid</span>':''}</span></span></button>`}
function togG(el,f){el.open?S.openG.add(f):S.openG.delete(f)}
function openVeh(f,tb){S.sel=f;S.view='veh';S.tab=typeof tb==='string'?tb:'plan';render();window.scrollTo(0,0)}

/* ---------- §57a-Pickerl (wiederkehrende Begutachtung) ----------
   Regel nach Erstzulassung (Vorgabe Autohaus): EZ bis 18.05.2027 → dauerhaft 3-2-1 mit Toleranz −1/+4 Monate,
   EZ ab 19.05.2027 → 4-2-2-2-1 mit Toleranz −4/+0 Monate.
   Stichtag-Monat = Monat der Erstzulassung. Toleranz alt −1/+4 Monate (für Lochungen bis Okt. 2027, längstens Ende Nov. 2027), neu −4/+0. */
const PK_SW='2027-05',PK_DAY='2027-05-19';
const PKMON=['Jänner','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const ymA=(m,n)=>{let y=+m.slice(0,4),k=+m.slice(5,7)-1+n;y+=Math.floor(k/12);k=((k%12)+12)%12;return y+'-'+String(k+1).padStart(2,'0')};
const ymD=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
const mEnd=m=>iso(new Date(+m.slice(0,4),+m.slice(5,7),0));
const ymT=m=>m?PKMON[+m.slice(5,7)-1]+' '+m.slice(0,4):'–',ymS=m=>m?m.slice(5,7)+'/'+m.slice(0,4):'–';
function pkWin(m){return m<='2027-10'?{from:ymA(m,-1)+'-01',to:mEnd(m>'2027-07'?'2027-11':ymA(m,4)),old:1}:{from:ymA(m,-4)+'-01',to:mEnd(m),old:0}}
/* nächstes Begutachtungsalter nach einer Begutachtung im Alter a (a=0: noch nie begutachtet) */
const pkOld=a=>a<3?3:a<5?5:a+1,pkNewS=a=>a===0?4:a<10?a+2:a+1;
/* offizielle Fälligkeit: Termine vor Mai 2027 noch nach 3-2-1, alles danach nach 4-2-2-2-1 – auch für bereits zugelassene Fahrzeuge */
function pkStep(ez,a){const o=pkOld(a);return ymA(ez,o*12)<(TD()>=PK_DAY?'2027-01':PK_SW)?o:pkNewS(a)}
function pkCalc(v){const p=v.pk||{},ez=v.ez&&/^\d{4}-\d\d/.test(v.ez)?v.ez.slice(0,7):'';if(!ez)return null;
 const at=a=>ymA(ez,a*12),lm=p.last?p.last.slice(0,7):'';let a=lm?Math.max(0,Math.floor((ymD(ez,lm)+4)/12)):0,est=0,due,ag,pl='';
 if(p.due&&/^\d{4}-\d\d$/.test(p.due)){due=p.due;ag=Math.max(0,Math.round(ymD(ez,due)/12))}
 else{ag=pkStep(ez,a);due=at(ag);
  /* Gebrauchtwagen ohne letzte Begutachtung: Termine als pünktlich eingehalten annehmen (Schätzung) */
  if(!lm&&v.used){const T=TD();while(pkWin(due).to<T&&ag<90){ag=pkStep(ez,ag);due=at(ag);est=1}}
  /* Plakette vor dem 19.05.2027 ausgegeben: noch nach alter Regel gelocht → Austauschplakette möglich */
  if(!est&&(p.last||v.ez)<PK_DAY){const o=at(pkOld(a));if(o!==due)pl=o}}
 const nag=pkStep(ez,ag);
 return{ez,due,pl,age:ag,win:pkWin(due),next:at(nag),nextAge:nag,est,last:p.last||'',man:!!p.due,newRule:due>=PK_SW,issueY:+(lm||ez).slice(0,4)}}
function pkRule(c){if(!c.newRule)return{t:'3-2-1 (bisherige Regel)',d:c.age<=3?'erste Begutachtung 3 Jahre nach der Erstzulassung':c.age<=5?'zweite Begutachtung nach weiteren 2 Jahren':'jährlich ab dem 5. Jahr'};
 return{t:'4-2-2-2-1 (ab 19.05.2027)',d:c.age<=4&&!c.last?'erste Begutachtung 4 Jahre nach der Erstzulassung':c.age<=10?'alle 2 Jahre bis zum 10. Jahr':'jährlich ab dem 10. Jahr'}}
function pkSt(c){const T=TD(),w=c.win,me=mEnd(c.due);
 if(T>w.to)return{k:'late',t:'überfällig seit '+fmt(addD(w.to,1)),c:'s-ba'};
 if(T>me)return{k:'grace',t:'Nachfrist bis '+fmt(w.to),c:'s-ba'};
 if(T>=w.from)return{k:'now',t:'jetzt begutachten',c:'s-wa'};
 const d=dDiff(w.from);if(d<=60)return{k:'soon',t:'möglich '+rel(w.from),c:'s-gr'};
 const mo=ymD(T.slice(0,7),c.due);return{k:'ok',t:mo>=24?`in ${Math.floor(mo/12)} Jahren`:`in ${mo} Monaten`,c:'s-ok'}}
const pkDueK=k=>k==='late'||k==='grace'||k==='now';
function pkRows(){return S.veh.filter(v=>!v.archived).map(v=>{const c=pkCalc(v);return{v,c,s:c?pkSt(c):null}})}
function pkCount(){return pkRows().filter(r=>r.s&&pkDueK(r.s.k)).length}
const pkAgeTxt=c=>{const n=ymD(c.ez,TD().slice(0,7)),y=Math.floor(n/12),m=n%12;return n<0?'noch nicht zugelassen':y?`${y} ${y===1?'Jahr':'Jahre'}${m?` ${m} Mon.`:''}`:`${m} ${m===1?'Monat':'Monate'}`};

/* Prüfplakette als Grafik: Kennzeichen als Lochschrift, Monat außen, Jahr innen – gelocht wie in echt */
const PKF={'0':'0E11131519110E','1':'040C040404040E','2':'0E110102040 81F'.replace(' ',''),'3':'1F020402011 10E'.replace(' ',''),'4':'02060A121F0202','5':'1F101E0101110E','6':'0608101E11110E','7':'1F010204080808','8':'0E11110E11110E','9':'0E11110F01020C',
 A:'0E1111111F1111',B:'1E11111E11111E',C:'0E11101010110E',D:'1C121111111 21C'.replace(' ',''),E:'1F10101E10101F',F:'1F10101E101010',G:'0E111017111 10F'.replace(' ',''),H:'1111111F111111',I:'0E04040404040E',J:'07020202021 20C'.replace(' ',''),
 K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11111915131111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',
 U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',Y:'1111110A040404',Z:'1F01020408101F','-':'0000001F000000'};
function pkDots(t,cx,y,w){const s=String(t||'').toUpperCase().replace(/Ä/g,'A').replace(/Ö/g,'O').replace(/Ü/g,'U').replace(/[^A-Z0-9\- ]/g,'').replace(/\s+/g,' ').trim().slice(0,10);
 const n=s.length;if(!n)return'';const p=Math.min(3.8,w/(n*6-1)),x0=cx-(n*6-2)*p/2;let o='';
 [...s].forEach((ch,i)=>{const g=PKF[ch];if(!g)return;for(let r=0;r<7;r++){const b=parseInt(g.substr(r*2,2),16);for(let k=0;k<5;k++)if(b&(16>>k))o+=`<circle cx="${(x0+(i*6+k)*p).toFixed(1)}" cy="${(y+r*p).toFixed(1)}" r="${(p*.36).toFixed(2)}"/>`}});
 return`<g fill="#2f353b">${o}</g>`}
let pkN=0;
function pkSVG(v,c,cls){const cx=80,cy=134,R1=76,R2=51,R3=29,id='pka'+(++pkN),pt=(r,a)=>[cx+r*Math.sin(a*Math.PI/180),cy-r*Math.cos(a*Math.PI/180)],f=n=>n.toFixed(1);
 const pd=c?(c.pl||c.due):'',dm=c?+pd.slice(5,7):0,dy=c?+pd.slice(0,4):0,y0=c?Math.min(c.issueY,dy-1):new Date().getFullYear();let g='';
 for(let i=0;i<12;i++){const a=i*30+15,[x1,y1]=pt(R2,a),[x2,y2]=pt(R1,a);g+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`}
 for(let j=0;j<7;j++){const a=j*360/7+180/7,[x1,y1]=pt(R3,a),[x2,y2]=pt(R2,a);g+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`}
 let t='';for(let m=1;m<=12;m++){const[x,y]=pt(63.5,(m%12)*30);t+=`<text x="${f(x)}" y="${f(y)}" font-size="15">${m}</text>`}
 for(let j=0;j<7;j++){const[x,y]=pt(40,j*360/7);t+=`<text x="${f(x)}" y="${f(y)}" font-size="13.5">${String((y0+j)%100).padStart(2,'0')}</text>`}
 let h='';if(c){const[mx,my]=pt(63.5,(dm%12)*30),j=dy-y0,[yx,yy]=pt(40,j*360/7);h=`<g fill="#1c2227" stroke="#0e1215" stroke-width=".8"><circle cx="${f(mx+1.5)}" cy="${f(my+1)}" r="7"/><circle cx="${f(yx+1.2)}" cy="${f(yy+1)}" r="6.6"/></g>`}
 return`<svg class="pkpl ${cls||''}${c?'':' pk-empty'}" viewBox="0 0 160 214" role="img" aria-label="Prüfplakette${c?', gelocht '+ymT(c.pl||c.due):', noch nicht eingetragen'}${v.plate?', Kennzeichen '+E(v.plate):''}">
 <path d="M13 2H147Q158 2 158 13V134A78 78 0 0 1 2 134V13Q2 2 13 2Z" fill="#f2f3f1" stroke="#c9ced2" stroke-width="1.5"/>
 ${v.plate?pkDots(v.plate,cx,17,128):`<text x="80" y="28" font-size="10" fill="#9aa3ab" text-anchor="middle" font-family="Inter,Arial,sans-serif">ohne Kennzeichen</text>`}
 <g fill="none" stroke="#1f2428" stroke-width="2"><circle cx="${cx}" cy="${cy}" r="${R1}"/><circle cx="${cx}" cy="${cy}" r="${R2}"/><circle cx="${cx}" cy="${cy}" r="${R3}"/>${g}</g>
 <g fill="#1f2428" text-anchor="middle" dominant-baseline="central" font-family="'Barlow Semi Condensed',Arial,sans-serif" font-weight="600">${t}</g>
 <defs><radialGradient id="${id}g" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#8d9aa6"/><stop offset="1" stop-color="#4b5864"/></radialGradient><path id="${id}" d="M${cx-21.5} ${cy+2}A21.5 21.5 0 1 1 ${cx+21.5} ${cy+2}"/></defs>
 <circle cx="${cx}" cy="${cy}" r="${R3-3}" fill="url(#${id}g)"/><text font-size="4.7" fill="#dfe5ea" letter-spacing=".25" font-family="Inter,Arial,sans-serif"><textPath href="#${id}" startOffset="50%" text-anchor="middle">REPUBLIK ÖSTERREICH</textPath></text>
 <path d="M${cx} ${cy-9}l3 4 5-2-2 5 3 3-5 1-1 7h-6l-1-7-5-1 3-3-2-5 5 2z" fill="#2d3741" opacity=".75"/>${h}</svg>`}

function pkInfo(v,c){const s=pkSt(c),r=pkRule(c);
 return`<div class="pk-due"><span class="lbl">Nächstes Pickerl</span><b>${ymT(c.due)}</b><span class="pill ${s.c}">${s.t}</span>${c.pl?`<small class="pk-gl">Plakette gelocht: ${ymS(c.pl)}</small>`:''}</div>
 <div class="pk-meta"><div><span>Begutachtung möglich</span>${fmt(c.win.from)} – ${fmt(c.win.to)}${c.win.old?'<em> inkl. Nachfrist</em>':''}</div>
 <div class="pk-mr"><span>Regel</span>${r.t} · ${r.d}</div><div class="pk-mr"><span>Danach</span>${ymT(c.next)}</div>
 ${c.est?`<div class="pk-note">Geschätzt: keine letzte Begutachtung eingetragen.</div>`:''}${c.pl?`<div class="pk-note">Plakette gelocht auf ${ymT(c.pl)} (alte Regel). ${TD()<PK_DAY?'Ab':'Seit'} 19.05.2027 gilt 4-2-2-2-1 → fällig erst ${ymT(c.due)}. Austauschplakette ohne Begutachtung bei Prüf- oder Zulassungsstelle (ca. 12 €).</div>`:''}</div>`}
function pkRow({v,c}){const f=v.fin;
 return`<div class="pkr${c?'':' nod'}" onclick="openVeh('${f}','pk')"${HSK()?'':' role="button" tabindex="0"'}>
 <div class="pk-pl">${pkSVG(v,c)}</div>
 <div class="pk-car" style="--carbg:var(--sf)">${carSVG(v,'thumb')}<div style="min-width:0">${HSK()?`<button class="fn-b">${vname(v)}</button>${vrole(v)}`:`<b>${vname(v)}${vrole(v)}</b>`}${v.plate?`<span class="kz">${E(v.plate)}</span>`:''}<div class="t2">${finCopy(f)}</div>
  <div class="t2">${c?`EZ ${ymS(c.ez)} · ${pkAgeTxt(c)} · `:''}${v.bj?`Bj. ${E(v.bj)} · `:''}${v.used?'Gebrauchtwagen':'Neuwagen'}${c&&c.last?` · zuletzt ${fmt(c.last)}`:''}</div></div></div>
 ${c?pkInfo(v,c):`<div class="pk-due"><span class="lbl">Nächstes Pickerl</span><b class="muted">nicht eingetragen</b><span class="muted" style="font-size:12.5px">${v.used?'Erstzulassung und letzte Begutachtung fehlen':'z. B. noch nicht zugelassen'}</span></div><div></div>`}
 <div class="pk-act">${c?`<button class="btn sm${NSK()&&!pkDueK(pkSt(c).k)?'':' p'}" onclick="event.stopPropagation();pkDone('${f}')">${IC.check} Begutachtung eintragen</button>`:''}<button class="btn sm${c||NSK()?'':' p'}" onclick="event.stopPropagation();pkModal('${f}')" title="Pickerl-Daten bearbeiten">${c?IC.edit+'<span class="bt"> Bearbeiten</span>':IC.plus+' Pickerl eintragen'}</button></div></div>`}
function pkMatch(v,q){if(!q)return true;const c=pkCalc(v),h=[v.fin,v.brand,v.model,v.variant,v.color,v.plate,v.nr,v.bj,v.spot,v.loc,v.used?'gebrauchtwagen':'neuwagen',c?ymT(c.due)+' '+ymS(c.due):''].join(' ').toLowerCase(),hn=h.replace(/[\s-]/g,'');return q.split(/\s+/).every(w=>h.includes(w)||hn.includes(w.replace(/-/g,'')))}
function pkPage(){const pq=(S.pkQ||'').trim().toLowerCase(),R=pkRows().filter(r=>pkMatch(r.v,pq)),has=R.filter(r=>r.c).sort((a,b)=>a.c.due<b.c.due?-1:a.c.due>b.c.due?1:0),none=R.filter(r=>!r.c),T=TD();
 const F={'':has,due:has.filter(r=>pkDueK(r.s.k)),q:has.filter(r=>r.c.win.from<=addD(T,92)&&!pkDueK(r.s.k)),none};
 if(!F[S.pkF||''])S.pkF='';const L=F[S.pkF||''],ch=(k,l)=>`<button role="tab" aria-selected="${(S.pkF||'')===k}" class="${(S.pkF||'')===k?'on':''}${k==='due'&&F.due.length?' miss':''}" onclick="S.pkF='${k}';render()">${l} <span class="n">${F[k].length}</span></button>`;
 return`<div class="head"><h2>${NSK()?'':'<span class="eye">Wiederkehrende Begutachtung</span>'}§57a-Pickerl</h2><button class="btn${NSK()?' ib':''}" onclick="pkHelp()" aria-label="So wird gerechnet">${NSK()?IC.info||IC.pk:IC.pk}<span>So wird gerechnet</span></button></div>
 <div class="tools" style="margin-bottom:12px"><input id="pkq" type="search" placeholder="Suchen: Marke, Modell, Kennzeichen, FIN, Farbe, Fälligkeit …" value="${E(S.pkQ||'')}" style="flex:1 1 260px" autocomplete="off"></div>
 <div class="chips" role="tablist" aria-label="Pickerl filtern">${ch('','Alle')}${ch('due','Fällig / überfällig')}${ch('q','Nächste 3 Monate')}${ch('none','Ohne Daten')}</div>
 <section class="panel pkl">${L.length?L.map(pkRow).join(''):`<p class="empty">${pq?`Kein Fahrzeug passt zu „${E(S.pkQ)}“.`:S.pkF==='none'?'Bei allen Fahrzeugen sind Pickerl-Daten eingetragen.':S.pkF?'Keine Fahrzeuge in dieser Auswahl.':'Noch keine Pickerl-Daten eingetragen.<br>Öffne unten „Ohne Daten“ oder ein Fahrzeug und trage die Erstzulassung ein.'}</p>`}</section>
 ${!S.pkF&&none.length?`<section class="panel pkl" style="margin-top:16px"><div class="ph"><h3>Ohne Pickerl-Daten</h3><span class="muted">${none.length} ${none.length===1?'Fahrzeug':'Fahrzeuge'} · z. B. noch nicht zugelassen</span></div>${none.map(pkRow).join('')}</section>`:''}`}
function pkDash(){const R=pkRows().filter(r=>r.s&&(pkDueK(r.s.k)||r.s.k==='soon')).sort((a,b)=>a.c.due<b.c.due?-1:1);if(!R.length)return'';
 return`<section class="panel"><div class="ph"><h3>§57a-Pickerl</h3><span class="muted">${R.length} fällig oder bald fällig</span><button class="btn sm" onclick="go('pk')">Alle anzeigen</button></div>
 ${R.slice(0,5).map(({v,c,s})=>`<div class="pkd" onclick="openVeh('${v.fin}','pk')"${HSK()?'':' role="button" tabindex="0"'}>${pkSVG(v,c,'mini')}<div style="min-width:0">${HSK()?`<button type="button" class="fn-b">${vname(v)}</button>${vrole(v)}`:`<b>${vname(v)}${vrole(v)}</b>`}${v.plate?`<span class="kz">${E(v.plate)}</span>`:''}<div class="t2">${finCopy(v.fin)}</div></div><div class="pkd-d"><b>${ymT(c.due)}</b><span class="pill ${s.c}">${s.t}</span></div><span class="chev">${IC.chev}</span></div>`).join('')}</section>`}
function pkTab(v){const c=pkCalc(v);
 if(!c)return`<div class="pb pk-tab">${pkSVG(v,null,'big')}<div><h3 style="margin:0 0 6px">Noch keine Pickerl-Daten</h3><p class="muted" style="margin:0 0 14px">Trage die Erstzulassung${v.used?' und die letzte §57a-Begutachtung':''} ein. Daraus wird der nächste Termin nach § 57a KFG berechnet: ab 19.05.2027 nach der neuen 4-2-2-2-1-Regel, auch für bereits zugelassene Fahrzeuge.</p><button class="btn p" onclick="pkModal('${v.fin}')">${IC.plus} Pickerl eintragen</button></div></div>`;
 return`<div class="pb pk-tab">${pkSVG(v,c,'big')}<div style="min-width:0">${pkInfo(v,c)}
 <div class="pk-meta" style="margin-top:4px"><div><span>Kennzeichen</span>${E(v.plate)||'–'}</div><div><span>Erstzulassung</span>${fmt(v.ez)} · ${pkAgeTxt(c)}</div><div><span>Letzte Begutachtung</span>${c.last?fmt(c.last):v.used?'nicht eingetragen':'noch keine'}${c.man?' · Termin manuell laut Plakette':''}</div></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn p" onclick="pkDone('${v.fin}')">${IC.check} Begutachtung eintragen</button><button class="btn" onclick="pkModal('${v.fin}')">${IC.edit} Bearbeiten</button></div></div></div>`}
function pkHelp(){modal(`<header><div style="flex:1"><h3>So wird das Pickerl berechnet</h3><span class="muted">§ 57a KFG, Pkw (Klasse M1)</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb pk-help"><p><b>Bis 18.05.2027 (3-2-1):</b> erste Begutachtung 3 Jahre nach der Erstzulassung, dann nach 2 Jahren, danach jährlich. Toleranz: 1 Monat vor bis 4 Monate nach dem gelochten Monat.</p>
 <p><b>Ab 19.05.2027 (4-2-2-2-1):</b> erste Begutachtung 4 Jahre nach der Erstzulassung, dann alle 2 Jahre bis zum 10. Jahr, danach jährlich. Die Begutachtung ist bis zu 4 Monate vor dem gelochten Monat möglich, eine Nachfrist gibt es nicht mehr.</p>
 <p><b>Gilt auch für bereits zugelassene Fahrzeuge:</b> Neu- und Gebrauchtwagen werden nach ihrem Alter eingeordnet. Liegt die nächste Fälligkeit ab Mai 2027, zählt schon die neue Regel; nach einer Begutachtung folgt die nächste bis zum 10. Jahr nach 2 Jahren, danach jährlich.</p>
 <p><b>Plakette noch nach alter Regel gelocht?</b> Wurde das Pickerl vor dem 19.05.2027 ausgegeben, zeigt die Plakette den alten Termin (z. B. Erstzulassung 06/2026 → gelocht 06/2029, neu fällig 06/2030). Ab 19.05.2027 gibt es dafür eine Austauschplakette ohne Begutachtung. Die Grafik zeigt die echte Lochung, der Termin daneben die Fälligkeit nach neuer Regel.</p>
 <p><b>Plaketten mit Lochung Jänner bis Oktober 2027</b> behalten die alte Nachfrist, längstens bis Ende November 2027.</p>
 <p class="hint">Der Monat der Fälligkeit ist der Monat der Erstzulassung. Steht auf der Plakette ein anderer Termin, kann er beim Fahrzeug unter „Bearbeiten“ als „Termin laut Plakette“ eingetragen werden. Angaben ohne Gewähr – maßgeblich ist die gelochte Plakette bzw. das Gutachten.</p></div>
 <footer><button class="btn p" onclick="closeM()">Verstanden</button></footer>`)}
function pkModal(fin){const v=veh(fin),p=v.pk||{};
 modal(`<header><div style="flex:1"><h3>§57a-Pickerl eintragen</h3><span class="muted">${vname(v)}${vrole(v)} · ${v.used?'Gebrauchtwagen':'Neuwagen'}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb pk-form"><div class="pk-prev" id="pkpv"></div><div class="fg1">
 <label class="f">Kennzeichen<input id="pkk" value="${E(v.plate)}" placeholder="z. B. VB-123AB" style="text-transform:uppercase" oninput="pkPrev('${fin}')"></label>
 <label class="f">${v.used?'Erstzulassung (Zulassungsschein, Feld B)':'Zugelassen am / Pickerl erhalten am'}<input type="date" id="pkez" value="${E(v.ez)}" max="${TD()}" oninput="pkPrev('${fin}')"></label>
 <label class="f">Letzte §57a-Begutachtung ${v.used?'(Pickerl erhalten am)':'<em style="font-style:normal;font-weight:400">– leer lassen, wenn noch keine</em>'}<input type="date" id="pkl" value="${E(p.last)}" max="${TD()}" oninput="pkPrev('${fin}')"></label>
 <details class="pk-adv" ${p.due?'open':''}><summary>Termin weicht von der Plakette ab?</summary><label class="f" style="margin-top:8px">Termin laut Plakette (Monat)<input type="month" id="pkd" value="${E(p.due)}" oninput="pkPrev('${fin}')"></label><span class="hint">Nur ausfüllen, wenn die gelochte Plakette einen anderen Monat zeigt. Leer = automatisch berechnen.</span></details>
 <p class="msg err" id="pkerr"></p></div></div>
 <footer>${v.ez||p.last?`<button class="btn" style="margin-right:auto" onclick="pkClear('${fin}')">Entfernen</button>`:''}<button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="pksv" onclick="pkSave('${fin}')">Speichern</button></footer>`);pkPrev(fin)}
function pkForm(fin){const v=veh(fin);return{...v,plate:$('pkk').value.trim().toUpperCase().replace(/\s+/g,' '),ez:$('pkez').value,pk:{last:$('pkl').value,due:$('pkd').value}}}
function pkPrev(fin){const x=pkForm(fin),c=pkCalc(x),el=$('pkpv');if(!el)return;el.innerHTML=pkSVG(x,c,'big')+(c?`<div class="pk-pt"><b>${ymT(c.due)}</b><span class="pill ${pkSt(c).c}">${pkSt(c).t}</span>${c.pl?`<small>Plakette gelocht: ${ymS(c.pl)}</small>`:''}<small>${pkRule(c).t}</small></div>`:`<div class="pk-pt"><small>Datum eintragen – der Termin wird sofort berechnet.</small></div>`)}
async function pkSave(fin){const x=pkForm(fin),v=veh(fin),T=TD(),e=t=>$('pkerr').textContent=t;
 if(!x.ez)return e(v.used?'Bitte die Erstzulassung eintragen.':'Bitte das Datum der Zulassung eintragen.');
 if(x.ez>T||(x.pk.last&&x.pk.last>T))return e('Das Datum darf nicht in der Zukunft liegen.');
 if(x.pk.last&&x.pk.last<x.ez)return e('Die letzte Begutachtung kann nicht vor der Erstzulassung liegen.');
 busy('pksv',true,'Speichern …');
 try{await db.doc('vehicles/'+fin).update({plate:x.plate,ez:x.ez,pk:x.pk})}catch(err){busy('pksv',false,'Speichern');return e('Speichern nicht möglich: keine Schreibrechte.')}
 Object.assign(v,{plate:x.plate,ez:x.ez,pk:x.pk});const c=pkCalc(v);log(fin,`§57a-Pickerl eingetragen: Erstzulassung ${fmt(x.ez)}${x.pk.last?', letzte Begutachtung '+fmt(x.pk.last):''} · fällig ${ymT(c.due)}`);
 closeM();render();toast(`Pickerl gespeichert · fällig ${ymT(c.due)}`)}
async function pkClear(fin){if(!confirm('Pickerl-Daten (letzte Begutachtung, Termin laut Plakette) entfernen? Erstzulassung und Kennzeichen bleiben erhalten.'))return;
 try{await db.doc('vehicles/'+fin).update({pk:{last:'',due:''}})}catch(e){return $('pkerr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 veh(fin).pk={last:'',due:''};log(fin,'§57a-Pickerl-Daten entfernt');closeM();render()}
function pkDone(fin){const v=veh(fin),c=pkCalc(v);
 modal(`<header><div style="flex:1"><h3>Begutachtung eintragen</h3><span class="muted">${vname(v)}${vrole(v)}${v.plate?' · '+E(v.plate):''}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">Begutachtet am (neues Pickerl erhalten)<input type="date" id="pkdd" value="${TD()}" max="${TD()}"></label>
 <p class="hint">Bisher fällig: ${c?ymT(c.due):'–'}. Der nächste Termin wird danach automatisch berechnet.</p><p class="msg err" id="pkerr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="pksv" onclick="pkDoneSave('${fin}')">Speichern</button></footer>`)}
async function pkDoneSave(fin){const v=veh(fin),d=$('pkdd').value;if(!d)return $('pkerr').textContent='Bitte das Datum eintragen.';if(d>TD())return $('pkerr').textContent='Das Datum darf nicht in der Zukunft liegen.';
 if(v.ez&&d<v.ez)return $('pkerr').textContent='Das Datum liegt vor der Erstzulassung.';
 const pk={last:d,due:''};busy('pksv',true,'Speichern …');
 try{await db.doc('vehicles/'+fin).update({pk})}catch(e){busy('pksv',false,'Speichern');return $('pkerr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 v.pk=pk;const c=pkCalc(v);log(fin,`§57a-Begutachtung am ${fmt(d)} · nächstes Pickerl ${c?ymT(c.due):'–'}`);closeM();render();toast(`Begutachtung gespeichert · nächstes Pickerl ${c?ymT(c.due):'–'}`)}

function dash(){const T=TD(),a=S.veh.filter(v=>!v.archived),op=activeTasks().filter(t=>t.status!=='Erledigt'),bl=battLow(),pr=S.prob.filter(p=>p.status==='Offen'&&!veh(p.fin).archived);
 const late=op.filter(t=>t.due<T).sort((x,y)=>x.due<y.due?-1:x.due>y.due?1:0),nxA=op.filter(t=>t.due>=T).sort((x,y)=>x.due<y.due?-1:x.due>y.due?1:0),nx=nxA.slice(0,5);
 const gs={};late.forEach(t=>{(gs[t.fin]=gs[t.fin]||[]).push(t)});const glA=Object.entries(gs).map(([f,l])=>[f,l.sort((x,y)=>x.due<y.due?-1:1)]).sort((x,y)=>x[1][0].due<y[1][0].due?-1:1);
 /* Dashboard zeigt nur 5 Fahrzeuge mit überfälligen Maßnahmen (beim Auswählen alle) – der Rest über „Alle anzeigen“ im Rundgang */
 const gl=S.selMode?glA:glA.slice(0,5);
 const K=(n,l,c,go,sh,ic)=>`<div class="kpi ${n?c:'zero'}" ${go?`role="button" tabindex="0" onclick="${go}"`:''}><b>${n}</b><i class="ki">${ic}</i><span class="kl">${l}</span><span class="ks">${sh}</span></div>`;
 const hr=new Date().getHours(),greet=hr<11?'Guten Morgen':hr<18?'Servus':'Guten Abend';
 const dstr=new Date().toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 if(NSK())return(sk('dash')||dashP)({T,a,op,bl,pr,late,nxA,glA,greet,dstr});
 return`${dashTop({T,a,op,bl,pr,late,K,greet,dstr})}
 <div class="dash">
  <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
  ${gl.length?`<section class="panel"><div class="ph"><h3>Überfällig</h3><span class="muted">${late.length} ${late.length===1?'Maßnahme':'Maßnahmen'} bei ${glA.length} ${glA.length===1?'Fahrzeug':'Fahrzeugen'}</span>${S.selMode?'':`<button class="btn sm" onclick="selStart()">${IC.sel} Auswählen</button>`}<button class="btn sm" onclick="go('tour')">Alle anzeigen${glA.length>gl.length?` (${glA.length})`:''}</button></div>
   ${gl.map(([f,l])=>{const v=veh(f),o=S.selMode||S.openG.has(f);return`<details class="vgp" ${o?'open':''} ontoggle="togG(this,'${f}')"><summary style="--carbg:var(--sf)">${carSVG(v,'thumb')}<div style="min-width:0"><b>${vname(v)}${vrole(v)}</b><div class="t2">${finCopy(f)}${place(v)?`<span>${IC.pin} ${E(place(v))}</span>`:''}</div></div><span class="pill s-ba">${l.length} überfällig · ${rel(l[0].due)}</span><span class="chev">${IC.chev}</span></summary><ul class="tl">${taskLis(l,{del:1,cmp:1})}</ul></details>`}).join('')}</section>`:''}
  ${pkDash()}
  <section class="panel"><div class="ph"><h3>Als Nächstes</h3><span class="muted">die nächsten ${nx.length} von ${nxA.length}</span><button class="btn sm" onclick="S.view='cal';render()">${IC.cal} Kalender</button><button class="btn sm" onclick="go('tour')">Alle anzeigen</button></div>
   ${nx.length?(()=>{const ng=[];nx.forEach(t=>{const g=ng.find(x=>x[0]===t.fin);g?g[1].push(t):ng.push([t.fin,[t]])});
    return ng.map(([f,l])=>{const v=veh(f);return`<div class="ngp"><div class="ngh" style="--carbg:var(--sf)" onclick="openVeh('${f}')" title="Fahrzeug öffnen">${carSVG(v,'thumb')}<div style="min-width:0"><b>${vname(v)}${vrole(v)}</b><div class="t2">${finCopy(f)}${place(v)?`<span>${IC.pin} ${E(place(v))}</span>`:''}</div></div><span class="pill s-gr">${l.length} ${l.length===1?'Maßnahme':'Maßnahmen'}</span><span class="chev">${IC.chev}</span></div><ul class="tl">${taskLis(l,{cmp:1})}</ul></div>`}).join('')})():`<p class="empty">${S.veh.length?'Keine anstehenden Maßnahmen.':'Keine offenen Maßnahmen. Lege ein Fahrzeug an, dann erscheint hier sein Pflegeplan.'}</p>`}</section>
  </div>
  <section class="panel"><div class="ph"><h3>Fahrzeuge</h3><button class="btn sm" onclick="S.view='veh_l';render()">Alle anzeigen</button></div>
   <div class="pb">${a.length?`<div class="vg">${a.slice().sort((x,y)=>{const nx_=f=>(S.tasks.filter(t=>t.fin===f&&t.status!=='Erledigt').map(t=>t.due).sort()[0]||'9');return nx_(x.fin)<nx_(y.fin)?-1:1}).slice(0,6).map(vCard).join('')}</div>`:`<p class="empty">Noch keine Fahrzeuge.<br><button class="btn p" style="margin-top:10px" onclick="vehModal()">${IC.plus} Erstes Fahrzeug anlegen</button></p>`}</div></section>
 </div>`}

/* Test-Design „Prüfstand“: Kennzahlenleiste der Startseite (statt einzelner Karten); jede Kennzahl führt zur passenden Liste */
function dashKbar({T,a,op,bl,pr,late}){const lv=new Set(late.map(t=>t.fin)).size,old=late[0],oldD=old?dayDiff(T,old.due):0;
 const days=[...Array(7)].map((_,i)=>{const d=addD(T,i+1);return{d,n:op.filter(t=>t.due===d).length}}),n7=days.reduce((x,y)=>x+y.n,0)+op.filter(t=>t.due===T).length,nT=op.filter(t=>t.due===T).length,mx=Math.max(1,nT,...days.map(x=>x.n));
 const wd=d=>new Date(d+'T12:00:00').toLocaleDateString('de-AT',{weekday:'short'}).replace('.','').slice(0,2);
 const nu=a.filter(v=>!v.used).length,us=a.length-nu,chg=a.filter(v=>v.chg).length,pct=n=>a.length?(n/a.length*100).toFixed(1)+'%':'0';
 const lp=pr.slice().sort((x,y)=>(y.date||'').localeCompare(x.date||''))[0];
 return`<div class="kbar kbar-d" role="group" aria-label="Kennzahlen">
 <button class="k k-late${late.length?' on':''}" onclick="go('tour')"><span class="kl">Überfällig</span><span class="kv"><b class="num">${late.length}</b><span>${late.length===1?'Maßnahme':'Maßnahmen'}${late.length?` · ${lv} ${lv===1?'Fahrzeug':'Fahrzeuge'}`:''}</span></span><span class="kx">${old?`am längsten: <b>${E(vname(veh(old.fin)))}</b> · ${oldD} ${oldD===1?'Tag':'Tage'}`:'alles im Plan'}</span><span class="kgo">Rundgang ${IC.chev}</span></button>
 <button class="k k-week" onclick="S.tourR='week';go('tour')"><span class="kl">Nächste 7 Tage</span><span class="kv"><b class="num">${n7}</b><span>fällig${nT?` · heute ${nT}`:''}</span></span>
  <span class="kd" role="img" aria-label="Fällige Maßnahmen je Tag">${[{d:T,n:nT,t:1},...days].map(x=>`<span class="${x.t?'td':''}" title="${fmt(x.d)}: ${x.n}"><i style="height:${x.n?Math.round(3+x.n/mx*19):2}px"></i><em>${x.t?'heute':wd(x.d)}</em></span>`).join('')}</span></button>
 <button class="k" onclick="goVeh('low')"><span class="kl">12V laden</span><span class="kv"><b class="num">${bl.length}</b><span>${bl.length===1?'Fahrzeug':'Fahrzeuge'} unter ${String(MEAS.b12.thr()).replace('.',',')} V</span></span><span class="kx">${chg?`${chg} am Ladegerät`:'keines am Ladegerät'}</span></button>
 <button class="k" onclick="go('prob')"><span class="kl">Probleme</span><span class="kv"><b class="num">${pr.length}</b><span>offen</span></span><span class="kx">${lp?`zuletzt: <b>${E(vname(veh(lp.fin)))}</b>`:'keine offenen'}</span></button>
 <button class="k k-best" onclick="goVeh('')"><span class="kl">Bestand</span><span class="kv"><b class="num">${a.length}</b><span>Fahrzeuge</span></span><span class="kbar-stk"><i class="c1" style="width:${pct(nu)}"></i><i class="c3" style="width:${pct(us)}"></i></span><span class="kx"><span><i class="c1"></i>Neu <b class="num">${nu}</b></span><span><i class="c3"></i>Gebraucht <b class="num">${us}</b></span></span></button>
 </div>`}

/* ---------- Startseite: Kopfbereich ---------- */
function dashTop({T,a,op,bl,pr,late,K,greet,dstr}){
 const first=E(me().split(' ')[0]),n7=op.filter(t=>t.due>=T&&t.due<=addD(T,7)).length,nL=late.length;
 return`<div class="head"><h2><span class="eye">${dstr}</span>${greet}, ${first}</h2><button class="btn" onclick="scanModal()">${IC.scan} FIN scannen</button>${addBtn()}</div>
 <div class="kpis">${K(nL,'Maßnahmen überfällig','ba',"go('tour')",'Überfällig',IC.clock)}${K(n7,'fällig in den nächsten 7 Tagen','wa',"S.tourR='week';go('tour')",'7 Tage',IC.cal)}${K(bl.length,'Fahrzeuge: Batterie laden','ba',"goVeh('low')",'Batterie',IC.b12)}${K(pr.length,'offene Probleme','pu',"go('prob')",'Probleme',IC.warn)}${K(a.length,'Fahrzeuge im Bestand','ac',"goVeh('')",'Fahrzeuge',IC.car)}</div>
`}

/* ===== Test-Design „Prüfstand“: Fahrzeugübersicht ===== */
const dayDiff=(a,b)=>Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
/* Fälligkeit: immer dasselbe Etikett + Datum dahinter, nur die Farbe zeigt die Dringlichkeit (rot überfällig · gelb bis 7 Tage · grau später) */
function dueCell(t,mv){const[k,x]=dueLbl(t.due);
 return`<div class="nxt"><span class="tt">${icon(catOf(t))}<span>${E(t.title)}</span></span><span class="st"><span class="pill ${k}">${x}</span><span class="st-d">${fmt(t.due)}</span>${mv||''}</span></div>`}
/* Kennzahlenleiste über der Tabelle: jede Kennzahl ist zugleich Filter */
function fleetKpis(){const A=S.veh.filter(v=>!v.archived),T=TD(),nu=A.filter(v=>!v.used).length,us=A.length-nu,vf=A.filter(v=>!v.used&&v.role==='vfw').length;
 const fins=new Set(A.filter(v=>!paused(v)).map(v=>v.fin)),late=S.tasks.filter(t=>t.status!=='Erledigt'&&!t.removed&&t.due<T&&fins.has(t.fin)),lv=new Set(late.map(t=>t.fin)),old=late.slice().sort((a,b)=>a.due<b.due?-1:1)[0],oldD=old?dayDiff(T,old.due):0;
 const last={};readings().filter(r=>r.cat==='b12'&&fins.has(r.t.fin)).forEach(r=>last[r.t.fin]=r.v);const vs=Object.values(last),thr=MEAS.b12.thr(),bl=battLow().filter(f=>fins.has(f)).length,nm=A.length-vs.length;
 const edges=[thr-0.6,thr-0.4,thr-0.2,thr,thr+0.1,thr+0.2,thr+0.3],bins=[...edges,99].map((h,i)=>({h,n:vs.filter(x=>x<h&&(i===0||x>=edges[i-1])).length})),mx=Math.max(1,...bins.map(b=>b.n));
 const hv=A.filter(v=>!v.used),hd=hv.filter(v=>v.hand==='done').length,ho=hv.filter(v=>v.hand==='open').length,hn=hv.length-hd-ho,pc=hv.length?Math.round(hd/hv.length*100):0;
 const pct=n=>A.length?(n/A.length*100).toFixed(1)+'%':'0';const V=x=>String(x).replace('.',',');
 return`<div class="kbar" role="group" aria-label="Kennzahlen">
 <button class="k k-best" onclick="S.fl='';render()"><span class="kl">Bestand</span><span class="kv"><b class="num">${A.length}</b><span>Fahrzeuge</span></span>
  <span class="kbar-stk" role="img" aria-label="${nu-vf} Neuwagen, ${vf} Vorführwagen, ${us} Gebrauchtwagen"><i class="c1" style="width:${pct(nu-vf)}"></i><i class="c2" style="width:${pct(vf)}"></i><i class="c3" style="width:${pct(us)}"></i></span>
  <span class="kx"><span><i class="c1"></i>Neu <b class="num">${nu-vf}</b></span>${vf?`<span><i class="c2"></i>Vorführ <b class="num">${vf}</b></span>`:''}<span><i class="c3"></i>Gebraucht <b class="num">${us}</b></span></span></button>
 <button class="k k-late${late.length?' on':''}" onclick="go('tour')"><span class="kl">Überfällig</span><span class="kv"><b class="num">${late.length}</b><span>${late.length===1?'Maßnahme':'Maßnahmen'}${late.length?`<span class="l-d"> · ${lv.size} ${lv.size===1?'Fahrzeug':'Fahrzeuge'}</span>`:''}</span></span>
  <span class="kx">${old?`am längsten: <b>${E(vname(veh(old.fin)))}</b> · ${oldD} ${oldD===1?'Tag':'Tage'}`:'alles im Plan'}</span><span class="kgo">Rundgang ${IC.chev}</span></button>
 <button class="k k-bat" onclick="S.fl='low';render()"><span class="kl">12V-Batterien${nm?`<span class="kr">${nm} ohne Messung</span>`:''}</span><span class="kv"><b class="num">${bl}</b><span>unter ${V(thr)} V</span></span>
  <span class="kh" role="img" aria-label="Letzte Messung je Fahrzeug von schwach bis voll">${bins.map(b=>`<i class="${b.h<=thr?'lo':b.h<=thr+0.1+1e-9?'mid':''}" style="height:${b.n?Math.round(4+b.n/mx*18):2}px" title="${b.n} Fahrzeug${b.n===1?'':'e'}"></i>`).join('')}</span>
  <span class="kx kx-ax"><span>&lt; ${V((thr-0.6).toFixed(1))}</span><span>${V(thr)}</span><span>${V((thr+0.3).toFixed(1))} +</span></span></button>
 <button class="k k-hand" onclick="S.fl='hopen';render()"><span class="kl">Übergaben</span><span class="kv"><b class="num">${hd}</b><span>von ${hv.length} erledigt</span></span>
  <span class="kp"><i style="width:${pc}%"></i></span><span class="kx">${ho} ausständig${hn?` · ${hn} nicht erfasst`:''}</span></button>
 </div>`}
/* 12V-Spannung: letzter Messwert + Verlauf der letzten Messungen mit Ladegrenze */
function voltCell(v,rs){const thr=MEAS.b12.thr();if(!rs||!rs.length)return`<span class="vlt na">keine Messung</span>${v.chg?`<span class="vchg">${IC.bolt}lädt</span>`:''}`;
 const p=rs.slice(-8),x=p[p.length-1].v,c=v.chg?'ok':x<thr?'crit':x<thr+0.1?'low':'ok';
 let sp='';if(p.length>1){const lo=Math.min(thr-0.2,...p.map(r=>r.v)),hi=Math.max(thr+0.3,...p.map(r=>r.v)),Y=n=>(20-(n-lo)/(hi-lo)*17).toFixed(1),X=i=>(i*(58/(p.length-1))).toFixed(1);
  sp=`<svg class="vsp" viewBox="-2 0 62 22" aria-hidden="true"><line x1="-2" x2="60" y1="${Y(thr)}" y2="${Y(thr)}" class="thr"/><polyline points="${p.map((r,i)=>X(i)+','+Y(r.v)).join(' ')}" class="ln ${c}"/><circle cx="${X(p.length-1)}" cy="${Y(x)}" r="2.2" class="dt ${c}"/></svg>`}
 return`<span class="vlt ${c}">${sp}<b class="num">${String(x.toFixed(2)).replace('.',',')} V</b></span>${v.chg?`<span class="vchg">${IC.bolt}lädt</span>`:c==='crit'?'<span class="vchg crit">laden</span>':''}`}
const handP=v=>v.used?'<span class="hp na">–</span>':v.hand==='done'?`<span class="hp ok">${IC.check}${v.handAt?fmt(v.handAt).slice(0,6):'erledigt'}</span>`:v.hand==='open'?'<span class="hp open">ausständig</span>':'<span class="hp na">nicht erfasst</span>';
const finP=f=>`<span class="mono fin-copy fin-p" data-fin="${E(f)}" title="FIN ${E(f)} kopieren" role="button" tabindex="0">${E(f.slice(0,-6))}<b>${E(f.slice(-6))}</b></span>`;
/* Handy: Spannung nur zeigen, wenn sie zu niedrig ist */
const lowTxt=(v,rs)=>{const x=rs&&rs.length?rs[rs.length-1].v:null;return x!=null&&!v.chg&&x<MEAS.b12.thr()?`<span class="st-v">${String(x.toFixed(2)).replace('.',',')} V</span>`:''};
function fleetTableP(l,NT){const OT={},RB={};S.tasks.forEach(t=>{if(t.status!=='Erledigt'&&!t.removed)(OT[t.fin]=OT[t.fin]||[]).push(t)});readings().forEach(r=>{if(r.cat==='b12')(RB[r.t.fin]=RB[r.t.fin]||[]).push(r)});
 const rows=l.map(v=>{const nx=(OT[v.fin]||[]).sort((a,b)=>a.due<b.due?-1:1)[0],d=v.deliv?dayDiff(TD(),v.deliv):null;
  return`<tr class="cl" onclick="openVeh('${v.fin}')"><td class="f-img" style="--carbg:var(--sf)">${carSVG(v)}</td>
<td class="f-name"><b>${vname(v)}${vrole(v)}</b>${missTag(v)}${S.site==='*'?`<span class="tag tag-site">${E(siteOf(v))}</span>`:''}<span class="f-sub">${v.color?`<span class="sw" style="background:${colHex(v)}"></span>`:''}${[v.variant,v.color].filter(Boolean).map(E).join(' · ')||'&nbsp;'}</span></td>
<td class="f-fin">${finP(v.fin)}</td>
<td class="f-loc">${place(v)?`<span class="plate" title="Stellplatz ${E(place(v))}"><i>A</i><span>${E(place(v))}</span></span>`:'<span class="plate none"><i>A</i><span>–</span></span>'}</td>
<td class="f-nx">${paused(v)?'<span class="pill s-gr" title="Wartung ausgesetzt">Wartung ausgesetzt</span>':nx?dueCell(nx,lowTxt(v,RB[v.fin])):'<span class="st st-none">keine offene Maßnahme</span>'}</td>
<td class="f-v">${voltCell(v,RB[v.fin])}</td>
<td class="f-in"><span class="num">${v.deliv?fmt(v.deliv):'–'}</span><span class="f-sub">${artL(v)}${d!=null?` · ${d} T.`:''}</span></td>
<td class="f-tr"><span class="f-sub">${artL(v)}${d!=null?` · seit ${d} T.`:''}</span></td>
<td class="f-hd">${handP(v)}</td>
<td class="f-nt">${noteCell(v.fin,NT[v.fin])}</td>
<td class="f-go" aria-hidden="true">${IC.chev}</td></tr>`}).join('');
 return`<section class="panel ftp"><div class="scroll"><table class="fleet fleet-p"><thead>
<tr class="fgrp"><th colspan="3"><span>Fahrzeug</span></th><th><span>Standort</span></th><th colspan="2" class="g-p"><span>Pflege</span></th><th colspan="2"><span>Bestand</span></th><th class="h-nt"><span>&nbsp;</span></th><th></th></tr>
<tr class="fh"><th class="h-img"><span class="sr">Bild</span></th><th>Modell</th><th>FIN</th><th>Stellplatz</th><th>Nächste Maßnahme</th><th class="r">12V-Spannung</th><th>Eingang · Art</th><th>Übergabe</th><th class="h-nt">Notizen</th><th></th></tr></thead>
<tbody>${rows||'<tr><td colspan="11" class="empty">Keine Fahrzeuge gefunden.</td></tr>'}</tbody></table></div>
<div class="tfoot"><span>${l.length} ${l.length===1?'Fahrzeug':'Fahrzeuge'}${S.fl||S.q?' gefiltert':''}</span><span>Zeile antippen öffnet das Fahrzeug</span></div></section>`}

const notesBy=()=>{const NT={};S.notes.forEach(n=>{if(n.fin)(NT[n.fin]=NT[n.fin]||[]).push(n)});return NT};
/* Fahrzeuge nach Suche (S.q) und Filter (S.fl) */
function vsel(NT=notesBy()){const q=S.q.toLowerCase(),T=TD(),f=S.fl,set=l=>{const x=new Set(l);return v=>x.has(v.fin)};
 /* Nur die Bedingung des gewählten Filters berechnen (früher alle für jedes Fahrzeug: bei 200 Fahrzeugen rund 0,15 s je Tastendruck) */
 const ok=f?({new:()=>v=>!v.used,used:()=>v=>!!v.used,miss:()=>v=>missingOf(v).length>0,chg:()=>v=>!!v.chg,sef:()=>v=>v.role==='sef',vfw:()=>v=>v.role==='vfw',lzm:()=>v=>v.role==='lzm',sonst:()=>v=>v.role==='sonst',pause:()=>paused,hv:()=>v=>v.hyb||v.ev,notes:()=>v=>!!NT[v.fin],hopen:()=>v=>!v.used&&v.hand==='open',
  late:()=>{const h=set(S.tasks.filter(t=>t.status!=='Erledigt'&&t.due<T).map(t=>t.fin));return v=>!paused(v)&&h(v)},low:()=>set(battLow().map(x=>x.fin||x)),prob:()=>set(S.prob.filter(p=>p.status==='Offen').map(p=>p.fin))}[f]||(()=>()=>false))():()=>true;
 return S.veh.filter(v=>{if(f==='arch')return v.archived;if(v.archived)return false;
  if(q&&![v.fin,v.brand,v.model,v.nr,v.plate,v.color,v.loc,v.spot,(ROLES[v.role]||[])[0]].some(s=>(s||'').toLowerCase().includes(q)))return false;
  return ok(v)})}
function vlist(){const NT=notesBy(),l=vsel(NT);
 return`<div class="head"><h2>Fahrzeuge</h2><button class="btn" onclick="scanModal()">${IC.scan} FIN scannen</button>${dd(IC.more+' Mehr',[[IC.up,'Liste importieren<small>Excel, CSV oder PDF</small>','importModal()'],[IC.dl,'Als CSV exportieren<small>für Excel</small>','exportCsv()']])}${addBtn()}</div>
 ${NSK()&&!HSK()?fleetKpis():''}
 ${NSK()?'<div class="fbar">':''}${(()=>{const A=S.veh.filter(v=>!v.archived),c={'':A.length,new:A.filter(v=>!v.used).length,used:A.filter(v=>v.used).length,chg:A.filter(v=>v.chg).length,sef:A.filter(v=>v.role==='sef').length,vfw:A.filter(v=>v.role==='vfw').length,lzm:A.filter(v=>v.role==='lzm').length,sonst:A.filter(v=>v.role==='sonst').length,pause:A.filter(paused).length,miss:A.filter(v=>missingOf(v).length).length,arch:S.veh.length-A.length};
  /* Hauptauswahl als Tabs (Alle · Neuwagen · Gebrauchtwagen, dazu „Fehlende Daten“ nur wenn nötig); alles andere im Auswahlfeld */
  const MAIN=[['','Alle'],['new','Neu<span class="lg">wagen</span>'],['used','Gebraucht<span class="lg">wagen</span>'],['miss','Fehlende Daten']].filter(([f])=>f!=='miss'||c.miss||S.fl==='miss');
  const og=(t,l)=>`<optgroup label="${t}">${l.map(o=>`<option value="${o[0]}" ${S.fl===o[0]?'selected':''}>${o[1]}</option>`).join('')}</optgroup>`;
  const sel=`<select id="fl" aria-label="Weitere Filter"><option value="" hidden disabled ${MAIN.some(m=>m[0]===S.fl)?'selected':''}>${NSK()?'Filter':'Weitere Filter …'}</option><option value="all">Alle</option>${og('Fahrzeuge',[['chg','Am Ladegerät ('+c.chg+')'],['sef','Serviceersatz SEF ('+c.sef+')'],['vfw','Vorführwagen VFW ('+c.vfw+')'],['lzm','Langzeitmiete ('+c.lzm+')'],['sonst','Sonstiges ('+c.sonst+')'],...(c.pause?[['pause','Wartung ausgesetzt ('+c.pause+')']]:[]),['arch','Archiv ('+c.arch+')']])}${og('Zustand',[['late','Mit überfälligen Maßnahmen'],['low','Batterie laden'],['hv','Hybrid / Elektro'],['prob','Mit offenen Problemen'],['notes','Mit Notizen'],['hopen','Übergabe ausständig']])}</select>`;
  return`<div class="chips vt" role="tablist" aria-label="Fahrzeuge filtern">${MAIN.map(([f,l])=>`<button role="tab" aria-selected="${S.fl===f}" class="${S.fl===f?'on':''} ${f==='miss'?'miss':''}" onclick="S.fl='${f}';render()">${l} <span class="n">${c[f]}</span></button>`).join('')}</div>
 <div class="tools"><input id="q" placeholder="Suchen: FIN, Marke, Modell, Farbe, Kennzeichen, Stellplatz …" value="${E(S.q)}">${sel}</div>`})()}${NSK()?'</div>':''}
 ${(sk('fleet')||(NSK()?fleetTableP:fleetTableK))(l,NT)}`}
/* Fahrzeugtabelle (Klassisch) */
function fleetTableK(l,NT){return`<section class="panel"><div class="scroll"><table class="fleet"><tr><th></th><th>Fahrzeug</th><th>FIN</th><th>Stellplatz</th><th>Eingang · Art</th><th>Nächste Maßnahme</th><th>Notizen</th><th>Übergabe</th></tr>
 ${l.map(v=>{const nx=S.tasks.filter(t=>t.fin===v.fin&&t.status!=='Erledigt').sort((a,b)=>a.due<b.due?-1:1)[0];return`<tr class="cl" onclick="openVeh('${v.fin}')"><td class="f-img" style="--carbg:var(--sf)">${carSVG(v)}</td><td class="f-name"><b>${vname(v)}${vrole(v)}</b>${missTag(v)}${S.site==='*'?`<span class="tag tag-site">${E(siteOf(v))}</span>`:''}<br><span class="muted">${[v.variant,v.color].filter(Boolean).map(E).join(' · ')}</span>${v.color?`<span class="sw f-sw" style="background:${colHex(v)}"></span>`:''}</td><td class="f-fin">${finCopy(v.fin)}</td><td class="f-loc">${place(v)?`${IC.pin} ${E(place(v))}`:'<span class="f-dash">–</span>'}</td><td class="num f-in"><span class="f-l">Eingang </span>${fmt(v.deliv)}<span class="f-trd"><br><span class="tag">${artL(v)}</span>${v.chg?' <span class="tag ac">Am Ladegerät</span>':''}</span></td><td class="f-tr"><span class="tag">${artL(v)}</span>${v.chg?' <span class="tag ac">Am Ladegerät</span>':''}</td><td class="f-nx">${paused(v)?'<span class="pill s-gr" title="Wartung ausgesetzt">Wartung ausgesetzt</span>':nx?`<span class="pill ${st(nx)[0]}">${fmt(nx.due)}</span> <span class="f-t">${E(nx.title)}</span>`:'<span class="muted">keine offene Maßnahme</span>'}</td><td class="f-nt">${noteCell(v.fin,NT[v.fin])}</td><td class="f-hd"><span class="f-l">Übergabe </span>${handPill(v)}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Keine Fahrzeuge gefunden.</td></tr>'}</table></div></section>`}

/* Notiz-Hinweis in der Fahrzeugübersicht: Symbol + Anzahl, Tooltip mit der neuesten Notiz, Klick öffnet den Reiter Notizen */
function noteTag(fin,ns){if(!ns||!ns.length)return'';const l=ns.slice().sort((a,b)=>(b.at||'').localeCompare(a.at||''))[0],t=String(l.text||'').replace(/\s+/g,' ').trim();
 return`<button class="ntag" onclick="event.stopPropagation();openVeh('${fin}','notes')" title="${E(ns.length+(ns.length===1?' Notiz':' Notizen')+(t?' – zuletzt: '+(t.length>90?t.slice(0,90)+' …':t):''))}" aria-label="${ns.length} ${ns.length===1?'Notiz':'Notizen'} anzeigen">${IC.note}<span>${ns.length}</span></button>`}
function noteCell(fin,ns){if(!ns||!ns.length)return'<span class="f-dash">–</span>';const l=ns.slice().sort((a,b)=>(b.at||'').localeCompare(a.at||''))[0],t=String(l.text||'').replace(/\s+/g,' ').trim();
 return`${noteTag(fin,ns)}<span class="f-ns">${E(t.length>48?t.slice(0,48)+' …':t)}</span>`}
function exportCsv(){const r=[['FIN','Marke','Modell','Variante','Karosserie','Farbe','Standort','Stellplatz','Eingang','Kennzeichen','Nr','Kilometerstand','Baujahr','Erstzulassung','Pickerl fällig','Gebrauchtwagen','Verwendung','Übergabe','Erhaltungsladung','Hybrid','Elektro','Offene Maßnahmen','Nächste Fälligkeit']];
 S.veh.forEach(v=>{const o=S.tasks.filter(t=>t.fin===v.fin&&t.status!=='Erledigt').sort((a,b)=>a.due<b.due?-1:1);r.push([v.fin,v.brand,v.model,v.variant,BODIES[bodyOf(v)].l,v.color,siteOf(v),place(v),fmt(v.deliv),v.plate,v.nr,hasKm(v)?v.km:'',v.bj||'',v.ez?fmt(v.ez):'',(c=>c?ymS(c.due):'')(pkCalc(v)),v.used?'ja':'nein',ROLES[v.role]?ROLES[v.role][0]:'',handTxt(v),chgTxt(v),v.hyb?'ja':'nein',v.ev?'ja':'nein',o.length,o[0]?fmt(o[0].due):''])});
 const csv='﻿'+r.map(x=>x.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(';')).join('\n');
 const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='fahrzeuge_'+TD()+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}

function lineChart(pts0,o){const W=o.w||600,H=o.h||210,L=o.w?38:46,R=o.w?10:16,T=16,B=30,per=o.chg||[];if(!pts0.length&&!per.length)return`<p class="empty">Noch keine Messwerte erfasst.</p>`;
 const pts=per.length?chgMerge(pts0,per):pts0;
 const vs=pts.map(p=>p.v),mn=Math.min(o.min,...vs.map(x=>x-o.pad)),mx=Math.max(o.max,...vs.map(x=>x+o.pad));
 const ts=pts.map(p=>new Date(p.d+'T12:00:00').getTime()),t0=Math.min(...ts),t1=Math.max(...ts);
 const X=t=>t1===t0?(L+W-R)/2:L+(t-t0)/(t1-t0)*(W-L-R),Y=v=>T+(mx-v)/(mx-mn)*(H-T-B);
 const tick=[];for(let i=0;i<=4;i++)tick.push(mn+(mx-mn)*i/4);
 const line=pts.map((p,i)=>(i?'L':'M')+X(ts[i]).toFixed(1)+','+Y(p.v).toFixed(1)).join(' ');
 const area=pts.length>1?line+` L${X(ts[ts.length-1]).toFixed(1)},${H-B} L${X(ts[0]).toFixed(1)},${H-B} Z`:'';
 const thrY=Y(o.thr);
 return`<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${E(o.label)}">
 ${tick.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--bd)" stroke-width="1"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end">${nf(v,o.dec)}</text>`).join('')}
 <rect x="${L}" y="${thrY}" width="${W-L-R}" height="${Math.max(0,H-B-thrY)}" fill="var(--ba)" opacity=".07"/>
 <line x1="${L}" x2="${W-R}" y1="${thrY}" y2="${thrY}" stroke="var(--ba)" stroke-width="1.5" stroke-dasharray="5 4"/>
 <text x="${W-R}" y="${thrY-6}" text-anchor="end" style="fill:var(--ba);font-weight:600">${o.gl||'Ladegrenze'} ${nf(o.thr,o.dec)} ${o.unit}</text>
 ${area?`<path d="${area}" fill="var(--ac)" opacity=".10"/>`:''}<path d="${line}" fill="none" stroke="var(--ac)" stroke-width="2" stroke-linejoin="round"/>
 ${per.map(p=>{const tt=d=>new Date(d+'T12:00:00').getTime(),a=X(tt(p.a)),b=X(tt(p.b)),yy=Y(CHG_V);return`<line x1="${a}" x2="${b}" y1="${yy}" y2="${yy}" stroke="var(--ok)" stroke-width="5" stroke-linecap="round"><title>Am Ladegerät ${fmt(p.a)} – ${p.open?'heute':fmt(p.b)}: konstant ${nf(CHG_V,2)} V</title></line><text x="${Math.min(Math.max((a+b)/2,L+60),W-R-60)}" y="${yy-10}" text-anchor="middle" style="fill:var(--ok);font-weight:700">am Ladegerät ${nf(CHG_V,2)} V</text>`}).join('')}
 ${pts.map((p,i)=>{if(p.syn)return'';const tip=p.tip?E(JSON.stringify(p.tip)):'';return`<g class="pt" ${tip?`data-tip="${tip}"`:''} ${p.id?`data-id="${p.id}" tabindex="0" role="button" aria-label="${fmt(p.d)}: ${nf(p.v,o.dec+(o.unit==='V'?1:0))} ${o.unit}"`:''}><circle class="hit" cx="${X(ts[i])}" cy="${Y(p.v)}" r="16" fill="transparent"/><circle class="dot" cx="${X(ts[i])}" cy="${Y(p.v)}" r="5.5" fill="${p.v<o.thr?'var(--ba)':'var(--ac)'}" stroke="var(--sf)" stroke-width="2"/>${p.tip?'':`<title>${fmt(p.d)}: ${nf(p.v,o.dec)} ${o.unit}</title>`}</g>`}).join('')}
 <text x="${X(t0)}" y="${H-8}" text-anchor="${t1===t0?'middle':'start'}">${fmt(pts[0].d)}</text>${t1!==t0?`<text x="${X(t1)}" y="${H-8}" text-anchor="end">${pts[pts.length-1].syn&&pts[pts.length-1].per.open?'heute':fmt(pts[pts.length-1].d)}</text>`:''}
 </svg>`}
function battTab(v){const rs=readings(v.fin),r12=rs.filter(r=>r.cat==='b12'),rhv=rs.filter(r=>r.cat==='hv'),rti=rs.filter(r=>r.cat==='reifen'),hv=v.hyb||v.ev||rhv.length>0;
 const pts=a=>a.map((r,i)=>{const pv=a[i-1],m=MEAS[r.cat],u=m.u,dd=m.d;
  return{d:r.d,v:r.v,id:r.t._id,tip:{d:fmt(r.d),v:nf(r.v,dd)+' '+u,bad:low(r),bt:m.bad,gl:m.gl,thr:nf(m.thr(v),m.td)+' '+u,
   diff:pv?((r.v-pv.v>=0?'+':'−')+nf(Math.abs(r.v-pv.v),dd)+' '+u+' seit '+fmt(pv.d)):'',t:r.t.title,w:r.t.who||'',n:r.t.note||'',b:CAT[r.cat]}}});
 const last=(a,c)=>a.length?`<span class="pill ${low(a[a.length-1])?'s-ba':'s-ok'}">zuletzt ${valTxt(c,a[a.length-1].v)}</span>`:'';
 const per=chgPeriods(v),cur=per.find(p=>p.open);
 const box=(c,a,o,cls)=>`<div class="chart ${cls}"><h4>${icon(c)} ${CAT[c]} <span style="margin-left:auto">${c==='b12'&&cur?`<span class="pill s-ok">am Ladegerät seit ${fmt(cur.a)}</span>`:last(a,c)}</span></h4>${lineChart(pts(a),c==='b12'?{...o,chg:per}:o)}</div>`;
 const pct=r=>r.cat==='hv'?r.v:r.cat==='b12'?(r.v-11.8)/(12.9-11.8)*100:moved(v)?(r.v-1.5)/(3.5-1.5)*100:(r.v-2)/(4.5-2)*100;
 const ph=innerWidth<=760,cw=(w,h)=>ph?{w:330,h:190}:sk('chartW')?{w:sk('chartW')(w<1000),h:240}:{w,h}; /* am Handy eigene Größe, sonst wird die Beschriftung unleserlich klein */
 return`<div class="pb bt-wrap">
 <div class="charts">${box('b12',r12,{min:11.8,max:13.2,pad:.1,thr:S.cfg.v12,unit:'V',dec:1,...cw(1100,250),label:'Verlauf Spannung 12V-Batterie'},'wide')}
 ${hv?box('hv',rhv,{min:0,max:100,pad:0,thr:S.cfg.hv,unit:'%',dec:0,...cw(600,280),label:'Verlauf Ladezustand HV-Batterie'},''):''}
 ${box('reifen',rti,{...tireAx(v),pad:.1,thr:MEAS.reifen.thr(v),unit:'bar',dec:1,gl:'Untergrenze',...cw(hv?600:1100,hv?280:250),label:'Verlauf Reifendruck'},hv?'':'wide')}</div>
 ${rs.length||per.length?`<div class="scroll bt-tab" style="border:1px solid var(--bd);border-radius:10px"><table><tr><th>Datum</th><th>Messung</th><th><span class="c-bn">Messwert</span><span class="c-bs">Wert</span></th><th class="c-bar">Stand</th><th><span class="c-bn">Bewertung</span><span class="c-bs">Status</span></th></tr>
 ${[...per.map(p=>({__p:p,d:p.open?'9999-12-31':p.b})),...rs].sort((x,y)=>x.d<y.d?1:x.d>y.d?-1:0).map(r=>{if(r.__p){const p=r.__p;return `<tr><td class="num"><span class="c-bn">${fmt(p.a)} – ${p.open?'heute':fmt(p.b)}</span><span class="c-bs">${fmt(p.a).slice(0,6)}–${p.open?'heute':fmt(p.b).slice(0,6)}</span></td><td>${icon('b12')} <span class="c-bn">Erhaltungsladung</span><span class="c-bs">Ladegerät</span></td><td class="num"><b>${nf(CHG_V,2)} V</b></td><td class="c-bar"><span class="bar"><i style="width:100%;background:var(--ok)"></i></span></td><td><span class="pill s-ok"><span class="c-bn">${p.open?'Am Ladegerät':'Ladegerät abgesteckt'}</span><span class="c-bs">${p.open?'Lädt':'Ende'}</span></span></td></tr>`}const p=Math.max(0,Math.min(100,pct(r))),bad=low(r),m=MEAS[r.cat];return`<tr class="cl" data-id="${r.t._id}" onclick="taskModal('${r.t._id}')"><td class="num">${HSK()?'<button class="t1-b">':''}<span class="c-bn">${fmt(r.d)}</span><span class="c-bs">${fmt(r.d).slice(0,6)+fmt(r.d).slice(8)}</span>${HSK()?'</button>':''}</td><td>${icon(r.cat)} <span class="c-bn">${CAT[r.cat]}</span><span class="c-bs">${r.cat==='b12'?'12V':r.cat==='hv'?'HV':'Reifen'}</span></td><td class="num"><b>${valTxt(r.cat,r.v)}</b></td><td class="c-bar"><span class="bar"><i style="width:${p}%;background:${bad?'var(--ba)':'var(--ok)'}"></i></span></td><td><span class="pill ${bad?'s-ba':'s-ok'}"><span class="c-bn">${bad?m.bad:'In Ordnung'}</span><span class="c-bs">${bad?m.badS:'OK'}</span></span></td></tr>`}).join('')}</table></div>`:`<p class="hint">Messwerte erscheinen hier, sobald eine Batterie- oder Reifendruck-Maßnahme mit Messwert erledigt wurde.</p>`}</div>`}
const dataH=v=>`<div class="pb"><div class="dl">${[['Marke',v.brand],['Modell',v.model],['Ausstattung',v.variant],['Karosserie',BODIES[bodyOf(v)].l],['Farbe',`<span class="sw" style="background:${colHex(v)}"></span> ${E(v.color)||'–'}`,1],['FIN',`<span class="mono">${v.fin}</span>`,1],['Eingangsdatum',fmt(v.deliv)],['Standort',siteOf(v)],['Stellplatz',place(v)],['Baujahr',v.bj],['Kennzeichen',v.plate],['Erstzulassung',fmt(v.ez)],['Interne Nr.',v.nr],['Fahrzeugart',artL(v)],['Verwendung',roleL(v)],...(v.used?[]:[['Übergabe',handTxt(v)]]),['Kilometerstand',kmTxt(v)],['Erhaltungsladung',chgTxt(v)],['Antrieb',v.ev?'Elektro':v.hyb?'Hybrid':'Verbrenner'],['Solarpanel',v.solar?'ja':'nein']].map(x=>`<div><span>${x[0]}${(v.auto||[]).some(k=>k===AUTOL[x[0]]||(x[0]==='Antrieb'&&k==='hyb'))?'<span class="autob">automatisch eingefügt</span>':''}</span><b>${x[2]?x[1]:(E(x[1])||'–')}</b></div>`).join('')}</div></div>`;
function vdet(){const v=veh(S.sel);if(!v.fin)return'<p class="empty">Fahrzeug nicht gefunden.</p>';
 const ts=S.tasks.filter(t=>t.fin===v.fin).sort((a,b)=>a.due<b.due?-1:1),ps=S.prob.filter(p=>p.fin===v.fin),lg=S.log.filter(l=>l.fin===v.fin).sort((a,b)=>a.at<b.at?1:-1),op=ts.filter(t=>t.status!=='Erledigt'),rs=readings(v.fin);
 const tabs=[['plan','Pflegeplan',op.length],['batt','Batterie & Reifen',rs.length],['data','Stammdaten'],['key','Schlüssel'],['pk','Pickerl'],['prob','Probleme',ps.filter(p=>p.status==='Offen').length],['notes','Notizen',S.notes.filter(n=>n.fin===v.fin).length],['log','Historie']];
 let body='';
 if(S.tab==='plan'){const rmv=(S.taskAll||[]).filter(t=>t.fin===v.fin&&t.removed).sort((a,b)=>a.due<b.due?-1:1);if(S.planF==='del'&&!rmv.length)S.planF='open';const dn=ts.filter(t=>t.status==='Erledigt'),shown=S.planF==='del'?rmv:S.planF==='done'?dn.slice().sort((a,b)=>(b.done||b.due)<(a.done||a.due)?-1:1):S.planF==='all'?ts:op;body=`<div class="ph" style="border-bottom:1px solid var(--bd);flex-wrap:wrap;gap:8px"><span class="muted pl-s" style="flex:1">${NSK()?'':`${op.length} offen · ${ts.length-op.length} erledigt · `}Plan bis ${fmt(planEnd(v))}</span><div class="pf-seg" role="radiogroup" aria-label="Maßnahmen anzeigen">${[['open','Offen',op.length],['done','Erledigt',dn.length],['all','Alle',ts.length],...(rmv.length?[['del','Gelöscht',rmv.length]]:[])].map(o=>`<button role="radio" aria-checked="${S.planF===o[0]}" class="${S.planF===o[0]?'on':''}" onclick="S.planF='${o[0]}';render()">${o[1]} <span class="c">${o[2]}</span></button>`).join('')}</div>${(()=>{const od=op.filter(t=>t.due<TD());return S.planF==='del'?`<button class="btn sm" onclick="restoreTasks(${E(JSON.stringify(rmv.map(t=>t._id)))})">${IC.restore} Alle wiederherstellen</button>`:(op.length&&S.planF!=='done'&&!S.selMode?`<button class="btn sm ib" onclick="selStart()" aria-label="Mehrere auswählen">${IC.sel}<span>Auswählen</span></button>`:'')+(od.length?`<button class="btn sm" style="color:var(--ba)" aria-label="Überfällige löschen" onclick="removeTasks(${E(JSON.stringify(od.map(t=>t._id)))})">${IC.trash}<span>Überfällige<span class="l-d"> löschen</span> (${od.length})</span></button>`:'')})()}<button class="btn sm${NSK()?'':' p'}" onclick="manualModal('${v.fin}')" title="Eigene Maßnahme hinzufügen">${IC.plus} Maßnahme</button></div>${shown.length?`<ul class="tl">${shown.map(t=>taskLi(t,{del:!NSK(),cmp:NSK()?1:0,restore:S.planF==='del'})).join('')}</ul>`:`<p class="empty">${S.planF==='del'?'Keine gelöschten Maßnahmen.':S.planF==='done'?'Noch keine erledigten Maßnahmen.':S.planF==='open'?'Keine offenen Maßnahmen.':'Keine Termine.'}</p>`}`}
 else if(S.tab==='batt')body=battTab(v);
 else if(S.tab==='data')body=dataH(v);
 else if(S.tab==='key')body=keyTab(v);
 else if(S.tab==='pk')body=pkTab(v);
 else if(S.tab==='notes')body=`<div class="pb">${noteForm(v.fin)}${noteList(S.notes.filter(n=>n.fin===v.fin),0)}</div>`;
 else if(S.tab==='prob')body=`<div class="ph"><span style="flex:1"></span><button class="btn sm" onclick="probModal('${v.fin}')">${IC.plus} Problem melden</button></div>${probTbl(ps)}`;
 else body=lg.length?`<div class="scroll"><table class="histt"><tr><th>Zeitpunkt</th><th>Mitarbeiter:in</th><th>Änderung</th></tr>${lg.map(l=>`<tr><td class="num">${new Date(l.at).toLocaleString('de-AT',{dateStyle:'short',timeStyle:'short'})}</td><td>${E(l.by)}</td><td style="white-space:normal">${E(l.text)}</td></tr>`).join('')}</table></div>`:'<p class="empty">Noch keine Einträge.</p>';
 if(S.tab==='plan'&&paused(v))body=`<div class="pb" style="padding-bottom:0"><p class="msg" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0"><span style="flex:1;min-width:200px"><b>Wartung ausgesetzt</b> – das Auto ist gerade nicht bei euch. Die Termine unten zählen derzeit nirgends.</span><button class="btn sm" onclick="pauseOff('${v.fin}')">Wartung wieder aufnehmen</button></p></div>`+body;
 const tabH=tabs.map(t=>`<button role="tab" aria-selected="${S.tab===t[0]}" class="${S.tab===t[0]?'on':''}" onclick="S.tab='${t[0]}';render()">${t[0]==='batt'&&NSK()?'<span>Batterie<span class="l-d"> &amp; Reifen</span></span>':t[1]}${t[2]?` <span class="c${t[0]==='plan'||t[0]==='batt'?' l-d':''}">${t[2]}</span>`:''}</button>`).join('');
 const more=dd(IC.more+(NSK()?'<span>Mehr</span>':' Mehr'),[[IC.route,`Standort wechseln<small>${E(siteOf(v))}${SITES().length>1?' → '+E(SITES().filter(x=>x!==siteOf(v)).join(', ')):''}</small>`,`vehSiteModal('${v.fin}')`],[IC.pin,`Umparken<small>${E(place(v))||'Stellplatz festlegen'}</small>`,`spotModal('${v.fin}')`],[IC.hof,'Auf dem Hofplan zeigen<small>Platz und Nachbarn sehen</small>',`hofShow('${v.fin}')`],[IC.km,`Kilometerstand<small>${hasKm(v)?'bisher '+kmFmt(v.km)+' km':'noch nicht erfasst'}</small>`,`kmModal('${v.fin}')`],[IC.pdf,'PDF-Protokoll<small>komplette Historie bis heute</small>',`pdfProtokoll('${v.fin}')`],'-',[IC.warn,'Problem melden',`probModal('${v.fin}')`],paused(v)?[IC.check,'Wartung wieder aufnehmen<small>Termine zählen wieder</small>',`pauseOff('${v.fin}')`]:[IC.clock,'Wartung aussetzen<small>z. B. Auto ist unterwegs</small>',`pauseOn('${v.fin}')`],'-',[IC.arch,v.archived?'Reaktivieren':'Archivieren',`archive('${v.fin}')`,'d'],v.archived?[IC.trash||'','Endgültig löschen',`delVehModal('${v.fin}')`,'d']:null],{b:NSK()?'mb':'sm',title:'Mehr Aktionen'});
 if(sk('vdet'))return sk('vdet')(v,{op,rs,tabH,body,more,ts});
 if(NSK()){const h=vheadP(v,op,rs,[v.archived?'<span class="pill s-gr">Archiviert</span>':'',v.chg?'<span class="tag ac">Am Ladegerät</span>':'',v.ev?'<span class="tag ac">Elektro</span>':v.hyb?'<span class="tag ac">Hybrid</span>':'',v.solar?'<span class="tag">Solarpanel</span>':'',battLow().includes(v.fin)?'<span class="pill s-ba l-m">Batterie laden</span>':''].join(''),more);
  return h.top+`<section class="panel vp">${h.hero}<div class="tabs" role="tablist">${tabH}</div>${body}</section>`}
 return`<div><button class="link" onclick="S.view='veh_l';render()">← Alle Fahrzeuge</button></div>
 <section class="panel"><div class="vhero" style="--carbg:var(--sf)">${carSVG(v)}<div style="min-width:0"><span class="mono muted">${v.fin}</span><h2>${vname(v)}${vrole(v)}</h2><span class="muted">${[v.variant,v.color,place(v)].filter(Boolean).map(E).join(' · ')}${v.variant||v.color||place(v)?' · ':''}Eingang ${v.deliv?fmt(v.deliv):'–'}</span>${missingOf(v).length?`<div class="missbox">Fehlende Daten: ${E(missingOf(v).join(', '))}<button class="btn sm" onclick="vehModal('${v.fin}')">Jetzt ergänzen</button></div>`:''}
  <div class="chips">${v.archived?'<span class="pill s-gr">Archiviert</span>':''}${paused(v)?'<span class="pill s-gr">Wartung ausgesetzt</span>':''}<span class="tag">${artL(v)}</span>${v.chg?'<span class="tag ac">Am Ladegerät</span>':''}${!v.used&&v.hand==='open'?'<span class="pill s-wa">Übergabe ausständig</span>':''}${v.ev?'<span class="tag ac">Elektro</span>':v.hyb?'<span class="tag ac">Hybrid</span>':''}${v.solar?'<span class="tag">Solarpanel</span>':''}${battLow().includes(v.fin)?'<span class="pill s-ba">Batterie laden</span>':''}${!paused(v)&&op.some(t=>t.due<TD())?`<span class="pill s-ba">${op.filter(t=>t.due<TD()).length} überfällig</span>`:''}</div></div>
  <div class="acts">${chgToggle(v)}${v.used?'':handToggle(v)}
  </div></div><div class="vbar"><button class="btn sm p" onclick="vehModal('${v.fin}')">${IC.edit} Bearbeiten</button>${more}</div>
  <div class="tabs" role="tablist">${tabH}</div>${body}</section>`}

function chip(t){const[c]=st(t),v=veh(t.fin);return`<button class="chip ${c}" title="${E(vname(v)+vroleT(v)+' · '+t.title)}" onclick="taskModal('${t._id}')">${icon(catOf(t))}<span>${E(v.model||t.fin.slice(-6))}: ${E(t.title)}</span></button>`}
function cal(){const ts=activeTasks(),D=new Date(S.cd+'T12:00:00'),V=S.cv,on=d=>ts.filter(t=>t.due===d);
 const phW=V==='week'&&NSK(),step=n=>{const d=new Date(D);if(V==='day')d.setDate(d.getDate()+n);else if(V==='week')d.setDate(d.getDate()+7*n);else if(V==='year')d.setFullYear(d.getFullYear()+n);else{d.setDate(1);d.setMonth(d.getMonth()+n)}return iso(d)};
 const mon=d=>{const x=new Date(d);x.setDate(x.getDate()-(x.getDay()+6)%7);return x};
 const ti=phW?(()=>{const a=mon(D),z=new Date(a);z.setDate(a.getDate()+6);const f=o=>x=>x.toLocaleDateString('de-AT',o);return a.getDate()+'.'+(a.getMonth()===z.getMonth()?'':' '+f({month:'short'})(a))+' – '+f({day:'numeric',month:'short',year:'numeric'})(z)})():D.toLocaleDateString('de-AT',V==='year'?{year:'numeric'}:(V==='month'||V==='agenda')?{month:'long',year:'numeric'}:V==='week'?{day:'numeric',month:'short',year:'numeric'}:{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 let b='';
 if(V==='day'){const x=on(S.cd);b=`<section class="panel${NSK()?' wl':''}">${x.length?NSK()?calRows(x):`<ul class="tl">${x.map(t=>taskLi(t)).join('')}</ul>`:'<p class="empty">Keine Termine an diesem Tag.</p>'}</section>`}
 else if(V==='agenda'){const p=S.cd.slice(0,7),x=ts.filter(t=>t.due.startsWith(p)||(t.due<TD()&&t.status!=='Erledigt'&&p===TD().slice(0,7))).sort((a,b)=>a.due<b.due?-1:1),g={};x.forEach(t=>(g[t.due]=g[t.due]||[]).push(t));
  b=`<section class="panel agenda${NSK()?' wl':''}">${Object.keys(g).length?Object.keys(g).sort().map(d=>`<h4>${new Date(d+'T12:00:00').toLocaleDateString('de-AT',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} <span class="muted" style="font-weight:500">· ${rel(d)}</span></h4>${NSK()?calRows(g[d]):`<ul class="tl">${g[d].map(t=>taskLi(t)).join('')}</ul>`}`).join(''):'<p class="empty">Keine Termine in diesem Monat.</p>'}</section>`}
 else if(V==='week'&&NSK()&&innerWidth<=760)b=calWeekP(mon(D),on); /* sieben schmale Spalten sind am Handy unlesbar: Woche als Liste */
 else if(V==='week'||V==='month'){const s=V==='week'?mon(D):mon(new Date(D.getFullYear(),D.getMonth(),1)),n=V==='week'?7:42,max=V==='week'?12:3;
  b='<div class="cal">'+['Mo','Di','Mi','Do','Fr','Sa','So'].map(w=>`<div class="h">${w}</div>`).join('');
  for(let i=0;i<n;i++){const d=new Date(s);d.setDate(s.getDate()+i);const k=iso(d),x=on(k);b+=`<div class="${V==='month'&&d.getMonth()!==D.getMonth()?'o':''} ${k===TD()?'t':''}" style="${V==='week'?'min-height:220px':''}"><small>${d.getDate()}.</small>${x.slice(0,max).map(chip).join('')}${x.length>max?`<button class="more" onclick="S.cv='day';S.cd='${k}';render()">+${x.length-max}<span class="mw"> weitere</span></button>`:''}</div>`}b+='</div>'}
 else{b='<div class="yr">'+[...Array(12).keys()].map(m=>{const p=D.getFullYear()+'-'+String(m+1).padStart(2,'0'),x=ts.filter(t=>t.due.startsWith(p)),late=x.filter(t=>st(t)[0]==='s-ba').length,cats={};x.forEach(t=>{const c=catOf(t);cats[c]=(cats[c]||0)+1});
  return`<button onclick="S.cv='month';S.cd='${p}-01';render()"><b>${new Date(2000,m,1).toLocaleDateString('de-AT',{month:'long'})}</b><span class="muted">${x.length} Termine</span><span style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px">${Object.entries(cats).map(([c,n])=>`<span style="display:inline-flex;gap:3px;align-items:center">${icon(c)}${n}</span>`).join('')}</span>${late?`<span class="pill s-ba">${late} überfällig</span>`:''}</button>`}).join('')+'</div>'}
 const leg=['b12','hv','reifen','bremse','folie','reinigung'].map(c=>`<span style="display:inline-flex;gap:4px;align-items:center">${icon(c)}${CAT[c]}</span>`).join('');
 if(NSK())return`<div class="head"><h2>Kalender</h2><div class="pf-seg cseg" role="radiogroup" aria-label="Ansicht">${[['day','Tag'],['week','Woche'],['month','Monat'],['agenda','Liste'],['year','Jahr']].map(v=>`<button role="radio" aria-checked="${V===v[0]}" class="${V===v[0]?'on':''}" onclick="S.cv='${v[0]}';render()">${v[1]}</button>`).join('')}</div></div>
 <div class="cbar"><button class="btn ib0" onclick="S.cd='${step(-1)}';render()" aria-label="Zurück">${IC.chev}</button><button class="btn ib0" onclick="S.cd='${step(1)}';render()" aria-label="Weiter">${IC.chev}</button><h3>${ti}</h3><button class="btn" onclick="S.cd=TD();render()">Heute</button></div>${b}${V==='month'||V==='year'?`<div class="cleg">${leg}</div>`:''}`;
 return`<div class="head"><h2>Kalender</h2><div class="segs">${[['day','Tag'],['week','Woche'],['month','Monat'],['agenda','Liste'],['year','Jahr']].map(v=>`<button class="${V===v[0]?'on':''}" onclick="S.cv='${v[0]}';render()">${v[1]}</button>`).join('')}</div></div>
 <div class="calbar"><button class="btn" onclick="S.cd='${step(-1)}';render()" aria-label="Zurück">‹</button><button class="btn" onclick="S.cd='${step(1)}';render()" aria-label="Weiter">›</button><button class="btn" onclick="S.cd=TD();render()">Heute</button><h3>${ti}</h3>
 <span class="muted" style="margin-left:auto;display:flex;gap:10px;flex-wrap:wrap;font-size:12px">${leg}</span></div>${b}`}

