// DAMMA · servidor local do damma-mvp (bloco Jornalístico).
// Serve o site e recebe POST /api/analisar { url }: coleta a página, busca capturas nos arquivos da web
// e aplica a metodologia v0.2 com um modelo de IA. Escuta só em 127.0.0.1.
// Uso: na raiz do projeto, npm install e depois npm start (lê as chaves de servidor/.env).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { responderAnalise, responderStatus } from "../api/_lib/servico.mjs";
import { NOME_PROVEDOR, MODELO, PROVEDOR } from "../api/_lib/analisar.mjs";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(aqui, "..");
const PORTA = Number(process.env.PORT || 4173);
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2",
};
// Só o que o site publica (o mesmo que o .vercelignore deixa passar).
const PERMITIDOS = /^\/(index\.html|app\.html|css\/[\w.-]+\.css|js\/[\w.-]+\.js|assets\/[\w./-]+)$/;

function json(res, status, corpo) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(corpo));
}
function estatico(req, res) {
  let caminho;
  try { caminho = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch { res.writeHead(400).end(); return; }
  if (caminho === "/") caminho = "/index.html";
  if (!PERMITIDOS.test(caminho) || caminho.includes("..")) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado"); return; }
  fs.readFile(path.join(RAIZ, caminho), (erro, dados) => {
    if (erro) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado"); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(caminho)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(dados);
  });
}

let emAndamento = 0;
async function apiAnalisar(req, res) {
  let corpo = "";
  for await (const parte of req) { corpo += parte; if (corpo.length > 10000) { json(res, 413, { erro: "Requisição grande demais." }); return; } }
  if (emAndamento >= 2) { json(res, 429, { erro: "Já há análises em andamento. Tente de novo em instantes." }); return; }
  emAndamento++;
  try {
    const r = await responderAnalise(corpo, { codigo: req.headers["x-damma-acesso"], chaveUsuario: req.headers["x-openai-key"], ip: "local", local: true }, (m) => console.log("[analisar]", m));
    json(res, r.status, r.corpo);
  } finally { emAndamento--; }
}

http.createServer((req, res) => {
  const rota = req.url.split("?")[0];
  if (rota === "/api/analisar") { if (req.method !== "POST") { json(res, 405, { erro: "Use POST." }); return; } apiAnalisar(req, res); return; }
  if (rota === "/api/status") { const r = responderStatus({ local: true }); json(res, r.status, r.corpo); return; }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
  estatico(req, res);
}).listen(PORTA, "127.0.0.1", () => {
  console.log(`DAMMA (Jornalístico): http://localhost:${PORTA}/`);
  console.log(`Análise de URL: ${NOME_PROVEDOR}, modelo ${MODELO}`);
  const temChave = PROVEDOR === "openai" ? process.env.OPENAI_API_KEY : process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN;
  if (!temChave) console.log(`Aviso: sem ${PROVEDOR === "openai" ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY"}. O site abre, mas a análise de URL vai falhar.`);
});
