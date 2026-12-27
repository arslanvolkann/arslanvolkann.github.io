/* Formül gösterimi: yazılardaki "k_b", "a / (b + c)", "√( … )" düz metnini alt simge, kesir ve kök olarak gösterir.
   Kaynak metin sayfada olduğu gibi kalır (gizli span içinde), çünkü çeviri (site.js) onu anahtar olarak kullanır;
   dil değişince buradaki görünüm yeniden kurulur. Dış kitaplık ya da CDN yok; JavaScript kapalıysa düz metin görünür. */
(function () {
  "use strict";
  var art = document.querySelector("article.post"); if (!art) return;
  var SYM = /([A-Za-z\u0370-\u03FF\u2202]+)_([A-Za-z0-9\u00C0-\u017F]+(?:,(?:min|max))?)/g;
  var OPEN = "([", CLOSE = ")]";
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  /* k_b → k<sub>b</sub> */
  function syms(out, s) {
    var i = 0, m; SYM.lastIndex = 0;
    while ((m = SYM.exec(s))) {
      if (m.index > i) out.appendChild(document.createTextNode(s.slice(i, m.index)));
      var v = el("span", "mt-v", m[1]); v.appendChild(el("sub", "", m[2])); out.appendChild(v);
      i = m.index + m[0].length;
    }
    if (i < s.length) out.appendChild(document.createTextNode(s.slice(i)));
  }

  /* p'deki açma ayracının kapandığı yer */
  function match(s, p) { for (var d = 0, i = p; i < s.length; i++) { if (OPEN.indexOf(s[i]) >= 0) d++; else if (CLOSE.indexOf(s[i]) >= 0 && !--d) return i; } return -1; }
  function strip(s) { s = s.trim(); return OPEN.indexOf(s[0]) >= 0 && match(s, 0) === s.length - 1 ? s.slice(1, -1).trim() : s; }

  /* Bölme işaretinin solundaki çarpanlar: ayraçlı grup tek başına pay olur; değilse ΔT'ye ya da toplama işaretine kadar olan çarpım. */
  function numStart(s, slash) {
    var e = slash; while (s[e - 1] === " ") e--;
    var st = e, first = true;
    for (;;) {
      var b = e, group = CLOSE.indexOf(s[e - 1]) >= 0;
      if (group) { for (var d = 0; b > 0;) { b--; if (CLOSE.indexOf(s[b]) >= 0) d++; else if (OPEN.indexOf(s[b]) >= 0 && !--d) break; } }
      else while (b > 0 && !/[\s()\[\]=+\u2212]/.test(s[b - 1])) b--;
      if (!first && (group || s.slice(b, e) === "\u0394T")) break;
      st = b; first = false;
      if (group) break;
      var m = /\s*[\u00B7\u00D7]\s*$/.exec(s.slice(0, b)); if (!m) break;
      e = b - m[0].length;
    }
    return st;
  }

  function math(out, s) {
    for (var i = 0; i < s.length; i++) {
      if (s[i] === "\u221A") {                                   // √( … )
        var o = i + 1; while (s[o] === " ") o++;
        var c = OPEN.indexOf(s[o]) >= 0 ? match(s, o) : -1;
        if (c > 0) {
          syms(out, s.slice(0, i));
          var r = el("span", "mt-r"), body = el("span", "mt-rb");
          r.appendChild(el("span", "mt-h", "\u221A("));
          r.insertAdjacentHTML("beforeend", '<svg class="mt-rs" viewBox="0 0 12 30" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 18L3 16L7 29L12 .6" fill="none" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>');
          math(body, s.slice(o + 1, c).trim()); r.appendChild(body); r.appendChild(el("span", "mt-h", ")")); out.appendChild(r);
          return math(out, s.slice(c + 1));
        }
      }
      if (OPEN.indexOf(s[i]) >= 0) { var q = match(s, i); if (q > 0) { i = q; continue; } }
      if (s[i] === "/") {
        var a = numStart(s, i), b = i + 1; while (s[b] === " ") b++;
        var z = OPEN.indexOf(s[b]) >= 0 ? match(s, b) + 1 : b + (/^[^\s)\]]+/.exec(s.slice(b)) || [""])[0].length;
        if (z <= b) break;
        syms(out, s.slice(0, a));
        var f = el("span", "mt-f"), n = el("span", "mt-n"), k = el("span", "mt-d");
        n.appendChild(el("span", "mt-h", "(")); math(n, strip(s.slice(a, i))); n.appendChild(el("span", "mt-h", ")"));
        k.appendChild(el("span", "mt-h", "/(")); math(k, strip(s.slice(b, z))); k.appendChild(el("span", "mt-h", ")"));
        f.appendChild(n); f.appendChild(k); out.appendChild(f);
        return math(out, s.slice(z));
      }
    }
    syms(out, s);
  }

  /* Yalnız formülden oluşan paragraf mı? (içinde "k_b" gibi sembol dışında kelime yok) */
  function isFormula(n) {
    var p = n.parentNode.classList.contains("mt-src") ? n.parentNode.parentNode : n.parentNode;
    return p.tagName === "P" && !p.querySelector("a,b,i,em,strong,code") && / [=\u2248] /.test(n.nodeValue) &&
      !/[A-Za-z\u00C0-\u017F]{3,}/.test(n.nodeValue.replace(SYM, ""));
  }

  function draw(n, box) {
    var t = n.nodeValue.replace(/\s+/g, " "); box.textContent = "";
    if (!isFormula(n)) { box.className = "mt"; box.removeAttribute("role"); box.removeAttribute("aria-label"); syms(box, t); return; }
    box.className = "mt mt-eq"; box.setAttribute("role", "math"); box.setAttribute("aria-label", t.trim().replace(/_/g, " "));
    t.trim().split(/,\s+(?=[A-Z] = )/).forEach(function (q, i, all) { var l = el("span", "mt-l"); math(l, q + (i < all.length - 1 ? "," : "")); box.appendChild(l); });
  }

  var nodes = [], w = document.createTreeWalker(art, 4), x;
  while ((x = w.nextNode())) {
    var pe = x.parentElement;
    if (pe.closest("script,style,svg,code,pre,[translate=no]")) continue;
    SYM.lastIndex = 0;
    if (SYM.test(x.nodeValue) || (isFormula(x))) nodes.push(x);
  }
  nodes.forEach(function (n) {
    var src = el("span", "mt-src"), box = el("span"); src.hidden = true; box.setAttribute("translate", "no");
    n.parentNode.insertBefore(src, n); src.appendChild(n); src.parentNode.insertBefore(box, src.nextSibling);
    draw(n, box);
    new MutationObserver(function () { draw(n, box); }).observe(n, { characterData: true });
  });
})();
