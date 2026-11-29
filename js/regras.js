/*
 * DAMMA · regras do laudo: validação do JSON do laudo e consolidação dos resultados
 * (de onde veio, histórico e cruzamento dos resultados), usadas pelas telas e pelas funções em api/_lib/.
 * Lê o catálogo de js/metodologia.js (window.DAMMA_METODO). Expõe window.DAMMA_REGRAS.
 */
(function () {
  var M = window.DAMMA_METODO;
  var MAX_SIMPLES = M.consolidacao.procedenciaMaximaColetaSimples;

  function obj(x) { return x !== null && typeof x === "object" && !Array.isArray(x); }
  function res(r) { return obj(r) && typeof r.resultado === "string" ? r.resultado : ""; }
  function txt(r) {
    if (!obj(r)) return "";
    var ev = r.evidencia;
    if (Array.isArray(ev)) ev = ev.join("; ");
    return [ev || "", r.observacao || ""].filter(Boolean).join(" · ");
  }
  function histAplicado(l) { return obj(l.historico) && l.historico.aplicado === true; }
  function pega(l, grupo, cod) {
    if (!obj(l) || !obj(l.procedencia) || !obj(l.procedencia[grupo])) return {};
    return l.procedencia[grupo][cod] || {};
  }
  function hi(l, cod) { return histAplicado(l) && obj(l.historico[cod]) ? l.historico[cod] : {}; }

  /* ------------------------------------------------------------------ validação */
  var CHAVES = {
    raiz: ["modo", "especificacao", "executor", "entrada", "procedencia", "checagem", "historico", "revisao_integrada", "limites", "executado_por"],
    executor: ["nome", "modelo", "versao"],
    entrada: ["tipo", "conteudo_sha256", "veiculo_alegado", "autor_alegado", "data_alegada", "pagina_alegada", "contexto_circulacao", "recebido_em"],
    procedencia: ["identidade", "integridade", "sinais_ia", "resultado", "pontos_inconclusivos"],
    identidade: ["JO1", "JO4", "JO5", "JO6", "JO7", "JO11"],
    integridade: ["JO2", "JO3", "JO8"],
    sinais_ia: ["JO9"],
    checagem: ["afirmacoes", "nao_verificaveis", "resumo"],
    afirmacao: ["id", "texto", "trecho", "checagens_cf2", "evidencias_cf3", "veredito", "justificativa"],
    evidencia: ["fonte", "url", "data", "posicao", "sha256", "peso"],
    resumo: ["sustentada", "refutada", "evidencia_insuficiente", "evidencia_conflitante_ou_selecao_enviesada"],
    historico: ["aplicado", "HI1", "HI2", "HI3", "HI5", "HI6", "marcadores_de_epoca_usados_na_JO11", "qualidade_ocr", "resultado", "pontos_inconclusivos"],
    regra: ["resultado", "evidencia", "natureza", "observacao"],
    executado_por: ["passo1", "passo2", "passo3", "passo4", "passo5"]
  };
  var DATA = /^\d{4}-\d{2}-\d{2}$/;

  function chaves(o, permitidas, caminho, p) {
    var faltam = permitidas.filter(function (k) { return !(k in o); });
    var sobram = Object.keys(o).filter(function (k) { return permitidas.indexOf(k) < 0; });
    if (faltam.length) p.push(caminho + ": faltam os campos " + faltam.join(", ") + ".");
    if (sobram.length) p.push(caminho + ": campos fora da seção 8 (não criar campo novo): " + sobram.join(", ") + ".");
  }

  function resultadoPermitido(cod, valor) {
    if (valor === "") return true; // não preenchido
    var def = M.regras[cod];
    if (!def) return false;
    if (Object.prototype.hasOwnProperty.call(def.resultados, valor)) return true;
    if (cod === "JO6" && DATA.test(valor)) return true;
    if (cod === "JO9" && /^sinal( \((baixo|médio|medio|alto)\))?$/.test(valor)) return true;
    return false;
  }

  function validarRegra(cod, r, caminho, p, coletaForense) {
    if (!obj(r)) { p.push(caminho + ": deve ser um objeto."); return; }
    if (Object.keys(r).length === 0) return; // {} do modelo da seção 8: não preenchido
    chaves(r, CHAVES.regra, caminho, p);
    if (typeof r.resultado !== "string") p.push(caminho + ".resultado: deve ser texto.");
    else if (!resultadoPermitido(cod, r.resultado))
      p.push(caminho + ".resultado: \"" + r.resultado + "\" não é resultado permitido da " + cod + ".");
    if (!(typeof r.evidencia === "string" || Array.isArray(r.evidencia)))
      p.push(caminho + ".evidencia: deve ser texto ou lista.");
    if (["conclui", "indica", ""].indexOf(r.natureza) < 0)
      p.push(caminho + ".natureza: deve ser \"conclui\" ou \"indica\".");
    if (r.natureza === "conclui") {
      if (M.regras[cod] && M.regras[cod].naturezaPadrao === "indica")
        p.push(caminho + ".natureza: a " + cod + " tem natureza sempre \"indica\".");
      else if (!coletaForense)
        p.push(caminho + ".natureza: \"conclui\" exige coleta forense (seção 3).");
    }
    if (typeof r.observacao !== "string") p.push(caminho + ".observacao: deve ser texto.");
  }

  function textos(x, acc) {
    if (typeof x === "string") acc.push(x);
    else if (Array.isArray(x)) x.forEach(function (y) { textos(y, acc); });
    else if (obj(x)) Object.keys(x).forEach(function (k) { textos(x[k], acc); });
    return acc;
  }

  function validarLaudo(json) {
    var p = [];
    try {
      var l = json;
      if (typeof l === "string") {
        try { l = JSON.parse(l); } catch (e) { return ["JSON inválido: " + e.message]; }
      }
      if (!obj(l)) return ["O laudo deve ser um objeto JSON."];
      chaves(l, CHAVES.raiz, "laudo", p);
      if (l.modo !== "teste") p.push("modo: deve ser \"teste\" (seção 8).");
      if (l.especificacao !== M.especificacao) p.push("especificacao: deve ser \"" + M.especificacao + "\".");

      if (obj(l.executor)) {
        chaves(l.executor, CHAVES.executor, "executor", p);
        CHAVES.executor.forEach(function (k) { if (k in l.executor && typeof l.executor[k] !== "string") p.push("executor." + k + ": deve ser texto."); });
      } else p.push("executor: deve ser um objeto.");

      if (obj(l.entrada)) {
        chaves(l.entrada, CHAVES.entrada, "entrada", p);
        CHAVES.entrada.forEach(function (k) { if (k in l.entrada && typeof l.entrada[k] !== "string") p.push("entrada." + k + ": deve ser texto."); });
        if (l.entrada.tipo && !Object.prototype.hasOwnProperty.call(M.tiposEntrada, l.entrada.tipo))
          p.push("entrada.tipo: \"" + l.entrada.tipo + "\" fora de url, texto, print, recorte, print_pagina, transcricao.");
        if (l.entrada.data_alegada && !DATA.test(l.entrada.data_alegada))
          p.push("entrada.data_alegada: usar AAAA-MM-DD.");
      } else p.push("entrada: deve ser um objeto.");

      var coletaForense = false;
      if (obj(l.procedencia)) {
        var pr = l.procedencia;
        chaves(pr, CHAVES.procedencia, "procedencia", p);
        coletaForense = obj(pr.integridade) && obj(pr.integridade.JO2) && pr.integridade.JO2.resultado === "coletada_forense";
        ["identidade", "integridade", "sinais_ia"].forEach(function (g) {
          if (!obj(pr[g])) { p.push("procedencia." + g + ": deve ser um objeto."); return; }
          chaves(pr[g], CHAVES[g], "procedencia." + g, p);
          CHAVES[g].forEach(function (cod) { if (cod in pr[g]) validarRegra(cod, pr[g][cod], "procedencia." + g + "." + cod, p, coletaForense); });
        });
        if (typeof pr.resultado !== "string" || (pr.resultado && !Object.prototype.hasOwnProperty.call(M.consolidacao.procedencia, pr.resultado)))
          p.push("procedencia.resultado: \"" + pr.resultado + "\" não é resultado da JO10.");
        else if (pr.resultado === "integro" && !coletaForense)
          p.push("procedencia.resultado: com coleta simples, OCR ou tela, no máximo \"" + MAX_SIMPLES + "\" (JO10, regra 4).");
        if (!Array.isArray(pr.pontos_inconclusivos)) p.push("procedencia.pontos_inconclusivos: deve ser lista.");
      } else p.push("procedencia: deve ser um objeto.");

      if (obj(l.checagem)) {
        var c = l.checagem;
        chaves(c, CHAVES.checagem, "checagem", p);
        var conta = { sustentada: 0, refutada: 0, evidencia_insuficiente: 0, evidencia_conflitante_ou_selecao_enviesada: 0 };
        if (Array.isArray(c.afirmacoes)) {
          if (c.afirmacoes.length > 5) p.push("checagem.afirmacoes: no máximo 5 afirmações (CF1).");
          c.afirmacoes.forEach(function (a, i) {
            var cam = "checagem.afirmacoes[" + i + "]";
            if (!obj(a)) { p.push(cam + ": deve ser um objeto."); return; }
            chaves(a, CHAVES.afirmacao, cam, p);
            if (!/^A[1-5]$/.test(a.id)) p.push(cam + ".id: usar A1 a A5.");
            if (a.veredito && !Object.prototype.hasOwnProperty.call(M.vereditos, a.veredito))
              p.push(cam + ".veredito: \"" + a.veredito + "\" não é veredito da CF4.");
            if (Object.prototype.hasOwnProperty.call(conta, a.veredito)) conta[a.veredito]++;
            if (!Array.isArray(a.checagens_cf2)) p.push(cam + ".checagens_cf2: deve ser lista.");
            if (!Array.isArray(a.evidencias_cf3)) p.push(cam + ".evidencias_cf3: deve ser lista.");
            else a.evidencias_cf3.forEach(function (e, j) {
              var ce = cam + ".evidencias_cf3[" + j + "]";
              if (!obj(e)) { p.push(ce + ": deve ser um objeto."); return; }
              chaves(e, CHAVES.evidencia, ce, p);
              if (e.posicao !== undefined && ["anterior", "posterior", ""].indexOf(e.posicao) < 0) p.push(ce + ".posicao: \"anterior\" ou \"posterior\".");
              if (e.peso !== undefined && [1, 2, 3, 4, 5].indexOf(e.peso) < 0) p.push(ce + ".peso: de 1 a 5 (seção 6).");
            });
          });
        } else p.push("checagem.afirmacoes: deve ser lista.");
        if (!Array.isArray(c.nao_verificaveis)) p.push("checagem.nao_verificaveis: deve ser lista.");
        if (obj(c.resumo)) {
          chaves(c.resumo, CHAVES.resumo, "checagem.resumo", p);
          CHAVES.resumo.forEach(function (k) {
            if (k in c.resumo && c.resumo[k] !== conta[k])
              p.push("checagem.resumo." + k + ": " + c.resumo[k] + " no resumo, " + conta[k] + " nas afirmações.");
          });
        } else p.push("checagem.resumo: deve ser um objeto.");
      } else p.push("checagem: deve ser um objeto.");

      if (obj(l.historico)) {
        var h = l.historico;
        if (h.aplicado === false) {
          var extras = Object.keys(h).filter(function (k) { return k !== "aplicado"; });
          if (extras.length) p.push("historico: quando não se aplica, só {\"aplicado\": false} (seção 8); sobram " + extras.join(", ") + ".");
        } else if (h.aplicado === true) {
          chaves(h, CHAVES.historico, "historico", p);
          ["HI1", "HI2", "HI3", "HI5", "HI6"].forEach(function (cod) { if (cod in h) validarRegra(cod, h[cod], "historico." + cod, p, coletaForense); });
          if (!Array.isArray(h.marcadores_de_epoca_usados_na_JO11)) p.push("historico.marcadores_de_epoca_usados_na_JO11: deve ser lista.");
          if (h.qualidade_ocr && !Object.prototype.hasOwnProperty.call(M.qualidadeOcr, h.qualidade_ocr))
            p.push("historico.qualidade_ocr: usar boa, regular, ruim ou nao_se_aplica.");
          if (h.resultado && !Object.prototype.hasOwnProperty.call(M.consolidacao.historico, h.resultado))
            p.push("historico.resultado: \"" + h.resultado + "\" não é resultado da HI7.");
          if (!Array.isArray(h.pontos_inconclusivos)) p.push("historico.pontos_inconclusivos: deve ser lista.");
          var ocr = ["boa", "regular", "ruim"].indexOf(h.qualidade_ocr) >= 0;
          ["HI1", "HI2", "HI3", "HI5", "HI6"].forEach(function (cod) {
            if (obj(h[cod]) && h[cod].natureza === "conclui" && ocr) p.push("historico." + cod + ".natureza: com OCR, tudo \"indica\" (HI7, regra 1).");
          });
        } else p.push("historico.aplicado: deve ser true ou false.");
      } else p.push("historico: deve ser um objeto.");

      if (!Array.isArray(l.revisao_integrada)) p.push("revisao_integrada: deve ser lista.");
      if (l.limites !== M.limites) p.push("limites: deve ser o texto fixo da seção 8.");

      if (obj(l.executado_por)) {
        chaves(l.executado_por, CHAVES.executado_por, "executado_por", p);
        CHAVES.executado_por.forEach(function (k) {
          if (k in l.executado_por && ["Cortex", "DAMMA"].indexOf(l.executado_por[k]) < 0) p.push("executado_por." + k + ": \"Cortex\" ou \"DAMMA\" (seção 0.4).");
        });
      } else p.push("executado_por: deve ser um objeto.");

      var tudo = textos(l, []).join(" \n ").toLowerCase();
      var achados = M.termosProibidos.filter(function (t) { return tudo.indexOf(t) >= 0; });
      achados.forEach(function (t) {
        // "verdadeira" dentro de "notícia verdadeira" já foi apontado.
        var contido = achados.some(function (u) { return u !== t && u.indexOf(t) >= 0; });
        if (!contido) p.push("Termo proibido pela seção 7: \"" + t + "\".");
      });
      var fals = tudo.match(/\bfals[ao]\b/i);
      if (fals) p.push("Termo \"" + fals[0] + "\" encontrado: o laudo nunca diz \"falsa\" ou \"falso\" (seções 4, 5.2 e 7).");
    } catch (e) {
      p.push("Erro ao validar: " + (e && e.message ? e.message : String(e)));
    }
    return p;
  }

  /* -------------------------------------------------------- consolidação JO10 */
  function consolidarProcedencia(laudo) {
    try {
      if (!obj(laudo) || !obj(laudo.procedencia)) return { resultado: null, motivo: "Laudo sem procedência." };
      var jo2 = res(pega(laudo, "integridade", "JO2"));
      var jo3r = pega(laudo, "integridade", "JO3"), jo3 = res(jo3r);
      var jo4 = res(pega(laudo, "identidade", "JO4"));
      var hi1 = res(hi(laudo, "HI1")), hi2 = res(hi(laudo, "HI2"));
      var forense = jo2 === "coletada_forense";
      // Alteração só de metadado (seção 6, 4.0 item 2): HI3 incoerente com HI2 corresponde.
      var soMetadado = res(hi(laudo, "HI3")) === "incoerente" && hi2 === "corresponde";

      if (jo2 === "falhou")
        return { resultado: "inconclusivo", motivo: "Sem coleta (JO2 falhou): procedência inconclusiva (JO10, regra 2)." };
      if (jo4 === "nao_localizada")
        return { resultado: "nao_localizada_no_veiculo", motivo: "JO4 nao_localizada: o conteúdo não foi localizado no veículo. Não localizar não indica inexistência." };
      if (jo3 === "nao_executado" || hi1 === "acervo_indisponivel" || hi1 === "nao_localizada" || hi2 === "nao_executado")
        return { resultado: "inconclusivo", motivo: "Sem página para comparar (" +
          [jo3 === "nao_executado" ? "JO3 nao_executado" : "", hi1 === "acervo_indisponivel" || hi1 === "nao_localizada" ? "HI1 " + hi1 : "", hi2 === "nao_executado" ? "HI2 nao_executado" : ""].filter(Boolean).join(", ") +
          "): procedência inconclusiva (JO10, regra 2)." };
      // Regra 3: sinais em conflito entre o texto (JO3) e a página (HI2)
      if ((jo3 === "alterado" && hi2 === "corresponde" && !soMetadado) || ((jo3 === "identico" || jo3 === "so_forma") && hi2 === "nao_corresponde"))
        return { resultado: "inconclusivo", motivo: "Sinais em conflito: JO3 " + jo3 + " e HI2 " + hi2 + " (JO10, regra 3)." };
      if (jo3 === "alterado")
        return { resultado: "alterado", motivo: "JO3 alterado" + (txt(jo3r) ? ": " + txt(jo3r) : "") + "." };
      if (jo3 === "so_forma")
        return { resultado: "so_forma", motivo: "JO3 so_forma: só diferenças de forma (inclui diferença só de OCR)." };
      if (jo3 === "identico") {
        if (forense) return { resultado: "integro", motivo: "JO3 identico, com coleta forense (JO10, regra 1)." };
        return { resultado: MAX_SIMPLES, motivo: "JO3 identico com coleta simples, OCR ou tela: no máximo \"" + MAX_SIMPLES + "\" (JO10, regra 4)." };
      }
      return { resultado: null, motivo: "JO3 sem resultado: não há base para consolidar a procedência (dados ainda não disponíveis)." };
    } catch (e) {
      return { resultado: null, motivo: "Erro ao consolidar: " + (e && e.message ? e.message : String(e)) };
    }
  }

  /* --------------------------------------------------------- consolidação HI7 */
  function consolidarHistorico(laudo) {
    try {
      if (!obj(laudo) || !obj(laudo.historico)) return { resultado: null, motivo: "Laudo sem bloco Histórico." };
      if (laudo.historico.aplicado !== true) return { resultado: null, motivo: "Histórico não se aplica a este conteúdo." };
      var hi1r = hi(laudo, "HI1"), hi3r = hi(laudo, "HI3");
      var hi1 = res(hi1r), hi2 = res(hi(laudo, "HI2")), hi3 = res(hi3r), hi5 = res(hi(laudo, "HI5"));

      if (hi5 === "descompasso_temporal")
        return { resultado: "descompasso_temporal", motivo: "HI5 descompasso_temporal: o bloco sai descompasso_temporal, mesmo com HI1 localizada e HI2 corresponde (HI7, regra 5)." };
      if (hi1 === "acervo_indisponivel")
        return { resultado: "inconclusivo", motivo: "HI1 acervo_indisponivel: inconclusivo naquele ponto (HI7, regra 3)." };
      if (hi2 === "inconclusivo_ocr")
        return { resultado: "inconclusivo", motivo: "HI2 inconclusivo_ocr: inconclusivo naquele ponto (HI7, regra 3)." };
      if (hi1 === "nao_localizada")
        return { resultado: "nao_localizada_no_acervo", motivo: "HI1 nao_localizada." };
      if (hi2 === "corresponde" && hi3 === "incoerente")
        return { resultado: "corresponde_parcial", motivo: "HI2 corresponde com HI3 incoerente: corresponde_parcial, trecho: cabeçalho" + (txt(hi3r) ? " (" + txt(hi3r) + ")" : "") + " (HI7, regra 4)." };
      if (hi2 === "nao_corresponde")
        return { resultado: null, motivo: "A HI7 não define o resultado do bloco para HI2 nao_corresponde; resultado declarado pelo executor." };
      if (hi1 === "localizada_em_outra_edicao" && (hi2 === "" || hi2 === "corresponde"))
        return { resultado: "corresponde_a_outra_edicao", motivo: "HI1 localizada_em_outra_edicao" + (txt(hi1r) ? ": " + txt(hi1r) : "") + "." };
      if (hi2 === "corresponde_parcial")
        return { resultado: "corresponde_parcial", motivo: "HI2 corresponde_parcial (trechos sem par)." };
      if (hi1 === "localizada" && hi2 === "corresponde" && hi3 !== "incoerente")
        return { resultado: "corresponde_a_edicao", motivo: "HI1 localizada, HI2 corresponde" + (hi3 ? ", HI3 " + hi3 : "") + "." };
      return { resultado: null, motivo: "Resultados da HI1, HI2 e HI3 insuficientes para consolidar (dados ainda não disponíveis)." };
    } catch (e) {
      return { resultado: null, motivo: "Erro ao consolidar: " + (e && e.message ? e.message : String(e)) };
    }
  }

  /* -------------------------------------------- revisão integrada 4.0 (apoio) */
  // Diz se o gatilho da 4.0 está presente e, se a lista estiver vazia, a linha de "por quê".
  function revisaoIntegrada(laudo) {
    try {
      var jo3 = res(pega(laudo, "integridade", "JO3"));
      var hi2 = res(hi(laudo, "HI2")), hi3 = res(hi(laudo, "HI3"));
      var nAfirm = obj(laudo.checagem) && Array.isArray(laudo.checagem.afirmacoes) ? laudo.checagem.afirmacoes.length : 0;
      var soMetadado = hi3 === "incoerente" && hi2 === "corresponde";
      var gatilho = hi2 === "nao_corresponde" || (jo3 === "alterado" && !soMetadado);
      if (gatilho && nAfirm > 0)
        return { dispara: true, motivo: (hi2 === "nao_corresponde" ? "HI2 nao_corresponde" : "JO3 alterado") + " em trecho com afirmação da CF1 (4.0, item 1)." };
      if (gatilho)
        return { dispara: null, motivo: "Há " + (hi2 === "nao_corresponde" ? "HI2 nao_corresponde" : "JO3 alterado") + ", mas nenhuma afirmação da CF1 listada: aguardando JSON do Cortex." };
      if (soMetadado || hi3 === "incoerente")
        return { dispara: false, motivo: "Alteração só de metadado (cabeçalho) fica na HI3 e na JO3, sem revisão integrada (4.0, item 2)." };
      return { dispara: false, motivo: "Sem gatilho: nenhum trecho com HI2 nao_corresponde ou JO3 alterado (4.0, item 4)." };
    } catch (e) {
      return { dispara: null, motivo: "Erro: " + (e && e.message ? e.message : String(e)) };
    }
  }

  /* Conferência automática: resultado declarado x recalculado. bate: true | false | null (sem base). */
  function conferir(laudo) {
    var out = {};
    [["procedencia", consolidarProcedencia], ["historico", consolidarHistorico]].forEach(function (par) {
      var declarado = obj(laudo) && obj(laudo[par[0]]) ? (laudo[par[0]].resultado || "") : "";
      var c = par[1](laudo);
      out[par[0]] = {
        declarado: declarado, calculado: c.resultado, motivo: c.motivo,
        bate: declarado && c.resultado ? declarado === c.resultado : null
      };
    });
    return out;
  }

  function avaliar(caso) {
    return caso && caso.laudo ? caso.laudo : null;
  }

  window.DAMMA_REGRAS = {
    versao: "v0.2",
    validarLaudo: validarLaudo,
    consolidarProcedencia: consolidarProcedencia,
    consolidarHistorico: consolidarHistorico,
    revisaoIntegrada: revisaoIntegrada,
    conferir: conferir,
    avaliar: avaliar
  };
})();
