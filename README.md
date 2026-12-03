# Familien-Wichtel App 🎄

Eine einfache, statische Wichtel-Web-App für **GitHub Pages**.

## Warum sind die Namen auf GitHub nicht sichtbar?
Die Datei `pairings.json` enthält die Paarungen **verschlüsselt** (AES-256-GCM mit PBKDF2). Erst wenn jemand seinen persönlichen 6-stelligen Zahlencode auf der Webseite eingibt, wird im Browser genau der passende Eintrag entschlüsselt.

## So veröffentlichst du die App auf GitHub Pages

1. **Codes verteilen**: Öffne lokal die Datei `CODES_GEHEIM.txt` (sie steht in `.gitignore` und wird **nicht** mit auf GitHub hochgeladen) und schicke jeder Person ihren eigenen 6-stelligen Zahlencode.
2. **Auf GitHub hochladen**: Erstelle ein neues GitHub-Repository und lade diese Dateien hoch:
   - `index.html`
   - `style.css`
   - `app.js`
   - `config.js`
   - `data.js`
   - `pairings.json`
   - `.gitignore`
   - `README.md`
3. **GitHub Pages aktivieren**:
   - Gehe im Repository auf **Settings** → **Pages**.
   - Wähle unter **Build and deployment** → **Source**: `Deploy from a branch`.
   - Wähle Branch `main` (Ordner `/ (root)`) und klicke auf **Save**.
4. Nach ca. 1 Minute ist die Seite unter `https://<dein-benutzername>.github.io/<repo-name>/` erreichbar.

## Wunschliste mit Firebase einrichten (kostenlos)

Solange `config.js` leer ist, läuft die Wunschliste im lokalen Demo-Modus (`localStorage`). Damit alle Familienmitglieder ihre Wünsche gegenseitig sehen können, verbinde die App mit einer kostenlosen **Firebase Realtime Database**:

1. Gehe auf [console.firebase.google.com](https://console.firebase.google.com/) und erstelle ein neues Projekt (z. B. `wichteln2026`).
2. Öffne im Menü **Erstellen** → **Realtime Database** → **Datenbank erstellen** (Region z. B. `europe-west1`).
3. Wähle zunächst **Im Testmodus starten** (oder setze unter **Regeln** folgende Regel, damit nur der Pfad `wishes` les- und schreibbar ist):
   ```json
   {
     "rules": {
       "wishes": {
         ".read": true,
         ".write": true
       }
     }
   }
   ```
4. Kopiere die Datenbank-URL (z. B. `https://wichteln2026-default-rtdb.europe-west1.firebasedatabase.app`) und trage sie in `config.js` bei `firebaseDbUrl` ein.
5. `config.js` auf GitHub pushen – fertig!

## Neue Auslosung starten
Falls ihr nächstes Jahr neu auslosen wollt, führe einfach im Projektordner aus:

```bash
node generate.mjs
```

Dadurch werden `pairings.json` und `CODES_GEHEIM.txt` neu generiert. Danach `pairings.json` wieder auf GitHub pushen.
