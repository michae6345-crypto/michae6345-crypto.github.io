/* A tiny pen. Every drawing on the site (the skating scene, the preview cards) is made of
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

  D.tower = function (p, x, g, w, h, top) {
    if (top === 'crown') {
      p.rect(x, g - h, w, h); p.rect(x + w * .14, g - h - 9, w * .72, 9);
      p.rect(x + w * .27, g - h - 15, w * .46, 6);
    } else if (top === 'hall') {
      p.rect(x, g - h, w, h);
      p.poly([[x + 1, g - h], [x + w * .32, g - h - 13], [x + w * .68, g - h - 13], [x + w - 1, g - h]]);
      p.line(x + w / 2, g - h - 13, x + w / 2, g - h - 22);
    } else if (top === 'slant') {
      p.poly([[x, g], [x, g - h], [x + w, g - h - 12], [x + w, g]]);
    } else p.rect(x, g - h, w, h);
    p.hatch(x + 3, g - h + 6, w - 6, h - 12, 5.5);
  };

  D.observatory = function (p, x, g) {
    // the hill it sits on, then the building
    p.curve([[x - 120, g], [x - 70, g - 22], [x - 30, g - 45], [x + 40, g - 47], [x + 90, g - 24], [x + 140, g]], { f: '#fff', w: 1.4 });
    var d = '';
    for (var i = 0; i < 16; i++) d += 'M' + (x - 78 + i * 12 + p.rnd() * 6) + ' ' + (g - 6 - p.rnd() * 14) + 'q2 -5 4 0';
    p.add(d, { s: GREEN, w: 1.2 });
    var y = g - 45;
    p.rect(x - 38, y - 13, 86, 14); p.rect(x - 11, y - 24, 32, 25);
    [[x + 5, y - 24, 15], [x - 31, y - 13, 7.5], [x + 41, y - 13, 7.5]].forEach(function (c) {
      p.curve([[c[0] - c[2], c[1]], [c[0] - c[2] * .75, c[1] - c[2] * .7], [c[0], c[1] - c[2]], [c[0] + c[2] * .75, c[1] - c[2] * .7], [c[0] + c[2], c[1]]], { f: '#e9efea', s: INK, j: .3 });
    });
    p.hatch(x - 8, y - 18, 26, 15, 5);
  };

  D.cactus = function (p, x, g, h) {
    function limb(pts) { p.curve(pts, { s: GREEN, w: 7.5, j: .3 }); p.curve(pts, { s: '#fff', w: 4.6, j: 0 }); }
    limb([[x, g - 1], [x, g - h * .5], [x, g - h]]);
    limb([[x - 2, g - h * .38], [x - 11, g - h * .42], [x - 12, g - h * .7]]);
    limb([[x + 2, g - h * .5], [x + 10, g - h * .54], [x + 11, g - h * .84]]);
    p.line(x, g - 2, x, g - h + 2, { s: GREEN, w: .9 });
  };

  D.mesa = function (p, x, g, w, h) {
    p.poly([[x, g], [x + w * .16, g - h * .45], [x + w * .22, g - h], [x + w * .74, g - h * .97], [x + w * .8, g - h * .42], [x + w, g]], { s: SAND, open: true });
    p.line(x + w * .18, g - h * .5, x + w * .8, g - h * .46, { s: SAND, w: 1 });
    p.hatch(x + w * .26, g - h + 3, w * .46, h * .42, 6, { s: SAND, w: .8 });
  };

  D.mountain = function (p, x, g, w, h) {
    var px = x + w * .46;
    p.poly([[x, g], [px, g - h], [x + w, g]], { open: true });
    p.curve([[x + w * .345, g - h * .75], [x + w * .4, g - h * .66], [x + w * .45, g - h * .77], [x + w * .51, g - h * .64], [x + w * .58, g - h * .78]], { w: 1.2 });
    var d = '';
    for (var i = 0; i < 7; i++) { var t = .3 + i * .1; d += 'M' + (px + (w * .54) * t - 3) + ' ' + (g - h * (1 - t) + 3) + 'l' + (-9 - p.rnd() * 6) + ' ' + (13 + p.rnd() * 8); }
    p.add(d, { s: GREY, w: 1 });
  };

  D.pine = function (p, x, g, h) {
    p.line(x, g, x, g - h, { w: 1.2 });
    var d = '';
    for (var t = .18; t < 1; t += .15) { var r = (1 - t) * h * .34 + 1.5, y = g - h * t; d += 'M' + (x - r) + ' ' + (y + 4) + 'L' + x + ' ' + (y - 2) + 'L' + (x + r) + ' ' + (y + 4); }
    p.add(d, { s: GREEN, w: 1.5 });
  };

  D.wheat = function (p, x, g, w) {
    var d = '';
    for (var i = 0; i < w; i += 5) { var h = 8 + p.rnd() * 9; d += 'M' + (x + i) + ' ' + g + 'q1 ' + (-h * .6) + ' ' + (2 + p.rnd() * 2) + ' ' + (-h) + 'm-2 4l2 -3l2 3'; }
    p.add(d, { s: SAND, w: 1 });
  };

  D.rowhouse = function (p, x, g, w, h) {
    p.rect(x, g - h, w, h, { s: BRICK });
    p.poly([[x - 2, g - h], [x + 1, g - h - 6], [x + w - 1, g - h - 6], [x + w + 2, g - h]], { s: BRICK });
    p.poly([[x + 3, g - h + 8], [x + 7, g - h + 5], [x + 15, g - h + 5], [x + 19, g - h + 8], [x + 19, g - 6], [x + 3, g - 6]], { s: BRICK, w: 1.2 });
    for (var y = g - h + 12; y < g - 14; y += 15) { p.rect(x + 8, y, 6, 9, { s: BRICK, w: 1 }); if (y < g - 28) p.rect(x + w - 11, y, 6, 9, { s: BRICK, w: 1 }); }
    p.rect(x + w - 12, g - 17, 8, 17, { w: 1.1, f: '#f1dfe1', s: BRICK });
  };

  D.boat = function (p, x, y) {
    p.curve([[x - 10, y - 4], [x - 6, y + 1], [x + 7, y + 1], [x + 11, y - 4]], { f: '#fff', w: 1.3 }); p.line(x - 10, y - 4, x + 11, y - 4, { w: 1.3 });
    p.poly([[x + 1, y - 27], [x + 1, y - 7], [x + 11, y - 7]], { w: 1.2 }); p.poly([[x - 1, y - 23], [x - 1, y - 7], [x - 8, y - 7]], { w: 1.2, s: BRICK });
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

  // letters made of straight strokes, on a 10 × 14 grid, for the hillside sign
  var ABC = {
    T: [[0, 0, 10, 0], [5, 0, 5, 14]], A: [[0, 14, 5, 0], [5, 0, 10, 14], [2, 9, 8, 9]], R: [[0, 0, 0, 14], [0, 0, 9, 1], [9, 1, 9, 7], [9, 7, 0, 7], [3, 7, 10, 14]],
    E: [[0, 0, 0, 14], [0, 0, 9, 0], [0, 7, 7, 7], [0, 14, 9, 14]], K: [[0, 0, 0, 14], [9, 0, 0, 8], [3, 6, 10, 14]], G: [[9, 1, 0, 1], [0, 1, 0, 14], [0, 14, 9, 14], [9, 14, 9, 8], [9, 8, 5, 8]],
    N: [[0, 14, 0, 0], [0, 0, 9, 14], [9, 14, 9, 0]]
  };
  D.sign = function (p, x, g, word) {
    var w = word.length * 21 + 90;
    p.curve([[x, g], [x + w * .16, g - 42], [x + w * .36, g - 66], [x + w * .6, g - 70], [x + w * .82, g - 46], [x + w, g]], { f: '#fff', w: 1.5 });
    var d = '';
    for (var i = 0; i < 26; i++) { var q = .12 + p.rnd() * .76; d += 'M' + (x + w * q) + ' ' + (g - 4 - p.rnd() * 26 * Math.sin(q * Math.PI)) + 'q2.500 -6 5 0'; }
    p.add(d, { s: GREEN, w: 1.2 });
    word.split('').forEach(function (c, i) {
      var t = (i + .5) / word.length, lx = x + 46 + i * 21, ly = g - 62 - Math.sin(t * Math.PI) * 20 + (p.rnd() - .5) * 3, k = 1.45;
      p.line(lx + 2, ly + 20, lx + 2, ly + 29, { w: 1, s: GREY }); p.line(lx + 12, ly + 20, lx + 12, ly + 29, { w: 1, s: GREY });
      ABC[c].forEach(function (l) { p.line(lx + l[0] * k, ly + l[1] * k, lx + l[2] * k, ly + l[3] * k, { w: 5.4 }); });
      ABC[c].forEach(function (l) { p.line(lx + l[0] * k, ly + l[1] * k, lx + l[2] * k, ly + l[3] * k, { w: 2.6, s: '#fff' }); });
    });
  };
  D.cone = function (p) { // drawn around 0,0 so it can be knocked over
    p.poly([[-6, -3], [-2, -20], [2, -20], [6, -3]], { f: '#f58b54', w: 1.3 });
    p.poly([[-4.600, -9], [-3.400, -14], [3.400, -14], [4.600, -9]], { w: 1 });
    p.poly([[-10, 0], [-9, -3], [9, -3], [10, 0]], { f: '#f58b54', w: 1.3 });
  };

  /* ── things in the sky, drawn around their own centre ── */
  D.sun = function (p) {
    p.oval(0, 0, 25, 25, { f: '#ffd65c' }); p.oval(1, 0, 25, 24, { w: 1 });
    var d = ''; for (var i = -14; i < 16; i += 6) d += 'M' + i + ' ' + (13 - p.rnd() * 5) + 'l7 -9'; p.add(d, { s: '#e0a92c', w: 1.2 });
  };
  D.moon = function (p) {
    p.add('M9 -25C-13 -24 -25 -6 -20 10C-15 26 5 31 19 19C4 19 -5 8 -4 -5C-3 -14 2 -21 9 -25Z', { f: '#f4eecb', w: 1.6 });
    p.add('M-14 -7l5 6M-16 2l7 8M-12 12l9 7', { s: GREY, w: 1.1 });
  };
  D.cloud = function (p, k) {
    p.curve([[-46 * k, 10 * k], [-52 * k, 0], [-40 * k, -9 * k], [-28 * k, -8 * k], [-20 * k, -22 * k], [-2 * k, -26 * k], [12 * k, -14 * k], [26 * k, -19 * k], [40 * k, -8 * k], [50 * k, 2 * k], [42 * k, 11 * k], [0, 12 * k], [-46 * k, 10 * k]], { f: '#fff', s: '#8f8f8f', w: 1.5 });
    p.curve([[-14 * k, -14 * k], [-6 * k, -18 * k], [2 * k, -15 * k]], { s: GREY, w: 1.1 }); p.curve([[18 * k, -3 * k], [26 * k, -7 * k], [32 * k, -3 * k]], { s: GREY, w: 1.1 });
  };
  D.balloon = function (p) {
    p.curve([[0, 28], [-14, 14], [-26, -4], [-22, -26], [0, -36], [22, -26], [26, -4], [14, 14], [0, 28]], { f: '#fff', j: .3 });
    p.add('M-6 26C-17 6 -15 -26 -3 -36L3 -36C15 -26 17 6 6 26Z', { f: ACCENT, w: 1.2 });
    p.line(-7, 23, -5, 36, { w: 1 }); p.line(7, 23, 5, 36, { w: 1 }); p.rect(-6, 36, 12, 9, { f: '#e3c79c', w: 1.3 });
  };
  D.ufo = function (p) {
    p.add('M-15 8L-34 58L34 58L15 8Z', { s: null, f: 'rgba(255, 214, 92, .3)' }); p.add('M-19 20l-13 34M19 20l13 34', { s: '#e0a92c', w: 1.1 });
    p.curve([[-15, -3], [-11, -16], [0, -20], [11, -16], [15, -3]], { f: '#e8f1f8' }); p.oval(0, -8, 3, 4.500, { f: GREEN, w: 1 });
    p.oval(0, 2, 33, 8.500, { f: '#fff' }); [-18, -6, 6, 18].forEach(function (x) { p.oval(x, 3, 2.200, 1.800, { f: ACCENT, w: .8 }); });
  };
  D.rocket = function (p) {
    p.curve([[-9, 16], [-10, -6], [0, -34], [10, -6], [9, 16], [-9, 16]], { f: '#fff', j: .2 });
    p.poly([[-9, 4], [-18, 20], [-8, 15]], { f: ACCENT, w: 1.3 }); p.poly([[9, 4], [18, 20], [8, 15]], { f: ACCENT, w: 1.3 }); p.oval(0, -8, 4, 4, { f: '#e8f1f8', w: 1.3 });
    p.curve([[-6, 17], [-9, 27], [-3, 25], [0, 38], [3, 25], [9, 28], [6, 17]], { f: '#f58b54', w: 1.2 });
    p.add('M-4 46q-7 5 0 10q8 5 1 11q-8 5 0 11M5 50q6 5 0 9', { s: GREY, w: 1.4 });
  };
  D.plane = function (p) {
    p.curve([[-34, -4], [-10, -8], [22, -7], [36, 0], [24, 6], [-14, 6], [-34, -4]], { f: '#fff', j: .2 });
    p.poly([[-32, -5], [-42, -20], [-33, -20], [-22, -7]], { f: ACCENT, w: 1.3 }); p.poly([[2, 1], [-16, 18], [-7, 18], [14, 1]], { w: 1.3 });
    p.add('M-14 -2h2.500M-6 -2.500h2.500M2 -3h2.500M10 -3h2.500M24 -4q3 2 6 3', { w: 1.6 });
  };
  D.birds = function (p) { p.add('M-22 4q5 -7 9 0q4 -7 9 -1M2 -8q4 -6 8 0q4 -6 8 -1M8 10q3 -5 6 0q4 -5 7 0', { w: 1.5 }); };
  D.star = function (p, r) {
    var pts = []; for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    p.poly(pts, { f: '#ffe9a6', w: 1.2 });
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

  window.Sketch = { Pen: Pen, draw: D, cards: C, colors: { INK: INK, GREEN: GREEN, BRICK: BRICK, ACCENT: ACCENT, BLUE: BLUE, GREY: GREY, SAND: SAND } };
})();
