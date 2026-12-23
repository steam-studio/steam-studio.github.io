/* EngOtter + HanOtter pages: hero demo tabs, quizzes, contents highlight (appsite.py) */
(function () {
  var d = document;
  d.documentElement.classList.add('js');
  if (matchMedia('(max-width:760px)').matches) d.querySelectorAll('.tr details[open]').forEach(function (x) { x.open = false; });
  d.querySelectorAll('.hd').forEach(function (h) {
    var t = h.querySelectorAll('.hd-t'), p = h.querySelectorAll('.hd-p');
    t.forEach(function (b, i) {
      b.addEventListener('click', function () {
        t.forEach(function (x, k) { x.setAttribute('aria-pressed', k === i); p[k].hidden = k !== i; });
      });
    });
  });
  d.querySelectorAll('.quiz').forEach(function (q) {
    var it = q.querySelectorAll('.qz'), end = q.querySelector('.q-end'), hit = 0, done = 0, one = !q.closest('.art'), D = q.dataset;
    if (one) { q.classList.add('one'); it[0].classList.add('on'); }
    function finish() { end.hidden = false; end.querySelector('b').textContent = D.score.replace('{a}', hit).replace('{b}', it.length); }
    it.forEach(function (z, i) {
      var os = z.querySelectorAll('.qo'), x = z.querySelector('.qx');
      os.forEach(function (o) {
        o.addEventListener('click', function () {
          var ok = o.dataset.ok === '1';
          os.forEach(function (k) { k.disabled = true; if (k.dataset.ok === '1') k.classList.add('y'); });
          if (ok) hit++; else o.classList.add('n');
          done++; x.open = true; z.classList.add('done');
          x.setAttribute('role', 'status');
          x.querySelector('p').insertAdjacentText('afterbegin', (ok ? D.right : D.wrong) + ' ');
          if (one && i < it.length - 1) {
            var n = d.createElement('button');
            n.type = 'button'; n.className = 'q-n'; n.textContent = D.next + ' (' + (i + 2) + '/' + it.length + ')';
            n.addEventListener('click', function () { z.classList.remove('on'); it[i + 1].classList.add('on'); it[i + 1].querySelector('.qo').focus({ preventScroll: true }); });
            z.appendChild(n);
          }
          if (done === it.length) finish();
        });
      });
    });
  });

  // tên tiếng Việt -> tiếng Trung (zhtools.py)
  d.querySelectorAll('.nt').forEach(function (n) {
    var D = JSON.parse(n.querySelector('.nt-d').textContent), inp = n.querySelector('input'), out = n.querySelector('.nt-o'), pick = {}, trad = false, words = [];
    var T = /[\u0300\u0301\u0303\u0309\u0323]/g;
    function key(s) {
      var x = s.toLowerCase().replace(/đ/g, 'd_').normalize('NFD');
      return x.replace(T, '').normalize('NFC') + (x.match(T) || []).join('');
    }
    function look(w, i, len) {
      var k = key(w), a = i === 0 && len > 1 ? ['S', 'G'] : ['G', 'S'];
      return D[a[0]][k] || D[a[1]][k];
    }
    function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
    function draw() {
      out.textContent = '';
      if (!words.length) return;
      var han = '', py = [], miss = [], row = el('span', 'cells'), more = el('div', 'nt-m');
      words.forEach(function (w, i) {
        var o = look(w, i, words.length), c = o && o[pick[i] || 0], b = el('span', 'cell-w');
        var W = w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
        b.appendChild(el('span', 'cell-p py', c ? c[2] : '–'));
        var z = el('span', 'cell zh', c ? c[trad ? 1 : 0] : '?'); z.lang = trad ? 'zh-Hant' : 'zh-Hans'; b.appendChild(z);
        b.appendChild(el('span', 'cell-h', W)); row.appendChild(b);
        if (!c) { miss.push(W); return; }
        han += c[trad ? 1 : 0]; py.push(c[2]);
        var g = el('div', 'nt-c'); g.appendChild(el('b', '', W + ': '));
        o.forEach(function (x, k) {
          var t = x[trad ? 1 : 0] + ' ' + x[3];
          if (o.length === 1) { g.appendChild(el('span', '', t)); return; }
          var q = el('button', '', t); q.type = 'button'; q.setAttribute('aria-pressed', k === (pick[i] || 0));
          q.addEventListener('click', function () { pick[i] = k; draw(); }); g.appendChild(q);
        });
        more.appendChild(g);
      });
      out.appendChild(row);
      if (miss.length) {
        var plainv = !/[^\x00-\x7f]/.test(words.join(''));
        out.appendChild(el('p', 'nt-w', 'Chưa có chữ cho: ' + miss.join(', ') + '. ' + (plainv ? 'Bạn hãy gõ đủ dấu tiếng Việt.' : 'Đây có thể là tên thuần Việt, xem cách chọn chữ theo nghĩa ở bên dưới.')));
      } else {
        var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
        var thi = words.length > 2 && key(words[1]) === key('Thị');
        var gv = py.slice(thi ? 2 : 1).map(function (s, i) { return i && /^[aāáǎàeēéěèoōóǒò]/.test(s) ? "'" + s : s; }).join('');
        var full = cap(py[0]) + (thi ? ' Shì' : '') + (gv ? ' ' + cap(gv) : '');
        var r = el('p', 'nt-t'), z = el('span', 'zh', han); z.lang = trad ? 'zh-Hant' : 'zh-Hans';
        r.appendChild(z); r.appendChild(el('i', 'py', full));
        var cp = el('button', 'nt-cp', 'Chép'); cp.type = 'button';
        cp.addEventListener('click', function () { navigator.clipboard.writeText(han + ' (' + full + ')').then(function () { cp.textContent = 'Đã chép'; }); });
        r.appendChild(cp); out.appendChild(r);
      }
      out.appendChild(more);
      var tb = el('button', 'nt-tr', trad ? 'Đổi về giản thể' : 'Xem chữ phồn thể'); tb.type = 'button';
      tb.addEventListener('click', function () { trad = !trad; draw(); }); out.appendChild(tb);
    }
    function go(s) { words = s.normalize('NFC').trim().split(/[\s,.]+/).filter(Boolean).slice(0, 7); pick = {}; draw(); }
    n.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); go(inp.value); });
    n.querySelectorAll('.nt-e button').forEach(function (b) { b.addEventListener('click', function () { inp.value = b.textContent; go(inp.value); }); });
    go('Nguyễn Minh Anh');
  });
  // bảng từ HSK: che cột để tự kiểm tra, chạm vào ô để xem, in
  d.querySelectorAll('.hb').forEach(function (h) {
    var A = h.closest('.art');
    h.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.h === 'print') { window.print(); return; }
        var on = A.classList.toggle('hide-' + b.dataset.h);
        b.setAttribute('aria-pressed', on);
        A.querySelectorAll('.show').forEach(function (x) { x.classList.remove('show'); });
      });
    });
    A.addEventListener('click', function (e) { var t = e.target.closest('.hsk td'); if (t) t.classList.toggle('show'); });
  });
  var toc = d.querySelectorAll('.toc a');
  if (toc.length && innerWidth <= 1000) d.querySelector('.toc details').removeAttribute('open');
  if (toc.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) toc.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-15% 0px -75% 0px' });
    d.querySelectorAll('.art > section[id]').forEach(function (s) { io.observe(s); });
  }
})();
