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

  function buildScenes() {
    if (!eng) return;
    var S = FilmEngine.shapes, n = eng.count;
    var nameFont = '"Google Sans Flex", "Helvetica Neue", Arial, sans-serif';
    eng.addScene('name', S.text(small ? 'MICHAEL\nTAREKEGN' : 'MICHAEL\nTAREKEGN', { font: nameFont, weight: 600, width: small ? 1.6 : 2.1, n: n, palette: FilmEngine.palettes.electric }));
    eng.addScene('la', S.city({ n: n, palette: FilmEngine.palettes.sunset }));
    eng.addScene('research', S.neuralNet({ n: n, palette: FilmEngine.palettes.aurora }));
    eng.addScene('pde', S.wave({ n: n, palette: FilmEngine.palettes.ice }));
    eng.addScene('hack', S.laptop({ n: n, palette: FilmEngine.palettes.acid }));
    eng.addScene('yc', S.galaxy({ n: n, palette: FilmEngine.palettes.electric }));
    eng.addScene('mit', S.dome({ n: n, palette: FilmEngine.palettes.mit }));
    eng.addScene('end', S.globe({ n: n, palette: FilmEngine.palettes.aurora }));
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
  var activeCard = -1;
  function frame(now) {
    target = scrollPos();
    shown += (target - shown) * (reduce ? 1 : .085);
    if (Math.abs(target - shown) < .0005) shown = target;
    var i = Math.floor(shown), f = shown - i;
    var hold = .55, m = f < hold ? 0 : ease((f - hold) / (1 - hold));
    var a = chapters[i].getAttribute('data-scene');
    var b = chapters[Math.min(i + 1, chapters.length - 1)].getAttribute('data-scene');
    if (eng) {
      if (booting) {
        // intro: rain assembles into the name
        var t = Math.min((now - introStart) / 2600, 1);
        introT = introStart ? t : 0;
        eng.setRain(1 - ease(introT));
        eng.setMix('rain', 'name', ease(introT));
        if (introStart && t >= 1) booting = false;
      } else {
        eng.setRain(0);
        eng.setMix(a, b, m);
      }
      var ca = CAMS[a] || CAMS.name, cb = CAMS[b] || ca;
      var lerp = function (x, y) { return x + (y - x) * m; };
      eng.setCamera({
        rotY: lerp(ca.rotY, cb.rotY) + (reduce ? 0 : (f - .5) * ca.drift * (1 - m)),
        rotX: lerp(ca.rotX, cb.rotX),
        dist: lerp(ca.dist, cb.dist) - (reduce ? 0 : Math.sin(f * Math.PI) * .25 * (1 - m))
      });
    }
    // which card is up: the chapter we're holding in (fade out as the morph starts)
    // (uses the real scroll position, so text never lags behind on slow frames or after a jump)
    var ti = Math.floor(target), tf = target - ti;
    var on = (tf < .62 || ti === chapters.length - 1) ? ti : -1;
    if (on !== activeCard) {
      cards.forEach(function (c, k) { c.classList.toggle('is-on', k === on); });
      if (on >= 0) dots.forEach(function (d, k) { d.classList.toggle('is-on', k === on); });
      if (on >= 0 && eng && on > 0 && !reduce) eng.pulse(.5);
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
      onRainStart: function () { if (eng) eng.pulse(1); beginStory(); },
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
