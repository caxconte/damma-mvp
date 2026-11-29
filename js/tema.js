/* DAMMA · tema claro/escuro. Carregado sem defer no <head> para aplicar o tema antes da primeira pintura.
   Sem escolha salva, segue a preferência do sistema (e acompanha a mudança dela). A escolha fica em localStorage. */
(function () {
  var CHAVE = "damma-tema";
  var raiz = document.documentElement;
  var consulta = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function salvo() {
    try { var v = localStorage.getItem(CHAVE); return v === "escuro" || v === "claro" ? v : null; } catch (e) { return null; }
  }
  function doSistema() { return consulta && consulta.matches ? "escuro" : "claro"; }

  function aplicar(tema) {
    raiz.setAttribute("data-tema", tema);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", tema === "escuro" ? "#141D21" : "#1E2B30");
    var botoes = document.querySelectorAll("[data-tema-botao]");
    // O botão nomeia o tema para o qual ele muda: no escuro, "Tema claro"; no claro, "Tema escuro".
    for (var i = 0; i < botoes.length; i++) {
      var rotulo = botoes[i].querySelector(".tema-rotulo");
      if (rotulo) rotulo.textContent = tema === "escuro" ? "Tema claro" : "Tema escuro";
    }
  }

  aplicar(salvo() || doSistema());

  document.addEventListener("DOMContentLoaded", function () {
    aplicar(raiz.getAttribute("data-tema"));
    var botoes = document.querySelectorAll("[data-tema-botao]");
    for (var i = 0; i < botoes.length; i++) {
      botoes[i].addEventListener("click", function () {
        var novo = raiz.getAttribute("data-tema") === "escuro" ? "claro" : "escuro";
        try { localStorage.setItem(CHAVE, novo); } catch (e) { /* sem armazenamento: vale só nesta página */ }
        aplicar(novo);
      });
    }
  });

  if (consulta) {
    var mudou = function (e) { if (!salvo()) aplicar(e.matches ? "escuro" : "claro"); };
    if (consulta.addEventListener) consulta.addEventListener("change", mudou);
    else if (consulta.addListener) consulta.addListener(mudou);
  }
})();
