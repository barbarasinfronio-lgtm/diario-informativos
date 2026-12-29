/*
 * concursos-abertos.js — painel "Concursos com edital aberto e a caminho", no topo da página Editais.
 * Os dados ficam em editais/concursos-abertos.json (datas AAAA-MM-DD). A situação de cada um é calculada
 * pela data de hoje, então o painel "anda" sozinho: inscrições abertas → prova marcada → some depois da prova.
 */
(function () {
  "use strict";
  var root = document.getElementById("editais-main");
  if (!root || document.getElementById("concursos-abertos")) return;
  var DADOS = "https://barbarasinfronio-lgtm.github.io/diario-informativos/editais/concursos-abertos.json";
  var GRUPOS = [
    { id: "abertas", titulo: "🟢 Inscrições abertas" },
    { id: "abrir", titulo: "🟡 Edital publicado, inscrições vão abrir" },
    { id: "prova", titulo: "📝 Inscrições encerradas, prova marcada" },
    { id: "previstos", titulo: "🔜 Edital esperado" }
  ];
  var carreira = "todas", previstosAbertos = false;

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function hoje() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function br(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }
  function dias(de, ate) { return Math.round((Date.parse(ate) - Date.parse(de)) / 864e5); }
  function faltam(n) { return n === 0 ? "hoje" : n === 1 ? "amanhã" : "em " + n + " dias"; }

  // null = já passou e não aparece
  function situacao(c, h) {
    if (c.prova && c.prova < h) return null;
    if (c.inscricaoInicio && c.inscricaoInicio > h) return { grupo: "abrir", ordem: c.inscricaoInicio, aviso: "Inscrições abrem " + faltam(dias(h, c.inscricaoInicio)) };
    if (c.inscricaoFim && c.inscricaoFim >= h) return { grupo: "abertas", ordem: c.inscricaoFim, aviso: "Inscrições encerram " + faltam(dias(h, c.inscricaoFim)) };
    if (c.prova) return { grupo: "prova", ordem: c.prova, aviso: "Prova " + faltam(dias(h, c.prova)) };
    if (c.inscricaoFim) return null;
    return { grupo: "previstos", ordem: c.orgao, aviso: "" };
  }

  function cartao(x) {
    var c = x.c, linhas = [];
    if (c.inscricaoInicio || c.inscricaoFim) linhas.push("Inscrições: " + (c.inscricaoInicio ? br(c.inscricaoInicio) + " a " : "até ") + br(c.inscricaoFim));
    if (c.prova) linhas.push("Prova objetiva: " + br(c.prova));
    if (c.banca) linhas.push("Banca: " + c.banca);
    if (c.vagas) linhas.push("Vagas: " + c.vagas);
    var fonte = /^https:\/\//.test(c.fonte || "") ? '<a href="' + esc(c.fonte) + '" target="_blank" rel="noopener">fonte' + (c.oficial ? " oficial" : "") + " ↗</a>" : "";
    return '<li class="ca-item"><strong>' + esc(c.orgao) + "</strong> — " + esc(c.cargo) +
      (x.s.aviso ? ' <span class="ca-aviso">' + esc(x.s.aviso) + "</span>" : "") +
      '<div class="ca-det">' + linhas.map(esc).join(" · ") + (fonte ? " · " + fonte : "") + "</div>" +
      (c.nota ? '<div class="ca-nota">' + esc(c.nota) + "</div>" : "") + "</li>";
  }

  var caixa, dados;
  function desenhar() {
    var h = hoje(), todos = [];
    dados.concursos.forEach(function (c) { var s = situacao(c, h); if (s) todos.push({ c: c, s: s }); });
    var carreiras = [];
    todos.forEach(function (x) { if (carreiras.indexOf(x.c.carreira) < 0) carreiras.push(x.c.carreira); });
    carreiras.sort();
    var vis = todos.filter(function (x) { return carreira === "todas" || x.c.carreira === carreira; });
    var abertas = todos.filter(function (x) { return x.s.grupo === "abertas"; }).length;
    var aberto = caixa.querySelector("details") ? caixa.querySelector("details").open : true;
    var p = caixa.querySelector(".ca-previstos");
    if (p) previstosAbertos = p.open;
    caixa.innerHTML = "<details" + (aberto ? " open" : "") + "><summary><b>📣 Concursos abertos e a caminho</b>" +
      (abertas ? ' <span class="ca-aviso">' + abertas + " com inscrições abertas</span>" : "") + "</summary>" +
      '<div class="ca-filtros">' + ["todas"].concat(carreiras).map(function (k) {
        return '<button type="button" class="chip' + (k === carreira ? " is-on" : "") + '" data-carreira="' + esc(k) + '" aria-pressed="' + (k === carreira) + '">' + esc(k === "todas" ? "Todas as carreiras" : k) + "</button>";
      }).join("") + "</div>" +
      GRUPOS.map(function (g) {
        var l = vis.filter(function (x) { return x.s.grupo === g.id; }).sort(function (a, b) { return a.s.ordem < b.s.ordem ? -1 : 1; });
        if (!l.length) return "";
        var lista = "<ul>" + l.map(cartao).join("") + "</ul>";
        // os ainda sem edital são muitos: ficam recolhidos
        return g.id !== "previstos" ? "<h3>" + g.titulo + "</h3>" + lista
          : '<details class="ca-previstos"' + (previstosAbertos ? " open" : "") + "><summary><b>" + g.titulo + " (" + l.length + ")</b></summary>" + lista + "</details>";
      }).join("") +
      '<p class="ca-rodape">Datas levantadas em ' + esc(br(dados.conferidoEm)) + ", a partir de buscas em fontes públicas (parte delas, portais de cursos). Confira sempre no edital e no site da banca antes de se inscrever.</p></details>";
  }

  fetch(DADOS, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      if (!j || !j.concursos) return;
      dados = j;
      var st = document.createElement("style");
      st.textContent =
        "#concursos-abertos{margin:0 0 18px;padding:14px 16px;border:1px solid var(--surface-line,#cbd5e1);border-radius:var(--radius,12px);background:var(--surface,#fff);color:var(--ink,#1c2130);font-size:calc(14px * var(--fs-scale,1))}" +
        "#concursos-abertos summary{cursor:pointer}#concursos-abertos .ca-previstos{margin-top:14px}#concursos-abertos h3{margin:14px 0 6px;font-size:1em}" +
        "#concursos-abertos ul{list-style:none;margin:0;padding:0}#concursos-abertos .ca-item{padding:8px 0;border-top:1px solid var(--surface-line,#e2e8f0)}" +
        "#concursos-abertos .ca-det,#concursos-abertos .ca-nota,#concursos-abertos .ca-rodape{font-size:.9em;color:var(--ink-soft,#5a6270);margin-top:2px}" +
        "#concursos-abertos .ca-aviso{display:inline-block;font-size:.85em;font-weight:700;padding:1px 8px;border-radius:999px;border:1px solid currentColor;color:var(--accent,#2f6fd6)}" +
        "#concursos-abertos .ca-filtros{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}" +
        "#concursos-abertos .ca-filtros button{cursor:pointer;font:inherit;font-size:.85em;padding:4px 10px;border-radius:999px;border:1px solid var(--surface-line,#cbd5e1);background:transparent;color:inherit}" +
        "#concursos-abertos .ca-filtros button.is-on{background:var(--accent,#2f6fd6);border-color:var(--accent,#2f6fd6);color:#fff}";
      document.head.appendChild(st);
      caixa = document.createElement("section");
      caixa.id = "concursos-abertos";
      caixa.setAttribute("aria-label", "Concursos abertos e a caminho");
      caixa.addEventListener("click", function (e) {
        var b = e.target.closest("[data-carreira]");
        if (b) { carreira = b.getAttribute("data-carreira"); desenhar(); }
      });
      root.parentNode.insertBefore(caixa, root);
      desenhar();
    }).catch(function () {});
})();
