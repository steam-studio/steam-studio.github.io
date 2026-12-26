/* Playable boxes near the top of a guide (26/12/2026). Markup: pages.lab_html(); types:
   marbles = one round of the ring game with the numbers of ban-bi/scripts/data.gd + game.gd (radius, mass, damping, power, points, combo)
   duel    = three chess positions; the right capture plays the real Chess 7D duel (assets/lab/duel, made by duel_clips.sh)
   Ring and Chess are plain logic, checked by test_labplay.js. */
(function () {
  'use strict';

  /* ---------- marbles: physics ---------- */
  var W = 720, H = 880, CX = 360, CY = 330, RR = 225, LINE = 800, DAMP = 1.55, POWER = 1650, SHOTS = 6;
  var KIND = { g: { r: 25, m: 1, p: 10 }, s: { r: 28, m: 3.2, p: 30 }, y: { r: 23, m: 0.9, p: 20 } }, VE = ['a00', 'a01', 'a02', 'a03', 'a04', 'a05', 'a07', 'a09'];
  function Ring(rnd) {
    rnd = rnd || Math.random; this.shots = SHOTS; this.pts = 0; this.out = 0; this.balls = []; this.total = 0;
    var list = 'yssggggggggg'.split(''), i, t, k, a, d, x, y, ok, self = this;
    for (i = 0; i < list.length; i++) {
      k = KIND[list[i]];
      for (t = 0; t < 400; t++) {
        a = rnd() * Math.PI * 2; d = Math.sqrt(rnd()) * RR * 0.72; x = CX + Math.cos(a) * d; y = CY + Math.sin(a) * d;
        ok = self.balls.every(function (b) { return Math.hypot(b.x - x, b.y - y) > b.r + k.r + 3 + 16 * (1 - t / 400); }); if (ok) break;
      }
      this.balls.push({ k: list[i], x: x, y: y, vx: 0, vy: 0, r: k.r, m: k.m, rot: rnd() * 6, tex: list[i] === 's' ? 'b00' : list[i] === 'y' ? 'b01' : VE[i % VE.length] });
    }
    this.cue = { cue: true, x: CX, y: LINE, vx: 0, vy: 0, r: 28, m: 1.6, rot: 0, tex: 'a08' };
  }
  Ring.prototype.all = function () { return this.balls.concat([this.cue]); };
  Ring.prototype.shoot = function (ang, pw) { this.shots--; this.cue.vx = Math.cos(ang) * POWER * pw; this.cue.vy = Math.sin(ang) * POWER * pw; };
  Ring.prototype.step = function (dt, hit) {
    var a = this.all(), i, j, p, q, dx, dy, d, n, v, f = Math.max(0, 1 - DAMP * dt), top = 0;
    for (i = 0; i < a.length; i++) {
      p = a[i]; p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += (p.vx + p.vy) * dt / p.r * 0.5;
      if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.6; } if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx) * 0.6; }
      if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) * 0.6; } if (p.y > H - p.r) { p.y = H - p.r; p.vy = -Math.abs(p.vy) * 0.6; }
    }
    for (i = 0; i < a.length; i++) for (j = i + 1; j < a.length; j++) {
      p = a[i]; q = a[j]; dx = q.x - p.x; dy = q.y - p.y; d = Math.hypot(dx, dy) || 0.01; n = p.r + q.r - d;
      if (n <= 0) continue; dx /= d; dy /= d; v = (p.vx - q.vx) * dx + (p.vy - q.vy) * dy;
      p.x -= dx * n * q.m / (p.m + q.m); p.y -= dy * n * q.m / (p.m + q.m); q.x += dx * n * p.m / (p.m + q.m); q.y += dy * n * p.m / (p.m + q.m);
      if (v <= 0) continue; v = 1.92 * v / (1 / p.m + 1 / q.m); p.vx -= v * dx / p.m; p.vy -= v * dy / p.m; q.vx += v * dx / q.m; q.vy += v * dy / q.m;
      if (hit) hit(p.x + dx * p.r, p.y + dy * p.r, v);
    }
    for (i = 0; i < a.length; i++) top = Math.max(top, Math.hypot(a[i].vx, a[i].vy));
    return top < 9;       /* true = everything lies still */
  };
  /* after a shot: marbles outside the chalk count, 2+ in one shot multiply; a shooter inside the ring costs a shot */
  Ring.prototype.settle = function () {
    var got = this.balls.filter(function (b) { return Math.hypot(b.x - CX, b.y - CY) > RR; }), s = 0, c = this.cue;
    this.all().forEach(function (b) { b.vx = b.vy = 0; });
    got.forEach(function (b) { s += KIND[b.k].p; }); var mul = got.length > 1 ? 1 + 0.25 * (got.length - 1) : 1; s = Math.round(s * mul);
    this.balls = this.balls.filter(function (b) { return got.indexOf(b) < 0; }); this.pts += s; this.out += got.length;
    var foul = Math.hypot(c.x - CX, c.y - CY) < RR; if (foul) { this.shots = Math.max(0, this.shots - 1); c.x = CX; c.y = LINE; }
    return { got: got, pts: s, mul: mul, foul: foul, end: !this.shots || !this.balls.length };
  };

  /* ---------- chess: legal moves (no castling, en passant or promotion: none can arise in these positions) ---------- */
  function Chess(fen) { var b = this.b = []; fen.split(' ')[0].split('/').forEach(function (r) { r.split('').forEach(function (c) { if (c > '0' && c < '9') for (var i = 0; i < +c; i++) b.push(''); else b.push(c); }); }); }
  Chess.at = function (s) { return (8 - +s[1]) * 8 + s.charCodeAt(0) - 97; };
  Chess.sq = function (i) { return String.fromCharCode(97 + i % 8) + (8 - (i >> 3)); };
  Chess.white = function (p) { return p !== '' && p === p.toUpperCase(); };
  Chess.prototype.reach = function (i, hits) {     /* pseudo-legal targets of the piece on i; hits = attacked squares only */
    var b = this.b, p = b[i], w = Chess.white(p), t = p.toLowerCase(), o = [], x = i % 8, y = i >> 3;
    function go(dx, dy, far, only) {      /* only: 1 = must capture, 2 = must be empty */
      for (var n = 1; n <= far; n++) { var X = x + dx * n, Y = y + dy * n, q; if (X < 0 || Y < 0 || X > 7 || Y > 7) return; q = b[Y * 8 + X];
        if (q ? only !== 2 && (hits || Chess.white(q) !== w) : only !== 1 || hits) o.push(Y * 8 + X); if (q) return; }
    }
    var D = [[1, 1], [1, -1], [-1, 1], [-1, -1]], S = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (t === 'p') { var f = w ? -1 : 1; if (!hits) go(0, f, y === (w ? 6 : 1) ? 2 : 1, 2); go(1, f, 1, 1); go(-1, f, 1, 1); }
    else if (t === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(function (v) { go(v[0], v[1], 1); });
    else (t === 'b' ? D : t === 'r' ? S : D.concat(S)).forEach(function (v) { go(v[0], v[1], t === 'k' ? 1 : 8); });
    return o;
  };
  Chess.prototype.check = function (w) { var k = this.b.indexOf(w ? 'K' : 'k'), s = this; return s.b.some(function (p, i) { return p && Chess.white(p) !== w && s.reach(i, true).indexOf(k) >= 0; }); };
  Chess.prototype.move = function (a, z) { var c = new Chess(''); c.b = this.b.slice(); c.b[z] = c.b[a]; c.b[a] = ''; return c; };
  Chess.prototype.legal = function (a) { var s = this, w = Chess.white(s.b[a]); return s.b[a] ? s.reach(a).filter(function (z) { return !s.move(a, z).check(w); }) : []; };
  Chess.prototype.mated = function (w) { var s = this; return s.check(w) && !s.b.some(function (p, i) { return p && Chess.white(p) === w && s.legal(i).length; }); };
  var POS = [
    { id: 'mate', foe: '#7b3fb0', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w', win: { h5f7: 'queen' } },
    { id: 'rook', foe: '#c08a12', fen: '5rk1/pp3ppp/8/3p4/3r4/2K5/PP3PPP/3R4 w', win: { d1d4: 'rook', c3d4: 'king' } },
    { id: 'ice', foe: '#2f86b8', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1N3/2B1P3/2N5/PPPP1PPP/R1BQ1RK1 b', pre: ['c5f2', 'bishop'], win: { f1f2: 'rook2' } }
  ];

  if (typeof module !== 'undefined') { module.exports = { Ring: Ring, Chess: Chess, POS: POS, RR: RR }; return; }

  /* ---------- page ---------- */
  var d = document, lang = d.documentElement.lang.slice(0, 2), calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var MT = {
    en: { pts: 'Points: {n}', left: 'Shots left: {n}', hint: 'Pull back from the shooter at the bottom, then let go.', none: 'Nothing left the ring. Pull further, or aim at the edge of the group.', got: '{n} out: +{p} points.', combo: '{n} out in one shot, ×{m}: +{p} points!', foul: 'Your shooter stopped inside the ring: one more shot lost.', end: 'Round over: {p} points, {n} of 12 marbles out.', all: 'Ring cleared! {p} points.', again: 'New round', aim: 'Marbles board. Left and right arrows aim, up and down set the power, Enter shoots.' },
    vi: { pts: 'Điểm: {n}', left: 'Còn {n} lượt', hint: 'Kéo lùi viên bi cái ở dưới, rồi thả tay.', none: 'Chưa viên nào ra khỏi vòng. Kéo xa hơn, hoặc ngắm vào rìa đám bi.', got: 'Ra {n} viên: +{p} điểm.', combo: 'Một cú ra {n} viên, ×{m}: +{p} điểm!', foul: 'Bi cái dừng trong vòng: mất thêm một lượt.', end: 'Hết lượt: {p} điểm, ra {n} trong 12 viên.', all: 'Sạch vòng! {p} điểm.', again: 'Ván mới', aim: 'Sân bắn bi. Phím trái phải để ngắm, lên xuống để chỉnh lực, Enter để búng.' },
    es: { pts: 'Puntos: {n}', left: 'Tiros: {n}', hint: 'Tira hacia atrás de la canica de abajo y suelta.', none: 'No salió ninguna. Tira más atrás o apunta al borde del grupo.', got: 'Fuera {n}: +{p} puntos.', combo: '¡{n} fuera de un tiro, ×{m}: +{p} puntos!', foul: 'Tu canica se paró dentro del círculo: pierdes otro tiro.', end: 'Fin de la ronda: {p} puntos, {n} de 12 canicas fuera.', all: '¡Círculo vacío! {p} puntos.', again: 'Otra ronda', aim: 'Tablero de canicas. Flechas izquierda y derecha para apuntar, arriba y abajo para la fuerza, Intro para tirar.' },
    pt: { pts: 'Pontos: {n}', left: 'Jogadas: {n}', hint: 'Puxe para trás a bolinha de baixo e solte.', none: 'Nenhuma saiu. Puxe mais ou mire na borda do grupo.', got: '{n} fora: +{p} pontos.', combo: '{n} fora de uma vez, ×{m}: +{p} pontos!', foul: 'Sua bolinha parou dentro do círculo: menos uma jogada.', end: 'Fim da rodada: {p} pontos, {n} de 12 bolinhas fora.', all: 'Círculo limpo! {p} pontos.', again: 'Nova rodada', aim: 'Tabuleiro de bolinhas de gude. Setas esquerda e direita miram, cima e baixo ajustam a força, Enter lança.' },
    id: { pts: 'Poin: {n}', left: 'Sisa sentilan: {n}', hint: 'Tarik penembak di bawah ke belakang, lalu lepas.', none: 'Belum ada yang keluar. Tarik lebih jauh, atau bidik tepi kelompoknya.', got: '{n} keluar: +{p} poin.', combo: '{n} keluar sekali sentil, ×{m}: +{p} poin!', foul: 'Penembakmu berhenti di dalam lingkaran: hilang satu sentilan lagi.', end: 'Ronde selesai: {p} poin, {n} dari 12 kelereng keluar.', all: 'Lingkaran bersih! {p} poin.', again: 'Ronde baru', aim: 'Papan kelereng. Panah kiri dan kanan membidik, atas dan bawah mengatur tenaga, Enter menyentil.' },
    ja: { pts: '得点：{n}', left: '残り{n}回', hint: '下の玉を後ろに引いて、指を離します。', none: '輪の外に出た玉はありません。もっと引くか、群れの端を狙ってみましょう。', got: '{n}個出た：+{p}点', combo: '1回で{n}個、×{m}：+{p}点！', foul: '自分の玉が輪の中で停止：さらに1回分を失います。', end: '終了：{p}点、12個中{n}個を出しました。', all: '全部出しました！{p}点', again: 'もう一度', aim: 'ビー玉の盤面。左右キーで狙い、上下キーで強さ、Enterで弾きます。' },
    ko: { pts: '점수: {n}', left: '남은 횟수: {n}', hint: '아래 구슬을 뒤로 당겼다가 놓으세요.', none: '나간 구슬이 없어요. 더 세게 당기거나 무리의 가장자리를 노려 보세요.', got: '{n}개 아웃: +{p}점', combo: '한 번에 {n}개, ×{m}: +{p}점!', foul: '내 구슬이 원 안에 멈췄어요: 한 번을 더 잃습니다.', end: '끝: {p}점, 12개 중 {n}개를 내보냈어요.', all: '원을 비웠어요! {p}점', again: '새 판', aim: '구슬치기 판. 좌우 화살표로 조준, 위아래로 세기 조절, Enter로 튕깁니다.' },
    de: { pts: 'Punkte: {n}', left: 'Schüsse: {n}', hint: 'Zieh die untere Murmel zurück und lass los.', none: 'Keine ist raus. Zieh weiter zurück oder ziel auf den Rand der Gruppe.', got: '{n} raus: +{p} Punkte.', combo: '{n} mit einem Schuss, ×{m}: +{p} Punkte!', foul: 'Deine Murmel blieb im Kreis liegen: ein Schuss weniger.', end: 'Runde vorbei: {p} Punkte, {n} von 12 Murmeln raus.', all: 'Kreis leer! {p} Punkte.', again: 'Neue Runde', aim: 'Murmelfeld. Pfeile links und rechts zielen, hoch und runter regeln die Kraft, Enter schießt.' },
    fr: { pts: 'Points : {n}', left: 'Tirs : {n}', hint: 'Tirez la bille du bas vers l’arrière, puis lâchez.', none: 'Aucune bille sortie. Tirez plus loin ou visez le bord du groupe.', got: '{n} sortie(s) : +{p} points.', combo: '{n} sorties d’un coup, ×{m} : +{p} points !', foul: 'Votre bille s’est arrêtée dans le cercle : un tir de moins.', end: 'Partie finie : {p} points, {n} billes sorties sur 12.', all: 'Cercle vidé ! {p} points.', again: 'Nouvelle partie', aim: 'Terrain de billes. Flèches gauche et droite pour viser, haut et bas pour la force, Entrée pour tirer.' }
  };
  var DT = {
    en: { tabs: ['1. Mate in one', '2. Win a rook', '3. Strike back'], pn: { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }, you: 'yours', foe: 'enemy', skip: 'Skip', re: 'Watch the duel again', back: 'Reset the board', bad: 'That piece has no legal move here. Try another one.',
      mate: ['You are blue. One capture ends the game: tap a piece, then a marked square.', 'Legal, but not mate. Which square near the king do two of your pieces attack?', 'Queen takes f7, checkmate. The bishop on c4 guards her, so the king cannot take back.'],
      rook: ['The gold rook on d4 is unprotected. Two of your pieces can take it, and each fights its own duel.', 'Legal, but it leaves the rook standing. Look at d4.', 'Rook takes rook.', 'King takes rook. Yes, even the king fights.', 'Now reset and take it with the other piece.', 'You have seen both duels.'],
      ice: ['Press the button: the enemy bishop captures first.', 'Legal, but there is a tidier answer. Take the bishop with the piece that keeps your king sheltered.', 'Rook takes bishop, and the king stays in his corner.', 'Bishop takes pawn on f2, check. Your turn to answer.', 'Let the bishop attack'] },
    es: { tabs: ['1. Mate en una', '2. Gana una torre', '3. Contraataca'], pn: { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' }, you: 'tuyo', foe: 'rival', skip: 'Saltar', re: 'Ver el duelo otra vez', back: 'Reiniciar el tablero', bad: 'Esa pieza no tiene jugadas legales aquí. Prueba otra.',
      mate: ['Llevas las azules. Una captura termina la partida: toca una pieza y luego una casilla marcada.', 'Es legal, pero no es mate. ¿Qué casilla junto al rey atacan dos de tus piezas?', 'Dama por f7, jaque mate. El alfil de c4 la protege, así que el rey no puede capturarla.'],
      rook: ['La torre dorada de d4 está indefensa. Dos de tus piezas pueden capturarla, cada una con su propio duelo.', 'Es legal, pero la torre sigue en pie. Mira d4.', 'Torre por torre.', 'El rey captura la torre. Sí, hasta el rey pelea.', 'Reinicia y captúrala con la otra pieza.', 'Ya has visto los dos duelos.'],
      ice: ['Pulsa el botón: el alfil rival captura primero.', 'Es legal, pero hay una respuesta más limpia. Captura el alfil con la pieza que deja al rey protegido.', 'Torre por alfil, y el rey sigue en su rincón.', 'Alfil por peón en f2, jaque. Te toca responder.', 'Que ataque el alfil'] },
    pt: { tabs: ['1. Mate em um', '2. Ganhe uma torre', '3. Contra-ataque'], pn: { k: 'rei', q: 'dama', r: 'torre', b: 'bispo', n: 'cavalo', p: 'peão' }, you: 'sua peça', foe: 'rival', skip: 'Pular', re: 'Ver o duelo de novo', back: 'Reiniciar o tabuleiro', bad: 'Essa peça não tem lance legal aqui. Tente outra.',
      mate: ['Você joga com as azuis. Uma captura encerra a partida: toque numa peça e depois numa casa marcada.', 'É legal, mas não é mate. Que casa perto do rei duas das suas peças atacam?', 'Dama captura em f7, xeque-mate. O bispo de c4 a protege, então o rei não pode capturar de volta.'],
      rook: ['A torre dourada em d4 está sem defesa. Duas peças suas podem capturá-la, cada uma com seu próprio duelo.', 'É legal, mas a torre continua de pé. Olhe para d4.', 'Torre captura torre.', 'O rei captura a torre. Sim, até o rei luta.', 'Reinicie e capture com a outra peça.', 'Você já viu os dois duelos.'],
      ice: ['Aperte o botão: o bispo rival captura primeiro.', 'É legal, mas há uma resposta mais segura. Capture o bispo com a peça que mantém o rei protegido.', 'Torre captura bispo, e o rei fica no seu canto.', 'Bispo captura o peão em f2, xeque. Sua vez de responder.', 'Deixar o bispo atacar'] },
    id: { tabs: ['1. Mat satu langkah', '2. Rebut benteng', '3. Serang balik'], pn: { k: 'raja', q: 'menteri', r: 'benteng', b: 'gajah', n: 'kuda', p: 'pion' }, you: 'milikmu', foe: 'lawan', skip: 'Lewati', re: 'Lihat duelnya lagi', back: 'Ulangi papan', bad: 'Buah itu tidak punya langkah sah di sini. Coba yang lain.',
      mate: ['Kamu pegang biru. Satu tangkapan mengakhiri permainan: ketuk satu buah, lalu petak bertanda.', 'Langkahnya sah, tapi belum mat. Petak mana di dekat raja yang diserang dua buahmu?', 'Menteri makan f7, skakmat. Gajah di c4 menjaganya, jadi raja tidak bisa membalas.'],
      rook: ['Benteng emas di d4 tidak dijaga. Dua buahmu bisa memakannya, dan masing-masing punya duel sendiri.', 'Langkahnya sah, tapi bentengnya masih berdiri. Lihat d4.', 'Benteng makan benteng.', 'Raja makan benteng. Ya, raja pun ikut bertarung.', 'Sekarang ulangi dan makan dengan buah yang satu lagi.', 'Kamu sudah melihat kedua duelnya.'],
      ice: ['Tekan tombolnya: gajah lawan menyerang lebih dulu.', 'Langkahnya sah, tapi ada jawaban yang lebih rapi. Makan gajah itu dengan buah yang membuat raja tetap terlindung.', 'Benteng makan gajah, dan raja tetap di sudutnya.', 'Gajah makan pion di f2, skak. Giliranmu membalas.', 'Biarkan gajah menyerang'] }
  };
  function el(t, c, p, x) { var e = d.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function btn(p, x, c, fn) { var b = el('button', 'lab-b' + (c ? ' ' + c : ''), p, x); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function num(m) { return lang === 'en' || lang === 'ja' || lang === 'ko' ? String(m) : String(m).replace('.', ','); }
  function note(n) { if (window.siteHit) window.siteHit('lab-' + n); }

  function marbles(box, base) {
    var T = MT[lang] || MT.en, cv = el('canvas', 'mb-cv', box), g = cv.getContext('2d'), side = el('div', 'mb-sd', box), st = el('p', 'lab-st', side), a1 = el('strong', '', st), a2 = el('strong', '', st);
    var out = el('p', 'lab-o', side), R, pull = null, moving = false, fx = [], imgs = {}, run = false, last = 0, acc = 0, still = 0, clock = 0, seen = false, played = false, key = { a: -Math.PI / 2, p: 0 };
    out.setAttribute('aria-live', 'polite'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', T.aim);
    btn(el('div', 'lab-bs', side), T.again, 'go', start);
    VE.concat(['b00', 'b01', 'a08', 'dirt']).forEach(function (n) { var m = imgs[n] = new Image(); m.onload = wake; m.src = base + 'marbles/' + n + '.webp'; });
    function start() { R = new Ring(); pull = null; moving = false; fx = []; key.p = 0; out.textContent = T.hint; stat(); wake(); }
    function stat() { a1.textContent = fill(T.pts, { n: R.pts }); a2.textContent = fill(T.left, { n: R.shots }); }
    function over() { return !R.shots || !R.balls.length; }
    function fire(ang, pw) { if (moving || over() || pw < 0.08) return; R.shoot(ang, Math.min(1, pw)); moving = true; played = true; still = 0; key.p = 0; stat(); note('marbles'); }
    function done() {
      var r = R.settle(), t = r.got.length > 1 ? fill(T.combo, { n: r.got.length, m: num(r.mul), p: r.pts }) : r.got.length ? fill(T.got, { n: 1, p: r.pts }) : T.none;
      moving = false; r.got.forEach(function (b) { fx.push({ x: b.x, y: b.y, t: 0, s: '+' + KIND[b.k].p, b: b }); }); if (r.foul) t = (r.got.length ? t + ' ' : '') + T.foul;
      if (r.end) t = R.balls.length ? fill(T.end, { p: R.pts, n: R.out }) : fill(T.all, { p: R.pts }); out.textContent = t; stat();
    }
    function busy() { return moving || pull || fx.length || (seen && !played && !calm); }
    function wake() { if (!run) { run = true; last = 0; requestAnimationFrame(frame); } }
    function frame(t) {
      var dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; clock += dt;
      if (moving) { acc += dt; while (acc > 0 && moving) { acc -= 1 / 240; if (R.step(1 / 240, spark)) { still += 1 / 240; if (still > 0.2) done(); } else still = 0; } }
      fx = fx.filter(function (f) { f.t += dt; return f.t < (f.s ? 1.1 : 0.3); }); draw(); if (busy()) requestAnimationFrame(frame); else run = false;
    }
    function spark(x, y, v) { if (v > 260 && fx.length < 24 && !calm) fx.push({ x: x, y: y, t: 0 }); }
    function ball(b, al, sc) {
      var m = imgs[b.tex], r = b.r * (sc || 1); g.globalAlpha = al === undefined ? 1 : al; g.fillStyle = 'rgba(60,30,8,.38)'; g.beginPath(); g.ellipse(b.x + 5, b.y + r * 0.42, r, r * 0.72, 0, 0, 7); g.fill();
      if (m && m.width) { g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.drawImage(m, -r, -r, 2 * r, 2 * r); g.restore(); } else { g.fillStyle = '#3f86c8'; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(b.x - r * 0.34, b.y - r * 0.42, r * 0.24, r * 0.14, -0.6, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    function aimline(ang, pw) {
      var c = R.cue, dx = Math.cos(ang), dy = Math.sin(ang), far = 900, i; R.balls.forEach(function (b) { var x = b.x - c.x, y = b.y - c.y, s = x * dx + y * dy, h = b.r + c.r, q = h * h - (x * x + y * y - s * s); if (s > 0 && q > 0) far = Math.min(far, s - Math.sqrt(q)); });
      g.fillStyle = '#fff'; for (i = 46; i < far; i += 26) { var X = c.x + dx * i, Y = c.y + dy * i; if (X < 8 || X > W - 8 || Y < 8) break; g.globalAlpha = 0.9; g.beginPath(); g.arc(X, Y, 5, 0, 7); g.fill(); }
      if (far < 900) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(c.x + dx * far, c.y + dy * far, c.r, 0, 7); g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = pw < 0.45 ? '#57d46b' : pw < 0.8 ? '#ffc53d' : '#ff5a3c'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(c.x, c.y, c.r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, pw)); g.stroke();
    }
    function draw() {
      var r = Math.min(2, window.devicePixelRatio || 1), px = cv.clientWidth || 340, k = px * r / W; if (cv.width !== Math.round(px * r)) { cv.width = Math.round(px * r); cv.height = Math.round(px * r * H / W); }
      g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#c98f55'; g.fillRect(0, 0, W, H); if (imgs.dirt.width) g.drawImage(imgs.dirt, 0, 0, H, H);
      g.strokeStyle = 'rgba(255,252,240,.92)'; g.lineWidth = 8; g.lineCap = 'butt'; g.setLineDash([26, 5]); g.beginPath(); g.arc(CX, CY, RR, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(50, LINE); g.lineTo(W - 50, LINE); g.stroke(); g.setLineDash([]);
      R.balls.forEach(function (b) { ball(b); }); var c = R.cue, q;
      if (!moving && !over()) {
        if (pull) aimline(pull.a, pull.p); else if (key.p) aimline(key.a, key.p);
        else if (!played) { q = calm ? 0.7 : Math.min(1, (clock % 2.4) / 1.3); if (q < 1 || calm) aimline(-Math.PI / 2, q * 0.8); g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#1d1a16'; g.lineWidth = 5; g.beginPath(); g.arc(c.x, c.y + 8 + q * 44, 17, 0, 7); g.fill(); g.stroke(); }
        else { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.beginPath(); g.arc(c.x, c.y, c.r + 9, 0, 7); g.stroke(); }
      }
      ball(c);
      fx.forEach(function (f) {
        if (!f.s) { g.strokeStyle = 'rgba(255,250,220,' + (1 - f.t / 0.3) + ')'; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, 8 + f.t * 90, 0, 7); g.stroke(); return; }
        ball(f.b, Math.max(0, 1 - f.t * 1.6), 1 + f.t * 0.5); g.globalAlpha = Math.min(1, 2.2 - f.t * 2); g.font = '900 46px ' + (getComputedStyle(d.body).fontFamily || 'sans-serif'); g.textAlign = 'center'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#3a1d08'; g.fillStyle = '#ffd84d';
        var X = Math.min(W - 50, Math.max(50, f.x)), Y = Math.max(60, f.y - 20 - f.t * 60); g.strokeText(f.s, X, Y); g.fillText(f.s, X, Y); g.globalAlpha = 1;
      });
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.width]; }
    function grab(e, near) { if (moving || over()) return false; var q = pos(e); if (near && Math.hypot(q[0] - R.cue.x, q[1] - R.cue.y) > 130) return false; pull = { x: q[0], y: q[1], a: -Math.PI / 2, p: 0 }; key.p = 0; wake(); return true; }
    function drag(e) { if (!pull) return; var q = pos(e), x = pull.x - q[0], y = pull.y - q[1]; pull.p = Math.min(1, Math.hypot(x, y) / 230); if (pull.p > 0.02) pull.a = Math.atan2(y, x); }
    function drop() { if (!pull) return; var q = pull; pull = null; fire(q.a, q.p); wake(); }
    /* touch: only a finger that starts near the shooter plays, anywhere else the page still scrolls */
    cv.addEventListener('touchstart', function (e) { if (e.touches.length === 1 && grab(e.touches[0], true)) e.preventDefault(); }, { passive: false });
    cv.addEventListener('touchmove', function (e) { if (pull) { e.preventDefault(); drag(e.touches[0]); } }, { passive: false });
    cv.addEventListener('touchend', drop); cv.addEventListener('touchcancel', function () { pull = null; wake(); });
    cv.addEventListener('mousedown', function (e) { if (!e.button && grab(e)) { e.preventDefault(); cv.focus({ preventScroll: true }); } });
    window.addEventListener('mousemove', drag); window.addEventListener('mouseup', drop);
    cv.addEventListener('keydown', function (e) {
      var k = e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].indexOf(k) < 0) return; e.preventDefault(); if (moving || over()) return; if (!key.p) key.p = 0.6;
      if (k === 'ArrowLeft') key.a -= 0.04; else if (k === 'ArrowRight') key.a += 0.04; else if (k === 'ArrowUp') key.p = Math.min(1, key.p + 0.05); else if (k === 'ArrowDown') key.p = Math.max(0.1, key.p - 0.05); else fire(key.a, key.p); wake();
    });
    window.addEventListener('resize', wake);
    if (window.IntersectionObserver) new IntersectionObserver(function (q) { seen = q[0].isIntersecting; if (seen) wake(); }, { threshold: 0.2 }).observe(cv); else seen = true;
    start();
  }

  function duel(box, base) {
    var T = DT[lang] || DT.en, G = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, cur = 0, B, sel = -1, ok = [], open = false, seen = {}, clip = '', c = [], i;
    var tabs = el('div', 'lab-bs lab-pk-t', box), wrap = el('div', 'du', box), b = el('div', 'lab-bd lab-ch', wrap), film = el('div', 'du-f', wrap), v = el('video', '', film), side = el('div', 'lab-sd', box), out = el('p', 'lab-o', side), bar = el('div', 'lab-bs', side);
    b.style.setProperty('--w', 8); out.setAttribute('aria-live', 'polite'); film.hidden = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none';
    var skip = btn(film, T.skip + ' ▸', 'du-s', function () { close(); }), tb = T.tabs.map(function (t, k) { return btn(tabs, t, '', function () { load(k); }); });
    var pre = btn(bar, T.ice[4], 'go', strike), again = btn(bar, T.re, 'go', function () { film_(clip); }), back = btn(bar, T.back, '', function () { load(cur); });
    for (i = 0; i < 64; i++) (function (i) { var q = el('button', 'lc ' + ((i + (i >> 3)) % 2 ? 'dk' : 'lt'), b); q.type = 'button'; q.addEventListener('click', function () { tap(i); }); c.push(q); })(i);
    function load(k) { if (!film.hidden) close(); var P = POS[k]; cur = k; B = new Chess(P.fen); sel = -1; ok = []; open = !P.pre; b.style.setProperty('--foe', P.foe); tb.forEach(function (t, j) { t.classList.toggle('on', j === k); t.setAttribute('aria-pressed', j === k); }); pre.hidden = !P.pre; again.hidden = true; back.hidden = true; out.textContent = T[P.id][0]; draw([]); if (P.pre && k) ready(P.pre[1]); }
    function draw(mark) {
      c.forEach(function (q, i) {
        var p = B.b[i], w = Chess.white(p), s = Chess.sq(i); q.textContent = ''; q.classList.toggle('sel', i === sel); q.classList.toggle('to', ok.indexOf(i) >= 0); q.classList.toggle('hit', ok.indexOf(i) >= 0 && !!p); q.classList.toggle('was', mark.indexOf(i) >= 0);
        if (p) el('span', 'pc ' + (w ? 'me' : 'foe'), q, G[p.toLowerCase()] + '\uFE0E').setAttribute('aria-hidden', 'true'); q.setAttribute('aria-label', s + (p ? ', ' + T.pn[p.toLowerCase()] + ', ' + (w ? T.you : T.foe) : ''));
      });
    }
    function ready(n) { if (v.dataset.n === n) return; v.poster = base + 'duel/' + n + '.webp'; v.src = base + 'duel/' + n + '.mp4'; v.dataset.n = n; v.preload = 'auto'; v.load(); }      /* loads on the first tap, not with the page */
    function film_(n, then) {
      film.hidden = false; film.after = then || null; ready(n); if (v.readyState && v.currentTime) v.currentTime = 0; v.controls = calm;
      if (!calm) { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); } skip.focus({ preventScroll: true });
    }
    function close() { var f = film.after; film.after = null; v.pause(); film.hidden = true; if (f) f(); }
    v.addEventListener('ended', function () { if (!film.hidden) setTimeout(function () { if (v.ended && !film.hidden) close(); }, 450); }); v.addEventListener('error', function () { if (!film.hidden) close(); });
    function strike() { var P = POS[cur], a = Chess.at(P.pre[0]), z = Chess.at(P.pre[0].slice(2)); pre.hidden = true; note('duel'); film_(P.pre[1], function () { B = B.move(a, z); open = true; clip = P.pre[1]; draw([a, z]); out.textContent = T[P.id][3]; }); }
    function tap(i) {
      if (!open) return; var P = POS[cur], p = B.b[i];
      if (sel >= 0 && ok.indexOf(i) >= 0) {
        var u = Chess.sq(sel) + Chess.sq(i), a = sel, n = P.win[u]; sel = -1; ok = [];
        if (!n) { draw([]); out.textContent = T[P.id][1]; return; }
        open = false; note('duel'); draw([]); clip = n; film_(n, function () {
          B = B.move(a, i); draw([a, i]); seen[n] = 1; again.hidden = back.hidden = false; var t = T[P.id][n === 'king' ? 3 : 2]; if (P.id === 'rook') t += ' ' + T.rook[seen.rook && seen.king ? 5 : 4]; out.textContent = t;
        }); return;
      }
      sel = p && Chess.white(p) && sel !== i ? i : -1; ok = sel >= 0 ? B.legal(sel) : []; ok.forEach(function (z) { var n = P.win[Chess.sq(sel) + Chess.sq(z)]; if (n) ready(n); }); out.textContent = sel >= 0 && !ok.length ? T.bad : T[P.id][P.pre ? 3 : 0]; draw([]);
    }
    load(0);
  }

  var me = d.querySelector('script[src*="assets/labplay.js"]'), base = new URL('lab/', me.src).href;
  [].forEach.call(d.querySelectorAll('.lab[data-lab]'), function (b) {
    var t = JSON.parse(b.getAttribute('data-lab')).type, fn = { marbles: marbles, duel: duel }[t]; if (!fn) return;
    var box = b.querySelector('.lab-in'); box.textContent = ''; fn(box, base);
  });
})();
