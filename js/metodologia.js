/*
 * DAMMA · catálogo público da metodologia: só o que as telas e o validador do laudo usam
 * (nomes das verificações, resultados permitidos e seus rótulos, textos fixos do laudo).
 * O texto completo da metodologia é privado e não faz parte deste repositório.
 * Carregar antes de regras.js e app.js. Também é lido pelas funções em api/_lib/.
 */
window.DAMMA_METODO = {
  "versao": "v0.2",
  "especificacao": "DAMMA_Metodologia_Jornalistico_Historico_v0.2",
  "bannerTeste": "Laudo DAMMA · metodologia de verificação (passos obrigatórios + Jornalístico e Histórico). Indício técnico: não substitui perícia nem a decisão de quem o usa.",
  "limites": "Verifica conteúdo e afirmações, não acusa pessoa nem veículo. Não checa a notícia inteira, só as afirmações listadas. Prova o que o veículo declara e quando o conteúdo existia, não quem escreveu. Com jornal impresso, a comparação depende do OCR e não verifica papel, tinta nem diagramação.",
  "passos": [
    {
      "numero": 1,
      "nome": "O conteúdo foi alterado?",
      "pergunta": "O texto bate com o publicado? Há sinal de IA?",
      "regras": [
        "JO2",
        "JO4",
        "JO3",
        "JO8",
        "JO9"
      ]
    },
    {
      "numero": 2,
      "nome": "Fontes e autores",
      "pergunta": "Quem publicou, quando, e há prova independente de que existia?",
      "regras": [
        "JO1",
        "JO5",
        "JO6",
        "JO7"
      ]
    },
    {
      "numero": 3,
      "nome": "Bloco temático",
      "pergunta": "Regras do segmento",
      "regras": [
        "JO11",
        "CF1",
        "CF2",
        "CF3",
        "CF4",
        "HI1",
        "HI2",
        "HI3",
        "HI5",
        "HI6"
      ],
      "blocos": {
        "jornalistico": {
          "nome": "Jornalístico",
          "regras": [
            "JO11",
            "CF1",
            "CF2",
            "CF3",
            "CF4"
          ]
        },
        "historico": {
          "nome": "Histórico",
          "regras": [
            "HI1",
            "HI2",
            "HI3",
            "HI5",
            "HI6"
          ]
        }
      }
    },
    {
      "numero": 4,
      "nome": "Conclusão e cruzamento dos resultados",
      "pergunta": "Como os resultados se combinam",
      "regras": [
        "JO10",
        "HI7",
        "4.0"
      ]
    },
    {
      "numero": 5,
      "nome": "Laudo",
      "pergunta": "Saída escrita, com o método e as fontes",
      "regras": []
    }
  ],
  "tiposEntrada": {
    "url": "URL",
    "texto": "Texto",
    "print": "Print",
    "recorte": "Recorte",
    "print_pagina": "Print de página",
    "transcricao": "Transcrição"
  },
  "naturezas": {
    "conclui": "Conclusão firme",
    "indica": "Indício"
  },
  "regras": {
    "JO2": {
      "nome": "Cópia da página",
      "naturezaPadrao": null,
      "resultados": {
        "coletada_forense": "Cópia com prova de autenticidade",
        "coletada_simples": "Cópia simples",
        "falhou": "Falhou"
      }
    },
    "JO4": {
      "nome": "Achamos no veículo?",
      "naturezaPadrao": null,
      "resultados": {
        "localizada": "Localizada",
        "nao_localizada": "Não localizada"
      }
    },
    "JO3": {
      "nome": "Comparação com o publicado",
      "naturezaPadrao": null,
      "resultados": {
        "identico": "Idêntico",
        "so_forma": "Só diferenças de forma",
        "alterado": "Alterado",
        "nao_executado": "Não verificado"
      }
    },
    "JO8": {
      "nome": "Alterações após publicação",
      "naturezaPadrao": null,
      "resultados": {
        "sem_alteracao": "Sem alteração",
        "alterada_com_nota": "Alterada com nota",
        "alterada_sem_nota": "Alterada sem nota",
        "nao_executado": "Não verificado"
      }
    },
    "JO9": {
      "nome": "Sinais de IA",
      "naturezaPadrao": "indica",
      "resultados": {
        "sinal": "Sinal (baixo, médio ou alto)",
        "misto": "Misto",
        "sem_sinal": "Sem sinal"
      }
    },
    "JO1": {
      "nome": "Veículo",
      "naturezaPadrao": null,
      "resultados": {
        "confere": "Confere",
        "nao_confere": "Não confere",
        "inconclusivo": "Inconclusivo"
      }
    },
    "JO5": {
      "nome": "Autoria declarada",
      "naturezaPadrao": "indica",
      "resultados": {
        "confere": "Confere",
        "diverge": "Diverge",
        "sem_autoria_declarada": "Sem autoria declarada"
      }
    },
    "JO6": {
      "nome": "Data declarada",
      "naturezaPadrao": "indica",
      "resultados": {
        "ausente": "Ausente"
      }
    },
    "JO7": {
      "nome": "Prova de que já existia",
      "naturezaPadrao": "indica",
      "resultados": {
        "atestada_por_terceiro": "Atestada por terceiro",
        "nao_atestada": "Não atestada",
        "conflitante": "Conflitante",
        "nao_executado": "Não verificado"
      }
    },
    "JO11": {
      "nome": "Detalhe fora de época",
      "naturezaPadrao": "indica",
      "resultados": {
        "sem_anacronismo": "Sem detalhe fora de época",
        "anacronismo": "Detalhe fora de época"
      }
    },
    "CF1": {
      "nome": "Afirmações",
      "naturezaPadrao": null,
      "resultados": {}
    },
    "CF2": {
      "nome": "Checagens publicadas",
      "naturezaPadrao": null,
      "resultados": {
        "encontrada": "Encontrada",
        "nao_encontrada": "Não encontrada",
        "nao_executado": "Não verificado"
      }
    },
    "CF3": {
      "nome": "Evidências",
      "naturezaPadrao": null,
      "resultados": {
        "nao_executado": "Não verificado"
      }
    },
    "CF4": {
      "nome": "Veredito",
      "naturezaPadrao": null,
      "resultados": {
        "sustentada": "Sustentada",
        "refutada": "Refutada",
        "evidencia_insuficiente": "Evidência insuficiente",
        "evidencia_conflitante_ou_selecao_enviesada": "Evidência conflitante ou seleção enviesada"
      }
    },
    "HI1": {
      "nome": "Achamos a edição no arquivo do jornal?",
      "naturezaPadrao": null,
      "resultados": {
        "localizada": "Localizada",
        "localizada_em_outra_edicao": "Localizada em outra edição",
        "nao_localizada": "Não localizada",
        "acervo_indisponivel": "Acervo indisponível"
      }
    },
    "HI2": {
      "nome": "Bate com a página impressa?",
      "naturezaPadrao": "indica",
      "resultados": {
        "corresponde": "Corresponde",
        "corresponde_parcial": "Corresponde em parte",
        "nao_corresponde": "Não corresponde",
        "inconclusivo_ocr": "Inconclusivo (leitura automática da página digitalizada)",
        "nao_executado": "Não verificado"
      }
    },
    "HI3": {
      "nome": "Data, dia da semana e número da edição",
      "naturezaPadrao": null,
      "resultados": {
        "coerente": "Coerente",
        "incoerente": "Incoerente",
        "nao_verificavel": "Não verificável"
      }
    },
    "HI5": {
      "nome": "Quando circulou",
      "naturezaPadrao": null,
      "resultados": {
        "contexto_compativel": "Contexto compatível",
        "descompasso_temporal": "Notícia antiga apresentada como nova",
        "nao_aplicavel": "Não aplicável"
      }
    },
    "HI6": {
      "nome": "Confirmação independente",
      "naturezaPadrao": "indica",
      "resultados": {
        "confirmada": "Confirmada",
        "nao_confirmada": "Não confirmada",
        "nao_executado": "Não verificado"
      }
    },
    "JO10": {
      "nome": "Conclusão sobre de onde veio",
      "naturezaPadrao": null,
      "resultados": {
        "integro": "Íntegro",
        "Íntegro (coleta simples, a confirmar com coleta forense)": "Íntegro (cópia simples, a confirmar com cópia com prova de autenticidade)",
        "so_forma": "Só diferenças de forma",
        "alterado": "Alterado",
        "nao_localizada_no_veiculo": "Não localizada no veículo",
        "inconclusivo": "Inconclusivo"
      }
    },
    "HI7": {
      "nome": "Conclusão do Histórico",
      "naturezaPadrao": "indica",
      "resultados": {
        "corresponde_a_edicao": "Corresponde à edição",
        "corresponde_a_outra_edicao": "Corresponde a outra edição",
        "corresponde_parcial": "Corresponde em parte",
        "nao_localizada_no_acervo": "Não localizada no acervo",
        "descompasso_temporal": "Notícia antiga apresentada como nova",
        "inconclusivo": "Inconclusivo"
      }
    },
    "4.0": {
      "nome": "Cruzamento dos resultados",
      "naturezaPadrao": null,
      "resultados": {
        "dispara": "Dispara",
        "nao_dispara": "Não dispara"
      }
    }
  },
  "vereditos": {
    "sustentada": "Sustentada",
    "refutada": "Refutada",
    "evidencia_insuficiente": "Evidência insuficiente",
    "evidencia_conflitante_ou_selecao_enviesada": "Evidência conflitante ou seleção enviesada"
  },
  "consolidacao": {
    "procedencia": {
      "integro": "Íntegro",
      "Íntegro (coleta simples, a confirmar com coleta forense)": "Íntegro (cópia simples, a confirmar com cópia com prova de autenticidade)",
      "so_forma": "Só diferenças de forma",
      "alterado": "Alterado",
      "nao_localizada_no_veiculo": "Não localizada no veículo",
      "inconclusivo": "Inconclusivo"
    },
    "procedenciaMaximaColetaSimples": "Íntegro (coleta simples, a confirmar com coleta forense)",
    "historico": {
      "corresponde_a_edicao": "Corresponde à edição",
      "corresponde_a_outra_edicao": "Corresponde a outra edição",
      "corresponde_parcial": "Corresponde em parte",
      "nao_localizada_no_acervo": "Não localizada no acervo",
      "descompasso_temporal": "Notícia antiga apresentada como nova",
      "inconclusivo": "Inconclusivo"
    }
  },
  "qualidadeOcr": {
    "boa": "Boa",
    "regular": "Regular",
    "ruim": "Ruim",
    "nao_se_aplica": "Não se aplica"
  },
  "termosProibidos": [
    "notícia falsa",
    "notícia verdadeira",
    "o veículo mentiu",
    "fake news",
    "verdadeira",
    "mentiu"
  ]
};

/* Mapa plano código → rótulo PT-BR, para exibição (todas as regras + vereditos + consolidação + OCR). */
(function (M) {
  var r = {};
  Object.keys(M.regras).forEach(function (cod) {
    var res = M.regras[cod].resultados;
    Object.keys(res).forEach(function (k) { if (!(k in r)) r[k] = res[k]; });
  });
  [M.vereditos, M.consolidacao.procedencia, M.consolidacao.historico, M.qualidadeOcr, M.naturezas].forEach(function (o) {
    Object.keys(o).forEach(function (k) { if (!(k in r)) r[k] = o[k]; });
  });
  M.rotulos = r;
  M.rotulo = function (codigo) {
    if (codigo === null || codigo === undefined || codigo === "") return "";
    return Object.prototype.hasOwnProperty.call(r, codigo) ? r[codigo] : String(codigo);
  };
})(window.DAMMA_METODO);
