import OpenAI from "openai";

export type PortfolioAction = "chat" | "translate" | "optimize-pdf";
const languages: Record<string, string> = { en: "English", no: "Norwegian Bokmål", nb: "Norwegian Bokmål", ar: "Arabic", sv: "Swedish" };

export async function portfolioResponse(action: PortfolioAction, body: unknown): Promise<Response> {
  const respond = (data: Record<string, unknown>, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (!body || typeof body !== "object") return respond({ error: "Invalid request" }, 400);
  const input = body as Record<string, unknown>;
  const raw = action === "chat" ? input.message : action === "translate" ? input.text : input.content;
  const limit = action === "chat" ? 2000 : action === "translate" ? 8000 : 60000;
  if (typeof raw !== "string" || !raw.trim() || raw.length > limit) return respond({ error: "Invalid input" }, 400);
  const language = typeof input.targetLanguage === "string" ? languages[input.targetLanguage] : undefined;
  if (action === "translate" && !language) return respond({ error: "Unsupported language" }, 400);

  // Public AI endpoints are opt-in: configure budget and rate limiting before enabling.
  if (process.env.HNASR_ENABLE_AI !== "true" || !process.env.OPENAI_API_KEY) {
    if (action === "translate") return respond({ translatedText: raw });
    if (action === "optimize-pdf") return respond({ optimizedContent: raw });
    return respond({ response: "The AI assistant is currently unavailable. You can contact Hassan directly at hello@hnasr.com." });
  }

  const system = action === "chat"
    ? "You are the assistant for Hassan Nasr's professional portfolio. Hassan is an AI & Automation Architect and Full-Stack Engineer based in Oslo, Norway, working across AI automation, web, mobile and data systems. Use only these facts. For details not provided, refer visitors to hello@hnasr.com. Do not invent credentials, availability or pricing."
    : action === "translate"
      ? "Translate the user-provided text to " + language + ". Preserve professional meaning and return only the translation."
      : "Format the supplied portfolio text into a professional, readable CV with clear headings. Preserve facts; do not invent details.";
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 20000, maxRetries: 0 });
    const result = await client.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "system", content: system }, { role: "user", content: raw }],
      max_completion_tokens: action === "optimize-pdf" ? 8000 : action === "translate" ? 4000 : 800,
    });
    const value = result.choices[0]?.message?.content;
    if (!value) throw new Error("Empty AI response");
    const field = action === "chat" ? "response" : action === "translate" ? "translatedText" : "optimizedContent";
    return respond({ [field]: value });
  } catch {
    return respond({ error: "AI service temporarily unavailable" }, 503);
  }
}
