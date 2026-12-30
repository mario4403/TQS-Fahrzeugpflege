/* Prüft die Regeln mit dem echten Firestore-Emulator von Google (braucht Java). Start: npm test in diesem Ordner. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, collection, query, where, limit, getDoc, getDocs, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { WER, DATEN, FAELLE, DEV_TEST } from './szenarien.mjs';
/* Der Entwickler steht in den Regeln nur als Hash. Für den Test wird er durch den Hash der Testadresse ersetzt. */
const HASH = /[0-9a-f]{64}/g, quelle = readFileSync(new URL(process.env.REGELN || 'firestore.vorschlag.rules', import.meta.url), 'utf8');
const regeln = quelle.replace(HASH, createHash('sha256').update(DEV_TEST).digest('hex'));
let env;
const fill = () => env.withSecurityRulesDisabled(async c => { for (const [p, d] of Object.entries(DATEN)) await setDoc(doc(c.firestore(), p), d); });
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-fahrzeugpflege', firestore: { rules: regeln } }); });
after(() => env.cleanup());
for (const [name, wer, op, pfad, daten, erlaubt] of FAELLE) test(`${erlaubt ? 'erlaubt' : 'verboten'}: ${name}`, async () => {
  await env.clearFirestore(); await fill();
  const w = WER[wer], db = (w ? env.authenticatedContext(w.uid, w.token) : env.unauthenticatedContext()).firestore(), r = doc(db, pfad), col = collection(db, pfad.split('/').slice(0, -1).join('/'));
  const p = op === 'get' ? getDoc(r) : op === 'list' ? getDocs(pfad.startsWith('invites/') ? query(col, where('tid', '==', DATEN[pfad].tid)) : query(col, limit(5))) : op === 'delete' ? deleteDoc(r) : setDoc(r, daten);
  await (erlaubt ? assertSucceeds(p) : assertFails(p));
});
test('erlaubt: großer Import in einem Schreibvorgang (Fahrzeug, 400 Maßnahmen, Historie)', async () => {
  await env.clearFirestore(); await fill();
  const db = env.authenticatedContext(WER.anna.uid, WER.anna.token).firestore(), b = writeBatch(db), T = 'autohaeuser/a';
  b.set(doc(db, T + '/vehicles/IMP1'), { fin: 'IMP1', brand: 'VW', model: 'Golf', deliv: '2026-12-01' });
  for (let i = 0; i < 400; i++) b.set(doc(db, `${T}/tasks/imp-${i}`), { fin: 'IMP1', due: '2027-01-01', status: 'Offen', title: 'Laden', note: '', who: '', done: '' });
  b.set(doc(db, T + '/log/imp'), { fin: 'IMP1', text: 'Import', by: 'Anna', at: '2026' });
  await assertSucceeds(b.commit());
});
test('erlaubt: 200 Maßnahmen in einem Paket erledigen (samt Historie) und Abfragen je Fahrzeug', async () => {
  await env.clearFirestore(); await fill(); const T = 'autohaeuser/a';
  await env.withSecurityRulesDisabled(async c => { const b = writeBatch(c.firestore()); for (let i = 0; i < 200; i++) b.set(doc(c.firestore(), `${T}/tasks/p-${i}`), { fin: 'P1', due: '2026-12-01', status: 'Offen', title: 'Laden' }); await b.commit(); });
  const db = env.authenticatedContext(WER.anna.uid, WER.anna.token).firestore(), b = writeBatch(db);
  for (let i = 0; i < 200; i++) { b.update(doc(db, `${T}/tasks/p-${i}`), { status: 'Erledigt', done: '2026-12-30', who: 'Anna' }); b.set(doc(collection(db, T + '/log')), { fin: 'P1', text: 'Erledigt', by: 'Anna', at: '2026' }); }
  await assertSucceeds(b.commit());
  for (const c of ['tasks', 'log']) { const s = await assertSucceeds(getDocs(query(collection(db, `${T}/${c}`), where('fin', '==', 'P1')))); assert.equal(s.size, 200); }
});
test('App und Regeln nennen denselben Entwickler-Hash', () => {
  const h = new Set(quelle.match(HASH) || []); if (!h.size) return; // Regeln mit Adresse im Klartext (nur lokal)
  const app = readFileSync(new URL('../js/konto.js', import.meta.url), 'utf8');
  assert.ok([...h].every(x => app.includes(x)));
});
