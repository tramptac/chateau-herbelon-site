/* Château d'Herbelon — page Les archives : photo, transcription et français moderne côte à côte.
   Données : documents/archives.json (généré depuis le dépôt tramptac/herbelon-archives). */
(function () {
  "use strict";
  var root = document.querySelector('.view[data-view="archives"]');
  if (!root) return;
  var en = document.documentElement.lang === "en";
  var base = document.documentElement.getAttribute("data-root") || "./";
  var $ = function (id) { return document.getElementById(id); };
  var docs = [], cur = -1, page = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* transcription : retours à la ligne « | », notes entre crochets, mots barrés, lectures douteuses */
  function lit(s) {
    return esc(s)
      .replace(/~~(.+?)~~/g, "<del>$1</del>")
      .replace(/\[([^\[\]]*)\]/g, '<span class="ar-note">[$1]</span>')
      .replace(/\(\?\)/g, '<span class="ar-q">(?)</span>')
      .replace(/ \|\s*\n/g, "<br>").replace(/ \| /g, "<br>").replace(/ \|$/g, "")
      .replace(/\n/g, "<br>");
  }
  /* français moderne : petit Markdown (paragraphes, listes, gras, italique) */
  function md(s) {
    var out = [], list = null;
    String(s || "").split(/\n/).forEach(function (line) {
      var t = line.trim();
      var inline = function (x) {
        return esc(x).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/`(.+?)`/g, "$1");
      };
      var li = t.match(/^[-*] (.*)$/);
      if (li) { if (!list) { list = []; } list.push("<li>" + inline(li[1]) + "</li>"); return; }
      if (list) { out.push("<ul>" + list.join("") + "</ul>"); list = null; }
      if (!t) return;
      var h = t.match(/^#{1,4} (.*)$/);
      out.push(h ? "<p><strong>" + inline(h[1]) + "</strong></p>" : "<p>" + inline(t) + "</p>");
    });
    if (list) out.push("<ul>" + list.join("") + "</ul>");
    return out.join("");
  }

  function showPage(p) {
    var d = docs[cur]; if (!d) return;
    var n = d.pages.length;
    page = (p + n) % n;
    var pg = d.pages[page];
    var src = base + pg.img;
    $("ar-img").src = src;
    $("ar-img").alt = (en ? "Page " : "Page ") + pg.n + (en ? " of the original document " : " du document original ") + d.id;
    $("ar-zoom").href = src;
    $("ar-cap").textContent = d.cote + " · " + d.id + " · " + (en ? "page " + pg.n + " of " + n : "page " + pg.n + " sur " + n);
    $("ar-lit").innerHTML = (page === 0 && d.intro ? '<p class="ar-note">' + lit(d.intro) + "</p>" : "") +
      (lit(pg.lit) || '<span class="ar-note">' + (en ? "[nothing to transcribe on this page]" : "[rien à transcrire sur cette page]") + "</span>");
    Array.prototype.forEach.call($("ar-pages").children, function (b, i) { b.setAttribute("aria-current", i === page ? "true" : "false"); });
  }

  function open(i, scroll) {
    if (!docs[i]) return;
    cur = i;
    var d = docs[i];
    $("ar-title").textContent = en ? d.court_en : d.titre;
    $("ar-why").textContent = en ? d.pourquoi_en : d.pourquoi;
    $("ar-meta").textContent = (i + 1) + " / " + docs.length + " · " + (d.date || d.date_iso || "") + " · " + d.cote;
    $("ar-mod").innerHTML = md(d.moderne);
    $("ar-pages").innerHTML = d.pages.map(function (p, k) {
      return '<button type="button" data-p="' + k + '" aria-label="Page ' + p.n + '">p' + p.n + "</button>";
    }).join("");
    root.querySelectorAll(".ar-doc").forEach(function (a) {
      if (a.getAttribute("data-doc") === d.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    showPage(0);
    if (scroll) { try { $("document").scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { $("document").scrollIntoView(); } }
  }

  function fromHash(scroll) {
    var h = (location.hash || "").replace("#", "");
    var i = docs.findIndex(function (d) { return d.id === h; });
    if (i >= 0) open(i, scroll);
    else if (cur < 0) open(0, false);
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-p")) showPage(+b.getAttribute("data-p"));
    if (b.hasAttribute("data-col")) {
      root.querySelectorAll(".ar-tabs button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      root.querySelector(".ar-cols").setAttribute("data-show", b.getAttribute("data-col"));
    }
  });
  document.addEventListener("keydown", function (e) {
    if (cur < 0 || e.target.closest("input,textarea,select")) return;
    var v = $("document").getBoundingClientRect();
    if (v.bottom < 0 || v.top > innerHeight) return;
    if (e.key === "ArrowRight") showPage(page + 1);
    if (e.key === "ArrowLeft") showPage(page - 1);
  });
  window.addEventListener("hashchange", function () { fromHash(true); });

  fetch(base + "documents/archives.json").then(function (r) { return r.json(); }).then(function (j) {
    docs = j;
    root.querySelector(".ar-cols").setAttribute("data-show", "photo");
    fromHash(!!location.hash);
  }).catch(function () {
    $("ar-title").textContent = en ? "The documents could not be loaded. Please reload the page." : "Les documents n’ont pas pu être chargés. Rechargez la page.";
  });
})();
