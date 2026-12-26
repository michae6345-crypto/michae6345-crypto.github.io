/* The strip along the bottom of the home page: a beaver skating from Los Angeles to MIT.
   Canvas, no libraries. Pauses when it is off screen or the tab is hidden. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.Sketch || !window.Path2D) return;
  var ctx = canvas.getContext('2d'), S = window.Sketch, K = S.colors, D = S.draw;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var H = 200, G = 158, LAP = 4300, SPEED = 74, MILES = 2589;
  var LA = 330, MIT = 3560; // where along the road each end of the trip is
  var milesEl = document.getElementById('miles');

  /* ── lay out the road ── */
  var things = [];
  function put(x0, x1, fn, seed) {
    var p = S.Pen(seed || Math.round(x0 * 13 + 11)); fn(p);
    things.push({ x0: x0, x1: x1, ops: p.ops.map(function (o) { return { p: new Path2D(o.d), s: o.s, f: o.f, w: o.w }; }) });
  }
  put(40, 320, function (p) { D.observatory(p, 170, G); });
  put(380, 660, function (p) {
    D.tower(p, 398, G, 26, 46); D.tower(p, 420, G, 30, 78, 'slant'); D.tower(p, 472, G, 34, 100, 'crown');
    D.tower(p, 448, G, 28, 62); D.tower(p, 512, G, 28, 70); D.tower(p, 536, G, 32, 54, 'hall'); D.tower(p, 574, G, 26, 38);
  });
  [[20, 74, -7], [340, 92, 9], [366, 70, -6], [650, 84, 6], [704, 100, -8], [742, 76, 8], [838, 92, 7], [930, 70, -6]].forEach(function (a) {
    put(a[0] - 46, a[0] + 46, function (p) { D.palm(p, a[0], G, a[1], a[2]); });
  });
  put(1080, 1290, function (p) { D.mesa(p, 1090, G, 190, 58); });
  put(1330, 1470, function (p) { D.mesa(p, 1340, G, 120, 38); });
  [[1050, 38], [1310, 50], [1490, 34], [1580, 46]].forEach(function (a) { put(a[0] - 20, a[0] + 20, function (p) { D.cactus(p, a[0], G, a[1]); }); });
  put(1650, 1900, function (p) { D.mountain(p, 1660, G, 200, 82); });
  put(1770, 2080, function (p) { D.mountain(p, 1780, G, 250, 112); });
  put(1960, 2170, function (p) { D.mountain(p, 1970, G, 180, 70); });
  [[1680, 36], [1702, 28], [1880, 40], [2060, 34], [2150, 42], [2172, 30]].forEach(function (a) { put(a[0] - 16, a[0] + 16, function (p) { D.pine(p, a[0], G, a[1]); }); });
  put(2230, 2560, function (p) { D.wheat(p, 2240, G, 300); });
  var turbines = [[2290, 84], [2390, 100], [2500, 78]];
  put(2640, 2900, function (p) { [[2650, 62], [2690, 70], [2730, 60], [2770, 68], [2810, 62]].forEach(function (a) { D.rowhouse(p, a[0], G, 38, a[1]); }); });
  [[2625, 40], [2872, 46], [2910, 36]].forEach(function (a) { put(a[0] - 18, a[0] + 18, function (p) { D.pine(p, a[0], G, a[1]); }); });
  put(MIT - 260, MIT + 20, function (p) { D.dome(p, MIT - 120, G, 1.12); });
  [[MIT - 284, 40], [MIT + 44, 44], [MIT + 66, 32]].forEach(function (a) { put(a[0] - 18, a[0] + 18, function (p) { D.pine(p, a[0], G, a[1]); }); });
  [[2990, 6], [3110, 14], [3215, 8], [3760, 12], [3900, 6], [4060, 14]].forEach(function (a) { put(a[0] - 16, a[0] + 16, function (p) { D.boat(p, a[0], G - 3 - a[1] * .3); }); });

  // road, tufts, and water where there is a river
  var groundPen = S.Pen(91), roadPts = [];
  for (var x = 0; x < LAP; x += 60) roadPts.push([x, x ? G + (groundPen.rnd() - .5) * 1.2 : G]);
  roadPts.push([LAP, G]);
  groundPen.curve(roadPts, { j: 0, w: 1.7 });
  var dash = '', tuft = '', wave = '';
  for (x = 10; x < LAP; x += 46) dash += 'M' + x + ' ' + (G + 13 + groundPen.rnd()) + 'h' + (16 + groundPen.rnd() * 8);
  for (x = 14; x < LAP - 20; x += 34 + groundPen.rnd() * 60) {
    var wet = (x > 2940 && x < 3260) || (x > 3680 && x < 4180);
    if (wet) continue;
    tuft += 'M' + x + ' ' + (G + 26 + groundPen.rnd() * 9) + 'l2 -5m2 5l0 -6m3 6l3 -4';
  }
  [[2940, 3260], [3680, 4180]].forEach(function (r) {
    for (var a = r[0]; a < r[1]; a += 24 + groundPen.rnd() * 18) wave += 'M' + a + ' ' + (G - 4 - groundPen.rnd() * 9) + 'q3.5 -4 7 0q3.5 3 7 0';
  });
  groundPen.add(dash, { s: K.GREY, w: 1.3 }); groundPen.add(tuft, { s: K.GREEN, w: 1.2 }); groundPen.add(wave, { s: K.BLUE, w: 1.3 });
  var ground = { ops: groundPen.ops.map(function (o) { return { p: new Path2D(o.d), s: o.s, f: o.f, w: o.w }; }) };

  function paint(ops) {
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i];
      if (o.f) { ctx.fillStyle = o.f; ctx.fill(o.p); }
      if (o.s) { ctx.strokeStyle = o.s; ctx.lineWidth = o.w; ctx.stroke(o.p); }
    }
  }

  function turbine(x, h, t) {
    ctx.strokeStyle = K.INK; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - 2.4, G); ctx.lineTo(x - 1, G - h); ctx.lineTo(x + 1, G - h); ctx.lineTo(x + 2.4, G); ctx.fill(); ctx.stroke();
    for (var i = 0; i < 3; i++) {
      var a = t * 1.3 + x + i * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a), L = 30;
      ctx.beginPath(); ctx.moveTo(x, G - h);
      ctx.quadraticCurveTo(x + c * L * .35 - s * 4, G - h + s * L * .35 + c * 4, x + c * L, G - h + s * L);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, G - h, 2.2, 0, 7); ctx.fill(); ctx.stroke();
  }

  /* ── the skater. Faces right, origin on the road under the board ── */
  var FUR = '#7d5236', FUR2 = '#a87a57', DARK = '#3b2618';
  function shape(d, fill, w) { var p = new Path2D(d); return { p: p, s: DARK, f: fill, w: w || 1.5 }; }
  var tail = [shape('M-13 -21C-22 -20 -32 -25 -41 -33C-46 -38 -44 -44 -37 -43C-27 -41 -18 -34 -11 -27Z', '#54392a')];
  var tailMarks = new Path2D('M-39 -38l6 -3M-35 -34l7 -5M-30 -30l7 -6M-25 -27l6 -6M-37 -42l12 12M-31 -42l12 12');
  var back = [shape('M-4 -18C-7 -14 -9 -13 -10 -11L-3 -11C-1 -13 2 -15 3 -18Z', FUR)];
  var body = [
    shape('M-14 -22C-17 -36 -8 -50 4 -50C13 -50 17 -40 15 -29C14 -19 8 -14 -2 -14C-9 -14 -13 -17 -14 -22Z', FUR),
    { p: new Path2D('M5 -45C12 -43 14 -36 12 -28C11 -21 7 -17 2 -17C5 -24 6 -36 5 -45Z'), s: null, f: FUR2, w: 1 },
    shape('M6 -19C9 -15 10 -14 9 -11L18 -11C19 -14 15 -15 14 -18Z', FUR)
  ];
  var head = [
    shape('M-3 -66C-5 -71 0 -74 3 -70Z', FUR, 1.3),
    shape('M-5 -57C-6 -68 4 -73 13 -70C19 -68 21 -64 24 -61C28 -59 28 -53 23 -51C17 -48 10 -46 5 -47C-1 -48 -4 -51 -5 -57Z', FUR),
    { p: new Path2D('M19 -54.500l5 -.7l.5 6.500l-4.800 .4Z'), s: DARK, f: '#fff', w: 1.1 },
    { p: new Path2D('M22 -61.500c3 -1.500 6 .5 5 3c-1 2 -5 1.500 -5 -3Z'), s: null, f: '#241610', w: 1 },
    { p: new Path2D('M12 -63.500a1.700 1.900 0 1 0 .1 0Z'), s: null, f: '#241610', w: 1 },
    { p: new Path2D('M14 -53C17 -52 20 -53 22 -55'), s: DARK, f: null, w: 1.2 }
  ];
  function scarf(t, lift) {
    var a = Math.sin(t * 7) * 2.4, b = Math.sin(t * 7 - 1) * 4;
    ctx.fillStyle = K.BRICK; ctx.strokeStyle = '#6d1322'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-3, -50);
    ctx.quadraticCurveTo(-14, -52 + a - lift, -25, -47 + b - lift * 1.5); ctx.lineTo(-24, -41 + b - lift * 1.5);
    ctx.quadraticCurveTo(-13, -45 + a - lift, -2, -45); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -51); ctx.quadraticCurveTo(5, -44, 16, -48); ctx.lineTo(15, -43); ctx.quadraticCurveTo(4, -38, -5, -45); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function arm(t, up) {
    ctx.save(); ctx.translate(2, -39); ctx.rotate(-.25 + Math.sin(t * 2.3) * .13 - up * 1.1);
    ctx.fillStyle = FUR; ctx.strokeStyle = DARK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-3, -3); ctx.quadraticCurveTo(9, -4, 19, 0); ctx.quadraticCurveTo(23, 3, 18, 5); ctx.quadraticCurveTo(7, 6, -2, 4); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function skater(x, t, dist, air, tilt, crouch) {
    ctx.save(); ctx.translate(x, G - air);
    // board
    ctx.save(); ctx.translate(0, -5); ctx.rotate(tilt);
    ctx.strokeStyle = K.INK; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-28, -9); ctx.quadraticCurveTo(-23, -5, -17, -5); ctx.lineTo(18, -5); ctx.quadraticCurveTo(24, -5, 29, -9.500); ctx.stroke();
    [-15, 16].forEach(function (wx) {
      ctx.lineWidth = 1.5; ctx.fillStyle = '#ffd65c'; ctx.beginPath(); ctx.arc(wx, .6, 4.200, 0, 7); ctx.fill(); ctx.stroke();
      var a = dist / 4.2; ctx.lineWidth = 1.1; ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 2.600, .6 - Math.sin(a) * 2.600); ctx.lineTo(wx + Math.cos(a) * 2.600, .6 + Math.sin(a) * 2.600); ctx.stroke();
    });
    ctx.restore();
    ctx.translate(0, air > 0 ? -Math.min(air * .1, 4) : 0); ctx.rotate(tilt * .5);
    ctx.save(); ctx.translate(0, -11); ctx.scale(1 + crouch * .08, 1 - crouch * .16); ctx.translate(0, 11);
    ctx.save(); ctx.translate(-12, -24); ctx.rotate(Math.sin(t * 3.1) * .07 - Math.min(air, 30) * .008); ctx.translate(12, 24);
    paint(tail); ctx.strokeStyle = '#8d6a52'; ctx.lineWidth = .9; ctx.stroke(tailMarks); ctx.restore();
    paint(back); paint(body);
    ctx.save(); ctx.translate(0, Math.sin(t * 4.200) * .7); paint(head); ctx.restore();
    scarf(t, Math.min(air, 30) * .2); arm(t, Math.min(air / 30, 1));
    ctx.restore(); ctx.restore();
  }

  /* ── motion ── */
  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true;
  var air = 0, vy = 0, crouch = 0, shown = -1;
  function beaverX() { return Math.max(84, Math.min(W * .3, 460)); }
  function place() { return ((dist + beaverX()) % LAP + LAP) % LAP; }
  function hop() { if (air === 0) { vy = 235; crouch = 0; } }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var before = W ? place() : LA - 90;
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); scale = canvas.clientHeight / H; W /= scale;
    dist = before - beaverX();
    draw();
  }

  function hills(par, base, amp, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.beginPath();
    for (var sx = 0; sx <= W + 8; sx += 8) {
      var u = (sx + dist * par) / 100;
      var y = base - amp * (.5 + .3 * Math.sin(u * .9) + .2 * Math.sin(u * 2.13 + 1) + .07 * Math.sin(u * 5.1));
      if (sx) ctx.lineTo(sx, y); else ctx.moveTo(sx, y);
    }
    ctx.stroke();
  }

  function draw() {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    hills(.25, G - 4, 40, '#d6d6d6');
    var start = Math.floor(dist / LAP) * LAP;
    for (var base = start; base < dist + W; base += LAP) {
      ctx.save(); ctx.translate(base - dist, 0);
      var a = dist - base, b = a + W;
      turbines.forEach(function (q) { if (q[0] > a - 40 && q[0] < b + 40) turbine(q[0], q[1], clock); });
      for (var i = 0; i < things.length; i++) if (things[i].x1 > a && things[i].x0 < b) paint(things[i].ops);
      if (a < LAP && b > 0) paint(ground.ops);
      ctx.restore();
    }
    skater(beaverX(), clock, dist, air, air > 0 ? Math.max(-.32, Math.min(.2, -vy / 700)) : Math.sin(clock * 9) * .008, crouch);
    if (milesEl) {
      var t = Math.max(0, Math.min(1, (place() - LA) / (MIT - 40 - LA)));
      var m = Math.round(t * MILES);
      if (m !== shown) { shown = m; milesEl.textContent = m.toLocaleString('en-US'); }
    }
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min((now - last) / 1000, .05); last = now; clock += dt;
    var want = SPEED;
    if (goal !== null) {
      var left = goal - (dist + beaverX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED * .4; } else want = Math.max(-1700, Math.min(1700, left * 2.4));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null ? 7 : 3));
    dist += vel * dt;
    if (air > 0 || vy > 0) {
      air += vy * dt; vy -= 640 * dt;
      if (air <= 0) { air = 0; vy = 0; crouch = 1; }
    }
    crouch *= Math.pow(.002, dt);
    draw(); go();
  }
  function go() { if (!raf && visible && !document.hidden && !reduce) { raf = requestAnimationFrame(frame); } }
  function wake() { last = performance.now(); go(); }

  function travel(to) {
    var here = dist + beaverX(), lap = Math.floor(here / LAP) * LAP, target = lap + to;
    if (reduce) { dist = target - beaverX(); draw(); return; }
    goal = target; hop(); wake();
  }
  document.querySelectorAll('[data-travel]').forEach(function (b) {
    b.addEventListener('click', function () { travel(b.getAttribute('data-travel') === 'mit' ? MIT - 40 : LA); });
  });
  canvas.addEventListener('pointerdown', function () { hop(); if (!reduce) wake(); });

  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(canvas.clientWidth - W * scale) > .5) size(); }).observe(canvas);
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', wake);
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(canvas);
  size(); wake();
})();
