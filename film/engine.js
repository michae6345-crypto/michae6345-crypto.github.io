/*
 * FilmEngine — GPU particle "film" engine.
 * Particles morph between named point-cloud scenes; a Matrix-style byte-rain
 * layer can be blended over everything. Plain JS, no dependencies, CSP-safe.
 *
 *   const eng = FilmEngine.create(canvas, { count });
 *   eng.addScene(name, { points, colors?, palette? });
 *   eng.setMix(from, to, t); eng.setCamera({...}); eng.setRain(a); eng.pulse();
 *   FilmEngine.shapes.text("HELLO") -> { points, colors }
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var reducedMotionMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // ---------------------------------------------------------------- utils
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function gauss() { // Box–Muller, mean 0, sd 1
    var u = 1 - Math.random(), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  }
  function hexToRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  // Sample a palette (array of hex) at t in [0,1], smooth between stops.
  function paletteAt(pal, t) {
    var rgb = pal._rgb || (pal._rgb = pal.map(hexToRgb));
    if (rgb.length === 1) return rgb[0];
    t = clamp(t, 0, 1) * (rgb.length - 1);
    var i = Math.min(Math.floor(t), rgb.length - 2), f = t - i;
    f = f * f * (3 - 2 * f);
    var a = rgb[i], b = rgb[i + 1];
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
  }

  var PALETTES = {
    electric: ['#ff2bd6', '#8a3dff', '#2de2ff', '#00ffc8'],
    sunset:   ['#ff5a1f', '#ff2e7e', '#c13cff', '#5b2cff'],
    acid:     ['#00ff6a', '#b6ff00', '#00e5ff'],
    mit:      ['#a31f34', '#ff3b4e', '#ffb648', '#ffe08a'],
    ice:      ['#2b6bff', '#2de2ff', '#e8fbff'],
    matrix:   ['#003b12', '#00ff66', '#b8ffcf'],
    aurora:   ['#00ffa3', '#00c2ff', '#7a5cff', '#ff4fd8']
  };

  // Small builder used by shape generators: push(x,y,z,r,g,b).
  function Cloud(n) {
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.i = 0; this.n = n;
  }
  Cloud.prototype.push = function (x, y, z, rgb, k) {
    if (this.i >= this.n) return false;
    var j = this.i * 3; k = k == null ? 1 : k;
    this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z;
    this.c[j] = rgb[0] * k; this.c[j + 1] = rgb[1] * k; this.c[j + 2] = rgb[2] * k;
    this.i++; return true;
  };
  Cloud.prototype.full = function () { return this.i >= this.n; };
  Cloud.prototype.out = function () {
    return { points: this.p.subarray(0, this.i * 3), colors: this.c.subarray(0, this.i * 3) };
  };
  function jit(s) { return (Math.random() - 0.5) * s; }
  function bright() { return 0.75 + Math.random() * 0.45; }

  // Random point on the surface of an axis-aligned box; edgeP = chance to pick an edge.
  function boxPoint(x0, x1, y0, y1, z0, z1, edgeP) {
    var r = Math.random, x, y, z;
    if (r() < edgeP) { // one of 12 edges
      var e = Math.floor(r() * 12), t = r(), a = e & 1, b = (e >> 1) & 1, axis = e >> 2;
      if (axis === 0) { x = lerp(x0, x1, t); y = a ? y1 : y0; z = b ? z1 : z0; }
      else if (axis === 1) { y = lerp(y0, y1, t); x = a ? x1 : x0; z = b ? z1 : z0; }
      else { z = lerp(z0, z1, t); x = a ? x1 : x0; y = b ? y1 : y0; }
      return [x, y, z, 1];
    }
    var ax = x1 - x0, ay = y1 - y0, az = z1 - z0;
    var axy = ax * ay, axz = ax * az, ayz = ay * az, pick = r() * (axy + axz + ayz);
    var u = r(), v = r(), s = r() < 0.5;
    if (pick < axy) return [x0 + u * ax, y0 + v * ay, s ? z0 : z1, 0];
    if (pick < axy + axz) return [x0 + u * ax, s ? y0 : y1, z0 + v * az, 0];
    return [s ? x0 : x1, y0 + u * ay, z0 + v * az, 0];
  }

  // ---------------------------------------------------------------- shapes
  var shapes = {};

  // Filled glyph pixels of `str` (supports \n), centered, width ~opts.width.
  shapes.text = function (str, opts) {
    opts = opts || {};
    var n = opts.n || 30000, pal = opts.palette || PALETTES.electric;
    var px = 220, weight = opts.weight || 800;
    var font = opts.font || '"Helvetica Neue", Helvetica, Arial, sans-serif';
    var lines = String(str).split('\n');
    var cv = document.createElement('canvas'), g = cv.getContext('2d');
    var fontStr = weight + ' ' + px + 'px ' + font;
    g.font = fontStr;
    var w = 0; lines.forEach(function (l) { w = Math.max(w, g.measureText(l).width); });
    var lh = px * 1.05, pad = 20;
    cv.width = Math.ceil(w + pad * 2); cv.height = Math.ceil(lh * lines.length + pad * 2);
    g = cv.getContext('2d'); // re-acquire after resize resets state
    g.font = fontStr; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
    if (opts.letterSpacing && 'letterSpacing' in g) g.letterSpacing = opts.letterSpacing + 'px';
    lines.forEach(function (l, i) { g.fillText(l, cv.width / 2, pad + lh * (i + 0.5)); });
    var data = g.getImageData(0, 0, cv.width, cv.height).data, hits = [];
    for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++)
      if (data[(y * cv.width + x) * 4 + 3] > 110) hits.push(x, y);
    var m = hits.length / 2, out = new Cloud(n);
    if (!m) return out.out();
    var s = (opts.width || 1.9) / (w || 1), cx = cv.width / 2, cy = cv.height / 2, depth = opts.depth || 0.05;
    for (var i = 0; i < n; i++) {
      var k = (Math.random() * m) | 0, X = hits[k * 2] + Math.random(), Y = hits[k * 2 + 1] + Math.random();
      var nx = (X - cx) * s, ny = -(Y - cy) * s;
      var t = (X / cv.width) * 0.85 + (1 - Y / cv.height) * 0.15 + jit(0.08);
      out.push(nx, ny, jit(depth), paletteAt(pal, t), bright());
    }
    return out.out();
  };

  // Sphere / globe with latitude & longitude lines.
  shapes.sphere = shapes.globe = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var pal = opts.palette || PALETTES.ice, R = opts.radius || 0.85;
    var lat = opts.latLines || 12, lon = opts.lonLines || 24, lineFrac = opts.lines === false ? 0 : 0.55;
    var out = new Cloud(n);
    while (!out.full()) {
      var th, ph, k = 1;
      if (Math.random() < lineFrac) {
        if (Math.random() < 0.5) { ph = (Math.floor(Math.random() * (lat - 1)) + 1) / lat * Math.PI; th = Math.random() * TAU; }
        else { th = Math.floor(Math.random() * lon) / lon * TAU; ph = Math.random() * Math.PI; }
        k = 1.25;
      } else { th = Math.random() * TAU; ph = Math.acos(2 * Math.random() - 1); k = 0.45; }
      var r = R * (1 + jit(0.006));
      var x = r * Math.sin(ph) * Math.cos(th), y = r * Math.cos(ph), z = r * Math.sin(ph) * Math.sin(th);
      out.push(x, y, z, paletteAt(pal, (y / R + 1) / 2 + jit(0.1)), k * bright());
    }
    return out.out();
  };

  // Neon city: ground grid + extruded blocks with lit window lattices.
  shapes.city = shapes.grid = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var pal = opts.palette || PALETTES.electric, G = opts.grid || 12, base = -0.55, cell = 2 / G;
    var blocks = [], total = 0;
    for (var i = 0; i < G; i++) for (var j = 0; j < G; j++) {
      if (Math.random() < 0.22) continue; // plazas
      var cx = -1 + (i + 0.5) * cell, cz = -1 + (j + 0.5) * cell, d = Math.sqrt(cx * cx + cz * cz);
      var fw = cell * (0.55 + Math.random() * 0.3) / 2, fd = cell * (0.55 + Math.random() * 0.3) / 2;
      var h = 0.05 + Math.pow(Math.random(), 2.6) * 1.35 * (1.15 - d * 0.5);
      var b = { x0: cx - fw, x1: cx + fw, z0: cz - fd, z1: cz + fd, h: h };
      b.area = (fw * 2 + fd * 2) * 2 * h + 4 * fw * fd; total += b.area; b.cum = total; blocks.push(b);
    }
    var out = new Cloud(n), gridN = Math.floor(n * 0.16), gpal = paletteAt(pal, 0.85);
    for (var g = 0; g < gridN; g++) { // ground lines
      var line = -1.2 + Math.floor(Math.random() * (G + 1)) * (2.4 / G), t = -1.25 + Math.random() * 2.5;
      if (Math.random() < 0.5) out.push(line, base, t, gpal, 0.45); else out.push(t, base, line, gpal, 0.45);
    }
    var wx = 0.028, wy = 0.032;
    while (!out.full()) {
      var pick = Math.random() * total, lo = 0, hi = blocks.length - 1;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (blocks[mid].cum < pick) lo = mid + 1; else hi = mid; }
      var B = blocks[lo], p = boxPoint(B.x0, B.x1, base, base + B.h, B.z0, B.z1, 0.42);
      var tH = (p[1] - base) / 1.3, col = paletteAt(pal, clamp(B.h / 1.3, 0, 1) * 0.8 + jit(0.1)), k;
      if (p[3]) k = 1.35; // edges glow
      else if (p[1] > base + B.h - 1e-6) k = 0.6; // roof
      else { // facade: snap to a window lattice, some windows dark
        var u = Math.abs(p[0] - B.x0) < 1e-6 || Math.abs(p[0] - B.x1) < 1e-6 ? p[2] : p[0];
        var su = Math.round(u / wx) * wx, sy = Math.round((p[1] - base) / wy) * wy + base;
        if (Math.abs(p[0] - B.x0) < 1e-6 || Math.abs(p[0] - B.x1) < 1e-6) p[2] = su + jit(0.008); else p[0] = su + jit(0.008);
        p[1] = Math.min(sy + jit(0.01), base + B.h);
        var hsh = Math.sin(su * 91.7 + sy * 47.3 + B.h * 13.1) * 43758.5; hsh -= Math.floor(hsh);
        if (hsh < 0.62) continue; // dark window: resample
        k = 0.8 + tH * 0.6;
      }
      out.push(p[0], p[1], p[2], col, k);
    }
    return out.out();
  };

  // Layered neural network: node balls + edges sampled as points.
  shapes.neuralNet = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var pal = opts.palette || PALETTES.sunset, layers = opts.layers || [5, 8, 11, 8, 4], L = layers.length;
    var nodes = [];
    layers.forEach(function (k, l) {
      var row = [];
      for (var i = 0; i < k; i++) {
        var a = (i / k) * TAU + l * 0.7, rr = 0.12 + k * 0.045;
        row.push([-0.95 + 1.9 * l / (L - 1), (i - (k - 1) / 2) * (1.5 / Math.max(k, 6)) , Math.sin(a) * rr * 0.6]);
      }
      nodes.push(row);
    });
    var out = new Cloud(n);
    while (!out.full()) {
      if (Math.random() < 0.3) { // node
        var l = (Math.random() * L) | 0, nd = nodes[l][(Math.random() * nodes[l].length) | 0], r = 0.035;
        out.push(nd[0] + gauss() * r * 0.5, nd[1] + gauss() * r * 0.5, nd[2] + gauss() * r * 0.5, paletteAt(pal, l / (L - 1)), 1.4);
      } else { // edge between adjacent layers
        var la = (Math.random() * (L - 1)) | 0, A = nodes[la][(Math.random() * nodes[la].length) | 0];
        var Bn = nodes[la + 1][(Math.random() * nodes[la + 1].length) | 0], t = Math.random();
        out.push(lerp(A[0], Bn[0], t) + jit(0.004), lerp(A[1], Bn[1], t) + jit(0.004), lerp(A[2], Bn[2], t) + jit(0.004),
          paletteAt(pal, (la + t) / (L - 1)), 0.55);
      }
    }
    return out.out();
  };

  // Wireframe surface z=f(x,y,phase): interfering waves, like a PDE snapshot.
  shapes.wave = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var pal = opts.palette || PALETTES.aurora, ph = opts.phase || 0, res = opts.res || 44;
    function f(x, z) {
      var r = Math.sqrt(x * x + z * z);
      return 0.16 * Math.sin(3.1 * x + ph) * Math.cos(2.4 * z - ph * 0.6) + 0.14 * Math.sin(9 * r - ph * 2) / (1 + 3 * r);
    }
    var out = new Cloud(n);
    while (!out.full()) {
      var a = -1.1 + Math.random() * 2.2, b = -1.1 + Math.floor(Math.random() * (res + 1)) * (2.2 / res), x, z;
      if (Math.random() < 0.5) { x = a; z = b; } else { x = b; z = a; }
      var y = f(x, z);
      out.push(x, y - 0.1, z, paletteAt(pal, (y + 0.3) / 0.6 + jit(0.06)), bright());
    }
    return out.out();
  };

  // MIT-style Great Dome: steps, colonnade, entablature, drum, ribbed dome, lantern.
  shapes.dome = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var red = hexToRgb('#ff3b4e'), gold = hexToRgb('#ffc24d'), cream = hexToRgb('#ffe9d6'), deep = hexToRgb('#a31f34');
    if (opts.palette) { var P = opts.palette; red = paletteAt(P, 0.3); gold = paletteAt(P, 0.9); cream = paletteAt(P, 1); deep = paletteAt(P, 0); }
    var out = new Cloud(n), r = Math.random;
    var parts = [ // [weight, fn]
      [0.07, function () { var s = (r() * 3) | 0, p = boxPoint(-1 + s * 0.04, 1 - s * 0.04, -0.92 + s * 0.04, -0.88 + s * 0.04, 0.3 + s * 0.04, 0.56 - s * 0.02, 0.5); out.push(p[0], p[1], p[2], cream, p[3] ? 0.9 : 0.35); }],
      [0.24, function () { // 10 columns
        var c = (r() * 10) | 0, x = -0.86 + c * (1.72 / 9), a = r() * TAU, y = -0.8 + r() * 0.86, rad = 0.034 * (1 - (y + 0.8) * 0.08);
        var flute = 0.85 + 0.15 * Math.abs(Math.cos(a * 10));
        out.push(x + Math.cos(a) * rad, y, 0.42 + Math.sin(a) * rad, y > -0.1 ? cream : (y > -0.5 ? [1, 0.8, 0.72] : [1, 0.55, 0.55]), (Math.cos(a) * 0.5 + 0.7) * flute);
      }],
      [0.1, function () { var p = boxPoint(-0.98, 0.98, 0.06, 0.2, 0.28, 0.5, 0.6); out.push(p[0], p[1], p[2], cream, p[3] ? 1.3 : 0.5); }],
      [0.1, function () { var p = boxPoint(-1.05, 1.05, -0.8, 0.2, -0.7, 0.28, 0.45); out.push(p[0], p[1], p[2], deep, p[3] ? 1.1 : 0.3); }],
      [0.07, function () { var p = boxPoint(-0.55, 0.55, 0.2, 0.3, -0.5, 0.25, 0.6); out.push(p[0], p[1], p[2], red, p[3] ? 1.1 : 0.4); }],
      [0.12, function () { // drum with pilasters
        var a = r() * TAU, y = 0.3 + r() * 0.2, ring = r() < 0.25;
        if (ring) y = r() < 0.5 ? 0.3 : 0.5;
        var k = ring ? 1.3 : (Math.abs(Math.cos(a * 8)) > 0.9 ? 1.1 : 0.45);
        out.push(Math.cos(a) * 0.43, y, -0.12 + Math.sin(a) * 0.43, red, k);
      }],
      [0.26, function () { // dome shell, ribs brighter
        var a = r() * TAU, ph = Math.acos(r()) , rib = r() < 0.35;
        if (rib) a = Math.round(a / (TAU / 16)) * (TAU / 16);
        var R = 0.45, x = Math.sin(ph) * Math.cos(a) * R, y = Math.cos(ph) * R * 0.82, z = Math.sin(ph) * Math.sin(a) * R;
        out.push(x, 0.5 + y, -0.12 + z, gold, rib ? 1.35 : 0.6);
      }],
      [0.04, function () { // lantern
        var a = r() * TAU, y = 0.86 + r() * 0.1, rad = 0.065;
        if (r() < 0.3) { var ph = Math.acos(r()); out.push(Math.sin(ph) * Math.cos(a) * rad, 0.96 + Math.cos(ph) * rad, -0.12 + Math.sin(ph) * Math.sin(a) * rad, gold, 1.4); }
        else out.push(Math.cos(a) * rad, y, -0.12 + Math.sin(a) * rad, gold, 1.1);
      }]
    ];
    var cum = 0; parts.forEach(function (p) { cum += p[0]; p[2] = cum; });
    while (!out.full()) { var q = r() * cum, i = 0; while (parts[i][2] < q) i++; parts[i][1](); }
    var sc = opts.scale || 0.86; // fit roughly in [-1,1], centered
    for (var k = 0; k < out.p.length; k += 3) { out.p[k] *= sc; out.p[k + 1] = (out.p[k + 1] - 0.05) * sc; out.p[k + 2] *= sc; }
    return out.out();
  };

  // Spiral galaxy: bulge + log-spiral arms, pre-tilted toward the camera.
  shapes.galaxy = shapes.spiral = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var pal = opts.palette || ['#fff2d6', '#ffb648', '#ff2e7e', '#8a3dff', '#2de2ff'];
    var arms = opts.arms || 3, tilt = opts.tilt == null ? 0.55 : opts.tilt, ct = Math.cos(tilt), st = Math.sin(tilt);
    var out = new Cloud(n);
    while (!out.full()) {
      var x, y, z, t;
      if (Math.random() < 0.16) { x = gauss() * 0.1; y = gauss() * 0.06; z = gauss() * 0.1; t = 0; }
      else {
        var rr = 0.08 + Math.pow(Math.random(), 0.75) * 0.95, arm = (Math.random() * arms) | 0;
        var ang = arm * TAU / arms + Math.log(rr * 8 + 1) * 2.4 + gauss() * 0.28 * (1 - rr * 0.4);
        x = Math.cos(ang) * rr; z = Math.sin(ang) * rr; y = gauss() * 0.03 * (1.2 - rr); t = rr;
      }
      var yy = y * ct - z * st, zz = y * st + z * ct;
      out.push(x, yy, zz, paletteAt(pal, t + jit(0.12)), t < 0.15 ? 1.4 : bright());
    }
    return out.out();
  };

  // 3D laptop: outlined base + keyboard + open screen showing "code" lines.
  shapes.laptop = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 30000;
    var pal = opts.palette || PALETTES.electric, shell = hexToRgb('#c9d6ff');
    var out = new Cloud(n), r = Math.random;
    var W = 0.85, D = 0.55, y0 = -0.42, y1 = -0.37, open = (opts.angle || 108) * Math.PI / 180;
    var up = [0, Math.sin(open), Math.cos(open)]; // hinge direction, leaning back (-z)
    var Hs = 1.05, hz = -D;
    function scr(u, v, off) { return [u, y1 + up[1] * v, hz + up[2] * v + (off || 0)]; }
    var codeRows = [];
    for (var i = 0; i < 22; i++) {
      var ind = (Math.random() * 4 | 0) * 0.06, segs = [], x = -0.68 + ind, cnt = 1 + (Math.random() * 4 | 0);
      for (var s = 0; s < cnt && x < 0.62; s++) { var len = 0.06 + Math.random() * 0.22; segs.push([x, Math.min(x + len, 0.68), Math.random()]); x += len + 0.035; }
      if (Math.random() < 0.12) segs = [];
      codeRows.push(segs);
    }
    while (!out.full()) {
      var q = r(), p;
      if (q < 0.2) { p = boxPoint(-W, W, y0, y1, -D, D, 0.75); out.push(p[0], p[1], p[2], shell, p[3] ? 1.2 : 0.25); }
      else if (q < 0.38) { // keys
        var kc = (r() * 14) | 0, kr = (r() * 5) | 0, kx = -0.7 + kc * 0.108, kz = -0.42 + kr * 0.1;
        var e = r() < 0.5, u = r();
        out.push(kx + (e ? u * 0.085 : (r() < 0.5 ? 0 : 0.085)), y1 + 0.004, kz + (e ? (r() < 0.5 ? 0 : 0.075) : u * 0.075), paletteAt(pal, kc / 13), 0.55);
      } else if (q < 0.42) { // trackpad
        var tu = r(), side = (r() * 4) | 0, tx = side < 2 ? lerp(-0.22, 0.22, tu) : (side === 2 ? -0.22 : 0.22), tz = side < 2 ? (side ? 0.12 : 0.46) : lerp(0.12, 0.46, tu);
        out.push(tx, y1 + 0.003, tz, shell, 0.7);
      } else if (q < 0.6) { // screen lid frame (outer + inner bezel)
        var inner = r() < 0.5, mu = inner ? 0.78 : W, v0 = inner ? 0.06 : 0, v1 = inner ? Hs - 0.06 : Hs, sd = (r() * 4) | 0, t = r(), uu, vv;
        if (sd < 2) { uu = lerp(-mu, mu, t); vv = sd ? v1 : v0; } else { uu = sd === 2 ? -mu : mu; vv = lerp(v0, v1, t); }
        p = scr(uu, vv, inner ? 0 : -0.02); out.push(p[0], p[1], p[2], shell, inner ? 0.9 : 1.2);
      } else if (q < 0.66) { // screen glass glow
        p = scr(-0.76 + r() * 1.52, 0.08 + r() * (Hs - 0.16), 0.004); out.push(p[0], p[1], p[2], paletteAt(pal, 0.4), 0.12);
      } else { // code lines
        var row = (r() * codeRows.length) | 0, sg = codeRows[row];
        if (!sg.length) continue;
        var seg = sg[(r() * sg.length) | 0], cu = lerp(seg[0], seg[1], r()), cv = Hs - 0.12 - row * ((Hs - 0.22) / codeRows.length) + jit(0.012);
        p = scr(cu, cv, 0.006); out.push(p[0], p[1], p[2], paletteAt(pal, seg[2]), 1.1);
      }
    }
    // center vertically around origin
    for (var k = 1; k < out.p.length; k += 3) out.p[k] += 0.05;
    return out.out();
  };

  // Uniform cloud in a ball (useful "dust" / scatter scene).
  shapes.dust = function (n, opts) {
    if (typeof n === 'object') { opts = n; n = 0; }
    opts = opts || {}; n = n || opts.n || 20000;
    var pal = opts.palette || PALETTES.electric, R = opts.radius || 2.2, out = new Cloud(n);
    while (!out.full()) {
      var x = jit(2), y = jit(2), z = jit(2);
      if (x * x + y * y + z * z > 1) continue;
      out.push(x * R, y * R, z * R, paletteAt(pal, Math.random()), 0.5 + Math.random() * 0.5);
    }
    return out.out();
  };

  // Byte-rain box: tall columns. With setRain(1) the shader overrides positions anyway.
  shapes.rain = function (n) {
    n = n || 20000; var out = new Cloud(n), g = hexToRgb('#00ff66');
    while (!out.full()) out.push(Math.round(jit(3) * 30) / 15, jit(3), jit(2), g, 0.3 + Math.random() * 0.7);
    return out.out();
  };

  // Colors for points that came without any: gradient along y with x tilt.
  function colorize(points, pal) {
    var n = points.length / 3, c = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var rgb = paletteAt(pal, (points[i * 3 + 1] + 1) * 0.4 + (points[i * 3] + 1) * 0.1 + jit(0.08)), k = bright();
      c[i * 3] = rgb[0] * k; c[i * 3 + 1] = rgb[1] * k; c[i * 3 + 2] = rgb[2] * k;
    }
    return c;
  }

  // Resample (shuffle + subsample/repeat) a cloud to exactly `count` particles.
  // Shuffling makes particle↔point mapping random, so morphs swarm instead of sweep.
  function fitCloud(points, colors, count) {
    var n = Math.floor(points.length / 3), P = new Float32Array(count * 3), C = new Float32Array(count * 3);
    if (!n) return { p: P, c: C };
    var order = new Uint32Array(n);
    for (var i = 0; i < n; i++) order[i] = i;
    for (i = n - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }
    for (i = 0; i < count; i++) {
      var s = order[i % n] * 3, d = i * 3, rep = i >= n ? 0.006 : 0;
      P[d] = points[s] + (rep ? jit(rep) : 0); P[d + 1] = points[s + 1] + (rep ? jit(rep) : 0); P[d + 2] = points[s + 2] + (rep ? jit(rep) : 0);
      C[d] = colors[s]; C[d + 1] = colors[s + 1]; C[d + 2] = colors[s + 2];
    }
    return { p: P, c: C };
  }

  // ---------------------------------------------------------------- matrices (column-major)
  function perspective(fov, aspect, near, far) {
    var f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function viewMatrix(rotX, rotY, dist) { // T(0,0,-dist) * Rx * Ry
    var cx = Math.cos(rotX), sx = Math.sin(rotX), cy = Math.cos(rotY), sy = Math.sin(rotY);
    return new Float32Array([
      cy, sx * sy, -cx * sy, 0,
      0, cx, sx, 0,
      sy, -sx * cy, cx * cy, 0,
      0, 0, -dist, 1
    ]);
  }

  // ---------------------------------------------------------------- shaders
  var VS = [
    'precision highp float;',
    'attribute vec3 aPosA; attribute vec3 aColA; attribute vec3 aPosB; attribute vec3 aColB; attribute vec4 aSeed;',
    'uniform mat4 uView, uProj;',
    'uniform float uMix, uTime, uRain, uPulse, uSize, uScale, uAspect, uTanHalf, uDist, uMotion, uScatter, uDpr;',
    'varying vec3 vCol; varying float vAlpha, vGlyph, vCell;',
    'float easeIO(float x){ return x < 0.5 ? 4.0*x*x*x : 1.0 - pow(-2.0*x + 2.0, 3.0) * 0.5; }',
    'float hash(float n){ return fract(sin(n) * 43758.5453); }',
    'void main(){',
    // per-particle delayed, eased progress -> swarm
    '  float spread = 0.6;',
    '  float lt = clamp(uMix * (1.0 + spread) - aSeed.w * spread, 0.0, 1.0);',
    '  float e = easeIO(lt);',
    '  vec3 p = mix(aPosA, aPosB, e);',
    // mid-flight: curl-like swirl + outward burst, peaks at lt=0.5
    '  float sc = sin(3.14159 * lt) * uScatter;',
    '  float tt = uTime * 0.35 * uMotion;',
    '  vec3 q = p * 2.3 + aSeed.xyz * 6.0;',
    '  vec3 curl = vec3(sin(q.y + tt) + cos(q.z * 1.3 - tt), sin(q.z + tt * 1.1) + cos(q.x * 1.2 + tt), sin(q.x - tt) + cos(q.y * 1.4 + tt * 0.9));',
    '  vec3 outward = normalize(p + (aSeed.xyz - 0.5) * 0.4 + vec3(1e-3));',
    '  p += (curl * 0.2 + outward * 0.38) * sc * (0.4 + aSeed.x);',
    // idle drift
    '  p += 0.007 * uMotion * vec3(sin(uTime * 0.9 + aSeed.x * 40.0), cos(uTime * 0.7 + aSeed.y * 40.0), sin(uTime * 0.8 + aSeed.z * 40.0));',
    '  vec4 mv = uView * vec4(p, 1.0);',
    // byte rain, computed in view space so it always fills the screen
    '  float rw = clamp(uRain * 1.7 - aSeed.y * 0.7, 0.0, 1.0); rw = rw * rw * (3.0 - 2.0 * rw);',
    '  float layer = floor(aSeed.z * 5.0);',
    '  float depth = max(uDist + (layer / 4.0 - 0.45) * 2.6, 0.7);',
    '  float halfH = uTanHalf * depth, halfW = halfH * uAspect;',
    '  float cols = floor(41.0 * uAspect) + 4.0;',   // ~square glyph cells on any aspect
    '  float col = floor(aSeed.x * cols);',
    '  float cr = hash(col * 12.9898 + layer * 78.233);',
    '  float speed = (0.05 + cr * 0.09) * uMotion;',
    '  float u = fract(aSeed.y * 7.13 + cr - uTime * speed);',      // 1 = top, 0 = bottom
    '  u = floor(u * 46.0) / 46.0;',                                // snap to glyph rows
    '  vec4 rv = vec4(((col + 0.5) / cols * 2.0 - 1.0) * halfW * 1.04, (u * 2.0 - 1.0) * halfH * 1.08, -depth, 1.0);',
    '  float headU = 1.0 - fract(uTime * speed * 3.0 + cr * 5.0);',
    '  float trail = fract(u - headU + 1.0);',                    // 0 at head, grows upward
    '  float glow = exp(-trail * 8.0);',
    '  float isGlyph = step(fract(aSeed.x * 13.7 + aSeed.z * 3.1), 0.28);',   // ~28% draw as hex glyphs, rest as dust
    '  float isHead = smoothstep(0.03, 0.0, trail);',
    '  vec4 mvF = mix(mv, rv, rw);',
    '  gl_Position = uProj * mvF;',
    '  float z = max(-mvF.z, 0.05);',
    // size: world-size points with perspective attenuation; glyphs are larger
    '  float ps = uSize * (0.55 + 0.9 * aSeed.z) * uScale / z;',
    '  float gs = (0.95 + 0.3 * aSeed.x) * (halfH * 2.0 / 46.0) * uScale / z;',
    '  gl_PointSize = clamp(mix(ps, mix(ps * 0.6, gs, isGlyph), rw) * (1.0 + uPulse * 0.9), 1.0, 96.0 * uDpr);',
    // color: scene morph, green rain tint
    '  vec3 sceneCol = mix(aColA, aColB, e);',
    '  vec3 rainCol = mix(vec3(0.1, 1.0, 0.4) * (0.025 + glow * 1.15), vec3(0.8, 1.0, 0.88) * 1.5, isHead * isGlyph);',
    '  rainCol *= mix(0.3, 1.0, isGlyph);',
    '  vCol = mix(sceneCol, rainCol, rw);',
    '  float tw = 1.0 - 0.3 * uMotion * (0.5 + 0.5 * sin(uTime * (1.2 + aSeed.x * 3.0) + aSeed.y * 60.0));',
    '  float fog = smoothstep(uDist - 0.6, uDist + 2.6, z);',
    '  float a = 0.55 * tw * (1.0 - 0.85 * fog) * smoothstep(0.15, 0.5, z);',
    '  vAlpha = a * (1.0 + sc * 0.6) * (1.0 + uPulse * 1.2);',
    '  vGlyph = rw * isGlyph;',
    '  vCell = mod(floor(aSeed.z * 97.0 + uTime * (0.4 + aSeed.x * 2.5) * uMotion), 16.0);',
    '}'
  ].join('\n');

  var FS = [
    'precision mediump float;',
    'uniform sampler2D uAtlas; uniform float uExposure;',
    'varying vec3 vCol; varying float vAlpha, vGlyph, vCell;',
    'void main(){',
    '  vec2 d = gl_PointCoord * 2.0 - 1.0; float r2 = dot(d, d);',
    '  float core = exp(-r2 * 16.0), halo = exp(-r2 * 4.0) * max(1.0 - r2, 0.0);',
    '  vec3 dotC = vCol * (halo * 0.55 + core * 0.9) + vec3(core * 0.35);',
    '  vec2 cell = vec2(mod(vCell, 4.0), floor(vCell / 4.0));',
    '  float g = texture2D(uAtlas, (cell + gl_PointCoord) / 4.0).a;',
    '  vec3 c = mix(dotC, vCol * g * 1.25, vGlyph);',
    '  gl_FragColor = vec4(c * vAlpha * uExposure, 1.0);',
    '}'
  ].join('\n');

  // Full-screen background: near-black, faint tinted glow, vignette, grain.
  var BG_VS = 'attribute vec2 aP; varying vec2 vUv; void main(){ vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }';
  var BG_FS = [
    'precision mediump float;',
    'uniform vec3 uTint; uniform float uPulse, uTime, uAspect;',
    'varying vec2 vUv;',
    'void main(){',
    '  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);',
    '  float r = length(p);',
    '  vec3 c = vec3(0.008, 0.008, 0.016);',
    '  c += uTint * 0.075 * exp(-r * r * 3.0);',
    '  c += uTint * 0.03 * exp(-pow(length(p - vec2(0.35 * uAspect, 0.3)), 2.0) * 6.0);',
    '  c += vec3(0.9, 0.95, 1.0) * uPulse * 0.08 * exp(-r * r * 2.0);',
    '  c *= 1.0 - smoothstep(0.35, 1.25, r) * 0.85;',
    '  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91.0, vec2(12.9898, 78.233))) * 43758.5453);',
    '  c += (n - 0.5) * 0.012;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('FilmEngine shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('FilmEngine link: ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p: p, u: u };
  }

  // Hex glyph atlas (4x4 cells) for the byte rain.
  function glyphAtlas() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256;
    var g = cv.getContext('2d'), chars = '0123456789ABCDEF';
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 50px "SFMono-Regular", Menlo, Consolas, "Courier New", monospace';
    for (var i = 0; i < 16; i++) g.fillText(chars[i], (i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 34);
    return cv;
  }

  // ---------------------------------------------------------------- engine
  function create(canvas, opts) {
    opts = opts || {};
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var mobile = coarse || small;
    var count = opts.count || (mobile ? 18000 : 60000);
    var maxDpr = opts.maxDpr || (mobile ? 1.5 : 2);
    var dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    var reduced = opts.reducedMotion != null ? !!opts.reducedMotion : !!(reducedMotionMQ && reducedMotionMQ.matches);

    var scenes = {}, order = [];
    var state = { from: null, to: null, t: 0, rain: 1, pulse: 0, exposure: 1 };
    var cam = { rotY: 0, rotX: 0, dist: 3.2, fov: 50 }, camT = { rotY: 0, rotX: 0, dist: 3.2, fov: 50 };
    var seeds = new Float32Array(count * 4);
    for (var i = 0; i < seeds.length; i++) seeds[i] = Math.random();

    var gl = null, isGL = false, ctx2d = null;
    var glr = {}; // GL resources
    var raf = 0, last = 0, time = 0, alive = true, dirty = true, frames = 0, slowAcc = 0;
    var stats = { fps: 0, count: count, dpr: dpr, webgl: false };

    if (!opts.force2d) {
      var attrs = { alpha: false, antialias: false, depth: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opts.preserveDrawingBuffer, powerPreference: 'high-performance' };
      try { gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); } catch (e) { gl = null; }
    }

    function initGL() {
      glr.pts = program(gl, VS, FS);
      glr.bg = program(gl, BG_VS, BG_FS);
      glr.seed = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, glr.seed); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
      glr.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, glr.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      glr.atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, glr.atlas);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphAtlas());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var p = glr.pts.p;
      glr.loc = {
        posA: gl.getAttribLocation(p, 'aPosA'), colA: gl.getAttribLocation(p, 'aColA'),
        posB: gl.getAttribLocation(p, 'aPosB'), colB: gl.getAttribLocation(p, 'aColB'),
        seed: gl.getAttribLocation(p, 'aSeed'), bgP: gl.getAttribLocation(glr.bg.p, 'aP')
      };
      for (var k in scenes) uploadScene(scenes[k]);
    }
    function uploadScene(sc) {
      sc.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sc.pb); gl.bufferData(gl.ARRAY_BUFFER, sc.p, gl.STATIC_DRAW);
      sc.cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sc.cb); gl.bufferData(gl.ARRAY_BUFFER, sc.c, gl.STATIC_DRAW);
    }

    if (gl) {
      try { initGL(); isGL = true; } catch (e) { if (window.console) console.warn(e); gl = null; }
    }
    if (!isGL) {
      // A canvas that already handed out a webgl context can't give 2d; caller may pass a fresh one.
      ctx2d = canvas.getContext('2d');
    }
    stats.webgl = isGL;

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
    canvas.addEventListener('webglcontextrestored', function () { glr = {}; initGL(); dirty = true; kick(); });

    // ------------------------------------------------ public API
    function addScene(name, def) {
      def = def || {};
      var pts = def.points;
      if (!pts || pts.length < 3) throw new Error('FilmEngine.addScene: points required');
      var cols = def.colors && def.colors.length >= pts.length ? def.colors : colorize(pts, def.palette || PALETTES.electric);
      var fit = fitCloud(pts, cols, count), sc = { name: name, p: fit.p, c: fit.c };
      // background tint = average color, normalized
      var r = 0, g = 0, b = 0, step = Math.max(1, Math.floor(count / 2000)), m = 0;
      for (var i = 0; i < count; i += step) { r += fit.c[i * 3]; g += fit.c[i * 3 + 1]; b += fit.c[i * 3 + 2]; m++; }
      var mx = Math.max(r, g, b, 1e-6); sc.tint = [r / mx, g / mx, b / mx];
      if (def.palette) sc.tint = hexToRgb(def.palette[0]);
      if (scenes[name] && isGL) { gl.deleteBuffer(scenes[name].pb); gl.deleteBuffer(scenes[name].cb); }
      if (!scenes[name]) order.push(name);
      scenes[name] = sc;
      if (isGL) uploadScene(sc);
      if (!state.from) { state.from = state.to = name; }
      dirty = true; kick();
      return api;
    }
    function setMix(from, to, t) {
      if (!scenes[from] || !scenes[to]) return api;
      t = clamp(+t || 0, 0, 1);
      if (from !== state.from || to !== state.to || t !== state.t) dirty = true;
      state.from = from; state.to = to; state.t = t; kick();
      return api;
    }
    function setCamera(c) {
      c = c || {};
      ['rotY', 'rotX', 'dist', 'fov'].forEach(function (k) { if (typeof c[k] === 'number' && isFinite(c[k])) camT[k] = c[k]; });
      if (c.immediate || reduced) { cam.rotY = camT.rotY; cam.rotX = camT.rotX; cam.dist = camT.dist; cam.fov = camT.fov; }
      dirty = true; kick();
      return api;
    }
    function setRain(a) { a = clamp(+a || 0, 0, 1); if (a !== state.rain) dirty = true; state.rain = a; kick(); return api; }
    function setExposure(x) { state.exposure = Math.max(0, +x || 0); dirty = true; kick(); return api; }
    function pulse(amount) { if (!reduced) { state.pulse = Math.min(1.5, state.pulse + (amount || 1)); dirty = true; kick(); } return api; }

    function resize() {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      if (isGL) gl.viewport(0, 0, W, H);
      dirty = true; kick();
      return api;
    }

    // ------------------------------------------------ render loop
    function kick() { if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      if (!alive) return;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60; last = now;
      if (!reduced) time = (time + dt) % 3600;
      // adaptive resolution: if the first ~2s run slow, drop to DPR 1
      frames++;
      if (frames > 20 && frames < 140) { slowAcc += dt; if (frames === 139 && slowAcc / 119 > 0.04 && dpr > 1) { dpr = 1; stats.dpr = 1; resize(); } }
      stats.fps = stats.fps ? stats.fps * 0.95 + (1 / dt) * 0.05 : 1 / dt;
      // smooth camera
      var k = 1 - Math.exp(-dt * 5), moving = false;
      for (var key in cam) { var d = camT[key] - cam[key]; if (Math.abs(d) > 1e-4) moving = true; cam[key] += d * k; }
      state.pulse *= Math.exp(-dt * 3.2); if (state.pulse < 0.002) state.pulse = 0;
      if (isGL) drawGL(); else draw2D();
      dirty = false;
      // reduced motion: render only on change
      if (!reduced || moving || state.pulse > 0) raf = requestAnimationFrame(frame);
    }
    function idleRot() { return reduced ? [0, 0] : [Math.sin(time * 0.11) * 0.12, Math.sin(time * 0.07) * 0.05]; }
    // Narrow (portrait) screens: pull the camera back so ~[-1,1] wide scenes still fit.
    var fitAspect = opts.fitAspect == null ? 0.85 : opts.fitAspect;
    function mats() {
      var W = canvas.width, H = canvas.height, aspect = W / H, fov = cam.fov * Math.PI / 180, ir = idleRot();
      var dist = cam.dist * Math.max(1, fitAspect / aspect);
      return { aspect: aspect, fov: fov, dist: dist, proj: perspective(fov, aspect, 0.05, 60), view: viewMatrix(cam.rotX + ir[1], cam.rotY + ir[0], dist), W: W, H: H };
    }

    function bindAttr(loc, buf, size) {
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    function drawGL() {
      var A = scenes[state.from], B = scenes[state.to], M = mats(), L = glr.loc;
      var tint = A && B ? [lerp(A.tint[0], B.tint[0], state.t), lerp(A.tint[1], B.tint[1], state.t), lerp(A.tint[2], B.tint[2], state.t)] : [0, 0.4, 0.2];
      tint = [lerp(tint[0], 0.0, state.rain), lerp(tint[1], 0.9, state.rain), lerp(tint[2], 0.35, state.rain)];
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      // background
      var bu = glr.bg.u; gl.useProgram(glr.bg.p);
      gl.uniform3fv(bu.uTint, tint); gl.uniform1f(bu.uPulse, state.pulse); gl.uniform1f(bu.uTime, time); gl.uniform1f(bu.uAspect, M.aspect);
      bindAttr(L.bgP, glr.quad, 2); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(L.bgP);
      if (!A || !B) return;
      // particles, premultiplied additive
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      var u = glr.pts.u; gl.useProgram(glr.pts.p);
      gl.uniformMatrix4fv(u.uView, false, M.view); gl.uniformMatrix4fv(u.uProj, false, M.proj);
      gl.uniform1f(u.uMix, state.t); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uRain, state.rain);
      gl.uniform1f(u.uPulse, state.pulse); gl.uniform1f(u.uSize, (opts.pointSize || 0.0125) * Math.sqrt(60000 / count));
      gl.uniform1f(u.uScale, M.H / (2 * Math.tan(M.fov / 2))); gl.uniform1f(u.uAspect, M.aspect);
      gl.uniform1f(u.uTanHalf, Math.tan(M.fov / 2)); gl.uniform1f(u.uDist, M.dist);
      gl.uniform1f(u.uMotion, reduced ? 0 : 1); gl.uniform1f(u.uScatter, reduced ? 0 : 1); gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uExposure, state.exposure * (0.85 + 0.15 * Math.sqrt(60000 / count)));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glr.atlas); gl.uniform1i(u.uAtlas, 0);
      bindAttr(L.posA, A.pb, 3); bindAttr(L.colA, A.cb, 3); bindAttr(L.posB, B.pb, 3); bindAttr(L.colB, B.cb, 3); bindAttr(L.seed, glr.seed, 4);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    // 2D fallback: CPU-projected subset, same math, square dots.
    var sub2d = Math.min(count, 3500);
    function draw2D() {
      if (!ctx2d) return;
      var M = mats(), W = M.W, H = M.H, g = ctx2d, A = scenes[state.from], B = scenes[state.to];
      var grd = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      grd.addColorStop(0, '#0b0b16'); grd.addColorStop(1, '#000');
      g.globalCompositeOperation = 'source-over'; g.fillStyle = grd; g.fillRect(0, 0, W, H);
      if (!A || !B) return;
      g.globalCompositeOperation = 'lighter';
      var v = M.view, pr = M.proj, th = Math.tan(M.fov / 2), stride = Math.floor(count / sub2d), motion = reduced ? 0 : 1;
      for (var n = 0; n < sub2d; n++) {
        var i = n * stride, s = i * 4, sw = seeds[s + 3], sx = seeds[s], sy = seeds[s + 1], sz = seeds[s + 2];
        var lt = clamp(state.t * 1.6 - sw * 0.6, 0, 1), e = lt < 0.5 ? 4 * lt * lt * lt : 1 - Math.pow(-2 * lt + 2, 3) / 2;
        var j = i * 3, x = lerp(A.p[j], B.p[j], e), y = lerp(A.p[j + 1], B.p[j + 1], e), z = lerp(A.p[j + 2], B.p[j + 2], e);
        var sc = Math.sin(Math.PI * lt) * motion * 0.4 * (0.4 + sx);
        var len = Math.sqrt(x * x + y * y + z * z) + 1e-3; x += x / len * sc; y += y / len * sc; z += z / len * sc;
        var vx = v[0] * x + v[4] * y + v[8] * z + v[12], vy = v[1] * x + v[5] * y + v[9] * z + v[13], vz = v[2] * x + v[6] * y + v[10] * z + v[14];
        var r = clamp(state.rain * 1.7 - sy * 0.7, 0, 1), cr = 0, cg = 0, cb = 0;
        if (r > 0) {
          var depth = Math.max(M.dist + (Math.floor(sz * 5) / 4 - 0.45) * 2.6, 0.7), hh = th * depth, cols = Math.floor(41 * M.aspect) + 4;
          var col = Math.floor(sx * cols), u = ((sy * 7.13 - time * 0.09) % 1 + 1) % 1;
          vx = lerp(vx, ((col + 0.5) / cols * 2 - 1) * hh * M.aspect, r); vy = lerp(vy, (u * 2 - 1) * hh, r); vz = lerp(vz, -depth, r);
        }
        var zz = -vz; if (zz < 0.2) continue;
        var px = (pr[0] * vx / zz * 0.5 + 0.5) * W, py = (0.5 - pr[5] * vy / zz * 0.5) * H;
        var c0 = lerp(A.c[j], B.c[j], e), c1 = lerp(A.c[j + 1], B.c[j + 1], e), c2 = lerp(A.c[j + 2], B.c[j + 2], e);
        cr = lerp(c0, 0.1, r); cg = lerp(c1, 1, r); cb = lerp(c2, 0.4, r);
        var size = Math.max(1, 0.03 * H / (2 * th) / zz);
        g.fillStyle = 'rgb(' + (cr * 255 | 0) + ',' + (cg * 255 | 0) + ',' + (cb * 255 | 0) + ')';
        g.globalAlpha = 0.6; g.fillRect(px - size / 2, py - size / 2, size, size);
      }
      g.globalAlpha = 1;
    }

    function onVis() { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else { dirty = true; kick(); } }
    function onMQ() { reduced = opts.reducedMotion != null ? !!opts.reducedMotion : reducedMotionMQ.matches; api.reducedMotion = reduced; dirty = true; kick(); }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', resize);
    if (reducedMotionMQ && reducedMotionMQ.addEventListener) reducedMotionMQ.addEventListener('change', onMQ);
    var ro = window.ResizeObserver ? new ResizeObserver(function () { resize(); }) : null;
    if (ro) ro.observe(canvas);

    function destroy() {
      alive = false; cancelAnimationFrame(raf); raf = 0;
      document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', resize);
      if (reducedMotionMQ && reducedMotionMQ.removeEventListener) reducedMotionMQ.removeEventListener('change', onMQ);
      if (ro) ro.disconnect();
      if (isGL) {
        for (var k in scenes) { gl.deleteBuffer(scenes[k].pb); gl.deleteBuffer(scenes[k].cb); }
        gl.deleteBuffer(glr.seed); gl.deleteBuffer(glr.quad); gl.deleteTexture(glr.atlas);
        gl.deleteProgram(glr.pts.p); gl.deleteProgram(glr.bg.p);
      }
      scenes = {};
    }

    var api = {
      count: count, webgl: isGL, reducedMotion: reduced, stats: stats,
      addScene: addScene, setMix: setMix, setCamera: setCamera, setRain: setRain, setExposure: setExposure,
      pulse: pulse, resize: resize, destroy: destroy,
      hasScene: function (n) { return !!scenes[n]; },
      sceneNames: function () { return order.slice(); },
      getState: function () { return { from: state.from, to: state.to, t: state.t, rain: state.rain, camera: { rotY: camT.rotY, rotX: camT.rotX, dist: camT.dist, fov: camT.fov } }; }
    };

    // Built-in scenes so the intro works before anything is added.
    var r0 = shapes.rain(count); addScene('rain', { points: r0.points, colors: r0.colors });
    var d0 = shapes.dust(Math.min(count, 20000)); addScene('dust', { points: d0.points, colors: d0.colors });
    state.from = state.to = 'rain';
    resize();
    return api;
  }

  window.FilmEngine = {
    create: create,
    shapes: shapes,
    palettes: PALETTES,
    paletteAt: paletteAt,
    reducedMotion: !!(reducedMotionMQ && reducedMotionMQ.matches),
    supportsWebGL: function () {
      try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; }
    }
  };
})();
