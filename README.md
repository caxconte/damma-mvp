# DAMMA · Laudo de verificação de notícias

Cole o link de uma notícia e receba um laudo: de onde veio o conteúdo (veículo, autoria, data, se foi alterado) e o que as fontes dizem sobre cada afirmação, com o método, as fontes consultadas e um resumo final. O laudo é um indício técnico: não substitui perícia nem a decisão de quem o usa.

Código aberto sob a licença **GNU AGPL-3.0** (arquivo `LICENSE`). Repositório: https://github.com/caxconte/damma-mvp · Instância publicada: https://damma-mvp.vercel.app A marca e o logotipo DAMMA não estão incluídos na licença do código.

## Como funciona

- **Site estático** (`index.html`, `app.html`, `css/`, `js/`): telas, regras de validação do laudo (`js/regras.js`) e o catálogo público de verificações, resultados e rótulos (`js/metodologia.js`).
- **Análise de URL** (`api/`): funções Node (Vercel) que
  1. coletam a página e calculam o SHA-256 do texto,
  2. conferem o domínio e buscam capturas no Wayback Machine e no Arquivo.pt,
  3. pedem a um modelo de IA (OpenAI ou Anthropic, com busca na web) que aplique a metodologia e cheque as afirmações,
  4. calculam o hash das fontes citadas, consolidam o resultado pela regra e validam o laudo.
- **Metodologia**: privada, não faz parte deste repositório. Veja abaixo como configurar a sua.

## Rodar localmente

Requer Node 20 ou mais recente.

```
npm install
cp servidor/.env.exemplo servidor/.env   # preencha as chaves
npm start                                 # http://localhost:4173
```

## Quem paga a análise

Cada análise usa um modelo de IA com busca na web (alguns centavos por análise). Há dois jeitos:

- **Sua própria chave da OpenAI**: cole a chave na tela. Ela vai só no pedido daquela análise (cabeçalho `X-Openai-Key`), não fica guardada no servidor nem aparece em log, e o custo cai na sua conta. No navegador, fica só na aba, ou no aparelho se você marcar "Lembrar neste aparelho"; o botão "Esquecer chave" apaga. Recomendado: crie uma chave só para isso, num projeto com limite de gasto.
- **Código de acesso da instância**: quem publica a instância pode liberar a chave do servidor para pessoas convidadas, com um código (`ACESSO_CODIGO`). O código é passado em particular e **nunca vai para o repositório**. Na instância da DAMMA, peça o código à equipe.

Cada endereço IP pode fazer até `LIMITE_ANALISES_POR_HORA` análises por hora (padrão 10).

## Configuração (variáveis de ambiente)

| Variável | Para quê |
|---|---|
| `OPENAI_API_KEY` | Chave da OpenAI (provedor padrão) |
| `ANALISE_PROVEDOR` | `openai` ou `anthropic` |
| `ANTHROPIC_API_KEY` | Chave da Anthropic, se usar `anthropic` |
| `OPENAI_MODEL` / `ANTHROPIC_MODEL` | Trocar o modelo (opcional) |
| `ACESSO_CODIGO` | Libera a chave do servidor para quem tiver o código. Sem ele, só a chave própria funciona na instância publicada |
| `LIMITE_ANALISES_POR_HORA` | Análises por IP por hora (padrão 10) |
| `METODOLOGIA_B64` ou `METODOLOGIA_TEXTO` | A metodologia (gzip + base64, ou texto puro). Localmente também pode ser o arquivo `privado/metodologia.md` |

Sem metodologia configurada, o site abre, mas a análise responde que a metodologia não está configurada. Para gerar `METODOLOGIA_B64` a partir de um arquivo: `gzip -c privado/metodologia.md | base64 -w0`.

## Publicar na Vercel

`npx vercel deploy --prod` na raiz. Configure as variáveis acima em Settings → Environment Variables. A função roda na região `gru1` (São Paulo), com até 300 s por análise (`vercel.json`).

## Registro na Solana

O registro dos laudos na Solana fica no repositório [caxconte/damma-solana](https://github.com/caxconte/damma-solana): programa `damma-laudos` (Rust, Anchor) publicado na devnet.

| Rede | Program ID |
| --- | --- |
| Devnet | `AHGxMD57J2xMCsVsTBnCLnpGMKhytbYDbvV2GdCdLBuo` |

[Ver no Solana Explorer](https://explorer.solana.com/address/AHGxMD57J2xMCsVsTBnCLnpGMKhytbYDbvV2GdCdLBuo?cluster=devnet)

Na rede vai só o SHA-256 do conteúdo e do laudo, o resultado e a versão do método, nunca o texto. Reemitir um laudo cria uma versão nova ligada à anterior, que fica como "Substituído" e não é apagada. Qualquer pessoa confere o registro sem precisar confiar na DAMMA. O registro prova existência e data do laudo, não a verdade do conteúdo.

No site, a seção Registro do laudo ainda mostra "Não realizado": a ligação do site com o programa é o próximo passo.

## Segurança e dados

- Segredos ficam só em variáveis de ambiente (`servidor/.env` está no `.gitignore`).
- A coleta só aceita endereços http(s) públicos.
- O texto da página e as afirmações são enviados ao provedor de IA configurado. Avalie as obrigações de proteção de dados (LGPD) antes de analisar conteúdo com dados pessoais.

## Licença

GNU Affero General Public License v3.0. Se você oferecer uma versão modificada deste software como serviço na rede, precisa disponibilizar o código-fonte dessa versão aos usuários (seção 13 da licença). As fontes Jost e Archivo seguem a SIL Open Font License (`assets/fonts/OFL-*.txt`).
