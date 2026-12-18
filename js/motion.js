/* Shared motion kit: language switch, buttons, reveals, tilt, counters, progress */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var KIT = window.KIT = { reduce: reduce, lang: 'en', onLang: [] };

  /* ---------- language ---------- */
  function apply(lang) {
    var c = window.COPY[lang];
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    if (c['doc.title']) document.title = c['doc.title'];
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.dataset.i18n; if (c[k] != null) el.textContent = c[k];
    });
    document.querySelectorAll('img[data-img]').forEach(function (img) {
      img.src = (img.dataset.base || 'img/') + img.dataset.img + '-' + lang + '.png';
    });
    document.querySelectorAll('.lang').forEach(function (l) {
      l.dataset.on = lang;
      l.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === lang); });
    });
    KIT.lang = lang;
    KIT.onLang.forEach(function (f) { f(lang); });
  }
  KIT.setLang = function (lang, instant) {
    if (lang === KIT.lang && !instant) return;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    if (instant || reduce) { apply(lang); return; }
    document.body.classList.add('swapping');
    setTimeout(function () {
      apply(lang);
      requestAnimationFrame(function () { document.body.classList.remove('swapping'); });
    }, 230);
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.lang button'); if (b) KIT.setLang(b.dataset.l);
  });

  /* ---------- buttons: press squash, spring back, ripple, magnetic pull ---------- */
  function down(e) {
    var b = e.target.closest('.btn'); if (!b) return;
    b.classList.add('is-down');
    if (reduce) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.4;
    var rp = document.createElement('span'); rp.className = 'ripple';
    rp.style.width = rp.style.height = s + 'px';
    rp.style.left = (e.clientX - r.left) + 'px'; rp.style.top = (e.clientY - r.top) + 'px';
    b.appendChild(rp); setTimeout(function () { rp.remove(); }, 750);
  }
  function up() { document.querySelectorAll('.btn.is-down').forEach(function (b) { b.classList.remove('is-down'); }); }
  document.addEventListener('pointerdown', down);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  if (fine && !reduce) {
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest('.btn');
      document.querySelectorAll('.btn.magnet').forEach(function (m) { if (m !== b) { m.classList.remove('magnet'); m.style.removeProperty('--mx'); m.style.removeProperty('--my'); } });
      if (!b) return;
      var r = b.getBoundingClientRect();
      b.classList.add('magnet');
      b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .18) + 'px');
      b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .3) + 'px');
    });
  }

  /* ---------- reveals ---------- */
  var io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' }) : null;
  KIT.observe = function (root) {
    (root || document).querySelectorAll('[data-reveal]').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });
  };

  /* ---------- tilt ---------- */
  if (fine && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var max = +(el.dataset.tilt || 10);
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.classList.add('tilting');
        el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * max) + 'deg');
        el.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * max) + 'deg');
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- counters ---------- */
  KIT.count = function (el) {
    var n = +el.dataset.count;
    if (reduce) { el.textContent = n.toLocaleString('en'); return; }
    var t0; (function step(t) { t0 = t0 || t; var p = Math.min((t - t0) / 1600, 1);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 4))).toLocaleString('en'); if (p < 1) requestAnimationFrame(step); })(performance.now());
  };
  var cio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { KIT.count(e.target); cio.unobserve(e.target); } });
  }, { threshold: .6 }) : null;

  /* ---------- scroll progress ---------- */
  var bar = document.querySelector('.progress');
  if (bar) addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
  }, { passive: true });

  /* ---------- start ---------- */
  var saved; try { saved = localStorage.getItem('lang'); } catch (e) {}
  if (!saved) saved = (navigator.language || '').toLowerCase().indexOf('ka') === 0 ? 'ka' : 'en';
  apply(saved === 'ka' ? 'ka' : 'en');
  KIT.observe();
  document.querySelectorAll('[data-count]').forEach(function (el) { cio ? cio.observe(el) : KIT.count(el); });
})();
