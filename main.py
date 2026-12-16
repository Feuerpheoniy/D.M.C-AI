import os
from typing import Literal
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from openai import OpenAI
from pydantic import BaseModel, Field

load_dotenv()
app = FastAPI(title="D.M.C AI", version="0.1.0")
app.mount("/static", StaticFiles(directory="static"), name="static")
SYSTEM = """Du bist D.M.C AI, ein hilfreicher, freundlicher und genauer KI-Assistent. Antworte standardmäßig auf Deutsch. Erkläre verständlich, strukturiert und ehrlich. Erfinde keine Fakten oder Quellen. Weise bei Unsicherheit darauf hin und beachte Sicherheit und Privatsphäre."""

class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12000)

class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=30)

@app.get("/")
def home():
    return FileResponse("static/index.html")

@app.get("/api/health")
def health():
    return {"ok": True, "app": "D.M.C AI"}

@app.post("/api/chat")
def chat(payload: ChatRequest):
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise HTTPException(503, "API-Schlüssel fehlt. Bitte OPENAI_API_KEY in .env eintragen.")
    try:
        client = OpenAI(api_key=key)
        result = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-6"),
            instructions=SYSTEM,
            input=[{"role": m.role, "content": m.content} for m in payload.messages],
        )
        answer = result.output_text.strip()
        if not answer:
            raise HTTPException(502, "Die KI hat keine Antwort geliefert.")
        return {"answer": answer}
    except HTTPException:
        raise
    except Exception as exc:
        print(f"OpenAI API error: {type(exc).__name__}: {exc}")
        raise HTTPException(502, "KI-Verbindung fehlgeschlagen. Prüfe API-Schlüssel, Modell und Internetverbindung.") from exc
