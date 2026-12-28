/* Angriffe auf den E-Mail-Versand (tools/reminder/send.mjs) mit einer nachgebauten Datenbank – es wird nichts verschickt. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run, due } from '../../tools/reminder/send.mjs';

const DEL = Symbol('delete');
function fakeDb(init) {
  const st = new Map(Object.entries(structuredClone(init)));
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(o[k] || {}, b[k]) : b[k]; return o; };
  const snap = p => ({ id: p.split('/').pop(), exists: st.has(p), data: () => structuredClone(st.get(p)), ref: doc(p) });
  const doc = p => ({ get: async () => snap(p), set: async (d, o) => { st.set(p, o?.merge ? merge(st.get(p) || {}, d) : d); },
    update: async d => { const o = structuredClone(st.get(p)); for (const [k, v] of Object.entries(d)) { const ks = k.split('.'); let t = o; for (const x of ks.slice(0, -1)) t = t[x] ??= {}; if (v === DEL) delete t[ks.at(-1)]; else t[ks.at(-1)] = v; } st.set(p, o); } });
  const list = c => [...st.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === c.split('/').length + 1);
  const q = (c, f = () => true) => ({ get: async () => ({ docs: list(c).map(snap).filter(d => f(d.data())) }), where: (k, op, v) => q(c, x => op === 'in' ? v.includes(x[k]) : x[k] === v) });
  return { doc, collection: q, st };
}
const base = r => ({
  'domains/autohaus-reiser.at': { tid: 'a' },
  'autohaeuser/a': { domain: 'firma.at' },
  'autohaeuser/a/members/u1': { email: 'boese@firma.at' },
  'autohaeuser/a/members/u2': { email: 'opfer@firma.at' },
  'autohaeuser/a/vehicles/F1': { fin: 'F1', brand: 'VW', model: 'Golf' },
  'autohaeuser/a/tasks/t1': { fin: 'F1', title: 'Laden', due: '2026-01-01', status: 'Offen' },
  'autohaeuser/a/settings/reminders': { r },
});
const mailer = () => { const sent = []; return { sent, canSend: true, send: async m => { sent.push(m); } }; };
const silent = async f => { const l = console.log, e = console.error; console.log = console.error = () => {}; try { return await f(); } finally { console.log = l; console.error = e; } };
const go = (db, m, hour = 8) => silent(() => run(db, { delete: () => DEL }, m, { now: { day: '2026-12-28', hour } }));

test('Normalfall: jede Person bekommt genau eine E-Mail pro Tag', async () => {
  const db = fakeDb(base({ u1: { on: true, email: 'boese@firma.at' }, u2: { on: true, email: 'opfer@firma.at' } })), m = mailer();
  await go(db, m); await go(db, m, 9); await go(db, m, 10);
  assert.deepEqual(m.sent.map(x => x.to).sort(), ['boese@firma.at', 'opfer@firma.at']);
});
test('Angriff: gefälschte Benutzer-ID im Eintrag darf die Tagesgrenze nicht aushebeln', async () => {
  const r = {}; for (let i = 0; i < 50; i++) r['x' + i] = { on: true, email: 'opfer@firma.at', uid: 'u2' };
  const db = fakeDb(base(r)), m = mailer();
  await go(db, m); await go(db, m, 9);
  assert.equal(m.sent.length, 0);
  assert.equal(due({ r: { echt: { on: true, email: 'a@b.at', uid: 'falsch' } } }, { day: '2026-12-28', hour: 8 })[0].uid, 'echt');
});
test('Gemeinsames Postfach für zwei Standorte bekommt weiterhin beide E-Mails', async () => {
  const db = fakeDb(base({ u1: { on: true, email: 'pflege@firma.at', site: 'A', empty: true }, u2: { on: true, email: 'pflege@firma.at', site: 'B', empty: true } })), m = mailer();
  await go(db, m);
  assert.equal(m.sent.length, 2);
});
test('Angriff: mehrere Einträge auf dieselbe Adresse ergeben am ganzen Tag höchstens eine E-Mail', async () => {
  const db = fakeDb(base({ u1: { on: true, email: 'opfer@firma.at' }, u2: { on: true, email: 'opfer@firma.at' } })), m = mailer();
  for (const h of [8, 9, 10]) await go(db, m, h);
  assert.equal(m.sent.length, 1);
});
test('Angriff: fremde Empfänger werden abgelehnt', async () => {
  const db = fakeDb(base({ u1: { on: true, email: 'fremd@example.com' } })), m = mailer();
  await go(db, m);
  assert.equal(m.sent.length, 0);
});
test('Angriff: alter Bestand ohne Mitgliederliste verschickt nur an die Firmendomain', async () => {
  const d = { 'settings/reminders': { r: { x: { on: true, email: 'fremd@example.com', empty: true }, y: { on: true, email: 'kollege@autohaus-reiser.at', empty: true } } } };
  const db = fakeDb(d), m = mailer();
  await go(db, m);
  assert.deepEqual(m.sent.map(x => x.to), ['kollege@autohaus-reiser.at']);
});
test('Angriff: Auftrag für Code-E-Mail an fremde Adresse wird nicht verschickt', async () => {
  const db = fakeDb({ ...base({}), 'devmail/x': { to: 'fremd@example.com', name: 'Klick hier http://boese.example', domain: 'x', code: 'ABC234', sent: false } }), m = mailer();
  await go(db, m);
  assert.equal(m.sent.length, 0);
});
test('Angriff: Anrede in der E-Mail enthält keine Adresse oder Markup', async () => {
  const db = fakeDb(base({ u2: { on: true, email: 'opfer@firma.at', name: 'https://boese.example/<b>x</b>' } })), m = mailer();
  await go(db, m);
  assert.equal(m.sent.length, 1);
  assert.doesNotMatch(m.sent[0].text.split('\n')[0], /[:/<>.]/);
});
test('Beide Kopien des Versandskripts sind gleich', () => {
  const f = p => readFileSync(new URL(p, import.meta.url), 'utf8');
  assert.equal(f('../../functions/send.mjs'), f('../../tools/reminder/send.mjs'));
});
