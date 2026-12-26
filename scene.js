/* A lion, solid black like a shadow, running a pier from Los Angeles to Cambridge along the bottom of the page.
   Space or a tap makes it leap, and it roars when it lands. One canvas, no libraries. Pauses when the tab is hidden. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.Sketch || !window.Path2D) return;
  var ctx = canvas.getContext('2d'), S = window.Sketch, K = S.colors, root = document.documentElement.classList;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = window.matchMedia('(pointer: coarse)').matches;
  var milesEl = document.getElementById('miles');
  // the drawing is H tall, the sea is at SEA and the lion runs on DECK. The trip from LA to MIT is one lap, then it repeats
  var H = 250, SEA = 204, DECK = SEA - 46, LAP = 2720, LA = 300, MIT = 2400, SPEED = 150, MILES = 2589;
  var INK = K.INK;

  function ops(fn, seed) { var p = S.Pen(seed); fn(p); return p.ops.map(function (o) { return { p: new Path2D(o.d), s: o.s, f: o.f, w: o.w }; }); }
  function paint(list) {
    list.forEach(function (o) {
      if (o.f) { ctx.fillStyle = o.f; ctx.fill(o.p); }
      if (o.s) { ctx.strokeStyle = o.s; ctx.lineWidth = o.w; ctx.stroke(o.p); }
    });
  }

  /* ── the pier: planks missing in a few places, a bait shop and a wheel near the start ── */
  var GAPS = [[1130, 1186], [1690, 1746], [2230, 2286]], SHOP = 560, WX = 800, WY = DECK - 56, WR = 44;
  var decks = [], from = 0;
  GAPS.concat([[LAP, LAP]]).forEach(function (g, n) {
    for (var a = from; a < g[0]; a = b) { // short pieces, so only what's on screen gets drawn
      var b = g[0] - a < 500 ? g[0] : a + 320;
      decks.push({ x0: a, x1: b, ops: ops(function (p) {
        for (var x = a + 13; x < b; x += 32) {
          p.line(x, DECK + 6, x - 1, SEA + 9, { w: 1.6 }); p.line(x + 6, DECK + 6, x + 6, SEA + 9, { w: 1.1 });
          if (x + 31 < b) p.line(x + 6, DECK + 9, x + 31, SEA - 4, { w: 1, s: '#a5a5a5' });
        }
        p.add('M' + a + ' ' + DECK + 'H' + b + 'V' + (DECK + 7) + 'H' + a + 'Z', { s: null, f: '#fff' });
        p.line(a, DECK, b, DECK, { w: 1.7 }); p.line(a, DECK + 7, b, DECK + 7, { w: 1.5 });
        if (a === from) p.line(a, DECK, a, DECK + 7); if (b === g[0]) p.line(b, DECK, b, DECK + 7);
      }, 23 + decks.length) });
    }
    from = g[1];
  });
  var fair = ops(function (p) {
    p.rect(SHOP, DECK - 34, 62, 34); p.poly([[SHOP - 8, DECK - 33], [SHOP + 2, DECK - 52], [SHOP + 60, DECK - 52], [SHOP + 70, DECK - 33]], { f: '#fff' });
    p.hatch(SHOP + 2, DECK - 50, 58, 15, 6, { s: K.ACCENT, w: 1.3 });
    p.rect(SHOP + 8, DECK - 26, 16, 12, { w: 1.1 }); p.rect(SHOP + 36, DECK - 26, 15, 26, { w: 1.1 });
    [SHOP - 50, SHOP + 120].forEach(function (x) { p.line(x, DECK, x, DECK - 44, { w: 1.4 }); p.oval(x, DECK - 48, 4, 4.500, { f: '#ffe08a', w: 1.2 }); });
    p.line(WX, WY, WX - 22, DECK, { w: 1.7 }); p.line(WX, WY, WX + 22, DECK, { w: 1.7 });
  }, 23);
  var rim = ops(function (p) {
    p.oval(0, 0, WR, WR, { w: 1.5 }); p.oval(0, 0, WR - 6, WR - 6, { w: 1 });
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; p.line(0, 0, Math.cos(a) * WR, Math.sin(a) * WR, { w: 1, s: '#777' }); }
    p.oval(0, 0, 4, 4, { f: '#fff', w: 1.3 });
  }, 9);
  var cabins = [K.ACCENT, '#fff', '#ffd65c', '#fff', K.BLUE, '#fff', K.ACCENT, '#fff'];
  function wheel(t) {
    paint(fair);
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
    // white below the line hides the feet of the pier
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

  /* ── the lion. One solid shadow, facing right, origin on the deck under the belly ── */
  function limb(a, b, ra, rb) { // a tapered bone
    var x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, nx = -y / l, ny = x / l;
    ctx.beginPath(); ctx.moveTo(a[0] + nx * ra, a[1] + ny * ra); ctx.lineTo(b[0] + nx * rb, b[1] + ny * rb); ctx.lineTo(b[0] - nx * rb, b[1] - ny * rb); ctx.lineTo(a[0] - nx * ra, a[1] - ny * ra); ctx.fill();
    ctx.beginPath(); ctx.arc(a[0], a[1], ra, 0, 7); ctx.arc(b[0], b[1], rb, 0, 7); ctx.fill();
  }
  // the joint between two bones of length p and q, bent to the given side
  function joint(a, b, p, q, side) {
    var x = b[0] - a[0], y = b[1] - a[1], d = Math.max(4, Math.min(p + q - .3, Math.hypot(x, y))), r = Math.atan2(y, x), k = Math.acos(Math.max(-1, Math.min(1, (p * p + d * d - q * q) / (2 * p * d))));
    var j = [a[0] + Math.cos(r + k * side) * p, a[1] + Math.sin(r + k * side) * p];
    return [j, [a[0] + Math.cos(r) * d, a[1] + Math.sin(r) * d]];
  }
  // where a paw is at this point of the stride: back along the deck, then lifted forward
  function paw(ph, x, reach, lift) { return [x + Math.cos(ph) * reach, Math.min(0, -Math.sin(ph) * lift) - 2.5]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function lion(x, y, turn, ph, fly, t, roar) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.06, 1.06); ctx.rotate(turn); ctx.fillStyle = '#0d0d0d'; ctx.strokeStyle = '#0d0d0d';
    var gather = Math.cos(ph + .5) * (1 - fly) * (1 - roar), up = (1 - Math.abs(gather)) * -2 - 1.5; // the back arches as the legs come together
    var hip = [-31 - gather * 2.5, -42 + up + gather * 1.5], sh = [23 + gather * 2.5, -42 + up - gather * 1];
    // hind legs
    [0, .7].forEach(function (o, i) {
      var f = mix(paw(-ph - o + Math.PI + .5, hip[0] - 1, 27, 15), [hip[0] - 34 - i * 7, -12 - i * 5], fly), h; f = mix(f, [hip[0] - 7 + i * 15, -2.5], roar); h = [f[0] - 8 + fly * 1, f[1] - 11.5 - fly * 1];
      var k = joint(hip, h, 20, 19, -1); h = k[1];
      limb(hip, k[0], 10.5, 6.2); limb(k[0], h, 6, 3.4); limb(h, f, 3.2, 2.9); limb(f, [f[0] + 5.5, f[1] + .3], 2.9, 2.2);
    });
    // front legs
    [0, .8].forEach(function (o, i) {
      var f = mix(paw(-ph - o, sh[0] + 3, 30, 17), [sh[0] + 38 + i * 6, -30 + i * 9], fly), w; f = mix(f, [sh[0] + 13 - i * 13, -2.5], roar); w = [f[0] - 2.5, f[1] - 6];
      var k = joint(sh, w, 19, 19.5, 1); w = k[1];
      limb([sh[0], sh[1] + 2], k[0], 9, 5.2); limb(k[0], w, 5, 3.4); limb(w, f, 3.3, 3); limb(f, [f[0] + 5.5, f[1] + .3], 3, 2.3);
    });
    // trunk: deep chest, tucked belly
    ctx.beginPath(); ctx.moveTo(hip[0] - 11, hip[1] - 1);
    ctx.bezierCurveTo(hip[0] - 9, hip[1] - 13, hip[0] + 8, hip[1] - 13 - gather * 2, -4, -52 + up - gather * 3.500);
    ctx.bezierCurveTo(8, -53 + up - gather * 2, 16, -60 + up, sh[0] + 6, sh[1] - 16);
    ctx.lineTo(sh[0] + 12, sh[1] + 6);
    ctx.bezierCurveTo(sh[0] + 4, sh[1] + 17, sh[0] - 12, sh[1] + 15, -4, -31 + up - gather * 2);
    ctx.bezierCurveTo(-14, -33 + up - gather * 3, hip[0] + 6, hip[1] + 11, hip[0] - 6, hip[1] + 8); ctx.closePath(); ctx.fill();
    // tail, streaming, with the tuft
    var s1 = Math.sin(t * 6) * 4, s2 = Math.sin(t * 6 - 1.1) * 6, bx = hip[0] - 9, by = hip[1] - 4, ex = bx - 42, ey = by - 9 + s2;
    ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.bezierCurveTo(bx - 14, by - 5, bx - 22, by + 10 + s1, ex, ey); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + 5, ey + 1.5); ctx.quadraticCurveTo(ex - 1, ey + 6, ex - 13, ey - 1); ctx.lineTo(ex - 8, ey - 2.5); ctx.lineTo(ex - 15, ey - 7); ctx.quadraticCurveTo(ex - 2, ey - 7, ex + 5, ey + 1.5); ctx.fill();
    // head
    ctx.save(); ctx.translate(sh[0] + 25, sh[1] - 20 - roar * 3); ctx.rotate(-turn * .5 + gather * .05 + .05 - roar * .3);
    // lower jaw, dropped for a roar
    ctx.save(); ctx.translate(1, 5); ctx.rotate(roar * .62); ctx.translate(-1, -5);
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(15.500, 4); ctx.quadraticCurveTo(16.500, 7, 14, 9); ctx.quadraticCurveTo(9, 12.500, 3, 11.500); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-8, -15);
    ctx.bezierCurveTo(-2, -17, 5, -14.500, 8, -10); // brow
    ctx.lineTo(17, -5.500); ctx.quadraticCurveTo(20.500, -4.500, 20, -1.500); // nose
    ctx.lineTo(18.200, 1); ctx.quadraticCurveTo(19, 4.500, 15, 5.200); // lip
    ctx.lineTo(4, 5); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-3.500, -15.500, 4.400, 0, 7); ctx.fill(); // ear
    // mane: a heavy ruff with ragged locks, blown back
    var N = 15, pts = [], A0 = -1.2, A1 = -5.05;
    for (var i = 0; i <= N; i++) {
      var a = A0 + (A1 - A0) * i / N, lean = Math.max(0, -Math.cos(a)), w = Math.sin(t * 9 - i * 1.3) * 1.3;
      var tip = 23 + (i * 7 % 3) * 1.400 + lean * 9 + w + roar * 3;
      pts.push([-12 + Math.cos(a) * tip - 1.500, 5 + Math.sin(a) * tip * 1.08]);
    }
    ctx.beginPath(); ctx.moveTo(-1, -13); ctx.lineTo(pts[0][0], pts[0][1]);
    for (i = 1; i <= N; i++) {
      // the notch between two locks sits close under the tips, so the mane stays one mass
      var m = A0 + (A1 - A0) * (i - .35) / N, r = 19.500 + Math.max(0, -Math.cos(m)) * 6 + roar * 2;
      ctx.quadraticCurveTo(pts[i - 1][0] * .5 + (-12 + Math.cos(m) * r) * .5 + 1.200, pts[i - 1][1] * .5 + (5 + Math.sin(m) * r * 1.08) * .5, -12 + Math.cos(m) * r, 5 + Math.sin(m) * r * 1.08);
      ctx.quadraticCurveTo(-12 + Math.cos(m) * r * 1.1, 5 + Math.sin(m) * r * 1.2, pts[i][0], pts[i][1]);
    }
    ctx.lineTo(1, 10); ctx.closePath(); ctx.fill();
    // the roar itself, three red pen strokes coming out of the mouth
    if (roar > .3) {
      ctx.strokeStyle = K.ACCENT; ctx.lineWidth = 2;
      for (i = 0; i < 3; i++) {
        var q = (t * 1.9 + i / 3) % 1, R = 12 + q * 30; ctx.globalAlpha = Math.min(1, (1 - q) * 1.800) * Math.min(1, (roar - .3) * 2);
        ctx.beginPath(); for (var u = -.5; u <= .51; u += .1) ctx.lineTo(16 + Math.cos(u + .22) * (R + Math.sin(u * 19 + i) * 1.100), 6 + Math.sin(u + .22) * R); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore(); ctx.restore();
  }

  /* ── motion ── */
  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true, shown = -1;
  var stride = 0, air = 0, vy = 0, puffs = [], played = false, roar = 0, roaring = 0, pending = false, VY = 240, GRAV = 520;
  function lionX() { return Math.max(100, Math.min(W * .3, 470)); }
  function place() { return ((dist + lionX()) % LAP + LAP) % LAP; }
  function up() { return air > 0 || vy > 0; }
  function leap(v) { vy = v || VY; vel = Math.max(vel, SPEED); roaring = 0; if (air <= 0) { air = .01; puff(2); } }
  function press() { played = true; if (!up()) leap(); pending = true; if (!reduce) wake(); }
  function puff(n) { for (var i = 0; i < n; i++) puffs.push({ x: dist + lionX() - 34 + i * 22, r: 2 + Math.random() * 2, t: 0 }); }
  function overGap(x) { return GAPS.some(function (g) { return x > g[0] - 40 && x < g[1] + 34; }); }

  function size() {
    if (!canvas.clientWidth) return; // hidden when a phone is on its side
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var before = W ? place() : LA;
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); scale = canvas.clientHeight / H; W /= scale;
    dist = before - lionX();
    draw();
  }

  function draw() {
    if (!W || !canvas.clientWidth) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var base = Math.floor(dist / LAP) * LAP - dist; base < W; base += LAP) {
      ctx.save(); ctx.translate(base, 0);
      decks.forEach(function (d) { if (base + d.x1 > -4 && base + d.x0 < W + 4) paint(d.ops); });
      if (base + WX + 60 > 0 && base + SHOP - 60 < W) wheel(clock);
      ctx.restore();
    }
    sea(clock);
    ctx.strokeStyle = '#8f8f8f'; ctx.lineWidth = 1.3;
    puffs.forEach(function (q) { ctx.globalAlpha = 1 - q.t / .5; ctx.beginPath(); ctx.arc(q.x - dist, DECK - 3 - q.t * 12, q.r + q.t * 9, 0, 7); ctx.stroke(); });
    ctx.globalAlpha = 1;
    var bx = lionX(), fly = up() ? Math.min(1, air / 12) * (vy > -140 ? 1 : Math.max(.25, 1 - (-vy - 140) / 130)) : 0;
    lion(bx, DECK - air, up() ? -vy / 900 : Math.cos(stride) * .045 * (1 - roar), stride, fly, clock, roar < .01 ? 0 : roar);
    if (!played && !up() && !canvas.hasAttribute('data-quiet') && !root.contains('load')) label(bx + 8, DECK - 96, coarse ? 'tap to leap' : 'space to leap');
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
    var want = roaring > 0 ? 0 : SPEED;
    if (goal !== null) {
      var left = goal - (dist + lionX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED; } else want = Math.max(-1300, Math.min(1300, left * 2.2));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null ? 6 : roaring > 0 ? 9 : 3));
    dist += vel * dt;
    stride += dt * (7.5 + Math.min(8, Math.abs(vel) / 90)) * (up() ? .25 : 1);
    roaring = Math.max(0, roaring - dt); roar += ((roaring > 0 ? 1 : 0) - roar) * Math.min(1, dt * 11);
    var here = place();
    if (!up() && overGap(here + vel * dt * 2 + 8)) leap(); // never puts a paw wrong
    if (up()) {
      air += vy * dt; vy -= GRAV * dt;
      if (air < 6 && vy < 0 && overGap(here)) vy = 130;
      if (air <= 0) { air = 0; vy = 0; puff(3); if (pending && goal === null) roaring = 1.25; pending = false; }
    }
    puffs = puffs.filter(function (q) { q.t += dt; return q.t < .5; });
    draw(); go();
  }
  function go() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame); }
  function wake() { last = performance.now(); go(); }

  function travel(to) {
    var target = Math.floor((dist + lionX()) / LAP) * LAP + to;
    if (reduce) { dist = target - lionX(); draw(); return; }
    goal = target; roaring = 0; wake();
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
  size(); wake();
})();
