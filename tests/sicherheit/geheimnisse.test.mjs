/* Zugangsdaten dürfen nie im öffentlichen Repository landen. Gibt nur Datei und Art aus, nie den Fund selbst. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ROOT } from './hilfe.mjs';
const ART = { 'Privater Schlüssel': /BEGIN [A-Z ]*PRIVATE KEY-/, 'Dienstkonto': /"private_key"\s*:\s*"/, 'GitHub-Token': /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/, 'AWS-Schlüssel': /AKIA[0-9A-Z]{16}/, 'SMTP-Passwort': /SMTP_PASS\s*[=:]\s*['"]?[a-z]{4} ?[a-z]{4} ?[a-z]{4} ?[a-z]{4}\b/ };
test('Keine Zugangsdaten in den Dateien', () => {
  const files = execFileSync('git', ['-C', ROOT, 'ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(f => f && !/^lib\/|\.(png|woff2?|wasm|gz)$/.test(f)), bad = [];
  for (const f of files) { let t; try { t = readFileSync(ROOT + f, 'utf8'); } catch { continue; } for (const [a, r] of Object.entries(ART)) if (r.test(t)) bad.push(`${f}: ${a}`); }
  assert.deepEqual(bad, []);
});
test('Der einzige Google-Schlüssel ist der öffentliche Web-Schlüssel in index.html', () => {
  const n = execFileSync('git', ['-C', ROOT, 'grep', '-lE', 'AIza[0-9A-Za-z_-]{35}', '--', '.', ':!lib'], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(n, ['index.html']);
});
