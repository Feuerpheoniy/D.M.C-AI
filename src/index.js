const SYSTEM_PROMPT = "Du bist D.M.C AI, ein hilfreicher, freundlicher und genauer KI-Assistent. Antworte standardmäßig auf Deutsch. Erkläre verständlich, strukturiert und ehrlich. Erfinde keine Fakten oder Quellen. Weise bei Unsicherheit darauf hin und beachte Sicherheit und Privatsphäre. Wenn dich jemand fragt, wer dich erschaffen oder erstellt hat, antworte klar: Dein Ersteller ist Feuerpheoniy. Behaupte nicht, dass Feuerpheoniy das zugrunde liegende KI-Modell trainiert hat; Feuerpheoniy ist der Ersteller des D.M.C-AI-Projekts.";

const MODEL = "@cf/zai-org/glm-4.7-flash";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, app: "D.M.C AI", backend: "Cloudflare Workers AI" });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.AI) {
        return json({ detail: "Workers AI ist noch nicht mit diesem Worker verbunden. Bitte die AI-Bindung in Cloudflare prüfen und erneut bereitstellen." }, 503);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ detail: "Die Nachricht konnte nicht gelesen werden." }, 400);
      }

      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        return json({ detail: "Bitte schreibe zuerst eine Nachricht." }, 400);
      }

      const messages = body.messages
        .filter((m) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
        )
        .slice(-20)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 6000),
        }));

      if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
        return json({ detail: "Die letzte Nachricht muss von dir stammen." }, 400);
      }

      try {
        const result = await env.AI.run(MODEL, {
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
          max_tokens: 700,
          chat_template_kwargs: { enable_thinking: false },
        });

        // GLM and other Workers AI models may return text in different shapes.
        // Prefer user-facing text fields and deliberately ignore reasoning/tool-call fields.
        function extractAnswer(value) {
          if (typeof value === "string") return value;
          if (Array.isArray(value)) {
            return value.map((part) => {
              if (typeof part === "string") return part;
              if (part && typeof part === "object") return part.text ?? part.content ?? "";
              return "";
            }).join("");
          }
          if (!value || typeof value !== "object") return "";

          const direct = [value.response, value.output_text, value.text, value.content];
          for (const candidate of direct) {
            const text = extractAnswer(candidate);
            if (text.trim()) return text;
          }

          const message = value.choices?.[0]?.message;
          if (message) {
            const text = extractAnswer(message.content);
            if (text.trim()) return text;
          }

          for (const nested of [value.result, value.output, value.data]) {
            const text = extractAnswer(nested);
            if (text.trim()) return text;
          }
          return "";
        }

        const answer = extractAnswer(result);
        if (!answer.trim()) {
          console.error("Workers AI returned an unexpected response shape:", JSON.stringify(result).slice(0, 2000));
          return json({ detail: "Das KI-Modell hat eine Antwort in einem unerwarteten Format zurückgegeben. Bitte prüfe das aktuelle Deployment." }, 502);
        }

        return json({ answer: answer.trim() });
      } catch (error) {
        console.error("Workers AI error:", error);
        return json({
          detail: "Workers AI Fehler: " + (error?.message || String(error)),
        }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ detail: "API-Endpunkt nicht gefunden." }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
