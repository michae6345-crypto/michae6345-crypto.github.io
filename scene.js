/* The scene at the bottom of every page: four animals crossing a grassy valley from Los Angeles to Cambridge.
   A beaver on a skateboard, a running fox, a bear on a Segway and an elephant on a chopper. Each one lives in its own
   file in crew/ (the painted art as a .webp, and how it moves as a .js). This file moves them over the hills.
   Tap one for its trick. Space, or a tap anywhere else, sets off all four. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d'), root = document.documentElement.classList, milesEl = document.getElementById('miles');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  var H = 250, LAP = 2720, LA = 60, MIT = 2460, SPEED = 450, MILES = 2589, ACCENT = '#a31f34';

  var me = document.currentScript, tag = me && me.src.indexOf('?') > 0 ? me.src.slice(me.src.indexOf('?')) : '';
  var Crew = window.Crew = window.Crew || {};
  Crew.src = function (f) { return '/crew/' + f + tag; };
  // heavy one-off work (baking the hill, painting the far hills) waits its turn here and runs in the gaps between frames.
  // spare jobs are only head starts (the bear's in-betweens): they hold off until the load-in is over, then go one at a time
  var jobs = [], spare = [], working = false, warmed = 0, primed = false, pace = 16;
  Crew.slow = function (fn, isSpare) { (isSpare ? spare : jobs).push(fn); if (!working) { working = true; soon(); } };
  function soon() { if (window.requestIdleCallback && jobs.length) requestIdleCallback(work, { timeout: 80 }); else setTimeout(work, jobs.length ? 16 : 40); }
  function work(gap) {
    var t = performance.now();
    if (!jobs.length && !root.contains('load')) jobs.push(spare.shift());
    while (jobs.length) {
      try { jobs.shift()(); } catch (e) { if (window.console) console.warn(e); }
      if (gap && gap.timeRemaining() > 0 ? gap.timeRemaining() < 6 : performance.now() - t > 3) break;
    }
    if (up('ground')) warm(up('valley'));
    if (jobs.length || spare.length) soon(); else working = false;
  }
  // who is on the road. All four: ['elephant', 'bear', 'fox', 'beaver'], back to front
  var CAST = ['elephant'];
  ['valley', 'ground'].concat(CAST).forEach(function (n) {
    var s = document.createElement('script'); s.src = Crew.src(n + '.js'); s.async = true;
    if (n === 'ground') s.onerror = function () { Crew.ground = { ready: true, y: function () { return 200; }, draw: up, front: up }; }; // no hill: ride on the flat
    document.head.appendChild(s);
  });
  // Safari's best smoothing is slow, and on a phone's small, dense screen nobody can see it
  if (coarse) { Crew.lite = true; try { Object.defineProperty(ctx, 'imageSmoothingQuality', { get: function () { return 'low'; }, set: function () {} }); } catch (e) {} }
  function up(n) { return Crew[n] && Crew[n].ready ? Crew[n] : null; }

  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true, shown = -1, told = 0;
  var played = false, nextShow = 4, turn = 0;
  // off: how far behind the beaver. T, h: how long and how high it jumps. hold: how long a trick on the ground lasts
  function member(o) { o.air = o.vy = o.g = o.k = o.land = o.p = 0; o.trick = o.name = ''; o.act = o.wait = -1; o.count = o.until = 0; o.s = {}; return o; }
  var crew = [
    member({ who: 'elephant', off: 352, tricks: ['turbo'] }),
    member({ who: 'bear', off: 212, T: .8, h: 34, tricks: ['360'] }),
    member({ who: 'fox', lift: 14, off: 112, T: .8, h: 48, tricks: ['front flip'] }),
    member({ who: 'beaver', off: 0, T: .95, h: 54, tricks: ['ollie', 'kickflip'] })
  ].filter(function (m) { return CAST.indexOf(m.who) >= 0; }), lead = crew[crew.length - 1], solo = crew.length < 2;
  if (solo) lead.off = 0;
  function size1() { return solo ? .92 : Math.min(.92, W / 548); } // the whole team fits on a phone
  function leadX() { var c = size1(); return solo ? Math.min(W * .5, 640) : Math.max(460 * c, Math.min(W * .44, 1080, W - 58 * c)); }
  function at(m) { return leadX() - m.off * size1() + (m.who === 'elephant' ? surge : 0); }
  function place() { return ((dist + leadX()) % LAP + LAP) % LAP; }

  // The turbo. Every tap spins the wheel: [how often, speed, seconds]. Red fire is common, blue is lucky, purple is rare
  var TURBO = [[.7, 675, 1.5], [.22, 790, 1.8], [.08, 900, 2.3]], fire = 0, burn = 0, flame = 0, surge = 0;
  function turbo() {
    if (burn > TURBO[fire][2] - .3) return; // it has only just lit
    var r = Math.random(); fire = r < TURBO[2][0] ? 2 : r < TURBO[2][0] + TURBO[1][0] ? 1 : 0;
    burn = TURBO[fire][2];
  }
  function hop(m, name) { m.g = 8 * m.h / (m.T * m.T); m.vy = m.v0 = 4 * m.h / m.T; m.air = .01; m.trick = name; m.act = -1; }
  function perform(m) {
    if (m.air > 0 || m.act >= 0) return;
    var name = m.tricks[m.count++ % m.tricks.length];
    if (name === 'turbo') { turbo(); return; }
    m.name = name; m.until = clock + (m.hold || 1.2);
    if (m.hold) { m.act = 0; m.trick = name; } else hop(m, name);
  }
  function press(e) {
    played = true; nextShow = clock + 12;
    var x = e && e.clientX !== undefined ? (e.clientX - canvas.getBoundingClientRect().left) / scale : -1, best = null, near = 1e9;
    if (x >= 0) crew.forEach(function (m) { var c = Crew[m.who], d = Math.abs(at(m) - x); if (c && d < (c.halfW || 50) * size1() && d < near) { near = d; best = m; } });
    if (best) perform(best);
    else crew.forEach(function (m) { m.wait = m.off / 352 * .55; }); // everyone, one after another
    if (!reduce) wake();
  }
  function move(m, dt) {
    if (m.wait >= 0 && (m.wait -= dt) < 0) { m.wait = -1; perform(m); }
    m.land = Math.max(0, m.land - dt / .45);
    if (m.air > 0) {
      m.air += m.vy * dt; m.vy -= m.g * dt; m.p = m.k = Math.max(0, Math.min(1, (1 - m.vy / m.v0) / 2));
      if (m.air <= 0) { m.air = m.vy = m.k = m.p = 0; m.land = 1; m.trick = ''; }
    } else if (m.act >= 0) {
      m.act += dt; m.p = m.act / m.hold;
      if (m.p >= 1) { m.act = -1; m.p = 0; m.trick = ''; }
    }
  }

  function size() {
    if (!canvas.clientWidth) return; // hidden when a phone is on its side
    var d = Math.min(window.devicePixelRatio || 1, 2);
    // a phone's address bar sliding away fires resize over and over; only a real change is worth a new canvas
    if (W && d === dpr && canvas.width === Math.round(canvas.clientWidth * d) && canvas.height === Math.round(canvas.clientHeight * d)) return;
    dpr = d;
    var before = W ? place() : LA + 40;
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); scale = canvas.clientHeight / H; W /= scale;
    dist = before - leadX();
    draw();
  }

  // the three rows of hills are painted ahead of time, one per gap, instead of all inside the first frame
  function warm(valley) {
    if (!warmed && valley && W) {
      warmed = 1;
      if (reduce || sheet || !valley.warm) warmed = 2;
      else [0, 1, 2, 3].forEach(function (i) { Crew.slow(function () { if (i < 3) valley.warm(ctx, W, dist, i); else { warmed = 2; if (!root.contains('load')) draw(); } }); });
    }
    return warmed === 2;
  }

  /* ── phones ── The hills, the grass and the blades in front are still pictures, each row its own layer that the graphics chip
     slides along. Only the rider is drawn again for every frame. */
  var sheet = null, rows = null, building = false;
  if (coarse && !reduce) {
    sheet = document.createElement('div'); sheet.className = 'scene layers';
    canvas.parentNode.insertBefore(sheet, canvas); sheet.appendChild(canvas); canvas.className = 'rider';
  }
  function row(strip, before, speed) {
    var el = document.createElement('div'), r = { el: el, speed: speed, bits: [], loop: strip.w * strip.tiles.length, x: null };
    el.className = 'row'; sheet.insertBefore(el, before);
    strip.tiles.forEach(function (c, i) { hang(r, c, i * strip.w, strip.top, strip.wide, strip.h); });
    return r;
  }
  function hang(r, c, x, y, w, h) {
    c.style.width = w * scale + 'px'; c.style.height = h * scale + 'px'; c.style.top = y * scale + 'px';
    r.el.appendChild(c); r.bits.push({ c: c, x: x, w: w, lap: -1 });
  }
  function build(valley, ground) {
    var g, at = W, d = window.devicePixelRatio || 1, fit = function (n) { return Math.round(n * scale) / scale; }, made = [];
    building = true;
    [0, 1, 2].forEach(function (n) { Crew.slow(function () { made[n] = valley.strip && valley.strip(n, at, dpr * scale, fit); }); });
    Crew.slow(function () { g = ground.strips ? ground.strips() : null; });
    Crew.slow(function () {
      building = false;
      if (at !== W || !g) { if (!g) rows = []; return; }
      if (rows) rows.forEach(function (r) { r.el.remove(); });
      rows = made.map(function (s, n) { return s && row(s, canvas, [.06, .14, .3][n]); }).filter(Boolean);
      var hill = row(g.hill, canvas, 1), t = g.tree;
      if (t) { hang(hill, t.c, t.x, t.y, t.w, t.h); hill.el.insertBefore(t.c, hill.el.firstChild); }
      rows.push(hill);
      if (g.blades.tiles.length) rows.push(row(g.blades, null, 1));
      rows.wide = at; rows.px = Math.min(d, 3);
      draw();
    });
  }
  function slide(r) {
    var d = ((dist * r.speed) % r.loop + r.loop) % r.loop, x = -Math.round(d * scale * rows.px) / rows.px;
    r.bits.forEach(function (b) { // whatever has gone off the left end waits at the right
      var lap = b.x + b.w <= d ? 1 : 0;
      if (lap !== b.lap) { b.lap = lap; b.c.style.left = (b.x + lap * r.loop) * scale + 'px'; }
    });
    if (x !== r.x) { r.x = x; r.el.style.transform = 'translate3d(' + x + 'px,0,0)'; }
  }

  function draw() {
    if (!W || !canvas.clientWidth) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = 1;
    var valley = up('valley'), ground = up('ground'), c = size1(), labels = [], broke = false;
    if (sheet) {
      if (valley && ground && !building && (!rows || rows.wide && rows.wide !== W)) build(valley, ground);
      if (!rows) return;
      rows.forEach(slide);
      if (valley && valley.birds) valley.birds(ctx, W, dist * .05, clock);
      if (ground.flies) ground.flies(ctx, W, dist, clock);
    } else if (valley && ground && warm(valley)) valley.draw(ctx, W, H, dist, clock); // the hills arrive with the grass that hides their feet
    if (ground) {
      if (!sheet) ground.draw(ctx, W, H, dist, clock);
      crew.forEach(function (m) {
        var who = up(m.who); if (!who) return;
        var x = at(m), b = Math.abs(who.back) * c, f = Math.abs(who.front) * c, yb = ground.y(dist + x - b), yf = ground.y(dist + x + f);
        var tilt = Math.atan2(yf - yb, b + f), y = yb + (yf - yb) * b / (b + f), s = m.s;
        s.t = clock; s.dist = (dist + x) / c; s.v = vel; s.air = m.air; s.k = m.k; s.vy = m.vy; s.slope = tilt; s.trick = m.trick; s.p = m.p; s.land = m.land; s.fire = fire; s.boost = m.who === 'elephant' ? flame : 0;
        ctx.save(); ctx.translate(x, y - m.air * c); ctx.rotate(tilt * (m.air > 0 ? .5 : 1)); ctx.scale(c, c);
        try { who.draw(ctx, s); } catch (e) { who.ready = false; broke = true; }
        ctx.restore();
        if (clock < m.until) labels.push([x, y - (m.air + who.top + 6 + (m.lift || 0)) * c, m.name]);
        else if (!solo && m === lead && !played && !(m.air > 0) && !canvas.hasAttribute('data-quiet') && !root.contains('load')) labels.push([x, y - (who.top + 6) * c, (coarse ? 'tap' : 'space, or tap') + ' us']);
      });
      if (broke) { canvas.width = canvas.width; draw(); return; } // one broken animal sits out, the rest ride on
      if (!sheet) ground.front(ctx, W, H, dist, clock);
      labels.forEach(function (l) { label(l[0], l[1], l[2]); });
    }
    if (milesEl) {
      var n = Math.round(Math.max(0, Math.min(1, (place() - LA) / (MIT - LA))) * MILES);
      if (n !== shown && (reduce || performance.now() - told > 200 || n === MILES || !n)) { shown = n; told = performance.now(); milesEl.textContent = n.toLocaleString('en-US'); }
    }
  }
  function label(x, y, text) {
    ctx.font = '500 11px "JetBrains Mono", monospace';
    var w = ctx.measureText(text).width + 12; y = Math.max(18, y); x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
    ctx.fillStyle = ACCENT; ctx.fillRect(x - w / 2, y - 17, w, 17);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, x, y - 8);
  }

  function frame(now) {
    raf = 0;
    if (root.contains('load') && !root.contains('scene-in')) { // still hidden behind the load-in
      last = now; go();
      if (sheet && !rows) { if (!building) draw(); } else if (!primed && warm(up('valley')) && up('ground') && crew.every(function (m) { return up(m.who); })) { // one unseen frame, so
        primed = true;
        Crew.slow(draw);
      } // the wipe starts with every picture already on the graphics card
      return;
    }
    if (now > last) pace += (Math.min(now - last, 60) - pace) * .02;
    if (pace > 21) Crew.lite = true; // under 48 frames a second for a while: valley.js takes a cheaper path
    var dt = Math.max(0, Math.min((now - last) / 1000, .05)); last = now; clock += dt;
    burn = Math.max(0, burn - dt);
    flame += ((burn > 0 ? 1 : 0) - flame) * Math.min(1, dt * (burn > 0 ? 11 : 6)); if (flame < .01) flame = 0;
    surge += (flame * Math.min(70, W * .07) - surge) * Math.min(1, dt * 4); // it pulls ahead, then eases back
    var want = burn > 0 ? TURBO[fire][1] : SPEED;
    if (goal !== null) {
      var left = goal - (dist + leadX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED; } else want = Math.max(-1300, Math.min(1300, left * 2.2));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null || burn > 0 ? 6 : 3));
    dist += vel * dt;
    if (!solo && clock > nextShow && goal === null) { nextShow = clock + 6; perform(crew.length < 4 ? crew[turn++ % crew.length] : crew[[3, 2, 0, 1][turn++ % 4]]); } // someone shows off now and then
    crew.forEach(function (m) { move(m, dt); });
    draw(); go();
  }
  function go() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame); }
  function wake() { last = performance.now(); go(); }

  function travel(to) {
    var target = Math.floor((dist + leadX()) / LAP) * LAP + to;
    if (target < dist + leadX()) target += LAP; // always onward, never in reverse
    if (reduce) { dist = target - leadX(); draw(); return; }
    goal = target; wake();
  }
  document.querySelectorAll('[data-travel]').forEach(function (b) {
    b.addEventListener('click', function () { travel(b.getAttribute('data-travel') === 'mit' ? MIT : LA); });
  });
  canvas.addEventListener('pointerdown', press);
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('button, .tile, input, textarea')) return; // space still presses real buttons
    if (!milesEl && document.documentElement.scrollHeight > window.innerHeight + 4) return; // on a long page space still scrolls
    e.preventDefault(); press();
  });
  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(canvas.clientWidth - W * scale) > .5) size(); }).observe(canvas);
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', wake);
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(canvas);
  if (reduce) { played = true; var tries = 0, still = setInterval(function () { draw(); if (++tries > 60 || crew.every(function (m) { return up(m.who); }) && up('ground') && up('valley')) clearInterval(still); }, 250); }
  size(); wake();
})();
