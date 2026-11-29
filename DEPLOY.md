# Publicação na Vercel

Projeto `damma-mvp` na Vercel. Endereço: https://damma-mvp.vercel.app

## Como está montado
- Site estático (index.html, app.html, css/, js/, assets/), sem build.
- Funções em `api/` (Node): `api/analisar.mjs` (análise de URL, até 300 s) e `api/status.mjs`. A lógica fica em `api/_lib/` (coleta, análise, validação), e o servidor local (`servidor/dev.mjs`) usa os mesmos arquivos.
- `vercel.json`: região `gru1` (São Paulo), `maxDuration` 300 e `includeFiles` (js/metodologia.js, js/regras.js), cabeçalhos de segurança e `noindex`.
- `.vercelignore` tira do deploy: docs/, privado/, specs, .md internos, servidor/, node_modules/, .env*.

## Variáveis de ambiente (Production)
- `OPENAI_API_KEY`: chave da OpenAI (a mesma de servidor/.env).
- `ANALISE_PROVEDOR`: `openai`.
- `METODOLOGIA_B64`: a metodologia privada (gzip + base64 de privado/metodologia.md). Ao mudar a metodologia: `gzip -c privado/metodologia.md | base64 -w0` e troque o valor.
- `ACESSO_CODIGO`: código pedido na tela para analisar. Troque em Vercel → Settings → Environment Variables e publique de novo.
- Opcional: `OPENAI_MODEL`, `ANTHROPIC_API_KEY` (com `ANALISE_PROVEDOR=anthropic`).

## Publicar uma nova versão
Na raiz do projeto: `npx vercel deploy --prod`. Ao mudar arquivos do site, troque o `?v=` dos links em app.html e index.html (evita cache antigo no navegador).

## Rodar localmente
`npm install` e `npm start` na raiz (lê servidor/.env). http://localhost:4173

## Cuidados
- Plano Hobby: uso não comercial e funções de até 300 s. Para uso da empresa, passe o projeto para um time Pro.
- Cada análise usa crédito da OpenAI (alguns centavos). Defina um limite de gasto no painel da OpenAI.
- Os textos de páginas e as afirmações vão para a OpenAI (LGPD: ver a conversa sobre DPA e transferência internacional).
