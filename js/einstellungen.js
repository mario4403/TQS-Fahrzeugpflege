/* einstellungen.js – Impressum, Datenschutzerklärung, Einstellungen, Erinnerungs-E-Mails, App installieren */
/* ---------- Impressum (Einstellungen → Allgemein, ganz unten) ----------
   Gewerbe-Angaben erst eintragen, wenn das Gewerbe angemeldet ist – leere Felder werden nicht angezeigt. */
const IMP={name:'Mario Huber',addr:'Sommeregg 46, 5301 Eugendorf, Österreich',mail:'support.fahrzeugpflege@gmail.com',tel:'+43 660 8183895',telRaw:'+436608183895',
 obj:'Entwicklung und Betrieb der Software Fahrzeugpflege',gew:'',beh:'',wko:'',uid:''};
function impPanel(){return`<section class="panel" style="max-width:640px" id="impressum"><div class="ph"><h3>Impressum</h3></div><div class="pb">${impBody()}</div></section>
 <section class="panel" style="max-width:640px" id="datenschutz"><div class="ph"><h3>Datenschutzerklärung</h3><span class="muted">Stand ${DSE_STAND}</span></div><div class="pb"><details class="dse-d"><summary>Datenschutzerklärung anzeigen</summary>${dseHtml()}</details></div></section>`}
function impBody(){const r=(k,v)=>v?`<div class="imp-r"><span class="muted">${k}</span><span>${v}</span></div>`:'';
 return`<div class="imp">
 <p class="hint" style="margin:0 0 4px">Angaben gemäß § 5 E-Commerce-Gesetz und Offenlegung gemäß § 25 Mediengesetz</p>
 ${r('Medieninhaber',E(IMP.name))}${r('Anschrift',E(IMP.addr))}
 ${r('E-Mail',`<a href="mailto:${E(IMP.mail)}">${E(IMP.mail)}</a>`)}${r('Telefon',`<a href="tel:${E(IMP.telRaw)}">${E(IMP.tel)}</a>`)}
 ${r('Unternehmensgegenstand',E(IMP.obj))}${r('Gewerbe',E(IMP.gew))}${r('Gewerbebehörde',E(IMP.beh))}${r('Mitgliedschaft',E(IMP.wko))}${r('UID-Nummer',E(IMP.uid))}
 </div>`}
/* ---------- Datenschutzerklärung ---------- */
const DSE_STAND='17.12.2026';
function dseHtml(){const h=t=>`<h4 class="dse-h">${t}</h4>`;
 return`<div class="dse">
<p class="hint" style="margin:0">Stand: ${DSE_STAND}</p>
${h('1. Verantwortlicher')}
<p>${E(IMP.name)}, ${E(IMP.addr)}<br>E-Mail: <a href="mailto:${E(IMP.mail)}">${E(IMP.mail)}</a> · Telefon: <a href="tel:${E(IMP.telRaw)}">${E(IMP.tel)}</a></p>
<p>Für die Daten, die Mitarbeiterinnen und Mitarbeiter eines Autohauses in der App erfassen (Fahrzeuge, Maßnahmen, Notizen, Mitarbeiterkonten), ist das jeweilige Autohaus Verantwortlicher. Wir verarbeiten diese Daten als Auftragsverarbeiter im Auftrag und nach Weisung des Autohauses (Art. 28 DSGVO). Anfragen zu diesen Daten können Sie an Ihr Autohaus oder an uns richten; wir leiten sie bei Bedarf weiter.</p>
${h('2. Welche Daten wir verarbeiten')}
<ul>
<li><b>Benutzerkonto:</b> Vor- und Nachname, E-Mail-Adresse, Passwort (nur als nicht umkehrbarer Hashwert beim Anmeldedienst gespeichert), Rolle (Admin oder Mitarbeiter), Zugehörigkeit zum Autohaus, Zeitpunkt der Registrierung.</li>
<li><b>Arbeitsdaten:</b> Fahrzeugdaten (z. B. FIN, Marke, Modell, Farbe, Kennzeichen, Standort, Eingangsdatum), Pflegemaßnahmen mit Messwerten, Notizen und Problemmeldungen – jeweils mit dem Namen der bearbeitenden Person und dem Zeitpunkt (Verlauf).</li>
<li><b>Erinnerungs-E-Mails:</b> E-Mail-Adresse und gewünschte Uhrzeit, wenn Erinnerungen eingerichtet werden.</li>
<li><b>Fehlerberichte:</b> Wenn in der App ein Fehler auftritt, werden die Fehlermeldung, technische Angaben (Browser, App-Version, geöffnete Ansicht), die Benutzerkennung und das Autohaus übermittelt.</li>
<li><b>Technische Zugriffsdaten:</b> Beim Laden der App und bei der Anmeldung verarbeiten unsere Dienstleister IP-Adresse, Browserkennung und Zeitpunkt.</li>
<li><b>Speicher auf Ihrem Gerät:</b> Die App speichert eine Offline-Kopie der Daten Ihres Autohauses sowie Einstellungen (z. B. Darstellung, gewählter Standort, Anmeldestatus) im Browser. Es gibt keine Cookies oder Werkzeuge für Werbung, Analyse oder Tracking.</li>
</ul>
${h('3. Zwecke und Rechtsgrundlagen')}
<ul>
<li>Bereitstellung der App, Benutzerkonto, Dokumentation der Fahrzeugpflege und Erinnerungen: Erfüllung des Vertrags mit dem Autohaus (Art. 6 Abs. 1 lit. b DSGVO) bzw. Verarbeitung im Auftrag des Autohauses.</li>
<li>Sicherheit, Schutz vor Missbrauch und Fehlerbehebung: berechtigtes Interesse an einem sicheren und funktionierenden Dienst (Art. 6 Abs. 1 lit. f DSGVO).</li>
<li>Speicher auf dem Gerät: unbedingt erforderlich, um die von Ihnen genutzte App bereitzustellen (§ 165 Abs. 3 TKG 2021).</li>
</ul>
${h('4. Empfänger und Dienstleister')}
<ul>
<li><b>Google (Firebase Authentication, Cloud Firestore):</b> Anmeldung und Datenbank. Die Datenbank liegt in der Region europe-west3 (Frankfurt am Main, Deutschland). Für die Anmeldung können Daten auch in den USA verarbeitet werden.</li>
<li><b>Google (Gmail):</b> Versand der Erinnerungs-E-Mails und Aktivierungscodes.</li>
<li><b>GitHub (GitHub Pages, GitHub Actions):</b> Auslieferung der App-Dateien und zeitgesteuerter Versand der Erinnerungen. Beim Laden der App wird Ihre IP-Adresse verarbeitet.</li>
<li><b>NHTSA (US-Verkehrssicherheitsbehörde, Dienst vPIC):</b> Beim Anlegen eines Fahrzeugs werden, wenn Marke oder Modell noch fehlen, die ersten 11 Stellen der FIN (ohne die Seriennummer) abgefragt, um Marke und Modell vorzuschlagen; dabei wird Ihre IP-Adresse übermittelt.</li>
</ul>
<p>Mit diesen Dienstleistern bestehen Verträge zur Auftragsverarbeitung. Soweit Daten in die USA übermittelt werden, stützt sich dies auf den Angemessenheitsbeschluss der EU-Kommission zum EU-US Data Privacy Framework bzw. auf Standardvertragsklauseln. Eine Weitergabe an sonstige Dritte erfolgt nicht, außer wir sind gesetzlich dazu verpflichtet.</p>
${h('5. Speicherdauer')}
<ul>
<li>Konto- und Arbeitsdaten speichern wir, solange das Konto bzw. der Vertrag mit dem Autohaus besteht. Nach Vertragsende erhält das Autohaus auf Wunsch einen Export; danach werden die Daten gelöscht, sofern keine gesetzlichen Aufbewahrungspflichten entgegenstehen.</li>
<li>Wird ein Mitarbeiter vom Autohaus entfernt, wird sein Zugang gelöscht. Einträge im Verlauf bleiben zur Nachvollziehbarkeit der Dokumentation erhalten.</li>
<li>Fehlerberichte werden gelöscht, sobald sie für die Fehlerbehebung nicht mehr benötigt werden.</li>
<li>Zugriffsdaten bei unseren Dienstleistern werden nach deren Vorgaben gelöscht (beim Anmeldedienst nach einigen Wochen).</li>
</ul>
${h('6. Ihre Rechte')}
<p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Wenden Sie sich dazu an <a href="mailto:${E(IMP.mail)}">${E(IMP.mail)}</a>. Wenn Sie meinen, dass die Verarbeitung Ihrer Daten gegen das Datenschutzrecht verstößt, können Sie sich bei der Aufsichtsbehörde beschweren; in Österreich ist das die Datenschutzbehörde, Barichgasse 40–42, 1030 Wien, <a href="https://www.dsb.gv.at" target="_blank" rel="noopener">www.dsb.gv.at</a>.</p>
${h('7. Weitere Hinweise')}
<p>Name und E-Mail-Adresse sind für ein Benutzerkonto erforderlich; ohne sie kann die App nicht genutzt werden. Eine automatisierte Entscheidungsfindung oder Profilbildung findet nicht statt. Wir passen diese Datenschutzerklärung an, wenn sich die App oder die Rechtslage ändert; es gilt die jeweils hier veröffentlichte Fassung.</p>
</div>`}
function legalModal(k){modal(`<header><div style="flex:1"><h3>${k==='imp'?'Impressum':'Datenschutzerklärung'}</h3></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header><div class="sb">${k==='imp'?impBody():dseHtml()}</div><footer><button class="btn" onclick="closeM()">Schließen</button></footer>`)}

const SETT=[['allg','Allgemein'],['plan','Pflegeplan'],['veh','Fahrzeuge & Import'],['mail','Erinnerungen']];
/* ---------- Einstellungen: Änderungen erst mit „Speichern“ übernehmen ---------- */
const CV=()=>({...S.cfg,...((S.sd&&S.sd.cfg)||{})});
const SD_DEF={wk:42,v12:12.5,hv:25,tire:3.5,tireM:2.3,usedDef:false,brandsCustom:[]};
const savedCfg=k=>k==='brandSel'?brandSel(S.cfg):(S.cfg[k]??SD_DEF[k]);
const sdSame=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
function sdClean(){const d=S.sd;if(!d)return;if(d.cfg){for(const k of Object.keys(d.cfg))if(sdSame(d.cfg[k],savedCfg(k)))delete d.cfg[k];if(!Object.keys(d.cfg).length)delete d.cfg}
 if(d.rem){const m=myRem();for(const k of Object.keys(d.rem))if(sdSame(d.rem[k],m[k]))delete d.rem[k];if(!Object.keys(d.rem).length)delete d.rem}
 if(d.theme&&d.theme===getTheme())delete d.theme;if(!d.cfg&&!d.rem&&!d.theme)S.sd=null}
const sdDirty=()=>!!S.sd;
function sdBar(){const el=$('sdbar');if(el)el.outerHTML=sdBarHtml()}
function sdBarHtml(){const d=sdDirty();return`<div id="sdbar" class="sdbar${d?' dirty':''}" role="region" aria-label="Einstellungen speichern">${d?`${IC.warn}<b>Ungespeicherte Änderungen</b>`:`${IC.check}<span class="muted">Alle Änderungen sind gespeichert</span>`}<span style="flex:1"></span>
 <button class="btn" onclick="sdReset()" ${d?'':'disabled'}>Zurücksetzen</button><button class="btn p" id="sdsave" onclick="sdSave()" ${d?'':'disabled'}>Speichern</button></div>`}
function sdCfg(p,quiet){S.sd=S.sd||{};S.sd.cfg={...(S.sd.cfg||{}),...p};sdClean();quiet?sdBar():render()}
function sdRem(p,quiet){S.sd=S.sd||{};S.sd.rem={...(S.sd.rem||{}),...p};sdClean();quiet?sdBar():render()}
function applyTheme(t){if(t==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'#ffffff':'#132029'}
function sdTheme(t){S.sd=S.sd||{};S.sd.theme=t;applyTheme(t);sdClean();render()}
function sdReset(){if(S.sd&&S.sd.theme)applyTheme(getTheme());S.sd=null;render();toast('Änderungen verworfen.')}
async function sdSave(){const d=S.sd;if(!d)return;if(d.cfg&&Object.keys(d.cfg).length&&needAdmin())return;const cfg={...(d.cfg||{})},nums={wk:[7,365],v12:[5,20],hv:[0,100],tire:[0,8],tireM:[0,8]};
 for(const k in nums)if(k in cfg){const n=+cfg[k];if(!isFinite(n)||n<nums[k][0]||n>nums[k][1])return toast('Bitte einen gültigen Wert eintragen ('+({wk:'Intervall',v12:'12V-Grenze',hv:'HV-Grenze',tire:'Reifendruck',tireM:'Reifendruck SEF/VFW'})[k]+').');cfg[k]=n}
 if(d.rem){const r={...myRem(),...d.rem};if(r.on&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email||''))return toast('Bitte eine gültige E-Mail-Adresse für die Erinnerungen eintragen.');
  if(r.on&&!remOk(r.email))return toast('Erinnerungen gehen nur an deine eigene oder eine Adresse deines Autohauses.')}
 busy('sdsave',true,'Speichern …');
 if(Object.keys(cfg).length){try{await db.doc('settings/cfg').set(cfg,{merge:true})}catch(e){busy('sdsave',false,'Speichern');return toast('Speichern nicht möglich: keine Schreibrechte.')}
  const was=S.cfg;S.cfg={...S.cfg,...cfg};
  if('usedDef' in cfg)log('',`Gebrauchtwagen-Vorauswahl ${cfg.usedDef?'eingeschaltet':'ausgeschaltet'}`);
 
  for(const k of ['wk','v12','hv','tire','tireM'])if(k in cfg)log('',`Grenzwert geändert: ${({wk:'12V-Intervall (Tage)',v12:'12V-Ladegrenze (V)',hv:'HV-Ladegrenze (%)',tire:'Reifendruck-Untergrenze (bar)',tireM:'Reifendruck-Untergrenze SEF/VFW (bar)'})[k]} ${was[k]??SD_DEF[k]} → ${cfg[k]}`)}
 if(d.rem)await saveRem(d.rem,true);
 if(d.theme){try{localStorage.setItem('tqs_theme',d.theme)}catch(e){}}
 const wk='wk' in cfg;S.sd=null;render();
 if(wk){toast('Gespeichert. Termine werden neu berechnet …');for(const v of S.veh)await sync(v);toast('Gespeichert. Termine wurden neu berechnet.')}else toast('Einstellungen gespeichert.')}
/* Einstellungen verlassen mit ungespeicherten Änderungen: nachfragen */
let sdWasSet=false;
window.addEventListener('beforeunload',e=>{if(sdDirty()){e.preventDefault();e.returnValue=''}});
function sett(){const c=CV(),tab=SETT.some(t=>t[0]===S.setTab)?S.setTab:'allg',G=(k,h)=>k===tab?((k==='plan'||k==='veh')&&!canCfg()?`<div class="ro-note">${IC.lock||IC.warn||''}<span>Diese Einstellungen gelten für das ganze Autohaus und können nur von Admins geändert werden.</span></div><fieldset class="ro" disabled>${h}</fieldset>`:h):'';
 const rows=[['≤ 14 Tage nach Eingang',['','hv','','','folie',''],'HV · ggf. Folie applizieren'],['30 Tage nach Eingang',['reifen','','','','',''],''],[`alle ${Math.round((+S.cfg.wk||42)/7)} Wochen`,['','b12','','','',''],''],['3 Monate',['','','hv','bremse','',''],''],['6 Monate',['reifen','','hv','bremse','',''],''],['9 Monate',['','','hv','bremse','',''],''],['12 Monate',['reifen','','hv','bremse','','reinigung'],''],['15 / 18 / 21 / 24 Monate','wdh','Zyklus wiederholt sich; Säuberung wieder nach 24 Monaten']];
 const th=(S.sd&&S.sd.theme)||getTheme();
 return`<div class="head"><h2>Einstellungen</h2></div>
 <div class="tabs set-tabs" role="tablist">${SETT.map(t=>`<button role="tab" aria-selected="${tab===t[0]}" class="${tab===t[0]?'on':''}" onclick="S.setTab='${t[0]}';render()">${t[1]}</button>`).join('')}</div>
 ${G('allg',`<section class="panel" style="max-width:640px"><div class="ph"><h3>Erscheinungsbild</h3></div><div class="pb" style="display:flex;flex-direction:column;gap:10px">
 <div class="th-seg" role="radiogroup" aria-label="Erscheinungsbild">${[['light','☀︎ Hell'],['dark','☾ Dunkel'],['auto','Automatisch']].map(o=>`<button role="radio" aria-checked="${th===o[0]}" class="${th===o[0]?'on':''}" onclick="sdTheme('${o[0]}')">${o[1]}</button>`).join('')}</div>
 <span class="hint">„Automatisch“ folgt der Einstellung deines Geräts. Die Auswahl gilt für dieses Gerät und diesen Browser. Die Vorschau ist sofort sichtbar, übernommen wird sie mit „Speichern“.</span>
 <b style="margin-top:6px">Design</b>
 <div class="th-seg skseg" role="radiogroup" aria-label="Design">${SKINS.map(o=>`<button role="radio" aria-checked="${getSkin()===o[0]}" class="${getSkin()===o[0]?'on':''}" onclick="setSkin('${o[0]}')">${skinPic(o[0])}<span>${o[1]}</span></button>`).join('')}</div>
 <span class="hint">Das Design wechselt sofort und gilt nur für dieses Gerät. Daten und Funktionen bleiben in allen Designs gleich.</span>${dswOpt()}</div></section>
 ${appPanel()}
 ${TEN&&canTeam()?`<section class="panel" style="max-width:640px"><div class="ph"><h3>Einrichtung</h3>${S.cfg.onboarded?'<span class="pill s-ok">abgeschlossen</span>':''}</div><div class="pb" style="display:flex;flex-direction:column;gap:10px"><p class="hint" style="margin:0">Der Assistent führt durch Standorte, Marken, Kollegen einladen und die ersten Fahrzeuge.</p><div><button class="btn" onclick="obStart()">Einrichtung starten</button></div></div></section>
 <section class="panel" style="max-width:640px"><div class="ph"><h3>Datenexport</h3></div><div class="pb" style="display:flex;flex-direction:column;gap:10px">
 <p class="hint" style="margin:0">Alle Daten von ${E(TEN.name||'eurem Autohaus')} als ZIP-Datei: eine Excel-Liste (Fahrzeuge, Maßnahmen, Probleme, Notizen, Historie, Mitarbeiter) und die Pflegeprotokolle aller Fahrzeuge in einem PDF. Alle Standorte.</p>
 <div><button class="btn" id="exExp" onclick="adminExport()">${IC.dl} Alle Daten exportieren</button></div></div></section>`:''}
 ${impPanel()}`)}
 ${G('mail',mailPanel())}
 ${G('plan',`<section class="panel"><div class="ph"><h3>Pflegeprogramm Neufahrzeuge</h3><span class="muted">TQS Anlage 1, Abschnitt 3.2 · Fristen ab Eingangsdatum</span></div>
 <div class="scroll"><table class="mx"><tr><th>Termin</th><th>Reifendruck</th><th>12V-Batterie</th><th>HV-Batterie</th><th>Bremsen</th><th>Folie</th><th>Säuberung</th></tr>
 ${rows.map(r=>`<tr><td><b>${r[0]}</b></td>${r[1]==='wdh'?`<td colspan="6" class="muted" style="text-align:center">${r[2]}</td>`:r[1].map(x=>`<td>${x?icon(x):''}</td>`).join('')}</tr>`).join('')}</table></div>
 <div class="pb hint" style="display:flex;flex-direction:column;gap:6px"><span>HV-Batterie nur bei Hybrid- und Elektrofahrzeugen. Der Plan reicht immer <b>bis zum Jahresende in 2 Jahren</b> und wird <b>jeden 1. Jänner für alle Fahrzeuge um ein Jahr verlängert</b> (2026 → Termine bis 31.12.2028, ab 01.01.2027 bis 31.12.2029). Die Termine wiederholen sich danach im Rhythmus von 3, 6, 9 und 12 Monaten. Die 12V-Batterie wird ab Eingang im eingestellten Intervall gepflegt. Hängt sie dauerhaft an einem Ladegerät (<b>Erhaltungsladung aktiv</b>, z. B. im Schauraum), entfallen die 12V-Termine; nach dem Ausschalten in der Fahrzeugansicht beginnt das Intervall ab diesem Tag neu.</span><span>Für Porsche, Bentley und den Crafter gelten teilweise andere Vorgaben (TQS 3.1 Checkliste); diese sind hier nicht abgebildet.</span></div></section>
 <section class="panel" style="max-width:640px"><div class="ph"><h3>Grenzwerte und Intervalle</h3></div><div class="pb" style="display:flex;flex-direction:column;gap:14px">
 <label class="f">12V-Batteriepflege: Intervall in Tagen (ohne Erhaltungsladung)<input type="number" min="7" id="s_wk" value="${c.wk}" oninput="sdCfg({wk:+this.value},1)"></label>
 <label class="f">„Bitte Laden!“ bei 12V-Spannung unter (Volt)<input type="number" step="0.1" id="s_v12" value="${c.v12}" oninput="sdCfg({v12:+this.value},1)"></label>
 <label class="f">„Bitte Laden!“ bei HV-Ladezustand unter (%)<input type="number" min="0" max="100" id="s_hv" value="${c.hv}" oninput="sdCfg({hv:+this.value},1)"></label>
 <label class="f">„Bitte Reifendruck erhöhen“ bei Reifendruck unter (bar)<input type="number" step="0.1" min="0" max="8" id="s_tire" value="${c.tire??3.5}" oninput="sdCfg({tire:+this.value},1)"></label>
 <label class="f">Bei SEF und VFW (werden gefahren): Reifendruck unter (bar)<input type="number" step="0.1" min="0" max="8" id="s_tireM" value="${c.tireM??2.3}" oninput="sdCfg({tireM:+this.value},1)"></label>
 <span class="hint">Ändert sich das Intervall, werden die Termine beim Speichern neu berechnet.</span></div></section>`)}
 ${G('veh',`<section class="panel" style="max-width:640px"><div class="ph"><h3>Standorte</h3><button class="btn sm" ${DEMO?'hidden':''} onclick="siteModal()">${IC.plus} Standort hinzufügen</button></div><div class="pb" style="display:flex;flex-direction:column;gap:8px">
 <p class="hint" style="margin:0">Jeder Standort hat seine eigenen Fahrzeuge und Maßnahmen. Fahrzeuge ohne Zuordnung gehören zum ersten Standort.</p>
 ${SITES().map((x,i)=>{const n=RAW.veh.filter(v=>siteOf(v)===x).length;return`<div class="siterow">${IC.pin}<b>${E(x)}</b><span class="muted">${n} ${n===1?'Fahrzeug':'Fahrzeuge'}</span><span style="flex:1"></span><button class="btn sm" ${DEMO?'hidden':''} onclick="siteRenModal(${i})">Umbenennen</button>${SITES().length>1&&!n?`<button class="btn sm d" onclick="delSite(${i})">Entfernen</button>`:''}</div>`}).join('')}</div></section>
 ${brandPanel()}
 <section class="panel" style="max-width:640px"><div class="ph"><h3>Fahrzeugliste importieren</h3></div><div class="pb" style="display:flex;flex-direction:column;gap:12px">
 <p class="hint" style="margin:0">Excel (.xlsx), CSV oder PDF hochladen, z. B. die Fahrzeugliste aus dem Gebrauchtwagen-Portal. Vorhandene Fahrzeuge werden übersprungen, fehlende Angaben werden rot markiert.</p>
 <div><button class="btn p" onclick="importModal()">${IC.up} Liste importieren</button></div></div></section>
 <section class="panel" style="max-width:640px"><div class="ph"><h3>Neue Fahrzeuge</h3>${c.usedDef?'<span class="pill">Gebrauchtwagen</span>':''}</div><div class="pb" style="display:flex;flex-direction:column;gap:12px">
 <p class="hint" style="margin:0">Ist das eingeschaltet, ist beim Hinzufügen eines Fahrzeugs „Gebrauchtwagen“ statt „Neuwagen“ vorausgewählt. Im Formular kann das jederzeit umgestellt werden. Bereits angelegte Fahrzeuge ändern sich nicht. Die Einstellung gilt für alle Benutzer.</p>
 <button class="toggle ${c.usedDef?'on':''}" onclick="sdCfg({usedDef:${!c.usedDef}})" aria-pressed="${!!c.usedDef}"><span class="sw-t"></span><span><b>Gebrauchtwagen vorauswählen ${c.usedDef?'an':'aus'}</b><small>${c.usedDef?'Neue Fahrzeuge werden als Gebrauchtwagen angelegt':'Neue Fahrzeuge werden als Neuwagen angelegt'}</small></span></button>
 </div></section>
`)}
 ${sdBarHtml()}`}
async function setUsedDef(on){if(needAdmin())return;try{await db.doc('settings/cfg').set({usedDef:on},{merge:true})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}
 S.cfg={...S.cfg,usedDef:on};log('',`Gebrauchtwagen-Vorauswahl ${on?'eingeschaltet':'ausgeschaltet'}`);render();toast(on?'Neue Fahrzeuge sind jetzt als Gebrauchtwagen vorausgewählt.':'Neue Fahrzeuge werden wieder als Neuwagen angelegt.')}
/* ---------- Erinnerungs-E-Mails ----------
   Gespeichert in settings/reminders → r.<Benutzer-ID>. Verschickt werden sie von einem GitHub-Actions-Zeitplan
   (tools/reminder), der stündlich prüft, wem heute noch keine E-Mail geschickt wurde. Standard: aus. */
/* Wie in tools/reminder/send.mjs (allowed): eigene Konto-Adresse oder Adresse der Autohaus-Domain */
const remOk=m=>{m=String(m||'').trim().toLowerCase();return!TEN||S.dev||m===String(S.acct&&S.acct.email||'').toLowerCase()||(!!TEN.domain&&domOf(m)===domOf('x@'+(S.ten&&S.ten.domain||TEN.domain)))};
const myRem=()=>{const u=S.acct&&S.acct.uid,r=(S.rem&&S.rem.r&&u&&S.rem.r[u])||{};return{on:!!r.on,email:r.email||(S.acct&&S.acct.email)||'',hour:r.hour??6,site:r.site||'*',overdue:r.overdue!==false,empty:!!r.empty,last:r.last||'',lastN:r.lastN??null,err:r.err||''}};
function mailToday(o){const T=TD(),sit=o.site||'*',vm=new Map(RAW.veh.filter(v=>!v.archived&&(sit==='*'||siteOf(v)===sit)).map(v=>[v.fin,v])),ts=RAW.tasks.filter(t=>vm.has(t.fin)&&!t.removed&&t.status!=='Erledigt'&&(t.due===T||(o.overdue&&t.due<T)));
 return ts.map(t=>({t,v:vm.get(t.fin)})).sort((a,b)=>NAT.compare(siteOf(a.v),siteOf(b.v))||NAT.compare(place(a.v)||'~',place(b.v)||'~')||NAT.compare(a.v.fin,b.v.fin)||(a.t.due<b.t.due?-1:1))}
function mailPanel(){const m={...myRem(),...((S.sd&&S.sd.rem)||{})},run=S.rem&&S.rem.run,ok=run&&run.at&&(Date.now()-new Date(run.at).getTime())<26*3600e3,n=mailToday(m).length;
 const st=!m.on?'':m.err?`<p class="msg err" style="display:block;margin:0">Letzter Versand fehlgeschlagen: ${E(m.err)}</p>`:
  !ok?`<p class="msg err" style="display:block;margin:0">Der automatische Versand ist noch nicht eingerichtet bzw. lief seit über einem Tag nicht. Das muss einmalig der Administrator erledigen (Anleitung im Repository unter <span class="mono">tools/reminder</span>).</p>`:
  `<p class="hint" style="margin:0">Versand aktiv. ${m.last?`Letzte E-Mail an dich: ${fmt(m.last)}${m.lastN!=null?` (${m.lastN} ${m.lastN===1?'Maßnahme':'Maßnahmen'})`:''}.`:'Noch keine E-Mail an dich verschickt.'}</p>`;
 return`<section class="panel" style="max-width:640px"><div class="ph"><h3>Erinnerungs-E-Mails</h3>${m.on?'<span class="pill s-ok">an</span>':'<span class="pill s-gr">aus</span>'}</div><div class="pb" style="display:flex;flex-direction:column;gap:12px">
 <p style="margin:0">Jeden Tag eine E-Mail mit allen Maßnahmen, die an diesem Tag fällig sind – sortiert nach Standort und Stellplatz wie im Rundgang. An Tagen ohne fällige Maßnahmen kommt keine E-Mail.</p>
 <button class="toggle ${m.on?'on':''}" onclick="sdRem({on:${!m.on}})" aria-pressed="${m.on}"><span class="sw-t"></span><span><b>Erinnerungs-E-Mails ${m.on?'an':'aus'}</b><small>${m.on?`täglich um ca. ${m.hour}:00 Uhr an ${E(m.email)}`:'standardmäßig ausgeschaltet'}</small></span></button>
 ${m.on?`<div class="fg">
  <label class="f full">E-Mail-Adresse<input type="email" id="rem-mail" value="${E(m.email)}" autocomplete="email" inputmode="email" oninput="sdRem({email:this.value.trim()},1)"></label>
  <label class="f">Standort<select id="rem-site" onchange="sdRem({site:this.value},1)"><option value="*">Alle Standorte</option>${SITES().map(x=>`<option ${m.site===x?'selected':''}>${E(x)}</option>`).join('')}</select></label>
  <label class="f">Uhrzeit<select id="rem-hour" onchange="sdRem({hour:+this.value},1)">${[5,6,7,8,9,10,12,14].map(x=>`<option value="${x}" ${x===m.hour?'selected':''}>ca. ${x}:00 Uhr</option>`).join('')}</select></label>
  <label class="chk" style="grid-column:1/-1"><input type="checkbox" id="rem-od" ${m.overdue?'checked':''} onchange="sdRem({overdue:this.checked},1)"> Überfällige Maßnahmen mitschicken</label>
  <label class="chk" style="grid-column:1/-1"><input type="checkbox" id="rem-empty" ${m.empty?'checked':''} onchange="sdRem({empty:this.checked},1)"> Auch eine kurze E-Mail schicken, wenn nichts ansteht</label>
 </div>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="mailPreview()">Vorschau der heutigen E-Mail (${n})</button></div>
 <span class="hint">Die Uhrzeit ist ungefähr: Der Versand läuft stündlich und kann sich um bis zu eine Stunde verzögern.</span>`:''}
 ${st}</div></section>`}
async function saveRem(p,quiet){const u=S.acct&&S.acct.uid;if(!u)return;const cur=myRem(),d={on:cur.on,email:cur.email,hour:cur.hour,site:cur.site,overdue:cur.overdue,empty:cur.empty,name:me(),...p,changed:new Date().toISOString()};
 try{await db.doc('settings/reminders').set({r:{[u]:d}},{merge:true})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}
 S.rem=S.rem||{};S.rem.r=S.rem.r||{};S.rem.r[u]={...(S.rem.r[u]||{}),...d};render();
 if('on' in p&&!quiet)toast(p.on?'Erinnerungs-E-Mails eingeschaltet.':'Erinnerungs-E-Mails ausgeschaltet.')}
async function saveRemForm(){const em=$('rem-mail').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em))return toast('Bitte eine gültige E-Mail-Adresse eingeben.');
 await saveRem({email:em,site:$('rem-site').value,hour:+$('rem-hour').value,overdue:$('rem-od').checked,empty:$('rem-empty').checked});toast('Gespeichert.')}
function mailPreview(){const m=myRem(),l=mailToday({site:$('rem-site')?$('rem-site').value:m.site,overdue:$('rem-od')?$('rem-od').checked:m.overdue}),T=TD(),late=l.filter(x=>x.t.due<T).length;
 let last=null,rows='';l.forEach(({t,v})=>{const loc=siteOf(v)+(placeZone(v)?' · '+placeZone(v):'');if(loc!==last){rows+=`<tr><td colspan="4" class="mp-loc">${IC.pin} ${E(loc)}</td></tr>`;last=loc}
  rows+=`<tr><td class="mono">${E(placeSplit(place(v)).r||place(v))||'–'}</td><td><b>${vname(v)}${vrole(v)}</b><br><span class="mono muted">${E(v.fin)}</span></td><td>${E(t.title)}</td><td>${t.due<T?`<span class="pill s-ba">${rel(t.due)}</span>`:'heute'}</td></tr>`});
 modal(`<header><div style="flex:1"><h3>Vorschau: E-Mail von heute</h3><span class="muted">an ${E($('rem-mail')?$('rem-mail').value:m.email)}</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb"><p style="margin:0 0 10px"><b>Betreff:</b> Fahrzeugpflege: ${l.length} ${l.length===1?'Maßnahme':'Maßnahmen'} am ${fmt(T)}${late?` (davon ${late} überfällig)`:''}</p>
 ${l.length?`<div class="scroll" style="border:1px solid var(--bd);border-radius:10px"><table class="mp"><tr><th>Stellplatz</th><th>Fahrzeug</th><th>Maßnahme</th><th>Fällig</th></tr>${rows}</table></div>`:`<p class="empty">Heute steht nichts an – ${m.empty?'es kommt eine kurze E-Mail.':'es wird keine E-Mail verschickt.'}</p>`}</div>
 <footer><button class="btn p" onclick="closeM()">Schließen</button></footer>`)}

/* ---------- Als App installieren ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(S.view==='set')soon()});
addEventListener('appinstalled',()=>{installEvt=null;toast('App installiert – du findest sie jetzt auf deinem Startbildschirm.');soon()});
const isApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function appPanel(){let body;
 if(isApp())body=`<p class="msg okm" style="display:block;margin:0">✓ Läuft bereits als App auf diesem Gerät.</p>`;
 else if(installEvt)body=`<p style="margin:0">Installiert die Seite wie eine normale App: eigenes Symbol am Startbildschirm, Vollbild ohne Adressleiste, startet direkt.</p><div><button class="btn p" onclick="installApp()">${IC.plus} App installieren</button></div>`;
 else if(isIOS())body=`<ol class="steps"><li>Diese Seite in <b>Safari</b> öffnen (nicht in einer anderen App).</li><li>Unten auf <b>Teilen</b> tippen (Quadrat mit Pfeil nach oben).</li><li><b>„Zum Home-Bildschirm“</b> wählen, ggf. erst nach unten scrollen.</li><li>Oben rechts auf <b>„Hinzufügen“</b> tippen.</li></ol>`;
 else body=`<ol class="steps"><li>Diese Seite in <b>Chrome</b> (Android) oder Edge öffnen.</li><li>Oben rechts auf das <b>Drei-Punkte-Menü</b> tippen.</li><li><b>„App installieren“</b> bzw. „Zum Startbildschirm hinzufügen“ wählen.</li></ol><span class="hint">Am Computer: in Chrome/Edge rechts in der Adressleiste auf das Installieren-Symbol klicken.</span>`;
 return`<section class="panel" style="max-width:640px"><div class="ph"><h3>App auf dem Handy</h3></div><div class="pb" style="display:flex;flex-direction:column;gap:10px">${body}</div></section>`}
async function installApp(){if(!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;render()}
const SKINS=[['klassisch','Klassisch'],['pruef','Prüfstand (Test)'],['vitrine','Vitrine (Test)'],['wegweiser','Wegweiser (Test)'],['armatur','Armaturen&shy;brett (Test)']];
/* Farbe der Statusleiste am Handy, passend zu Design und Erscheinungsbild */
function metaCol(){const m=document.querySelector('meta[name=theme-color]');if(m)m.content=sk('meta')?sk('meta')():getTheme()==='light'?'#ffffff':'#132029'}
function getSkin(){try{const k=localStorage.getItem('tqs_skin')||'klassisch';return SKINS.some(o=>o[0]===k)?k:'klassisch'}catch(e){return'klassisch'}}
/* Umschalter zum Vergleichen (js/designwahl.js) ein- und ausblenden */
const dswOpt=()=>`<button class="toggle ${dswOn()?'on':''}" onclick="dswSet(${dswOn()?0:1})" aria-pressed="${dswOn()}"><span class="sw-t"></span><span><b>Designs A, B, C vergleichen ${dswOn()?'an':'aus'}</b><small>Zeigt unten rechts auf jeder Seite einen kleinen Umschalter, nur auf diesem Gerät</small></span></button>`;
function setSkin(k,quiet){if(!SKINS.some(o=>o[0]===k))k='klassisch';try{localStorage.setItem('tqs_skin',k)}catch(e){}const r=document.documentElement;
 if(k==='klassisch')r.removeAttribute('data-skin');else r.setAttribute('data-skin',k);r.toggleAttribute('data-n',HSK());skCss();metaCol();
 skForce=true;try{render()}finally{skForce=false}if(!quiet)toast(k==='klassisch'?'Klassisches Design aktiv.':`Design „${SKINS.find(o=>o[0]===k)[1].replace('&shy;','')}“ aktiv. Zurück mit „Klassisch“.`)}
function getTheme(){try{return localStorage.getItem('tqs_theme')||'auto'}catch(e){return'auto'}}
function setTheme(t){try{localStorage.setItem('tqs_theme',t)}catch(e){}
 if(t==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t);metaCol();render()}
async function saveCfg(){if(needAdmin())return;const c={wk:+$('s_wk').value||42,v12:+$('s_v12').value||12.5,hv:+$('s_hv').value||25,tire:+$('s_tire').value||3.5,tireM:+$('s_tireM').value||2.3};try{await db.doc('settings/cfg').set(c,{merge:true})}catch(e){return toast('Speichern nicht möglich: keine Schreibrechte.')}S.cfg={...S.cfg,...c};for(const v of S.veh)await sync(v);toast('Gespeichert. Termine wurden neu berechnet.')}

