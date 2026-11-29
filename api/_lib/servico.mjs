// DAMMA · respostas das rotas /api/analisar e /api/status, usadas pela função da Vercel (api/*.mjs)
// e pelo servidor local (servidor/dev.mjs). Devolvem { status, corpo }.
//
// Modelo híbrido de pagamento da análise:
//   - chave própria: a pessoa envia a chave dela da OpenAI (cabeçalho X-Openai-Key). A chave é usada só
//     nesta análise, não é guardada nem registrada, e o gasto cai na conta dela;
//   - chave da DAMMA: usa a chave do servidor, e só com o código de acesso (ACESSO_CODIGO, cabeçalho X-Damma-Acesso).
import crypto from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { analisarUrl, PROVEDOR, NOME_PROVEDOR, MODELO, MODELO_OPENAI, METODOLOGIA_CONFIGURADA } from "./analisar.mjs";

const CODIGO = process.env.ACESSO_CODIGO || "";
const TEM_CHAVE_DAMMA = PROVEDOR === "openai" ? !!process.env.OPENAI_API_KEY : !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const LIMITE_POR_HORA = Number(process.env.LIMITE_ANALISES_POR_HORA || 10);

function acessoValido(enviado) {
  if (!CODIGO) return false; // sem código configurado, a chave da DAMMA não fica aberta ao público
  const a = Buffer.from(String(enviado || "")), b = Buffer.from(CODIGO);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const chaveValida = (c) => typeof c === "string" && /^sk-[A-Za-z0-9_-]{20,300}$/.test(c);
// Nada que pareça chave sai em log ou mensagem.
const semChave = (t) => String(t || "").replace(/sk-[A-Za-z0-9_*.-]+/g, "sk-***");

// Limite simples por IP (memória de cada instância: melhor esforço, não é cota exata).
const pedidosPorIp = new Map();
function dentroDoLimite(ip) {
  const agora = Date.now(), umaHora = 3600 * 1000;
  const lista = (pedidosPorIp.get(ip) || []).filter((t) => agora - t < umaHora);
  if (lista.length >= LIMITE_POR_HORA) { pedidosPorIp.set(ip, lista); return false; }
  lista.push(agora);
  pedidosPorIp.set(ip, lista);
  if (pedidosPorIp.size > 5000) pedidosPorIp.clear();
  return true;
}

// local: servidor de desenvolvimento (só 127.0.0.1): a chave da DAMMA vale sem código.
export function responderStatus({ local = false } = {}) {
  return {
    status: 200,
    corpo: {
      analise: METODOLOGIA_CONFIGURADA,
      chavePropria: true, // aceita a chave da OpenAI de quem pede a análise
      modeloChavePropria: MODELO_OPENAI,
      chaveDamma: TEM_CHAVE_DAMMA && (!!CODIGO || local), // análise com a chave da DAMMA, mediante código de acesso
      codigoNecessario: !local && !!CODIGO,
      provedor: NOME_PROVEDOR, modelo: MODELO,
      acesso: !!CODIGO,
    },
  };
}

// opcoes: { codigo, chaveUsuario, ip, local }
export async function responderAnalise(corpoTexto, opcoes = {}, registrar = () => {}) {
  const { codigo, ip } = opcoes;
  const chaveUsuario = typeof opcoes.chaveUsuario === "string" ? opcoes.chaveUsuario.trim() : "";
  if (chaveUsuario) {
    if (!chaveValida(chaveUsuario)) return { status: 400, corpo: { erro: "A chave da OpenAI não está no formato esperado (começa com sk-).", codigo: "chave" } };
  } else if (!(opcoes.local && TEM_CHAVE_DAMMA) && !acessoValido(codigo)) {
    return { status: 401, corpo: { erro: CODIGO ? "Informe a sua chave da OpenAI ou um código de acesso válido." : "Informe a sua chave da OpenAI para analisar.", codigo: "acesso" } };
  }
  if (!dentroDoLimite(ip || "desconhecido")) return { status: 429, corpo: { erro: `Limite de ${LIMITE_POR_HORA} análises por hora atingido neste endereço. Tente mais tarde.` } };

  let url;
  try { url = JSON.parse(corpoTexto || "{}").url; } catch { return { status: 400, corpo: { erro: "Corpo da requisição inválido." } }; }
  if (typeof url !== "string" || url.length > 2000 || !/^https?:\/\//i.test(url)) return { status: 400, corpo: { erro: "Envie um endereço http ou https." } };

  const inicio = Date.now();
  registrar(`analisar ${new URL(url).hostname} (${chaveUsuario ? "chave própria" : "chave da DAMMA"})`);
  try {
    const r = await analisarUrl(url, (etapa) => registrar(`  ${etapa}`), { chaveUsuario: chaveUsuario || undefined });
    registrar(`pronto em ${Math.round((Date.now() - inicio) / 1000)} s, ${r.problemas.length} problema(s) de validação`);
    return { status: 200, corpo: r };
  } catch (e) {
    registrar(`erro: ${semChave(e && e.message)}`);
    if (e && e.publico) return { status: 422, corpo: { erro: semChave(e.message) } };
    if (chaveUsuario) {
      if (e instanceof OpenAI.AuthenticationError) return { status: 401, corpo: { erro: "A OpenAI recusou a sua chave. Confira se ela foi copiada inteira e se ainda está ativa.", codigo: "chave" } };
      if (e instanceof OpenAI.PermissionDeniedError || e instanceof OpenAI.NotFoundError) return { status: 403, corpo: { erro: `A sua chave não tem acesso ao modelo ${MODELO_OPENAI} ou à busca na web. Confira as permissões do projeto na OpenAI.`, codigo: "chave" } };
      if (e instanceof OpenAI.RateLimitError) return { status: 429, corpo: { erro: "A sua conta da OpenAI está sem crédito ou atingiu o limite de uso. Confira em platform.openai.com (Billing e Limits).", codigo: "chave" } };
      if (e instanceof OpenAI.APIError) return { status: 502, corpo: { erro: "A OpenAI não concluiu a análise. Tente de novo." } };
      return { status: 500, corpo: { erro: "Erro inesperado na análise." } };
    }
    const SDK = PROVEDOR === "openai" ? OpenAI : Anthropic;
    if (e instanceof SDK.AuthenticationError) return { status: 503, corpo: { erro: `O serviço de análise não tem uma chave válida da ${NOME_PROVEDOR}.` } };
    if (e instanceof SDK.RateLimitError) return { status: 429, corpo: { erro: "Muitas análises ao mesmo tempo, ou o crédito da conta da DAMMA acabou. Tente de novo em instantes." } };
    if (e instanceof SDK.APIError) return { status: 502, corpo: { erro: "O serviço de análise falhou. Tente de novo." } };
    if (e && /api.?key|credential|auth/i.test(String(e.message))) return { status: 503, corpo: { erro: `O serviço de análise não tem credencial da ${NOME_PROVEDOR}.` } };
    return { status: 500, corpo: { erro: "Erro inesperado na análise." } };
  }
}
