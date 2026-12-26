/* Visit statistics (GoatCounter, no cookies). Copied to assets/track.js by build.py. Event list: notes/THONG-KE-WEB.md
   kettlespark.com pages keep their plain path; the github.io copy is recorded as /github.io/... */
(function () {
  var d = document, w = window, host = location.hostname.replace(/^www\./, '');
  var page = ((host === 'kettlespark.com' ? '' : '/github.io') + location.pathname).replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  if (d.querySelector('main.nf')) page = '/404' + page;
  var seen = {}, wait = [];
  w.goatcounter = { endpoint: 'https://steamstudio.goatcounter.com/count', path: function () { return page; }, no_events: true };
  var s = d.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.onload = function () { var q = wait; wait = null; q.forEach(function (v) { w.goatcounter.count(v); }); };
  d.head.appendChild(s);

  function send(name, title, ref) {
    var v = { event: true, path: name, title: title || d.title, referrer: ref || '' };
    if (wait) wait.push(v); else w.goatcounter.count(v);
  }
  /* once per page view, page in the name: "stay-30s /guides/x" */
  function mark(k) { if (!seen[k]) { seen[k] = 1; send(k + ' ' + page); } }
  /* something was clicked: the page it happened on is stored as the referrer */
  function hit(name, title, once) { if (once && seen[name]) return; seen[name] = 1; send(name, title || name, page); }

  /* time on page: only seconds with the tab visible and the visitor active in the last minute */
  var STAY = { 10: '10s', 30: '30s', 120: '2m', 300: '5m' }, sec = 0, last = Date.now(), moved = false;
  var body = d.querySelector('.gd-body, .art') || d.querySelector('main');
  function alive() { last = Date.now(); }
  ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (e) { d.addEventListener(e, alive, { passive: true, capture: true }); });
  w.addEventListener('scroll', function () { moved = true; alive(); }, { passive: true });
  var clock = setInterval(function () {
    var inVideo = d.activeElement && d.activeElement.tagName === 'IFRAME';
    if (d.visibilityState !== 'visible' || (!inVideo && Date.now() - last > 60000)) return;
    sec++;
    if (STAY[sec]) mark('stay-' + STAY[sec]);
    if (body && moved && sec >= 5) {
      var r = body.getBoundingClientRect(), p = r.height ? (w.innerHeight - r.top) / r.height : 0;
      if (p >= 0.5) mark('read-50');
      if (p >= 0.97) mark('read-end');
    }
    if (sec > 300 && seen['read-end']) clearInterval(clock);
  }, 1000);

  /* embedded YouTube video: focus moves into the frame when it is clicked */
  w.addEventListener('blur', function () {
    setTimeout(function () { var a = d.activeElement; if (a && a.tagName === 'IFRAME') hit('video-play', a.title, true); }, 0);
  });

  w.siteHit = function (n) { hit(n, '', true); };      /* played without a button: labplay.js */

  function click(e) {
    var t = e.target, a, m;
    if (!t || !t.closest) return;
    if ((a = t.closest('[data-goatcounter-click]'))) return hit(a.getAttribute('data-goatcounter-click'), a.getAttribute('data-goatcounter-title'));
    if ((a = t.closest('[data-hf]'))) return mark('helpful-' + a.getAttribute('data-hf'));
    if ((a = t.closest('.bcard'))) return hit('blog-card ' + new URL(a.href).pathname.replace(/\/+$/, ''));
    if ((a = t.closest('.langhint a'))) return hit('lang-hint-' + a.parentNode.lang);
    if ((a = t.closest('.ldd a, .ldd button'))) return hit('lang-' + (a.getAttribute('data-set-lang') || a.hreflang || a.lang || '?'));
    if ((a = t.closest('a[href]')) && /^http/.test(a.protocol) && a.hostname !== location.hostname) return hit('out-' + a.hostname.replace(/^www\./, ''), a.href.split('?')[0]);
    if (a && a.protocol === 'mailto:') return hit('mail');
    if ((a = t.closest('[data-go-cat], .fchip'))) return hit('filter-' + (a.getAttribute('data-go-cat') || a.getAttribute('data-cat')));
    if ((a = t.closest('summary')) && (m = a.parentNode) && !m.open && !a.closest('.ldd, .toc, .qx')) return hit('faq ' + a.innerText.trim().slice(0, 80));
    if (t.closest('.shot, .frow-pic[data-full]')) return hit('screenshot', '', true);
    if ((a = t.closest('.qo'))) {
      hit('quiz-start', '', true);
      m = a.closest('.quiz');
      return setTimeout(function () { var q = m && m.querySelector('.q-end'); if (q && !q.hidden) hit('quiz-end', '', true); }, 50);
    }
    if ((a = t.closest('.lab')) && t.closest('button')) return hit('lab-' + JSON.parse(a.getAttribute('data-lab')).type, '', true);
    if (t.closest('.nt-cp')) return hit('name-tool-copy', '', true);
    if ((a = t.closest('.hb button'))) return hit('word-table-' + a.getAttribute('data-h'), '', true);
  }
  d.addEventListener('click', click, true);
  d.addEventListener('auxclick', function (e) { if (e.button === 1) click(e); }, true);
  d.addEventListener('submit', function (e) { if (e.target.closest('.nt')) hit('name-tool', '', true); }, true);

  /* game search on the home page: only that it was used / found nothing, never the typed text */
  var q = d.getElementById('q'), none = d.getElementById('empty'), qt;
  if (q) q.addEventListener('input', function () {
    clearTimeout(qt);
    qt = setTimeout(function () { if (!q.value.trim()) return; hit('search', '', true); if (none && !none.hidden) hit('search-empty', '', true); }, 1200);
  });
})();
