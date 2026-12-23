/* Plaża dziś – Ustka. pogoda.json tworzy generuj.py.
   Wiersz prognozy: [czas, temp, odczuwalna, wiatr m/s, poryw, kierunek, opad mm, okres h, symbol, szansa opadu %, fala m, woda °C] */
(function () {
  "use strict";
  var T = 0, TE = 1, OD = 2, WI = 3, PO = 4, KI = 5, OP = 6, OK = 7, SY = 8, FA = 10, WO = 11, D = null;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function teraz() { var q = +new URLSearchParams(location.search).get("teraz"); return q || Date.now() / 1000; }
  function f(o) { o.timeZone = "Europe/Warsaw"; return new Intl.DateTimeFormat("pl", o); }
  var fD = f({ weekday: "long", day: "numeric", month: "long" }), fDz = f({ weekday: "short", day: "numeric", month: "numeric" }), fG = f({ hour: "2-digit", minute: "2-digit" });
  function godz(t) { return fG.format(t * 1000); }
  function dzien(t) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(t * 1000); }
  function st(x) { var r = Math.round(x); return (r === 0 ? 0 : r) + "°"; }
  function km(ms) { return Math.round(ms * 3.6); }
  function l1(x) { return x.toFixed(1).replace(".", ","); }
  function kier(k) { return ["północny", "północno-wschodni", "wschodni", "południowo-wschodni", "południowy", "południowo-zachodni", "zachodni", "północno-zachodni"][Math.round(k / 45) % 8]; }
  function wiatr(ms) { return ms < 1.6 ? "prawie nie wieje" : ms < 3.4 ? "lekki wiatr" : ms < 5.5 ? "łagodny wiatr" : ms < 8 ? "umiarkowany wiatr" : ms < 10.8 ? "dość silny wiatr" : ms < 13.9 ? "silny wiatr" : ms < 17.2 ? "bardzo silny wiatr" : "wichura"; }
  function fale(m) { return m < 0.2 ? "prawie bez fal" : m < 0.6 ? "małe fale" : m < 1.3 ? "średnie fale" : m < 2.5 ? "duże fale" : "bardzo duże fale"; }
  function niebo(s) { s = s.replace(/_.*/, ""); return /thunder/.test(s) ? "burza" : /sleet/.test(s) ? "deszcz ze śniegiem" : /snow/.test(s) ? "śnieg" : /rain/.test(s) ? (/heavy/.test(s) ? "ulewny deszcz" : /light/.test(s) ? "lekki deszcz" : "deszcz") : { clearsky: "bezchmurnie", fair: "pogodnie", partlycloudy: "częściowe zachmurzenie", cloudy: "pochmurno", fog: "mgła" }[s] || ""; }

  /* ---- ikony ---- */
  function ik(s) {
    var b = s.replace(/_.*/, ""), noc = /_night/.test(s), h = "", chm = function (y, k) { return '<path d="M12 ' + (y + 12) + 'a6 6 0 0 1 1-12 8 8 0 0 1 15-1 6.500 6.500 0 0 1 1 13z" fill="' + k + '"/>'; };
    var sl = noc ? '<path d="M25 5a11 11 0 1 0 9 17A10 10 0 0 1 25 5z" fill="#f2c94c"/>' : '<circle cx="20" cy="20" r="8" fill="#ffb300"/><path d="M20 4v5M20 31v5M4 20h5M31 20h5M8.700 8.700l3.500 3.500M27.800 27.800l3.500 3.500M31.300 8.700l-3.500 3.500M12.200 27.800l-3.500 3.500" stroke="#ffb300" stroke-width="2.600" stroke-linecap="round"/>';
    var maly = '<g transform="translate(' + (noc ? "11 -3) scale(.72)" : "12 -3) scale(.68)") + '">' + sl + "</g>";
    if (b === "clearsky") h = sl; else if (b === "fair" || b === "partlycloudy") h = maly + chm(18, "#8fa9b5");
    else if (b === "fog") h = '<path d="M7 13h26M4 20h32M8 27h24" stroke="#8fa9b5" stroke-width="3.400" stroke-linecap="round"/>';
    else {
      h = (/showers/.test(b) ? maly : "") + chm(/cloudy/.test(b) ? 15 : 11, "#7c97a4");
      if (/rain|sleet/.test(b)) h += '<path d="M13 28l-2 6M21 28l-2 6" stroke="#2a8fd0" stroke-width="2.800" stroke-linecap="round"/>' + (/sleet/.test(b) ? '<circle cx="28" cy="32" r="2.400" fill="#6fc3ee"/>' : '<path d="M29 28l-2 6" stroke="#2a8fd0" stroke-width="2.800" stroke-linecap="round"/>');
      if (/snow/.test(b)) h += '<g fill="#6fc3ee"><circle cx="12" cy="30" r="2.400"/><circle cx="20" cy="34" r="2.400"/><circle cx="28" cy="30" r="2.400"/></g>';
      if (/thunder/.test(b)) h += '<path d="M21 23l-5 8h5l-2 7 7-10h-5z" fill="#ffb300"/>';
    }
    return '<svg class="ik" viewBox="0 0 40 40" role="img" aria-label="' + niebo(s) + '">' + h + "</svg>";
  }

  /* ---- wschód i zachód słońca (wzór NOAA, dokładność ok. 1–2 min) ---- */
  function slonce(t) {
    var r = Math.PI / 180, la = 54.588, lo = 16.854, p = dzien(t).split("-"), n = Date.UTC(+p[0], p[1] - 1, +p[2], 12) / 864e5 - 10957.5 - lo / 360;
    var M = (357.5291 + 0.98560028 * n) % 360, C = 1.9148 * Math.sin(M * r) + 0.02 * Math.sin(2 * M * r) + 0.0003 * Math.sin(3 * M * r), L = (M + C + 282.9372) % 360;
    var tr = n + 0.0053 * Math.sin(M * r) - 0.0069 * Math.sin(2 * L * r), de = Math.asin(Math.sin(L * r) * Math.sin(23.44 * r));
    var w = Math.acos((Math.sin(-0.833 * r) - Math.sin(la * r) * Math.sin(de)) / (Math.cos(la * r) * Math.cos(de))) / r / 360;
    return [(tr - w + 10957.5) * 86400, (tr + w + 10957.5) * 86400];
  }

  /* ---- obrazek: wysokość fal i pora dnia z prognozy ---- */
  function scena(x, jasno) {
    var s = $("scena"), W = s.clientWidth || 390, H = s.clientHeight || 340, a = Math.min(20, 3 + (x[FA] || 0) * 8), y0 = H * (W > 700 ? 0.66 : 0.7);
    var chm = !/clearsky|fair|partly/.test(x[SY]), nb = !jasno ? ["#071d2b", "#0f4258"] : chm ? ["#3d6f82", "#7fa9b5"] : ["#0d6f96", "#58bdd3"];
    var h = '<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + nb[0] + '"/><stop offset="1" stop-color="' + nb[1] + '"/></linearGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#n)"/>';
    var sx = W > 700 ? W * 0.72 : W * 0.78;
    if (!chm || !jasno) h += '<circle cx="' + sx + '" cy="' + H * 0.33 + '" r="' + (jasno ? 38 : 24) + '" fill="' + (jasno ? "#ffd45e" : "#f4ecd0") + '"/>';
    if (chm) h += '<g fill="' + (jasno ? "#c9dbe0" : "#2d5b6d") + '"><ellipse cx="' + sx + '" cy="' + H * 0.36 + '" rx="72" ry="19"/><circle cx="' + (sx - 20) + '" cy="' + H * 0.31 + '" r="25"/><circle cx="' + (sx + 20) + '" cy="' + H * 0.33 + '" r="20"/></g>';
    [["#1b8ba6", 0, 150], ["#127290", 0.4, 190], ["#0c5a72", 0.75, 170]].forEach(function (f, i) {
      var y = y0 + i * H * 0.06, dl = f[2], d = "M" + -dl * (1 + f[1]) + " " + y;
      for (var q = -dl * (1 + f[1]); q < W + dl; q += dl) d += "c" + dl * 0.3 + " 0 " + dl * 0.32 + " " + -a + " " + dl * 0.5 + " " + -a + "s" + dl * 0.2 + " " + a + " " + dl * 0.5 + " " + a;
      h += '<path d="' + d + "V" + H + "H" + -dl * 2 + 'z" fill="' + f[0] + '"' + (a > 9 ? ' stroke="#e9f7f9" stroke-width="' + Math.min(4, a / 6) + '"' : "") + "/>";
    });
    h += '<path d="M0 ' + H * 0.9 + "Q" + W * 0.3 + " " + H * 0.85 + " " + W * 0.6 + " " + H * 0.92 + "T" + W + " " + H * 0.89 + "V" + H + 'H0z" fill="' + (jasno ? "#f0d596" : "#8d7d58") + '"/>';
    s.setAttribute("viewBox", "0 0 " + W + " " + H); s.innerHTML = h;
  }

  // przy takich warunkach nie polecamy wyjścia na plażę
  function zle(x) { return x[WI] >= 10.8 || (x[PO] || 0) >= 17 || (x[FA] || 0) >= 2 || /thunder/.test(x[SY]); }
  function pora(H, t, blok) { // najlepsze dwie godziny przy świetle dziennym: mało deszczu, słabszy wiatr, cieplej
    for (var k = 0; k < 2; k++) {
      var s = slonce(t + k * 86400), od = Math.max(s[0], t - 1800), naj = null;
      for (var i = 0; i < H.length - 1; i++) {
        var a = H[i], b = H[i + 1]; if (a[OK] !== 1 || b[OK] !== 1 || a[T] < od - 600 || b[T] + 3600 > s[1] + 1800 || zle(a) || zle(b) || blok(a[T], b[T] + 3600)) continue;
        var kara = [a, b].reduce(function (z, x) { return z + x[OP] * 6 + Math.max(0, x[WI] - 4) + Math.max(0, (x[PO] || 0) - 10) * 0.5 - x[TE] * 0.25; }, 0);
        if (!naj || kara < naj.k - 0.01) naj = { k: kara, a: a, b: b, j: k };
      }
      if (naj) return naj;
    }
    return null;
  }

  /* ---- zapas: gdy pogoda.json jest starszy niż 2 godziny, prognozę pobiera telefon prosto z MET Norway (bez IMGW) ---- */
  var MET = "https://api.met.no/weatherapi/", Z = "plaza-zapas", trwa = false;
  function prognoza(lad, morze) { // to samo co prognoza() w generuj.py
    var w = {}, sek = function (x) { return Date.parse(x.time) / 1000; }, n0 = function (v) { return v === undefined ? null : v; };
    morze.properties.timeseries.forEach(function (x) { w[sek(x)] = x.data.instant.details; });
    var h = []; lad.properties.timeseries.forEach(function (x) {
      var d = x.data, i = d.instant.details, n = d.next_1_hours || d.next_6_hours, m = w[sek(x)] || {}; if (!n) return;
      var q = n.details || {}; h.push([sek(x), i.air_temperature, n0(i.apparent_air_temperature), i.wind_speed, n0(i.wind_speed_of_gust), Math.round(i.wind_from_direction), q.precipitation_amount || 0, d.next_1_hours ? 1 : 6, n.summary.symbol_code, n0(q.probability_of_precipitation), n0(m.sea_surface_wave_height), n0(m.sea_water_temperature)]);
    });
    if (h.length < 24 || h.slice(0, 24).filter(function (r) { return r[FA] !== null; }).length < 12) throw 0;
    return { akt: lad.properties.meta.updated_at, h: h };
  }
  function uzyj(z) { if (!z || !z.prog || (D && z.t <= D.pobrano)) return false; if (!D) D = { pobrano: 0, pomiar: null, ostrz: null }; D.prog = z.prog; D.progT = z.t; rysuj(); return true; }
  function zapas() {
    var t = teraz(), z = null; if (D && t - D.pobrano < 7200) return Promise.resolve();
    try { z = JSON.parse(localStorage.getItem(Z)); } catch (e) { }
    try { uzyj(z); } catch (e) { z = null; }
    if (trwa || (z && t < z.nast && t >= z.nast - 7200)) return Promise.resolve(); // najwyżej raz na 30 minut
    trwa = true;
    var zapisz = function (o) { try { localStorage.setItem(Z, JSON.stringify(o)); } catch (e) { } };
    var we = function (u) { return fetch(MET + u, { credentials: "omit" }).then(function (r) { if (!r.ok) { zapisz({ t: z && z.t, prog: z && z.prog, nast: t + 1800 }); throw 0; } return r.json(); }); };
    return Promise.all([we("locationforecast/2.0/complete?lat=54.588&lon=16.854&altitude=3"), we("oceanforecast/2.0/complete?lat=54.60&lon=16.85")]).then(function (a) {
      var n = { t: t, nast: t + 1860, prog: prognoza(a[0], a[1]) }; zapisz(n); uzyj(n);
    }).then(function () { trwa = false; }, function () { trwa = false; });
  }

  function rysuj() {
    var t = teraz(), H = D.prog.h, i = 0; while (i < H.length - 1 && H[i + 1][T] <= t) i++;
    var x = H[i], wiek = (t - D.pobrano) / 3600, pt = D.progT || D.pobrano, s = slonce(t), jasno = t > s[0] && t < s[1], P = D.pomiar, swiezy = P && P.temp !== null && t - P.t < 3 * 3600 && t - P.t > -3600;
    $("info").innerHTML = (t - pt) / 3600 > 4 ? '<p class="uw">Dane pobrano ' + fDz.format(pt * 1000) + " o " + godz(pt) + ". Mogą być nieaktualne.</p>" : "";
    $("data").textContent = "Ustka, " + fD.format(t * 1000);
    var tt = swiezy ? P.temp : x[TE];
    $("temp").textContent = st(tt); $("opis").textContent = cap(niebo(x[SY])) + ", " + wiatr(x[WI]) + (x[FA] !== null ? ", " + fale(x[FA]) : "") + "."; scena(x, jasno);
    var kf = function (n, w, o) { return "<div><h3>" + n + "</h3><b>" + w + "</b><span>" + o + "</span></div>"; };
    $("teraz").innerHTML = '<h2>Teraz</h2><div class="cztery">' + kf("Wiatr", km(x[WI]) + " km/h", kier(x[KI]) + (x[PO] ? ", porywy do " + km(x[PO]) + " km/h" : "")) +
      kf("Fale", x[FA] === null ? "–" : l1(x[FA]) + " m", x[FA] === null ? "brak danych" : fale(x[FA]) + " na otwartym morzu") + kf("Woda", x[WO] === null ? "–" : st(x[WO]) + "C", x[WO] === null ? "brak danych" : "przy powierzchni") +
      kf("Zachód słońca", godz(s[1]), "wschód o " + godz(s[0])) + '</div><p class="cicho pod">' + (swiezy ? "Temperatura powietrza " + l1(P.temp) + "°C zmierzona w Ustce o " + godz(P.t) + ". Pozostałe wartości to prognoza." : "Wartości z prognozy.") + (x[OD] !== null && tt - x[OD] >= 2 ? " Odczuwalna około " + st(x[OD]) + "C." : "") + "</p>";
    var O = D.ostrz, lk = '<a target="_blank" rel="noopener" href="https://meteo.imgw.pl/">Aktualne ostrzeżenia IMGW</a>', cz = function (z) { return new Date(z.replace(" ", "T") + "Z").getTime() / 1000 - 3600 * przes(z); };
    var akt = O && O.filter(function (o) { return cz(o.do) > t; }), h = "<h2>Ostrzeżenia</h2>";
    if (!O || wiek > 4) h += '<p class="uw">Nie mamy teraz aktualnych ostrzeżeń. Sprawdź je u źródła.</p>';
    if (akt && akt.length) h += akt.map(function (o) { var dt = function (z) { return fDz.format(cz(z) * 1000) + ", " + godz(cz(z)); }; return '<div class="os s' + (+o.s || 1) + '"><h3>' + esc(o.n) + ", stopień " + (+o.s || "–") + "</h3><p>Od " + dt(o.od) + " do " + dt(o.do) + ".</p><p>" + esc(o.t) + "</p></div>"; }).join("");
    else if (O && wiek <= 4) h += '<p class="karta">Brak ostrzeżeń meteorologicznych dla powiatu słupskiego. Stan z ' + godz(D.pobrano) + ".</p>";
    $("ostrz").innerHTML = h + '<p class="cicho pod">' + lk + " (także hydrologiczne, np. o wysokim poziomie morza).</p>";
    var W = akt || [], kol = function (a, b) { return W.some(function (o) { return cz(o.od) < b && cz(o.do) > a; }); }, n = pora(H, t, kol);
    $("spacer").innerHTML = n ? '<h2>Najlepsza pora na spacer</h2><div class="karta"><p class="pora">' + (n.j ? "Jutro" : "Dziś") + ", " + godz(n.a[T]) + "–" + godz(n.b[T] + 3600) + "</p><p>" + st((n.a[TE] + n.b[TE]) / 2) + "C, wiatr " + km(Math.max(n.a[WI], n.b[WI])) + " km/h, " + (n.a[OP] + n.b[OP] >= 0.1 ? "opad " + l1(n.a[OP] + n.b[OP]) + " mm" : "bez opadów") + '.</p><p class="cicho">Godziny przy świetle dziennym z najmniejszym deszczem i wiatrem.</p></div>' : '<h2>Spacer</h2><div class="karta"><p class="pora">Lepiej poczekać</p><p>Dziś i jutro nie widzimy dobrej pory: zapowiada się silny wiatr, wysokie fale, burza albo obowiązuje ostrzeżenie. Nie wchodź na molo ani falochrony.</p></div>';
    var h1 = H.slice(i, i + 24).filter(function (z) { return z[OK] === 1; });
    $("godziny").innerHTML = h1.length ? '<h2>Godzina po godzinie</h2><ul class="tasma" tabindex="0" aria-label="Prognoza godzinowa">' + h1.map(function (z, j) { return "<li>" + (j ? godz(z[T]) : "Teraz") + ik(z[SY]) + "<b>" + st(z[TE]) + "</b>" + km(z[WI]) + " km/h<small>" + (z[FA] !== null ? "fale " + l1(z[FA]) + " m" : "&nbsp;") + "</small><small>" + (z[OP] >= 0.1 ? l1(z[OP]) + " mm" : "bez opadu") + "</small></li>"; }).join("") + "</ul>" : "";
    var G = {}, dd = []; H.slice(i).forEach(function (z) { var d = dzien(z[T]); if (!G[d]) { G[d] = []; dd.push(d); } G[d].push(z); });
    $("dni").innerHTML = '<h2>Najbliższe dni</h2><ul class="karta tydz">' + dd.slice(1, 8).filter(function (d) { return G[d].length > 2; }).map(function (d) {
      var g = G[d], mx = function (k) { return Math.max.apply(0, g.map(function (z) { return z[k] === null ? -1 : z[k]; })); }, te = g.map(function (z) { return z[TE]; }), op = g.reduce(function (a, z) { return a + z[OP]; }, 0);
      var pd = g.reduce(function (a, z) { var q = function (v) { return Math.abs(((v[T] + 3600) % 86400) / 3600 - 13); }; return q(z) < q(a) ? z : a; }), fa = mx(FA);
      return "<li><b>" + fDz.format(g[0][T] * 1000) + "</b>" + ik(pd[SY]) + "<span><b>" + st(Math.max.apply(0, te)) + "</b> / " + st(Math.min.apply(0, te)) + "</span><span><i>wiatr do " + km(mx(WI)) + " km/h</i> <i>" + (fa >= 0 ? "fale do " + l1(fa) + " m" : "") + "</i> <i>" + (op >= 0.3 ? "opad " + Math.max(1, Math.round(op)) + " mm" : "bez opadów") + "</i>" + "</span></li>";
    }).join("") + "</ul>";
    var md = dzien(t).slice(5), rok = dzien(t).slice(0, 4);
    $("sezon").innerHTML = md >= "06-15" && md <= "09-15" ? "Latem w wyznaczonych miejscach dyżurują ratownicy, w 2026 roku od 10:00 do 18:00. Kąp się tylko na strzeżonym odcinku i patrz na flagę." : "Poza sezonem kąpieliska nie są strzeżone." + (rok === "2026" || rok === "2027" && md < "06-15" ? " Sezon 2026 na plaży wschodniej trwał od 15 czerwca do 15 września." : "");
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function przes(z) { // czasy ostrzeżeń są w czasie polskim: ile godzin odjąć
    var u = new Date(z.replace(" ", "T") + "Z"); return Math.round((new Date(u.toLocaleString("en-US", { timeZone: "Europe/Warsaw" })) - new Date(u.toLocaleString("en-US", { timeZone: "UTC" }))) / 36e5);
  }
  function wczytaj() { return fetch("pogoda.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (D && D.progT && D.progT > d.pobrano) { d.prog = D.prog; d.progT = D.progT; } D = d; rysuj(); }).then(zapas, function () { return zapas().then(function () { if (!D) throw 0; }); }); }
  wczytaj().catch(function () { if (!D) $("teraz").innerHTML = '<p class="uw">Nie udało się wczytać prognozy. Sprawdź internet i otwórz aplikację ponownie.</p>'; });
  var ost = Date.now();
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && Date.now() - ost > 9e5) { ost = Date.now(); wczytaj().catch(function () { }); } });
  setInterval(function () { if (document.visibilityState === "visible") { ost = Date.now(); wczytaj().catch(function () { }); } }, 18e5);
  var rz = 0; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (D) rysuj(); }, 200); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () { });
})();

/* ---- film o spacerach: wczytuje się dopiero po naciśnięciu przycisku ---- */
(function () {
  var d = document.getElementById("film"), v = d.querySelector("video");
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-film]")) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); var p = v.play(); if (p) p.catch(function () { }); }
    else if (e.target === d || e.target.id === "filmX") { if (d.close) d.close(); else { d.removeAttribute("open"); v.pause(); } }
  });
  d.addEventListener("close", function () { v.pause(); });
})();
