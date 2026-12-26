/* A tiny pen. Every drawing on the site (the pier scene, the preview cards) is made of
   wobbly strokes from here, so they all look like they came from the same hand.
   A drawing is a list of ops: { d: svg path, s: stroke, f: fill, w: line width }. */
(function () {
  var INK = '#1c1c1c', GREEN = '#5d7f66', BRICK = '#a31f34', ACCENT = '#a31f34', BLUE = '#3f74b5', GREY = '#a9a9a9', SAND = '#b98a4e';

  function Pen(seed) {
    var s = seed || 7, ops = [];
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    function j(a) { return (rnd() - .5) * 2 * a; }
    function n(v) { return Math.round(v * 10) / 10; }

    // smooth curve through points, each nudged a little
    function through(pts, wob) {
      var p = pts.map(function (q) { return [q[0] + j(wob), q[1] + j(wob)]; });
      var d = 'M' + n(p[0][0]) + ' ' + n(p[0][1]);
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
        d += 'C' + n(b[0] + (c[0] - a[0]) / 6) + ' ' + n(b[1] + (c[1] - a[1]) / 6) + ' ' +
          n(c[0] - (e[0] - b[0]) / 6) + ' ' + n(c[1] - (e[1] - b[1]) / 6) + ' ' + n(c[0]) + ' ' + n(c[1]);
      }
      return d;
    }
    // a straight line with a bit of hand in it
    function seg(x1, y1, x2, y2) {
      var len = Math.hypot(x2 - x1, y2 - y1), w = Math.min(1.1, .25 + len / 130);
      return through([[x1, y1], [x1 + (x2 - x1) * .35, y1 + (y2 - y1) * .35], [x1 + (x2 - x1) * .7, y1 + (y2 - y1) * .7], [x2, y2]], w);
    }
    var P = {
      ops: ops, rnd: rnd,
      add: function (d, o) { o = o || {}; ops.push({ d: d, s: o.s === undefined ? INK : o.s, f: o.f, w: o.w || 1.5 }); return P; },
      line: function (x1, y1, x2, y2, o) { return P.add(seg(x1, y1, x2, y2), o); },
      curve: function (pts, o) { o = o || {}; return P.add(through(pts, o.j === undefined ? .7 : o.j) + (o.close ? 'Z' : ''), o); },
      // closed shape: a clean fill underneath, then each edge drawn on its own so corners overshoot
      poly: function (pts, o) {
        o = o || {};
        P.add('M' + pts.map(function (p) { return n(p[0]) + ' ' + n(p[1]); }).join('L') + 'Z', { s: null, f: o.f || '#fff' });
        var d = '';
        pts.forEach(function (p, i) {
          var q = pts[(i + 1) % pts.length];
          if (o.open && i === pts.length - 1) return;
          d += seg(p[0], p[1], q[0], q[1]);
        });
        return P.add(d, { s: o.s, w: o.w });
      },
      rect: function (x, y, w, h, o) { return P.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o); },
      oval: function (cx, cy, rx, ry, o) {
        var pts = [], a0 = rnd() * 6;
        for (var i = 0; i <= 9; i++) { var a = a0 + i / 9 * Math.PI * 2.04; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
        return P.add(through(pts, Math.min(.6, rx / 12)), o);
      },
      // parallel pencil strokes clipped by eye to a box
      hatch: function (x, y, w, h, gap, o) {
        var d = '';
        for (var i = gap / 2; i < w; i += gap) d += seg(x + i + j(.6), y + rnd() * 2, x + i + j(.6), y + h - rnd() * 2);
        return P.add(d, o || { s: GREY, w: .9 });
      }
    };
    return P;
  }

  /* ── things to draw. x is the left or centre, g is the ground ── */
  var D = {};

  D.palm = function (p, x, g, h, lean) {
    var tx = x + lean, ty = g - h;
    p.curve([[x - 3, g], [x - 2 + lean * .25, g - h * .5], [tx - 1.6, ty]], { w: 1.4 });
    p.curve([[x + 3, g], [x + 2 + lean * .25, g - h * .5], [tx + 1.6, ty]], { w: 1.4 });
    var ring = '';
    for (var t = .1; t < .95; t += 7 / h) {
      var cx = x + lean * t * t, cy = g - h * t;
      ring += 'M' + (cx - 2.4) + ' ' + cy + 'l4.8 ' + (p.rnd() * 2 - 1.6);
    }
    p.add(ring, { w: .9 });
    [-172, -142, -112, -72, -42, -12, 14, 166].forEach(function (a) {
      var r = a * Math.PI / 180, L = 23 + p.rnd() * 7, droop = 12 + p.rnd() * 6;
      var ex = tx + Math.cos(r) * L, ey = ty + Math.sin(r) * L * .72 + droop * .7;
      var mx = tx + Math.cos(r) * L * .55, my = ty + Math.sin(r) * L * .72 - 1;
      p.curve([[tx, ty], [mx, my], [ex, ey]], { s: GREEN, w: 1.6 });
      var d = '';
      for (var k = .25; k <= 1; k += .13) {
        var qx = (1 - k) * (1 - k) * tx + 2 * (1 - k) * k * mx + k * k * ex, qy = (1 - k) * (1 - k) * ty + 2 * (1 - k) * k * my + k * k * ey;
        d += 'M' + qx.toFixed(1) + ' ' + qy.toFixed(1) + 'l' + (p.rnd() * 2 - 1).toFixed(1) + ' ' + (5 + p.rnd() * 4).toFixed(1);
      }
      p.add(d, { s: GREEN, w: 1.1 });
    });
  };

  D.cone = function (p) { // drawn around 0,0 so it can be knocked over
    p.poly([[-6, -3], [-2, -20], [2, -20], [6, -3]], { f: '#f58b54', w: 1.3 });
    p.poly([[-4.600, -9], [-3.400, -14], [3.400, -14], [4.600, -9]], { w: 1 });
    p.poly([[-10, 0], [-9, -3], [9, -3], [10, 0]], { f: '#f58b54', w: 1.3 });
  };

  // the Great Dome at MIT
  D.dome = function (p, cx, g, k) {
    k = k || 1;
    function X(v) { return cx + v * k; } function Y(v) { return g - v * k; }
    [-1, 1].forEach(function (m) {
      p.rect(m < 0 ? X(-128) : X(56), Y(38), 72 * k, 38 * k);
      p.line(X(m * 128), Y(33), X(m * 57), Y(33), { w: 1 });
      for (var i = 0; i < 6; i++) p.rect(X(m < 0 ? -122 + i * 11 : 62 + i * 11), Y(27), 5 * k, 19 * k, { w: .9, s: '#777' });
    });
    p.rect(X(-56), Y(56), 112 * k, 56 * k);
    p.rect(X(-60), Y(62), 120 * k, 6 * k);
    p.rect(X(-46), Y(71), 92 * k, 9 * k);
    p.rect(X(-40), Y(77), 80 * k, 6 * k, { w: 1.2 });
    p.curve([[X(-35), Y(77)], [X(-31), Y(92)], [X(-18), Y(104)], [X(0), Y(108)], [X(18), Y(104)], [X(31), Y(92)], [X(35), Y(77)]], { f: '#fff', j: .4, w: 1.7 });
    p.curve([[X(12), Y(103)], [X(22), Y(95)], [X(27), Y(80)]], { s: GREY, w: 1 });
    p.curve([[X(5), Y(105)], [X(14), Y(96)], [X(18), Y(80)]], { s: GREY, w: 1 });
    p.rect(X(-6), Y(111), 12 * k, 4 * k, { w: 1.1 });
    for (var c = 0; c < 8; c++) {
      var x = -45 + c * 12.4;
      p.rect(X(x), Y(53), 3.6 * k, 43 * k, { w: 1 });
    }
    p.rect(X(-52), Y(10), 104 * k, 3.4 * k, { w: 1 }); p.rect(X(-56), Y(6.6), 112 * k, 3.3 * k, { w: 1 }); p.rect(X(-60), Y(3.3), 120 * k, 3.3 * k, { w: 1 });
  };

  /* ── preview cards, 240 × 126 ── */
  var C = {};
  C.mit = function (p) {
    D.dome(p, 120, 112, .82);
    p.line(4, 112, 236, 112);
    p.add('M8 119q4 -4 8 0m20 1q4 -4 8 0m40 -1q4 -4 8 0m44 1q4 -4 8 0m46 -1q4 -4 8 0', { s: GREEN, w: 1.2 });
  };
  C.yc = function (p) {
    p.rect(82, 20, 76, 76, { f: '#f26522', s: INK });
    p.line(103, 38, 120, 61, { s: '#fff', w: 6 }); p.line(137, 38, 120, 61, { s: '#fff', w: 6 }); p.line(120, 60, 120, 81, { s: '#fff', w: 6 });
    p.add('M66 30l-10 -6m8 24l-12 0m14 18l-9 7M174 30l10 -6m-8 24l12 0m-14 18l9 7', { s: GREY, w: 1.6 });
  };
  C.ucla = function (p) { // a saddle, seen as contour lines
    // x²/a² − y²/b² = ±c², so black and red share asymptotes and never cross
    [12, 28, 45].forEach(function (c) {
      [-1, 1].forEach(function (m) {
        var side = [], up = [];
        for (var t = -2.6; t <= 2.61; t += .2) {
          var ch = c * Math.cosh(t), sh = c * Math.sinh(t);
          if (Math.abs(sh) < 57 && ch < 68) side.push([120 + m * ch * 1.5, 63 + sh * .92]);
          if (Math.abs(sh) < 64 && ch < 60) up.push([120 + sh * 1.5, 63 + m * ch * .92]);
        }
        p.curve(side, { j: .4, w: 1.4 }); p.curve(up, { j: .4, w: 1.4, s: ACCENT });
      });
    });
    p.oval(120, 63, 4.5, 4.5, { f: INK, s: INK });
  };
  C.calstatela = function (p) { // daily visits and a forecast
    p.line(26, 12, 26, 106); p.line(26, 106, 220, 106);
    var a = [], b = [];
    for (var i = 0; i <= 26; i++) {
      var y = 66 - Math.sin(i / 3.1) * 17 - Math.sin(i / 1.3) * 8;
      a.push([32 + i * 7, y + (p.rnd() - .5) * 11]); if (i > 10) b.push([32 + i * 7, y]);
    }
    p.curve(a, { w: 1.4, j: .2 }); p.curve(b, { s: ACCENT, w: 3, j: .2 });
    var d = ''; for (var k = 14; k < 104; k += 9) d += 'M102 ' + k + 'v4'; p.add(d, { s: GREY, w: 1.2 });
  };
  C.algoverse = function (p) { // two loss curves, one plateaus and one keeps going
    p.line(26, 12, 26, 106); p.line(26, 106, 220, 106);
    p.curve([[32, 20], [52, 44], [84, 55], [130, 59], [214, 62]], { w: 1.6 });
    p.curve([[32, 20], [50, 50], [82, 74], [130, 90], [214, 99]], { s: ACCENT, w: 2.6 });
  };
  C.aiml = function (p) { // whiteboard with a small network on it
    p.rect(42, 14, 156, 82); p.line(66, 96, 56, 118); p.line(174, 96, 184, 118);
    var L = [[74, [34, 55, 76]], [120, [26, 45, 65, 84]], [166, [42, 68]]];
    for (var i = 0; i < 2; i++) L[i][1].forEach(function (y) { L[i + 1][1].forEach(function (z) { p.line(L[i][0], y, L[i + 1][0], z, { s: '#b9b9b9', w: .9 }); }); });
    L.forEach(function (c, i) { c[1].forEach(function (y) { p.oval(c[0], y, 5, 5, { f: i === 1 ? '#f3d7dc' : '#fff', s: i === 1 ? ACCENT : INK, w: 1.5 }); }); });
  };
  C.work = function (p) { // a stack of pages
    [[92, 22, -1], [104, 17, 0], [116, 12, 1]].forEach(function (c) { p.rect(c[0], c[1], 66, 88); });
    p.line(126, 28, 162, 28, { w: 2.4 });
    var d = ''; for (var y = 40; y < 62; y += 7) d += 'M126 ' + y + 'h' + (36 + p.rnd() * 10); p.add(d, { s: GREY, w: 1.3 });
    p.curve([[126, 90], [138, 82], [148, 84], [158, 70], [172, 67]], { s: ACCENT, w: 2.2 });
  };

  C.voices = function (p) { // the same thing said in different hands, one of them picked out
    [[14, 0], [38, 1], [62, 2], [86, 3], [110, 4]].forEach(function (r) {
      var pts = [], w = [[17, 5], [25, 8], [13, 7], [34, 6], [20, 9]][r[1]];
      for (var x = 30; x < 208; x += w[0] / 2) pts.push([x, r[0] + (pts.length % 2 ? 1 : -1) * w[1] * (.5 + p.rnd() * .5)]);
      p.curve(pts, { j: .4, w: r[1] === 2 ? 2.4 : 1.4, s: r[1] === 2 ? ACCENT : INK });
    });
    p.curve([[18, 50], [120, 44], [222, 51], [226, 63], [219, 75], [118, 80], [20, 74], [14, 62], [22, 49]], { w: 1.4 });
  };
  C.print = function (p) { // a fingerprint
    [10, 19, 28, 37, 46].forEach(function (r, i) {
      var pts = []; for (var a = -Math.PI - .5 + i * .12; a <= .55 - i * .1; a += .3) pts.push([120 + Math.cos(a) * r, 62 + Math.sin(a) * r * 1.12]);
      pts.push([120 + r * .95, 80 + i * 3], [120 + r * .8, 96 + i * 3 - i * i]);
      p.curve(pts, { j: .6, w: 1.8, s: i === 2 ? ACCENT : INK });
    });
    p.curve([[120, 62], [121, 80], [117, 104]], { w: 1.8 }); p.curve([[110, 70], [111, 88], [106, 106]], { w: 1.8 });
  };
  C.option = function (p) { // payoff at expiry, and the price before it
    p.line(26, 12, 26, 106); p.line(26, 106, 220, 106);
    p.add('M32 98L118 98L204 22', { w: 1.6 });
    p.curve([[32, 96], [70, 93], [98, 84], [124, 69], [156, 46], [200, 13]], { s: ACCENT, w: 2.6 });
    var d = ''; for (var k = 70; k < 104; k += 8) d += 'M118 ' + k + 'v4'; p.add(d, { s: GREY, w: 1.2 });
  };
  C.receipt = function (p) { // a permit, stamped
    p.poly([[72, 8], [150, 8], [150, 112], [140, 106], [130, 112], [120, 106], [111, 112], [101, 106], [91, 112], [82, 106], [72, 112]]);
    p.line(84, 24, 126, 24, { w: 2.6 });
    [40, 53, 66, 79].forEach(function (y) { p.line(84, y, 84 + 22 + p.rnd() * 14, y, { s: '#777', w: 1.3 }); p.line(128, y, 140, y, { s: '#777', w: 1.3 }); });
    p.oval(162, 78, 22, 22, { s: ACCENT, w: 2.4 }); p.curve([[151, 79], [159, 88], [175, 67]], { s: ACCENT, w: 3 });
  };
  C.hive = function (p) { // cells, one lesson spreading out of the middle
    function hex(x, y, o) { var q = []; for (var i = 0; i < 6; i++) q.push([x + Math.cos(i * Math.PI / 3 + Math.PI / 6) * 21, y + Math.sin(i * Math.PI / 3 + Math.PI / 6) * 21]); p.poly(q, o); }
    [[81, 26], [120, 26], [159, 26], [61, 60], [179, 60], [81, 94], [120, 94], [159, 94], [140, 60]].forEach(function (c) { hex(c[0], c[1]); });
    hex(100, 60, { f: ACCENT, s: ACCENT });
    p.line(118, 60, 131, 60, { s: ACCENT, w: 2 }); p.line(91, 45, 85, 35, { s: ACCENT, w: 2 }); p.line(109, 45, 115, 35, { s: ACCENT, w: 2 }); p.line(91, 75, 85, 85, { s: ACCENT, w: 2 }); p.line(109, 75, 115, 85, { s: ACCENT, w: 2 }); p.line(82, 60, 70, 60, { s: ACCENT, w: 2 });
  };
  C.paths = function (p) { // many simulated years and the middle one
    p.line(26, 12, 26, 106); p.line(26, 106, 220, 106);
    for (var n = 0; n < 9; n++) {
      var y = 72, pts = [[30, 72]], drift = (n - 4) * 1.05;
      for (var x = 46; x <= 214; x += 14) { y += -drift * .8 - .8 + (p.rnd() - .5) * 8; pts.push([x, Math.max(10, Math.min(102, y))]); }
      p.curve(pts, { j: .3, w: 1.2, s: '#8f8f8f' });
    }
    p.curve([[30, 72], [80, 68], [130, 62], [214, 54]], { s: ACCENT, w: 2.8 });
  };
  C.judge = function (p) { // scales
    p.line(120, 16, 120, 106); p.line(96, 108, 144, 108, { w: 2.2 }); p.line(66, 34, 174, 22, { w: 2 });
    [[66, 34], [174, 22]].forEach(function (c, i) {
      p.line(c[0], c[1], c[0] - 20, c[1] + 40, { w: 1.2 }); p.line(c[0], c[1], c[0] + 20, c[1] + 40, { w: 1.2 });
      p.curve([[c[0] - 22, c[1] + 40], [c[0] - 12, c[1] + 52], [c[0] + 12, c[1] + 52], [c[0] + 22, c[1] + 40]], { w: 1.8, s: i ? INK : ACCENT }); p.line(c[0] - 22, c[1] + 40, c[0] + 22, c[1] + 40, { w: 1.8, s: i ? INK : ACCENT });
    });
  };
  C.ribbon = function (p) {
    p.poly([[108, 66], [96, 114], [111, 104], [120, 114], [124, 70]], { f: ACCENT, s: ACCENT }); p.poly([[132, 66], [146, 112], [131, 104], [122, 114], [117, 70]], { f: ACCENT, s: ACCENT });
    var pts = []; for (var i = 0; i < 28; i++) { var a = i / 28 * Math.PI * 2, r = i % 2 ? 36 : 30; pts.push([120 + Math.cos(a) * r, 44 + Math.sin(a) * r]); }
    p.poly(pts); p.oval(120, 44, 21, 21); p.curve([[110, 45], [117, 53], [131, 35]], { s: ACCENT, w: 3 });
  };
  C.terminal = function (p) { // two sides of a board
    p.poly([[120, 6], [178, 60], [120, 116], [62, 60]]); p.line(62, 60, 178, 60, { s: GREY });
    for (var i = 0; i < 5; i++) p.oval(92 + i * 14, 74, 4, 4, { f: INK });
    for (i = 0; i < 4; i++) p.oval(99 + i * 14, 88, 4, 4, { f: '#fff' });
    p.curve([[108, 102], [104, 80], [116, 58], [122, 36], [118, 18]], { s: ACCENT, w: 2.6 }); p.line(118, 18, 112, 27, { s: ACCENT, w: 2.6 }); p.line(118, 18, 126, 25, { s: ACCENT, w: 2.6 });
  };

  window.Sketch = { Pen: Pen, draw: D, cards: C, colors: { INK: INK, GREEN: GREEN, BRICK: BRICK, ACCENT: ACCENT, BLUE: BLUE, GREY: GREY, SAND: SAND } };
})();
