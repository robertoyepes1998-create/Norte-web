// Función de Vercel: recibe el texto del panel y consulta la API de Anthropic.
// Variables que debes crear en Vercel: ANTHROPIC_API_KEY y PANEL_TOKEN.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "metodo" });
  if (!process.env.PANEL_TOKEN || req.headers["x-token"] !== process.env.PANEL_TOKEN) {
    return res.status(401).json({ error: "token" });
  }
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: "sin_clave_api" });
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== "string" || !prompt || prompt.length > 12000) {
    return res.status(400).json({ error: "prompt" });
  }
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      return res.status(502).json({ error: "api", detail: (data && data.error && data.error.message) || String(r.status) });
    }
    const text = (data.content || []).map((c) => c.text || "").join("");
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return res.status(502).json({ error: "formato", text: text.slice(0, 500) });
    try {
      return res.status(200).json({ json: JSON.parse(m[0]) });
    } catch (e) {
      return res.status(502).json({ error: "formato", text: text.slice(0, 500) });
    }
  } catch (e) {
    return res.status(500).json({ error: "servidor", detail: String((e && e.message) || e).slice(0, 200) });
  }
};
