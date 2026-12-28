/* Fahrzeugpflege – Erinnerungs-E-Mails
   Läuft stündlich per GitHub Actions (.github/workflows/erinnerungen.yml) – oder, nach dem Wechsel auf Firebase (Blaze),
   als Firebase-Funktion (functions/index.js, dort liegt eine Kopie dieser Datei).
   Ablauf:
   1. settings/reminders lesen (1 Lesezugriff). Wer hat E-Mails an, ist seine Uhrzeit erreicht, und hat heute noch keine bekommen?
   2. Nur wenn jemand dran ist: Fahrzeuge und offene Maßnahmen lesen, je Person die Liste bauen und per SMTP verschicken.
   3. Pro Person wird "heute verschickt" vermerkt – es gibt also höchstens eine E-Mail pro Tag.
   Ohne eingerichtete Geheimnisse (Secrets) passiert nichts. Mit DRY_RUN=1 wird nichts verschickt, nur gezählt.

   WICHTIG: Das Repository ist öffentlich, also kann jeder die Protokolle der Läufe lesen. Deshalb hier nie Namen, E-Mail-Adressen,
   Fahrzeugdaten, Codes oder E-Mail-Texte ausgeben – nur Zahlen (safe() entfernt Adressen aus Fehlermeldungen). */

import { createHash } from 'node:crypto';

export const TZ = 'Europe/Vienna';
const SENDER = 'Fahrzeugpflege · Mario Huber · Sommeregg 46, 5301 Eugendorf, Österreich · support.fahrzeugpflege@gmail.com';
const APP_URL = process.env.APP_URL || 'https://mario4403.github.io/TQS-Fahrzeugpflege/'; // Firebase: functions/.env
const MAILRE = /^[^\s@<>(),;:"\\[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const safe = e => String((e && (e.code || e.message)) || e || '').replace(/[^\s<>"']+@[^\s<>"']+/g, '***').slice(0, 120);

export function viennaNow(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
const fmt = s => (s ? s.split('-').reverse().join('.') : '–');
const days = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAT = new Intl.Collator('de', { numeric: true, sensitivity: 'base' });
const vname = v => [v.brand, v.model].filter(Boolean).join(' ') || 'Fahrzeug';
/* Stellplatz wie in der App: ein Feld, ältere Fahrzeuge evtl. noch „Bereich · Stellplatz“ */
const place = v => {
  const l = String(v.loc || '').trim(), s = String(v.spot || '').trim(), lk = l.toLowerCase();
  const role = x => ['sef', 'vfw', 'lzm', 'sonstiges', 'serviceersatzfahrzeug', 'vorführwagen', 'langzeitmiete'].includes(String(x || '').trim().toLowerCase().replace(/[\s.\-]+/g, ''));
  const skip = !l || role(l) || [v._site, v.site].some(x => String(x || '').trim().toLowerCase() === lk) || s.toLowerCase().startsWith(lk);
  const sp = role(s) ? '' : s;
  return skip ? sp : [l, sp].filter(Boolean).join(' · ');
};
function placeSplit(s) {
  s = String(s || '').trim(); if (!s) return { z: '', r: '' };
  const i = s.lastIndexOf('·'); if (i > 0) return { z: s.slice(0, i).trim(), r: s.slice(i + 1).trim() };
  const m = s.match(/^(.*?)(\d{1,3})$/); if (m) return { z: m[1].replace(/[\s\-–,:/#]+$/, '').trim(), r: s };
  return { z: s, r: '' };
}

/* Wer ist jetzt dran? */
export function due(reminders, now, force = false) {
  const r = (reminders && reminders.r) || {};
  return Object.entries(r)
    .filter(([, p]) => p && p.on && MAILRE.test(p.email || '') && (force || (now.hour >= Number(p.hour ?? 6) && p.last !== now.day)))
    .map(([uid, p]) => ({ ...p, uid })); // uid zuletzt: Ein gleichnamiges Feld im Eintrag darf die echte Kennung nicht ersetzen
}

/* Gleiche Adresse und gleicher Standort = gleicher Inhalt: nur einmal verschicken. Ein gemeinsames Postfach für zwei Standorte bekommt beide. */
export function dropDuplicates(people) {
  const seen = new Set(), keep = [], dup = [];
  for (const p of people) { const k = String(p.email || '').trim().toLowerCase() + '|' + String(p.site || '*'); (seen.has(k) ? dup : keep).push(p); seen.add(k); }
  return { keep, dup };
}

/* An wen darf verschickt werden? Nur an freigeschaltete Mitarbeiter: an die eigene Konto-Adresse oder eine Adresse der Autohaus-Domain.
   Sonst könnte ein Konto über settings/reminders beliebige fremde Leute mit unserem Absender anschreiben lassen. */
export function allowed(p, members, domain) {
  const own = members.get(p.uid); if (!own) return false;
  const to = String(p.email || '').trim().toLowerCase(), d = String(domain || '').trim().toLowerCase();
  return to === own || (!!d && to.split('@')[1] === d);
}

/* Standort wie in der App: eingetragener Standort, sonst der erste (Standard: Mondsee) */
/* wie in der App: nennt der alte Bereich (loc) einen anderen Standort, gilt er – außer es wurde bewusst ein anderer gewählt */
export const siteOf = (v, sites) => {
  const s = v && v.site && sites.includes(v.site) ? v.site : sites[0], l = String((v && v.loc) || '').trim().toLowerCase();
  return (s === sites[0] && l && sites.find(x => x.trim().toLowerCase() === l)) || s;
};

/* Liste der Maßnahmen für eine Person (gleiche Regeln wie in der App: aktive Fahrzeuge, nicht erledigt, nicht gelöscht, gewählter Standort) */
export function listFor(person, vehicles, tasks, today, sites = ['Mondsee']) {
  const site = person.site || '*';
  const vm = new Map(vehicles.filter(v => !v.archived && !v.pause && (site === '*' || siteOf(v, sites) === site)).map(v => [v.fin, { ...v, _site: siteOf(v, sites) }]));
  const overdue = person.overdue !== false;
  return tasks
    .filter(t => vm.has(t.fin) && t.status !== 'Erledigt' && !t.removed && (t.due === today || (overdue && t.due < today)))
    .map(t => ({ t, v: vm.get(t.fin) }))
    .sort((a, b) => NAT.compare(a.v._site, b.v._site) || NAT.compare(place(a.v) || '~', place(b.v) || '~') || ((typeof a.v.ord === 'number' ? a.v.ord : 1e9) - (typeof b.v.ord === 'number' ? b.v.ord : 1e9)) || NAT.compare(a.v.fin, b.v.fin) || (a.t.due < b.t.due ? -1 : 1));
}

/* Kategorie-Farben wie in der App */
const CATS = { b12: ['12V-Batterie', '#a26700', '#fdf1d4'], hv: ['HV-Batterie', '#a26700', '#fdf1d4'], reifen: ['Reifendruck', '#0c6fa4', '#e3f0f7'],
  bremse: ['Bremsen', '#5b4bb7', '#f1edfc'], folie: ['Folie', '#1d8a54', '#e2f4ea'], reinigung: ['Säuberung', '#1d8a54', '#e2f4ea'], sonst: ['Sonstiges', '#5f6c7a', '#edf1f5'] };
const catOf = t => (t.cat && CATS[t.cat] ? t.cat : /batter/i.test(t.title || '') ? (/hv/i.test(t.title) ? 'hv' : 'b12') : /reifen/i.test(t.title || '') ? 'reifen' : /brems/i.test(t.title || '') ? 'bremse' : /folie/i.test(t.title || '') ? 'folie' : 'sonst');
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function buildMail(person, list, today) {
  const late = list.filter(x => x.t.due < today).length, n = list.length;
  const subject = n
    ? `Fahrzeugpflege: ${n} ${n === 1 ? 'Maßnahme' : 'Maßnahmen'} am ${fmt(today)}${late ? ` (davon ${late} überfällig)` : ''}`
    : `Fahrzeugpflege: heute (${fmt(today)}) nichts zu tun`;
  const first = (String(person.name || '').trim().split(/\s+/)[0].match(/^[\p{L}\p{M}'’-]{1,40}$/u) || [''])[0]; // nur ein echter Vorname, keine Links
  const hello = first ? `Servus ${first},` : 'Servus,';
  const off = 'Du bekommst diese E-Mail, weil du in der App unter Einstellungen → Erinnerungs-E-Mails die Erinnerung eingeschaltet hast. Dort kannst du sie auch wieder ausschalten.';
  const wd = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(today + 'T12:00:00Z'));

  /* Nach Standort/Stellplatz-Gruppe und dann nach Fahrzeug gruppieren (Reihenfolge wie im Rundgang) */
  const groups = [];
  for (const x of list) {
    const z = placeSplit(place(x.v)).z, loc = (x.v._site || '') + (z ? ` · ${z}` : '');
    let g = groups[groups.length - 1];
    if (!g || g.loc !== loc) groups.push(g = { loc, cars: [] });
    let c = g.cars[g.cars.length - 1];
    if (!c || c.v.fin !== x.v.fin) g.cars.push(c = { v: x.v, ts: [] });
    c.ts.push(x.t);
  }
  const cars = groups.reduce((a, g) => a + g.cars.length, 0);

  /* Text-Version */
  let text = `${hello}\n\n${n ? `heute ${n === 1 ? 'ist 1 Maßnahme' : `sind ${n} Maßnahmen`} bei ${cars} ${cars === 1 ? 'Fahrzeug' : 'Fahrzeugen'} fällig${late ? `, davon ${late} überfällig` : ''}:` : 'heute steht keine Maßnahme an.'}\n`;
  for (const g of groups) {
    text += `\n== ${g.loc} ==\n`;
    for (const c of g.cars) {
      text += `\n${place(c.v) ? `[${place(c.v)}] ` : ''}${vname(c.v)}${c.v.plate ? ` · ${c.v.plate}` : ''} · ${c.v.fin}\n`;
      for (const t of c.ts) text += `  - ${t.title}${t.due < today ? ` (überfällig seit ${days(t.due, today)} ${days(t.due, today) === 1 ? 'Tag' : 'Tagen'})` : ' (heute)'}\n`;
    }
  }
  text += `\nApp öffnen: ${APP_URL}\n\n${off}\n\n--\n${SENDER}\nImpressum und Datenschutz: in der App unten auf dem Anmeldebildschirm\n`;

  /* HTML-Version: E-Mail-tauglich (Tabellen, Inline-Styles), helles Layout */
  const tile = (num, label, col, bg) => `<td width="33%" style="padding:0 4px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${bg};border-radius:12px"><tr><td style="padding:14px 12px;${F};text-align:center"><div style="font-size:26px;font-weight:700;color:${col};line-height:1.1">${num}</div><div style="font-size:12px;color:#5b6878;margin-top:3px">${label}</div></td></tr></table></td>`;
  let body = '';
  for (const g of groups) {
    body += `<tr><td style="padding:22px 0 8px;${F}"><span style="display:inline-block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#0c6fa4">${esc(g.loc)}</span>
<span style="font-size:12px;color:#8592a0">&nbsp;·&nbsp;${g.cars.length} ${g.cars.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'}</span></td></tr>`;
    for (const c of g.cars) {
      const worst = Math.max(...c.ts.map(t => (t.due < today ? days(t.due, today) : 0)));
      const items = c.ts.slice().sort((a, b) => (a.due < b.due ? -1 : 1)).map(t => {
        const k = catOf(t), [cl, col] = CATS[k], od = t.due < today ? days(t.due, today) : 0;
        return `<tr><td style="padding:5px 0;${F};font-size:14px;color:#0f1c27;vertical-align:middle">
<span title="${esc(cl)}" style="display:inline-block;width:9px;height:9px;border-radius:5px;background:${col};margin-right:10px;vertical-align:1px"></span>${esc(t.title)}</td>
<td align="right" style="padding:5px 0;${F};font-size:12px;white-space:nowrap;vertical-align:middle">${od ? `<span style="color:#cc3a32;font-weight:600">seit ${od} ${od === 1 ? 'Tag' : 'Tagen'}</span>` : '<span style="color:#1d8a54;font-weight:600">heute</span>'}</td></tr>`;
      }).join('');
      body += `<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e0e6ed;border-left:4px solid ${worst ? '#cc3a32' : '#1d8a54'};border-radius:10px;background:#ffffff">
<tr><td style="padding:12px 14px 4px;${F}">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td style="${F};vertical-align:top"><div style="font-size:15px;font-weight:700;color:#0f1c27">${esc(vname(c.v))}${c.v.plate ? `<span style="display:inline-block;margin-left:8px;border:1.5px solid #0f1c27;border-radius:4px;padding:0 5px;font-size:11px;font-weight:700;vertical-align:2px">${esc(c.v.plate)}</span>` : ''}</div>
<div style="font-family:Consolas,Menlo,monospace;font-size:12px;color:#5b6878;margin-top:2px">${esc(c.v.fin)}</div></td>
<td align="right" style="vertical-align:top">${place(c.v) ? `<span style="display:inline-block;background:#0e1a24;color:#ffffff;border-radius:8px;padding:4px 9px;${F};font-size:12px;font-weight:700;white-space:nowrap">${esc(placeSplit(place(c.v)).r || place(c.v))}</span>` : ''}</td></tr></table>
</td></tr>
<tr><td style="padding:4px 14px 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${items}</table></td></tr></table></td></tr>`;
    }
  }
  const logo = APP_URL.replace(/\/?$/, '/') + 'icon-192.png';
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f2f5f8">
<div style="display:none;max-height:0;overflow:hidden">${n ? `${n} Maßnahmen bei ${cars} Fahrzeugen${late ? `, ${late} überfällig` : ''}` : 'Heute nichts zu tun'}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f5f8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px">
<tr><td style="padding:0 4px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td width="44" style="vertical-align:middle"><img src="${esc(logo)}" width="40" height="40" alt="" style="display:block;border-radius:10px"></td>
<td style="padding-left:12px;${F};vertical-align:middle"><div style="font-size:18px;font-weight:700;color:#0f1c27">Fahrzeugpflege</div><div style="font-size:13px;color:#5b6878">${esc(wd)}</div></td>
</tr></table></td></tr>
<tr><td style="background:#ffffff;border-radius:16px;padding:24px 22px;border:1px solid #e0e6ed">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0">
<tr><td style="${F};font-size:16px;color:#0f1c27;padding-bottom:6px">${esc(hello)}</td></tr>
<tr><td style="${F};font-size:15px;color:#33404c;line-height:1.5;padding-bottom:18px">${n ? `hier ist dein Überblick für heute${late ? ' – die rot markierten Fahrzeuge haben überfällige Maßnahmen' : ''}.` : 'heute steht keine Maßnahme an. Schönen Tag!'}</td></tr>
${n ? `<tr><td style="padding-bottom:6px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>${tile(n - late, 'heute fällig', '#1d8a54', '#e2f4ea')}${tile(late, 'überfällig', late ? '#cc3a32' : '#5b6878', late ? '#fde7e4' : '#edf1f5')}${tile(cars, cars === 1 ? 'Fahrzeug' : 'Fahrzeuge', '#0c6fa4', '#e3f0f7')}</tr></table></td></tr>
${body}` : ''}
<tr><td align="center" style="padding:18px 0 4px"><a href="${esc(APP_URL)}" style="display:inline-block;background:#0c6fa4;color:#ffffff;text-decoration:none;${F};font-size:15px;font-weight:700;padding:13px 26px;border-radius:10px">Rundgang in der App öffnen</a></td></tr>
</table></td></tr>
<tr><td style="padding:16px 10px 0;${F};font-size:12px;line-height:1.5;color:#8592a0;text-align:center">${esc(off)}</td></tr>
<tr><td style="padding:10px 10px 0;${F};font-size:11px;line-height:1.5;color:#8592a0;text-align:center">${esc(SENDER)}</td></tr>
</table></td></tr></table></body></html>`;
  return { to: person.email, subject, text, html, count: n };
}

/* E-Mail mit dem Aktivierungscode eines Autohauses */
export function codeMail(d) {
  const code = String(d.code || ''), fmt = code.slice(0, 3) + '-' + code.slice(3), F = "font-family:Inter,Segoe UI,Arial,sans-serif";
  const subject = `Aktivierungscode für ${d.name}: ${fmt}`;
  const text = `Aktivierungscode für ${d.name}\n\n${fmt}\n\nMitarbeiter mit einer E-Mail-Adresse @${d.domain} geben diesen Code einmalig bei der Registrierung ein.\n\n${APP_URL}\n\n--\n${SENDER}`;
  const html = `<!doctype html><html lang="de"><body style="margin:0;background:#f2f5f8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e3e8ee"><tr><td style="padding:28px;${F};color:#0e1a24">
<div style="font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0c6fa4">Fahrzeugpflege · Neues Autohaus</div>
<div style="font-size:22px;font-weight:700;margin:6px 0 18px">${esc(d.name)}</div>
<div style="font-family:'JetBrains Mono',Consolas,monospace;font-size:34px;font-weight:700;letter-spacing:.14em;text-align:center;padding:18px;border-radius:12px;background:#e8f2f8;color:#0c6fa4;border:1px dashed #0c6fa4">${esc(fmt)}</div>
<p style="font-size:15px;line-height:1.55;margin:18px 0 0">Mitarbeiter mit einer E-Mail-Adresse <b>@${esc(d.domain)}</b> geben diesen Code einmalig bei der Registrierung ein.</p>
<p style="font-size:13px;line-height:1.5;color:#8592a0;margin:14px 0 0">Den Code findest du auch jederzeit in der Kundenübersicht der App.</p>
<p style="font-size:11px;line-height:1.5;color:#8592a0;margin:18px 0 0;border-top:1px solid #e3e8ee;padding-top:12px">${esc(SENDER)}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { to: d.to, subject, text, html };
}

/* Hauptprogramm
   Läuft für jedes Autohaus (autohaeuser/{id}/…) einzeln. Solange das erste Autohaus seine Daten noch im alten
   Bereich hat (domains/<LEGACY_DOM> fehlt), wird zusätzlich der alte Bestand ganz oben verarbeitet.
   run() wird von GitHub Actions (main unten) UND von der Firebase-Funktion (functions/index.js) benutzt. */
const LEGACY_DOM = 'autohaus-reiser.at';
export function makeMailer(env = process.env, dry = false) {
  const smtp = { host: env.SMTP_HOST || 'smtp.gmail.com', port: Number(env.SMTP_PORT || 465), user: env.SMTP_USER, pass: env.SMTP_PASS };
  const from = env.MAIL_FROM || (smtp.user ? `Fahrzeugpflege <${smtp.user}>` : '');
  const canSend = !dry && !!(smtp.host && smtp.user && smtp.pass);
  let transport = null;
  return {
    canSend,
    async send(m) {
      if (!transport) {
        const nodemailer = (await import('nodemailer')).default;
        transport = nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.port === 465, auth: { user: smtp.user, pass: smtp.pass } });
      }
      return transport.sendMail({ from, to: m.to, subject: m.subject, text: m.text, html: m.html });
    },
  };
}

/* Codes gehen ausschließlich an den Entwickler. Gleicher Hash wie DEV_H in js/konto.js – bei neuer Entwickler-Adresse beide ändern. */
const DEV_H = '0dee6b94f15dfdbabe98d92b8fe7d78687859720e6af831b7a6dfab33c8d129d';
export const isDev = to => createHash('sha256').update(String(to || '').trim().toLowerCase()).digest('hex') === DEV_H;

/* Aktivierungscode eines Autohauses an den Entwickler (Auftrag devmail/{id} aus der Kundenübersicht) */
export async function sendCode(ref, data, mailer) {
  const m = codeMail(data);
  if (!m.to || data.sent) return false;
  if (!isDev(m.to)) { console.error('Aktivierungscode: Empfänger ist nicht der Entwickler – nicht verschickt.'); return false; }
  if (!mailer.canSend) { console.log('Aktivierungscode: wartet (Versand ist aus).'); return false; }
  try { await mailer.send(m); await ref.update({ sent: true, sentAt: new Date().toISOString() }); console.log('Aktivierungscode: verschickt.'); return true; }
  catch (e) { await ref.update({ err: safe(e) }); console.error(`Aktivierungscode: Fehler – ${safe(e)}`); return false; }
}

export async function run(db, FieldValue, mailer, { force = false, now = viennaNow(), codes = true } = {}) {
  if (force) console.log('Testlauf: E-Mail wird an alle Empfänger geschickt, auch wenn sie heute schon eine bekommen haben.');
  if (!mailer.canSend) console.log('Versand aus (DRY_RUN oder SMTP nicht eingerichtet) – es wird nur gezählt.');

  if (codes) for (const d of (await db.collection('devmail').where('sent', '==', false).get()).docs) await sendCode(d.ref, d.data(), mailer);

  const scopes = (await db.collection('autohaeuser').get()).docs.map(d => ({ pre: `autohaeuser/${d.id}/`, domain: d.data().domain || '' }));
  if (!(await db.doc(`domains/${LEGACY_DOM}`).get()).exists) scopes.push({ pre: '', domain: LEGACY_DOM, legacy: true });

  let no = 0;
  for (const sc of scopes) {
    /* Fehler bei einem Autohaus (z. B. kaputte Daten) darf den Versand der anderen nicht verhindern */
    const label = `[Autohaus ${++no}]`;
    try { await runScope(db, FieldValue, mailer, sc, label, { force, now }); }
    catch (e) { console.error(`${label} übersprungen: ${safe(e)}`); process.exitCode = 1; }
  }
}

async function runScope(db, FieldValue, mailer, sc, label, { force, now }) {
  const ref = db.doc(`${sc.pre}settings/reminders`);
  const rem = (await ref.get()).data() || {};
  let people = due(rem, now, force);
  if (people.length && sc.legacy) people = people.filter(p => String(p.email).trim().toLowerCase().split('@')[1] === sc.domain); // alter Bestand hat keine Mitgliederliste
  if (people.length && !sc.legacy) {
    const members = new Map((await db.collection(`${sc.pre}members`).get()).docs.map(d => [d.id, String(d.data().email || '').toLowerCase()]));
    const bad = people.filter(p => !allowed(p, members, sc.domain));
    people = people.filter(p => allowed(p, members, sc.domain));
    for (const p of bad) await ref.set({ r: { [p.uid]: { err: 'Diese E-Mail-Adresse ist nicht erlaubt. Bitte die eigene Firmenadresse eintragen.' } } }, { merge: true });
    if (bad.length) console.log(`${label} ${bad.length} Eintrag/Einträge mit nicht erlaubter Adresse übersprungen.`);
  }
  const { keep, dup } = dropDuplicates(people);
  people = keep;
  for (const p of dup) await ref.set({ r: { [p.uid]: { last: now.day } } }, { merge: true }); // gilt als erledigt, sonst käme sie eine Stunde später
  console.log(`${label} Wien ${now.day} ${now.hour}:xx – fällige Empfänger: ${people.length}`);
  if (!people.length) { await ref.set({ run: { at: new Date().toISOString(), sent: 0 } }, { merge: true }); return; }

  const [cf, vs, ts] = await Promise.all([
    db.doc(`${sc.pre}settings/cfg`).get(),
    db.collection(`${sc.pre}vehicles`).get(),
    db.collection(`${sc.pre}tasks`).where('status', 'in', ['Offen', 'In Bearbeitung']).get(),
  ]);
  const sites = ((cf.data() || {}).sites || []).filter(Boolean), vehicles = vs.docs.map(d => d.data()), tasks = ts.docs.map(d => d.data());
  if (!sites.length) sites.push('Mondsee');
  let sent = 0;
  for (const p of people) {
    const list = listFor(p, vehicles, tasks, now.day, sites), upd = {};
    if (!list.length && !p.empty) { upd[`r.${p.uid}.last`] = now.day; upd[`r.${p.uid}.lastN`] = 0; await ref.update(upd); console.log(`${label} nichts fällig, keine E-Mail.`); continue; }
    const m = buildMail(p, list, now.day);
    if (!mailer.canSend) { console.log(`${label} Test: E-Mail mit ${m.count} Maßnahme(n) wäre verschickt worden.`); continue; }
    try {
      await mailer.send(m);
      sent++; upd[`r.${p.uid}.last`] = now.day; upd[`r.${p.uid}.lastN`] = m.count; upd[`r.${p.uid}.err`] = FieldValue.delete();
      console.log(`${label} verschickt (${m.count}).`);
    } catch (e) {
      upd[`r.${p.uid}.err`] = safe(e);
      console.error(`${label} Fehler – ${safe(e)}`);
    }
    await ref.update(upd);
  }
  await ref.set({ run: { at: new Date().toISOString(), sent } }, { merge: true });
}

/* Aufruf über GitHub Actions */
async function main() {
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!sa) { console.log('FIREBASE_SERVICE_ACCOUNT ist nicht eingerichtet – nichts zu tun (siehe tools/reminder/README.md).'); return; }
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
  let key; try { key = JSON.parse(sa); } catch { throw new Error('FIREBASE_SERVICE_ACCOUNT ist kein gültiges JSON.'); } // Inhalt nie ausgeben
  initializeApp({ credential: cert(key) });
  await run(getFirestore(), FieldValue, makeMailer(process.env, process.env.DRY_RUN === '1'), { force: process.env.FORCE === '1' });
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error('Abbruch:', safe(e)); process.exit(1); });
