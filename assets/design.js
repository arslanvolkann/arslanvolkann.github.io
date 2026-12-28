/* design.js — yeni görünümün küçük davranışları (TASLAK, 2026-12-18)
   site.js'ten sonra yüklenir; site.js'e dokunmaz, onun kimliklerini kullanmaz.
   slider · arama · ızgara/liste · konu süzgeci · içindekiler vurgusu */
(function () {
  /* tasarim.js'teki sayı şablonlu anahtarlar ({#0}) site.js'in şablon tablosuna (D.t) katılır;
     ATH_I18N_X yalnız tam eşleşmeye bakar. site.js'e dokunmadan, sözlüğe ekleme yapılır. */
  var D = window.ATH_I18N; if (!D || !D.t || !D.x) return;
  var add = [];
  for (var k in D.x) if (k.indexOf("{#") >= 0 && !D.t[k]) {
    D.t[k] = D.x[k];
    add.push(new RegExp("^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{#\d+\}/g, "[-\u2212]?[\\d.]+") + "$"));
  }
  var fits = function (v) { v = (v || "").replace(/\s+/g, " ").trim(); return !!v && add.some(function (r) { return r.test(v); }); };
  var skip = function (el) { return !el || (el.closest && el.closest("script,style,[translate=no]")); };
  /* ilk çeviri geçişi bu eklemeden önce yapılmış olabilir: sayı içeren ve artık çevrilebilen metin düğümleri
     aynı değerle yeniden yazılır, site.js'in gözlemcisi onları kendi yoluyla çevirir (özgün metin site.js'te kalır) */
  if (!add.length || !window.AthI18n || !AthI18n.t) return;
  var redo = function () {
    if (AthI18n.lang() === "tr") return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) { if (!skip(n.parentNode) && fits(n.nodeValue)) list.push(n); }
    list.forEach(function (t) { t.nodeValue = t.nodeValue; });
    ["aria-label", "title", "placeholder", "alt"].forEach(function (a) {
      document.querySelectorAll("[" + a + "]").forEach(function (e) { var v = e.getAttribute(a); if (!skip(e) && fits(v)) e.setAttribute(a, v); });
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(redo, 0); }); else setTimeout(redo, 0);
})();
(function () {
  "use strict";
  var app = document.getElementById("app"); if (!app) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* yok say */ } } };

  /* ---- arama kutusu (dar ekranda simge → açılır) ---- */
  document.querySelectorAll("form.srch").forEach(function (f) {
    var inp = f.querySelector("input"), btn = f.querySelector(".srch-b");
    var narrow = function () { return window.matchMedia("(max-width:1179px)").matches; };
    inp.addEventListener("focus", function () { f.setAttribute("data-open", ""); });
    inp.addEventListener("blur", function () { setTimeout(function () { if (!f.contains(document.activeElement) && !inp.value) f.removeAttribute("data-open"); }, 120); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Escape") { inp.value = ""; inp.dispatchEvent(new Event("input")); inp.blur(); } });
    f.addEventListener("submit", function (e) {
      if (narrow() && !f.hasAttribute("data-open")) { e.preventDefault(); f.setAttribute("data-open", ""); inp.focus(); return; }
      if (app.getAttribute("data-page") === "home") { e.preventDefault(); filter(); var p = document.getElementById("posts"); if (p) p.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
      else if (!inp.value.trim()) e.preventDefault();
    });
    btn.addEventListener("mousedown", function (e) { if (narrow() && !f.hasAttribute("data-open")) { e.preventDefault(); f.setAttribute("data-open", ""); inp.focus(); } });
  });

  /* ---- ana sayfa: süzgeç (arama + konu) ---- */
  var grid = document.getElementById("postGrid"), note = document.getElementById("feedNote"), q = document.getElementById("siteQ");
  var curTag = "";
  /* Arama iki biçimde karşılaştırılır: Türkçe küçük harf (I→ı, İ→i) ve dil bağımsız küçük harf (İ→i, I→i). Biri tutarsa yazı bulunur: "Invar/invar" ve "Isı/ısı" ikisi de çalışır, "ısı" İngilizce "precision" gibi sözcüklere takılmaz. */
  function norm(s) { s = (s || "").replace(/\s+/g, " ").trim(); return [s.toLocaleLowerCase("tr"), s.replace(/\u0130/g, "i").toLowerCase()]; }
  function hit(text, t) { var x = norm(text); return x[0].indexOf(t[0]) >= 0 || x[1].indexOf(t[1]) >= 0; }
  function filter() {
    if (!grid) return;
    var raw = (q && q.value || "").trim(), term = raw && norm(raw), n = 0, tot = 0;
    grid.querySelectorAll("article.post-card").forEach(function (a) {
      if (a.classList.contains("soon")) { a.hidden = !!(term || curTag); return; }
      tot++;
      var tags = (a.getAttribute("data-tags") || "").split("|");
      var ok = (!curTag || tags.indexOf(curTag) >= 0) && (!term || hit(a.textContent + " " + (a.getAttribute("data-q") || ""), term));
      a.hidden = !ok; if (ok) n++;
    });
    document.querySelectorAll(".chip-t,.topic").forEach(function (b) { b.setAttribute("aria-pressed", (b.getAttribute("data-tag") || "") === curTag && (b.classList.contains("chip-t") || curTag) ? "true" : "false"); });
    if (!note) return;
    if (term || curTag) {
      note.hidden = false;
      note.textContent = "";
      note.appendChild(document.createTextNode(n ? n + " yazı bulundu" : "Eşleşen yazı yok"));   // sayılı metni çeviri motoru ({#0}) çevirir
      var b = document.createElement("button"); b.type = "button"; b.textContent = "Süzgeci temizle";
      b.addEventListener("click", function () { curTag = ""; if (q) q.value = ""; filter(); });
      note.appendChild(document.createTextNode(" · ")); note.appendChild(b);
    } else { note.hidden = true; note.textContent = ""; }
  }
  if (grid) {
    var pq = new URLSearchParams(location.search).get("q");
    if (pq && q) { q.value = pq; }
    if (q) q.addEventListener("input", filter);
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".chip-t,.topic"); if (!b) return;
      var t = b.getAttribute("data-tag") || "";
      curTag = (b.classList.contains("topic") && curTag === t) ? "" : t;
      filter();
      if (b.classList.contains("topic")) { var p = document.getElementById("posts"); if (p) p.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
    });
    if (pq) { filter(); setTimeout(function () { var p = document.getElementById("posts"); if (p) p.scrollIntoView(); }, 50); }

    /* ızgara / liste */
    var VK = "va-site-gorunum";
    var setView = function (v) {
      grid.classList.toggle("is-list", v === "list");
      document.querySelectorAll("[data-view-opt]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view-opt") === v ? "true" : "false"); });
    };
    setView(store.get(VK) === "list" ? "list" : "grid");
    document.querySelectorAll("[data-view-opt]").forEach(function (b) {
      b.addEventListener("click", function () { var v = b.getAttribute("data-view-opt"); store.set(VK, v); setView(v); });
    });
  }

  /* ---- slider ---- */
  var hs = document.querySelector(".hs");
  if (hs) {
    var slides = Array.prototype.slice.call(hs.querySelectorAll(".hs-slide")), dots = Array.prototype.slice.call(hs.querySelectorAll(".hs-dot"));
    var cur = 0, timer = null, paused = reduce, hover = false;
    var playBtn = hs.querySelector(".hs-play");
    var show = function (i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.hidden = k !== cur; });
      dots.forEach(function (d, k) { if (k === cur) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
    };
    var tick = function () { clearTimeout(timer); if (!paused && !hover && !document.hidden) timer = setTimeout(function () { show(cur + 1); tick(); }, 7000); };
    var setPaused = function (p) {
      paused = p; playBtn.setAttribute("aria-pressed", p ? "true" : "false");
      playBtn.setAttribute("aria-label", p ? "Otomatik geçişi başlat" : "Otomatik geçişi durdur"); tick();
    };
    hs.querySelector(".hs-prev").addEventListener("click", function () { show(cur - 1); tick(); });
    hs.querySelector(".hs-next").addEventListener("click", function () { show(cur + 1); tick(); });
    dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); tick(); }); });
    playBtn.addEventListener("click", function () { setPaused(!paused); });
    hs.addEventListener("mouseenter", function () { hover = true; tick(); });
    hs.addEventListener("mouseleave", function () { hover = false; tick(); });
    hs.addEventListener("focusin", function () { hover = true; tick(); });
    hs.addEventListener("focusout", function () { hover = false; tick(); });
    hs.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") { show(cur - 1); tick(); } else if (e.key === "ArrowRight") { show(cur + 1); tick(); } });
    var x0 = null;
    hs.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hs.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) { show(cur + (dx < 0 ? 1 : -1)); tick(); } }, { passive: true });
    document.addEventListener("visibilitychange", tick);
    show(0); setPaused(paused);
  }

  /* ---- yazı: içindekiler vurgusu ---- */
  var toc = document.querySelectorAll(".toc-list a[href^='#']");   // iki liste: yan sütun (geniş ekran) ve yazı başındaki açılır kutu (dar ekran)
  if (toc.length && "IntersectionObserver" in window) {
    var links = {}; toc.forEach(function (a) { var id = a.getAttribute("href").slice(1); (links[id] = links[id] || []).push(a); });
    var heads = Object.keys(links).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var mark = function () {
      var y = Math.max(220, window.innerHeight * 0.3), on = heads[0];   // bağlantıyla gidilen başlık, üst menünün altında ~190 px'te durur
      heads.forEach(function (h) { if (h.getBoundingClientRect().top <= y) on = h; });
      Object.keys(links).forEach(function (id) { links[id].forEach(function (a) { if (on && id === on.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); });
    };
    var raf = 0; window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; mark(); }); }, { passive: true });
    mark();
  }

  /* ---- yazı: sığmayan tablo yana kayar; devamı olduğu kenar solması ve ipucu satırıyla görünür, klavyeyle de kayar ---- */
  document.querySelectorAll(".post-table").forEach(function (t) {
    var hint = null;
    var upd = function () {
      var ov = t.scrollWidth > t.clientWidth + 2, l = t.scrollLeft > 2, r = t.scrollLeft + t.clientWidth < t.scrollWidth - 2;
      if (ov) { t.setAttribute("data-ovl", l && r ? "l r" : l ? "l" : "r"); t.setAttribute("tabindex", "0"); t.setAttribute("role", "region"); if (!t.hasAttribute("aria-label")) t.setAttribute("aria-label", "Yana kaydırılabilen tablo"); }
      else ["data-ovl", "tabindex", "role", "aria-label"].forEach(function (a) { t.removeAttribute(a); });
      if (ov && !hint) { hint = document.createElement("p"); hint.className = "tbl-hint"; hint.setAttribute("aria-hidden", "true"); hint.textContent = "Tabloyu yana kaydırın →"; t.parentNode.insertBefore(hint, t.nextSibling); }
      if (hint) hint.hidden = !ov;
    };
    t.addEventListener("scroll", upd, { passive: true });
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(upd); ro.observe(t); if (t.firstElementChild) ro.observe(t.firstElementChild); } else window.addEventListener("resize", upd);
    upd();
  });
})();
