# D.M.C AI – Mehrsprachiger KI-Assistent

**D.M.C AI** ist ein KI-Assistent, den du direkt im Webbrowser nutzen kannst. Stelle Fragen, lass dir Themen erklären, entwickle Ideen und erhalte Unterstützung beim Lernen und Programmieren.

**Online-Version:** https://d-m-c-ai.dmcai.workers.dev/

## Funktionen

- KI-Chat mit Cloudflare Workers AI und dem Modell `@cf/zai-org/glm-4.7-flash`
- Mehrsprachige Benutzeroberfläche mit Sprachwahl in den Einstellungen
- Sprachdiktion: Audioaufnahmen werden transkribiert; der erkannte Text kann vor dem Senden bearbeitet werden
- Integrierte Websuche für passende Fragen zu aktuellen Informationen (setzt einen konfigurierten Exa-API-Schlüssel voraus)
- Benutzerkonten mit E-Mail/Passwort; Google-Anmeldung, wenn OAuth eingerichtet ist
- Optionale konto-gebundene Erinnerungen für angemeldete Nutzer
- Lokale Speicherung des Chatverlaufs im Browser
- Dunkles und helles Farbschema sowie responsive Darstellung für Mobilgeräte und Desktop

D.M.C AI ist kostenlos zugänglich. Die tatsächliche Nutzung kann durch verfügbare kostenlose Kontingente und technische Limits der eingesetzten Dienste begrenzt sein.

## Technischer Aufbau

- **Backend:** Cloudflare Workers
- **KI:** Cloudflare Workers AI, Bindung `AI`
- **Frontend:** statische Dateien im Ordner `static/`
- **Konfiguration:** `wrangler.jsonc`
- **Worker-Einstiegspunkt:** `src/index.js`
- **Datenbank:** Cloudflare D1 für kontobezogene Daten
- **Sprachtranskription:** Cloudflare Workers AI

## Bereitstellung mit Cloudflare

1. Verbinde dieses GitHub-Repository mit Cloudflare Workers Builds.
2. Verwende als Build-/Deploy-Befehl:

   ```bash
   npx wrangler deploy
   ```

3. Prüfe nach dem Deployment den Health-Endpunkt unter `/api/health`.
4. Hinterlege erforderliche Bindings und Secrets im Cloudflare-Dashboard. Für die optionale Websuche wird ein Exa-API-Schlüssel benötigt. Für die Google-Anmeldung müssen die OAuth-Zugangsdaten eingerichtet sein.

Die Online-Version benötigt keinen OpenAI-API-Schlüssel.

## Lokaler Entwicklungsmodus (optional)

`main.py` ist ein separates FastAPI-Backend für lokale Tests mit der OpenAI API. Dafür werden Python 3.10+ und ein OpenAI-API-Schlüssel benötigt. Die API-Nutzung kann kostenpflichtig sein und ist unabhängig von einem ChatGPT-Abonnement.

Windows (PowerShell):

```powershell
py -m venv .venv
.venv\\Scripts\\Activate.ps1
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

## Datenschutz und Sicherheit

- API-Schlüssel und Secrets gehören in die Cloudflare-Umgebungsvariablen, nicht in öffentliche GitHub-Dateien.
- Der Chatverlauf wird lokal im Browser gespeichert, sofern die Speicherung aktiviert ist.
- Konto-Erinnerungen sind kontogebunden und können in den Einstellungen verwaltet und gelöscht werden.
- Prüfe vor dem öffentlichen Betrieb Authentifizierung, Rate-Limits, Datenschutzinformationen und die aktuellen Nutzungsbedingungen der verwendeten Dienste.
