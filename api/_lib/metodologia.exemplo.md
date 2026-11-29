# Metodologia (exemplo público)

A metodologia da DAMMA é privada e não faz parte deste repositório.

Para rodar a sua própria instância, escreva a sua metodologia em Markdown e configure uma das opções:
- arquivo `privado/metodologia.md` (fica fora do repositório pelo `.gitignore`);
- variável de ambiente `METODOLOGIA_TEXTO` (texto puro) ou `METODOLOGIA_B64` (texto comprimido com gzip e codificado em base64).

O texto entra como instrução do modelo. Ele precisa ser compatível com o formato de laudo validado por `js/regras.js` e com os códigos de regra e resultados de `js/metodologia.js`.
