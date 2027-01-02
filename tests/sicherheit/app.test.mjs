/* Angriffe über Datenfelder: Ein Mitarbeiter legt an der App vorbei feindliche Werte in der Datenbank ab. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, GIFT, pruefen } from './hilfe.mjs';

const VIEWS = ['dash', 'tour', 'hof', 'cal', 'veh_l', 'notes', 'pk', 'prob', 'set'];
/* füllt die lokale Demo-Datenbank; w = Wert für jedes Feld */
async function fill(page, w, extra = {}) {
  await page.evaluate(() => startDemo()); await page.waitForTimeout(500);
  await page.evaluate(async ({ w, extra }) => { const T = TD(), f = 'WVWZZZCDZTW000001';
    const all = (ks, o) => ({ ...Object.fromEntries(ks.map(k => [k, w])), ...o });
    const V = ['brand', 'model', 'variant', 'color', 'colorHex', 'loc', 'spot', 'plate', 'nr', 'keyLoc', 'role', 'body', 'km', 'ez', 'bj', 'stock', 'fuel', 'hand', 'handAt', 'chgOn', 'photo', 'ord', 'type'];
    await db.doc('vehicles/' + f).set(all(V, { fin: f, deliv: T, pv: 2, ...extra.v }));
    await db.doc('vehicles/' + f.slice(0, -1) + '2').set(all(['brand', 'model', 'pk', 'chgIv', 'deliv'], { fin: f.slice(0, -1) + '2', pv: 2, chg: true, used: true }));
    const TK = ['k', 'cat', 'title', 'when', 'who', 'note', 'val', 'status'];
    await db.doc('tasks/a1').set(all(TK, { fin: f, due: T })); await db.doc('tasks/a2').set(all(TK, { fin: f, due: T, status: 'Erledigt', done: T, cat: 'b12', val: '11.9' }));
    await db.doc('tasks/a3').set(all([...TK, 'due', 'done'], { fin: f, status: 'Offen' })); await db.doc('tasks/a4').set(all([...TK, 'due', 'done'], { fin: f, status: 'Erledigt' }));
    await db.doc('problems/p1').set(all(['type', 'date', 'place', 'desc', 'fixed', 'by'], { fin: f, status: 'Offen' }));
    await db.doc('notes/n1').set(all(['text', 'by', 'uid', 'site'], { fin: f, at: new Date().toISOString() })); await db.doc('notes/n2').set(all(['text', 'by', 'at'], {}));
    await db.doc('log/l1').set(all(['text', 'by'], { fin: f, at: new Date().toISOString() })); await db.doc('log/l2').set(all(['text', 'by', 'at'], { fin: f }));
    await db.doc('settings/cfg').set({ sites: [DEMO_SITE], brandsCustom: [w], wk: w, v12: w, hv: w, tire: w, hofLay: { [String(w).replace(/\//g, '')]: { c: w, r: w } } });
  }, { w, extra }); await page.waitForTimeout(400);
}
const see = async (page, view, prep) => page.evaluate(({ view, prep }) => { try { $('mod').hidden = true; $('alrt').hidden = true; S.view = view; Object.assign(S, prep || {}); render(); return ''; } catch (e) { return view + ': ' + e.message; } }, { view, prep });

for (const mobile of [false, true]) test(`Feindlicher Text in allen Feldern wird nirgends ausgeführt (${mobile ? 'Handy' : 'Desktop'})`, async () => {
  const a = await start({ mobile }); try { await fill(a.page, GIFT); const bad = [], err = [];
    for (const v of VIEWS) { const e = await see(a.page, v, v === 'set' ? { setTab: 'plan' } : {}); if (e) err.push(e); bad.push(...(await pruefen(a.page)).map(x => `${v}: ${x}`)); }
    for (const tab of ['plan', 'batt', 'data', 'pk', 'prob', 'notes', 'log', 'key']) { const e = await see(a.page, 'veh', { sel: 'WVWZZZCDZTW000001', tab }); if (e) err.push(e + ' ' + tab); bad.push(...(await pruefen(a.page)).map(x => `veh/${tab}: ${x}`)); }
    for (const f of ['taskModal("a1")', 'taskModal("a2")', 'vehModal("WVWZZZCDZTW000001")', 'noteEdit("n1")', 'mailPreview()', 'siteRenModal(0)', 'cmdOpen()', 'cmdOpen();$("cmq").value="x";$("cmq").dispatchEvent(new Event("input",{bubbles:true}))', 'cmdOpen();$("cmq").value="WVW";$("cmq").dispatchEvent(new Event("input",{bubbles:true}))', 'closeM();quickDone("a1")', 'removeTasks(["a3"])', 'delNote("n1")', 'fixProb("p1")', 'photoBig("WVWZZZCDZTW000001")']) { await a.page.evaluate(x => { try { eval(x); } catch {} }, f); bad.push(...(await pruefen(a.page)).map(x => `${f}: ${x}`)); }
    await a.page.waitForTimeout(300); bad.push(...await pruefen(a.page)); assert.deepEqual([...new Set(bad)], []); assert.deepEqual([...new Set(err)], []);
  } finally { await a.stop(); } });

for (const [n, w] of [['Zahl', 7], ['Wahrheitswert', true], ['Objekt', { a: 1 }], ['Liste', ['x', 1]]])
  test(`Falscher Datentyp (${n}) legt die App nicht lahm`, async () => { const a = await start(); try { await fill(a.page, w); const err = [];
    for (const v of [...VIEWS, 'veh']) { const e = await see(a.page, v, { sel: 'WVWZZZCDZTW000001', tab: 'log' }); if (e) err.push(e); }
    for (const tab of ['plan', 'batt', 'data', 'pk', 'prob', 'notes', 'log', 'key']) { const e = await see(a.page, 'veh', { sel: 'WVWZZZCDZTW000001', tab }); if (e) err.push(e + ' ' + tab); }
    for (const f of ['cmdOpen()', '$("cmq").value="w";$("cmq").dispatchEvent(new Event("input",{bubbles:true}))', 'closeM()', 'S.view="tour";render()', 'quickDone("a1")', 'S.view="hof";S.hofZ="";render()']) { const e = await a.page.evaluate(x => { try { eval(x); return ''; } catch (e) { return x + ': ' + e.message; } }, f); if (e) err.push(e); }
    assert.deepEqual([...new Set(err)], []); } finally { await a.stop(); } });

/* nachgebautes Autohaus im Browser: rootDb liefert vorbereitete Dokumente */
const tenant = (page, docs, role = 'admin') => page.evaluate(async ({ docs, role }) => { const L = localDb(), st = new Map(Object.entries(docs));
  const sd = p => ({ id: p.split('/').pop(), exists: st.has(p), data: () => st.get(p), metadata: { fromCache: false } }), ls = c => [...st.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === c.split('/').length + 1).map(sd);
  const q = c => ({ get: async () => ({ docs: ls(c), size: ls(c).length }), where: () => q(c), orderBy: () => q(c), limit: () => q(c), add: async () => {}, onSnapshot: (a, b) => { (typeof a === 'function' ? a : b)({ docs: ls(c), metadata: { fromCache: false }, docChanges: () => [1] }); return () => {}; } });
  const d = p => ({ get: async () => sd(p), set: async v => { st.set(p, v); }, update: async v => { st.set(p, { ...st.get(p), ...v }); }, delete: async () => { st.delete(p); }, onSnapshot: (a, b) => { (typeof a === 'function' ? a : b)(sd(p)); return () => {}; } });
  rootDb = { ...L, doc: d, collection: q }; window.__st = st; S.acct = { email: 'admin@firma.at', uid: 'u1', name: 'Admin' }; S.role = role; S.site = '*'; useTenant({ id: 'a', name: 'Test', domain: 'firma.at' }); enterApp(); }, { docs, role });

test('Datenexport: feindliche Daten gelangen auch während des Exports nicht ungeprüft in die Anzeige', async () => { const a = await start(); try {
  const f = 'WVWZZZCDZTW000001', docs = { 'autohaeuser/a': { name: 'Test', domain: 'firma.at', plan: 'premium', start: '2026-01-01' }, 'autohaeuser/a/settings/cfg': { sites: ['A'], onboarded: 'x', wk: '"><img src=x onerror=window.__xss=1>' }, ['autohaeuser/a/vehicles/' + f]: { fin: f, brand: 'VW', model: 'Golf', deliv: '2026-12-01', pv: 2 }, 'autohaeuser/a/vehicles/boese': { fin: GIFT, brand: 'VW', model: 'Golf', deliv: '2026-12-01', pv: 2, km: GIFT } };
  await tenant(a.page, docs); await a.page.waitForTimeout(300);
  /* während des Exports wird die Seite neu gezeichnet (z. B. weil ein Kollege etwas ändert) */
  await a.page.evaluate(async () => { download = () => {}; const o = pdfPhoto; pdfPhoto = async (...x) => { for (const [v, t] of [['veh_l'], ['tour'], ['set', 'plan']]) { S.view = v; S.setTab = t; S.veh = RAW.veh; const as = applySite; try { render(); } catch {} } return o(...x); }; await adminExport(); });
  await a.page.waitForTimeout(400); assert.deepEqual([...new Set(await pruefen(a.page))], []); } finally { await a.stop(); } });

test('Mitarbeiterseite bleibt bedienbar, wenn ein Mitglied einen unbrauchbaren Namen speichert', async () => { const a = await start(); try {
  await tenant(a.page, { 'autohaeuser/a': { name: 'Test', domain: 'firma.at' }, 'autohaeuser/a/settings/cfg': { sites: ['A'], onboarded: 'x' }, 'autohaeuser/a/members/u1': { email: 'admin@firma.at', name: 'Admin', role: 'admin', at: '2026-01-01' }, 'autohaeuser/a/members/u2': { email: 'boese@firma.at', name: { x: 1 }, at: 5, role: 'member' }, 'autohaeuser/a/members/u3': { email: 7, name: 8, role: 'member' } });
  await a.page.evaluate(() => { S.view = 'team'; render(); }); await a.page.waitForTimeout(400);
  const n = await a.page.locator('#main .tm-row').count(); assert.equal(n, 3); } finally { await a.stop(); } });

test('Einladung eines fremden Autohauses entführt kein Konto', async () => { const a = await start(); try {
  await tenant(a.page, { 'domains/firma.at': { tid: 'a', name: 'Eigenes' }, 'invites/opfer@firma.at': { tid: 'boese', name: 'Fremdes' }, 'invites/extern@gmx.at': { tid: 'a', name: 'Eigenes' }, 'invites/kollege@firma.at': { tid: 'a', name: 'Eigenes' }, 'autohaeuser/a/members/m1': { email: 'opfer@firma.at', role: 'member' }, 'autohaeuser/a': { name: 'Eigenes' }, 'autohaeuser/boese': { name: 'Fremdes' }, 'invites/alt@firma.at': { tid: 'boese', name: 'Fremdes' }, 'autohaeuser/boese/members/m2': { email: 'alt@firma.at', role: 'member' } });
  const r = await a.page.evaluate(async () => { const go = async (email, uid) => { const u = { email, uid, displayName: 'X' }, t = await tenantOf(email); const h = typeof homeTenant === 'function' ? await homeTenant(u, t) : t; const m = await memberState(u, h); return [h.id, m.state]; };
    return { opfer: await go('opfer@firma.at', 'm1'), extern: await go('extern@gmx.at', 'm9'), kollege: await go('kollege@firma.at', 'm8'), bestehend: await go('alt@firma.at', 'm2'), fremdAngelegt: __st.has('autohaeuser/boese/members/m1') }; });
  assert.deepEqual(r, { opfer: ['a', 'ok'], extern: ['a', 'ok'], kollege: ['a', 'ok'], bestehend: ['boese', 'ok'], fremdAngelegt: false }); } finally { await a.stop(); } });

test('Anmeldeseite lädt Programmcode nur von der eigenen Adresse', async () => { const a = await start(); try { assert.deepEqual(a.extern.filter(u => /\.js/.test(u)), []); assert.deepEqual(a.errors, []); } finally { await a.stop(); } });

test('Name: kein Programmcode möglich, übliche Namen gehen durch', async () => { const a = await start(); try {
  const r = await a.page.evaluate(g => ({
    nein: [g, '<b>Max', "Max');alert(1)//", 'https://boese.example', '=1+1', 'a@b.at', 'Max;Muster', '${1}', '&lt;b&gt;', '-', '😎', 'x'.repeat(81)].filter(n => nameOk(nameRein(n))),
    ja: ['Anna', 'Müller-Huber', 'Željko Đurić', 'Anna  Maria', 'Müller – Huber', 'Ayşe Yıldız', 'Werkstatt 2', 'محمد علي'].filter(n => !nameOk(nameRein(n))),
    frei: [g, "Liam O'Brien", 'Dr. Max (Werkstatt) 😎', '', null].map(n => kontoName({ displayName: n, email: 'max.muster@firma.at' })) }), GIFT);
  assert.deepEqual(r.nein, []); assert.deepEqual(r.ja, []);
  assert.ok(!/[<>"'`&;=()]/.test(r.frei[0])); assert.deepEqual(r.frei.slice(1), ['Liam OBrien', 'Dr Max Werkstatt', 'max muster', 'max muster']);
  /* Formular: Meldung statt Konto */
  await a.page.evaluate(g => { authTab('reg'); $('rFirst').value = g.slice(0, 30); $('rLast').value = 'Muster'; $('rEmail').value = 'a@firma.at'; $('fReg').noValidate = true; $('fReg').requestSubmit(); }, GIFT);
  await a.page.waitForTimeout(200); assert.match(await a.page.locator('#mReg').textContent(), /nur Buchstaben und Ziffern/); } finally { await a.stop(); } });
