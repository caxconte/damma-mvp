/* DAMMA MVP · telas do app (app.html) · metodologia v0.2.
   Lê window.DAMMA_METODO (js/metodologia.js), window.DAMMA_CASOS (js/casos.js) e
   window.DAMMA_REGRAS (js/regras.js). Contrato em SPEC-v0.2.md; laudo = JSON da seção 8.
   Rotas: #/nova · #/analise/<id> · #/laudo/<id> · #/json · #/json/<local> · #/bateria · #/minhas.
   Sem frameworks, sem build. Nada é enviado a servidor: o JSON colado fica neste navegador. */
(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // METODOLOGIA: textos e estrutura vêm de DAMMA_METODO; o que faltar usa o
  // texto da própria metodologia v0.2 (seções 0, 1, 4 a 8).
  // ---------------------------------------------------------------------------
  var PADRAO = {
    banner: "Laudo DAMMA · metodologia de verificação (passos obrigatórios + Jornalístico e Histórico). Indício técnico: não substitui perícia nem a decisão de quem o usa.",
    limites: "Verifica conteúdo e afirmações, não acusa pessoa nem veículo. Não checa a notícia inteira, só as afirmações listadas. Prova o que o veículo declara e quando o conteúdo existia, não quem escreveu. Com jornal impresso, a comparação depende do OCR e não verifica papel, tinta nem diagramação.",
    passos: [
      { n: 1, nome: "O conteúdo foi alterado?", pergunta: "O texto bate com o publicado? Há sinal de IA?", grupos: [{ regras: ["JO2", "JO4", "JO3", "JO8", "JO9"] }] },
      { n: 2, nome: "Fontes e autores", pergunta: "Quem publicou, quando, e há prova independente de que existia?", grupos: [{ regras: ["JO1", "JO5", "JO6", "JO7"] }] },
      { n: 3, nome: "Bloco temático", pergunta: "Regras do segmento: Jornalístico e Histórico.", grupos: [
        { nome: "Jornalístico", regras: ["JO11", "CF1", "CF2", "CF3", "CF4"] },
        { nome: "Histórico", historico: true, regras: ["HI1", "HI2", "HI3", "HI5", "HI6"] }] },
      { n: 4, nome: "Conclusão e cruzamento dos resultados", pergunta: "Como os resultados se combinam.", grupos: [{ regras: ["JO10", "HI7", "4.0"] }] },
      { n: 5, nome: "Laudo", pergunta: "Saída escrita, com o método e as fontes.", grupos: [{ regras: ["LAUDO"] }] },
    ],
    nomes: {
      JO1: "Veículo", JO2: "Cópia da página", JO3: "Comparação com o publicado", JO4: "Achamos no veículo?",
      JO5: "Autoria declarada", JO6: "Data declarada", JO7: "Prova de que já existia",
      JO8: "Alterações após publicação", JO9: "Sinais de IA", JO10: "Conclusão sobre de onde veio",
      JO11: "Detalhe fora de época", CF1: "Afirmações", CF2: "Checagens publicadas", CF3: "Evidências", CF4: "Veredito",
      HI1: "Achamos a edição no arquivo do jornal?", HI2: "Bate com a página impressa?", HI3: "Data, dia da semana e número da edição", HI5: "Quando circulou",
      HI6: "Confirmação independente", HI7: "Conclusão do Histórico", "4.0": "Cruzamento dos resultados", LAUDO: "Laudo",
    },
    rotulos: {
      coletada_forense: "Cópia com prova de autenticidade", coletada_simples: "Cópia simples", falhou: "Falhou",
      localizada: "Localizada", nao_localizada: "Não localizada", localizada_em_outra_edicao: "Localizada em outra edição",
      identico: "Idêntico", so_forma: "Só diferenças de forma", alterado: "Alterado", nao_executado: "Não verificado",
      sem_alteracao: "Sem alteração", alterada_com_nota: "Alterada com nota", alterada_sem_nota: "Alterada sem nota",
      sinal: "Sinal", misto: "Misto", sem_sinal: "Sem sinal",
      confere: "Confere", nao_confere: "Não confere", inconclusivo: "Inconclusivo",
      diverge: "Diverge", sem_autoria_declarada: "Sem autoria declarada", ausente: "Ausente",
      atestada_por_terceiro: "Atestada por terceiro", nao_atestada: "Não atestada", conflitante: "Conflitante",
      sem_anacronismo: "Sem detalhe fora de época", anacronismo: "Detalhe fora de época",
      encontrada: "Encontrada", nao_encontrada: "Não encontrada",
      sustentada: "Sustentada", refutada: "Refutada", evidencia_insuficiente: "Evidência insuficiente",
      evidencia_conflitante_ou_selecao_enviesada: "Evidência conflitante ou seleção enviesada",
      acervo_indisponivel: "Acervo indisponível", corresponde: "Corresponde", corresponde_parcial: "Corresponde em parte",
      nao_corresponde: "Não corresponde", inconclusivo_ocr: "Inconclusivo (leitura automática da página digitalizada)",
      coerente: "Coerente", incoerente: "Incoerente", nao_verificavel: "Não verificável",
      contexto_compativel: "Contexto compatível", descompasso_temporal: "Notícia antiga apresentada como nova", nao_aplicavel: "Não aplicável",
      confirmada: "Confirmada", nao_confirmada: "Não confirmada",
      integro: "Íntegro", nao_localizada_no_veiculo: "Não localizada no veículo",
      corresponde_a_edicao: "Corresponde à edição", corresponde_a_outra_edicao: "Corresponde a outra edição",
      nao_localizada_no_acervo: "Não localizada no acervo",
      boa: "Boa", regular: "Regular", ruim: "Ruim", nao_se_aplica: "Não se aplica",
      dispara: "Dispara", nao_dispara: "Não dispara", disparou: "Dispara", nao_disparou: "Não dispara",
      conclui: "Conclusão firme", indica: "Indício",
    },
  };

  function metodo() { return window.DAMMA_METODO && typeof window.DAMMA_METODO === "object" ? window.DAMMA_METODO : {}; }
  function primeiroTexto() {
    for (var i = 0; i < arguments.length; i++) if (typeof arguments[i] === "string" && arguments[i].trim()) return arguments[i].trim();
    return "";
  }
  function textoBanner() {
    var M = metodo(), t = M.textos || {};
    return primeiroTexto(M.bannerTeste, M.banner, t.bannerTeste, t.banner) || PADRAO.banner;
  }
  function textoLimites(laudo) {
    var M = metodo(), t = M.textos || {};
    return primeiroTexto(laudo && laudo.limites, M.limites, t.limites) || PADRAO.limites;
  }
  function versaoMetodo() {
    var M = metodo();
    return primeiroTexto(M.versao, M.version) || "v0.2";
  }

  // Passos: estrutura fixa (SPEC-v0.2); nome e pergunta de DAMMA_METODO quando houver.
  function passos() {
    var M = metodo();
    var lista = Array.isArray(M.passos) ? M.passos : [];
    return PADRAO.passos.map(function (p, i) {
      var m = lista.filter(function (x) { return x && (Number(x.numero || x.n || x.id) === p.n); })[0] || lista[i] || {};
      return {
        n: p.n, grupos: p.grupos,
        nome: primeiroTexto(m.nome, m.titulo) || p.nome,
        pergunta: primeiroTexto(m.pergunta, m.responde, m.oQueResponde) || p.pergunta,
      };
    });
  }

  // Catálogo de regras: aceita lista ou objeto indexado pelo código.
  function regraCat(codigo) {
    var M = metodo();
    var cats = [M.regras, M.catalogo, M.catalogoRegras, M.regrasCatalogo];
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      if (!c) continue;
      if (Array.isArray(c)) {
        var r = c.filter(function (x) { return x && (x.codigo === codigo || x.id === codigo || x.code === codigo); })[0];
        if (r) return r;
      } else if (typeof c === "object" && c[codigo] && typeof c[codigo] === "object") return c[codigo];
    }
    return null;
  }
  function nomeRegra(codigo) {
    var r = regraCat(codigo);
    return primeiroTexto(r && r.nome, r && r.titulo, r && r.label) || PADRAO.nomes[codigo] || codigo;
  }

  function chave(v) {
    return String(v == null ? "" : v).trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/\(.*$/, "").trim().replace(/[^a-z0-9.]+/g, "_").replace(/^_+|_+$/g, "");
  }
  function humanizar(v) {
    var s = String(v).replace(/_/g, " ").trim();
    var trocas = { nao: "não", so: "só", integro: "íntegro", evidencia: "evidência", edicao: "edição", publicacao: "publicação",
      selecao: "seleção", compativel: "compatível", indisponivel: "indisponível", verificavel: "verificável", aplicavel: "aplicável", a: "a" };
    s = s.split(" ").map(function (w) { return trocas[w.toLowerCase()] || w; }).join(" ");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function lerRotulo(fonte, valor) {
    if (!fonte) return "";
    if (Array.isArray(fonte)) {
      var it = fonte.filter(function (x) { return x && typeof x === "object" && [x.valor, x.id, x.codigo, x.chave, x.value].indexOf(valor) >= 0; })[0];
      return it ? primeiroTexto(it.rotulo, it.label, it.nome) : "";
    }
    if (typeof fonte === "object") {
      var v = fonte[valor];
      if (typeof v === "string") return v;
      if (v && typeof v === "object") return primeiroTexto(v.rotulo, v.label, v.nome);
    }
    return "";
  }
  // Rótulo PT-BR de um resultado: catálogo da regra > mapas de DAMMA_METODO > padrão > humanizar.
  function rotulo(valor, codigo) {
    if (valor == null || valor === "") return "";
    if (typeof valor !== "string") valor = String(valor);
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return dataBR(valor);
    var k = chave(valor);
    var r = codigo ? regraCat(codigo) : null;
    var achado = r ? (lerRotulo(r.resultados, valor) || lerRotulo(r.resultadosPermitidos, valor) || lerRotulo(r.rotulos, valor) || lerRotulo(r.resultados, k)) : "";
    if (achado) return achado;
    var M = metodo();
    var mapas = [M.rotulos, M.labels, M.rotulosResultados, M.rotulosResultado, M.vereditos, M.rotulosVereditos, M.consolidacao, M.rotulosConsolidacao, M.resultados];
    for (var i = 0; i < mapas.length; i++) {
      var m = mapas[i];
      if (!m || typeof m !== "object") continue;
      achado = lerRotulo(m, valor) || lerRotulo(m, k);
      if (!achado && !Array.isArray(m)) {
        for (var sub in m) {
          if (m[sub] && typeof m[sub] === "object") { achado = lerRotulo(m[sub], valor) || lerRotulo(m[sub], k); if (achado) break; }
        }
      }
      if (achado) return achado;
    }
    if (PADRAO.rotulos[k]) return PADRAO.rotulos[k];
    // Texto livre (ex.: "Íntegro (coleta simples, a confirmar com coleta forense)") sai como veio.
    return /\s/.test(valor) ? valor : humanizar(valor);
  }

  // ---------------------------------------------------------------------------
  // TOM DE CADA RESULTADO (um só lugar). Nunca só cor: cada tom tem ícone e texto.
  //   positivo     neutro claro, ícone check
  //   atencao      âmbar, ícone alerta (indício, diferença de forma, anacronismo…)
  //   negativo     vermelho, ícone x (alterado, não confere, refutada…)
  //   inconclusivo cinza tracejado, ícone interrogação (inconclusivo, não executado…)
  // ---------------------------------------------------------------------------
  var TONS = {
    positivo: { icone: "check" }, atencao: { icone: "alerta" },
    negativo: { icone: "x" }, inconclusivo: { icone: "interrogacao" },
  };
  function tom(valor) {
    var k = chave(valor);
    if (!k) return "inconclusivo";
    if (/^\d{4}_\d{2}_\d{2}$/.test(k) || /^\d{4}-\d{2}-\d{2}$/.test(String(valor).trim())) return "positivo"; // JO6 data lida
    var inconcl = ["inconclusivo", "nao_executado", "nao_localizada", "acervo_indisponivel", "evidencia_insuficiente", "nao_atestada",
      "nao_confirmada", "nao_encontrada", "nao_verificavel", "nao_aplicavel", "nao_se_aplica", "sem_autoria_declarada", "ausente",
      "falhou", "aguardando", "nao_disparou", "nao_dispara"];
    var negativos = ["alterado", "nao_confere", "refutada", "nao_corresponde", "alterada_sem_nota", "incoerente"];
    var atencao = ["so_forma", "sinal", "misto", "anacronismo", "descompasso_temporal", "corresponde_parcial", "alterada_com_nota",
      "diverge", "conflitante", "evidencia_conflitante", "localizada_em_outra_edicao", "corresponde_a_outra_edicao", "dispara",
      "disparou", "regular", "ruim"];
    var positivos = ["confere", "identico", "integro", "corresponde", "sustentada", "sem_alteracao", "sem_anacronismo", "sem_sinal",
      "coerente", "localizada", "coletada", "atestada_por_terceiro", "confirmada", "contexto_compativel", "encontrada", "boa", "conclui", "indica"];
    function comeca(lista) { return lista.some(function (p) { return k === p || k.indexOf(p + "_") === 0; }); }
    if (comeca(inconcl)) return "inconclusivo";
    if (comeca(negativos)) return "negativo";
    if (comeca(atencao)) return "atencao";
    if (comeca(positivos)) return "positivo";
    return "inconclusivo";
  }

  var SITUACOES = {
    rodado: { rotulo: "Rodado", tom: "positivo" },
    rodado_em_parte: { rotulo: "Rodado em parte", tom: "atencao" },
    a_rodar: { rotulo: "A rodar", tom: "inconclusivo" },
  };
  var TIPOS = [
    { id: "url", nome: "URL", icone: "link", texto: "Matéria publicada em um endereço na internet." },
    // Formatos futuros: aparecem desativados, com "Em breve".
    { id: "texto", nome: "Texto", icone: "texto", texto: "Trecho colado: post, mensagem ou parágrafo.", embreve: true },
    { id: "print", nome: "Print", icone: "imagem", texto: "Captura de tela de site, rede ou mensagem.", embreve: true },
    { id: "recorte", nome: "Recorte de jornal impresso", icone: "jornal", texto: "Recorte, foto ou print de página, ou transcrição de jornal impresso.", embreve: true },
    { id: "video", nome: "Vídeo", icone: "video", texto: "Notícia em vídeo.", embreve: true },
  ];
  var TIPO_ENTRADA_LAUDO = { url: "URL", texto: "Texto", print: "Print", recorte: "Recorte", print_pagina: "Print de página", transcricao: "Transcrição" };
  // Casos de teste da bateria de 28/11/2026: desligados no site publicado. Para a equipe, mude para true.
  var MOSTRAR_CASOS = false;
  var AGUARDANDO = "ainda não disponível";
  var CHAVE_HISTORICO = "damma-mvp:analises";
  var CHAVE_JSON = "damma-mvp:json-colado";
  var DURACAO_TOTAL = 6000;

  var ICONES = {
    mais: '<path d="M12 5v14M5 12h14"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    texto: '<path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>',
    imagem: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    jornal: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
    video: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>',
    interrogacao: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17.2v.1"/>',
    copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    imprimir: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    baixar: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    chaves: '<path d="M8 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M16 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"/>',
    tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
    historico: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  };

  // ---------------------------------------------------------------------------
  // FERRAMENTAS
  // ---------------------------------------------------------------------------
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === "class") e.className = v;
        else if (k === "text") e.textContent = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? "" : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) anexar(e, arguments[i]);
    return e;
  }
  function anexar(pai, filho) {
    if (filho == null || filho === false) return;
    if (Array.isArray(filho)) { filho.forEach(function (f) { anexar(pai, f); }); return; }
    if (typeof filho === "string" || typeof filho === "number") {
      // <pre> mostra os dados técnicos como estão; o resto passa pela linguagem comum.
      pai.appendChild(document.createTextNode(pai.tagName === "PRE" ? String(filho) : linguagemComum(String(filho))));
      return;
    }
    pai.appendChild(filho);
  }
  // Textos que vêm dos casos e das regras citam o sistema interno: troca na exibição.
  // Cada verificação como pergunta, e o que costuma ser consultado nela. O código da regra é interno.
  var PERGUNTAS = {
    JO1: ["O site é mesmo o do veículo?", "Endereço do site, comparado com os veículos conhecidos (G1, Folha, Estadão)."],
    JO2: ["Guardamos uma cópia da página?", "A página no endereço informado."],
    JO3: ["O texto recebido é igual ao publicado?", "O texto recebido e o texto publicado pelo veículo."],
    JO4: ["A matéria está no site do veículo?", "O site do veículo e arquivos da web (Wayback Machine e Arquivo.pt)."],
    JO5: ["Quem assina a matéria?", "A assinatura e os dados de autoria da página."],
    JO6: ["Qual a data de publicação declarada?", "A data informada pela própria página."],
    JO7: ["Há registro independente de que a página já existia?", "Wayback Machine e Arquivo.pt."],
    JO8: ["A matéria mudou depois de publicada?", "A versão atual e a mais antiga guardada nos arquivos da web."],
    JO9: ["Há sinais de texto gerado por inteligência artificial?", "O texto da matéria."],
    JO10: ["De onde veio: conclusão", ""],
    JO11: ["Há algum detalhe fora de época?", "Cargos, órgãos, leis, moedas e termos citados, comparados com a data."],
    CF1: ["Quais afirmações dá para checar?", "O texto da matéria."],
    CF2: ["Agências de checagem já checaram?", "Lupa, Aos Fatos, Estadão Verifica e UOL Confere."],
    CF3: ["Que fontes confirmam ou contestam?", "Fontes oficiais, outros veículos e registros públicos."],
    CF4: ["Qual a conclusão sobre cada afirmação?", ""],
    HI1: ["Achamos a edição no arquivo do jornal?", "O acervo digital do jornal."],
    HI2: ["O texto bate com a página impressa?", "O texto da página digitalizada da edição."],
    HI3: ["Data, dia da semana e número da edição batem?", "O cabeçalho da edição e o calendário."],
    HI5: ["Circulou no tempo certo?", "Como e quando o conteúdo circulou."],
    HI6: ["Outro arquivo público confirma a edição?", "A Hemeroteca Digital Brasileira."],
    HI7: ["Histórico: conclusão", ""],
    "4.0": ["Cruzamento dos resultados", ""],
  };
  // Nomes curtos para trocar códigos que apareçam em textos livres (observações do executor).
  var NOMES_CURTOS = {
    JO1: "conferência do site", JO2: "cópia da página", JO3: "comparação do texto", JO4: "busca no site do veículo",
    JO5: "autoria", JO6: "data declarada", JO7: "registro independente", JO8: "alterações depois de publicada",
    JO9: "sinais de IA", JO10: "conclusão sobre de onde veio", JO11: "detalhe fora de época",
    CF1: "lista de afirmações", CF2: "checagens publicadas", CF3: "fontes", CF4: "conclusão da afirmação",
    HI1: "busca da edição", HI2: "comparação com a página impressa", HI3: "dados da edição", HI5: "contexto de circulação",
    HI6: "confirmação em arquivo público", HI7: "conclusão do histórico",
  };
  function perguntaDe(codigo) { return (PERGUNTAS[codigo] || [])[0] || nomeRegra(codigo); }
  function consultadoDe(codigo) { return (PERGUNTAS[codigo] || [])[1] || ""; }

  function linguagemComum(t) {
    return t
      .replace(/,?\s*\[?DECIS[ÃA]O D[AO] [A-ZÁÉÍÓÚ]+\]?/g, "")
      .replace(/\s*\((?:ver |conforme )?se[çc](?:ão|ões) [0-9][^)]*\)/gi, "")
      .replace(/;?\s*(?:(?:na|da|pela|conforme a) )?se[çc](?:ão|ões) [0-9]+(?:\.[0-9]+)?(?: e [0-9]+(?:\.[0-9]+)?)?(?=[\s:;,.)]|$)/gi, "")
      .replace(/\b(get_research|search_web)\b/g, "a ferramenta de busca")
      .replace(/\s*Argumento enviado:[^.]*(?:\.|$)/g, "")
      .replace(/ ?\bv0\.2\b/g, "")
      .replace(/\.\.(?!\.)/g, ".").replace(/\(\s*[;:,]\s*/g, "(").replace(/\s+([:;,.])/g, "$1")
      .replace(/\b((?:a|da|na|pela) )?regra ((?:JO|HI|CF)\d{1,2})\b/g, function (m, prep, c) { return NOMES_CURTOS[c] ? (prep || "") + NOMES_CURTOS[c] : m; })
      .replace(/\b(JO|HI|CF)(\d{1,2})\b/g, function (m) { return NOMES_CURTOS[m] || m; })
      .replace(/\b(revis[ãa]o integrada )?4\.0(?=[\s:),;]|\.(?!\d)|$)/g, "revisão integrada")
      .replace(/Bateria de testes no Cortex/g, "Casos de teste")
      .replace(/Aguardando JSON do Cortex/g, "Ainda não disponível")
      .replace(/aguardando JSON do Cortex/g, "ainda não disponível")
      .replace(/Não executado: ferramentas não retornam/g, "Não verificado")
      .replace(/não executado: ferramentas não retornam/g, "não verificado")
      .replace(/Acervo do Cortex/g, "Acervo")
      .replace(/origem Cortex\b/g, "origem do motor de análise")
      .replace(/ (?:no|do|pelo) Cortex\b/g, "")
      .replace(/\bCortex\b/g, "motor de análise");
  }
  function icone(nome, classe) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("class", "ic" + (classe ? " " + classe : ""));
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.innerHTML = ICONES[nome] || "";
    return s;
  }
  function dataBR(iso) {
    if (!iso) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
    return m ? m[3] + "/" + m[2] + "/" + m[1] : String(iso);
  }
  function dataHoraBR(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    try {
      return d.toLocaleDateString("pt-BR") + ", " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    } catch (e) { return dataBR(iso); }
  }
  function plural(n, um, varios) { return n + " " + (n === 1 ? um : varios); }
  function vazio(v) {
    if (v == null) return true;
    if (typeof v === "string") return !v.trim();
    if (Array.isArray(v)) return !v.filter(function (x) { return !vazio(x); }).length;
    if (typeof v === "object") return !Object.keys(v).length;
    return false;
  }
  function obj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  function movimentoReduzido() {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
  }
  function avisar(texto) {
    var a = document.getElementById("aviso-flutuante");
    if (!a) return;
    a.textContent = texto;
    a.classList.add("visivel");
    clearTimeout(avisar.t);
    avisar.t = setTimeout(function () { a.classList.remove("visivel"); }, 2400);
  }
  // Região viva persistente (#anuncio). Com movimento reduzido, o texto entra depois de um instante.
  function anunciar(texto, atrasar) {
    var r = document.getElementById("anuncio");
    if (!r) return;
    if (!atrasar) { r.textContent = texto; return; }
    var geracao = estado.geracao;
    estado.timers.push(setTimeout(function () { if (geracao === estado.geracao) r.textContent = texto; }, 50));
  }
  // Lê o que foi colado como endereço http(s); sem esquema, assume https://.
  function lerUrl(texto) {
    var t = String(texto || "").trim();
    if (!t || /\s/.test(t)) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = "https://" + t.replace(/^\/+/, "");
    try {
      var u = new URL(t);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      // Tira parâmetros de rastreamento de anúncio e de redes (não mudam a matéria).
      Array.from(u.searchParams.keys()).forEach(function (k) {
        if (/^(utm_|gad_|fbclid$|gclid$|gbraid$|wbraid$|msclkid$|mc_[ce]id$|igshid$|_hs)/i.test(k)) u.searchParams.delete(k);
      });
      if (!/^[^.]+(\.[^.]+)+$/.test(u.hostname)) return null;
      return u;
    } catch (e) { return null; }
  }
  function chaveUrl(u) { return u.hostname.replace(/^www\./, "").toLowerCase() + u.pathname.replace(/\/+$/, ""); }
  function mesmaUrl(texto, u) { var a = vazio(texto) ? null : lerUrl(texto); return !!a && chaveUrl(a) === chaveUrl(u); }

  function tipoDe(id) { return TIPOS.filter(function (t) { return t.id === id; })[0]; }

  // Selo de resultado: ícone + texto, nunca só cor.
  function selo(valor, codigo, textoForcado) {
    var t = vazio(valor) ? "inconclusivo" : tom(valor);
    var texto = textoForcado || (vazio(valor) ? "Ainda não disponível" : rotulo(valor, codigo));
    return h("span", { class: "estado estado-" + t + (vazio(valor) ? " estado-aguardando" : "") }, icone(TONS[t].icone), texto);
  }
  function seloSituacao(s) {
    var d = SITUACOES[s] || { rotulo: humanizar(s || "a_rodar"), tom: "inconclusivo" };
    return h("span", { class: "estado estado-" + d.tom }, icone(TONS[d.tom].icone), d.rotulo);
  }
  function tagNatureza(n) {
    var k = chave(n);
    if (!k) return null;
    var forte = /forte/.test(k);
    var base = k.indexOf("conclui") === 0 ? "conclui" : k.indexOf("indica") === 0 ? "indica" : "";
    if (!base) return h("span", { class: "natureza" }, String(n));
    return h("span", { class: "natureza natureza-" + base, title: base === "conclui" ? "Conclusão firme" : "Indício, não conclusão firme" },
      base === "conclui" ? "conclusão firme" : forte ? "indício forte" : "indício");
  }

  // ---------------------------------------------------------------------------
  // DADOS (defensivo: a página funciona mesmo se algum arquivo faltar)
  // ---------------------------------------------------------------------------
  function casos() {
    var c = window.DAMMA_CASOS;
    return Array.isArray(c) ? c.filter(function (x) { return x && x.id; }) : [];
  }
  function casoPorId(id) {
    var alvo = String(id || "").toLowerCase();
    return casos().filter(function (c) { return String(c.id).toLowerCase() === alvo; })[0] || null;
  }
  function codigoDe(caso) { return (caso && (caso.codigo || String(caso.id).toUpperCase())) || ""; }
  function regras() { return window.DAMMA_REGRAS && typeof window.DAMMA_REGRAS === "object" ? window.DAMMA_REGRAS : {}; }

  // Laudo do caso: o que regras.avaliar devolve; se faltar ou falhar, caso.laudo.
  function laudoDe(caso) {
    if (!caso || caso.situacao === "a_rodar") return null;
    var r = regras();
    if (typeof r.avaliar === "function") {
      try {
        var v = r.avaliar(caso);
        if (v && typeof v === "object" && (v.procedencia || v.modo || v.entrada)) return v;
      } catch (e) { /* usa caso.laudo */ }
    }
    return caso.laudo && typeof caso.laudo === "object" ? caso.laudo : null;
  }
  function historicoAplicado(laudo) { return !!(laudo && laudo.historico && laudo.historico.aplicado); }

  // Resultado de uma regra no laudo (objeto { resultado, evidencia, natureza, observacao }).
  function resultadoRegra(laudo, codigo) {
    var p = obj(laudo && laudo.procedencia), hi = obj(laudo && laudo.historico);
    var grupos = [obj(p.identidade), obj(p.integridade), obj(p.sinais_ia)];
    for (var i = 0; i < grupos.length; i++) if (grupos[i][codigo]) return obj(grupos[i][codigo]);
    if (/^HI/.test(codigo) && hi[codigo]) return obj(hi[codigo]);
    return null;
  }
  function valorDe(r) {
    if (!r) return "";
    var v = r.resultado;
    if (v && typeof v === "object") v = v.valor || v.resultado || "";
    return v == null ? "" : String(v);
  }
  function afirmacoes(laudo) {
    var c = obj(laudo && laudo.checagem);
    return Array.isArray(c.afirmacoes) ? c.afirmacoes.filter(function (a) { return a && typeof a === "object"; }) : [];
  }
  function revisaoLista(laudo) {
    var r = laudo && laudo.revisao_integrada;
    if (Array.isArray(r)) return r.filter(function (x) { return !vazio(x); });
    return [];
  }
  function revisaoMotivo(laudo) {
    var r = laudo && laudo.revisao_integrada;
    if (typeof r === "string" && r.trim()) return r.trim();
    var r = regras();
    if (typeof r.revisaoIntegrada === "function") {
      try { var ri = r.revisaoIntegrada(laudo); if (ri && typeof ri.motivo === "string" && ri.motivo.trim()) return ri.motivo.trim(); } catch (e) { /* texto padrão */ }
    }
    return "Nenhum trecho alterado ou diferente do original contém uma das afirmações checadas, por isso não há o que cruzar.";
  }

  function comPonto(t) {
    t = String(t || "").trim();
    return t && !/[.?!]$/.test(t) ? t + "." : t;
  }

  // Resumo de cada regra para a trilha da análise.
  function resumoRegra(laudo, codigo) {
    if (codigo === "LAUDO") return { valor: "gerado", texto: "Laudo gerado", tom: "positivo" };
    if (/^HI/.test(codigo) && codigo !== "HI7" && !historicoAplicado(laudo)) return { valor: "nao_aplicavel", texto: "Não se aplica", tom: "inconclusivo" };
    if (codigo === "JO10") return { valor: obj(laudo.procedencia).resultado };
    if (codigo === "HI7") return historicoAplicado(laudo) ? { valor: obj(laudo.historico).resultado } : { valor: "nao_aplicavel", texto: "Histórico não se aplica", tom: "inconclusivo" };
    if (codigo === "4.0") {
      return revisaoLista(laudo).length ? { valor: "dispara", texto: "Dispara (" + revisaoLista(laudo).length + ")" } : { valor: "nao_dispara", texto: "Não dispara" };
    }
    var afs = afirmacoes(laudo);
    if (codigo === "CF1") return afs.length ? { valor: "ok", texto: plural(afs.length, "afirmação listada", "afirmações listadas"), tom: "positivo" } : { valor: "", texto: "Afirmações ainda não disponíveis" };
    if (codigo === "CF2" || codigo === "CF3") {
      var r = regraTemNaoExecutado(laudo, codigo);
      return r ? { valor: "nao_executado", texto: "Não verificado" } : { valor: "", texto: "Detalhe por afirmação no laudo", tom: "inconclusivo" };
    }
    if (codigo === "CF4") {
      if (!afs.length) return { valor: "", texto: "Ainda não disponível" };
      var cont = {};
      afs.forEach(function (a) { if (a.veredito) cont[a.veredito] = (cont[a.veredito] || 0) + 1; });
      var ks = Object.keys(cont);
      return { valor: ks.length === 1 ? ks[0] : ks.length ? "misto" : "", texto: ks.map(function (k) { return cont[k] + " " + rotulo(k, "CF4").toLowerCase(); }).join(" · ") || "Ainda não disponível" };
    }
    return { valor: valorDe(resultadoRegra(laudo, codigo)) };
  }
  // CF2/CF3 não executados: procurado nas afirmações (checagens_cf2 vazias) e nas observações do laudo.
  function regraTemNaoExecutado(laudo, codigo) {
    var texto = JSON.stringify(laudo || {});
    var re = new RegExp(codigo + "[^\"]{0,80}n[aã]o executad", "i");
    if (re.test(texto)) return /ferramentas n[aã]o retornam/i.test(texto) ? "ferramentas não retornam" : true;
    return false;
  }

  // Conferência automática JO10 / HI7 com DAMMA_REGRAS.consolidar* (devolvem { resultado, motivo } ou um texto).
  function conferencia(laudo, qual) {
    var r = regras();
    var fn = qual === "JO10" ? r.consolidarProcedencia : r.consolidarHistorico;
    var declarado = qual === "JO10" ? obj(laudo.procedencia).resultado : obj(laudo.historico).resultado;
    if (typeof fn !== "function") return { estado: "indisponivel" };
    try {
      var saida = fn(laudo);
      var valor = saida, motivo = "", bate = null;
      if (saida && typeof saida === "object") {
        valor = saida.resultado != null ? saida.resultado : saida.valor;
        motivo = typeof saida.motivo === "string" ? saida.motivo : "";
        if (typeof saida.bate === "boolean") bate = saida.bate;
      }
      if (vazio(valor) && bate == null) return { estado: "sem_resultado", motivo: motivo };
      if (vazio(declarado) && bate == null) return { estado: "sem_declarado", valor: valor, motivo: motivo };
      if (bate == null) bate = chave(valor) === chave(declarado) || String(valor) === String(declarado);
      return { estado: bate ? "bate" : "nao_bate", valor: valor, motivo: motivo };
    } catch (e) { return { estado: "indisponivel" }; }
  }
  function linhaConferencia(laudo, qual) {
    var c = conferencia(laudo, qual);
    var motivo = c.motivo ? h("small", null, c.motivo) : null;
    if (c.estado === "indisponivel") return h("div", { class: "conferencia conferencia-indisponivel" }, icone("interrogacao"), h("p", null, "Conferência automática indisponível nesta página."));
    if (c.estado === "sem_resultado") return h("div", { class: "conferencia conferencia-indisponivel" }, icone("interrogacao"), h("p", null, "Conferência automática: os dados deste laudo não bastam para fechar a conclusão.", motivo));
    if (c.estado === "sem_declarado") return h("div", { class: "conferencia conferencia-indisponivel" }, icone("interrogacao"), h("p", null, "Conferência automática: pelas regras da metodologia, a conclusão seria “" + rotulo(c.valor, qual) + "”. O laudo ainda não declara conclusão.", motivo));
    if (c.estado === "bate") return h("div", { class: "conferencia conferencia-bate" }, icone("check"), h("p", null, "Conferência automática: a conclusão segue as regras da metodologia.", motivo));
    return h("div", { class: "conferencia conferencia-nao-bate" }, icone("alerta"),
      h("p", null, "Conferência automática: a conclusão não segue as regras da metodologia" + (c.valor ? " (pelas regras seria: " + rotulo(c.valor, qual) + ")." : "."), motivo));
  }

  // Histórico local (localStorage sempre em try/catch).
  function lerLista(chaveLS) {
    try {
      var bruto = window.localStorage.getItem(chaveLS);
      var lista = bruto ? JSON.parse(bruto) : [];
      return Array.isArray(lista) ? lista : [];
    } catch (e) { return null; }
  }
  function gravarLista(chaveLS, lista) {
    try { window.localStorage.setItem(chaveLS, JSON.stringify(lista)); return true; } catch (e) { return false; }
  }
  function registrarAnalise(caso, laudo) {
    var lista = lerLista(CHAVE_HISTORICO);
    if (lista === null) return false;
    lista = lista.filter(function (x) { return x && x.id !== caso.id; });
    lista.push({ id: caso.id, codigo: codigoDe(caso), titulo: caso.titulo || "", procedencia: obj(laudo && laudo.procedencia).resultado || "", data: new Date().toISOString() });
    return gravarLista(CHAVE_HISTORICO, lista.slice(-50));
  }
  function guardarJson(laudo, extra) {
    var lista = lerLista(CHAVE_JSON);
    if (lista === null) return null;
    var id = "j" + Date.now().toString(36);
    var item = { id: id, data: new Date().toISOString(), laudo: laudo };
    if (extra) Object.keys(extra).forEach(function (k) { item[k] = extra[k]; });
    lista.push(item);
    return gravarLista(CHAVE_JSON, lista.slice(-20)) ? id : null;
  }
  function jsonGuardado(id) {
    var lista = lerLista(CHAVE_JSON) || [];
    return lista.filter(function (x) { return x && x.id === id; })[0] || null;
  }

  // ---------------------------------------------------------------------------
  // ESTADO E ROTEAMENTO
  // ---------------------------------------------------------------------------
  var estado = { tipo: null, casoId: null, timers: [], geracao: 0, rascunhoJson: "", rascunhoUrl: "" };
  var tela, migalhas;

  function limparTimers() {
    estado.timers.forEach(clearTimeout);
    estado.timers = [];
  }
  function rotaAtual() {
    var partes = (location.hash || "").replace(/^#\/?/, "").split("/").filter(Boolean).map(function (p) {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    var nome = partes[0] || "";
    // Casos de teste (#/bateria, #/analise/<id>, #/laudo/<id>) ficam desligados no site publicado: voltam para Nova análise.
    if (["nova", "minhas", "json"].indexOf(nome) >= 0 && partes.length === 1) return { nome: nome };
    if (nome === "json" && partes.length === 2) return { nome: "jsonGuardado", id: partes[1] };
    if (MOSTRAR_CASOS && (nome === "analise" || nome === "laudo") && partes.length === 2) return { nome: nome, id: partes[1] };
    if (MOSTRAR_CASOS && nome === "bateria" && partes.length === 1) return { nome: nome };
    return null;
  }

  function desenharMigalhas(itens) {
    migalhas.replaceChildren();
    itens.forEach(function (it, i) {
      if (i) migalhas.appendChild(h("span", { class: "sep", "aria-hidden": "true" }, "/"));
      migalhas.appendChild(it.href ? h("a", { href: it.href }, it.texto) : h("strong", { "aria-current": "page" }, it.texto));
    });
  }
  function marcarMenu(nome) {
    document.querySelectorAll(".menu-item[data-rota]").forEach(function (a) {
      var atual = a.getAttribute("data-rota") === nome;
      a.classList.toggle("atual", atual);
      if (atual) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function render() {
    var rota = rotaAtual();
    if (!rota) { location.replace("#/nova"); return; }
    limparTimers();
    estado.geracao++;
    var regiao = document.getElementById("anuncio");
    if (regiao) regiao.textContent = "";
    var telas = { nova: telaNova, analise: telaAnalise, laudo: telaLaudo, minhas: telaMinhas, bateria: telaBateria, json: telaJson, jsonGuardado: telaJsonGuardado };
    var r = telas[rota.nome](rota);
    var menu = { analise: "nova", laudo: "nova", jsonGuardado: "minhas" }[rota.nome] || rota.nome;
    marcarMenu(menu);
    desenharMigalhas(r.migalhas);
    document.title = r.titulo + " · DAMMA";
    tela.classList.remove("anim");
    var nos = [];
    (function juntar(x) { if (Array.isArray(x)) x.forEach(juntar); else if (x) nos.push(x); })(r.nos);
    tela.replaceChildren.apply(tela, nos);
    void tela.offsetWidth; // reinicia a animação de entrada
    tela.classList.add("anim");
    window.scrollTo(0, 0);
    var titulo = tela.querySelector("h1");
    if (titulo) { titulo.setAttribute("tabindex", "-1"); titulo.focus({ preventScroll: true }); }
    if (r.depois) r.depois();
  }

  function cabecalho(titulo, intro, extra) {
    return [
      h("div", { class: "cabeca" }, h("h1", null, titulo), extra || null),
      intro ? h("p", { class: "intro" }, intro) : null,
    ];
  }
  // acao: um href (vira <a>) ou uma função (vira <button>).
  function telaErro(titulo, texto, rotuloAcao, acao) {
    return h("div", { class: "estado-vazio" },
      h("div", { class: "icone-redondo" }, icone("interrogacao")),
      h("h2", null, titulo),
      h("p", null, texto),
      typeof acao === "function" ? h("button", { type: "button", class: "botao", onclick: acao }, rotuloAcao)
        : acao ? h("a", { class: "botao", href: acao }, rotuloAcao) : null);
  }
  function erroSemCasos() {
    return telaErro("Os casos de teste não carregaram",
      "Não foi possível ler os casos de teste desta demonstração. Recarregue a página. Se continuar, avise a equipe da DAMMA.",
      "Recarregar", function () { location.reload(); });
  }
  function erroCasoNaoEncontrado() {
    return telaErro("Este caso não existe",
      "O endereço aponta para um caso que não está entre os casos de teste. Escolha um caso para começar uma nova análise.",
      "Escolher um caso", "#/nova");
  }
  function erroARodar(caso) {
    return telaErro("O caso " + codigoDe(caso) + " ainda não rodou",
      "Este caso está entre os casos de teste, mas ainda não foi rodado com a metodologia. Por isso não tem laudo.",
      "Ver os casos de teste", "#/bateria");
  }

  // ---------------------------------------------------------------------------
  // #/nova
  // ---------------------------------------------------------------------------
  function telaNova() {
    var lista = casos();
    var base = { titulo: "Nova análise", migalhas: [{ texto: "Nova análise" }] };
    if (MOSTRAR_CASOS && !lista.length) {
      base.nos = cabecalho("Nova análise").concat(erroSemCasos());
      return base;
    }
    var caso0 = casoPorId(estado.casoId);
    if (estado.casoId && (!caso0 || caso0.situacao === "a_rodar")) estado.casoId = null;
    // Só URL está ativo: vem escolhido.
    var tipoAtivo = TIPOS.filter(function (t) { return !t.embreve; });
    var tAtual = tipoDe(estado.tipo);
    if (!tAtual || tAtual.embreve) estado.tipo = tipoAtivo.length ? tipoAtivo[0].id : null;
    if (caso0 && caso0.tipoInterface !== estado.tipo) estado.casoId = null;

    var passo2 = h("section", { class: "passo-nova", "aria-labelledby": "titulo-passo-2" });
    function doTipo(id) { return lista.filter(function (c) { return c.tipoInterface === id; }); }
    var tiposVisiveis = TIPOS;
    var cartoesTipo = tiposVisiveis.map(function (t) {
      if (t.embreve) {
        return h("button", {
          type: "button", class: "cartao tipo tipo-embreve", "aria-disabled": "true", "aria-describedby": "tipo-" + t.id + "-nota",
          onclick: function (ev) { ev.preventDefault(); avisar(t.nome + ": em breve. Por enquanto a análise aceita URL."); },
        },
          h("span", { class: "icone-redondo" }, icone(t.icone)),
          h("span", { class: "tipo-nome" }, t.nome),
          h("span", { class: "tipo-texto", id: "tipo-" + t.id + "-nota" }, t.texto),
          h("span", { class: "tipo-conta" }, h("span", { class: "tag" }, "Em breve")));
      }
      var n = doTipo(t.id).length;
      return h("button", {
        type: "button", class: "cartao clicavel tipo", "aria-pressed": String(estado.tipo === t.id), disabled: !n && t.id !== "url",
        onclick: function () { escolherTipo(t.id, true); },
      },
        h("span", { class: "icone-redondo" }, icone(t.icone)),
        h("span", { class: "tipo-nome" }, t.nome),
        h("span", { class: "tipo-texto" }, t.texto),
        h("span", { class: "tipo-conta" }, t.id === "url" ? "Disponível" : n ? plural(n, "caso", "casos") : ""));
    });

    function escolherTipo(id, focar) {
      estado.tipo = id;
      var lst = doTipo(id);
      var rodaveis = lst.filter(function (c) { return c.situacao !== "a_rodar"; });
      if (!rodaveis.some(function (c) { return c.id === estado.casoId; })) estado.casoId = rodaveis.length === 1 ? rodaveis[0].id : null;
      cartoesTipo.forEach(function (b, i) { if (!tiposVisiveis[i].embreve) b.setAttribute("aria-pressed", String(tiposVisiveis[i].id === id)); });
      desenharPasso2(lst);
      if (focar) {
        var alvo = passo2.querySelector("h2");
        if (alvo) {
          alvo.focus({ preventScroll: true });
          passo2.scrollIntoView({ behavior: movimentoReduzido() ? "auto" : "smooth", block: "start" });
        }
      }
    }

    function desenharPasso2(lst) {
      var t = tipoDe(estado.tipo);
      var dica = h("p", { class: "nota", id: "dica-iniciar" });
      var iniciar = h("button", {
        type: "button", class: "botao grande", "aria-describedby": "dica-iniciar",
        onclick: function () { if (estado.casoId) location.hash = "#/analise/" + encodeURIComponent(estado.casoId); },
      }, "Iniciar análise", icone("seta"));
      function atualizarAcao() {
        iniciar.disabled = !estado.casoId;
        dica.textContent = estado.casoId ? "Reprodução animada dos resultados dos casos de teste rodados em 28/11/2026; não representa o tempo de execução." : "Escolha um caso já rodado para continuar.";
      }
      var botoesCaso = lst.map(function (c) {
        var aRodar = c.situacao === "a_rodar";
        var idT = "caso-" + c.id + "-titulo";
        var b = h("button", {
          type: "button", class: "cartao clicavel escolha caso" + (aRodar ? " caso-a-rodar" : ""),
          "aria-pressed": aRodar ? null : String(estado.casoId === c.id), "aria-disabled": aRodar ? "true" : null,
          "aria-labelledby": idT, "aria-describedby": "caso-" + c.id + "-meta",
          onclick: function () {
            if (aRodar) { avisar("O caso " + codigoDe(c) + " ainda não rodou: sem laudo"); return; }
            estado.casoId = c.id;
            botoesCaso.forEach(function (x) { if (x.hasAttribute("aria-pressed")) x.setAttribute("aria-pressed", String(x === b)); });
            atualizarAcao();
          },
        },
          h("span", { class: "cartao-topo" },
            h("span", { class: "codigo" }, codigoDe(c)),
            h("span", { class: "caso-titulo", id: idT }, c.titulo || "Caso"),
            aRodar ? null : h("span", { class: "marca-escolha", "aria-hidden": "true" }, icone("check"))),
          c.descricao ? h("span", { class: "caso-descricao" }, c.descricao) : null,
          h("span", { class: "caso-meta", id: "caso-" + c.id + "-meta" },
            seloSituacao(c.situacao), c.bateria ? h("span", { class: "ponto-bloco" }, "Bloco " + c.bateria) : null));
        return b;
      });

      var ps = passos();
      var pacote = h("div", { class: "cartao pacote" },
        h("h3", null, "Passos da metodologia"),
        h("ol", { class: "lista-passos" }, ps.map(function (p) {
          return h("li", null,
            h("strong", null, p.n + ". " + p.nome),
            h("span", { class: "codigos" }, comPonto(p.pergunta)));
        })),
        h("p", { class: "nota" }, "Para URL roda o Jornalístico. O Histórico entra com os formatos de jornal impresso (recorte, foto ou print de página, transcrição), que chegam em breve."));

      var colar = h("a", { class: "cartao clicavel proprio-botao", href: "#/json" },
        h("span", { class: "icone-redondo" }, icone("chaves")),
        h("span", null, h("span", { class: "tipo-nome" }, "Tem um resultado para carregar?"),
          h("span", { class: "tipo-texto" }, "Carregue o resultado de uma análise para conferir e ver o laudo. Nada é enviado.")),
        icone("seta", "seta-linha"));

      var blocoUrl = t && t.id === "url" ? formularioUrl() : null;
      var listaCasos = h("div", { class: "lista-casos", id: "lista-casos" }, botoesCaso);

      if (blocoUrl) {
        // URL: só o campo. Os casos de teste não aparecem para quem usa o site.
        passo2.replaceChildren(
          h("div", { class: "secao-titulo" }, h("h2", { id: "titulo-passo-2", tabindex: "-1" }, h("span", { class: "passo-n" }, "2"), "Cole a URL da matéria")),
          blocoUrl,
          h("div", { class: "secao-titulo" }, h("h2", null, "O que roda na análise")),
          pacote);
        passo2.hidden = false;
        return;
      }
      passo2.replaceChildren(
        blocoUrl ? h("div", { class: "secao-titulo" },
          h("h2", { id: "titulo-passo-2", tabindex: "-1" }, h("span", { class: "passo-n" }, "2"), "Cole a URL da matéria")) : null,
        blocoUrl,
        h("div", { class: "secao-titulo" },
          h("h2", blocoUrl ? { id: "titulo-casos" } : { id: "titulo-passo-2", tabindex: "-1" },
            blocoUrl ? null : h("span", { class: "passo-n" }, "2"),
            blocoUrl ? "Ou escolha um caso de teste" : "Escolha um caso: " + (t ? t.nome.toLowerCase() : "")),
          h("span", null, plural(lst.length, "caso", "casos"))),
        listaCasos,
        h("div", { class: "acao-final" }, iniciar, dica),
        h("div", { class: "proprio" }, colar),
        h("div", { class: "secao-titulo" }, h("h2", null, "O que roda na análise")),
        pacote);
      passo2.hidden = false;
      atualizarAcao();
    }

    // Campo de URL: um endereço de caso conhecido abre o laudo dele; os demais vão para a análise no servidor.
    function formularioUrl() {
      var campo = h("input", {
        type: "url", id: "campo-url", class: "campo campo-url", name: "url", inputmode: "url",
        autocomplete: "off", autocapitalize: "off", spellcheck: "false",
        placeholder: "https://", "aria-describedby": "dica-url",
        value: estado.rascunhoUrl || "",
        oninput: function () { estado.rascunhoUrl = campo.value; if (campo.getAttribute("aria-invalid")) { campo.removeAttribute("aria-invalid"); campo.setAttribute("aria-describedby", "dica-url"); resposta.replaceChildren(); } },
      });
      var resposta = h("div", { class: "resposta-url", "aria-live": "polite" });
      var botao = h("button", { type: "submit", class: "botao grande" }, "Analisar URL", icone("seta"));
      // Quem paga a análise (modelo híbrido):
      //   - "chave": a chave da OpenAI da própria pessoa, enviada só no pedido (X-Openai-Key), nunca guardada no servidor;
      //   - "damma": a chave da DAMMA, mediante código de acesso (X-Damma-Acesso).
      // A chave fica nesta aba (sessionStorage) ou, se a pessoa pedir, neste aparelho (localStorage).
      function ler(chave) { try { return sessionStorage.getItem(chave) || localStorage.getItem(chave) || ""; } catch (e) { return ""; } }
      var lembrada = (function () { try { return !!localStorage.getItem("damma-openai-chave"); } catch (e) { return false; } })();
      var chave = h("input", { type: "password", id: "campo-chave", class: "campo campo-url", autocomplete: "off", spellcheck: "false",
        placeholder: "sk-…", "aria-describedby": "dica-chave", value: ler("damma-openai-chave"),
        oninput: function () { guardarChave(); } });
      var lembrar = h("input", { type: "checkbox", id: "lembrar-chave", checked: lembrada, onchange: function () { guardarChave(); } });
      function guardarChave() {
        var v = chave.value.trim();
        try {
          sessionStorage.setItem("damma-openai-chave", v);
          if (lembrar.checked && v) localStorage.setItem("damma-openai-chave", v); else localStorage.removeItem("damma-openai-chave");
        } catch (e) { /* só em memória */ }
      }
      var esquecer = h("button", { type: "button", class: "botao leve pequeno", onclick: function () {
        chave.value = ""; lembrar.checked = false;
        try { sessionStorage.removeItem("damma-openai-chave"); localStorage.removeItem("damma-openai-chave"); } catch (e) { /* nada guardado */ }
        avisar("Chave esquecida neste navegador"); chave.focus();
      } }, "Esquecer chave");
      var codigo = h("input", { type: "password", id: "campo-codigo", class: "campo campo-url", autocomplete: "off", "aria-describedby": "dica-codigo",
        value: (function () { try { return sessionStorage.getItem("damma-acesso") || ""; } catch (e) { return ""; } })(),
        oninput: function () { try { sessionStorage.setItem("damma-acesso", codigo.value); } catch (e) { /* só em memória */ } } });

      var painelChave = h("div", { class: "painel-pagamento" },
        h("label", { for: "campo-chave", class: "rotulo-campo" }, "Sua chave da OpenAI"),
        chave,
        h("div", { class: "linha-opcoes" },
          h("span", { class: "consentimento" }, lembrar, h("label", { for: "lembrar-chave" }, "Lembrar neste aparelho")),
          esquecer),
        h("p", { class: "nota", id: "dica-chave" },
          "A chave é usada só nesta análise: não fica guardada no servidor da DAMMA. O custo (alguns centavos por análise) cai na sua conta da OpenAI. ",
          "Crie uma chave só para isso, num projeto com limite de gasto, em ",
          h("a", { href: "https://platform.openai.com/api-keys", target: "_blank", rel: "noopener noreferrer" }, "platform.openai.com/api-keys"), "."));
      var notaCodigo = h("p", { class: "nota", id: "dica-codigo" }, "Peça o código à equipe DAMMA.");
      var blocoCodigoCampo = h("div", { class: "bloco-codigo" }, h("label", { for: "campo-codigo", class: "rotulo-campo" }, "Código de acesso"), codigo);
      var painelCodigo = h("div", { class: "painel-pagamento", hidden: true }, blocoCodigoCampo, notaCodigo);

      var modo = estado.modoPagamento || "chave";
      function opcao(valor, texto) {
        var r = h("input", { type: "radio", name: "pagamento", id: "pagamento-" + valor, value: valor, checked: modo === valor,
          onchange: function () { modo = estado.modoPagamento = valor; mostrarModo(); } });
        return h("span", { class: "opcao-pagamento" }, r, h("label", { for: "pagamento-" + valor }, texto));
      }
      var opcaoDamma = opcao("damma", "Código de acesso da DAMMA");
      var escolha = h("fieldset", { class: "escolha-pagamento", hidden: true },
        h("legend", { class: "rotulo-campo" }, "Como pagar a análise"),
        h("div", { class: "opcoes-pagamento" }, opcao("chave", "Minha chave da OpenAI"), opcaoDamma));
      function mostrarModo() {
        painelChave.hidden = modo !== "chave";
        painelCodigo.hidden = modo !== "damma";
      }
      var blocoPagamento = h("div", { class: "bloco-pagamento" }, escolha, painelChave, painelCodigo);
      mostrarModo();
      fetch("/api/status").then(function (r) { return r.ok ? r.json() : null; }).then(function (st) {
        if (!st || !st.chaveDamma) { modo = "chave"; mostrarModo(); return; } // só chave própria
        escolha.hidden = false;
        if (!st.codigoNecessario) { blocoCodigoCampo.hidden = true; notaCodigo.textContent = "Neste servidor, a chave da DAMMA está liberada sem código."; opcaoDamma.querySelector("label").textContent = "Chave da DAMMA"; }
      }, function () { /* sem servidor: o envio avisa */ });
      function erro(texto) {
        campo.setAttribute("aria-invalid", "true");
        campo.setAttribute("aria-describedby", "dica-url erro-url");
        resposta.replaceChildren(h("p", { class: "erro-url", id: "erro-url" }, h("span", { class: "estado estado-negativo" }, icone(TONS.negativo.icone), texto)));
        campo.focus();
      }
      function enviar(ev) {
        ev.preventDefault();
        var texto = campo.value.trim();
        if (!texto) { erro("Cole o endereço da matéria."); return; }
        var u = lerUrl(texto);
        if (!u) { erro("Isso não parece o endereço de um site. Confira se ele começa com http:// ou https://."); return; }
        campo.value = u.href; estado.rascunhoUrl = u.href;
        var achado = casos().filter(function (c) {
          return c.situacao !== "a_rodar" && c.tipoInterface === "url" && mesmaUrl(obj(obj(laudoDe(c)).entrada).url, u);
        })[0];
        if (achado && MOSTRAR_CASOS) { location.hash = "#/analise/" + encodeURIComponent(achado.id); return; }
        if (modo === "chave" && !/^sk-[A-Za-z0-9_-]{20,}$/.test(chave.value.trim())) {
          erroAnalise(chave.value.trim() ? "A chave da OpenAI não está no formato esperado: ela começa com sk- e é longa. Copie de novo do painel da OpenAI." : "Cole a sua chave da OpenAI para analisar.");
          chave.focus(); return;
        }
        analisar(u.href);
      }

      // Análise real: o servidor (servidor/dev.mjs) coleta a página, busca capturas nos arquivos da web
      // e aplica a metodologia v0.2 com um modelo de IA. O laudo volta no formato da seção 8.
      var analisando = false;
      function analisar(endereco) {
        if (analisando) return;
        analisando = true;
        botao.disabled = true; campo.readOnly = true;
        var geracao = estado.geracao;
        resposta.replaceChildren(h("div", { class: "cartao aviso-url", role: "status" },
          h("p", { class: "lendo" }, h("span", { class: "girando", "aria-hidden": "true" }), "Analisando a matéria…"),
          h("p", { class: "nota" }, "Coleta da página, busca nos arquivos da web (Wayback Machine e Arquivo.pt), checagem das afirmações e consolidação. Pode levar alguns minutos; não feche a página."),
          h("p", { class: "url-recebida" }, linkSeguro(endereco))));
        var cabecalhos = { "Content-Type": "application/json" };
        if (modo === "chave") cabecalhos["X-Openai-Key"] = chave.value.trim(); else cabecalhos["X-Damma-Acesso"] = codigo.value.trim();
        fetch("/api/analisar", { method: "POST", headers: cabecalhos, body: JSON.stringify({ url: endereco }) })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
              if (j.codigo === "chave" || j.codigo === "acesso") throw Object.assign(new Error(j.erro || "Acesso recusado."), { campo: j.codigo });
              if (!r.ok) throw new Error(j.erro || (r.status === 404 || r.status === 501 || r.status === 405 ? "SEM_SERVICO" : "A análise falhou (" + r.status + ")."));
              return j;
            });
          })
          .then(function (r) {
            analisando = false;
            var problemas = validar(r.laudo).concat(Array.isArray(r.problemas) ? r.problemas : []);
            problemas = problemas.filter(function (p, i) { return problemas.indexOf(p) === i; });
            var id = guardarJson(r.laudo, { origem: "url", url: r.url || endereco, problemas: problemas });
            if (!id) { botao.disabled = false; campo.readOnly = false; erroAnalise("O laudo ficou pronto, mas este navegador não deixa guardá-lo. Libere o armazenamento do site e tente de novo."); return; }
            if (geracao === estado.geracao) location.hash = "#/json/" + encodeURIComponent(id);
            else avisar("Análise pronta: veja em Minhas análises");
          })
          .catch(function (e) {
            analisando = false;
            if (geracao !== estado.geracao) return;
            botao.disabled = false; campo.readOnly = false;
            if (e && e.campo) { erroAnalise(e.message); (modo === "chave" ? chave : codigo).focus(); return; }
            if (e && e.message === "SEM_SERVICO" || e instanceof TypeError) semServico(endereco);
            else erroAnalise(e.message);
          });
      }
      function erroAnalise(texto) {
        resposta.replaceChildren(h("div", { class: "cartao aviso-url", role: "alert" },
          h("h3", null, h("span", { class: "estado estado-negativo" }, icone(TONS.negativo.icone), "A análise não foi concluída")),
          h("p", null, texto)));
      }
      function semServico(endereco) {
        resposta.replaceChildren(h("div", { class: "cartao aviso-url", role: "status" },
          h("h3", null, h("span", { class: "estado estado-inconclusivo" }, icone(TONS.inconclusivo.icone), "Análise indisponível no momento")),
          h("p", null, "O serviço de análise não respondeu. Nada foi enviado e nenhum resultado foi gerado. Tente de novo em alguns minutos."),
          h("p", { class: "url-recebida" }, linkSeguro(endereco))));
      }
      return h("form", { class: "form-url", novalidate: true, onsubmit: enviar },
        h("label", { for: "campo-url", class: "rotulo-campo" }, "Endereço da matéria"),
        h("div", { class: "linha-url" }, campo, botao),
        h("p", { class: "nota", id: "dica-url" }, "Cole o link de uma notícia publicada em site. A DAMMA coleta a página e aplica a sua metodologia; a análise usa um modelo de IA e pode levar alguns minutos."),
        blocoPagamento,
        resposta);
    }

    passo2.hidden = true;
    base.nos = cabecalho("Nova análise", "Cole o link de uma matéria. O laudo mostra de onde veio o conteúdo e a checagem das afirmações, cada parte com a sua conclusão, e termina com um resumo.")
      .concat([
        h("section", { class: "passo-nova", "aria-labelledby": "titulo-passo-1" },
          h("div", { class: "secao-titulo primeira" }, h("h2", { id: "titulo-passo-1" }, h("span", { class: "passo-n" }, "1"), "Tipo de conteúdo")),
          h("div", { class: "grade-tipos tipos" }, cartoesTipo)),
        passo2,
      ]);
    base.depois = function () { if (estado.tipo && (estado.tipo === "url" || doTipo(estado.tipo).length)) escolherTipo(estado.tipo, false); };
    return base;
  }

  // ---------------------------------------------------------------------------
  // #/analise/<id>
  // ---------------------------------------------------------------------------
  function telaAnalise(rota) {
    var base = { titulo: "Análise", migalhas: [{ texto: "Nova análise", href: "#/nova" }, { texto: "Análise" }] };
    if (!casos().length) { base.nos = cabecalho("Análise").concat(erroSemCasos()); return base; }
    var caso = casoPorId(rota.id);
    if (!caso) { base.nos = cabecalho("Análise").concat(erroCasoNaoEncontrado()); return base; }
    var codigo = codigoDe(caso);
    base.migalhas[1].texto = "Análise " + codigo;
    base.titulo = "Análise " + codigo;
    estado.tipo = caso.tipoInterface; estado.casoId = caso.id;
    var laudo = laudoDe(caso);
    if (!laudo) { base.nos = cabecalho("Análise " + codigo).concat(caso.situacao === "a_rodar" ? erroARodar(caso) : telaErro("Este caso não tem laudo", "O caso existe, mas o laudo não carregou.", "Escolher outro caso", "#/nova")); return base; }
    var hist = historicoAplicado(laudo);
    var executado = obj(laudo.executado_por);

    var itens = [];   // regras, em ordem
    var blocosPasso = []; // { li, de, ate }
    var listaPassos = h("ol", { class: "trilha-passos" }, passos().map(function (p) {
      var de = itens.length;
      var grupos = p.grupos.map(function (g) {
        var fora = g.historico && !hist;
        return h("div", { class: "grupo-regras" + (fora ? " fora" : "") },
          g.nome ? h("span", { class: "rotulo-grupo" }, g.nome + (fora ? " · não se aplica a esta entrada" : "")) : null,
          fora ? null : h("ol", { class: "trilha" }, g.regras.map(function (codigoRegra) {
            var res = resumoRegra(laudo, codigoRegra);
            var t = res.tom || (vazio(res.valor) ? "inconclusivo" : tom(res.valor));
            var texto = res.texto || (vazio(res.valor) ? "Ainda não disponível" : rotulo(res.valor, codigoRegra));
            var li = h("li", { class: "item-trilha pendente", "data-sem-resultado": vazio(res.valor) && !res.tom ? "" : null },
              h("span", { class: "marcador", "aria-hidden": "true" }, icone("check")),
              h("div", { class: "item-corpo" },
                h("span", { class: "item-nome" }, codigoRegra === "LAUDO" ? nomeRegra(codigoRegra) : perguntaDe(codigoRegra)),
                h("span", { class: "item-estado sr-only" }, "pendente"),
                h("div", { class: "item-nota" }, h("span", { class: "estado estado-" + t + (vazio(res.valor) && !res.tom ? " estado-aguardando" : "") }, icone(TONS[t].icone), texto))));
            itens.push(li);
            return li;
          })));
      });
      var feitoPor = executado["passo" + p.n];
      var li = h("li", { class: "passo-trilha" },
        h("div", { class: "passo-cabeca" },
          h("span", { class: "passo-n" }, String(p.n)),
          h("div", null, h("h3", null, p.nome), h("p", { class: "nota" }, comPonto(p.pergunta) + (feitoPor ? " Executado por: " + feitoPor + "." : "")))),
        grupos);
      blocosPasso.push({ li: li, de: de, ate: itens.length - 1 });
      return li;
    }));

    var total = itens.length;
    var barra = h("div", { class: "progresso-barra" });
    var progresso = h("div", { class: "progresso", role: "progressbar", "aria-label": "Progresso da análise", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": "0" }, barra);
    var contagem = h("span", { class: "progresso-texto", "aria-hidden": "true" }, "0 de " + total);
    var titulo = h("h1", null, "Reprodução da análise");
    var proc = obj(laudo.procedencia).resultado;
    var final = h("div", { class: "cartao final", hidden: true },
      h("div", { class: "cartao-topo" }, h("h2", null, "O laudo está pronto")),
      h("div", { class: "conclusoes-curtas" },
        h("span", null, h("small", null, "De onde veio"), selo(proc, "JO10")),
        hist ? h("span", null, h("small", null, "Histórico"), selo(obj(laudo.historico).resultado, "HI7")) : null,
        h("span", null, h("small", null, "Afirmações"), resumoAfirmacoesSelo(laudo))),
      h("div", { class: "acoes" }, h("a", {
        class: "botao grande", href: "#/laudo/" + encodeURIComponent(caso.id),
        // replace: voltar do laudo não repete a análise.
        onclick: function (ev) { ev.preventDefault(); location.replace("#/laudo/" + encodeURIComponent(caso.id)); },
      }, "Ver laudo", icone("seta"))));

    function marcar(i, classe) {
      var li = itens[i];
      if (!li) return;
      li.className = "item-trilha " + classe;
      li.querySelector(".item-estado").textContent = classe === "feito" ? (li.hasAttribute("data-sem-resultado") ? "sem resultado registrado" : "concluído") : classe === "ativo" ? "em andamento" : "pendente";
      if (classe === "feito") blocosPasso.forEach(function (b) { if (i >= b.ate) b.li.classList.add("feito"); });
    }
    function atualizarProgresso(n) {
      progresso.setAttribute("aria-valuenow", String(n));
      progresso.setAttribute("aria-valuetext", n + " de " + total + " regras concluídas");
      barra.style.transform = "scaleX(" + (n / total) + ")";
      contagem.textContent = n + " de " + total;
    }
    function concluir(animado) {
      titulo.textContent = "Reprodução da análise concluída";
      blocosPasso.forEach(function (b) { b.li.classList.add("feito"); });
      final.hidden = false;
      registrarAnalise(caso, laudo);
      anunciar("Reprodução da análise concluída. De onde veio: " + (proc ? rotulo(proc, "JO10") : "ainda não disponível") + ". O laudo está pronto.", !animado);
      if (animado && (document.activeElement === titulo || document.activeElement === document.body)) {
        var link = final.querySelector("a");
        if (link) link.focus({ preventScroll: true });
        final.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    base.nos = [
      h("div", { class: "cabeca" }, titulo, h("span", { class: "tag" }, codigo)),
      h("p", { class: "intro" }, caso.titulo || ""),
      h("p", { class: "faixa-aviso" }, textoBanner()),
      h("div", { class: "progresso-linha" }, progresso, contagem),
      listaPassos,
      final,
    ];

    base.depois = function () {
      if (movimentoReduzido()) {
        itens.forEach(function (_, i) { marcar(i, "feito"); });
        atualizarProgresso(total);
        concluir(false);
        return;
      }
      var passo = DURACAO_TOTAL / total;
      var geracao = estado.geracao;
      anunciar("Análise iniciada: 5 passos, " + total + " regras.");
      atualizarProgresso(0);
      itens.forEach(function (_, i) {
        estado.timers.push(setTimeout(function () {
          if (geracao !== estado.geracao) return;
          if (i > 0) marcar(i - 1, "feito");
          marcar(i, "ativo");
          atualizarProgresso(i);
        }, i * passo));
      });
      estado.timers.push(setTimeout(function () {
        if (geracao !== estado.geracao) return;
        marcar(total - 1, "feito");
        atualizarProgresso(total);
        concluir(true);
      }, DURACAO_TOTAL));
    };
    return base;
  }

  function resumoAfirmacoesSelo(laudo) {
    var afs = afirmacoes(laudo);
    if (!afs.length) return selo("", "CF4", "Ainda não disponível");
    var r = resumoRegra(laudo, "CF4");
    return selo(r.valor || "inconclusivo", "CF4", r.texto);
  }

  // ---------------------------------------------------------------------------
  // #/laudo/<id>
  // ---------------------------------------------------------------------------
  function telaLaudo(rota) {
    var base = { titulo: "Laudo", migalhas: [{ texto: "Nova análise", href: "#/nova" }, { texto: "Laudo" }] };
    if (!casos().length) { base.nos = cabecalho("Laudo").concat(erroSemCasos()); return base; }
    var caso = casoPorId(rota.id);
    if (!caso) { base.nos = cabecalho("Laudo").concat(erroCasoNaoEncontrado()); return base; }
    var codigo = codigoDe(caso);
    base.titulo = "Laudo " + codigo;
    base.migalhas[1].texto = "Laudo " + codigo;
    var laudo = laudoDe(caso);
    if (!laudo) { base.nos = cabecalho("Laudo " + codigo).concat(caso.situacao === "a_rodar" ? erroARodar(caso) : telaErro("Este caso não tem laudo", "O caso existe, mas o laudo não carregou.", "Escolher outro caso", "#/nova")); return base; }
    estado.tipo = caso.tipoInterface; estado.casoId = caso.id;

    // Abrir um laudo também conta como análise aberta neste navegador.
    var hist = lerLista(CHAVE_HISTORICO);
    if (hist && !hist.some(function (x) { return x && x.id === caso.id; })) registrarAnalise(caso, laudo);

    var vista = montarLaudo(laudo, { caso: caso, codigo: codigo, titulo: caso.titulo });
    base.nos = [
      h("div", { class: "cabeca nao-imprimir" }, h("h1", null, "Laudo " + codigo), vista.acoes),
      h("p", { class: "intro nao-imprimir" }, caso.titulo || ""),
      vista.doc,
      h("div", { class: "acoes rodape-laudo nao-imprimir" },
        h("a", { class: "botao", href: "#/nova" }, icone("mais"), "Nova análise"),
        h("a", { class: "botao leve", href: "#/minhas" }, "Minhas análises")),
    ];
    base.depois = vista.depois;
    return base;
  }

  // Monta o laudo (usado por #/laudo e #/json). Devolve { doc, acoes, depois }.
  function montarLaudo(laudo, meta) {
    var hashAtual = null;
    var codigo = meta.arquivo || meta.codigo || "json";
    var copiar = h("button", { type: "button", class: "botao leve", disabled: true, onclick: copiarHash }, icone("copiar"), "Copiar impressão digital");
    var imprimir = h("button", { type: "button", class: "botao leve", onclick: function () { window.print(); } }, icone("imprimir"), "Imprimir");
    var baixar = h("button", { type: "button", class: "botao leve", onclick: function () { baixarJson(laudo, codigo); } }, icone("baixar"), "Baixar dados");

    function copiarHash() {
      if (!hashAtual) return;
      var ok = function () { avisar("Impressão digital copiada"); };
      var falhou = function () { avisar("Não foi possível copiar. Selecione a impressão digital no laudo."); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(hashAtual).then(ok, function () { copiarAntigo(hashAtual) ? ok() : falhou(); });
      } else if (copiarAntigo(hashAtual)) ok(); else falhou();
    }

    var doc = documentoLaudo(laudo, meta, { copiar: copiar, baixar: baixar, imprimir: imprimir });
    function depois() {
      var geracao = estado.geracao;
      calcularHash(laudo).then(function (hx) {
        if (geracao !== estado.geracao || !doc.isConnected) return;
        hashAtual = hx;
        doc.querySelector("[data-hash]").textContent = hx;
        copiar.disabled = false;
      }, function () {
        if (!doc.isConnected) return;
        doc.querySelector("[data-hash]").textContent = "Não foi possível calcular a impressão digital neste navegador.";
      });
    }
    return { doc: doc, acoes: h("div", { class: "acoes" }, imprimir, baixar), depois: depois };
  }

  function documentoLaudo(laudo, meta, botoes) {
    var caso = meta.caso || null;
    var en = obj(laudo.entrada);
    var ex = obj(laudo.executor);
    var proc = obj(laudo.procedencia);
    var hi = obj(laudo.historico);
    var hist = historicoAplicado(laudo);
    var chk = obj(laudo.checagem);
    var afs = afirmacoes(laudo);
    var pendente = caso ? !!caso.pendenteJsonCortex : false;
    var idBase = "laudo-" + String(meta.codigo || "json").replace(/[^a-z0-9]/gi, "");

    function linhaDl(rot, valor, opcoes) {
      opcoes = opcoes || {};
      if (vazio(valor) && !opcoes.sempre) return [];
      return [h("dt", null, rot), h("dd", opcoes.classe ? { class: opcoes.classe } : null,
        vazio(valor) ? h("span", { class: "aguardando" }, opcoes.vazio || AGUARDANDO) : valor)];
    }
    var tipoEntrada = en.tipo ? (TIPO_ENTRADA_LAUDO[en.tipo] || humanizar(en.tipo)) : (caso && tipoDe(caso.tipoInterface) ? tipoDe(caso.tipoInterface).nome : "");
    var executor = [ex.nome, ex.modelo, ex.versao].filter(function (x) { return !vazio(x); }).join(" · ");
    var execPor = obj(laudo.executado_por);
    var execLista = Object.keys(execPor).length ? Object.keys(execPor).map(function (k) {
      return h("li", null, humanizar(k.replace(/^passo(\d)/, "passo $1")) + ": " + (execPor[k] || "não informado"));
    }) : null;

    // Cabeçalho
    var dados = h("dl", { class: "laudo-dados" },
      linhaDl("Código", meta.codigo),
      linhaDl("Caso", meta.titulo),
      caso ? linhaDl("Casos de teste", caso.bateria ? "Bloco " + caso.bateria + (caso.rodadoEm ? ", rodado em " + dataBR(caso.rodadoEm) : "") : "") : [],
      caso ? [h("dt", null, "Situação"), h("dd", null, seloSituacao(caso.situacao))] : [],
      linhaDl("Tipo de entrada", tipoEntrada, { sempre: true }),
      linhaDl("Veículo alegado", en.veiculo_alegado, { sempre: true, vazio: "não informado" }),
      linhaDl("Autor alegado", en.autor_alegado, { sempre: true, vazio: "não informado" }),
      linhaDl("Data alegada", en.data_alegada ? dataBR(en.data_alegada) : "", { sempre: true, vazio: "não informada" }),
      linhaDl("Página alegada", en.pagina_alegada),
      linhaDl("Quando circulou", en.contexto_circulacao),
      linhaDl("Recebido em", en.recebido_em ? dataBR(en.recebido_em) : ""),
      linhaDl("Impressão digital do conteúdo", en.conteudo_sha256, { sempre: true, classe: "hash" }),
      linhaDl("Executor", executor, { sempre: true }),
      execLista ? [h("dt", null, "Executado por"), h("dd", null, h("ul", { class: "executado" }, execLista))] : [],
      caso ? linhaDl("Fonte do resultado", caso.fonteDoResultado) : []);

    // Conclusões por seção (sem nota única)
    var resumo = h("div", { class: "conclusoes-secoes", role: "list", "aria-label": "Conclusão de cada seção" },
      h("div", { role: "listitem" }, h("span", { class: "rotulo-mini" }, "De onde veio"), selo(proc.resultado, "JO10")),
      h("div", { role: "listitem" }, h("span", { class: "rotulo-mini" }, "Histórico"), hist ? selo(hi.resultado, "HI7") : selo("nao_aplicavel", null, "Não se aplica")),
      h("div", { role: "listitem" }, h("span", { class: "rotulo-mini" }, "Checagem das afirmações"), resumoAfirmacoesSelo(laudo)));

    // Linhas de regra
    function linhaRegra(codigoRegra, r) {
      r = obj(r);
      var valor = valorDe(r);
      var ev = r.evidencia;
      var evLista = Array.isArray(ev) ? ev.filter(function (x) { return !vazio(x); }) : vazio(ev) ? [] : [ev];
      var consultado = consultadoDe(codigoRegra);
      return h("li", { class: "regra-linha" },
        h("div", { class: "regra-topo" },
          h("strong", { class: "regra-nome" }, perguntaDe(codigoRegra)),
          h("span", { class: "regra-selos" }, selo(valor, codigoRegra), tagNatureza(r.natureza))),
        h("div", { class: "evidencia" + (evLista.length || consultado ? "" : " evidencia-vazia") }, h("span", { class: "rotulo-mini" }, "O que consultamos"),
          evLista.length ? h("ul", null, evLista.map(function (e) { return h("li", null, textoEvidencia(e)); }))
            : consultado ? h("span", null, consultado) : h("span", { class: "aguardando" }, AGUARDANDO)),
        h("div", { class: "evidencia" }, h("span", { class: "rotulo-mini" }, "O que concluímos"),
          h("span", null, !vazio(r.observacao) ? String(r.observacao) : vazio(valor) ? "Ainda não disponível." : comPonto(rotulo(valor, codigoRegra)))));
    }
    function grupoRegras(titulo, objGrupo, ordem) {
      var g = obj(objGrupo);
      var codigos = ordem.filter(function (c) { return c in g; }).concat(Object.keys(g).filter(function (c) { return ordem.indexOf(c) < 0; }));
      if (!codigos.length) codigos = ordem;
      return h("div", { class: "grupo-laudo" },
        h("h4", null, titulo),
        h("ul", { class: "regras" }, codigos.map(function (c) { return linhaRegra(c, g[c]); })));
    }
    function listaPontos(lista) {
      lista = Array.isArray(lista) ? lista.filter(function (x) { return !vazio(x); }) : [];
      if (!lista.length) return null;
      return h("div", { class: "pontos-inconclusivos" }, h("span", { class: "rotulo-mini" }, "Pontos inconclusivos"),
        h("ul", null, lista.map(function (p) { return h("li", null, textoEvidencia(p)); })));
    }
    function cabecaSecao(id, titulo, seloSecao) {
      return h("div", { class: "secao-cabeca" }, h("h3", { id: id }, titulo), seloSecao);
    }

    var secProcedencia = h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-proc" },
      cabecaSecao(idBase + "-proc", "De onde veio", selo(proc.resultado, "JO10")),
      h("p", { class: "nota" }, "Como concluímos: o que é firme vale mais que o indício. Com cópia simples da página (sem prova de autenticidade), a conclusão mais forte possível é “íntegro, a confirmar”."),
      linhaConferencia(laudo, "JO10"),
      grupoRegras("Quem publicou e quando", proc.identidade, ["JO1", "JO4", "JO5", "JO6", "JO7", "JO11"]),
      grupoRegras("O conteúdo foi alterado?", proc.integridade, ["JO2", "JO3", "JO8"]),
      grupoRegras("Sinais de IA", proc.sinais_ia, ["JO9"]),
      listaPontos(proc.pontos_inconclusivos));

    var secHistorico = hist ? h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-hist" },
      cabecaSecao(idBase + "-hist", "Histórico", selo(hi.resultado, "HI7")),
      h("p", { class: "nota" }, "O conteúdo que se apresenta como jornal impresso corresponde ao que saiu naquela edição, e circula no tempo correto?"),
      linhaConferencia(laudo, "HI7"),
      h("dl", { class: "laudo-dados compacto" },
        [h("dt", null, "Qualidade da leitura automática da página digitalizada"), h("dd", null, vazio(hi.qualidade_ocr) ? h("span", { class: "aguardando" }, AGUARDANDO) : selo(hi.qualidade_ocr, null))],
        [h("dt", null, "Marcadores de época usados na busca de detalhe fora de época"), h("dd", null, vazio(hi.marcadores_de_epoca_usados_na_JO11) ? "Nenhum registrado"
          : h("ul", null, [].concat(hi.marcadores_de_epoca_usados_na_JO11).map(function (m) { return h("li", null, textoEvidencia(m)); })))]),
      h("div", { class: "grupo-laudo" }, h("ul", { class: "regras" }, ["HI1", "HI2", "HI3", "HI5", "HI6"].map(function (c) { return linhaRegra(c, hi[c]); }))),
      listaPontos(hi.pontos_inconclusivos)) : null;

    var resumoCont = obj(chk.resumo);
    var VEREDITOS = ["sustentada", "refutada", "evidencia_insuficiente", "evidencia_conflitante_ou_selecao_enviesada"];
    var secChecagem = h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-chk" },
      cabecaSecao(idBase + "-chk", "Checagem das afirmações", resumoAfirmacoesSelo(laudo)),
      h("p", { class: "nota" }, "Cada afirmação recebe a sua própria conclusão, conforme as fontes encontradas. O laudo fala da afirmação, não de quem a fez ou compartilhou."),
      h("div", { class: "laudo-numeros quatro" }, VEREDITOS.map(function (v) {
        return h("div", null, h("strong", null, String(Number(resumoCont[v]) || 0)), h("span", null, rotulo(v, "CF4")));
      })),
      afs.length ? h("ol", { class: "afirmacoes" }, afs.map(function (a, i) {
        var evs = Array.isArray(a.evidencias_cf3) ? a.evidencias_cf3.filter(function (e) {
          if (typeof e === "string") return !!e.trim();
          var o = obj(e);
          return Object.keys(o).some(function (k) { return k !== "peso" && k !== "posicao" && !vazio(o[k]); });
        }) : [];
        var cf2 = Array.isArray(a.checagens_cf2) ? a.checagens_cf2.filter(function (x) { return !vazio(x); }) : [];
        return h("li", { class: "afirmacao" },
          h("div", { class: "regra-topo" },
            h("span", { class: "codigo" }, "Afirmação " + String(a.id || "A" + (i + 1)).replace(/^A/, "")),
            h("strong", { class: "regra-nome" }, vazio(a.texto) ? h("span", { class: "aguardando" }, "Texto da afirmação " + AGUARDANDO) : "“" + a.texto + "”"),
            h("span", { class: "regra-selos" }, selo(a.veredito, "CF4"))),
          !vazio(a.trecho) ? h("p", { class: "regra-obs" }, h("span", { class: "rotulo-mini" }, "Trecho de origem "), String(a.trecho)) : null,
          !vazio(a.justificativa) ? h("p", { class: "regra-obs" }, String(a.justificativa)) : null,
          h("div", { class: "evidencia" }, h("span", { class: "rotulo-mini" }, "Checagens de agências"),
            cf2.length ? h("ul", null, cf2.map(function (c) { return h("li", null, textoEvidencia(c)); })) : h("span", { class: "aguardando" }, "nenhuma registrada")),
          h("div", { class: "evidencia" }, h("span", { class: "rotulo-mini" }, "Fontes consultadas"),
            evs.length ? h("ul", { class: "evidencias-cf3" }, evs.map(function (e) {
              if (typeof e === "string") return h("li", null, e);
              return h("li", null,
                h("span", { class: "peso" }, "Peso " + (e.peso != null && e.peso !== "" ? e.peso : "?")),
                " ", [e.fonte, e.data ? dataBR(e.data) : "", e.posicao].filter(function (x) { return !vazio(x); }).join(" · "),
                !vazio(e.url) ? [" · ", linkSeguro(e.url)] : null,
                !vazio(e.sha256) ? h("small", { class: "hash" }, "Impressão digital " + e.sha256) : null);
            })) : h("span", { class: "aguardando" }, AGUARDANDO)));
      })) : h("p", { class: "aguardando bloco" }, "Afirmações ainda não disponíveis."),
      !vazio(chk.nao_verificaveis) ? h("div", { class: "evidencia" }, h("span", { class: "rotulo-mini" }, "Não verificáveis (opinião, previsão, juízo)"),
        h("ul", null, [].concat(chk.nao_verificaveis).map(function (n) { return h("li", null, textoEvidencia(n)); }))) : null);

    var rev = revisaoLista(laudo);
    var secRevisao = h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-rev" },
      cabecaSecao(idBase + "-rev", "Cruzamento dos resultados", rev.length ? selo("dispara", "4.0", "Dispara") : selo("nao_dispara", "4.0", "Não dispara")),
      rev.length ? h("ul", { class: "revisao" }, rev.map(function (r) { return h("li", null, textoEvidencia(r)); }))
        : h("p", null, revisaoMotivo(laudo)));

    var pontos = [].concat(Array.isArray(proc.pontos_inconclusivos) ? proc.pontos_inconclusivos.map(function (p) { return ["De onde veio", p]; }) : [],
      hist && Array.isArray(hi.pontos_inconclusivos) ? hi.pontos_inconclusivos.map(function (p) { return ["Histórico", p]; }) : [])
      .filter(function (p) { return !vazio(p[1]); });
    var secPontos = h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-pts" },
      h("h3", { id: idBase + "-pts" }, "Pontos inconclusivos"),
      pontos.length ? h("ul", null, pontos.map(function (p) { return h("li", null, h("strong", null, p[0] + ": "), textoEvidencia(p[1])); }))
        : h("p", null, "Nenhum ponto inconclusivo registrado."),
      h("p", { class: "nota" }, "Inconclusivo não é negativo: a evidência não bastou para concluir naquele ponto."));

    var secLimites = h("section", { class: "nao-e", "aria-labelledby": idBase + "-lim" },
      h("h3", { id: idBase + "-lim" }, "Limites"),
      h("p", null, textoLimites(laudo)));

    var secTabela = caso ? tabelaObtidoEsperado(caso, idBase) : null;
    var secResumo = resumoFinal(laudo, idBase);

    var secRegistro = h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-reg" },
      h("div", { class: "secao-cabeca" }, h("h3", { id: idBase + "-reg" }, "Registro"), h("div", { class: "acoes nao-imprimir" }, botoes.copiar)),
      h("dl", { class: "laudo-dados" },
        h("dt", null, "Impressão digital do laudo"), h("dd", { class: "hash", "data-hash": "" }, "calculando…"),
        h("dt", null, "Registro em blockchain"), h("dd", null, "Não realizado.")),
      h("p", { class: "nota" }, "A impressão digital (SHA-256) é calculada neste navegador sobre os dados deste laudo. Ela identifica o laudo; não atesta o conteúdo analisado."));

    var json;
    try { json = JSON.stringify(laudo, null, 2); } catch (e) { json = "{}"; }
    var secJson = h("details", { class: "rastro ver-json" },
      h("summary", null, "Ver dados técnicos"),
      h("div", { class: "acoes nao-imprimir" }, botoes.baixar, botoes.imprimir),
      h("pre", { class: "json", tabindex: "0", "aria-label": "Dados técnicos do laudo" }, json));

    return h("article", { class: "laudo", "aria-labelledby": idBase + "-titulo" },
      h("p", { class: "faixa-aviso", role: "note" }, textoBanner()),
      h("div", { class: "laudo-topo" },
        h("h2", { id: idBase + "-titulo" }, meta.codigo ? "Laudo " + meta.codigo + (meta.titulo ? " · " + meta.titulo : "") : "Laudo"),
        h("span", { class: "modelo" }, "Metodologia DAMMA")),
      pendente ? h("p", { class: "faixa-pendente" }, "Laudo remontado pela equipe a partir da seção 10 da metodologia e das regras que ela implica (cada regra diz de onde vem o valor). O resultado original da análise ainda não foi anexado: endereços, impressões digitais, trechos da leitura automática e evidências aparecem como “" + AGUARDANDO + "”.") : null,
      dados,
      resumo,
      secProcedencia,
      secHistorico,
      secChecagem,
      secRevisao,
      secPontos,
      secResumo,
      secTabela,
      secLimites,
      secRegistro,
      secJson,
      null);
  }

  // Resumo final em linguagem simples: o que concluímos em cada parte e o que não deu para verificar.
  var MOTIVO_PROCEDENCIA = {
    integro: "O texto coletado é o mesmo publicado pelo veículo, com cópia que tem prova de autenticidade.",
    so_forma: "Só há diferenças de forma entre o recebido e o publicado, sem mudança de conteúdo.",
    alterado: "O texto recebido tem trechos diferentes do que o veículo publicou.",
    nao_localizada_no_veiculo: "O conteúdo não foi encontrado no site do veículo. Não encontrar não quer dizer que não exista.",
    inconclusivo: "Não foi possível concluir: faltou página para comparar ou os sinais se contradizem.",
  };
  function resumoFinal(laudo, idBase) {
    var proc = obj(laudo.procedencia), hi = obj(laudo.historico), hist = historicoAplicado(laudo);
    var afs = afirmacoes(laudo), rev = revisaoLista(laudo);
    var kProc = chave(proc.resultado);
    var motivoProc = MOTIVO_PROCEDENCIA[kProc] || (/^integro/.test(kProc) ? "O texto coletado é o mesmo publicado pelo veículo. Como a cópia é simples, sem prova de autenticidade, a conclusão fica como indício, a confirmar." : "");
    // O que não deu para verificar: verificações sem resultado firme.
    var naoVerificado = [];
    function olhar(codigo, r) {
      r = obj(r);
      var k = chave(valorDe(r));
      if (["nao_executado", "inconclusivo", "nao_verificavel", "acervo_indisponivel", "inconclusivo_ocr"].indexOf(k) >= 0)
        naoVerificado.push([perguntaDe(codigo), comPonto(String(vazio(r.observacao) ? rotulo(valorDe(r), codigo) : r.observacao).replace(/^\s*\S/, function (c) { return c.toUpperCase(); }))]);
    }
    ["identidade", "integridade", "sinais_ia"].forEach(function (g) { var o = obj(proc[g]); Object.keys(o).forEach(function (c) { olhar(c, o[c]); }); });
    if (hist) ["HI1", "HI2", "HI3", "HI5", "HI6"].forEach(function (c) { olhar(c, hi[c]); });
    var cont = {};
    afs.forEach(function (a) { cont[a.veredito] = (cont[a.veredito] || 0) + 1; });
    var partesAf = ["sustentada", "refutada", "evidencia_insuficiente", "evidencia_conflitante_ou_selecao_enviesada"].filter(function (v) { return cont[v]; })
      .map(function (v) { return cont[v] + " " + rotulo(v, "CF4").toLowerCase(); });

    return h("section", { class: "secao-laudo resumo-final", "aria-labelledby": idBase + "-resumo" },
      h("h3", { id: idBase + "-resumo" }, "Resumo"),
      h("dl", { class: "resumo-itens" },
        h("dt", null, "De onde veio"),
        h("dd", null, selo(proc.resultado, "JO10"), motivoProc ? h("p", null, motivoProc) : null),
        hist ? [h("dt", null, "Histórico"), h("dd", null, selo(hi.resultado, "HI7"))] : [],
        h("dt", null, "Afirmações"),
        h("dd", null,
          afs.length ? h("p", null, plural(afs.length, "afirmação checada", "afirmações checadas") + (partesAf.length ? ": " + partesAf.join(", ") + "." : ".")) : h("p", null, "Nenhuma afirmação checada."),
          afs.length ? h("ul", null, afs.map(function (a, i) {
            return h("li", null, h("strong", null, "Afirmação " + (i + 1) + ": "), vazio(a.texto) ? "texto " + AGUARDANDO : "“" + a.texto + "”", " ", selo(a.veredito, "CF4"));
          })) : null),
        rev.length ? [h("dt", null, "Cruzamento dos resultados"), h("dd", null, h("ul", null, rev.map(function (r) { return h("li", null, textoEvidencia(r)); })))] : [],
        h("dt", null, "O que não deu para verificar"),
        h("dd", null, naoVerificado.length ? h("ul", null, naoVerificado.map(function (n) { return h("li", null, h("strong", null, n[0] + " "), n[1]); }))
          : h("p", null, "Todas as verificações chegaram a um resultado."))),
      h("p", { class: "nota" }, "Cada parte tem a sua conclusão; não existe nota única. O laudo é um indício técnico: não substitui perícia nem a decisão de quem o usa."));
  }

  // Texto de evidência, ponto ou item de revisão: string, ou objeto com campos conhecidos.
  function textoEvidencia(e) {
    if (e == null) return "";
    if (typeof e !== "object") return String(e);
    if (Array.isArray(e)) return e.map(textoEvidencia).join("; ");
    var preferidos = ["frase", "texto", "descricao", "motivo", "ponto", "trecho", "fonte", "agencia", "conclusao", "marcador", "url", "data", "link"];
    var partes = [];
    preferidos.forEach(function (k) { if (!vazio(e[k])) partes.push(k === "data" ? dataBR(e[k]) : textoEvidencia(e[k])); });
    Object.keys(e).forEach(function (k) {
      if (preferidos.indexOf(k) < 0 && !vazio(e[k])) partes.push(humanizar(k) + ": " + textoEvidencia(e[k]));
    });
    return partes.join(" · ");
  }
  function linkSeguro(url) {
    var u = String(url);
    return /^https?:\/\//i.test(u) ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer", class: "quebra-link" }, u) : h("span", { class: "quebra-link" }, u);
  }

  // Obtido × esperado (por regra). Vira cartões empilhados no celular.
  function tabelaObtidoEsperado(caso, idBase) {
    var esp = Array.isArray(caso.esperado) ? caso.esperado : [];
    var obt = Array.isArray(caso.obtido) ? caso.obtido : [];
    if (!esp.length && !obt.length) return null;
    var regrasOrdem = [];
    esp.concat(obt).forEach(function (x) { if (x && x.regra && regrasOrdem.indexOf(x.regra) < 0) regrasOrdem.push(x.regra); });
    function de(lista, r) { return lista.filter(function (x) { return x && x.regra === r; })[0]; }
    return h("section", { class: "secao-laudo", "aria-labelledby": idBase + "-oe" },
      h("h3", { id: idBase + "-oe" }, "Resultado esperado e resultado encontrado"),
      h("div", { class: "tabela-pilha" },
        h("table", null,
          h("caption", { class: "sr-only" }, "Resultado esperado e resultado encontrado por regra no caso " + codigoDe(caso)),
          h("thead", null, h("tr", null, h("th", { scope: "col" }, "Verificação"), h("th", { scope: "col" }, "Resultado esperado"), h("th", { scope: "col" }, "Resultado encontrado"), h("th", { scope: "col" }, "Igual"))),
          h("tbody", null, regrasOrdem.map(function (r) {
            var e = de(esp, r), o = de(obt, r);
            var igual = o && typeof o.igual === "boolean" ? o.igual : null;
            return h("tr", null,
              h("th", { scope: "row", "data-rotulo": "Verificação" }, perguntaDe(r)),
              h("td", { "data-rotulo": "Resultado esperado" }, e ? [valoresTexto(e.valor, r), notaValor(e)] : "—"),
              h("td", { "data-rotulo": "Resultado encontrado" }, o ? [valoresTexto(o.valor, r), notaValor(o)] : h("span", { class: "aguardando" }, caso.situacao === "a_rodar" ? "não rodado" : AGUARDANDO)),
              h("td", { "data-rotulo": "Igual" }, marcaIgual(igual)));
          })))),
      caso.observacao || caso.nota ? h("p", { class: "nota" }, caso.observacao || caso.nota) : null);
  }
  // Nota de um item de esperado/obtido, em texto pequeno: " (nota)".
  function notaValor(x) {
    return x && !vazio(x.nota) ? h("small", { class: "nota-valor" }, " (" + x.nota + ")") : null;
  }
  function valoresTexto(v, regra) {
    if (Array.isArray(v)) return v.map(function (x) { return rotulo(x, regra); }).join(" ou ");
    return rotulo(v, regra) || "—";
  }
  function marcaIgual(igual) {
    if (igual === true) return h("span", { class: "igual igual-sim" }, icone("check"), "igual");
    if (igual === false) return h("span", { class: "igual igual-nao" }, icone("x"), "diferente");
    return h("span", { class: "igual igual-nd" }, "—", h("span", { class: "sr-only" }, "sem comparação"));
  }

  function calcularHash(dado) {
    try {
      if (!window.crypto || !window.crypto.subtle || typeof TextEncoder === "undefined") return Promise.reject(new Error("sem crypto.subtle"));
      var bytes = new TextEncoder().encode(typeof dado === "string" ? dado : JSON.stringify(dado));
      return window.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      });
    } catch (e) { return Promise.reject(e); }
  }
  // Assinatura simulada com cara de Solana: base58 de 64 bytes (hash + SHA-256 do hash). Não é registro.
  function assinaturaSimulada(hex) {
    var a = hexBytes(hex);
    return calcularHash("solana-simulado:" + hex).then(function (hx2) {
      return base58(a.concat(hexBytes(hx2)));
    });
  }
  function hexBytes(hex) {
    var out = [];
    for (var i = 0; i + 1 < hex.length; i += 2) out.push(parseInt(hex.substr(i, 2), 16));
    return out;
  }
  function base58(bytes) {
    var ALFA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    var digitos = [0];
    bytes.forEach(function (b) {
      var carry = b;
      for (var j = 0; j < digitos.length; j++) { carry += digitos[j] << 8; digitos[j] = carry % 58; carry = (carry / 58) | 0; }
      while (carry) { digitos.push(carry % 58); carry = (carry / 58) | 0; }
    });
    var s = "";
    for (var k = 0; k < bytes.length && bytes[k] === 0; k++) s += "1";
    for (var q = digitos.length - 1; q >= 0; q--) s += ALFA[digitos[q]];
    return s;
  }
  function copiarAntigo(texto) {
    try {
      var t = h("textarea", { readonly: true, class: "sr-only" });
      t.value = texto;
      document.body.appendChild(t);
      t.select();
      var ok = document.execCommand("copy");
      t.remove();
      return ok;
    } catch (e) { return false; }
  }
  function baixarJson(laudo, codigo) {
    try {
      var blob = new Blob([JSON.stringify(laudo, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = h("a", { href: url, download: "damma-laudo-" + String(codigo || "json").replace(/[^a-z0-9_-]/gi, "") + ".json", class: "sr-only" });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      avisar("Dados baixados");
    } catch (e) { avisar("Não foi possível baixar os dados neste navegador."); }
  }

  // ---------------------------------------------------------------------------
  // #/json (colar um laudo em JSON; nada é enviado)
  // ---------------------------------------------------------------------------
  function validar(laudo) {
    var r = regras();
    if (typeof r.validarLaudo === "function") {
      try {
        var p = r.validarLaudo(laudo);
        return Array.isArray(p) ? p : p && Array.isArray(p.problemas) ? p.problemas : [];
      } catch (e) { return ["A validação falhou: " + (e && e.message ? e.message : "erro desconhecido")]; }
    }
    var lista = [];
    if (!laudo || typeof laudo !== "object" || Array.isArray(laudo)) lista.push("O resultado precisa ser um objeto (seção 8 da metodologia).");
    else ["modo", "especificacao", "entrada", "procedencia", "checagem", "historico", "revisao_integrada", "limites", "executado_por"].forEach(function (k) {
      if (!(k in laudo)) lista.push("Falta o campo \"" + k + "\".");
    });
    return lista;
  }
  function textoProblema(p) {
    if (typeof p === "string") return p;
    if (p && typeof p === "object") return [p.campo || p.caminho || p.path, p.problema || p.mensagem || p.message || p.erro].filter(Boolean).join(": ") || textoEvidencia(p);
    return String(p);
  }

  function telaJson() {
    var base = { titulo: "Carregar resultado", migalhas: [{ texto: "Carregar resultado" }] };
    var area = h("div", { class: "json-saida", "aria-live": "polite" });
    var campo = h("textarea", {
      id: "campo-json", class: "campo-json", rows: "12", spellcheck: "false", autocomplete: "off",
      "aria-describedby": "json-ajuda", placeholder: "{ \"modo\": \"teste\", \"especificacao\": \"…\", … }",
      oninput: function () { estado.rascunhoJson = campo.value; },
    });
    campo.value = estado.rascunhoJson || "";
    var exemplos = casos().filter(function (c) { return laudoDe(c); });
    var botaoExemplo = exemplos.length ? h("button", {
      type: "button", class: "botao leve",
      onclick: function () {
        var c = casoPorId("h2") || exemplos[0];
        campo.value = JSON.stringify(laudoDe(c), null, 2);
        estado.rascunhoJson = campo.value;
        campo.focus();
        avisar("Exemplo do caso " + codigoDe(c) + " colado");
      },
    }, "Colar exemplo (" + codigoDe(casoPorId("h2") || exemplos[0]) + ")") : null;

    function processar() {
      var texto = campo.value.trim();
      area.replaceChildren();
      if (!texto) {
        area.appendChild(caixaProblemas(["Cole o resultado da análise no campo acima."], null));
        campo.focus();
        return;
      }
      var laudo;
      try { laudo = JSON.parse(texto); } catch (e) {
        area.appendChild(caixaProblemas(["O texto não está no formato esperado: " + (e && e.message ? e.message : "erro de leitura") + "."], null));
        campo.focus();
        return;
      }
      var problemas = validar(laudo);
      if (problemas.length) {
        var podeVer = laudo && typeof laudo === "object" && !Array.isArray(laudo) && laudo.procedencia;
        area.appendChild(caixaProblemas(problemas, podeVer ? function () { mostrar(laudo, true); } : null));
        var t = area.querySelector("h2");
        if (t) t.focus();
        return;
      }
      mostrar(laudo, false);
    }
    function mostrar(laudo, comProblemas) {
      area.replaceChildren();
      var vista = montarLaudo(laudo, { codigo: "carregado", arquivo: "carregado", titulo: "" });
      var guardar = h("button", {
        type: "button", class: "botao leve",
        onclick: function () {
          var id = guardarJson(laudo);
          if (id) { avisar("Guardado em Minhas análises"); guardar.disabled = true; guardar.textContent = "Guardado neste navegador"; }
          else avisar("Este navegador não permite guardar. O laudo continua na tela.");
        },
      }, icone("historico"), "Guardar em Minhas análises");
      var titulo = h("h2", { tabindex: "-1", class: "titulo-resultado" }, comProblemas ? "Laudo mostrado com problemas de validação" : "Resultado válido: laudo abaixo");
      area.append(
        h("div", { class: "cabeca nao-imprimir" }, titulo, h("div", { class: "acoes" }, guardar, vista.acoes)),
        vista.doc);
      vista.depois();
      titulo.focus({ preventScroll: true });
      titulo.scrollIntoView({ behavior: movimentoReduzido() ? "auto" : "smooth", block: "start" });
      anunciar(comProblemas ? "Laudo mostrado, com problemas de validação." : "Resultado válido. Laudo mostrado.");
    }

    base.nos = cabecalho("Carregar resultado", "Cole o resultado de uma análise no formato da metodologia. A página confere os campos e os valores permitidos e mostra o laudo. Nada sai deste navegador.").concat([
      h("div", { class: "cartao entrada-json nao-imprimir" },
        h("label", { for: "campo-json", class: "rotulo-campo" }, "Resultado da análise"),
        h("p", { class: "nota", id: "json-ajuda" }, "O resultado não é enviado a nenhum servidor. Você pode guardá-lo em Minhas análises, só neste navegador."),
        campo,
        h("div", { class: "acoes" },
          h("button", { type: "button", class: "botao", onclick: processar }, icone("check"), "Conferir e ver laudo"),
          botaoExemplo,
          h("button", { type: "button", class: "botao leve", onclick: function () { campo.value = ""; estado.rascunhoJson = ""; area.replaceChildren(); campo.focus(); } }, "Limpar"))),
      area,
    ]);
    return base;
  }
  function caixaProblemas(problemas, verMesmoAssim) {
    return h("div", { class: "cartao problemas", role: "alert" },
      h("div", { class: "cartao-topo" }, h("span", { class: "icone-redondo" }, icone("alerta")),
        h("h2", { tabindex: "-1" }, problemas.length === 1 ? "1 problema no resultado" : problemas.length + " problemas no resultado")),
      h("ul", null, problemas.map(function (p) { return h("li", null, textoProblema(p)); })),
      verMesmoAssim ? h("div", { class: "acoes" }, h("button", { type: "button", class: "botao leve", onclick: verMesmoAssim }, "Ver o laudo mesmo assim")) : null);
  }

  function telaJsonGuardado(rota) {
    var base = { titulo: "Resultado guardado", migalhas: [{ texto: "Minhas análises", href: "#/minhas" }, { texto: "Resultado guardado" }] };
    var item = jsonGuardado(rota.id);
    if (!item || !item.laudo) {
      base.nos = cabecalho("Resultado guardado").concat(telaErro("Este resultado não está neste navegador", "Ele pode ter sido apagado ou guardado em outro aparelho.", "Carregar um resultado", "#/json"));
      return base;
    }
    var deUrl = item.origem === "url";
    var vista = montarLaudo(item.laudo, { codigo: deUrl ? "URL" : "carregado", arquivo: deUrl ? "url" : "carregado", titulo: deUrl ? item.url : "" });
    if (deUrl) { base.titulo = "Laudo da URL"; base.migalhas = [{ texto: "Nova análise", href: "#/nova" }, { texto: "Laudo da URL" }]; }
    var problemas = Array.isArray(item.problemas) ? item.problemas : [];
    base.nos = [
      h("div", { class: "cabeca nao-imprimir" }, h("h1", null, deUrl ? "Laudo da URL" : "Resultado carregado"), vista.acoes),
      deUrl ? h("p", { class: "intro nao-imprimir" }, "Analisada em " + dataHoraBR(item.data) + ": ", linkSeguro(item.url))
        : h("p", { class: "intro nao-imprimir" }, "Guardado neste navegador em " + dataHoraBR(item.data) + "."),
      problemas.length ? h("div", { class: "cartao problemas nao-imprimir", role: "note" },
        h("div", { class: "cartao-topo" }, h("span", { class: "icone-redondo" }, icone("alerta")),
          h("h2", null, problemas.length === 1 ? "1 ponto fora da metodologia" : problemas.length + " pontos fora da metodologia")),
        h("p", null, "O validador da seção 8 encontrou estes pontos no laudo gerado. Leia o laudo com isso em mente."),
        h("ul", null, problemas.map(function (p) { return h("li", null, textoProblema(p)); }))) : null,
      vista.doc,
    ];
    base.depois = vista.depois;
    return base;
  }

  // ---------------------------------------------------------------------------
  // #/bateria
  // ---------------------------------------------------------------------------
  function telaBateria() {
    var base = { titulo: "Casos de teste", migalhas: [{ texto: "Casos de teste" }] };
    var lista = casos();
    if (!lista.length) { base.nos = cabecalho("Casos de teste").concat(erroSemCasos()); return base; }
    function ordem(c) { var m = /^([A-Z]+)(\d+)/i.exec(codigoDe(c)); return m ? (m[1].toUpperCase() === "H" ? 0 : 1) * 100 + Number(m[2]) : 999; }
    lista = lista.slice().sort(function (a, b) { return ordem(a) - ordem(b); });
    var grupos = [];
    lista.forEach(function (c) {
      var nome = c.bateria || "Outros";
      var g = grupos.filter(function (x) { return x.nome === nome; })[0];
      if (!g) { g = { nome: nome, casos: [] }; grupos.push(g); }
      g.casos.push(c);
    });
    function listaValores(arr) {
      arr = Array.isArray(arr) ? arr.filter(Boolean) : [];
      if (!arr.length) return null;
      return h("ul", { class: "valores" }, arr.map(function (x) {
        return h("li", null, h("span", { class: "codigo" }, x.regra), " ", valoresTexto(x.valor, x.regra), notaValor(x));
      }));
    }
    function igualCaso(c) {
      var o = Array.isArray(c.obtido) ? c.obtido : [];
      if (c.situacao === "a_rodar" || !o.length) return marcaIgual(null);
      var todos = o.every(function (x) { return x && x.igual === true; });
      var algum = o.some(function (x) { return x && x.igual === false; });
      return marcaIgual(todos ? true : algum ? false : null);
    }
    base.nos = cabecalho("Casos de teste",
      "Casos montados pela equipe DAMMA. H1 a H7 rodaram em 28/11/2026 com a metodologia v0.2, com a leitura automática da página colada pela equipe; T1 rodou em parte; T2 a T9 estão a rodar.")
      .concat(grupos.map(function (g) {
        var idT = "bateria-" + chave(g.nome);
        return h("section", { class: "bateria-grupo", "aria-labelledby": idT },
          h("div", { class: "secao-titulo" }, h("h2", { id: idT }, "Bloco " + g.nome), h("span", null, plural(g.casos.length, "caso", "casos"))),
          h("div", { class: "tabela-pilha escura" },
            h("table", null,
              h("caption", { class: "sr-only" }, "Bloco " + g.nome + ": situação, resultado esperado e resultado encontrado por caso"),
              h("thead", null, h("tr", null,
                h("th", { scope: "col" }, "Código"), h("th", { scope: "col" }, "Caso"), h("th", { scope: "col" }, "Situação"),
                h("th", { scope: "col" }, "Resultado esperado"), h("th", { scope: "col" }, "Resultado encontrado"), h("th", { scope: "col" }, "Igual"))),
              h("tbody", null, g.casos.map(function (c) {
                var temLaudo = c.situacao !== "a_rodar";
                return h("tr", null,
                  h("th", { scope: "row", "data-rotulo": "Código" }, temLaudo ? h("a", { href: "#/laudo/" + encodeURIComponent(c.id), class: "codigo codigo-link", "aria-label": "Laudo " + codigoDe(c) }, codigoDe(c)) : h("span", { class: "codigo" }, codigoDe(c))),
                  h("td", { "data-rotulo": "Caso" }, h("span", { class: "bateria-titulo" }, c.titulo || ""), c.descricao ? h("small", null, c.descricao) : null),
                  h("td", { "data-rotulo": "Situação" }, seloSituacao(c.situacao)),
                  h("td", { "data-rotulo": "Resultado esperado" }, listaValores(c.esperado) || "—"),
                  h("td", { "data-rotulo": "Resultado encontrado" }, temLaudo ? (listaValores(c.obtido) || h("span", { class: "aguardando" }, AGUARDANDO)) : h("span", { class: "aguardando" }, "A rodar")),
                  h("td", { "data-rotulo": "Igual" }, igualCaso(c)));
              })))));
      }))
      .concat(h("p", { class: "nota rodape-bateria" }, "“Igual” vem da seção 10 da metodologia, que registra o resultado encontrado como igual ao esperado nos casos H; o resultado original de cada caso ainda não foi anexado. JO7, JO8, HI6, CF2 e CF3 não foram verificados: as ferramentas de busca não retornaram."));
    return base;
  }

  // ---------------------------------------------------------------------------
  // #/minhas
  // ---------------------------------------------------------------------------
  function telaMinhas() {
    var base = { titulo: "Minhas análises", migalhas: [{ texto: "Minhas análises" }] };
    var lista = lerLista(CHAVE_HISTORICO);
    var jsons = lerLista(CHAVE_JSON);
    var intro = "Análises e resultados abertos neste navegador. A lista fica só neste aparelho.";
    if (lista === null) {
      base.nos = cabecalho("Minhas análises", intro).concat(
        telaErro("Este navegador não guarda o histórico", "O armazenamento local está bloqueado ou indisponível. O site funciona normalmente, mas a lista não é guardada.", "Fazer uma nova análise", "#/nova"));
      return base;
    }
    var itens = lista.filter(function (x) { return MOSTRAR_CASOS && x && x.id; }).map(function (x) { return { tipo: "caso", x: x, data: x.data }; })
      .concat((jsons || []).filter(function (x) { return x && x.id; }).map(function (x) { return { tipo: "json", x: x, data: x.data }; }))
      .sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); });
    if (!itens.length) {
      base.nos = cabecalho("Minhas análises", intro).concat(
        h("div", { class: "estado-vazio" },
          h("div", { class: "icone-redondo" }, icone("historico")),
          h("h2", null, "Nenhuma análise ainda"),
          h("p", null, "Quando você abrir uma análise ou guardar um resultado carregado, ele aparece aqui, do mais recente para o mais antigo."),
          h("a", { class: "botao", href: "#/nova" }, icone("mais"), "Fazer uma nova análise")));
      return base;
    }
    base.nos = cabecalho("Minhas análises", intro, h("a", { class: "botao", href: "#/nova" }, icone("mais"), "Nova análise")).concat(
      h("ul", { class: "lista lista-analises", role: "list" }, itens.map(function (it) {
        var x = it.x;
        if (it.tipo === "json") {
          var proc = obj(obj(x.laudo).procedencia).resultado;
          return h("li", null, h("a", { class: "linha clicavel", href: "#/json/" + encodeURIComponent(x.id) },
            h("span", { class: "analise-info" },
              h("span", { class: "analise-numero" }, "Resultado carregado"),
              h("span", { class: "analise-titulo" }, x.origem === "url" && x.url ? "URL · " + x.url.replace(/^https?:\/\//, "").slice(0, 80) : obj(obj(x.laudo).entrada).veiculo_alegado || "Laudo carregado"),
              h("small", null, "Guardado em " + dataHoraBR(x.data))),
            h("span", { class: "linha-acoes" }, selo(proc, "JO10"), icone("seta", "seta-linha"))));
        }
        var caso = casoPorId(x.id);
        var laudo = caso ? laudoDe(caso) : null;
        var existe = !!laudo;
        var conteudo = [
          h("span", { class: "analise-info" },
            h("span", { class: "analise-numero" }, caso ? codigoDe(caso) : x.codigo || ""),
            h("span", { class: "analise-titulo" }, (caso && caso.titulo) || x.titulo || "Caso"),
            h("small", null, "Aberta em " + dataHoraBR(x.data) + (existe ? "" : " · caso indisponível nesta versão"))),
          h("span", { class: "linha-acoes" }, h("span", { class: "rotulo-mini" }, "De onde veio"), selo(laudo ? obj(laudo.procedencia).resultado : x.procedencia, "JO10"), existe ? icone("seta", "seta-linha") : null),
        ];
        return h("li", null, existe
          ? h("a", { class: "linha clicavel", href: "#/laudo/" + encodeURIComponent(x.id) }, conteudo)
          : h("div", { class: "linha" }, conteudo));
      })));
    return base;
  }

  // ---------------------------------------------------------------------------
  // INÍCIO
  // ---------------------------------------------------------------------------
  // Na impressão, os <details> abrem para o laudo sair completo.
  var abertosAntes = [];
  window.addEventListener("beforeprint", function () {
    abertosAntes = [];
    document.querySelectorAll(".laudo details").forEach(function (d) { abertosAntes.push([d, d.open]); d.open = true; });
  });
  window.addEventListener("afterprint", function () {
    abertosAntes.forEach(function (p) { p[0].open = p[1]; });
  });

  function iniciar() {
    tela = document.getElementById("tela");
    migalhas = document.getElementById("migalhas");
    if (!tela || !migalhas) return;
    var pular = document.querySelector(".pular");
    if (pular) pular.addEventListener("click", function (ev) { ev.preventDefault(); tela.focus(); });
    window.addEventListener("hashchange", render);
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
