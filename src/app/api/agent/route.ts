import { buildMessages, parseRequest, parseResponse, responseFormat } from "@/lib/agent";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = parseRequest(await request.json().catch(() => null));
  if (!body) return fail(400, "Die Anfrage war ungültig.");

  const key = process.env.GROQ_API_KEY;
  if (!key) return fail(503, "Es ist kein GROQ_API_KEY in .env.local eingetragen.");

  let response: Response;
  let payload: { choices?: { message?: { content?: string } }[] } | null;
  try {
    response = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: buildMessages(body),
        response_format: responseFormat(body.kind),
        reasoning_effort: "low",
        temperature: 0.2,
        max_completion_tokens: 4000,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    payload = await response.json().catch(() => null);
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return fail(503, timeout ? "Groq hat nach 30 Sekunden nicht geantwortet." : "Die Verbindung zu Groq ist fehlgeschlagen.");
  }

  if (!response.ok) {
    // Details nur ins Server-Log, ohne Key und ohne Anfrageinhalt.
    console.error("Groq-Fehler", response.status, JSON.stringify(payload)?.slice(0, 500));
    if (response.status === 401) return fail(503, "Groq hat den API-Key abgelehnt.");
    if (response.status === 429) return fail(503, "Das Anfragelimit bei Groq ist erreicht. Versuche es in einer Minute erneut.");
    return fail(503, `Groq hat mit Fehler ${response.status} geantwortet.`);
  }

  const result = parseResponse(body.kind, payload?.choices?.[0]?.message?.content ?? "");
  return result ? Response.json(result) : fail(502, "Groq hat eine unbrauchbare Antwort geliefert.");
}
