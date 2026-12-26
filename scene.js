/* A crew of four in MIT gear crossing a pier from Los Angeles to Cambridge along the bottom of the page: a beaver
   on a skateboard, a fox on foot, a bear on a Segway and an elephant on a chopper. Tap one for its trick, or press
   space (or tap anywhere else) for all four. One canvas, no libraries. Pauses when the tab is hidden. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.Sketch || !window.Path2D) return;
  var ctx = canvas.getContext('2d'), S = window.Sketch, K = S.colors, D = S.draw, root = document.documentElement.classList;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = window.matchMedia('(pointer: coarse)').matches;
  var milesEl = document.getElementById('miles');
  // the drawing is H tall, the sea is at SEA and the crew rides on DECK. The trip from LA to MIT is one lap, then it repeats
  var H = 250, SEA = 204, DECK = SEA - 46, LAP = 2720, LA = 300, MIT = 2400, SPEED = 118, MILES = 2589;
  var INK = K.INK;

  function ops(fn, seed) { var p = S.Pen(seed); fn(p); return p.ops.map(function (o) { return { p: new Path2D(o.d), s: o.s, f: o.f, w: o.w }; }); }
  function paint(list) {
    list.forEach(function (o) {
      if (o.f) { ctx.fillStyle = o.f; ctx.fill(o.p); }
      if (o.s) { ctx.strokeStyle = o.s; ctx.lineWidth = o.w; ctx.stroke(o.p); }
    });
  }

  /* ── the pier: planks missing in a few places, a bait shop and a wheel near the start ── */
  var GAPS = [[1150, 1196], [1700, 1746], [2250, 2296]], SHOP = 560, WX = 800, WY = DECK - 56, WR = 44;
  var decks = [], from = 0;
  GAPS.concat([[LAP, LAP]]).forEach(function (g, n) {
    for (var a = from; a < g[0]; a = b) { // short pieces, so only what's on screen gets drawn
      var b = g[0] - a < 500 ? g[0] : a + 320;
      decks.push({ x0: a, x1: b, ops: ops(function (p) {
        for (var x = a + 13; x < b; x += 32) {
          p.line(x, DECK + 6, x - 1, SEA + 9, { w: 1.6 }); p.line(x + 6, DECK + 6, x + 6, SEA + 9, { w: 1.1 });
          if (x + 31 < b) p.line(x + 6, DECK + 9, x + 31, SEA - 4, { w: 1, s: '#a5a5a5' });
        }
        // a railing along the far side
        p.line(a + (a === from ? 12 : 0), DECK - 19, b - (b === g[0] ? 12 : 0), DECK - 19, { s: '#9b9b9b', w: 1.3 }); p.line(a + (a === from ? 12 : 0), DECK - 10, b - (b === g[0] ? 12 : 0), DECK - 10, { s: '#c4c4c4', w: 1 });
        for (x = a + 12; x < b - 6; x += 28) p.line(x, DECK - 20, x, DECK, { s: '#9b9b9b', w: 1.2 });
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
    p.rect(SHOP + 12, DECK - 64, 38, 11, { w: 1.2 }); p.add('M' + (SHOP + 18) + ' ' + (DECK - 58.500) + 'q7 -5 14 0l5 -3.500v7l-5 -3.500q-7 5 -14 0', { w: 1.1 }); // a fish for a sign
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

  /* ── things standing on the pier, west to east ── */
  var things = [];
  function put(x0, x1, fn, seed) { things.push({ x0: x0, x1: x1, ops: ops(fn, seed || Math.round(x0 * 13 + 11)) }); }
  function lamp(p, x) { p.line(x, DECK, x, DECK - 44, { w: 1.4 }); p.line(x - 4, DECK, x + 4, DECK, { w: 2 }); p.oval(x, DECK - 48, 4, 4.500, { f: '#ffe08a', w: 1.2 }); }
  function pot(p, x) { p.poly([[x - 11, DECK - 11], [x + 11, DECK - 11], [x + 8, DECK], [x - 8, DECK]], { w: 1.3 }); }
  [[36, 70, -6], [250, 82, 7], [462, 62, 6], [1236, 74, -7], [1662, 58, 5]].forEach(function (a) { put(a[0] - 46, a[0] + 46, function (p) { D.palm(p, a[0], DECK - 10, a[1], a[2]); pot(p, a[0]); }); });
  put(110, 200, function (p) { // lifeguard tower
    var g = DECK; p.line(126, g - 26, 120, g, { w: 1.6 }); p.line(172, g - 26, 178, g, { w: 1.6 }); p.line(126, g - 24, 176, g - 2, { w: 1 }); p.line(172, g - 24, 122, g - 2, { w: 1 });
    p.line(116, g - 26, 182, g - 26, { w: 2 }); p.rect(128, g - 54, 42, 28, { f: '#bfe0ee' }); p.rect(135, g - 48, 13, 10, { w: 1.1 }); p.rect(154, g - 48, 11, 22, { w: 1.1 });
    p.poly([[121, g - 53], [128, g - 64], [170, g - 64], [177, g - 53]]); p.line(149, g - 64, 149, g - 84, { w: 1.3 }); p.poly([[149, g - 84], [165, g - 79], [149, g - 73]], { f: K.ACCENT, w: 1.2 });
    p.line(182, g - 26, 198, g, { w: 1.4 });
  });
  put(330, 410, function (p) { // surfboards on a rack
    p.line(334, DECK - 14, 404, DECK - 14, { w: 1.6 }); p.line(338, DECK - 16, 338, DECK); p.line(400, DECK - 16, 400, DECK);
    [[348, '#f7c948'], [364, '#fff'], [379, K.ACCENT], [393, '#8fc7dc']].forEach(function (b, i) {
      var x = b[0], t = DECK - 52 - (i % 2) * 7; p.curve([[x, t], [x + 6, t + 16], [x + 6, DECK - 14], [x + 2, DECK - 1], [x - 2, DECK - 1], [x - 6, DECK - 14], [x - 6, t + 16], [x, t]], { f: b[1], j: .3, w: 1.4 }); p.line(x, t + 5, x, DECK - 4, { w: .9 });
    });
  });
  put(500, 690, function (p) { // lights strung over the shop
    var d = [[510, DECK - 48], [545, DECK - 66], [575, DECK - 72], [625, DECK - 72], [652, DECK - 64], [680, DECK - 48]]; p.curve(d, { w: 1, j: .3 });
    d.slice(1, 5).concat([[600, DECK - 73]]).forEach(function (b, i) { p.oval(b[0], b[1] + 4, 2.600, 3, { f: ['#ffe08a', K.ACCENT, '#8fc7dc'][i % 3], w: 1 }); });
  });
  // the coaster: a track on trestles, and where its cars run
  function track(x) { var u = (x - 868) / 232; return DECK - 12 - Math.max(0, Math.sin(u * Math.PI)) * (30 + 24 * Math.cos(u * Math.PI * 4.2 + .7)); }
  put(860, 1106, function (p) {
    var top = [], low = []; for (var x = 868; x <= 1100; x += 9) { top.push([x, track(x)]); low.push([x, track(x) + 4.500]); }
    for (x = 876; x < 1098; x += 14) { p.line(x, track(x) + 4, x, DECK, { w: 1, s: '#777' }); if (x < 1080 && track(x) < DECK - 24) p.line(x, DECK - 3, x + 14, track(x + 14) + 8, { w: .8, s: '#b0b0b0' }); }
    p.curve(low, { w: 1.2, j: .2 }); p.curve(top, { w: 2, j: .2, s: K.ACCENT });
  });
  put(1290, 1370, function (p) { // a bench and someone's radio
    p.line(1296, DECK - 14, 1346, DECK - 14, { w: 2.2 }); p.line(1296, DECK - 27, 1346, DECK - 27, { w: 1.8 }); p.line(1296, DECK - 22, 1346, DECK - 22, { w: 1.3 }); p.line(1301, DECK - 29, 1303, DECK, { w: 1.6 }); p.line(1341, DECK - 29, 1339, DECK, { w: 1.6 });
    p.rect(1353, DECK - 13, 22, 13, { f: '#ffd65c' }); p.oval(1359, DECK - 6, 3.200, 3.200); p.oval(1369, DECK - 6, 3.200, 3.200); p.line(1370, DECK - 13, 1377, DECK - 24, { w: 1 });
  });
  put(1510, 1620, function (p) { // hot dog cart
    var x = 1566, g = DECK; p.line(x, g - 30, x, g - 66, { w: 1.5 });
    p.poly([[x - 38, g - 56], [x - 24, g - 71], [x, g - 77], [x + 24, g - 71], [x + 38, g - 56]]); p.poly([[x - 13, g - 56], [x - 8, g - 73], [x, g - 77], [x + 8, g - 73], [x + 13, g - 56]], { f: K.ACCENT });
    p.rect(x - 28, g - 31, 56, 21); p.line(x - 28, g - 25, x + 28, g - 25, { w: 1 }); p.curve([[x - 11, g - 17], [x, g - 14], [x + 11, g - 17]], { s: K.ACCENT, w: 4 }); p.curve([[x - 9, g - 18], [x - 3, g - 16], [x + 3, g - 18], [x + 9, g - 17]], { s: '#f0b83a', w: 1.4 });
    p.oval(x - 17, g - 5.500, 6, 6); p.oval(x + 17, g - 5.500, 6, 6); p.line(x + 28, g - 28, x + 38, g - 32, { w: 1.6 });
  });
  put(1800, 1920, function (p) { // rods leaning on the rail, a bucket and a cooler
    [[1812, 0], [1838, 4]].forEach(function (r) { p.line(r[0], DECK - 2, r[0] + 34, DECK - 62 - r[1], { w: 1.5 }); p.curve([[r[0] + 34, DECK - 62 - r[1]], [r[0] + 46, DECK - 10], [r[0] + 47, SEA + 4]], { w: .8, s: '#8c8c8c', j: .3 }); p.oval(r[0] + 6, DECK - 14, 2.500, 2.500, { w: 1.1 }); });
    p.poly([[1896, DECK - 12], [1912, DECK - 12], [1910, DECK], [1898, DECK]], { f: '#8fc7dc' }); p.curve([[1896, DECK - 12], [1904, DECK - 21], [1912, DECK - 12]], { w: 1 }); p.add('M1901 ' + (DECK - 12) + 'q-1 -7 3 -9l4 -1l-2 4', { w: 1.2 });
  });
  put(2030, 2110, function (p) { // lighthouse
    var x = 2070, g = DECK; p.poly([[x - 17, g], [x - 11, g - 74], [x + 11, g - 74], [x + 17, g]]);
    p.poly([[x - 15.500, g - 18], [x - 14, g - 36], [x + 14, g - 36], [x + 15.500, g - 18]], { f: K.ACCENT }); p.poly([[x - 12.600, g - 54], [x - 11.500, g - 68], [x + 11.500, g - 68], [x + 12.600, g - 54]], { f: K.ACCENT });
    p.rect(x - 5, g - 14, 10, 14, { w: 1.2 }); p.line(x - 16, g - 75, x + 16, g - 75, { w: 2 }); p.rect(x - 8, g - 90, 16, 15, { f: '#ffe08a' }); p.line(x, g - 90, x, g - 75, { w: 1 }); p.poly([[x - 11, g - 90], [x, g - 101], [x + 11, g - 90]], { f: INK });
  });
  put(2400, 2640, function (p) { D.dome(p, 2522, DECK, .74); });
  [2352, 2668].forEach(function (x) { put(x - 26, x + 26, function (p) { // maples
    p.line(x, DECK, x, DECK - 26, { w: 2 }); p.line(x, DECK - 16, x + 7, DECK - 26, { w: 1.3 });
    var c = []; for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283; c.push([x + Math.cos(a) * (17 + p.rnd() * 5), DECK - 41 + Math.sin(a) * (15 + p.rnd() * 5)]); } c.push(c[0]); p.curve(c, { f: '#f3b08a', w: 1.5 });
    p.add('M' + (x - 8) + ' ' + (DECK - 42) + 'q4 -5 8 0m2 7q4 -5 7 -1m-10 -14q4 -4 7 0', { w: 1.1 });
  }); });
  [300, 1420, 1770, 1980, 2210, 2320].forEach(function (x) { put(x - 6, x + 6, function (p) { lamp(p, x); }); });
  var CONES = [1470, 2150], cone = ops(D.cone, 5);

  /* ── out on the water ── */
  var boats = [[180, '#fff', 1], [900, K.ACCENT, .8], [1500, '#ffd65c', 1.1]].map(function (b, n) {
    return { x: b[0], k: b[2], ops: ops(function (p) {
      p.poly([[-24, -7], [26, -7], [17, 5], [-17, 5]]); p.line(0, -7, 0, -74, { w: 1.6 });
      p.poly([[3, -70], [29, -15], [3, -14]], { f: b[1] }); p.poly([[-3, -62], [-22, -15], [-3, -14]]);
    }, 31 + n) };
  });
  function far(t) {
    boats.forEach(function (b) {
      var x = ((b.x - dist * .4 + t * 5) % 1900 + 1900) % 1900 - 60; if (x > W + 60) return;
      ctx.save(); ctx.translate(x, SEA + 1 + Math.sin(t * .9 + b.x) * 1.5); ctx.scale(b.k, b.k); ctx.rotate(Math.sin(t * .8 + b.x) * .035); paint(b.ops); ctx.restore();
    });
    // gulls
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath();
    [[120, 40, 0], [158, 52, 1.3], [760, 34, 2], [1180, 46, 3], [1214, 38, 4.200]].forEach(function (g) {
      var x = ((g[0] - dist * .25 + t * 14) % 1700 + 1700) % 1700 - 30, y = g[1] + Math.sin(t * .7 + g[2]) * 4, f = Math.sin(t * 5 + g[2]) * 3.500;
      if (x > W + 20) return; ctx.moveTo(x - 9, y - 2 - f); ctx.quadraticCurveTo(x - 4, y - 6 + f * .3, x, y); ctx.quadraticCurveTo(x + 4, y - 6 + f * .3, x + 9, y - 2 - f);
    });
    ctx.stroke();
  }
  // a dolphin now and then, out of the water and back in front of the pier
  var dolphin = new Path2D('M-25 4C-18 -7 -3 -12 9 -8C15 -7 18 -4 26 -2C27 0 24 1.500 18 2C10 6 -4 5 -14 5.500C-19 6 -22 8 -24 13C-28 11 -30 8 -30 5C-34 4 -36 2 -37 -1C-32 -1 -28 1 -25 4ZM-4 -10C-5 -15 -9 -18 -13 -19C-11 -14 -11 -11 -11 -8M5 4C4 9 0 12 -4 13C-3 9 -3 7 -4 5');
  function jump(t) {
    var n = Math.floor(t / 7.5), u = (t - n * 7.5) / 1.5; if (u > 1 || n < 1) return;
    var x = (n * 377 % 100) / 100 * W * .5 + W * .4 + u * 90 - (t - n * 7.5) * 40, y = SEA + 22 - Math.sin(u * Math.PI) * 58;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 90, 0, 180, SEA + 7); ctx.clip(); ctx.translate(x, y); ctx.rotate((u - .5) * 1.9); ctx.fillStyle = '#9fb4c4'; ctx.fill(dolphin); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(dolphin);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(14, -4, 1.200, 0, 7); ctx.fill(); ctx.restore();
  }
  function cars(t) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    for (var i = 0; i < 3; i++) {
      var u = .5 - .5 * Math.cos(t * .75 - i * .055 * 1.3), x = 878 + u * 208 - i * 0, y = track(x), a = Math.atan2(track(x + 2) - track(x - 2), 4);
      ctx.save(); ctx.translate(x, y - 1); ctx.rotate(a); ctx.fillStyle = ['#ffd65c', '#8fc7dc', '#fff'][i]; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(5, -7); ctx.quadraticCurveTo(8, -4, 6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-1, -10, 2.300, 0, 7); ctx.fill(); ctx.restore();
    }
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

  /* ── the skater. Faces right, origin on the deck under the board ── */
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
  var tee = [shape('M-14.500 -25C-16 -37 -8 -50 4 -50C12 -50 16.500 -41 15.300 -30C14.500 -26 13 -23 11 -21C2 -18 -8 -19 -14.500 -25Z', '#d9d9d9', 1.4)];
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
    ctx.fillStyle = K.ACCENT; ctx.strokeStyle = '#6d1322'; ctx.lineWidth = 1.2;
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
  function beaver(x, t, dist, air, tilt, crouch, flip) {
    var pop = Math.sin(Math.min(1, flip) * Math.PI) * 9; // clear of the board while it spins
    ctx.save(); ctx.translate(x, DECK - 4 - air);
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
    ctx.translate(0, (air > 0 ? -Math.min(air * .1, 4) : 0) - pop); ctx.rotate(tilt * .5);
    ctx.save(); ctx.translate(0, -11); ctx.scale(1 + crouch * .08, 1 - crouch * .16); ctx.translate(0, 11);
    ctx.save(); ctx.translate(-12, -24); ctx.rotate(Math.sin(t * 3.1) * .07 - Math.min(air, 30) * .008); ctx.translate(12, 24);
    paint(tail); ctx.strokeStyle = '#8d6a52'; ctx.lineWidth = .9; ctx.stroke(tailMarks); ctx.restore();
    paint(back); paint(body); paint(tee); mit(-9.5, -22.5, 9, K.ACCENT, -.05);
    ctx.save(); ctx.translate(0, Math.sin(t * 4.200) * .7); paint(head); ctx.restore();
    scarf(t, Math.min(air, 30) * .2); arm(t, Math.min(air / 30, 1));
    ctx.restore(); ctx.restore();
  }

  /* ── the rest of the crew. Each faces right with its origin on the deck ── */
  // three block letters, drawn rather than set
  function mit(x, y, h, color, turn) {
    var u = h / 8; ctx.save(); ctx.translate(x, y); ctx.rotate(turn || 0); ctx.scale(u, u); ctx.strokeStyle = color; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.lineTo(3, -3.500); ctx.lineTo(6, -8); ctx.lineTo(6, 0); ctx.moveTo(9.300, 0); ctx.lineTo(9.300, -8); ctx.moveTo(12, -8); ctx.lineTo(18, -8); ctx.moveTo(15, -8); ctx.lineTo(15, 0); ctx.stroke(); ctx.restore();
  }
  function tube(pts, r, color) { // a limb: ink underneath, colour on top
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = LINE; ctx.lineWidth = r * 2 + 2.8; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = r * 2; ctx.stroke();
  }
  function blob(d, fill, w) { var p = new Path2D(d); ctx.fillStyle = fill; ctx.fill(p); if (w !== 0) { ctx.strokeStyle = LINE; ctx.lineWidth = w || 1.5; ctx.stroke(p); } }
  function ball(x, y, rx, ry, fill, turn, w) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn || 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); if (w !== 0) { ctx.strokeStyle = LINE; ctx.lineWidth = w || 1.5; ctx.stroke(); } }
  function dot(x, y, r) { ctx.fillStyle = LINE; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  function tyre(x, y, r, roll, hub) {
    ball(x, y, r, r, '#fff', 0, 3.4); ctx.strokeStyle = '#777'; ctx.lineWidth = 1; ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = roll / r + i * Math.PI / 3; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); } ctx.stroke(); ball(x, y, 2.600, 2.600, hub || '#ffd65c', 0, 1.2);
  }
  var LINE = '#2a1a1a';

  // the fox runs like a ninja: chest down, arms straight back, headband tails flying
  function fox(m, t) {
    var F = '#f08a32', F2 = '#c9641a', ph = m.roll / 11, fly = m.air > 0, i;
    ctx.save(); ctx.translate(0, -30); ctx.rotate(m.spin); ctx.translate(0, 30 + (fly ? 0 : -Math.abs(Math.sin(ph)) * 3));
    function leg(o, c) {
      var a = ph + o, fx = fly ? (o ? -30 : 16) : -9 + Math.cos(a) * 21, fy = fly ? (o ? -17 : -13) : Math.min(-3, -3 - Math.sin(a) * 15), kx = (-9 + fx) / 2 + 7, ky = (-23 + fy) / 2 - 3;
      tube([[-9, -23], [kx, ky], [fx, fy]], 3.6, c); tube([[fx - 1, fy], [fx + 6, fy + .5]], 2.4, '#2f2f2f');
    }
    leg(Math.PI, F2);
    tube([[10, -39], [-26, -49 + Math.sin(t * 13) * 1.2]], 2.700, F2); // far arm
    var w = Math.sin(t * 9) * 4; // tail
    blob('M-13 -26C-26 ' + (-34 + w * .3) + ' -36 ' + (-26 + w) + ' -56 ' + (-33 + w) + 'C-48 ' + (-22 + w) + ' -30 -14 -13 -20Z', F); blob('M-45 ' + (-30.500 + w) + 'L-56 ' + (-33 + w) + 'C-52 ' + (-26 + w) + ' -48 ' + (-23.500 + w) + ' -42 ' + (-22 + w) + 'L-45 ' + (-26 + w) + 'Z', '#fff', 1.2);
    leg(0, F);
    blob('M-16 -27C-14 -36 4 -47 15 -46C20 -42 19 -34 14 -31C4 -25 -6 -18 -13 -19C-16 -21 -17 -24 -16 -27Z', K.ACCENT); mit(-6.500, -25.500, 8, '#fff', -.52); // shirt
    // head
    ctx.save(); ctx.translate(23, -48); ctx.rotate(.1);
    ctx.strokeStyle = K.ACCENT; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(-10, -6); ctx.quadraticCurveTo(-20, -9 + w * .7, -31, -5 + w); ctx.moveTo(-10, -5); ctx.quadraticCurveTo(-19, -2 + w * .5, -27, 2 + w * .8); ctx.stroke();
    blob('M-9 -9L-11 -25L1 -13Z', F); blob('M0 -12L4 -26L10 -10Z', F); blob('M3 -14L4.500 -21L7.500 -12Z', '#5b2c12', 0);
    blob('M-12 -2C-13 -11 -3 -15 6 -12C13 -10 15 -5 25 1C24 5 15 9 5 9C-4 10 -11 6 -12 -2Z', F); blob('M25 1C24 5 15 9 5 9C1 9 -2 8 -4 7C3 6 8 1 14 0C18 0 22 0 25 1Z', '#fff', 1.1);
    ctx.strokeStyle = K.ACCENT; ctx.lineWidth = 4.600; ctx.beginPath(); ctx.moveTo(-11.500, -5.500); ctx.quadraticCurveTo(0, -11, 13, -6.500); ctx.stroke(); blob('M-1 -12.500L8 -11L7.500 -5.800L-1.500 -7Z', '#dfe3e6', 1.1);
    dot(24.500, 1, 2.200); dot(8.500, -1.500, 1.700); ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(4.500, -5); ctx.lineTo(11, -3.500); ctx.moveTo(13, 5.500); ctx.quadraticCurveTo(17, 6, 20, 4); ctx.stroke(); ctx.restore();
    tube([[12, -38], [-24, -43 + Math.sin(t * 13 + 1) * 1.2]], 2.900, F); ball(-26, -43 + Math.sin(t * 13 + 1) * 1.2, 3.600, 3.200, F, 0, 1.3); // near arm
    ctx.restore();
  }

  // the bear stands very straight on a Segway
  function bear(m, t) {
    var B = '#4d8fd6', B2 = '#3a72b2', lean = .07 + Math.sin(t * 1.7) * .025;
    ctx.save(); ctx.scale(m.turn, 1);
    ctx.save(); ctx.translate(0, -10); ctx.rotate(lean + m.tilt); ctx.translate(0, 10);
    tube([[14, -10], [19, -47]], 1.5, '#8b8f94'); tube([[14, -49], [23, -47]], 1.8, '#2f2f2f'); // post and bar
    tube([[-9, -26], [-9, -15]], 4.600, B2); tube([[0, -26], [0, -15]], 4.600, B); ball(-6, -13.500, 6, 3, B2, 0, 1.3); ball(3, -13.500, 6, 3, B, 0, 1.3);
    tube([[0, -45], [9, -40], [18, -46]], 3.200, B2);
    ball(-17, -29, 4, 4, B); // tail
    blob('M-17 -28C-19 -42 -12 -53 -3 -53C7 -53 12 -42 10 -29C9 -22 -15 -21 -17 -28Z', K.ACCENT); mit(-13, -27, 8.5, '#fff', 0);
    // head
    ctx.save(); ctx.translate(0, -62 + Math.sin(t * 3.400) * .6);
    ball(-10, -11, 5, 5, B); ball(6, -12, 5, 5, B); ball(6, -12, 2.300, 2.300, '#f3c6cf', 0, 0);
    ball(-1, 0, 14.500, 13, B); ball(8.500, 4, 7.500, 5.600, '#dbe9f7', 0, 1.2); ball(12.500, 1, 2.800, 2.100, LINE, 0, 0); dot(4, -3, 1.700); ctx.strokeStyle = LINE; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(5, 6); ctx.quadraticCurveTo(9, 9, 13, 5.500); ctx.stroke(); ball(-2, 4.500, 2.600, 1.600, '#f3a9b8', 0, 0);
    // cap
    blob('M-14.500 -5C-14 -16 -6 -19 1 -18C9 -17 12.500 -12 12.500 -7Z', '#d9d9d9'); blob('M9 -8.500C15 -10 21 -8 24 -5C19 -5 14 -5 8 -6Z', K.ACCENT, 1.3); mit(-6, -8, 6, K.ACCENT, .05); ctx.restore();
    tube([[-5, -45], [6, -36], [20, -46]], 3.600, B); ball(20, -47, 3.800, 3.500, B, 0, 1.3);
    ctx.restore();
    blob('M-14 -12L14 -12L12 -8L-12 -8Z', '#2f2f2f', 1.2); tyre(0, -10, 10, m.roll, K.ACCENT); ctx.restore();
  }

  // the elephant leans back on a chopper with very tall bars
  function elephant(m, t) {
    var P = '#f59ac0', P2 = '#d97aa3', shake = Math.sin(t * 31) * .35;
    ctx.save(); ctx.translate(-31, -12); ctx.rotate(-m.wheelie + m.tilt); ctx.translate(31, 12);
    tyre(-31, -13, 13, m.roll, '#ffd65c'); tyre(46, -11, 11, m.roll, '#ffd65c');
    ctx.translate(0, shake);
    ctx.lineCap = 'round'; tube([[46, -11], [19, -50]], 1.400, '#c9ced3'); // long fork
    tube([[-30, -13], [-8, -10], [14, -14]], 1.700, '#c9ced3'); tube([[-42, -7], [6, -7]], 1.800, '#c9ced3');
    blob('M-10 -8L-6 -25L10 -25L12 -8Z', '#8b8f94'); ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); [-20, -16, -12].forEach(function (y) { ctx.moveTo(-7, y); ctx.lineTo(10, y); }); ctx.stroke();
    blob('M-6 -26C-2 -36 12 -38 22 -40C22 -33 14 -26 6 -24Z', K.ACCENT); blob('M-46 -20C-42 -31 -28 -31 -20 -27L-8 -24L-12 -19L-24 -21C-32 -24 -40 -22 -46 -20Z', K.ACCENT);
    ball(25, -43, 4.500, 4.500, '#ffe08a', 0, 1.3); // lamp
    tube([[19, -50], [15, -72], [8, -75]], 1.300, '#c9ced3'); // bars
    // flag on the back
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-40, -24); ctx.lineTo(-48, -70); ctx.stroke();
    var f = Math.sin(t * 11) * 2; blob('M-48 -70C-56 ' + (-72 + f) + ' -64 ' + (-66 - f) + ' -73 ' + (-67 + f) + 'L-71 ' + (-55 + f) + 'C-62 ' + (-55 - f) + ' -54 ' + (-60 + f) + ' -46 -58Z', K.ACCENT, 1.3); mit(-68, -58 + f * .5, 6.500, '#fff', -.06);
    // rider
    tube([[-18, -31], [-34, -27 + f]], 1.100, P2); tube([[-14, -29], [4, -30], [13, -13]], 5, P); ball(16, -10, 6.500, 4, P, .1); // leg on the peg
    tube([[-6, -51], [2, -60], [8, -74]], 3.300, P2);
    blob('M-28 -31C-31 -46 -22 -59 -11 -59C1 -59 6 -46 3 -33C1 -24 -26 -23 -28 -31Z', '#e6e6e6'); mit(-21, -36, 9.500, K.ACCENT, .03);
    ctx.save(); ctx.translate(-6, -70); ctx.rotate(-m.wheelie * .4 + Math.sin(t * 2.600) * .03);
    var up = m.wheelie * 26, s = Math.sin(t * 4) * 2; // trunk
    ctx.beginPath(); ctx.moveTo(9, -5); ctx.bezierCurveTo(22, -4, 25, 6 - up * .4, 24, 14 - up * 1.1 + s); ctx.bezierCurveTo(24, 19 - up * 1.4 + s, 30, 20 - up * 1.8 + s, 33, 15 - up * 2 + s); ctx.lineTo(38, 18 - up * 2 + s); ctx.bezierCurveTo(33, 28 - up * 1.8 + s, 17, 27 - up * 1.2 + s, 16.500, 15 - up * .7 + s); ctx.quadraticCurveTo(15, 8, 6, 9); ctx.closePath();
    ctx.fillStyle = P; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.stroke();
    ball(0, -1, 16, 14.500, P); ctx.fillStyle = P; ctx.beginPath(); ctx.ellipse(11, 1, 5, 6, 0, 0, 7); ctx.fill();
    blob('M10 8C13 10 17 10 20 8C18 13 12 14 8 11Z', '#fff', 1.1); dot(9, -3, 1.800); ball(6, 4, 2.800, 1.800, '#ee6f9f', 0, 0);
    blob('M-15 -6C-15 -18 -6 -21 1 -20C10 -19 15 -13 14.500 -8C6 -11 -6 -10 -15 -6Z', K.ACCENT); mit(-5.500, -11.500, 6, '#fff', -.1); // helmet
    ctx.save(); ctx.translate(-4, -2); ctx.rotate(Math.sin(t * 5) * .09 + m.wheelie * .3); blob('M2 -7C-6 -14 -20 -12 -22 0C-23 11 -14 18 -6 14C0 11 4 2 2 -7Z', P); blob('M-3 -4C-9 -8 -17 -6 -18 1C-18 8 -12 12 -7 9C-3 6 -1 1 -3 -4Z', '#fbd0e0', 0); ctx.restore();
    ctx.restore();
    tube([[-12, -50], [-1, -52], [9, -75]], 3.800, P); ball(9, -76, 4.200, 3.800, P, 0, 1.3);
    ctx.restore();
    if (m.wheelie > .2) { ctx.strokeStyle = K.ACCENT; ctx.lineWidth = 1.8; ctx.beginPath(); [[32, -106, 5, -5], [38, -98, 7, -1], [26, -110, 1, -7]].forEach(function (q) { ctx.moveTo(q[0] - 4, q[1]); ctx.lineTo(q[0] - 4 + q[2], q[1] + q[3]); }); ctx.stroke(); }
  }

  /* ── motion ── */
  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true, shown = -1;
  var puffs = [], played = false;
  // off: how far behind the beaver. back, front: where its wheels or feet are, so they clear the gaps. T, h: a jump's length (s) and height
  function member(o) { o.air = o.vy = o.g = o.k = o.roll = o.spin = o.tilt = o.wheelie = o.crouch = o.flip = 0; o.turn = 1; o.trick = ''; o.act = -1; o.wait = -1; o.count = 0; o.until = 0; return o; }
  var crew = [
    member({ off: 306, back: 34, front: 48, T: 1.12, h: 40, top: 112, tricks: ['wheelie'] }),
    member({ off: 198, back: 14, front: 14, T: .76, h: 38, top: 94, tricks: ['360'] }),
    member({ off: 110, back: 14, front: 14, T: .76, h: 44, top: 84, tricks: ['front flip'] }),
    member({ off: 0, back: 19, front: 19, T: .8, h: 57, top: 88, tricks: ['ollie', 'kickflip'] })
  ], lead = crew[3];
  function leadX() { return W < 780 ? Math.max(352, W * .74) : Math.max(400, Math.min(W * .36, 600)); }
  function place(m) { return ((dist + leadX() - (m ? m.off : 0)) % LAP + LAP) % LAP; }
  function hop(m, name) { m.g = 8 * m.h / (m.T * m.T); m.vy = m.v0 = 4 * m.h / m.T; m.air = .01; m.crouch = 0; m.trick = name || ''; m.wheelie *= .5; m.act = -1; puff(m, 2); }
  function perform(m) {
    if (m.air > 0 || m.act >= 0) return;
    var name = m.tricks[m.count++ % m.tricks.length]; m.name = name; m.until = clock + 1.2;
    if (name === 'wheelie') m.act = 0; else hop(m, name);
  }
  function press(e) {
    played = true;
    var x = e && e.clientX !== undefined ? (e.clientX - canvas.getBoundingClientRect().left) / scale : -1, near = x < 0 ? [] : crew.filter(function (m) { return Math.abs(leadX() - m.off - x) < 46; });
    if (near.length) perform(near[near.length - 1]);
    else crew.forEach(function (m) { m.wait = m.off / 306 * .55; }); // everyone, one after another
    if (!reduce) wake();
  }
  function puff(m, n) { for (var i = 0; i < n; i++) puffs.push({ x: dist + leadX() - m.off - m.back + i * (m.back + m.front) / 2, r: 2 + Math.random() * 2, t: 0 }); }
  function overGap(m, x) { return GAPS.some(function (g) { return x > g[0] - m.front && x < g[1] + m.back; }); }
  function atCone(m, x) { return CONES.some(function (c) { return x > c - m.front - 24 && x < c + m.back + 8; }); }
  function move(m, dt) {
    var here = place(m), next = here + vel * dt * 2;
    m.roll += vel * dt;
    if (m.wait >= 0 && (m.wait -= dt) < 0) { m.wait = -1; perform(m); }
    if (!(m.air > 0) && vel > 0 && (overGap(m, next) || (goal === null && atCone(m, next)))) hop(m); // nobody rides off the edge
    if (m.air > 0) {
      m.air += m.vy * dt; m.vy -= m.g * dt; m.k = Math.max(0, Math.min(1, (1 - m.vy / m.v0) / 2));
      if (m.air < 5 && m.vy < 0 && overGap(m, here)) { m.vy = m.v0 * .4; m.air = Math.max(m.air, .5); }
      if (m.air <= 0) { m.air = m.vy = m.k = 0; m.crouch = 1; m.trick = ''; puff(m, 3); }
    }
    m.crouch *= Math.pow(.002, dt);
    var s = Math.max(0, Math.min(1, (m.k - .1) / .75)), e = s * s * (3 - 2 * s);
    m.spin = m.trick === 'front flip' ? e * Math.PI * 2 : 0;
    m.turn = m.trick === '360' ? Math.cos(e * Math.PI * 2) || .01 : 1; if (Math.abs(m.turn) < .12) m.turn = m.turn < 0 ? -.12 : .12;
    m.flip = m.trick === 'kickflip' ? Math.max(0, Math.min(1, (m.k - .16) / .62)) : 0;
    m.tilt = m.air > 0 ? (m.k - .5) * .34 : 0;
    if (m.act >= 0) { m.act += dt; var w = m.act / 1.5; m.wheelie = w < 1 ? Math.sin(Math.min(1, w * 3) * Math.PI / 2) * .5 * (w > .7 ? Math.cos((w - .7) / .3 * Math.PI / 2) : 1) : 0; if (w >= 1) { m.act = -1; puff(m, 2); } }
    else m.wheelie *= Math.pow(.001, dt);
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
    ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    far(clock);
    for (var base = Math.floor(dist / LAP) * LAP - dist; base < W; base += LAP) {
      ctx.save(); ctx.translate(base, 0);
      decks.forEach(function (d) { if (base + d.x1 > -4 && base + d.x0 < W + 4) paint(d.ops); });
      if (base + WX + 60 > 0 && base + SHOP - 60 < W) wheel(clock);
      if (base + 1100 > 0 && base + 860 < W) cars(clock);
      things.forEach(function (d) { if (base + d.x1 > -4 && base + d.x0 < W + 4) paint(d.ops); });
      CONES.forEach(function (c) { if (base + c > -20 && base + c < W + 20) { ctx.save(); ctx.translate(c, DECK); paint(cone); ctx.restore(); } });
      ctx.restore();
    }
    sea(clock); jump(clock);
    ctx.strokeStyle = '#8f8f8f'; ctx.lineWidth = 1.3;
    puffs.forEach(function (q) { ctx.globalAlpha = 1 - q.t / .5; ctx.beginPath(); ctx.arc(q.x - dist, DECK - 3 - q.t * 12, q.r + q.t * 9, 0, 7); ctx.stroke(); });
    ctx.globalAlpha = 1;
    var bx = leadX();
    [elephant, bear, fox].forEach(function (who, i) { var m = crew[i]; ctx.save(); ctx.translate(bx - m.off, DECK - m.air); ctx.lineCap = ctx.lineJoin = 'round'; who(m, clock); ctx.restore(); });
    // the beaver's tail pops the board, the nose comes up, then it levels out over the top
    var k = lead.k, tilt = lead.air > 0 ? (k < .5 ? -.5 * Math.sin(k * 2 * Math.PI) : .16 * Math.sin((k - .5) * 2 * Math.PI)) : Math.sin(clock * 9) * .008;
    beaver(bx, clock, dist, lead.air, tilt, lead.air > 0 ? .5 * Math.sin(k * Math.PI) : lead.crouch, lead.flip);
    crew.forEach(function (m) { if (clock < m.until) label(bx - m.off, DECK - m.air - m.top - Math.sin(m.flip * Math.PI) * 9, m.name); });
    if (!played && !(lead.air > 0) && !canvas.hasAttribute('data-quiet') && !root.contains('load')) label(bx, DECK - 88, coarse ? 'tap us' : 'space, or tap us');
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
      var left = goal - (dist + leadX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED; } else want = Math.max(-1300, Math.min(1300, left * 2.2));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null ? 6 : 3));
    dist += vel * dt;
    crew.forEach(function (m) { move(m, dt); });
    puffs = puffs.filter(function (q) { q.t += dt; return q.t < .5; });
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
  size(); wake();
})();
