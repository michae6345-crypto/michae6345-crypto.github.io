// Cinematic home: boot terminal -> byte rain -> the name assembles -> scroll morphs through chapters.
// Needs film/engine.js (window.FilmEngine) and film/boot.js (window.FilmBoot). All real content is plain HTML in the page.
(function () {
  'use strict';
  document.documentElement.classList.add('film-js'); // cards start hidden only when JS can reveal them
  var body = document.body;
  var canvas = document.querySelector('.film-stage');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  var cards = chapters.map(function (c) { return c.querySelector('.card'); });
  var rail = document.querySelector('.film-rail');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = Math.min(window.innerWidth, window.innerHeight) < 700 || window.matchMedia('(pointer: coarse)').matches;

  // per-scene camera; rotY drifts a little with scroll so every chapter is a slow dolly
  var CAMS = {
    name:     { rotY: 0,    rotX: 0,     dist: 3.0, drift: .35 },
    la:       { rotY: -.7,  rotX: .55,   dist: 3.3, drift: .8 },
    research: { rotY: .35,  rotX: .12,   dist: 3.0, drift: .7 },
    pde:      { rotY: -.4,  rotX: .75,   dist: 3.1, drift: .9 },
    hack:     { rotY: .55,  rotX: .25,   dist: 3.0, drift: .7 },
    yc:       { rotY: 0,    rotX: .95,   dist: 3.2, drift: 1.2 },
    mit:      { rotY: -.35, rotX: .08,   dist: 3.1, drift: .6 },
    end:      { rotY: 0,    rotX: .2,    dist: 3.6, drift: 1.4 }
  };
  var LABELS = ['Start', 'Los Angeles', 'Research', 'PINNs', 'Hackathons', 'YC', 'MIT', 'Say hi'];

  // chapter rail
  var dots = chapters.map(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Go to ' + LABELS[i]);
    var s = document.createElement('span'); s.textContent = LABELS[i]; b.appendChild(s);
    b.addEventListener('click', function () { window.scrollTo({ top: c.offsetTop, behavior: reduce ? 'auto' : 'smooth' }); });
    if (rail) rail.appendChild(b);
    return b;
  });

  var eng = null;
  try {
    if (window.FilmEngine && canvas) eng = FilmEngine.create(canvas, small ? { count: 18000 } : {});
  } catch (e) { if (window.console) console.warn('film: engine failed', e); }

  // one quiet hue per chapter, each fading to near-white, instead of rainbow palettes
  var PAL = {
    name:     ['#bfc3d6', '#ffffff'],
    la:       ['#c8693a', '#f2b48a', '#fff1e6'],
    research: ['#6f7fd6', '#b9c3ff', '#f2f4ff'],
    pde:      ['#3f8fc4', '#9fd6f2', '#f0fbff'],
    hack:     ['#6fae8a', '#bfe6cc', '#ffffff'],
    yc:       ['#d9692b', '#f5b58a', '#fff3ea'],
    mit:      ['#8f1d2e', '#d4566a', '#f2c4ca', '#fff4f5'],
    end:      ['#9aa0b8', '#dfe2ee', '#ffffff']
  };
  function buildScenes() {
    if (!eng) return;
    var S = FilmEngine.shapes, n = eng.count;
    var nameFont = '"Google Sans Flex", "Helvetica Neue", Arial, sans-serif';
    eng.addScene('name', S.text('MICHAEL\nTAREKEGN', { font: nameFont, weight: 600, width: small ? 1.6 : 2.1, n: n, palette: PAL.name }));
    eng.addScene('la', S.city({ n: n, palette: PAL.la }));
    eng.addScene('research', S.neuralNet({ n: n, palette: PAL.research }));
    eng.addScene('pde', S.wave({ n: n, palette: PAL.pde }));
    eng.addScene('hack', S.laptop({ n: n, palette: PAL.hack }));
    eng.addScene('yc', S.galaxy({ n: n, palette: PAL.yc }));
    eng.addScene('mit', S.dome({ n: n, palette: PAL.mit }));
    eng.addScene('end', S.globe({ n: n, palette: PAL.end }));
  }

  // scroll -> (chapter, local progress). Each chapter holds its scene, then morphs to the next in its last 45%.
  var shown = 0, target = 0, introT = 1, introStart = 0, booting = true;
  function scrollPos() {
    var y = window.scrollY, vh = window.innerHeight;
    for (var i = 0; i < chapters.length; i++) {
      var c = chapters[i], top = c.offsetTop, h = c.offsetHeight;
      if (y < top + h || i === chapters.length - 1) {
        var span = Math.max(h - vh * .35, 1);
        return i + Math.min(Math.max((y - top) / span, 0), .999);
      }
    }
    return 0;
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function smooth(a, b, x) { var t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); }
  function sine(t) { return -(Math.cos(Math.PI * t) - 1) / 2; }
  // wide screens: the world sits right of the text column; phones: it rises above the text
  function framing(scene) {
    if (scene === 'name') return { x: 0, y: 0 };
    var wide = window.innerWidth / window.innerHeight > 1.15;
    return wide ? { x: .36, y: 0 } : { x: 0, y: .3 };
  }
  var activeCard = -1, lastNow = 0;
  var parts = cards.map(function (c) { return Array.prototype.slice.call(c.children); });
  function drawCards() {
    // cards follow the real scroll position directly: no lag, no class-flip pop
    cards.forEach(function (c, k) {
      var f = target - k, last = k === chapters.length - 1;
      var inA = k === 0 ? 1 : smooth(-.3, -.06, f);
      var out = last ? 1 : 1 - smooth(.44, .6, f);
      var o = Math.min(inA, out);
      c.style.opacity = o.toFixed(3);
      c.style.visibility = o < .01 ? 'hidden' : 'visible';
      if (reduce) return;
      parts[k].forEach(function (el, j) {
        var d = j * .025; // stagger lines a touch
        var up = (1 - (k === 0 ? 1 : smooth(-.32 + d, -.04 + d, f))) * 28;
        var lift = last ? 0 : smooth(.42, .62, f) * -22;
        el.style.transform = 'translate3d(0,' + (up + lift).toFixed(1) + 'px,0)';
      });
    });
  }
  function frame(now) {
    var dt = lastNow ? Math.min((now - lastNow) / 1000, .1) : 1 / 60; lastNow = now;
    target = scrollPos();
    shown += (target - shown) * (reduce ? 1 : 1 - Math.exp(-dt * 4.2));
    if (Math.abs(target - shown) < .0003) shown = target;
    var i = Math.floor(shown), f = shown - i;
    // the world holds for the first third, then morphs across the rest, so it is always gently moving
    var m = sine(smooth(.32, 1, f));
    var a = chapters[i].getAttribute('data-scene');
    var b = chapters[Math.min(i + 1, chapters.length - 1)].getAttribute('data-scene');
    if (eng) {
      if (booting) {
        var t = Math.min((now - introStart) / 3200, 1);
        introT = introStart ? t : 0;
        eng.setRain(1 - sine(introT));
        eng.setMix('rain', 'name', ease(introT));
        if (introStart && t >= 1) booting = false;
      } else {
        eng.setRain(0);
        eng.setMix(a, b, m);
      }
      var ca = CAMS[a] || CAMS.name, cb = CAMS[b] || ca, fa = framing(a), fb = framing(b);
      var lerp = function (x, y) { return x + (y - x) * m; };
      eng.setCamera({
        // one continuous dolly: the drift spans the whole chapter instead of stopping at the morph
        rotY: lerp(ca.rotY, cb.rotY) + (reduce ? 0 : (f - .5) * .5 * lerp(ca.drift, cb.drift)),
        rotX: lerp(ca.rotX, cb.rotX),
        dist: lerp(ca.dist, cb.dist) - (reduce ? 0 : Math.sin(f * Math.PI) * .12),
        shiftX: lerp(fa.x, fb.x), shiftY: lerp(fa.y, fb.y)
      });
    }
    drawCards();
    var ti = Math.floor(target), tf = target - ti;
    var on = (tf < .55 || ti === chapters.length - 1) ? ti : -1;
    if (on !== activeCard) {
      cards.forEach(function (c, k) { c.classList.toggle('is-on', k === on); });
      if (on >= 0) dots.forEach(function (d, k) { d.classList.toggle('is-on', k === on); });
      activeCard = on;
    }
    requestAnimationFrame(frame);
  }

  function beginStory() {
    body.classList.remove('is-booting');
    if (!introStart) introStart = performance.now();
  }

  function runBoot(forceFull) {
    window.scrollTo(0, 0);
    target = shown = 0;
    if (!window.FilmBoot) { beginStory(); return; }
    body.classList.add('is-booting');
    booting = true; introStart = 0;
    if (eng) { eng.setRain(1); eng.setMix('rain', 'name', 0); }
    FilmBoot.start(document.body, {
      skipIfSeen: !forceFull,
      onRainStart: function () { beginStory(); },
      onDone: function () { body.classList.remove('is-booting'); if (!introStart) beginStory(); }
    });
  }

  // keep the reader in the same chapter when the layout width changes (vh-based chapter heights shift)
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return; // mobile URL-bar height changes: leave scroll alone
    lastW = window.innerWidth;
    var t = target, i = Math.min(Math.floor(t), chapters.length - 1), c = chapters[i];
    var span = Math.max(c.offsetHeight - window.innerHeight * .35, 1);
    window.scrollTo(0, c.offsetTop + (t - i) * span);
  });

  var replay = document.querySelector('.film-replay');
  if (replay) replay.addEventListener('click', function () {
    try { sessionStorage.removeItem('mt-booted'); } catch (e) {}
    runBoot(true);
  });

  // keyboard: arrows / page keys jump between chapters
  document.addEventListener('keydown', function (e) {
    if (body.classList.contains('is-booting') || e.target.closest('input, textarea')) return;
    var i = Math.round(target - .3), next = null;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') next = Math.min(Math.floor(target) + 1, chapters.length - 1);
    if (e.key === 'ArrowUp' || e.key === 'PageUp') next = Math.max(Math.ceil(target) - 1, 0);
    if (next === null) return;
    e.preventDefault();
    window.scrollTo({ top: chapters[next].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  });

  var fontsReady = document.fonts && document.fonts.load ? document.fonts.load('600 100px "Google Sans Flex"').catch(function () {}) : Promise.resolve();
  fontsReady.then(function () {
    try { buildScenes(); } catch (e) { if (window.console) console.warn('film: scenes failed', e); eng = null; }
    // deep links (#research etc.) skip the intro
    if (location.hash && location.hash.length > 1 && document.getElementById(location.hash.slice(1))) {
      booting = false; beginStory();
      if (eng) eng.setRain(0);
      var el = document.getElementById(location.hash.slice(1));
      var ch = el.closest('.chapter');
      window.scrollTo(0, ch ? ch.offsetTop : el.getBoundingClientRect().top + window.scrollY);
      target = shown = scrollPos();
    } else runBoot(false);
    requestAnimationFrame(frame);
  });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
})();
