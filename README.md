# Preistracker

Statische Web-App ohne Anmeldung und ohne Build-Schritt. Sie zeigt Preise, Verläufe und Vergleiche aus den Dateien in `daten/`.

- `daten/kategorien.json` listet die Kategorien. Ab der zweiten erscheint oben eine Auswahl.
- `daten/<kategorie>.json` enthält Modelle, Preise, Favorit, Preisgrenzen und die Merkmale, die verglichen werden.
- Neue Preise eintragen: `node werkzeug/eintragen.mjs saugroboter 2026-12-29 neu.json`. Ohne neue Preise die Datei weglassen, dann ändert sich nur das Prüfdatum.
- Daten prüfen: `node werkzeug/eintragen.mjs`
- Lokal ansehen: `npx http-server .`

Diese Dateien sind öffentlich. Keine persönlichen Angaben eintragen.

Schrift: Hanken Grotesk, SIL Open Font License, siehe `schrift/LICENSE`.
