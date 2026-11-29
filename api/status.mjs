// Função da Vercel: GET /api/status → provedor, modelo e se a análise pede código de acesso.
import { responderStatus } from "./_lib/servico.mjs";

export default function handler(req, res) {
  const r = responderStatus();
  res.setHeader("Cache-Control", "no-store");
  res.status(r.status).json(r.corpo);
}
