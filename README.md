# D.M.C AI

D.M.C AI ist eine responsive Chat-Web-App. Die Online-Version verwendet **Cloudflare Workers** für das Backend und **Cloudflare Workers AI** für KI-Antworten.

## Online-Bereitstellung mit Cloudflare

Das Projekt ist für Cloudflare Workers Builds eingerichtet:

- Worker-Einstiegspunkt: `src/index.js`
- Wrangler-Konfiguration: `wrangler.jsonc`
- Website-Dateien: `static/`
- KI-Bindung: `AI` (Workers AI)
- Statische Dateien: `ASSETS`

Verbinde dieses GitHub-Repository in Cloudflare Workers Builds und verwende als Deploy-Befehl:

```bash
npx wrangler deploy
```

Die Wrangler-Konfiguration bindet Workers AI automatisch als `env.AI` ein. Nach dem Deployment ist der Funktionstest unter `/api/health` erreichbar.

## KI-Nutzung und Kosten

Die Online-Version verwendet das Modell `@cf/meta/llama-3.1-8b-instruct` über Cloudflare Workers AI. Cloudflare nennt für den Free-Plan ein tägliches kostenloses Kontingent von 10.000 Neurons. Wenn das Kontingent aufgebraucht ist, schlagen weitere KI-Anfragen bis zum täglichen Reset fehl; ein Upgrade ist dafür nicht automatisch erforderlich. Prüfe die aktuellen Bedingungen und die Verbrauchsanzeige in deinem Cloudflare-Dashboard.

## Lokaler Entwicklungsmodus (optional)

`main.py` ist ein separates FastAPI-Backend für lokale Tests mit der OpenAI API. Dafür werden Python 3.10+ und ein OpenAI-API-Schlüssel benötigt. Die API-Nutzung kann kostenpflichtig sein und ist unabhängig von einem ChatGPT-Abonnement.

Windows (PowerShell):

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# .env bearbeiten und OPENAI_API_KEY eintragen
uvicorn main:app --reload
```

macOS / Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env bearbeiten und OPENAI_API_KEY eintragen
uvicorn main:app --reload
```

Dann http://127.0.0.1:8000 öffnen.

## Sicherheit und Projektstatus

- Keine API-Schlüssel in GitHub-Dateien speichern.
- Die Online-Workers-AI-Version benötigt keinen OpenAI-API-Schlüssel.
- Der Chatverlauf wird derzeit nur im lokalen Browser gespeichert.
- Benutzerkonten, Cloud-Synchronisierung, Datei-Uploads, Sprachfunktionen, Bildgenerierung und Websuche sind noch nicht implementiert.
- Vor einer öffentlichen Freigabe sollten Authentifizierung, Missbrauchsschutz und Datenschutz weiter ausgebaut werden.
