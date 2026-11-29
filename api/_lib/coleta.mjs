// DAMMA · coleta da página (JO2) e busca nos arquivos da web (JO7, JO8). Sem IA: só código.
// Coleta simples (seção 3): URL, data e hora UTC, texto extraído e SHA-256 do texto.
import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";

const AGENTE = "DAMMA-coleta/0.2 (+laudo de teste)";
const LIMITE_HTML = 4 * 1024 * 1024;
const TEMPO = 20000;

export const sha256 = (texto) => crypto.createHash("sha256").update(texto, "utf8").digest("hex");

// --------------------------------------------------------------------------
// Proteção: só http(s) público. Bloqueia localhost, rede interna e metadados de nuvem.
// --------------------------------------------------------------------------
function ipPrivado(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const x = ip.toLowerCase();
  if (x.startsWith("::ffff:")) return ipPrivado(x.slice(7));
  return x === "::1" || x === "::" || x.startsWith("fc") || x.startsWith("fd") || x.startsWith("fe80");
}
export async function conferirEndereco(texto) {
  let u;
  try { u = new URL(texto); } catch { throw Object.assign(new Error("Endereço inválido."), { publico: true }); }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw Object.assign(new Error("Só endereços http ou https."), { publico: true });
  if (u.username || u.password) throw Object.assign(new Error("Endereço com usuário e senha não é aceito."), { publico: true });
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => [])).map((r) => r.address);
  if (!ips.length) throw Object.assign(new Error("O domínio não foi encontrado."), { publico: true });
  if (ips.some(ipPrivado)) throw Object.assign(new Error("Endereço de rede interna não é aceito."), { publico: true });
  return u;
}

// Busca com redirecionamentos conferidos um a um, tempo e tamanho limitados.
export async function buscar(url, { aceitar = "text/html,application/xhtml+xml" } = {}) {
  let atual = url;
  for (let i = 0; i < 5; i++) {
    const u = await conferirEndereco(atual);
    const controle = new AbortController();
    const t = setTimeout(() => controle.abort(), TEMPO);
    let r;
    try {
      r = await fetch(u, { redirect: "manual", signal: controle.signal, headers: { "User-Agent": AGENTE, Accept: aceitar, "Accept-Language": "pt-BR,pt;q=0.9" } });
    } finally { clearTimeout(t); }
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { atual = new URL(r.headers.get("location"), u).href; continue; }
    const leitor = r.body ? r.body.getReader() : null;
    const partes = [];
    let total = 0;
    while (leitor) {
      const { done, value } = await leitor.read();
      if (done) break;
      total += value.length;
      if (total > LIMITE_HTML) { controle.abort(); break; }
      partes.push(value);
    }
    const corpo = Buffer.concat(partes.map((p) => Buffer.from(p)));
    const tipo = r.headers.get("content-type") || "";
    const charset = (/charset=([\w-]+)/i.exec(tipo) || [])[1] || "utf-8";
    let html;
    try { html = new TextDecoder(charset).decode(corpo); } catch { html = corpo.toString("utf8"); }
    return { status: r.status, urlFinal: u.href, tipo, html };
  }
  throw Object.assign(new Error("Redirecionamentos demais."), { publico: true });
}

// --------------------------------------------------------------------------
// HTML → texto principal e metadados declarados (schema.org NewsArticle, meta tags)
// --------------------------------------------------------------------------
const ENTIDADES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’" };
function decodificar(t) {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
    return ENTIDADES[e.toLowerCase()] ?? m;
  });
}
const limpar = (h) => decodificar(h.replace(/<\/(p|div|h[1-6]|li|br|tr|section|article|blockquote)>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
  .replace(/[ \t\f\v]+/g, " ").replace(/\s*\n\s*/g, "\n").replace(/\n{2,}/g, "\n").trim();
// Texto principal: o maior entre (a) o <article> e (b) os parágrafos longos da página, com o título <h1> antes.
// O (b) cobre sites como o G1, que põem o corpo da matéria em <p> fora do <article>.
export function textoPrincipal(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, " ");
  h = h.replace(/<(script|style|noscript|svg|template|iframe|form)[\s\S]*?<\/\1>/gi, " ");
  const titulo = limpar((/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(h) || [])[1] || "");
  const artigos = [...h.matchAll(/<article[\s\S]*?<\/article>/gi)].map((m) => limpar(m[0]));
  const doArtigo = artigos.sort((a, b) => b.length - a.length)[0] || "";
  const semMenus = h.replace(/<(nav|header|footer|aside)[\s\S]*?<\/\1>/gi, " ");
  const paragrafos = [...semMenus.matchAll(/<p[\s>][\s\S]*?<\/p>/gi)].map((m) => limpar(m[0])).filter((t) => t.length >= 60);
  const doParagrafo = [...new Set(paragrafos)].join("\n");
  let corpo = doParagrafo.length > doArtigo.length ? doParagrafo : doArtigo;
  if (corpo.length < 300) corpo = limpar(semMenus); // página sem estrutura de matéria: texto inteiro
  return (titulo && !corpo.startsWith(titulo) ? titulo + "\n" : "") + corpo;
}
function meta(html, nome) {
  const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${nome}["'][^>]*>`, "i");
  const tag = re.exec(html);
  if (!tag) return "";
  const c = /content=["']([^"']*)["']/i.exec(tag[0]);
  return c ? decodificar(c[1]).trim() : "";
}
export function metadados(html) {
  const blocos = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  let artigo = null;
  const visitar = (x) => {
    if (!x || artigo) return;
    if (Array.isArray(x)) { x.forEach(visitar); return; }
    if (typeof x !== "object") return;
    const t = [].concat(x["@type"] || []).join(" ");
    if (/(News)?Article|Reportage|BlogPosting/i.test(t)) { artigo = x; return; }
    if (x["@graph"]) visitar(x["@graph"]);
  };
  for (const b of blocos) { try { visitar(JSON.parse(b.trim())); } catch { /* JSON-LD malformado: ignora */ } }
  const nomes = (a) => [].concat(a || []).map((p) => (typeof p === "string" ? p : p && p.name)).filter(Boolean);
  return {
    titulo: (artigo && artigo.headline) || meta(html, "og:title") || decodificar((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || "").trim(),
    autores: artigo ? nomes(artigo.author) : [],
    autorMeta: meta(html, "author") || meta(html, "article:author"),
    datePublished: (artigo && artigo.datePublished) || meta(html, "article:published_time") || meta(html, "datePublished") || "",
    dateModified: (artigo && artigo.dateModified) || meta(html, "article:modified_time") || meta(html, "dateModified") || "",
    veiculoDeclarado: (artigo && artigo.publisher && (artigo.publisher.name || artigo.publisher)) || meta(html, "og:site_name") || "",
    temJsonLd: !!artigo,
  };
}

// --------------------------------------------------------------------------
// JO1: catálogo de veículos (seção 2)
// --------------------------------------------------------------------------
const CATALOGO = [
  { veiculo: "G1", de: "do", dominio: "g1.globo.com", sinais: ["g1", "globo"] },
  { veiculo: "Folha", de: "da", dominio: "folha.uol.com.br", sinais: ["folha"] },
  { veiculo: "Estadão", de: "do", dominio: "estadao.com.br", sinais: ["estadao", "estadão"] },
];
export function conferirVeiculo(url, veiculoDeclarado) {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  const oficial = CATALOGO.find((c) => host === c.dominio || host.endsWith("." + c.dominio));
  if (oficial) return { resultado: "confere", evidencia: [`domínio ${host}`, `catálogo: ${oficial.veiculo} (${oficial.dominio})`], natureza: "indica", observacao: `É o site oficial ${oficial.de} ${oficial.veiculo}, um dos veículos conhecidos pela metodologia.` };
  const declarado = String(veiculoDeclarado || "").toLowerCase();
  const imita = CATALOGO.find((c) => c.sinais.some((s) => host.includes(s) || declarado.includes(s)));
  if (imita) return { resultado: "nao_confere", evidencia: [`domínio encontrado: ${host}`, `domínio oficial ${imita.de} ${imita.veiculo}: ${imita.dominio}`], natureza: "indica", observacao: `O conteúdo se apresenta como ${imita.veiculo} ou usa o nome dele, mas o domínio não é o oficial.` };
  return { resultado: "inconclusivo", evidencia: [`domínio ${host}`], natureza: "indica", observacao: "O site não está entre os veículos conhecidos pela metodologia (G1, Folha, Estadão); não dá para confirmar quem publicou." };
}

// --------------------------------------------------------------------------
// JO7 e JO8: primeira captura no Wayback Machine e no Arquivo.pt
// --------------------------------------------------------------------------
async function buscarJson(url) {
  const r = await buscar(url, { aceitar: "application/json,text/plain" });
  if (r.status !== 200) throw new Error(`status ${r.status}`);
  return r.html;
}
const dataDeCaptura = (ts) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
export async function capturas(url) {
  const alvo = url.replace(/^https?:\/\//, "").replace(/#.*$/, "");
  const res = { wayback: null, arquivoPt: null, falhas: [] };
  await Promise.all([
    (async () => {
      try {
        const txt = await buscarJson(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(alvo)}&output=json&limit=1&fl=timestamp,original,statuscode&filter=statuscode:200`);
        const linhas = JSON.parse(txt || "[]");
        if (linhas.length > 1) res.wayback = { timestamp: linhas[1][0], data: dataDeCaptura(linhas[1][0]), url: `https://web.archive.org/web/${linhas[1][0]}/${linhas[1][1]}` };
      } catch (e) { res.falhas.push(`Wayback Machine (CDX, url=${alvo}): ${e.message}`); }
    })(),
    (async () => {
      try {
        const txt = await buscarJson(`https://arquivo.pt/wayback/cdx?url=${encodeURIComponent(alvo)}&output=json&limit=1`);
        const primeira = txt.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)[0];
        if (primeira && primeira.timestamp) res.arquivoPt = { timestamp: primeira.timestamp, data: dataDeCaptura(primeira.timestamp), url: `https://arquivo.pt/wayback/${primeira.timestamp}/${primeira.url || url}` };
      } catch (e) { res.falhas.push(`Arquivo.pt (CDX, url=${alvo}): ${e.message}`); }
    })(),
  ]);
  return res;
}
// Texto da captura mais antiga do Wayback (id_ = HTML original, sem a barra do arquivo).
export async function textoDaCaptura(captura, urlOriginal) {
  const r = await buscar(`https://web.archive.org/web/${captura.timestamp}id_/${urlOriginal}`);
  if (r.status !== 200) throw new Error(`status ${r.status}`);
  return textoPrincipal(r.html);
}

export function avaliarJO7(cap, dataDeclarada) {
  const achadas = [cap.wayback && ["Wayback Machine", cap.wayback], cap.arquivoPt && ["Arquivo.pt", cap.arquivoPt]].filter(Boolean);
  const nenhumRespondeu = cap.falhas.length === 2;
  if (nenhumRespondeu) return { resultado: "nao_executado", evidencia: cap.falhas, natureza: "indica", observacao: "não executado: ferramentas não retornam. O Wayback Machine e o Arquivo.pt não responderam." };
  if (!achadas.length) return { resultado: "nao_atestada", evidencia: ["Nenhuma captura encontrada", ...cap.falhas], natureza: "indica", observacao: `Buscado no Wayback Machine e no Arquivo.pt em ${new Date().toISOString().slice(0, 10)}.` };
  const evidencia = achadas.map(([nome, c]) => `${nome}: primeira captura em ${c.data} (${c.url})`).concat(cap.falhas);
  const anterior = dataDeclarada && achadas.find(([, c]) => c.data < dataDeclarada.slice(0, 10));
  if (anterior) return { resultado: "conflitante", evidencia, natureza: "indica", observacao: `Captura no ${anterior[0]} (${anterior[1].data}) anterior à data declarada (${dataDeclarada.slice(0, 10)}): inconclusivo.` };
  return { resultado: "atestada_por_terceiro", evidencia, natureza: "indica",
    observacao: achadas.length === 2 ? "Captura nos dois arquivos (\"indício forte\" é proposta em avaliação). Captura de terceiro não conclui sozinha." : "Captura em um arquivo. Captura de terceiro não conclui sozinha." };
}
