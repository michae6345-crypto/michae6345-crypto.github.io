/* A beaver skating a pier from Los Angeles to Cambridge along the bottom of the page: beach things at one end,
   the dome at the other. Space or a tap does a trick, an ollie and then a kickflip. One canvas, no libraries. Pauses when the tab is hidden. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.Sketch || !window.Path2D) return;
  var ctx = canvas.getContext('2d'), S = window.Sketch, K = S.colors, D = S.draw, root = document.documentElement.classList;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = window.matchMedia('(pointer: coarse)').matches;
  var milesEl = document.getElementById('miles');
  // the drawing is H tall, the sea is at SEA and the beaver skates on DECK. The trip from LA to MIT is one lap, then it repeats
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
    paint(back); paint(body);
    ctx.save(); ctx.translate(0, Math.sin(t * 4.200) * .7); paint(head); ctx.restore();
    scarf(t, Math.min(air, 30) * .2); arm(t, Math.min(air / 30, 1));
    ctx.restore(); ctx.restore();
  }

  /* ── motion ── */
  var W = 0, scale = 1, dpr = 1, dist = 0, vel = SPEED, goal = null, last = 0, clock = 0, raf = 0, visible = true, shown = -1;
  var air = 0, vy = 0, crouch = 0, puffs = [], played = false, tricks = 0, trick = '', tagText = '', tagUntil = 0, VY = 290, GRAV = 730;
  function beaverX() { return Math.max(92, Math.min(W * .3, 470)); }
  function place() { return ((dist + beaverX()) % LAP + LAP) % LAP; }
  function up() { return air > 0 || vy > 0; }
  function hop(name) { trick = name; vy = VY; air = .01; crouch = 0; puff(2); }
  // taps go ollie, kickflip, ollie, kickflip
  function press() {
    if (!up()) { hop(tricks++ % 2 ? 'kickflip' : 'ollie'); tagText = trick; tagUntil = clock + 1.1; }
    played = true; if (!reduce) wake();
  }
  function puff(n) { for (var i = 0; i < n; i++) puffs.push({ x: dist + beaverX() - 22 + i * 18, r: 2 + Math.random() * 2, t: 0 }); }
  function overGap(x) { return GAPS.some(function (g) { return x > g[0] - 19 && x < g[1] + 17; }); }
  function atCone(x) { return CONES.some(function (c) { return x > c - 42 && x < c + 26; }); }

  function size() {
    if (!canvas.clientWidth) return; // hidden when a phone is on its side
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var before = W ? place() : LA;
    W = canvas.clientWidth;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); scale = canvas.clientHeight / H; W /= scale;
    dist = before - beaverX();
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
    var bx = beaverX(), k = up() ? (1 - vy / VY) / 2 : 0; // k runs 0 to 1 over a jump
    // the tail pops, the nose comes up, then it levels out over the top
    var tilt = up() ? (k < .5 ? -.5 * Math.sin(k * 2 * Math.PI) : .16 * Math.sin((k - .5) * 2 * Math.PI)) : Math.sin(clock * 9) * .008;
    var flip = up() && trick === 'kickflip' ? Math.max(0, Math.min(1, (k - .16) / .62)) : 0;
    beaver(bx, clock, dist, air, tilt, up() ? .5 * Math.sin(k * Math.PI) : crouch, flip);
    if (clock < tagUntil) label(bx, DECK - air - 88 - Math.sin(flip * Math.PI) * 9, tagText);
    else if (!played && !up() && !canvas.hasAttribute('data-quiet') && !root.contains('load')) label(bx, DECK - 84, coarse ? 'tap for a trick' : 'space for a trick');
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
      var left = goal - (dist + beaverX());
      if (Math.abs(left) < 6) { goal = null; vel = SPEED; } else want = Math.max(-1300, Math.min(1300, left * 2.2));
    }
    vel += (want - vel) * Math.min(1, dt * (goal !== null ? 6 : 3));
    dist += vel * dt;
    var here = place(), next = here + vel * dt * 2;
    if (!up() && (overGap(next) || (goal === null && atCone(next)))) { vel = Math.max(vel, SPEED); hop('ollie'); } // never rides off the edge
    if (up()) {
      air += vy * dt; vy -= GRAV * dt;
      if (air < 6 && vy < 0 && overGap(here)) vy = 130;
      if (air <= 0) { air = 0; vy = 0; crouch = 1; puff(3); }
    }
    crouch *= Math.pow(.002, dt);
    puffs = puffs.filter(function (q) { q.t += dt; return q.t < .5; });
    draw(); go();
  }
  function go() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame); }
  function wake() { last = performance.now(); go(); }

  function travel(to) {
    var target = Math.floor((dist + beaverX()) / LAP) * LAP + to;
    if (reduce) { dist = target - beaverX(); draw(); return; }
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
