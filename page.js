/* Every page except the home page: inky lettering, drawings that draw themselves, headings that get ruled
   as they scroll in, and a short cut of the home page's load-in (guides measure the title, colour sweeps it). */
(function () {
  var root = document.documentElement, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var page = document.querySelector('.page'), h1 = page.querySelector('h1');
  var all = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };

  /* ── lettering: the press filter goes on the words, never on the waves that move under them ── */
  function wrap(node, cls) { var s = document.createElement('span'); s.className = cls; node.parentNode.replaceChild(s, node); s.appendChild(node); return s; }
  all('.lk-t, .top .box').forEach(function (el) { wrap(el.firstChild, 'tx'); });
  all('.page p:not(.go):not(.small), .points li, .note, .name > b, h2').forEach(function (el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (k) { if (k.nodeType === 3 && k.data.trim()) wrap(k, 'tx'); else if (k.nodeType === 1) k.classList.add('tx'); });
  });
  // the title goes word by word, so the sweep knows where each one sits
  var words = h1.textContent.trim().split(/\s+/).map(function (w) { var s = document.createElement('span'); s.className = 'tx word'; s.textContent = w; return s; });
  h1.setAttribute('aria-label', h1.textContent.trim()); h1.textContent = '';
  words.forEach(function (s, i) { if (i) h1.appendChild(document.createTextNode(' ')); h1.appendChild(s); });

  /* ── drawings ── */
  var NS = 'http://www.w3.org/2000/svg';
  function picture(key) {
    if (key === 'miyagi') { var im = new Image(); im.src = 'icons/miyagi-card.webp'; im.alt = ''; return im; }
    var pen = window.Sketch.Pen(key.length * 31 + 5), svg = document.createElementNS(NS, 'svg');
    window.Sketch.cards[key](pen); svg.setAttribute('viewBox', '0 0 240 126');
    pen.ops.forEach(function (o) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', o.d); p.setAttribute('fill', o.f || 'none'); p.setAttribute('stroke', o.s || 'none'); p.setAttribute('stroke-width', o.w);
      p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); svg.appendChild(p);
    });
    return svg;
  }
  // one stroke after another, each taking about as long as a hand would
  function sketch(svg, total, wait) {
    if (reduce) return;
    if (svg.tagName === 'IMG') { svg.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); return; }
    var paths = all('path', svg), len = paths.map(function (p) { return p.getAttribute('stroke') === 'none' ? 0 : p.getTotalLength(); });
    var cost = len.map(function (l) { return Math.sqrt(l) + 1; }), sum = cost.reduce(function (a, b) { return a + b; }, 0), t = 0;
    paths.forEach(function (p, i) {
      var at = (wait || 0) + t / sum * total * .8, ms = Math.max(140, cost[i] / sum * total * 1.6), l = len[i] + 1; t += cost[i];
      if (!len[i] || p.getAttribute('fill') !== 'none') p.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 160, delay: at, fill: 'backwards' });
      if (len[i]) p.animate([{ strokeDasharray: '0 ' + l, strokeOpacity: 0 }, { strokeDasharray: '1 ' + l, strokeOpacity: 1, offset: .02 }, { strokeDasharray: l + ' ' + l, strokeOpacity: 1 }], { duration: ms, delay: at, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'backwards' });
    });
  }
  var art = document.querySelector('.art');
  if (art) {
    var drawing = art.appendChild(picture(art.getAttribute('data-art')));
    try { var bb = drawing.getBBox(); drawing.setAttribute('viewBox', [bb.x - 2, 0, 240, 126].join(' ')); } catch (e) {} // flush with the text
    art.addEventListener('pointerenter', function () { if (!root.classList.contains('draw')) sketch(drawing, 1100); });
  }
  // lists: the row being looked at is sketched in the margin, where there is one
  var peek = null, roomy = window.matchMedia('(min-width: 1180px) and (hover: hover)');
  all('.rows li[data-art]').forEach(function (li) {
    li.addEventListener('pointerenter', function () {
      if (!roomy.matches) return;
      if (peek) peek.remove();
      peek = document.createElement('div'); peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
      var pic = peek.appendChild(picture(li.getAttribute('data-art'))), r = li.getBoundingClientRect();
      document.body.appendChild(peek);
      peek.style.top = Math.round(r.top + window.scrollY + r.height / 2 - 63) + 'px';
      sketch(pic, 750);
    });
    li.addEventListener('pointerleave', function () {
      var p = peek; peek = null; if (!p) return;
      if (reduce) { p.remove(); return; }
      p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = function () { p.remove(); };
    });
  });

  /* ── headings are ruled as they come into view ── */
  var sections = all('section');
  if (sections.length && !reduce && window.IntersectionObserver) {
    sections.forEach(function (s) { all('li', s).forEach(function (li, i) { li.style.setProperty('--i', Math.min(i, 6)); }); s.classList.add('wait'); });
  }
  function watch() {
    if (!sections.length || reduce || !window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); e.target.classList.remove('wait'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ── load-in ── */
  var T = { fade: 240, sweep: 380, leave: 900, clear: 1560 }, SLIDE = 'cubic-bezier(.7, 0, .2, 1)', BAND = 150;
  var layer = null, over = false, started = false, timers = [], running = [], zero = null, phase = 0;
  function run(el, frames, o) { o.fill = 'both'; var a = el.animate(frames, o); if (zero !== null) a.startTime = zero + phase; running.push(a); return a; }
  function at(ms, fn) { timers.push(setTimeout(function () { if (over) return; phase = ms; try { fn(); } catch (e) { finish(); } }, Math.max(0, zero + ms - performance.now()))); }
  function add(cls, css, text) {
    var e = document.createElement('div'); e.className = cls;
    for (var k in css) e.style[k] = css[k] + 'px';
    if (text !== undefined) { var b = document.createElement('b'); b.textContent = text; e.appendChild(b); }
    layer.appendChild(e); return e;
  }
  var slides, fades;
  function guides() {
    var W = root.clientWidth, r = h1.getBoundingClientRect(), n = Math.round, l = n(r.left), t = n(r.top), b = n(r.bottom);
    var e = n(Math.max.apply(null, words.map(function (w) { return w.getBoundingClientRect().right; })));
    layer = document.createElement('div'); layer.id = 'rl'; layer.setAttribute('aria-hidden', 'true');
    slides = [
      [add('top', {}), 'translateY(-100%)', 0], [add('left', {}), 'translateX(-100%)', 0], [add('v', { left: l }), 'scaleY(0)', 0],
      [add('v', { left: e }), 'scaleY(0)', 50], [add('h', { top: t }), 'scaleX(0)', 80], [add('h', { top: b - 1 }), 'scaleX(0)', 130]
    ];
    fades = [
      add('hatch', { left: 0, top: t, width: l, height: b - t }), add('hatch', { left: e + 1, top: t, width: Math.max(0, W - e - 1), height: b - t }),
      add('dim across', { left: l, top: t - 24, width: e - l, height: 9 }, e - l)
    ];
    [[l, t], [e, t], [l, b - 1], [e, b - 1]].forEach(function (p) { fades.push(add('cross', { left: p[0] - 6, top: p[1] - 6 })); });
    if (W - e > 48) fades.push(add('dim down', { left: e + 18, top: t, width: 9, height: b - t }, b - t));
    if (l > 48) fades.push(add('note', { left: 0, top: b + 8, width: l }, l));
    document.body.appendChild(layer);
  }
  function sweep() {
    var box = h1.getBoundingClientRect(), wide = box.width;
    words.forEach(function (w) {
      var off = w.getBoundingClientRect().left - box.left, s = document.createElement('span');
      s.className = 'sw'; s.textContent = w.textContent; w.textContent = ''; w.appendChild(s);
      var stops = ['#1c1c1c 0', '#1c1c1c ' + wide + 'px'];
      [['#d497c3', 27], ['#ee7657', 54], ['#efb84f', 78], ['#b4c8e8', 102], ['#4f8fe3', 126], ['transparent', BAND]].forEach(function (c) { stops.push(c[0] + ' ' + (wide + c[1]) + 'px'); });
      s.style.backgroundImage = 'linear-gradient(90deg, ' + stops.join(', ') + ')'; s.style.backgroundSize = (wide * 2 + BAND) + 'px 100%';
      run(s, [{ backgroundPosition: -(wide + BAND + off) + 'px 0' }, { backgroundPosition: -off + 'px 0' }], { duration: 480, easing: 'cubic-bezier(.45, 0, .55, 1)' });
    });
  }
  function leave() {
    slides.forEach(function (s) { s[0].style.transformOrigin = '100% 100%'; run(s[0], [{ transform: 'none' }, { transform: s[1] }], { duration: 460, delay: s[2], easing: SLIDE }); });
    fades.forEach(function (e) { run(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 200 }); });
    Array.prototype.slice.call(page.children).forEach(function (el) {
      if (el !== h1) run(el, [{ filter: 'blur(8px)', opacity: el === art ? 1 : .15 }, { filter: 'blur(0px)', opacity: 1 }], { duration: el === art ? 1 : 460, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    });
    if (art) { art.style.setProperty('opacity', '1', 'important'); sketch(drawing, 1500, 80); }
    watch();
  }
  function finish() {
    if (over) return; over = true;
    timers.forEach(clearTimeout); clearTimeout(window.introFallback);
    words.forEach(function (w) { w.textContent = w.textContent; });
    if (!root.classList.contains('draw') || zero === null || phase < T.leave) watch();
    root.classList.remove('draw'); running.forEach(function (a) { a.cancel(); });
    if (art) art.style.removeProperty('opacity');
    if (layer) layer.remove();
  }
  if (!root.classList.contains('draw')) { over = true; watch(); if (art) sketch(drawing, 1500); return; }
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (e) { document.addEventListener(e, finish, { once: true, capture: true, passive: true }); });
  window.addEventListener('resize', finish);
  function start() {
    if (started || over) return;
    if (document.hidden) { clearTimeout(window.introFallback); document.addEventListener('visibilitychange', start, { once: true }); return; }
    started = true;
    requestAnimationFrame(function () {
      if (over || !root.classList.contains('draw') || window.scrollY > 4) { finish(); return; }
      clearTimeout(window.introFallback);
      try {
        guides();
        slides.forEach(function (s) { run(s[0], [{ transform: s[1] }, { transform: 'none' }], { duration: 440, delay: s[2], easing: SLIDE }); });
        fades.forEach(function (e) { run(e, [{ opacity: 0 }, { opacity: getComputedStyle(e).opacity }], { duration: 180, delay: T.fade }); });
      } catch (e) { finish(); return; }
      running[0].ready.then(function (a) {
        if (over) return; zero = a.startTime;
        at(T.sweep, sweep); at(T.leave, leave); at(T.clear, finish);
      }, function () {});
    });
  }
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('40px Trocchi'), document.fonts.load('11px "JetBrains Mono"')]).then(start, start);
  setTimeout(start, 1800);
})();
