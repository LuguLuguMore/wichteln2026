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
   - `pairings.json`
   - `.gitignore`
   - `README.md`
3. **GitHub Pages aktivieren**:
   - Gehe im Repository auf **Settings** → **Pages**.
   - Wähle unter **Build and deployment** → **Source**: `Deploy from a branch`.
   - Wähle Branch `main` (Ordner `/ (root)`) und klicke auf **Save**.
4. Nach ca. 1 Minute ist die Seite unter `https://<dein-benutzername>.github.io/<repo-name>/` erreichbar.

## Neue Auslosung starten
Falls ihr nächstes Jahr neu auslosen wollt, führe einfach im Projektordner aus:

```bash
node generate.mjs
```

Dadurch werden `pairings.json` und `CODES_GEHEIM.txt` neu generiert. Danach `pairings.json` wieder auf GitHub pushen.
