/* The scene at the bottom of every page: four animals crossing a grassy valley from Los Angeles to Cambridge.
   A beaver on a skateboard, a running fox, a bear on a Segway and an elephant on a chopper. Each one lives in its own
   file in crew/ (the painted art as a .webp, and how it moves as a .js). This file moves them over the hills.
   Tap one for its trick. Space, or a tap anywhere else, sets off all four. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d'), root = document.documentElement.classList, milesEl = document.getElementById('miles');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  var H = 250, LAP = 2720, LA = 300, MIT = 2400, SPEED = 118, MILES = 2589, ACCENT = '#a31f34';

  var me = document.currentScript, tag = me && me.src.indexOf('?') > 0 ? me.src.slice(me.src.indexOf('?')) : '';
  var Crew = window.Crew = window.Crew || {};
  Crew.src = function (f) { return '/crew/' + f + tag; };
  ['valley', 'ground', 'elephant', 'bear', 'fox', 'beaver'].forEach(function (n) {
    var s = document.createElement('script'); s.src = Crew.src(n + '.js'); s.async = true; document.head.appendChild(s);
  });
  function up(n) { return Crew[n] && Crew[n].ready ? Crew[n] : null; }

  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true, shown = -1;
  var played = false, nextShow = 4, turn = 0;
  // off: how far behind the beaver. T, h: how long and how high it jumps. hold: how long a trick on the ground lasts
  function member(o) { o.air = o.vy = o.g = o.k = o.land = o.p = 0; o.trick = o.name = ''; o.act = o.wait = -1; o.count = o.until = 0; o.s = {}; return o; }
  var crew = [
    member({ who: 'elephant', off: 352, T: 1, h: 20, hold: 1.7, tricks: ['wheelie'] }),
    member({ who: 'bear', off: 212, T: .8, h: 34, tricks: ['360'] }),
    member({ who: 'fox', off: 112, T: .8, h: 48, tricks: ['front flip'] }),
    member({ who: 'beaver', off: 0, T: .8, h: 52, tricks: ['ollie', 'kickflip'] })
  ], lead = crew[3];
  function size1() { return Math.min(.92, W / 535); } // the whole team fits on a phone
  function leadX() { var c = size1(); return Math.max(460 * c, Math.min(W * .44, 760, W - 58 * c)); }
  function at(m) { return leadX() - m.off * size1(); }
  function place() { return ((dist + leadX()) % LAP + LAP) % LAP; }

  function hop(m, name) { m.g = 8 * m.h / (m.T * m.T); m.vy = m.v0 = 4 * m.h / m.T; m.air = .01; m.trick = name; m.act = -1; }
  function perform(m) {
    if (m.air > 0 || m.act >= 0) return;
    var name = m.tricks[m.count++ % m.tricks.length]; m.name = name; m.until = clock + 1.2;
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
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var before = W ? place() : LA + 40;
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); scale = canvas.clientHeight / H; W /= scale;
    dist = before - leadX();
    draw();
  }

  function draw() {
    if (!W || !canvas.clientWidth) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high';
    var valley = up('valley'), ground = up('ground'), c = size1(), labels = [];
    if (valley) valley.draw(ctx, W, H, dist, clock);
    if (ground) {
      ground.draw(ctx, W, H, dist, clock);
      crew.forEach(function (m) {
        var who = up(m.who); if (!who) return;
        var x = at(m), b = Math.abs(who.back) * c, f = Math.abs(who.front) * c, yb = ground.y(dist + x - b), yf = ground.y(dist + x + f);
        var tilt = Math.atan2(yf - yb, b + f), y = yb + (yf - yb) * b / (b + f), s = m.s;
        s.t = clock; s.dist = (dist + x) / c; s.v = vel; s.air = m.air; s.k = m.k; s.vy = m.vy; s.slope = tilt; s.trick = m.trick; s.p = m.p; s.land = m.land;
        ctx.save(); ctx.translate(x, y - m.air * c); ctx.rotate(tilt * (m.air > 0 ? .5 : 1)); ctx.scale(c, c); who.draw(ctx, s); ctx.restore();
        if (clock < m.until) labels.push([x, y - (m.air + who.top + 6) * c, m.name]);
        else if (m === lead && !played && !(m.air > 0) && !canvas.hasAttribute('data-quiet') && !root.contains('load')) labels.push([x, y - (who.top + 6) * c, coarse ? 'tap us' : 'space, or tap us']);
      });
      ground.front(ctx, W, H, dist, clock);
      labels.forEach(function (l) { label(l[0], l[1], l[2]); });
    }
    if (milesEl) {
      var n = Math.round(Math.max(0, Math.min(1, (place() - LA) / (MIT - LA))) * MILES);
      if (n !== shown) { shown = n; milesEl.textContent = n.toLocaleString('en-US'); }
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
    if (root.contains('load') && !root.contains('scene-in')) { last = now; go(); return; } // still hidden behind the load-in
    var dt = Math.max(0, Math.min((now - last) / 1000, .05)); last = now; clock += dt;
    var want = SPEED;
    if (goal !== null) {
      var left = goal - (dist + leadX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED; } else want = Math.max(-1300, Math.min(1300, left * 2.2));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null ? 6 : 3));
    dist += vel * dt;
    if (clock > nextShow && goal === null) { nextShow = clock + 6; perform(crew[[3, 2, 0, 1][turn++ % 4]]); } // someone shows off now and then
    crew.forEach(function (m) { move(m, dt); });
    draw(); go();
  }
  function go() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame); }
  function wake() { last = performance.now(); go(); }

  function travel(to) {
    var target = Math.floor((dist + leadX()) / LAP) * LAP + to;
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
  if (reduce) { var tries = 0, still = setInterval(function () { draw(); if (++tries > 60 || crew.every(function (m) { return up(m.who); }) && up('ground') && up('valley')) clearInterval(still); }, 250); }
  size(); wake();
})();
