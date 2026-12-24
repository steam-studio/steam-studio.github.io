/* Interactive maths labs inside topic posts (25/12/2026). Markup: pages.lab_html(); data: content/labs/rule-garden.json.
   The garden engine follows rule-garden/tools/sim.py + scripts/rules.gd step for step (checked by test_lab.js). */
(function () {
  'use strict';
  var WEED = 36, TCH = { '.': 0, '~': 1, '#': 2, ' ': 3 };

  /* ---------- engine ---------- */
  /* ---------- Conway-type rules on an endless board: a Set of live cells ---------- */
  var LK = 20000, LO = 10000;
  function Life(rule) { var m = /^B(\d*)\/S(\d*)$/.exec(rule), b = this.b = [], s = this.s = [], i; for (i = 0; i < 9; i++) { b.push(m[1].indexOf(i) >= 0); s.push(m[2].indexOf(i) >= 0); } }
  Life.key = function (x, y) { return (y + LO) * LK + x + LO; };
  Life.xy = function (k) { return [k % LK - LO, Math.floor(k / LK) - LO]; };
  Life.read = function (t, ox, oy) { var a = new Set(); t.split('/').forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] === 'o') a.add(Life.key(x + (ox || 0), y + (oy || 0))); }); return a; };
  Life.counts = function (a) { var c = new Map(); a.forEach(function (k) { for (var y = -LK; y <= LK; y += LK) for (var x = -1; x < 2; x++) if (x || y) c.set(k + x + y, (c.get(k + x + y) || 0) + 1); }); return c; };
  Life.prototype.step = function (a) { var self = this, n = new Set(); Life.counts(a).forEach(function (v, k) { if (a.has(k) ? self.s[v] : self.b[v]) n.add(k); }); if (self.s[0]) a.forEach(function (k) { n.add(k); }); return n; };
  var G9 = '........................o/......................o.o/............oo......oo............oo/...........o...o....oo............oo/oo........o.....o...oo/oo........o...o.oo....o.o/..........o.....o.......o/...........o...o/............oo';
  var P4 = '..ooo...ooo..', P5 = 'o....o.o....o';
  Life.pats = {   /* cells, board width in squares, offset (default: centred) */
    block: ['oo/oo', 16], blinker: ['ooo', 16], pulsar: [[P4, '', P5, P5, P5, P4, '', P4, P5, P5, P5, '', P4].join('/'), 26], glider: ['.o/..o/ooo', 20, 2, 2],
    lwss: ['o..o/....o/o...o/.oooo', 26, 2, 6], gun: [G9, 46, 2, 2], rpent: ['.oo/oo/.o', 56], diehard: ['......o/oo/.o...ooo', 32]
  };

  function Engine(D) { this.pat = D.pat; this.sp = D.sp; }
  Engine.prototype.start = function (lv) {
    var g = { w: lv.w, h: lv.h, t: [], p: [], day: 0 };
    lv.terrain.forEach(function (r) { for (var i = 0; i < lv.w; i++) { g.t.push(TCH[r[i]]); g.p.push(-1); } });
    (lv.plants || []).forEach(function (q) { g.p[q[1] * lv.w + q[0]] = q[2]; });
    return g;
  };
  Engine.prototype.onOk = function (s, t) { var o = this.sp[s].on; return o === 'soil' ? t === 0 : o === 'water' ? t === 1 : t <= 1; };
  Engine.prototype.step = function (g) {
    var w = g.w, h = g.h, n = w * h, i, k, self = this, P = g.p, T = g.t;
    g.day++;
    function nb(i, f) { var x = i % w, y = (i / w) | 0; if (x) f(i - 1); if (x < w - 1) f(i + 1); if (y) f(i - w); if (y < h - 1) f(i + w); }
    var kill = [], dry = [];
    for (i = 0; i < n; i++) if (P[i] >= 0 && self.sp[P[i]].thorn) nb(i, function (j) { if (P[j] >= 0 && P[j] !== P[i]) kill.push(j); });
    kill.forEach(function (j) { P[j] = -1; });
    for (i = 0; i < n; i++) if (P[i] >= 0 && self.sp[P[i]].drink) nb(i, function (j) { if (T[j] === 1 && P[j] === -1) dry.push(j); });
    dry.forEach(function (j) { T[j] = 0; });
    var who = {}, from = {};
    for (i = 0; i < n; i++) {
      var s = P[i]; if (s < 0) continue;
      var q = self.sp[s]; if (q.pat === 'none' || (q.slow && g.day % 2)) continue;
      var x = i % w, y = (i / w) | 0, pt = self.pat[q.pat];
      for (k = 0; k < pt.length; k++) {
        var a = x + pt[k][0], b = y + pt[k][1]; if (a < 0 || b < 0 || a >= w || b >= h) continue;
        var j = b * w + a;
        if (!self.onOk(s, T[j]) || !(P[j] === -1 || (q.eat && P[j] !== s))) continue;
        if (who[j] === undefined) { who[j] = s; from[j] = i; } else if (who[j] !== s) who[j] = -2;
      }
    }
    var fresh = [], clash = [];
    for (k in who) if (who[k] >= 0) { P[k] = who[k]; fresh.push(+k); } else clash.push(+k);
    return { fresh: fresh, clash: clash, from: from };
  };
  /* how many goals hold right now */
  Engine.prototype.met = function (g, lv) {
    var c = 0, G = lv.goals;
    (G.cover || []).forEach(function (q) { var v = g.p[q[1] * g.w + q[0]]; if (q[2] >= 0 ? v === q[2] : v >= 0 && v !== WEED) c++; });
    (G.empty || []).forEach(function (q) { if (g.p[q[1] * g.w + q[0]] === -1) c++; });
    if (G.clear && g.p.indexOf(WEED) < 0) c++;
    return c;
  };
  Engine.prototype.goals = function (lv) { var G = lv.goals; return (G.cover || []).length + (G.empty || []).length + (G.clear ? 1 : 0); };
  /* best number of goals true on one day; won = all of them */
  Engine.prototype.run = function (lv, pl) {
    var g = this.start(lv), best = 0, N = this.goals(lv), d;
    pl.forEach(function (q) { g.p[q[0]] = q[1]; });
    for (d = 1; d <= lv.days; d++) { this.step(g); best = Math.max(best, this.met(g, lv)); if (best === N) return { best: best, day: d }; }
    return { best: best, day: 0 };
  };
  Engine.prototype.cells = function (lv, s) {
    var g = this.start(lv), bad = {}, r = [], i;
    (lv.goals.cover || []).concat(lv.goals.empty || []).forEach(function (q) { bad[q[1] * lv.w + q[0]] = 1; });
    for (i = 0; i < g.p.length; i++) if (g.p[i] === -1 && !bad[i] && this.onOk(s, g.t[i])) r.push(i);
    return r;
  };
  Engine.prototype.all = function (lv) {            /* every way to plant one or two seeds of different species */
    var a = this.cells(lv, lv.seeds[0]), r = [], s = lv.seeds;
    if (s.length === 1) return a.map(function (i) { return [[i, s[0]]]; });
    var b = this.cells(lv, s[1]);
    a.forEach(function (i) { b.forEach(function (j) { if (i !== j) r.push([[i, s[0]], [j, s[1]]]); }); });
    return r;
  };

  /* largest set of dominoes on the free squares (bipartite matching) */
  function match(n, gone) {
    var to = {}, i;
    function nbs(i) { var x = i % n, y = (i / n) | 0, r = []; if (y) r.push(i - n); if (x) r.push(i - 1); if (x < n - 1) r.push(i + 1); if (y < n - 1) r.push(i + n); return r.filter(function (j) { return !gone[j]; }); }
    function go(i, seen) { return nbs(i).some(function (j) { if (seen[j]) return false; seen[j] = 1; if (to[j] === undefined || go(to[j], seen)) { to[j] = i; return true; } return false; }); }
    for (i = 0; i < n * n; i++) if (!gone[i] && (i % n + ((i / n) | 0)) % 2 === 0) go(i, {});
    return Object.keys(to).map(function (j) { return [to[j], +j]; });
  }
  function ways(cells, k, same) { var r = 1, i; for (i = 0; i < k; i++) r *= cells - i; if (same) for (i = 2; i <= k; i++) r /= i; return Math.round(r); }

  if (typeof module !== 'undefined') { module.exports = { Life: Life, Engine: Engine, match: match, ways: ways }; return; }

  /* ---------- page ---------- */
  var d = document, lang = d.documentElement.lang.slice(0, 2), calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* plant names stay English: the game itself has no es/pt/id version */
  var TX = {
    en: {
    grow: 'Grow', reset: 'Plant again', heat: 'Try every cell', brute: 'Let the computer try all {n}', show: 'Show the winner', stop: 'Stop',
    pick1: 'Tap a soil cell to plant {s}, then press Grow.', pick2: 'Pick a seed packet, tap a soil cell to plant it, then press Grow.', need: '{n} seed(s) still to plant.',
    day: 'Day {d} of {n}', goals: '{a} of {b} goals met', win: 'Solved on day {d}! This is {k}.', only: 'the only way', one: 'one of {n} ways',
    near: 'One goal short. It looks close, but that does not mean the solution is nearby.', lose: 'Out of days, with {a} of {b} goals at best.', tries: 'Tries: {n}',
    heatr: 'Of {n} starting cells, {w} wins, {m} are exactly one goal short and {l} miss by more.', bruter: 'Tried {n} of {t}. Wins: {w}. Exactly one goal short: {m}.', dm_reset: 'Clear the board',
    goal: 'goal cell', only_s: 'must be {s}', rock: 'rock', water: 'water', soil: 'soil', l_win: 'wins', l_near: 'one goal short', l_far: 'misses by more',
    r_tap: 'Tap a cell to move the seed.', r_sum: '{s} can reach {a} of the {b} cells in this empty garden, counting the one you plant.', cell: 'row {y} column {x}', dayc: 'day {d}', never: 'never reached',
    cells: 'Plantable cells', seeds: 'Seeds', same: 'Same species', diff: 'Different species', w: 'ways to plant', time: 'At 10 seconds per try, that is', sec: '{n} seconds', min: '{n} minutes', hour: '{n} hours', days: '{n} days', years: '{n} years', nostop: 'without a break',
    dm_t: 'Tap two neighbouring squares to place a domino. Tap a domino to take it back.', dm_l: 'Light squares left', dm_d: 'Dark squares left', dm_fill: 'Fill as much as possible', dm_opp: 'Cut 2 opposite corners', dm_mix: 'Cut 1 light, 1 dark',
    dm_bad: 'The computer placed {n} dominoes, the maximum. The 2 squares left have the same colour, so no domino can cover them both.', dm_ok: 'Full! 31 dominoes cover all 62 squares.', dm_stuck: 'No room left: {a} light and {b} dark squares are still open.', light: 'light square', dark: 'dark square', cut: 'cut away'
    },
    es: {"grow": "Crecer", "reset": "Plantar de nuevo", "heat": "Probar todas las casillas", "brute": "Que el ordenador pruebe las {n}", "show": "Ver la ganadora", "stop": "Parar", "pick1": "Toca una casilla de tierra para plantar {s} y pulsa Crecer.", "pick2": "Elige una semilla, toca una casilla de tierra para plantarla y pulsa Crecer.", "need": "Semillas por plantar: {n}.", "day": "Día {d} de {n}", "goals": "{a} de {b} objetivos", "win": "¡Resuelto el día {d}! Es {k}.", "only": "la única forma", "one": "una de {n} formas", "near": "Falta un solo objetivo. Parece cerca, pero eso no quiere decir que la solución lo esté.", "lose": "Se acabaron los días, con {a} de {b} objetivos como máximo.", "tries": "Intentos: {n}", "heatr": "De {n} casillas de inicio, {w} gana, {m} fallan por un solo objetivo y {l} fallan por más.", "bruter": "Probadas {n} de {t}. Ganan: {w}. Fallan por un solo objetivo: {m}.", "dm_reset": "Vaciar el tablero", "goal": "casilla objetivo", "only_s": "tiene que ser {s}", "rock": "roca", "water": "agua", "soil": "tierra", "l_win": "gana", "l_near": "falta un objetivo", "l_far": "falla por más", "r_tap": "Toca una casilla para mover la semilla.", "r_sum": "{s} puede llegar a {a} de las {b} casillas de este jardín vacío, contando la de la semilla.", "cell": "fila {y}, columna {x}", "dayc": "día {d}", "never": "inalcanzable", "cells": "Casillas para plantar", "seeds": "Semillas", "same": "Misma especie", "diff": "Especies distintas", "w": "formas de plantar", "time": "A 10 segundos por intento, son", "sec": "{n} segundos", "min": "{n} minutos", "hour": "{n} horas", "days": "{n} días", "years": "{n} años", "nostop": "sin descanso", "dm_t": "Toca dos casillas vecinas para poner una ficha. Toca una ficha para quitarla.", "dm_l": "Casillas claras libres", "dm_d": "Casillas oscuras libres", "dm_fill": "Colocar todas las posibles", "dm_opp": "Sin 2 esquinas opuestas", "dm_mix": "Sin 1 clara y 1 oscura", "dm_bad": "El ordenador colocó {n} fichas, el máximo. Las 2 casillas que quedan son del mismo color, así que ninguna ficha puede cubrirlas.", "dm_ok": "¡Completo! 31 fichas cubren las 62 casillas.", "dm_stuck": "No cabe ninguna más: quedan {a} casillas claras y {b} oscuras.", "light": "casilla clara", "dark": "casilla oscura", "cut": "recortada"},
    pt: {"grow": "Crescer", "reset": "Plantar de novo", "heat": "Testar todas as casas", "brute": "Deixar o computador testar as {n}", "show": "Ver a vencedora", "stop": "Parar", "pick1": "Toque em uma casa de terra para plantar {s} e aperte Crescer.", "pick2": "Escolha uma semente, toque em uma casa de terra para plantar e aperte Crescer.", "need": "Sementes que faltam plantar: {n}.", "day": "Dia {d} de {n}", "goals": "{a} de {b} objetivos", "win": "Resolvido no dia {d}! Esta é {k}.", "only": "a única forma", "one": "uma de {n} formas", "near": "Falta um único objetivo. Parece perto, mas isso não quer dizer que a solução esteja perto.", "lose": "Acabaram os dias, com no máximo {a} de {b} objetivos.", "tries": "Tentativas: {n}", "heatr": "De {n} casas de início, {w} vence, {m} erram por um único objetivo e {l} erram por mais.", "bruter": "Testadas {n} de {t}. Vencem: {w}. Erram por um único objetivo: {m}.", "dm_reset": "Limpar o tabuleiro", "goal": "casa-objetivo", "only_s": "precisa ser {s}", "rock": "pedra", "water": "água", "soil": "terra", "l_win": "vence", "l_near": "falta um objetivo", "l_far": "erra por mais", "r_tap": "Toque em uma casa para mover a semente.", "r_sum": "{s} alcança {a} das {b} casas deste jardim vazio, contando a da semente.", "cell": "linha {y}, coluna {x}", "dayc": "dia {d}", "never": "nunca alcançada", "cells": "Casas para plantar", "seeds": "Sementes", "same": "Mesma espécie", "diff": "Espécies diferentes", "w": "formas de plantar", "time": "A 10 segundos por tentativa, são", "sec": "{n} segundos", "min": "{n} minutos", "hour": "{n} horas", "days": "{n} dias", "years": "{n} anos", "nostop": "sem descanso", "dm_t": "Toque em duas casas vizinhas para colocar um dominó. Toque em um dominó para tirar.", "dm_l": "Casas claras livres", "dm_d": "Casas escuras livres", "dm_fill": "Colocar o máximo possível", "dm_opp": "Sem 2 cantos opostos", "dm_mix": "Sem 1 clara e 1 escura", "dm_bad": "O computador colocou {n} dominós, o máximo. As 2 casas que sobraram têm a mesma cor, então nenhum dominó cobre as duas.", "dm_ok": "Completo! 31 dominós cobrem as 62 casas.", "dm_stuck": "Não cabe mais nenhum: sobraram {a} casas claras e {b} escuras.", "light": "casa clara", "dark": "casa escura", "cut": "cortada"},
    id: {"grow": "Tumbuhkan", "reset": "Tanam ulang", "heat": "Coba semua petak", "brute": "Biarkan komputer mencoba {n} cara", "show": "Lihat pemenangnya", "stop": "Berhenti", "pick1": "Ketuk petak tanah untuk menanam {s}, lalu tekan Tumbuhkan.", "pick2": "Pilih biji, ketuk petak tanah untuk menanamnya, lalu tekan Tumbuhkan.", "need": "Biji yang belum ditanam: {n}.", "day": "Hari {d} dari {n}", "goals": "{a} dari {b} target", "win": "Selesai pada hari {d}! Ini {k}.", "only": "satu-satunya cara", "one": "salah satu dari {n} cara", "near": "Kurang tepat satu target. Terlihat dekat, tetapi belum tentu jawabannya dekat.", "lose": "Hari habis, paling banyak {a} dari {b} target.", "tries": "Percobaan: {n}", "heatr": "Dari {n} petak awal, {w} menang, {m} kurang tepat satu target, dan {l} kurang lebih dari satu.", "bruter": "Sudah dicoba {n} dari {t}. Menang: {w}. Kurang tepat satu target: {m}.", "dm_reset": "Kosongkan papan", "goal": "petak target", "only_s": "harus {s}", "rock": "batu", "water": "air", "soil": "tanah", "l_win": "menang", "l_near": "kurang satu target", "l_far": "kurang lebih dari satu", "r_tap": "Ketuk petak untuk memindahkan biji.", "r_sum": "{s} bisa mencapai {a} dari {b} petak di kebun kosong ini, termasuk petak bijinya.", "cell": "baris {y} kolom {x}", "dayc": "hari {d}", "never": "tidak pernah tercapai", "cells": "Petak yang bisa ditanami", "seeds": "Biji", "same": "Spesies sama", "diff": "Spesies berbeda", "w": "cara menanam", "time": "Dengan 10 detik per percobaan, butuh", "sec": "{n} detik", "min": "{n} menit", "hour": "{n} jam", "days": "{n} hari", "years": "{n} tahun", "nostop": "tanpa istirahat", "dm_t": "Ketuk dua petak bersebelahan untuk menaruh domino. Ketuk domino untuk mengambilnya.", "dm_l": "Petak terang tersisa", "dm_d": "Petak gelap tersisa", "dm_fill": "Isi sebanyak mungkin", "dm_opp": "Potong 2 sudut berseberangan", "dm_mix": "Potong 1 terang, 1 gelap", "dm_bad": "Komputer menaruh {n} domino, jumlah terbanyak. Dua petak yang tersisa warnanya sama, jadi tidak ada domino yang bisa menutup keduanya.", "dm_ok": "Penuh! 31 domino menutup semua 62 petak.", "dm_stuck": "Tidak ada tempat lagi: tersisa {a} petak terang dan {b} petak gelap.", "light": "petak terang", "dark": "petak gelap", "cut": "dipotong"}
  }, S = TX[lang] || TX.en;
  function f(k, o) { return S[k].replace(/\{(\w+)\}/g, function (_, x) { return o[x]; }); }
  function el(t, c, p, x) { var e = d.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function btn(p, x, c, fn) { var b = el('button', 'lab-b' + (c ? ' ' + c : ''), p, x); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function num(n) { return lang === 'es' ? (n < 10000 ? String(n).replace('.', ',') : n.toLocaleString('en-US').replace(/,/g, '\u00a0')) : n.toLocaleString(lang === 'pt' ? 'pt-BR' : lang === 'id' ? 'id-ID' : 'en-US'); }
  function name(E, s) { return E.sp[s].en; }

  function board(box, w, h, base, tap) {
    var b = el('div', 'lab-bd', box), c = [], i; b.style.setProperty('--w', w); b.style.maxWidth = Math.min(440, w * 74) + 'px';
    for (i = 0; i < w * h; i++) (function (i) { var q = el('button', 'lc', b); q.type = 'button'; q.addEventListener('click', function () { tap(i); }); c.push(q); })(i);
    c.pic = function (i, s, cls) { var q = c[i], m = q.querySelector('img'); if (m) m.remove(); if (s < 0) return; m = el('img', cls || '', q); m.alt = ''; m.src = base + 'p' + s + '.webp'; };
    return c;
  }
  function paint(c, g, base) {
    g.t.forEach(function (t, i) {
      var x = i % g.w, y = (i / g.w) | 0;
      c[i].classList.add(t === 3 ? 'is-void' : t === 1 ? 'is-water' : (x + y) % 2 ? 'is-soil' : 'is-soil2');
      if (t === 2) { var m = el('img', 'rk', c[i]); m.alt = ''; m.src = base + 'rock.webp'; m.className = 'rk'; }
      if (t >= 2) c[i].disabled = true;
    });
  }

  function garden(box, cfg, D, base) {
    var E = new Engine(D), lv = D.levels[cfg.level], G = E.goals(lv), g0 = E.start(lv), ok = lv.seeds.map(function (s) { return E.cells(lv, s); });
    var put = lv.seeds.map(function () { return -1; }), cur = 0, tries = 0, timer = null, busy = false, goal = {};
    var pk = null, c = board(box, lv.w, lv.h, base, tap);
    paint(c, g0, base);
    lv.goals.cover.forEach(function (q) {
      var i = q[1] * lv.w + q[0]; goal[i] = q[2]; c[i].classList.add('is-goal'); c[i].disabled = true;
      if (q[2] >= 0) { var m = el('i', 'gh', c[i]); m.style.backgroundImage = 'url(' + base + 'p' + q[2] + '.webp)'; }
    });
    var side = el('div', 'lab-sd', box);
    if (lv.seeds.length > 1) {
      pk = el('div', 'lab-pk', side);
      lv.seeds.forEach(function (s, k) { var b = btn(pk, name(E, s), 'pk', function () { cur = k; clear(); draw(); }); var m = el('img', '', b); m.alt = ''; m.src = base + 'p' + s + '.webp'; b.insertBefore(m, b.firstChild); });
    }
    var out = el('p', 'lab-o', side); out.setAttribute('aria-live', 'polite');
    var bar = el('div', 'lab-bs', side), grow = btn(bar, S.grow, 'go', play);
    btn(bar, S.reset, '', function () { stop(); put = put.map(function () { return -1; }); cur = 0; clear(); draw(); hello(); });
    var all = E.all(lv), br = btn(bar, lv.seeds.length > 1 ? f('brute', { n: num(all.length) }) : S.heat, 'alt', lv.seeds.length > 1 ? brute : heat), sol = null, leg = null;
    var cnt = el('p', 'lab-n', side);

    function hello() { out.textContent = lv.seeds.length > 1 ? S.pick2 : f('pick1', { s: name(E, lv.seeds[0]) }); }
    function stop() { clearInterval(timer); timer = null; busy = false; grow.disabled = false; }
    function clear() { c.forEach(function (q) { q.classList.remove('h-win', 'h-near', 'h-far', 'is-new', 'is-clash', 'is-met'); }); }
    function draw(g, fresh) {
      var p = (g || g0).p;
      c.forEach(function (q, i) {
        var s = p[i]; if (!g) put.forEach(function (j, k) { if (j === i) s = lv.seeds[k]; });
        if (q.dataset.s !== String(s)) { if (g0.t[i] !== 2) c.pic(i, s, fresh && fresh.indexOf(i) >= 0 ? 'pop' : ''); q.dataset.s = s; }
        var t = g0.t[i], lab = f('cell', { x: i % lv.w + 1, y: ((i / lv.w) | 0) + 1 }) + ', ' + (t === 2 ? S.rock : t === 1 ? S.water : S.soil);
        if (goal[i] !== undefined) lab += ', ' + S.goal + (goal[i] >= 0 ? ', ' + f('only_s', { s: name(E, goal[i]) }) : '');
        if (s >= 0) lab += ', ' + name(E, s);
        q.setAttribute('aria-label', lab);
      });
      if (pk) [].forEach.call(pk.children, function (b, k) { b.classList.toggle('on', k === cur); b.classList.toggle('used', put[k] >= 0); b.setAttribute('aria-pressed', k === cur); });
      cnt.textContent = tries ? f('tries', { n: num(tries) }) : '';
    }
    function tap(i) {
      if (busy) return; clear();
      var was = put.indexOf(i);
      if (was >= 0) { put[was] = -1; cur = was; draw(); return; }
      if (ok[cur].indexOf(i) < 0) return;
      put[cur] = i; var nx = put.indexOf(-1); if (nx >= 0) cur = nx; draw();
      if (nx < 0) out.textContent = S.grow + ' ▸'; else out.textContent = f('need', { n: put.filter(function (x) { return x < 0; }).length });
    }
    function play() {
      if (busy) return; clear();
      var left = put.filter(function (x) { return x < 0; }).length;
      if (left) { out.textContent = f('need', { n: left }); return; }
      busy = true; grow.disabled = true; tries++;
      var g = E.start(lv), best = 0; put.forEach(function (i, k) { g.p[i] = lv.seeds[k]; }); draw(g);
      function day() {
        var r = E.step(g), m = E.met(g, lv); best = Math.max(best, m); clear(); draw(g, r.fresh);
        r.clash.forEach(function (j) { c[j].classList.add('is-clash'); });
        lv.goals.cover.forEach(function (q) { var i = q[1] * lv.w + q[0], v = g.p[i]; if (q[2] >= 0 ? v === q[2] : v >= 0 && v !== WEED) c[i].classList.add('is-met'); });
        if (m === G) { stop(); out.textContent = f('win', { d: g.day, k: lv.nsol === 1 ? S.only : f('one', { n: lv.nsol }) }); return; }
        if (g.day === lv.days) { stop(); out.textContent = best === G - 1 ? S.near : f('lose', { a: best, b: G }); return; }
        out.textContent = f('day', { d: g.day, n: lv.days }) + ' · ' + f('goals', { a: m, b: G });
      }
      timer = setInterval(day, calm ? 500 : 850);
    }
    function heat() {
      stop(); clear(); put = [-1]; draw(); var w = 0, m = 0;
      all.forEach(function (a) { var r = E.run(lv, a); if (r.day) w++; else if (r.best === G - 1) m++; c[a[0][0]].classList.add(r.day ? 'h-win' : r.best === G - 1 ? 'h-near' : 'h-far'); });
      out.textContent = f('heatr', { n: all.length, w: w, m: m, l: all.length - w - m }); legend();
    }
    function legend() { if (leg) return; leg = el('p', 'lab-l', side); [['win', 'l_win'], ['near', 'l_near'], ['far', 'l_far']].forEach(function (x) { var s = el('span', 'k-' + x[0], leg, S[x[1]]); s.className = 'k-' + x[0]; }); }
    function brute() {
      if (timer && br.dataset.run) { stop(); br.dataset.run = ''; br.textContent = f('brute', { n: num(all.length) }); return; }
      stop(); clear(); busy = true; grow.disabled = true; br.dataset.run = 1; br.textContent = S.stop;
      if (sol) { sol.remove(); sol = null; }
      var i = 0, w = 0, m = 0, won = null;
      timer = setInterval(function () {
        for (var k = 0; k < (calm ? 200 : 6) && i < all.length; k++, i++) { var r = E.run(lv, all[i]); if (r.day) { w++; won = all[i]; } else if (r.best === G - 1) m++; }
        put = all[i - 1].map(function (q) { return q[0]; }); draw();
        out.textContent = f('bruter', { n: num(i), t: num(all.length), w: w, m: m });
        if (i >= all.length) {
          stop(); br.dataset.run = ''; br.textContent = f('brute', { n: num(all.length) }); put = put.map(function () { return -1; }); cur = 0; draw();
          sol = btn(bar, S.show, 'go', function () { stop(); put = won.map(function (q) { return q[0]; }); draw(); play(); });
        }
      }, 40);
    }
    draw(); hello();
  }

  function reach(box, cfg, D, base) {
    var E = new Engine(D), n = cfg.n || 7, lv = { w: n, h: n, terrain: [], plants: [], goals: {}, days: 0 }, s = cfg.start || 3, at = ((n / 2) | 0) * n + ((n / 2) | 0), i, timer;
    for (i = 0; i < n; i++) lv.terrain.push(new Array(n + 1).join('.'));
    var pk = el('div', 'lab-pk lab-pk-t', box), c = board(box, n, n, base, function (i) { at = i; go(); }), g0 = E.start(lv);
    box.insertBefore(pk, c[0].parentNode);
    cfg.species.forEach(function (k) { var b = btn(pk, name(E, k), 'pk', function () { s = k; go(); }); var m = el('img', '', b); m.alt = ''; m.src = base + 'p' + k + '.webp'; b.insertBefore(m, b.firstChild); b.dataset.k = k; });
    paint(c, g0, base);
    var side = el('div', 'lab-sd', box), out = el('p', 'lab-o', side), note = el('p', 'lab-n', side); out.setAttribute('aria-live', 'polite');
    note.textContent = S.r_tap;
    function go() {
      clearInterval(timer);
      [].forEach.call(pk.children, function (b) { var on = +b.dataset.k === s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      var g = E.start(lv), when = {}, day = 0, days = [[at]], r;
      g.p[at] = s; when[at] = 0;
      while ((r = E.step(g).fresh).length) { day++; r.forEach(function (j) { when[j] = day; }); days.push(r); }
      c.forEach(function (q, j) {
        var x = j % n, y = (j / n) | 0; c.pic(j, -1); var o = q.querySelector('b'); if (o) o.remove();
        q.classList.toggle('is-no', when[j] === undefined);
        q.classList.toggle('cb', !!cfg.shade && (x + y) % 2 === (at % n + ((at / n) | 0)) % 2);
        q.setAttribute('aria-label', f('cell', { x: x + 1, y: y + 1 }) + ', ' + (when[j] === undefined ? S.never : f('dayc', { d: when[j] })));
      });
      function show(k) { days[k].forEach(function (j) { c.pic(j, s, calm ? '' : 'pop'); el('b', 'dn', c[j], k ? String(k) : '★').setAttribute('aria-hidden', 'true'); }); }
      if (calm) days.forEach(function (_, k) { show(k); }); else { var k = 0; show(0); timer = setInterval(function () { if (++k >= days.length) return clearInterval(timer); show(k); }, 380); }
      out.textContent = f('r_sum', { s: name(E, s), a: Object.keys(when).length, b: n * n });
    }
    go();
  }

  function count(box) {
    var id = 'lc' + Math.random().toString(36).slice(2, 7), same = false;
    var wrap = el('div', 'lab-ct', box);
    function range(lbl, min, max, v) { var p = el('label', 'lab-r', wrap), t = el('span', '', p, lbl), o = el('output', '', t), r = el('input', '', p); r.type = 'range'; r.min = min; r.max = max; r.value = v; r.id = id + min; r.addEventListener('input', go); return [r, o]; }
    var a = range(S.cells, 9, 56, 25), b = range(S.seeds, 1, 6, 2);
    var tg = el('div', 'lab-bs', wrap), t1 = btn(tg, S.diff, '', function () { same = false; go(); }), t2 = btn(tg, S.same, '', function () { same = true; go(); });
    var res = el('p', 'lab-big', wrap), big = el('strong', '', res), un = el('span', '', res, S.w), tm = el('p', 'lab-o', wrap); res.setAttribute('aria-live', 'polite');
    function dur(s) {
      var r = function (x) { return num(x < 10 ? Math.round(x * 10) / 10 : Math.round(x)); };
      return s < 90 ? f('sec', { n: r(s) }) : s < 7200 ? f('min', { n: r(s / 60) }) : s < 172800 ? f('hour', { n: r(s / 3600) }) : s < 63115200 ? f('days', { n: r(s / 86400) }) : f('years', { n: r(s / 31557600) });
    }
    function go() {
      var n = +a[0].value, k = +b[0].value, w = ways(n, k, same); a[1].textContent = n; b[1].textContent = k;
      t1.classList.toggle('on', !same); t2.classList.toggle('on', same); t1.setAttribute('aria-pressed', !same); t2.setAttribute('aria-pressed', same);
      big.textContent = num(w); tm.textContent = S.time + ' ' + dur(w * 10) + (w > 1000 ? ', ' + S.nostop : '') + '.';
    }
    go();
  }

  function domino(box) {
    var n = 8, gone = {}, pcs = [], sel = -1, mode = 0;
    var wrap = el('div', 'lab-dm', box), c = [], b = el('div', 'lab-bd lab-ch', wrap), i;
    b.style.setProperty('--w', n);
    for (i = 0; i < 64; i++) (function (i) { var q = el('button', 'lc ' + (col(i) ? 'dk' : 'lt'), b); q.type = 'button'; q.addEventListener('click', function () { tap(i); }); c.push(q); })(i);
    var side = el('div', 'lab-sd', box), tl = el('div', 'lab-2', side);
    function tile(l, cls) { var p = el('p', cls, tl), s = el('strong', '', p); el('span', '', p, l); return s; }
    var L = tile(S.dm_l, 'lt'), K = tile(S.dm_d, 'dk'), out = el('p', 'lab-o', side), bar = el('div', 'lab-bs', side); out.setAttribute('aria-live', 'polite');
    btn(bar, S.dm_fill, 'go', function () { sel = -1; pcs = match(n, gone); draw(); out.textContent = pcs.length === 31 ? S.dm_ok : f('dm_bad', { n: pcs.length }); });
    btn(bar, S.dm_reset, '', function () { set(mode); });
    var m1 = btn(bar, S.dm_opp, 'alt', function () { set(0); }), m2 = btn(bar, S.dm_mix, 'alt', function () { set(1); });
    function col(i) { return (i % n + ((i / n) | 0)) % 2; }
    function set(m) { mode = m; gone = {}; gone[0] = 1; gone[m ? 7 : 63] = 1; pcs = []; sel = -1; m1.classList.toggle('on', !m); m2.classList.toggle('on', !!m); m1.setAttribute('aria-pressed', !m); m2.setAttribute('aria-pressed', !!m); draw(); out.textContent = S.dm_t; }
    function on(i) { for (var k = 0; k < pcs.length; k++) if (pcs[k].indexOf(i) >= 0) return k; return -1; }
    function near(a, b) { var x = Math.abs(a % n - b % n), y = Math.abs(((a / n) | 0) - ((b / n) | 0)); return x + y === 1; }
    function tap(i) {
      if (gone[i]) return; var k = on(i);
      if (k >= 0) { pcs.splice(k, 1); sel = -1; out.textContent = S.dm_t; } else if (sel >= 0 && sel !== i && near(sel, i)) { pcs.push([sel, i]); sel = -1; } else sel = sel === i ? -1 : i;
      var o = draw();
      if (pcs.length === 31) out.textContent = S.dm_ok; else if (o.stuck && pcs.length) out.textContent = f('dm_stuck', { a: o.l, b: o.d });
    }
    function draw() {
      var o = { l: 0, d: 0, stuck: true };
      c.forEach(function (q, i) {
        var k = on(i); q.className = 'lc ' + (col(i) ? 'dk' : 'lt') + (gone[i] ? ' cut' : '') + (i === sel ? ' sel' : ''); q.disabled = !!gone[i];
        if (k >= 0) { var j = pcs[k][0] === i ? pcs[k][1] : pcs[k][0], e = j - i; q.className += ' d d' + (e === 1 ? 'r' : e === -1 ? 'l' : e === n ? 'b' : 't'); }
        else if (!gone[i]) { o[col(i) ? 'd' : 'l']++; [1, -1, n, -n].forEach(function (e) { var j = i + e; if (j >= 0 && j < 64 && near(i, j) && !gone[j] && on(j) < 0) o.stuck = false; }); }
        q.setAttribute('aria-label', f('cell', { x: i % n + 1, y: ((i / n) | 0) + 1 }) + ', ' + (gone[i] ? S.cut : (col(i) ? S.dark : S.light) + (k >= 0 ? ', domino' : '')));
      });
      L.textContent = o.l; K.textContent = o.d; return o;
    }
    set(0);
  }

  var LF = {
    en: { stop: 'Pause', play: 'Play', step: 'One step', back: 'Back to start', clear: 'Clear', fast: 'Fast', nums: 'Show neighbour counts', gen: 'Generation {g}', cells: 'Live cells: {n}', tap: 'Tap squares to switch them on or off, then press Play.', board: 'Board. Tap to switch a square; arrow keys and space also work.', dead: 'Generation {g}: the last cell has died.', still: 'Nothing changes any more. The pattern is stable.', full: 'Paused at {n} live cells. This one would keep growing.', own: 'Your own pattern',
      p: { block: ['Block', 'Every cell has three live neighbours, so nothing ever changes.'], blinker: ['Blinker', 'Flips between a row and a column, period 2.'], pulsar: ['Pulsar', 'Repeats every 3 generations.'], glider: ['Glider', 'After 4 generations it has the same shape, one square further along the diagonal.'], lwss: ['Spaceship', 'The lightweight spaceship moves 2 squares sideways in 4 generations.'], gun: ['Glider gun', 'Sends out a new glider every 30 generations.'], rpent: ['R-pentomino', 'Five cells that need 1,103 generations to settle. Try Fast.'], diehard: ['Diehard', 'Seven cells that vanish completely after 130 generations.'] },
      r: { 'B3/S23': ['Life', 'Conway\'s rule: born with 3, survives with 2 or 3.'], 'B36/S23': ['HighLife', 'One extra way to be born: 6 neighbours.'], 'B2/S': ['Seeds', 'Born with 2, and every cell dies after one generation.'], 'B3/S012345678': ['No death', 'Born with 3, and nothing ever dies.'] } },
    es: { stop: 'Pausa', play: 'Iniciar', step: 'Un paso', back: 'Volver al inicio', clear: 'Vaciar', fast: 'Rápido', nums: 'Ver número de vecinas', gen: 'Generación {g}', cells: 'Células vivas: {n}', tap: 'Toca casillas para encenderlas o apagarlas y pulsa Iniciar.', board: 'Tablero. Toca una casilla para cambiarla; también funcionan las flechas y la barra espaciadora.', dead: 'Generación {g}: ha muerto la última célula.', still: 'Ya no cambia nada. El patrón es estable.', full: 'En pausa con {n} células vivas. Este patrón seguiría creciendo.', own: 'Tu propio patrón',
      p: { block: ['Bloque', 'Cada célula tiene tres vecinas vivas, así que nunca cambia nada.'], blinker: ['Parpadeador', 'Alterna entre fila y columna, con periodo 2.'], pulsar: ['Púlsar', 'Se repite cada 3 generaciones.'], glider: ['Planeador', 'Tras 4 generaciones tiene la misma forma, una casilla más allá en diagonal.'], lwss: ['Nave ligera', 'Avanza 2 casillas de lado en 4 generaciones.'], gun: ['Cañón de planeadores', 'Lanza un planeador nuevo cada 30 generaciones.'], rpent: ['Pentominó R', 'Cinco células que tardan 1103 generaciones en estabilizarse. Prueba Rápido.'], diehard: ['Diehard', 'Siete células que desaparecen por completo tras 130 generaciones.'] },
      r: { 'B3/S23': ['Vida', 'La regla de Conway: nace con 3, sobrevive con 2 o 3.'], 'B36/S23': ['HighLife', 'Una forma más de nacer: con 6 vecinas.'], 'B2/S': ['Seeds', 'Nace con 2 y toda célula muere tras una generación.'], 'B3/S012345678': ['Sin muerte', 'Nace con 3 y nada muere nunca.'] } },
    pt: { stop: 'Pausar', play: 'Iniciar', step: 'Um passo', back: 'Voltar ao início', clear: 'Limpar', fast: 'Rápido', nums: 'Mostrar número de vizinhas', gen: 'Geração {g}', cells: 'Células vivas: {n}', tap: 'Toque nas casas para ligar ou desligar e aperte Iniciar.', board: 'Tabuleiro. Toque em uma casa para mudá-la; as setas e a barra de espaço também funcionam.', dead: 'Geração {g}: a última célula morreu.', still: 'Nada muda mais. O padrão é estável.', full: 'Pausado com {n} células vivas. Este padrão continuaria crescendo.', own: 'Seu próprio padrão',
      p: { block: ['Bloco', 'Cada célula tem três vizinhas vivas, então nada muda.'], blinker: ['Blinker', 'Alterna entre linha e coluna, com período 2.'], pulsar: ['Pulsar', 'Repete a cada 3 gerações.'], glider: ['Planador', 'Depois de 4 gerações tem a mesma forma, uma casa adiante na diagonal.'], lwss: ['Nave leve', 'Anda 2 casas para o lado em 4 gerações.'], gun: ['Canhão de planadores', 'Lança um novo planador a cada 30 gerações.'], rpent: ['Pentaminó R', 'Cinco células que levam 1.103 gerações para se estabilizar. Tente Rápido.'], diehard: ['Diehard', 'Sete células que somem por completo depois de 130 gerações.'] },
      r: { 'B3/S23': ['Vida', 'A regra de Conway: nasce com 3, sobrevive com 2 ou 3.'], 'B36/S23': ['HighLife', 'Mais uma forma de nascer: com 6 vizinhas.'], 'B2/S': ['Seeds', 'Nasce com 2, e toda célula morre depois de uma geração.'], 'B3/S012345678': ['Sem morte', 'Nasce com 3, e nada morre nunca.'] } },
    id: { stop: 'Jeda', play: 'Mulai', step: 'Satu langkah', back: 'Kembali ke awal', clear: 'Kosongkan', fast: 'Cepat', nums: 'Tampilkan jumlah tetangga', gen: 'Generasi {g}', cells: 'Sel hidup: {n}', tap: 'Ketuk petak untuk menghidupkan atau mematikannya, lalu tekan Mulai.', board: 'Papan. Ketuk petak untuk mengubahnya; tombol panah dan spasi juga bisa.', dead: 'Generasi {g}: sel terakhir sudah mati.', still: 'Tidak ada lagi yang berubah. Polanya stabil.', full: 'Dijeda pada {n} sel hidup. Pola ini akan terus tumbuh.', own: 'Pola buatanmu',
      p: { block: ['Block', 'Setiap sel punya tiga tetangga hidup, jadi tidak pernah berubah.'], blinker: ['Blinker', 'Berganti antara baris dan kolom, periode 2.'], pulsar: ['Pulsar', 'Berulang setiap 3 generasi.'], glider: ['Glider', 'Setelah 4 generasi bentuknya sama, bergeser satu petak secara diagonal.'], lwss: ['Spaceship', 'Spaceship ringan bergerak 2 petak ke samping dalam 4 generasi.'], gun: ['Glider gun', 'Mengeluarkan glider baru setiap 30 generasi.'], rpent: ['R-pentomino', 'Lima sel yang butuh 1.103 generasi sampai tenang. Coba Cepat.'], diehard: ['Diehard', 'Tujuh sel yang lenyap sepenuhnya setelah 130 generasi.'] },
      r: { 'B3/S23': ['Life', 'Aturan Conway: lahir dengan 3, bertahan dengan 2 atau 3.'], 'B36/S23': ['HighLife', 'Satu cara lahir tambahan: 6 tetangga.'], 'B2/S': ['Seeds', 'Lahir dengan 2, dan setiap sel mati setelah satu generasi.'], 'B3/S012345678': ['Tanpa kematian', 'Lahir dengan 3, dan tidak ada yang mati.'] } },
    ja: { stop: '一時停止', play: '再生', step: '1世代進める', back: '最初に戻す', clear: '全消去', fast: '高速', nums: '隣の数を表示', gen: '第{g}世代', cells: '生きているセル: {n}', tap: 'マスをタップして生死を切り替え、「再生」を押してください。', board: '盤面。タップでマスを切り替えます。矢印キーとスペースキーも使えます。', dead: '第{g}世代: 最後のセルが死にました。', still: 'もう変化しません。安定したパターンです。', full: '生きているセルが{n}個になったので停止しました。このまま増え続けます。', own: '自分で描いたパターン',
      p: { block: ['ブロック', 'どのセルも隣に生きたセルが3つあるので、ずっと変わりません。'], blinker: ['ブリンカー', '横一列と縦一列を交互に繰り返します(周期2)。'], pulsar: ['パルサー', '3世代ごとに元の形に戻ります。'], glider: ['グライダー', '4世代で同じ形に戻り、斜めに1マス進みます。'], lwss: ['軽量級宇宙船', '4世代で横に2マス進みます。'], gun: ['グライダー銃', '30世代ごとに新しいグライダーを撃ち出します。'], rpent: ['Rペントミノ', 'たった5個のセルが落ち着くまで1,103世代かかります。「高速」で試してください。'], diehard: ['ダイハード', '7個のセルが130世代で完全に消えます。'] },
      r: { 'B3/S23': ['ライフ', 'コンウェイのルール: 3で誕生、2か3で生存。'], 'B36/S23': ['HighLife', '隣が6のときも誕生します。'], 'B2/S': ['Seeds', '2で誕生し、どのセルも1世代で死にます。'], 'B3/S012345678': ['死なないルール', '3で誕生し、何も死にません。'] } }
  };
  function life(box, cfg) {
    var T = LF[lang] || LF.en, rules = !!cfg.rules, rule = 'B3/S23', E = new Life(rule), pat = cfg.start || 'glider', W, H, a, first, born = null, gen = 0, timer = null, fast = false, nums = false, cur = null, own = false;
    function t(k, o) { return T[k].replace(/\{(\w+)\}/g, function (_, x) { return num(o[x]); }); }
    var pk = el('div', 'lab-bs', box), cv = el('canvas', 'lab-cv', box), g = cv.getContext('2d'), bar = el('div', 'lab-bs', box), st = el('p', 'lab-st', box), g1 = el('b', '', st), g2 = el('span', '', st), out = el('p', 'lab-o', box);
    out.setAttribute('aria-live', 'polite'); cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', T.board);
    Object.keys(rules ? T.r : T.p).forEach(function (k) { var b = btn(pk, (rules ? T.r : T.p)[k][0], '', function () { if (rules) { rule = k; E = new Life(k); back(); } else { pat = k; load(); } mark(); say(); }); b.dataset.k = k; });
    var pl = btn(bar, T.play, 'go', function () { if (timer) stop(); else run(); });
    btn(bar, T.step, '', function () { stop(); tick(); }); btn(bar, T.back, '', function () { stop(); back(); say(); }); btn(bar, T.clear, '', function () { stop(); a = first = new Set(); born = null; gen = 0; own = true; mark(); draw(); out.textContent = T.tap; });
    var fb = btn(bar, T.fast, 'alt', function () { fast = !fast; fb.classList.toggle('on', fast); fb.setAttribute('aria-pressed', fast); if (timer) { clearInterval(timer); timer = setInterval(tick, fast ? 30 : 160); } });
    var nb = btn(bar, T.nums, 'alt', function () { nums = !nums; nb.classList.toggle('on', nums); nb.setAttribute('aria-pressed', nums); draw(); });
    fb.setAttribute('aria-pressed', false); nb.setAttribute('aria-pressed', false); if (rules) nb.hidden = true;
    function mark() { [].forEach.call(pk.children, function (b) { var on = rules ? b.dataset.k === rule : !own && b.dataset.k === pat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
    function say() { out.textContent = rules ? T.r[rule][1] : own ? T.tap : T.p[pat][1]; }
    function load() {
      var q = Life.pats[pat], r = q[0].split('/'), w = Math.max.apply(null, r.map(function (x) { return x.length; }));
      stop(); W = q[1]; H = Math.round(W * 0.62); own = false; first = Life.read(q[0], q[2] === undefined ? (W - w) >> 1 : q[2], q[3] === undefined ? (H - r.length) >> 1 : q[3]); nb.disabled = W > 34; back();
    }
    function back() { stop(); a = new Set(first); born = null; gen = 0; draw(); }
    function stop() { clearInterval(timer); timer = null; pl.textContent = T.play; }
    function run() { if (!a.size) { out.textContent = T.tap; return; } say(); pl.textContent = T.stop; timer = setInterval(tick, fast ? 30 : 160); }
    function tick() {
      if (!a.size) { stop(); return; }
      var n = E.step(a), same = n.size === a.size; if (same) n.forEach(function (k) { if (!a.has(k)) same = false; });
      if (same) { stop(); born = null; draw(); out.textContent = T.still; return; }
      born = a; a = n; gen++; draw();
      if (!a.size) { stop(); out.textContent = t('dead', { g: gen }); } else if (a.size > 2500) { stop(); out.textContent = t('full', { n: a.size }); }
    }
    function draw() {
      var r = Math.min(2, window.devicePixelRatio || 1), px = Math.max(240, cv.clientWidth || 320), z = px / W, x, y;
      cv.width = Math.round(px * r); cv.height = Math.round(z * H * r); cv.style.aspectRatio = W + '/' + H; g.setTransform(r, 0, 0, r, 0, 0);
      g.fillStyle = '#3a2114'; g.fillRect(0, 0, px, z * H); g.fillStyle = '#54321e'; var gap = z > 12 ? 1 : 0.5;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) g.fillRect(x * z + gap, y * z + gap, z - 2 * gap, z - 2 * gap);
      a.forEach(function (k) { var p = Life.xy(k); if (p[0] < 0 || p[1] < 0 || p[0] >= W || p[1] >= H) return; g.fillStyle = born && !born.has(k) ? '#ffd84d' : '#8fdc4e'; g.fillRect(p[0] * z + gap, p[1] * z + gap, z - 2 * gap, z - 2 * gap); });
      if (nums && W <= 34) { g.font = '800 ' + Math.round(z * 0.56) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; Life.counts(a).forEach(function (v, k) { var p = Life.xy(k), on = a.has(k); g.fillStyle = on ? '#1d1a16' : E.b[v] ? '#ffd84d' : '#d9b48f'; g.fillText(v, (p[0] + 0.5) * z, (p[1] + 0.54) * z); }); }
      if (cur && d.activeElement === cv) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(cur[0] * z + 1, cur[1] * z + 1, z - 2, z - 2); }
      g1.textContent = t('gen', { g: gen }); g2.textContent = t('cells', { n: a.size });
    }
    function flip(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return; stop(); var k = Life.key(x, y); a = new Set(a); if (a.has(k)) a.delete(k); else a.add(k); first = new Set(a); born = null; gen = 0; own = true; mark(); draw(); out.textContent = rules ? T.r[rule][1] : T.own + '. ' + T.tap; }
    cv.addEventListener('click', function (e) { var r = cv.getBoundingClientRect(), z = r.width / W; cur = null; flip(Math.floor((e.clientX - r.left) / z), Math.floor((e.clientY - r.top) / z)); });
    cv.addEventListener('keydown', function (e) { var m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m && e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!cur) cur = [W >> 1, H >> 1]; else if (m) cur = [Math.min(W - 1, Math.max(0, cur[0] + m[0])), Math.min(H - 1, Math.max(0, cur[1] + m[1]))]; if (m) draw(); else flip(cur[0], cur[1]); });
    cv.addEventListener('blur', function () { cur = null; draw(); });
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(draw, 120); });
    load(); mark(); say(); if (!rules) out.textContent = T.p[pat][1] + ' ' + T.tap;
  }

  var boxes = d.querySelectorAll('.lab[data-lab]'); if (!boxes.length) return;
  var me = d.querySelector('script[src*="assets/lab.js"]'), base = new URL('lab/', me.src).href, D = JSON.parse((d.getElementById('lab-data') || {}).textContent || 'null');
  [].forEach.call(boxes, function (b) {
    var cfg = JSON.parse(b.getAttribute('data-lab')), box = b.querySelector('.lab-in'); box.textContent = '';
    ({ garden: garden, reach: reach, count: count, domino: domino, life: life })[cfg.type](box, cfg, D, base);
  });
})();
