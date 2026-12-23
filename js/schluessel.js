/* schluessel.js – Reiter „Schlüssel“ in der Fahrzeugansicht: ein Schlüssel-Standort je Fahrzeug (Feld keyLoc), dargestellt als aufgehängter Schlüssel. */
IC.key=SV('<circle cx="8" cy="15.5" r="4.5"/><path d="M11.2 12.3 20 3.5M16 7.5l3 3M13.5 10l2 2"/>');
const keyLoc=v=>String(v&&v.keyLoc||'').trim();

/* Haken mit Schlüsselring und Funkschlüssel; ohne Standort nur der leere Haken mit Umriss */
function keySVG(on){return`<svg class="keysvg${on?'':' none'}" viewBox="0 0 200 236" role="img" aria-label="${on?'Aufgehängter Fahrzeugschlüssel':'Leerer Schlüsselhaken'}">
 <g class="k-hang">${on?`<circle cx="100" cy="70" r="20" fill="none" stroke="#8b98a5" stroke-width="4.5"/><circle cx="100" cy="70" r="20" fill="none" stroke="#dfe5ea" stroke-width="1.4"/>
  <path d="M94 190h12v28l-6 7-6-7v-4l3-3-3-3v-4l3-3-3-3z" fill="#aab5bf" stroke="#76838f" stroke-width="1.2" stroke-linejoin="round"/><path d="M100 192v26" stroke="#76838f" stroke-width="1.2"/>
  <path d="M100 82c17 0 30 11 30 29v55c0 17-12 28-30 28s-30-11-30-28v-55c0-18 13-29 30-29Z" fill="#1c2733" stroke="#5b6875" stroke-width="1.5"/>
  <circle cx="100" cy="92" r="4.6" fill="var(--sf2)" stroke="#5b6875" stroke-width="1.5"/>
  <path d="M77 112c1-13 10-20 23-20" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>
  <g fill="#2c3a49" stroke="#465666" stroke-width="1"><rect x="80" y="106" width="40" height="22" rx="8"/><rect x="80" y="132" width="40" height="22" rx="8"/><rect x="80" y="158" width="40" height="22" rx="8"/></g>
  <g fill="none" stroke="#e8edf2" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="95.5" y="116.5" width="9" height="7" rx="1.4"/><path d="M97.3 116.5v-2.2a2.7 2.7 0 0 1 5.4 0v2.2"/><rect x="95.5" y="142.5" width="9" height="7" rx="1.4"/><path d="M97.3 142.5v-2.4a2.7 2.7 0 0 1 5.2-1"/><path d="M92 172h16v-3.2l-3-1-3.500-3.300h-5.500l-4 3.500z"/></g>`
 :`<g fill="none" stroke="var(--mu)" stroke-width="2" stroke-dasharray="5 5" opacity=".65"><circle cx="100" cy="70" r="20"/><path d="M100 90c17 0 30 7 30 24v52c0 17-12 28-30 28s-30-11-30-28v-52c0-17 13-24 30-24Z"/></g>`}</g>
 <g class="k-hook"><rect x="82" y="12" width="36" height="20" rx="6" fill="#c3ccd4" stroke="#8b98a5" stroke-width="1.3"/><circle cx="90" cy="22" r="2.2" fill="#76838f"/><circle cx="110" cy="22" r="2.2" fill="#76838f"/><path d="M92 30v15a8 8 0 0 0 16 0v-3" fill="none" stroke="#76838f" stroke-width="5.5" stroke-linecap="round"/><path d="M92 30v15a8 8 0 0 0 16 0v-3" fill="none" stroke="#d5dce2" stroke-width="2" stroke-linecap="round"/></g></svg>`}

function keyTab(v){const k=keyLoc(v);
 return`<div class="pb key-tab"><figure class="keyb">${keySVG(!!k)}${k?`<figcaption>${E(k)}</figcaption>`:''}</figure>
 ${k?`<div class="key-a"><button class="btn" onclick="keyModal('${v.fin}')">${IC.edit} Ändern</button><button class="btn" onclick="keyDel('${v.fin}')">Entfernen</button></div>`
 :`<div class="key-e"><h3>Noch kein Schlüssel-Standort</h3><p class="muted">Leg fest, wo der Schlüssel dieses Fahrzeugs hängt oder liegt.</p><button class="btn p" onclick="keyModal('${v.fin}')">${IC.plus} Schlüssel-Standort hinzufügen</button></div>`}</div>`}

function keyModal(fin){const v=veh(fin);if(!v.fin)return;const k=keyLoc(v),n=new Map();S.veh.filter(x=>!x.archived&&x.fin!==fin).forEach(x=>{const l=keyLoc(x);if(l&&l!==k)n.set(l,(n.get(l)||0)+1)});
 const sug=[...n].sort((a,b)=>b[1]-a[1]||NAT.compare(a[0],b[0])).slice(0,12).map(x=>x[0]);
 modal(`<header><div style="flex:1"><h3>Schlüssel-Standort ${k?'ändern':'hinzufügen'}</h3><span class="muted">${vname(v)} · <span class="mono">${E(fin)}</span></span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><label class="f">Name des Standorts<input id="keyn" value="${E(k)}" maxlength="35" autocomplete="off" placeholder="z. B. Schlüsselkasten Büro" oninput="$('keyerr').textContent=''"></label>
 ${sug.length?`<div class="f"><span>Schon verwendet <small class="muted">antippen zum Übernehmen</small></span><div class="key-s">${sug.map(x=>`<button type="button" class="btn sm" data-k="${E(x)}" onclick="$('keyn').value=this.dataset.k;$('keyerr').textContent=''">${E(x)}</button>`).join('')}</div></div>`:''}
 <p class="msg err" id="keyerr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="keysv" onclick="keySave('${fin}')">${k?'Speichern':'Erstellen'}</button></footer>`);
 $('keyn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();keySave(fin)}});setTimeout(()=>$('keyn')&&$('keyn').focus(),50)}

async function keySet(fin,to){const from=keyLoc(veh(fin));await db.doc('vehicles/'+fin).update({keyLoc:to});const v=veh(fin);if(v.fin)v.keyLoc=to;log(fin,`Schlüssel-Standort: ${from||'–'} → ${to||'–'}`)}
async function keySave(fin){const n=$('keyn').value.trim().replace(/\s+/g,' ');if(!n)return $('keyerr').textContent='Bitte einen Namen eingeben.';if(n===keyLoc(veh(fin)))return closeM();
 busy('keysv',true,'Speichern …');try{await keySet(fin,n)}catch(e){busy('keysv',false,'Speichern');return $('keyerr').textContent='Speichern nicht möglich: keine Schreibrechte.'}
 closeM();render();toast(`Schlüssel-Standort gespeichert: ${n}`)}
async function keyDel(fin){const old=keyLoc(veh(fin));try{await keySet(fin,'')}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}
 render();toast('Schlüssel-Standort entfernt.',async()=>{await keySet(fin,old);render()})}
