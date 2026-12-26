/* A pelican gliding from Los Angeles to Cambridge along the bottom of the home page, over waves and a pier.
   Space or a tap makes it dive for a fish. One canvas, no libraries. Pauses when the tab is hidden. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.Sketch || !window.Path2D) return;
  var ctx = canvas.getContext('2d'), S = window.Sketch, K = S.colors, root = document.documentElement.classList;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = window.matchMedia('(pointer: coarse)').matches;
  var milesEl = document.getElementById('miles');
  // the drawing is H tall with the sea at SEA. The trip runs from LA to MIT along a lap that repeats
  var H = 250, SEA = 204, CRUISE = 104, LAP = 2700, LA = 300, MIT = 2400, SPEED = 58, MILES = 2589;
  var INK = K.INK;

  function ops(fn, seed) { var p = S.Pen(seed); fn(p); return p.ops.map(function (o) { return { p: new Path2D(o.d), s: o.s, f: o.f, w: o.w }; }); }
  function paint(list) {
    list.forEach(function (o) {
      if (o.f) { ctx.fillStyle = o.f; ctx.fill(o.p); }
      if (o.s) { ctx.strokeStyle = o.s; ctx.lineWidth = o.w; ctx.stroke(o.p); }
    });
  }

  /* ── the pier: x from 0 to 470, deck 46 above the water, a wheel at the end ── */
  var PIER = 400, PIERW = 490, DECK = SEA - 46, WX = 392, WY = DECK - 56, WR = 44;
  var pier = ops(function (p) {
    for (var x = 14; x < 462; x += 32) {
      p.line(x, DECK + 6, x - 1, SEA + 9, { w: 1.7 }); p.line(x + 6, DECK + 6, x + 6, SEA + 9, { w: 1.2 });
      if (x < 430) p.line(x + 6, DECK + 9, x + 31, SEA - 4, { w: 1, s: '#8c8c8c' });
    }
    p.poly([[0, DECK], [466, DECK], [466, DECK + 7], [0, DECK + 7]], { w: 1.6 });
    p.line(0, DECK - 13, 330, DECK - 13, { w: 1.2 });
    for (x = 4; x < 332; x += 15) p.line(x, DECK - 13, x, DECK, { w: 1 });
    // bait shop
    p.rect(176, DECK - 34, 62, 34); p.poly([[168, DECK - 33], [178, DECK - 52], [236, DECK - 52], [246, DECK - 33]], { f: '#fff' });
    p.hatch(178, DECK - 50, 58, 15, 6, { s: K.ACCENT, w: 1.3 });
    p.rect(184, DECK - 26, 16, 12, { w: 1.1 }); p.rect(212, DECK - 26, 15, 26, { w: 1.1 });
    [[60, 0], [130, 0], [286, 0]].forEach(function (l) { p.line(l[0], DECK, l[0], DECK - 44, { w: 1.4 }); p.oval(l[0], DECK - 48, 4, 4.500, { f: '#ffe08a', w: 1.2 }); });
    // wheel legs
    p.line(WX, WY, WX - 22, DECK, { w: 1.7 }); p.line(WX, WY, WX + 22, DECK, { w: 1.7 });
  }, 23);
  var rim = ops(function (p) {
    p.oval(0, 0, WR, WR, { w: 1.5 }); p.oval(0, 0, WR - 6, WR - 6, { w: 1 });
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; p.line(0, 0, Math.cos(a) * WR, Math.sin(a) * WR, { w: 1, s: '#777' }); }
    p.oval(0, 0, 4, 4, { f: '#fff', w: 1.3 });
  }, 9);
  var cabins = [K.ACCENT, '#fff', '#ffd65c', '#fff', K.BLUE, '#fff', K.ACCENT, '#fff'];
  function drawPier(t) {
    paint(pier);
    ctx.save(); ctx.translate(WX, WY); ctx.save(); ctx.rotate(t * .12); paint(rim); ctx.restore();
    ctx.lineWidth = 1.2; ctx.strokeStyle = INK;
    cabins.forEach(function (f, i) {
      var a = t * .12 + i * Math.PI / 4, x = Math.cos(a) * WR, y = Math.sin(a) * WR;
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(x - 5, y + 2); ctx.lineTo(x + 5, y + 2); ctx.quadraticCurveTo(x + 5, y + 10, x, y + 10); ctx.quadraticCurveTo(x - 5, y + 10, x - 5, y + 2); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
  }

  /* ── the sea: one swelling line, and short pen marks that drift under it ── */
  var marks = [];
  (function () {
    var p = S.Pen(41);
    [[15, .95, 78], [27, 1.1, 104], [39, 1.28, 132]].forEach(function (r) {
      for (var x = 0; x < 2600; x += r[2] * (.7 + p.rnd() * .8)) marks.push({ x: x, y: r[0] + p.rnd() * 5, k: r[1], w: 7 + p.rnd() * 6, n: p.rnd() > .55 ? 2 : 1, a: p.rnd() * 6 });
    });
  })();
  function swell(x, t) { return Math.sin(x / 46 + t * .9) * 2.2 + Math.sin(x / 19 - t * 1.3) * .9; }
  function sea(t) {
    // white below the line hides the feet of the pier and a diving bird
    ctx.beginPath(); ctx.moveTo(-4, H + 4);
    for (var x = -4; x <= W + 8; x += 6) ctx.lineTo(x, SEA + swell(x + dist, t));
    ctx.lineTo(W + 8, H + 4); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath();
    for (x = -4; x <= W + 8; x += 6) { var y = SEA + swell(x + dist, t); if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.strokeStyle = K.BLUE; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath();
    marks.forEach(function (m) {
      var span = 2600, x = ((m.x - dist * m.k) % span + span) % span - 40;
      if (x > W + 20) return;
      var y = SEA + m.y + Math.sin(t * 1.1 + m.a) * 1.6;
      ctx.moveTo(x, y);
      for (var i = 0; i < m.n; i++) { ctx.quadraticCurveTo(x + m.w * .5, y - 5, x + m.w, y); x += m.w; }
    });
    ctx.stroke();
  }

  /* ── the pelican. Faces right, origin at the middle of the body ── */
  var FEATHER = '#a99c90', DARK = '#6d625a', LIGHT = '#cfc5bb', BILL = '#f2b45c', POUCH = '#e58b52';
  function shape(d, fill, w) { var p = new Path2D(d); return { p: p, s: INK, f: fill, w: w || 1.5 }; }
  var bird = {
    tail: [shape('M-27 -5L-45 -7L-42 -2L-46 2L-28 4Z', DARK, 1.4)],
    feet: [shape('M-22 6L-33 9L-28 11Z', POUCH, 1.1)],
    body: [shape('M-31 -3C-22 -12 -2 -14 12 -9C20 -6 21 2 13 7C0 13 -20 10 -31 -3Z', FEATHER), { p: new Path2D('M-14 5C-6 8 4 8 11 4M-18 1C-15 3 -12 4 -9 4'), s: DARK, w: 1 }],
    // folded back on itself, the way they fly
    neck: [shape('M8 -8C14 -10 15 -17 17 -22C19 -28 28 -30 32 -25C35 -21 32 -16 28 -14C24 -11 22 -4 15 1C10 1 7 -4 8 -8Z', '#fff'), { p: new Path2D('M12 -7C17 -9 19 -14 20 -18'), s: '#8b7f75', w: 3 }],
    crown: [{ p: new Path2D('M19 -24C21 -29 28 -30 31 -26C27 -26 23 -25 19 -24Z'), s: null, f: '#ffd65c', w: 1 }],
    bill: [shape('M31 -21C44 -19 58 -14 70 -8L69 -5C56 -8 42 -12 29 -15Z', BILL, 1.4)],
    eye: [{ p: new Path2D('M27.500 -22.500a1.300 1.300 0 1 0 .1 0Z'), s: null, f: INK, w: 1 }]
  };
  // f is how high the wing is (1 up, -1 down), fold 0 spread to 1 tucked for the dive
  function wing(f, fold, fill, far) {
    var tx = -20 - fold * 34 - Math.abs(f) * 4, ty = -6 - (f * 56) * (1 - fold) - fold * 6, ex = 9 - fold * 14, ey = -10 - f * 30 * (1 - fold) - fold * 5;
    var rx = far ? 5 : 0, bx = -19 + rx, by = -3;
    ctx.beginPath(); ctx.moveTo(11 + rx, -7);
    ctx.quadraticCurveTo(ex + 7 + rx, ey, tx + 10 + rx, ty - 2 * (f < 0 ? -1 : 1));
    // fingers at the tip
    for (var i = 0; i < 4; i++) { var u = i / 4, v = (i + 1) / 4; ctx.lineTo(tx - 7 + rx + (bx - tx) * u * .45, ty + (by - ty) * u * .62 + 1); ctx.lineTo(tx + 1 + rx + (bx - tx) * v * .45, ty + (by - ty) * v * .62); }
    ctx.quadraticCurveTo((tx + bx) / 2 + 2 + rx, (ty + by * 2) / 3, bx, by);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    if (far) return;
    ctx.beginPath(); ctx.lineWidth = 1; ctx.strokeStyle = DARK;
    for (i = 1; i < 4; i++) { var k = i / 4.200; ctx.moveTo(8 - i * 5, -7 + (ey + 8) * .35 * k); ctx.quadraticCurveTo((8 - i * 5 + tx) / 2 + 4, (-7 + ty) / 2 + i * 1.500, tx + 9 + (bx - tx) * k * .5, ty + (by - ty) * k * .68 + 3); }
    ctx.stroke();
  }
  function pelican(x, y, turn, f, fold, full) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.12, 1.12); ctx.rotate(turn);
    wing(f * .9 + .06, fold, LIGHT, true);
    paint(bird.tail); paint(bird.feet); paint(bird.body);
    // the pouch hangs lower with a fish in it
    var sag = 3 + full * 11;
    ctx.beginPath(); ctx.moveTo(29, -15); ctx.quadraticCurveTo(43, -9 + sag, 68, -6); ctx.quadraticCurveTo(48, -12, 29, -15); ctx.fillStyle = POUCH; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke();
    if (full > .3) { ctx.beginPath(); ctx.moveTo(47, -8); ctx.lineTo(44, 4); ctx.lineTo(39, 8); ctx.moveTo(44, 4); ctx.lineTo(49, 8); ctx.strokeStyle = K.BLUE; ctx.lineWidth = 2; ctx.stroke(); }
    paint(bird.neck); paint(bird.crown); paint(bird.bill); paint(bird.eye);
    wing(f, fold, FEATHER, false);
    ctx.restore();
  }

  /* ── motion ── */
  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true, shown = -1;
  var dive = -1, full = 0, wet = false, drops = [], played = false, nextDive = 13, tagText = '', tagUntil = 0, caught = 0;
  function birdX() { return Math.max(92, Math.min(W * .3, 470)); }
  function place() { return ((dist + birdX()) % LAP + LAP) % LAP; }
  function smooth(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }

  // seconds into a dive: lift, fold, drop, under, then up and away with the catch
  var LIFT = .42, HIT = 1.02, OUT = 1.42, HOME = 3.1;
  function pose() {
    var bob = Math.sin(clock * 1.1) * 5 + Math.sin(clock * .43) * 3, rest = CRUISE + bob;
    // mostly a glide, with a few beats every so often
    var beat = (clock % 6.5) < 1.7 || goal !== null, amp = beat ? smooth(Math.min(clock % 6.5, 1.7 - clock % 6.5) * 4) : 0;
    if (goal !== null) amp = 1;
    var f = .34 + Math.sin(clock * .9) * .05 + amp * (Math.sin(clock * 7.5) * .62 - .12);
    if (dive < 0) return { y: rest, turn: Math.cos(clock * 1.1) * .035 - .03, f: f, fold: 0 };
    if (dive < LIFT) { var a = smooth(dive / LIFT); return { y: rest - 14 * a, turn: -.22 * Math.sin(a * Math.PI) + .5 * a * a, f: .34 + .5 * a, fold: a * a * .5 }; }
    if (dive < HIT) { var b = (dive - LIFT) / (HIT - LIFT); return { y: rest - 14 + (SEA + 46 - rest + 14) * b * b, turn: .5 + .72 * smooth(b * 1.4), f: .7, fold: .5 + .5 * smooth(b * 1.8) }; }
    if (dive < OUT) return { y: SEA + 70, turn: 0, f: .3, fold: .6 };
    var c = (dive - OUT) / (HOME - OUT), e = 1 - Math.pow(1 - c, 2.4);
    return { y: SEA + 34 + (rest - SEA - 34) * e, turn: -.42 * (1 - e) - .03, f: .2 + Math.sin((dive - OUT) * 12) * .75 * (1 - c * c) + c * c * .14, fold: .35 * (1 - smooth(c * 4)) };
  }
  function splash(n, push) {
    for (var i = 0; i < n; i++) drops.push({ x: dist + birdX() + (Math.random() - .3) * 34, y: SEA, vx: vel + (Math.random() - .5) * 150, vy: -(60 + Math.random() * push), r: 1.2 + Math.random() * 2, t: 0 });
    drops.push({ ring: true, x: dist + birdX() + 14, y: SEA + 2, t: 0 });
  }
  function plunge() { if (dive < 0) { dive = 0; wet = false; } }
  function press() { played = true; plunge(); if (!reduce) wake(); }

  function size() {
    if (!canvas.clientWidth) return; // hidden when a phone is on its side
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var before = W ? place() : LA;
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); scale = canvas.clientHeight / H; W /= scale;
    dist = before - birdX();
    draw();
  }

  function draw() {
    if (!W || !canvas.clientWidth) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var x = Math.floor(dist / LAP) * LAP + PIER - dist; x < W; x += LAP) if (x > -PIERW) { ctx.save(); ctx.translate(x, 0); drawPier(clock); ctx.restore(); }
    var p = pose(), bx = birdX();
    pelican(bx, p.y, p.turn, p.f, p.fold, full);
    sea(clock);
    // its shadow on the water
    var near = 1 - Math.min(1, (SEA - p.y) / 130);
    if (dive < HIT || dive > OUT + .2) { ctx.strokeStyle = '#b9cbe4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx - 20 - near * 8, SEA + 13); ctx.quadraticCurveTo(bx, SEA + 16, bx + 24 + near * 8, SEA + 13); ctx.stroke(); }
    ctx.strokeStyle = K.BLUE;
    drops.forEach(function (d) {
      if (d.ring) { ctx.globalAlpha = 1 - d.t; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(d.x - dist, d.y, 10 + d.t * 46, 2 + d.t * 6, 0, 0, 7); ctx.stroke(); }
      else { ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(d.x - dist, d.y, d.r, 0, 7); ctx.fill(); ctx.stroke(); }
    });
    ctx.globalAlpha = 1;
    if (clock < tagUntil) label(bx + 6, p.y - 62, tagText);
    else if (!played && dive < 0 && !root.contains('load')) label(bx + 6, p.y - 62, coarse ? 'tap to dive' : 'space to dive');
    if (milesEl) {
      var m = Math.round(Math.max(0, Math.min(1, (place() - LA) / (MIT - LA))) * MILES);
      if (m !== shown) { shown = m; milesEl.textContent = m.toLocaleString('en-US'); }
    }
  }
  function label(x, y, text) {
    ctx.font = '500 11px "JetBrains Mono", monospace';
    var w = ctx.measureText(text).width + 12; y = Math.max(18, y);
    ctx.fillStyle = K.ACCENT; ctx.fillRect(x - w / 2, y - 17, w, 17);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, x, y - 8);
  }

  function frame(now) {
    raf = 0;
    if (root.contains('load') && !root.contains('scene-in')) { last = now; go(); return; } // still hidden behind the load-in
    var dt = Math.min((now - last) / 1000, .05); last = now; clock += dt;
    var want = SPEED;
    if (goal !== null) {
      var left = goal - (dist + birdX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED; } else want = Math.max(-1300, Math.min(1300, left * 2.2));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null ? 6 : 3));
    dist += vel * dt;
    if (!played && goal === null && clock > nextDive) { plunge(); nextDive = clock + 17; } // fishes by itself until someone takes over
    if (dive >= 0) {
      dive += dt;
      if (!wet && dive > HIT - .12) { wet = true; splash(12, 130); }
      if (dive > OUT && full === 0) { full = 1; splash(7, 80); if (played) { caught++; tagText = caught > 1 ? caught + ' fish' : 'got one'; tagUntil = clock + 1.6; } }
      if (dive > HOME) dive = -1;
    } else if (full) full = Math.max(0, full - dt * .8); // swallowed
    drops = drops.filter(function (d) {
      d.t += dt * (d.ring ? 1.1 : 1);
      if (d.ring) return d.t < 1;
      d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 420 * dt; return d.y < SEA + 4;
    });
    draw(); go();
  }
  function go() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame); }
  function wake() { last = performance.now(); go(); }

  function travel(to) {
    var target = Math.floor((dist + birdX()) / LAP) * LAP + to;
    if (reduce) { dist = target - birdX(); draw(); return; }
    goal = target; wake();
  }
  document.querySelectorAll('[data-travel]').forEach(function (b) {
    b.addEventListener('click', function () { travel(b.getAttribute('data-travel') === 'mit' ? MIT : LA); });
  });
  canvas.addEventListener('pointerdown', press);
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('button, .tile, input, textarea')) return; // space still presses real buttons
    e.preventDefault(); press();
  });
  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(canvas.clientWidth - W * scale) > .5) size(); }).observe(canvas);
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', wake);
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(canvas);
  size(); wake();
})();
