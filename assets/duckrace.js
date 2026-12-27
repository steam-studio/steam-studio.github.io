/* Duck race name picker (27/12/2026), a playable box for guides: {"type": "ducks"} in pages.lab_html().
   The finishing order is drawn first with the browser's crypto generator (every order is equally likely), then the race is
   played so that it ends in that order. Names stay in the page. Plain logic (parse, draw, plan, pos) is checked by test_duckrace.js. */
(function () {
  'use strict';
  var MAX = 40, LEN = 22;

  function parse(s) {       /* one name per line, or commas; spaces trimmed, empty ones dropped; the same name twice = two ducks */
    var a = s.split(/\n/), o = []; if (a.filter(function (x) { return x.trim(); }).length < 2) a = s.split(/[\n,;、，]/);
    a.forEach(function (x) { x = x.replace(/\s+/g, ' ').trim(); if (x) o.push(Array.from(x).slice(0, LEN).join('')); });
    return { names: o.slice(0, MAX), cut: Math.max(0, o.length - MAX) };
  }
  function below(n, src) {  /* a whole number 0..n-1 without modulo bias */
    var lim = Math.floor(4294967296 / n) * n, v; do { v = src(); } while (v >= lim); return v % n;
  }
  function draw(n, src) {   /* Fisher-Yates: order[place] = duck */
    var a = [], i, j, t; for (i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) { j = below(i + 1, src); t = a[i]; a[i] = a[j]; a[j] = t; } return a;
  }
  function plan(order, rnd) {   /* finish time and swim style of each duck */
    var n = order.length, gap = Math.min(0.42, 5 / n), t = 9.5, p = [];
    order.forEach(function (d, k) {
      p[d] = { T: t, a: 0.03 + rnd() * 0.022, b: 0.016 + rnd() * 0.012, u: rnd() * 6.28, v: rnd() * 6.28 };
      t += gap * (k === n - 2 ? 1.6 : 0.6 + rnd() * 0.8);
    }); return p;
  }
  function pos(q, t) {          /* 0 = start, 1 = finish line; ducks trade places on the way, the finish times hold */
    var p = t / q.T; if (p <= 0) return 0; if (p >= 1) return 1 + (1 - Math.exp(-(t - q.T) * 1.1)) * 0.05;
    var e = Math.sin(Math.PI * p); return p + e * (q.a * Math.sin(p * 9 + q.u) + q.b * Math.sin(p * 19 + q.v)) * 0.95;
  }
  if (typeof module !== 'undefined') { module.exports = { parse: parse, below: below, draw: draw, plan: plan, pos: pos, MAX: MAX }; return; }

  var d = document, lang = d.documentElement.lang.slice(0, 2), calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var TX = {
    en: { names: 'Names, one per line (2 to 40)', def: 'Emma\nNoah\nIvy\nRavi\nLena\nMateo\nSara\nJune', go: 'Start the race', again: 'Race again', first: 'Find the winner', last: 'Find who is last', out: 'Take {n} off the list', copy: 'Copy the order', copied: 'Copied',
      n: '{n} ducks', few: 'Type at least 2 names.', cut: 'Only the first 40 names race here.', hint: 'Type or paste your names, then start.', run: 'They are off!', w: '{n} wins!', l: '{n} comes last!', ord: 'Finishing order', cv: 'Duck race on a river. The result is written below the picture.', stop: 'Skip to the result' },
    es: { names: 'Nombres, uno por línea (de 2 a 40)', def: 'Valentina\nMateo\nCamila\nDiego\nLucía\nAndrés\nSofía\nJavier', go: 'Empezar la carrera', again: 'Otra carrera', first: 'Buscar al ganador', last: 'Buscar al último', out: 'Quitar a {n} de la lista', copy: 'Copiar el orden', copied: 'Copiado',
      n: '{n} patos', few: 'Escribe al menos 2 nombres.', cut: 'Aquí solo corren los primeros 40 nombres.', hint: 'Escribe o pega los nombres y empieza.', run: '¡Salieron!', w: '¡Gana {n}!', l: '¡{n} llega en último lugar!', ord: 'Orden de llegada', cv: 'Carrera de patos en un río. El resultado aparece escrito debajo.', stop: 'Ver el resultado ya' },
    pt: { names: 'Nomes, um por linha (de 2 a 40)', def: 'Ana\nPedro\nJúlia\nLucas\nBeatriz\nRafael\nLarissa\nTiago', go: 'Começar a corrida', again: 'Correr de novo', first: 'Achar o vencedor', last: 'Achar o último', out: 'Tirar {n} da lista', copy: 'Copiar a ordem', copied: 'Copiado',
      n: '{n} patos', few: 'Digite pelo menos 2 nomes.', cut: 'Aqui correm só os 40 primeiros nomes.', hint: 'Digite ou cole os nomes e comece.', run: 'Largaram!', w: '{n} venceu!', l: '{n} chegou em último!', ord: 'Ordem de chegada', cv: 'Corrida de patos em um rio. O resultado aparece escrito abaixo.', stop: 'Ver o resultado agora' },
    id: { names: 'Nama, satu per baris (2 sampai 40)', def: 'Ayu\nBudi\nCitra\nDimas\nEka\nFajar\nGita\nHadi', go: 'Mulai balapan', again: 'Balapan lagi', first: 'Cari pemenang', last: 'Cari yang terakhir', out: 'Keluarkan {n} dari daftar', copy: 'Salin urutan', copied: 'Tersalin',
      n: '{n} bebek', few: 'Tulis minimal 2 nama.', cut: 'Di sini hanya 40 nama pertama yang ikut.', hint: 'Tulis atau tempel nama, lalu mulai.', run: 'Mulai!', w: '{n} menang!', l: '{n} paling akhir!', ord: 'Urutan finis', cv: 'Balap bebek di sungai. Hasilnya tertulis di bawah gambar.', stop: 'Langsung ke hasil' }
  };
  function el(t, c, p, x) { var e = d.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function btn(p, x, c, fn) { var b = el('button', 'lab-b' + (c ? ' ' + c : ''), p, x); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function say(s, n) { return s.split('{n}').join(n); }
  function rand32() { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0]; }

  function ducks(box, base) {
    var T = TX[lang] || TX.en, W = 960, H = 620, TOP = 150, BOT = 40, COURSE = 3000, X0 = 150;
    var cv = el('canvas', 'dr-cv', box), g = cv.getContext('2d'), side = el('div', 'dr-sd', box), id = 'dr-n';
    var left = el('div', 'dr-b', side), right = el('div', 'dr-b', side), lb = el('label', 'dr-l', left, T.names), ta = el('textarea', 'dr-t', left), cnt = el('p', 'lab-n', left), goal = el('div', 'lab-bs dr-g', right), bar = el('div', 'lab-bs', right), res = el('div', 'dr-r'), out = el('p', 'lab-o', res), more = el('div', 'lab-bs', res), ol = el('ol', 'dr-o', res);
    right.appendChild(res); cv.width = W; cv.height = H; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', T.cv); lb.htmlFor = ta.id = id; ta.rows = 6; ta.value = T.def; ta.spellcheck = false; ta.setAttribute('autocomplete', 'off'); out.setAttribute('aria-live', 'polite');
    var last = false, names = [], order = [], P = [], t = 0, on = false, cam = 0, prev = 0, img = [], imgs = 0, conf = [], won = 0, clock = 0, seen = true, drops = [], raf = 0;
    var g1 = btn(goal, T.first, '', function () { set(false); }), g2 = btn(goal, T.last, '', function () { set(true); });
    var go = btn(bar, T.go, 'go', function () { if (on) finish(); else start(); });
    var rm = btn(more, '', 'alt', function () { var k = who(), l = names.slice(); l.splice(k, 1); ta.value = l.join('\n'); order = []; idle(); start(); }), cp = btn(more, T.copy, '', copy);
    for (var i = 0; i < 8; i++) (function (i) { var m = img[i] = new Image(); m.onload = function () { imgs++; wake(); }; m.src = base + 'ducks/d' + i + '.webp'; })(i);
    function who() { return last ? order[order.length - 1] : order[0]; }
    function set(v) { last = v; [g1, g2].forEach(function (b, k) { b.classList.toggle('on', !!k === v); b.setAttribute('aria-pressed', !!k === v); }); if (order.length && !on) show(); wake(); }
    function idle() {
      var q = parse(ta.value); names = q.names; order = []; t = 0; cam = 0; ol.textContent = ''; more.hidden = true; cnt.textContent = names.length < 2 ? T.few : say(T.n, names.length) + (q.cut ? '. ' + T.cut : ''); out.textContent = T.hint; go.disabled = names.length < 2; go.textContent = T.go;
      P = plan(names.map(function (_, k) { return k; }), Math.random); wake();
    }
    function start() {
      if (names.length < 2) return; order = draw(names.length, rand32); P = plan(order, Math.random); t = 0; cam = 0; drops = []; on = true; ta.disabled = g1.disabled = g2.disabled = true; more.hidden = true; ol.textContent = ''; out.textContent = T.run; go.textContent = T.stop;
      if (window.siteHit) window.siteHit('lab-ducks'); if (calm) finish(); else { seen = true; cv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); wake(); }
    }
    function end() { return P[order[order.length - 1]].T; }
    function finish() { t = Math.max(t, end() + 1.2); done(); }
    function done() { on = false; won = clock; conf = []; for (var i = 0; i < 70; i++) conf.push({ x: Math.random() * W, y: -Math.random() * H, v: 90 + Math.random() * 130, c: ['#ff5d8f', '#ffd84d', '#fff', '#7ee08a', '#b99bff'][i % 5], r: Math.random() * 6 }); ta.disabled = g1.disabled = g2.disabled = false; go.textContent = T.again; show(); wake(); }
    function show() {
      out.textContent = say(last ? T.l : T.w, names[who()]); more.hidden = false; rm.textContent = say(T.out, names[who()]); rm.hidden = names.length < 3; cp.textContent = T.copy; ol.textContent = ''; ol.setAttribute('aria-label', T.ord);
      order.forEach(function (k) { el('li', k === who() ? 'on' : '', ol, names[k]); });
    }
    function copy() { var s = order.map(function (k, i) { return (i + 1) + '. ' + names[k]; }).join('\n'); if (navigator.clipboard) navigator.clipboard.writeText(s).then(function () { cp.textContent = T.copied; }, function () { }); }

    function wake() { if (!raf) { prev = 0; raf = requestAnimationFrame(frame); } }
    function frame(now) {
      var dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0; prev = now; clock += dt; if (on) { t += dt; if (t > end() + 0.9) done(); } paint(dt);
      raf = (on || (seen && !calm)) ? requestAnimationFrame(frame) : 0;
    }
    function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function paint(dt) {
      var n = names.length, xs = [], lead = 0, tail = 9, i, k, x, y, s, m; for (i = 0; i < n; i++) { xs[i] = P[i] ? pos(P[i], on || order.length ? t : 0) : 0; lead = Math.max(lead, xs[i]); tail = Math.min(tail, xs[i]); }
      var focus = last && lead > 0.97 ? Math.max(tail, 0.8) : lead, want = Math.max(0, Math.min(COURSE - W + 330, focus * COURSE - W * 0.6)); cam += (want - cam) * Math.min(1, dt * 3.2 || 1);
      /* far bank, trees, water */
      var q = g.createLinearGradient(0, 0, 0, TOP); q.addColorStop(0, '#bfe9ff'); q.addColorStop(1, '#eafaf0'); g.fillStyle = q; g.fillRect(0, 0, W, TOP);
      g.fillStyle = '#a9dcae'; g.beginPath(); g.moveTo(0, TOP); for (x = 0; x <= W; x += 24) g.lineTo(x, 92 - 26 * Math.sin((x + cam * 0.18) / 170) - 10 * Math.sin((x + cam * 0.18) / 61)); g.lineTo(W, TOP); g.fill();
      g.fillStyle = '#7ccb6e'; g.fillRect(0, 112, W, TOP - 112);
      for (k = Math.floor((cam * 0.6 - 80) / 150); k < (cam * 0.6 + W) / 150 + 1; k++) { x = k * 150 - cam * 0.6 + (k * 53 % 60); s = 24 + (k * 37 % 16 + 16) % 16; g.fillStyle = '#8a5a3a'; g.fillRect(x - 4, 92, 8, 36); g.fillStyle = ['#ff9ec7', '#58b85f', '#ffb657', '#6cc76b'][(k % 4 + 4) % 4]; [[0, 84, 1], [-0.7, 94, 0.66], [0.7, 94, 0.66]].forEach(function (c) { g.beginPath(); g.arc(x + s * c[0], c[1], s * c[2], 0, 7); g.fill(); }); }
      g.fillStyle = '#f7dd9a'; g.fillRect(0, 128, W, 22); q = g.createLinearGradient(0, TOP, 0, H); q.addColorStop(0, '#5fd0f2'); q.addColorStop(1, '#1d95dc'); g.fillStyle = q; g.fillRect(0, TOP, W, H - TOP);
      g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 4; g.lineCap = 'round';
      for (k = 0; k < 34; k++) { y = TOP + 18 + (k * 97 % (H - TOP - 30)); s = 0.7 + (y - TOP) / (H - TOP) * 0.5; x = ((k * 331 - cam * s - clock * 22) % (W + 160) + W + 160) % (W + 160) - 80; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14 * s, y - 8 * s, x + 28 * s, y); g.quadraticCurveTo(x + 42 * s, y + 8 * s, x + 56 * s, y); g.stroke(); }
      if (order.length && !on) { podium(dt); return; }
      /* start and finish */
      line(X0 + 60 - cam, 'rgba(255,255,255,.75)', false); line(X0 + COURSE - cam, '', true);
      var h = H - TOP - BOT, gap = h / Math.max(n, 1), size = Math.max(54, Math.min(112, 60 + gap * 0.75)), px = size * 0.34;
      for (i = 0; i < n; i++) {
        y = TOP + 26 + gap * (i + 0.5); x = X0 + xs[i] * COURSE - cam; if (x < -200 || x > W + 200) continue; m = img[i % 8]; var bob = Math.sin(clock * 5 + i * 1.9) * 3, moving = on && xs[i] < 1.0;
        g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - size * 0.42, y + size * 0.3, size * (moving ? 0.8 : 0.5), size * 0.13, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(8,70,130,.25)'; g.beginPath(); g.ellipse(x - size * 0.45, y + size * 0.36, size * 0.42, size * 0.09, 0, 0, 7); g.fill();
        if (m && m.complete && m.naturalWidth) { g.save(); g.translate(x - size * 0.45, y + bob); g.rotate(moving ? Math.sin(clock * 9 + i) * 0.05 : 0); g.drawImage(m, -size * 0.55, -size * 0.56, size * 1.1, size * 1.1 * m.naturalHeight / m.naturalWidth); g.restore(); }
        if (moving && dt && Math.random() < 0.18) drops.push({ x: x + cam - size * 0.95, y: y + size * 0.25, a: 1, r: 3 + Math.random() * 4, vy: -40 - Math.random() * 50 });
      }
      drops = drops.filter(function (o) { o.a -= dt * 1.8; o.vy += dt * 180; o.y += o.vy * dt; o.x -= 30 * dt; if (o.a <= 0) return false; g.fillStyle = 'rgba(255,255,255,' + o.a + ')'; g.beginPath(); g.arc(o.x - cam, o.y, o.r, 0, 7); g.fill(); return true; });
      /* names on top, so no duck hides them; leaders last */
      var ix = xs.map(function (_, i) { return i; }).sort(function (a, b) { return xs[a] - xs[b]; }), star = order.length && !on ? who() : ix[ix.length - 1], few = n <= 14; g.textBaseline = 'middle'; g.textAlign = 'left';
      ix.forEach(function (i, r) {
        if (!few && i !== star && r < n - 5) return; y = TOP + 26 + gap * (i + 0.5); x = X0 + xs[i] * COURSE - cam; if (x < -40 || x > W + 60) return; var big = i === star && (on || order.length); px = big ? 27 : Math.max(17, Math.min(23, 13 + gap * 0.22)); g.font = '800 ' + px + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
        var w = g.measureText(names[i]).width + px * 1.1, hh = px * 1.6, bx = Math.min(x + 14, W - w - 8); g.fillStyle = big ? '#ffd84d' : 'rgba(255,255,255,.94)'; g.strokeStyle = 'rgba(20,40,80,.55)'; g.lineWidth = big ? 3 : 1.5; rr(bx, y - hh / 2 - 6, w, hh, hh / 2); g.fill(); g.stroke(); g.fillStyle = '#16233f'; g.fillText(names[i], bx + px * 0.55, y - 5);
      });
      /* progress strip */
      if (on) { g.fillStyle = 'rgba(255,255,255,.55)'; rr(30, H - 26, W - 60, 10, 5); g.fill(); g.fillStyle = '#ffd84d'; rr(30, H - 26, Math.max(12, (W - 60) * Math.min(1, lead)), 10, 5); g.fill(); }
    }
    function podium(dt) {      /* the picked duck, big, with its neighbours in the order */
      var n = order.length, k = who(), pop = calm ? 1 : Math.min(1, (clock - won) * 2.6), s = 300 * (1 + Math.sin(pop * Math.PI) * 0.18) * pop, side = last ? [order[n - 2], order[n - 3]] : [order[1], order[2]];
      g.fillStyle = 'rgba(255,255,255,.16)'; for (var a = 0; a < 12; a++) { var q = a * Math.PI / 6 + (calm ? 0 : clock * 0.15); g.beginPath(); g.moveTo(W / 2, 400); g.arc(W / 2, 400, 620, q, q + 0.26); g.fill(); }
      [[side[0], 190], [side[1], W - 190]].forEach(function (z, i) { if (z[0] === undefined) return; duck(z[0], z[1], 462 + Math.sin(clock * 2.4 + i) * 4, 165); tag((last ? n - 1 - i : i + 2) + '. ' + names[z[0]], z[1], 566, 26, false); });
      duck(k, W / 2, 400 + Math.sin(clock * 2) * 6, Math.max(1, s)); tag((last ? n : 1) + '. ' + names[k], W / 2, 212, 50, true);
      if (!calm && !last) conf.forEach(function (o) { o.y += o.v * dt; o.r += dt * 4; if (o.y > H + 20) o.y = -20; g.save(); g.translate(o.x + Math.sin(o.r) * 14, o.y); g.rotate(o.r); g.fillStyle = o.c; g.fillRect(-7, -4, 14, 8); g.restore(); });
    }
    function duck(i, x, y, s) { var m = img[i % 8]; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - s * 0.04, y + s * 0.38, s * 0.52, s * 0.1, 0, 0, 7); g.fill(); if (m.complete && m.naturalWidth) g.drawImage(m, x - s / 2, y - s / 2, s, s * m.naturalHeight / m.naturalWidth); }
    function tag(t, x, y, px, big) {
      do { g.font = '800 ' + px + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; } while (g.measureText(t).width > (big ? 760 : 270) && --px > 12);
      var w = g.measureText(t).width + px * 1.2, h = px * 1.6; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = big ? '#ffd84d' : '#fff'; g.strokeStyle = '#16233f'; g.lineWidth = big ? 5 : 2.5; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.stroke(); g.fillStyle = '#16233f'; g.fillText(t, x, y + 2);
    }
    function line(x, c, chk) {
      if (x < -60 || x > W + 60) return; if (!chk) { g.fillStyle = c; g.fillRect(x, TOP, 8, H - TOP); return; }
      for (var r = 0; r * 22 < H - TOP; r++) for (var k = 0; k < 2; k++) { g.fillStyle = (r + k) % 2 ? '#fff' : '#1c2333'; g.fillRect(x + k * 22, TOP + r * 22, 22, 22); }
    }
    ta.addEventListener('input', idle); if (window.IntersectionObserver) new IntersectionObserver(function (q) { seen = q[0].isIntersecting; if (seen) wake(); }, { threshold: 0.1 }).observe(cv);
    set(false); idle();
  }

  var me = d.querySelector('script[src*="assets/duckrace.js"]'), base = new URL('lab/', me.src).href;
  [].forEach.call(d.querySelectorAll('.lab[data-lab]'), function (b) {
    if (JSON.parse(b.getAttribute('data-lab')).type !== 'ducks') return; var box = b.querySelector('.lab-in'); box.textContent = ''; ducks(box, base);
  });
})();
