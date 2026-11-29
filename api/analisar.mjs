// Função da Vercel: POST /api/analisar { url } → laudo (JSON da seção 8). Lógica em api/_lib/.
import { responderAnalise } from "./_lib/servico.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ erro: "Use POST." }); return; }
  // A Vercel já interpreta o corpo JSON em req.body.
  const b = req.body;
  const corpo = typeof b === "string" ? b : b && typeof b === "object" ? JSON.stringify(b) : "";
  if (corpo.length > 10000) { res.status(413).json({ erro: "Requisição grande demais." }); return; }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || (req.socket && req.socket.remoteAddress) || "";
  const r = await responderAnalise(corpo, { codigo: req.headers["x-damma-acesso"], chaveUsuario: req.headers["x-openai-key"], ip }, (m) => console.log("[analisar]", m));
  res.setHeader("Cache-Control", "no-store");
  res.status(r.status).json(r.corpo);
}
