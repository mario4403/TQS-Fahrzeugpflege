/* Fahrzeugpflege – Firebase-Funktionen (erst nutzbar mit dem Firebase-Tarif „Blaze“)
   Ersetzen den GitHub-Actions-Lauf (.github/workflows/erinnerungen.yml):
   - erinnerungen:      stündlich die Erinnerungs-E-Mails aller Autohäuser
   - aktivierungscode:  sobald in der Kundenübersicht ein Autohaus angelegt oder ein neuer Code erzeugt wird,
                        geht der Code sofort per E-Mail an den Entwickler
   send.mjs ist eine Kopie von tools/reminder/send.mjs (gleiche Logik wie bisher).
   Anleitung: BLAZE_UMSTELLUNG.txt */
import { setGlobalOptions } from 'firebase-functions/v2';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { run, sendCode, makeMailer } from './send.mjs';

// Region: muss zum Standort der Firestore-Datenbank passen (Firebase-Konsole → Firestore → Standort).
// eur3 oder europe-west… → 'europe-west1' passt. Bei einem anderen Standort hier dessen Region eintragen.
setGlobalOptions({ region: 'europe-west1', maxInstances: 2 });

initializeApp();
const SMTP_USER = defineSecret('SMTP_USER');   // Gmail-Adresse (Absender)
const SMTP_PASS = defineSecret('SMTP_PASS');   // Gmail-App-Passwort
const mailer = () => makeMailer({ ...process.env, SMTP_USER: SMTP_USER.value(), SMTP_PASS: SMTP_PASS.value() });

export const erinnerungen = onSchedule(
  { schedule: '7 * * * *', timeZone: 'Europe/Vienna', secrets: [SMTP_USER, SMTP_PASS], timeoutSeconds: 300 },
  async () => { await run(getFirestore(), FieldValue, mailer(), { codes: false }); },
);

export const aktivierungscode = onDocumentWritten(
  { document: 'devmail/{id}', secrets: [SMTP_USER, SMTP_PASS] },
  async event => {
    const after = event.data && event.data.after;
    if (!after || !after.exists) return;
    const d = after.data();
    if (d.sent) return;
    await sendCode(after.ref, d, mailer());
  },
);
