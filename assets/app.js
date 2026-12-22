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
