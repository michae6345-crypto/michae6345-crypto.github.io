/* The load-in. Rulers and guides measure the headline, a band of colour sweeps the letters in, the rest
   of the copy comes into focus as the guides leave, then a box is dragged over the name and the scene
   wipes in. Everything is a Web Animation, so the timings below are the whole story (milliseconds). */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('load')) return;
  var T = { fade: 380, sweep: 680, leave: 1360, after: 2120, clear: 2220, end: 5300 };
  var SLIDE = 'cubic-bezier(.7, 0, .2, 1)', BAND = 150;
  var h1 = document.querySelector('h1'), box = document.querySelector('.box'), scene = document.getElementById('scene');
  var copy = Array.prototype.slice.call(document.querySelectorAll('.intro > p'));
  var texts = Array.prototype.slice.call(h1.querySelectorAll('.tx'));
  var layer = null, cover = null, timers = [], running = [], over = false, started = false, measured = '', zero = null, phase = 0;

  function run(el, frames, o) { o.fill = o.fill || 'both'; var a = el.animate(frames, o); if (zero !== null) a.startTime = zero + phase; running.push(a); return a; }
  // every phase hangs off the moment the guides really started moving, so none of them can drift
  function at(ms, fn) {
    timers.push(setTimeout(function () { if (over) return; phase = ms; try { fn(); } catch (e) { finish(); } }, Math.max(0, zero + ms - performance.now())));
  }
  function add(cls, css, text) {
    var e = document.createElement('div'); e.className = cls;
    for (var k in css) e.style[k] = typeof css[k] === 'number' ? css[k] + 'px' : css[k];
    if (text !== undefined) { var b = document.createElement('b'); b.textContent = text; e.appendChild(b); }
    layer.appendChild(e); return e;
  }

  var slides, fades;
  function guides() {
    var W = window.innerWidth, r = h1.getBoundingClientRect(), last = texts[texts.length - 1].getBoundingClientRect();
    var l = Math.round(r.left), t = Math.round(r.top), b = Math.round(r.bottom), e = Math.round(last.right), n = Math.round;
    layer = document.createElement('div'); layer.id = 'rl'; layer.setAttribute('aria-hidden', 'true');
    // [element, hidden position, delay, ms]
    slides = [
      [add('top', {}), 'translateY(-100%)', 0, 520], [add('left', {}), 'translateX(-100%)', 0, 520],
      [add('v', { left: l }), 'scaleY(0)', 0, 620], [add('v', { left: e }), 'scaleY(0)', 80, 620],
      [add('h', { top: t }), 'scaleX(0)', 140, 620], [add('h', { top: b - 1 }), 'scaleX(0)', 220, 620]
    ];
    fades = [
      add('hatch', { left: 0, top: t, width: l, height: b - t }), add('hatch', { left: e + 1, top: t, width: Math.max(0, W - e - 1), height: b - t })
    ];
    // on short screens there may be no room above the headline to measure
    if (t >= 34) fades.push(add('dim across', { left: l, top: Math.max(16, t - (t < 72 ? 20 : 30)), width: e - l, height: 9 }, n(e - l)));
    if (t >= 72) fades.push(add('dim down', { left: l + 10, top: 0, width: 9, height: t }, t));
    [[l, t], [e, t], [l, b - 1], [e, b - 1]].forEach(function (p) { fades.push(add('cross', { left: p[0] - 6, top: p[1] - 6 })); });
    // margins too thin to hold a number go without one
    if (W - e > 48) fades.push(add('dim down', { left: e + 18, top: t, width: 9, height: b - t }, b - t));
    if (l > 48) fades.push(add('note', { left: 0, top: b + 8, width: l }, l));
    if (W - e > 48) fades.push(add('note', { left: e, top: b + 8, width: W - e }, n(W - e)));
    document.body.appendChild(layer);
  }
  function enter() {
    slides.forEach(function (s) { run(s[0], [{ transform: s[1] }, { transform: 'none' }], { duration: s[3], delay: s[2], easing: SLIDE }); });
    fades.forEach(function (e) { run(e, [{ opacity: 0 }, { opacity: getComputedStyle(e).opacity }], { duration: 260, delay: T.fade, easing: 'ease' }); });
  }

  // one gradient as wide as the whole headline, shared by its words, slid from "nothing yet" to "all ink"
  function sweep() {
    var left = h1.getBoundingClientRect().left, wide = texts[texts.length - 1].getBoundingClientRect().right - left;
    texts.forEach(function (tx) {
      var s = document.createElement('span'), off = tx.getBoundingClientRect().left - left;
      s.className = 'sw'; s.textContent = tx.textContent; tx.textContent = ''; tx.appendChild(s);
      var stops = ['#1c1c1c 0', '#1c1c1c ' + wide + 'px'];
      [['#d497c3', 27], ['#ee7657', 54], ['#efb84f', 78], ['#b4c8e8', 102], ['#4f8fe3', 126], ['transparent', BAND]].forEach(function (c) { stops.push(c[0] + ' ' + (wide + c[1]) + 'px'); });
      s.style.backgroundImage = 'linear-gradient(90deg, ' + stops.join(', ') + ')';
      s.style.backgroundSize = (wide * 2 + BAND) + 'px 100%';
      run(s, [{ backgroundPosition: -(wide + BAND + off) + 'px 0' }, { backgroundPosition: -off + 'px 0' }], { duration: 560, easing: 'cubic-bezier(.45, 0, .55, 1)' });
    });
  }

  function leave() {
    slides.forEach(function (s) {
      s[0].style.transformOrigin = '100% 100%'; // guides run off the far end
      run(s[0], [{ transform: 'none' }, { transform: s[1] }], { duration: s[3], delay: s[2], easing: SLIDE });
    });
    fades.forEach(function (e) { run(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 260, easing: 'ease' }); });
    copy.forEach(function (p) { run(p, [{ filter: 'blur(8px)', opacity: .2 }, { filter: 'blur(0px)', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2, .7, .2, 1)' }); });
  }

  function after() {
    root.classList.add('scene-in');
    run(box, [{ clipPath: 'inset(-4px 100% 100% -4px)', opacity: 1 }, { clipPath: 'inset(-4px -4px -4px -4px)', opacity: 1 }], { duration: 420, delay: 180, easing: 'cubic-bezier(.3, 0, .2, 1)', pseudoElement: '::before' });
    box.querySelectorAll('i').forEach(function (i) { run(i, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 220, delay: 560, easing: 'cubic-bezier(.3, 1.6, .5, 1)' }); });
    run(box.querySelector('.box-tag'), [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 760, easing: 'ease-out' });
    cover = document.createElement('div'); cover.className = 'cover'; document.body.appendChild(cover);
    run(scene, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
    run(cover, [{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 2800, delay: 300, easing: 'cubic-bezier(.45, .05, .25, 1)' });
  }

  function finish() {
    if (over) return;
    over = true;
    timers.forEach(clearTimeout);
    texts.forEach(function (tx) { tx.textContent = tx.textContent; }); // drop the gradient spans
    root.classList.remove('load', 'scene-in');
    running.forEach(function (a) { a.cancel(); });
    if (layer) layer.remove();
    if (cover) cover.remove();
  }
  // anyone in a hurry can skip it, and so does anything that moves the headline out from under the guides
  ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, finish, { once: true, capture: true }); });
  function spot() { var r = h1.getBoundingClientRect(); return [window.innerWidth, r.left, r.top, texts[texts.length - 1].getBoundingClientRect().right].map(Math.round).join(); }
  function moved() { if (measured && !over && spot() !== measured) finish(); }
  window.addEventListener('resize', moved);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { requestAnimationFrame(moved); });

  function start() {
    if (started || over) return;
    if (document.hidden) { clearTimeout(window.introFallback); document.addEventListener('visibilitychange', start, { once: true }); return; }
    started = true;
    requestAnimationFrame(function () {
      if (over || !root.classList.contains('load')) { finish(); return; }
      clearTimeout(window.introFallback);
      try { guides(); enter(); measured = spot(); } catch (e) { finish(); return; }
      running[0].ready.then(function (a) {
        if (over) return;
        zero = a.startTime;
        at(T.sweep, sweep); at(T.leave, leave); at(T.after, after); at(T.clear, function () { layer.remove(); }); at(T.end, finish);
      }, function () {});
    });
  }
  // the guides measure the letters, so wait for the real fonts, up to a point
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('44px "Besley Ink"'), document.fonts.load('11px "JetBrains Mono"')]).then(start, start);
  setTimeout(start, 2500);
})();
