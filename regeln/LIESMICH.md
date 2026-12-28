# Firestore-Regeln: Vorschlag und Tests

Die Regeln sind der **einzige echte Zugriffsschutz** der App. Der Vorschlag wurde aus allen Datenbankzugriffen der App abgeleitet, **ohne die aktuell veröffentlichten Regeln zu kennen**.

1. Aktuelle Regeln sichern: Firebase-Konsole → Firestore → Regeln → Text kopieren und als `firestore.aktuell.rules` in diesen Ordner legen.
2. Aktuelle Regeln testen: `npm ci`, dann `REGELN=firestore.aktuell.rules npm test` (Java nötig). Jeder Fehler bei „verboten: …“ ist eine offene Lücke.
3. Vorschlag testen: `npm test`. Erst wenn alles besteht, in der Konsole übernehmen.
4. Danach mit einem Testkonto prüfen: anmelden, Fahrzeug anlegen, Maßnahme erledigen, Notiz, Erinnerung ein- und ausschalten, Mitarbeiter hinzufügen, neues Konto registrieren.
5. Geht etwas nicht: gesicherte Regeln wieder einfügen und veröffentlichen.

Bestehende Datensätze mit ungewöhnlichen Werten (z. B. Maßnahme ohne Status) ließen sich mit dem Vorschlag nicht mehr ändern, nur löschen. Darauf in Schritt 4 achten.
