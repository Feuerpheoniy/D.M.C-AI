const SYSTEM_PROMPT = "Du bist D.M.C AI, ein hilfreicher, freundlicher und genauer KI-Assistent. Antworte standardmäßig auf Deutsch. Erkläre verständlich, strukturiert und ehrlich. Erfinde keine Fakten oder Quellen. Weise bei Unsicherheit darauf hin und beachte Sicherheit und Privatsphäre.";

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
        });

        // Workers AI models can return different response shapes.
        // GLM chat-completions responses commonly place the text in choices[0].message.content.
        const messageContent = result?.choices?.[0]?.message?.content;
        const answerValue =
          typeof result === "string"
            ? result
            : result?.response ??
              result?.output_text ??
              result?.text ??
              messageContent ??
              result?.result?.response ??
              result?.result?.output_text ??
              "";

        const answer = Array.isArray(answerValue)
          ? answerValue
              .map((part) => typeof part === "string" ? part : part?.text ?? "")
              .join("")
          : answerValue;

        if (typeof answer !== "string" || !answer.trim()) {
          return json({ detail: "Das KI-Modell hat keine lesbare Antwort zurückgegeben." }, 502);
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
