# D.M.C AI

Dein persönlicher KI-Assistent – Schritt 1: responsive Chat-Web-App mit FastAPI und OpenAI Responses API.

## Lokal starten
Voraussetzungen: Python 3.10+ und ein OpenAI-API-Schlüssel. Die API kann separat kostenpflichtig sein; ein ChatGPT-Abonnement beinhaltet nicht automatisch API-Guthaben. Lass dir beim Einrichten von Konto und Zahlungsdaten von einem Elternteil helfen.

### Windows (PowerShell)
```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# .env bearbeiten: OPENAI_API_KEY eintragen
uvicorn main:app --reload
```

### macOS / Linux
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env bearbeiten: OPENAI_API_KEY eintragen
uvicorn main:app --reload
```
Dann http://127.0.0.1:8000 öffnen.

## Konfiguration
In `.env` kannst du `OPENAI_MODEL` auf ein Modell ändern, das für deinen API-Zugang freigeschaltet ist. Den API-Schlüssel niemals in GitHub hochladen. Die Datei `.env` ist durch `.gitignore` ausgeschlossen.

## Stand
Enthalten: Chat-Oberfläche, mobile Darstellung, Chatverlauf im Browser, FastAPI-Backend, API-Endpunkt und PWA-Grundgerüst.
Noch nicht enthalten: Benutzerkonten, Cloud-Synchronisierung, Datei-Uploads, Sprachfunktionen, Bildgenerierung und Websuche. Für einen öffentlichen Betrieb fehlen außerdem Authentifizierung, Rate-Limits, HTTPS-Konfiguration und eine sichere serverseitige Chat-Datenbank.


## Online bereitstellen (Render)

Die Datei `render.yaml` enthält die Start- und Build-Konfiguration für Render.

1. Öffne [Render](https://render.com/) und melde dich an.
2. Wähle **New** → **Blueprint** und verbinde dein GitHub-Konto.
3. Wähle das Repository `Feuerpheoniy/D.M.C-AI` aus und starte die Bereitstellung.
4. Trage bei den abgefragten Umgebungsvariablen `OPENAI_API_KEY` deinen API-Schlüssel und bei `OPENAI_MODEL` ein Modell ein, das für deinen API-Zugang verfügbar ist.
5. Warte, bis Render den Dienst bereitgestellt hat. Öffne anschließend die angezeigte Website-Adresse. Der Test-Endpunkt lautet `/api/health`.

**Wichtig:** Den API-Schlüssel nur in den Environment-Variablen des Hosting-Anbieters hinterlegen, niemals in einer GitHub-Datei. OpenAI-API-Nutzung und Hosting können Kosten verursachen; kläre Konto und mögliche Zahlungen mit einem Elternteil. Ein erfolgreicher GitHub-Commit bedeutet noch nicht, dass die App bereits online läuft.
