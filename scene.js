/* A beaver skating from Los Angeles to MIT along the bottom of the home page, and the doodled sky above it.
   Two canvases, no libraries: #scene is the road, #sky sits behind the text and changes along the way
   (sun in LA, stars and a UFO over the desert, snow by Cambridge). Pauses when the tab is hidden. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.Sketch || !window.Path2D) return;
  var ctx = canvas.getContext('2d'), road = ctx, S = window.Sketch, K = S.colors, D = S.draw;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var H = 250, G = 206, LAP = 4300, SPEED = 74, MILES = 2589;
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
  [[20, 74, -7], [340, 92, 9], [366, 70, -6], [650, 84, 6], [704, 100, -8], [742, 76, 8], [1022, 88, 7], [1052, 66, -6]].forEach(function (a) {
    put(a[0] - 46, a[0] + 46, function (p) { D.palm(p, a[0], G, a[1], a[2]); });
  });
  put(770, 1040, function (p) { D.sign(p, 775, G, 'TAREKEGN'); });
  put(1080, 1290, function (p) { D.mesa(p, 1090, G, 190, 58); });
  put(1330, 1470, function (p) { D.mesa(p, 1340, G, 120, 38); });
  [[1096, 34], [1310, 50], [1490, 34], [1580, 46]].forEach(function (a) { put(a[0] - 20, a[0] + 20, function (p) { D.cactus(p, a[0], G, a[1]); }); });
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

  /* cones to jump. State is per lap, reset once a cone is well behind */
  var cones = [596, 1160, 1530, 1910, 2250, 2600, 3010, 3330, 3780, 4120].map(function (x) { return { x: x, hit: 0, done: false }; });
  function build(fn, seed) { var p = S.Pen(seed); fn(p); return p.ops.map(function (o) { return { p: new Path2D(o.d), s: o.s, f: o.f, w: o.w }; }); }
  var coneOps = build(D.cone, 5);

  function paint(ops, ctx) {
    ctx = ctx || road;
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
    { p: new Path2D('M-3 -62L7 -63.500'), s: '#111', f: null, w: 1.8 },
    { p: new Path2D('M6 -66C11 -67 16 -66.500 18.500 -65C18.500 -60 16.500 -58 12.500 -58C8.500 -58 6.500 -60 6 -66Z'), s: '#111', f: '#111', w: 1.2 },
    { p: new Path2D('M8.500 -64l3 3.500M11.500 -64.500l2 2.500'), s: '#8a8a8a', f: null, w: 1 },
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
  function skater(x, t, dist, air, tilt, crouch, flip) {
    ctx.save(); ctx.translate(x, G - air);
    // board
    ctx.save(); ctx.translate(0, -5 + (air > 0 ? Math.min(air, 14) * .35 : 0)); ctx.rotate(tilt);
    if (flip) { ctx.translate(0, -4); ctx.scale(1, Math.cos(flip * Math.PI * 2) || .01); ctx.translate(0, 4); }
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
  var air = 0, vy = 0, crouch = 0, shown = -1, VY = 330, GRAV = 780;
  var wobble = 0, puffs = [], combo = 0, played = false, tagText = '', tagUntil = 0;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  function beaverX() { return Math.max(84, Math.min(W * .3, 460)); }
  function place() { return ((dist + beaverX()) % LAP + LAP) % LAP; }
  function hop() { if (air === 0 && vy === 0) { vy = VY; crouch = 0; puff(3); } }
  function press() { played = true; hop(); if (!reduce) wake(); }
  function puff(n) { for (var i = 0; i < n; i++) puffs.push({ x: dist + beaverX() - 18 + i * 14, y: G - 2, r: 2 + Math.random() * 2, t: 0 }); }
  function say(text, secs) { tagText = text; tagUntil = clock + secs; }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var before = W ? place() : LA - 90;
    if (!canvas.clientWidth) return; // hidden when a phone is on its side
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); sizeSky(); scale = canvas.clientHeight / H; W /= scale;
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
    if (!W || !canvas.clientWidth) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    hills(.12, G - 26, 62, '#e2e2e2'); hills(.25, G - 4, 44, '#cfcfcf');
    var start = Math.floor(dist / LAP) * LAP;
    for (var base = start; base < dist + W; base += LAP) {
      ctx.save(); ctx.translate(base - dist, 0);
      var a = dist - base, b = a + W;
      turbines.forEach(function (q) { if (q[0] > a - 40 && q[0] < b + 40) turbine(q[0], q[1], clock); });
      for (var i = 0; i < things.length; i++) if (things[i].x1 > a && things[i].x0 < b) paint(things[i].ops);
      if (a < LAP && b > 0) paint(ground.ops);
      cones.forEach(function (c) {
        if (c.x < a - 80 || c.x > b + 20) return;
        ctx.save();
        var k = c.hit; // seconds since it was hit
        if (k) { ctx.translate(c.x + k * 150, G - Math.max(0, 190 * k - 330 * k * k)); ctx.rotate(Math.min(k * 7, Math.PI * 2.5)); if (k > .6) ctx.translate(-7, 0); }
        else ctx.translate(c.x, G);
        paint(coneOps); ctx.restore();
      });
      ctx.restore();
    }
    puffs.forEach(function (q) { ctx.globalAlpha = 1 - q.t / .5; ctx.strokeStyle = '#8f8f8f'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(q.x - dist, q.y - q.t * 14, q.r + q.t * 10, 0, 7); ctx.stroke(); });
    ctx.globalAlpha = 1;
    var fly = air > 0 || vy > 0, bx = beaverX();
    skater(bx, clock, dist, air, fly ? Math.max(-.34, Math.min(.2, -vy / 800)) : Math.sin(clock * 9) * .008 + Math.sin(wobble * 22) * wobble * .35, crouch, fly ? Math.max(0, Math.min(1, ((VY - vy) / (2 * VY) - .12) / .72)) : 0);
    if (clock < tagUntil || !played) label(bx, G - air - 88, clock < tagUntil ? tagText : (coarse ? 'tap to kickflip' : 'space to kickflip'));
    paintSky();
    if (milesEl) {
      var t = Math.max(0, Math.min(1, (place() - LA) / (MIT - 40 - LA)));
      var m = Math.round(t * MILES);
      if (m !== shown) { shown = m; milesEl.textContent = m.toLocaleString('en-US'); }
    }
  }

  function label(x, y, text) {
    ctx.font = '500 11px "JetBrains Mono", monospace';
    var w = ctx.measureText(text).width + 12;
    ctx.fillStyle = K.ACCENT; ctx.fillRect(x - w / 2, y - 17, w, 17);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, x, y - 8);
  }

  function traffic(dt) {
    var here = place();
    cones.forEach(function (c) {
      if (c.hit) c.hit = Math.min(c.hit + dt, 1);
      var gap = c.x - here;
      // once it has gone by on the left (or we came round again) stand it back up
      if (c.done && (gap < -900 || gap > 200)) { c.done = false; c.hit = 0; }
      if (c.done || goal !== null) return;
      if (!played && gap > 0 && gap < vel * .3) hop(); // skates itself until someone takes over
      if (gap < 16 && gap > -40) {
        c.done = true;
        if (air > 13) { if (played) { combo++; say(combo > 1 ? combo + ' in a row' : 'clean', 1.3); } }
        else { c.hit = .001; wobble = 1; combo = 0; puff(2); if (played) say('ouch', 1.2); }
      }
    });
  }

  /* ── the sky ── */
  var sky = document.getElementById('sky'), sk = sky && sky.getContext('2d'), SW = 0, SH = 0, text = null;
  var intro = document.querySelector('.intro');
  var PAR = .5, SKYLAP = LAP * PAR, icons = {
    sun: build(D.sun, 3), moon: build(D.moon, 4), cloud: build(function (p) { D.cloud(p, 1); }, 8), small: build(function (p) { D.cloud(p, .62); }, 21),
    balloon: build(D.balloon, 6), ufo: build(D.ufo, 9), rocket: build(D.rocket, 12), plane: build(D.plane, 15), birds: build(D.birds, 2), star: build(function (p) { D.star(p, 8); }, 17), dot: build(function (p) { D.star(p, 4.500); }, 19)
  };
  // [what, where along the trip 0..1, height 0..1 of the sky, sway]
  var up = [
    ['birds', .02, .30, 5], ['cloud', .06, .16, 3], ['plane', .13, .10, 4], ['small', .19, .62, 3], ['birds', .22, .2, 5], ['balloon', .28, .42, 9], ['cloud', .335, .08, 3],
    ['rocket', .40, .5, 6], ['ufo', .47, .24, 10], ['small', .53, .72, 3], ['balloon', .575, .15, 9], ['cloud', .63, .44, 3], ['small', .69, .1, 3], ['birds', .735, .6, 5], ['cloud', .78, .2, 3], ['small', .84, .5, 3], ['cloud', .9, .1, 3], ['small', .955, .38, 3]
  ];
  var stars = [], flakes = [], shoot = 0;
  (function () { var p = S.Pen(77); for (var i = 0; i < 34; i++) stars.push([p.rnd(), p.rnd(), p.rnd() * 6, i % 4 === 0]); for (i = 0; i < 70; i++) flakes.push([p.rnd(), p.rnd(), .5 + p.rnd(), p.rnd() * 6]); })();

  function sizeSky() {
    if (!sk) return;
    SW = sky.clientWidth; SH = sky.clientHeight;
    sky.width = Math.round(SW * dpr); sky.height = Math.round(SH * dpr);
    var a = intro.getBoundingClientRect(), b = sky.getBoundingClientRect();
    text = { l: a.left - b.left, r: a.right - b.left, t: a.top - b.top - 34, b: a.bottom - b.top + 14 };
  }
  // 1 in the open, 0 behind the words
  function clear(x, y, pad) {
    var dx = Math.max(text.l - x, x - text.r), dy = Math.max(text.t - y, y - text.b);
    return Math.max(0, Math.min(1, (Math.max(dx, dy) - pad) / 40));
  }
  function stamp(ops, x, y, rot, a, k) {
    if (a <= .01) return;
    sk.save(); sk.globalAlpha = a; sk.translate(x, y); if (rot) sk.rotate(rot); if (k) sk.scale(k, k);
    paint(ops, sk); sk.restore();
  }
  function ramp(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }

  function paintSky() {
    if (!sk || !text) return;
    sk.setTransform(dpr, 0, 0, dpr, 0, 0); sk.clearRect(0, 0, SW, SH); sk.lineCap = 'round'; sk.lineJoin = 'round';
    var q = place() / LAP, tight = SW < 700, k = tight ? .62 : 1;
    var top = 46, low = SH - 40;
    var night = ramp(q, .24, .32) * (1 - ramp(q, .56, .64)), snow = ramp(q, .64, .72) * (1 - ramp(q, .95, 1));
    // on phones the sky is the strip between the words and the road
    function Y(h) { return tight ? text.b + 26 + h * Math.max(20, low - text.b - 60) : top + h * (low - top - 90); }

    stars.forEach(function (s) {
      var x = s[0] * SW, y = s[1] * low, tw = .62 + .38 * Math.sin(clock * 2 + s[2]);
      stamp(s[3] ? icons.star : icons.dot, x, y, s[2], night * tw * clear(x, y, 4), tight ? .7 : 1);
    });
    // sun goes down on the way into the desert, moon comes up, sun is back for the coast
    var day = 1 - night, sx = SW * (tight ? .87 : .86), sy = !tight ? 96 : text.t > 84 ? 40 : text.b + 40; // on short phones it hangs under the words
    function orb(ops, amount, rays) {
      if (amount <= .01) return;
      var y = sy + (1 - amount) * 46;
      if (rays) {
        sk.save(); sk.globalAlpha = amount; sk.translate(sx, y); sk.scale(k, k); sk.rotate(clock * .16); sk.strokeStyle = K.INK; sk.lineWidth = 1.7;
        for (var i = 0; i < 12; i++) { sk.rotate(Math.PI / 6); sk.beginPath(); sk.moveTo(32, 0); sk.quadraticCurveTo(38, i % 2 ? 2 : -2, i % 2 ? 41 : 47, 0); sk.stroke(); }
        sk.restore();
      }
      stamp(ops, sx, y, rays ? 0 : Math.sin(clock * .6) * .06, amount, k);
    }
    orb(icons.sun, day * (1 - snow), true); orb(icons.moon, night, false);

    var off = (dist + beaverX()) * PAR - SW * .5;
    up.forEach(function (o, i) {
      var speed = o[0] === 'plane' ? clock * 26 : o[0] === 'ufo' ? Math.sin(clock * .7) * 40 : o[0] === 'birds' ? clock * 9 : 0;
      var x = ((o[1] * SKYLAP + speed - off + 160) % SKYLAP + SKYLAP) % SKYLAP - 160;
      if (x > SW + 160) return;
      var y = Y(o[2]) + Math.sin(clock * .8 + i) * o[3] * k;
      if (o[0] === 'rocket') y += 30 - ((clock * 14 + i) % 60);
      stamp(icons[o[0]], x, y, o[0] === 'rocket' ? .22 : o[0] === 'balloon' ? Math.sin(clock * .7 + i) * .05 : 0, clear(x, y, (o[0] === 'plane' ? 52 : 40) * k), k);
    });

    // a shooting star every few seconds at night
    if (night > .5) {
      var c = clock % 5.5;
      if (c < .8) {
        var fx = SW * (.12 + (Math.floor(clock / 5.5) % 3) * .33) + c * 260, fy = 30 + c * 110, fa = Math.sin(c / .8 * Math.PI) * clear(fx, fy, 0);
        sk.globalAlpha = fa; sk.strokeStyle = K.INK; sk.lineWidth = 1.6; sk.beginPath(); sk.moveTo(fx, fy); sk.lineTo(fx - 62, fy - 26); sk.moveTo(fx - 8, fy - 9); sk.lineTo(fx - 44, fy - 25); sk.stroke();
        stamp(icons.star, fx, fy, c * 5, fa);
      }
    }
    if (snow > .01) {
      sk.strokeStyle = '#8fb1d6'; sk.lineWidth = 1.3;
      flakes.forEach(function (f, i) {
        if (tight && i % 2) return;
        var y = (f[1] * SH + clock * 26 * f[2]) % SH, x = (((f[0] * SW + Math.sin(clock * .8 + f[3]) * 16 - dist * .2 * f[2]) % SW) + SW) % SW, z = 2 + f[2] * 2.4;
        sk.globalAlpha = snow * (.28 + .72 * clear(x, y, 0));
        sk.beginPath(); for (var n = 0; n < 3; n++) { var a = n * Math.PI / 3 + clock * .3 + f[3]; sk.moveTo(x - Math.cos(a) * z, y - Math.sin(a) * z); sk.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } sk.stroke();
      });
    }
    sk.globalAlpha = 1;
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
      air += vy * dt; vy -= GRAV * dt;
      if (air <= 0) { air = 0; vy = 0; crouch = 1; puff(3); }
    }
    crouch *= Math.pow(.002, dt);
    wobble = Math.max(0, wobble - dt * 1.3);
    puffs = puffs.filter(function (q) { q.t += dt; return q.t < .5; });
    traffic(dt);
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
  canvas.addEventListener('pointerdown', press);
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('button, .tile, input, textarea')) return; // space still presses real buttons
    e.preventDefault(); press();
  });
  if (document.fonts) document.fonts.ready.then(size); // the words move when the font lands, and the sky keeps clear of them

  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(canvas.clientWidth - W * scale) > .5 || Math.abs(sky.clientHeight - SH) > .5) size(); }).observe(canvas);
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', wake);
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(canvas);
  size(); wake();
})();
