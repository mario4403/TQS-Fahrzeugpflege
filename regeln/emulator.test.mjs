/* Prüft die Regeln mit dem echten Firestore-Emulator von Google (braucht Java). Start: npm test in diesem Ordner. */
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, collection, query, where, limit, getDoc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { WER, DATEN, FAELLE } from './szenarien.mjs';
let env;
const fill = () => env.withSecurityRulesDisabled(async c => { for (const [p, d] of Object.entries(DATEN)) await setDoc(doc(c.firestore(), p), d); });
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-fahrzeugpflege', firestore: { rules: readFileSync(new URL(process.env.REGELN || 'firestore.vorschlag.rules', import.meta.url), 'utf8') } }); });
after(() => env.cleanup());
for (const [name, wer, op, pfad, daten, erlaubt] of FAELLE) test(`${erlaubt ? 'erlaubt' : 'verboten'}: ${name}`, async () => {
  await env.clearFirestore(); await fill();
  const w = WER[wer], db = (w ? env.authenticatedContext(w.uid, w.token) : env.unauthenticatedContext()).firestore(), r = doc(db, pfad), col = collection(db, pfad.split('/').slice(0, -1).join('/'));
  const p = op === 'get' ? getDoc(r) : op === 'list' ? getDocs(pfad.startsWith('invites/') ? query(col, where('tid', '==', DATEN[pfad].tid)) : query(col, limit(5))) : op === 'delete' ? deleteDoc(r) : setDoc(r, daten);
  await (erlaubt ? assertSucceeds(p) : assertFails(p));
});
