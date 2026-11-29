// Teste mínimo: o GPT (OpenAI) consegue chamar o Cortex por MCP com o token do .env?
// Só libera a ferramenta agent_whoami (leitura). Custa centavos. Não mostra o token.
// Uso: cd servidor && node --env-file=.env testar-cortex.mjs
import OpenAI from "openai";

const url = process.env.CORTEX_MCP_URL || "https://cortex.sweetsquare.io/mcp";
const token = process.env.CORTEX_AGENT_TOKEN;
if (!process.env.OPENAI_API_KEY) { console.log("Falta OPENAI_API_KEY no .env."); process.exit(1); }
if (!token) { console.log("Falta CORTEX_AGENT_TOKEN no .env."); process.exit(1); }

const esconder = (t) => String(t).split(token).join("***");
const cliente = new OpenAI();
try {
  const r = await cliente.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5.5",
    store: false,
    tools: [{
      type: "mcp", server_label: "cortex", server_url: url,
      headers: { "X-Cortex-Agent": token },
      allowed_tools: ["agent_whoami"],
      require_approval: "never",
    }],
    input: "Chame a ferramenta agent_whoami do Cortex e responda em uma linha: nome do agente, conta e escopo.",
  });
  const chamadas = (r.output || []).filter((o) => o.type === "mcp_call");
  const lista = (r.output || []).find((o) => o.type === "mcp_list_tools");
  console.log("Ferramentas que o GPT enxergou no Cortex:", lista ? lista.tools.map((t) => t.name).join(", ") : "nenhuma");
  for (const c of chamadas) console.log(`Chamada ${c.name}:`, c.error ? "ERRO " + esconder(c.error) : "ok");
  console.log("Resposta do GPT:", esconder(r.output_text || "(vazia)"));
} catch (e) {
  console.log("Falhou:", e.status || "", e.constructor.name, esconder(e.message || ""));
}
