/*
 * film/boot.js: full-screen CRT boot intro.
 *
 *   var ctl = FilmBoot.start(container, {
 *     onAccept(code), onRainStart(), onDone(),
 *     skipIfSeen: false, reduceMotion: undefined (auto from prefers-reduced-motion)
 *   });
 *   ctl.skip(); ctl.destroy(); ctl.root;
 *
 * Each callback fires exactly once and in order (accept, rainStart, done), also when
 * the visitor skips. No dependencies, CSP-safe (no inline styles or scripts).
 */
(function () {
  'use strict';

  var FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  var NEON = ['#ff2bd6', '#22e6ff', '#a6ff3b', '#ff8a1f', '#9d6bff', '#ffe14a', '#ff3b6b'];
  var HEX = '0123456789ABCDEF';
  var AMBER = [255, 186, 92];
  var AUTO_CODE = 'mit2031';
  var AUTO_AFTER = 4000;
  var STORE_KEY = 'mt-booted';

  // Accept timeline (ms from Enter). Mini plays the same shape in 400ms.
  var T_FULL = { glitch: 240, rain: 700, fade: 1820, end: 2200 };
  var T_MINI = { glitch: 40, rain: 130, fade: 280, end: 400 };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function bit() { return Math.random() < 0.5 ? '0' : '1'; }
  function hex2() { return HEX[(Math.random() * 16) | 0] + HEX[(Math.random() * 16) | 0]; }
  function glyph() { return Math.random() < 0.42 ? bit() : hex2(); }
  function make(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function call(fn, arg) {
    if (typeof fn !== 'function') return;
    try { fn(arg); } catch (err) { if (window.console) console.error('[FilmBoot]', err); }
  }

  function start(container, opts) {
    opts = opts || {};
    container = container || document.body;

    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduce = opts.reduceMotion != null ? !!opts.reduceMotion : !!(mq && mq.matches);
    var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    var stored = null;
    try { stored = window.sessionStorage.getItem(STORE_KEY); } catch (e) { stored = null; }
    var mini = !!opts.skipIfSeen && stored !== null && !reduce;

    /* ---------- DOM ---------- */
    var root = make('div', 'fb-root');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Intro');
    if (reduce) root.classList.add('fb-reduce');
    make('div', 'fb-glass', root);
    var canvas = make('canvas', 'fb-canvas', root);
    canvas.setAttribute('aria-hidden', 'true');
    make('div', 'fb-scan', root);
    make('div', 'fb-roll', root);
    make('div', 'fb-vignette', root);
    var sr = make('p', 'fb-sr', root);
    sr.id = 'fb-desc-' + ((Math.random() * 1e6) | 0);
    sr.textContent = 'MT-OS terminal intro for Michael Tarekegn\u2019s site. Type any access code and press Enter, or press Escape to skip.';
    var input = make('input', 'fb-input', root);
    input.type = 'text';
    input.setAttribute('aria-label', 'Access code (any text)');
    input.setAttribute('aria-describedby', sr.id);
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('enterkeyhint', 'go');
    input.maxLength = 24;
    var tap = make('button', 'fb-tap', root);
    tap.type = 'button';
    tap.textContent = coarse ? 'tap to enter' : 'press enter';
    var skipBtn = make('button', 'fb-skip', root);
    skipBtn.type = 'button';
    skipBtn.textContent = 'skip intro \u00b7 esc';
    skipBtn.setAttribute('aria-label', 'Skip intro');
    container.appendChild(root);

    var ctx = canvas.getContext('2d');
    var buf = document.createElement('canvas');
    var bctx = buf.getContext('2d');

    /* ---------- noise tiles ---------- */
    var noise = [];
    for (var n = 0; n < 3; n++) {
      var nc = document.createElement('canvas');
      nc.width = nc.height = 160;
      var nx = nc.getContext('2d');
      var img = nx.createImageData(160, 160);
      for (var p = 0; p < img.data.length; p += 4) {
        var v = (Math.random() * 255) | 0;
        img.data[p] = v; img.data[p + 1] = v; img.data[p + 2] = v;
        img.data[p + 3] = Math.random() < 0.5 ? 0 : (Math.random() * 200) | 0;
      }
      nx.putImageData(img, 0, 0);
      noise.push(ctx.createPattern(nc, 'repeat'));
    }

    /* ---------- state ---------- */
    var W = 0, H = 0, dpr = 1, fs = 14, lh = 22, cw = 8, mx = 24, my = 80;
    var phase = 'boot';            // boot | prompt | typing-auto | accept | done
    var t0 = performance.now();
    var acceptAt = 0;
    var lastInput = 0;
    var autoTimer = 0, autoTyping = false;
    var code = '';
    var raf = 0;
    var fired = { accept: false, rain: false, done: false };
    var TL = mini ? T_MINI : T_FULL;
    var drops = [], streams = [], cols = 0, colW = 0;
    var dissolved = false;
    var lastFrame = performance.now();
    var flash = 0;

    // Boot script: [text, post, hold(ms) before post, style]
    var script = mini ? [
      ['MT-OS v20.31  (c) Michael Tarekegn', '', 0, 'hi'],
      ['session ............ ', 'resumed', 0, ''],
      ['loading world ...... ', '0%', 0, '']
    ] : [
      ['MT-OS v20.31  (c) Michael Tarekegn', '', 0, 'hi'],
      ['', '', 0, ''],
      ['memory check ........ ', 'ok', 200, ''],
      ['neural cores ........ ', '8 online', 230, ''],
      ['loading world ....... ', '0%', 260, '']
    ];
    var lines = [];   // {text, post, start, charMs, hold, style}
    (function buildSchedule() {
      var t = 120;
      for (var i = 0; i < script.length; i++) {
        var s = script[i];
        var charMs = i === 0 ? 13 : 7;
        lines.push({ text: s[0], post: s[1], start: t, charMs: charMs, hold: s[2], style: s[3] });
        t += s[0].length * charMs + s[2] + (s[0] ? 120 : 60);
      }
      lines.promptAt = t;
    })();
    var loadLine = lines[lines.length - 1];
    var extra = [];  // lines added after accept: {text, style}

    if (mini || reduce) lines.promptAt = 0;

    /* ---------- layout ---------- */
    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      var d = Math.min(window.devicePixelRatio || 1, 2);
      if (w === W && h === H && d === dpr) return;
      W = w; H = h; dpr = d;
      canvas.width = buf.width = Math.round(W * dpr);
      canvas.height = buf.height = Math.round(H * dpr);
      fs = Math.round(clamp(Math.min(W * 0.0175, H * 0.03), 13, 21));
      lh = Math.round(fs * 1.7);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '400 ' + fs + 'px ' + FONT;
      cw = ctx.measureText('M').width || fs * 0.6;
      mx = Math.round(Math.max(W * 0.085, 22));
      my = Math.round(Math.max(H * 0.17, 56));
      colW = Math.max(cw * 2.5, 16);
      cols = Math.ceil(W / colW) + 1;
      placeInput();
    }
    function promptRow() { return lines.length + 1; }
    function placeInput() {
      var y = my + promptRow() * lh - fs;
      input.style.left = (mx + cw * 19) + 'px';
      input.style.top = y + 'px';
      input.style.width = Math.max(120, W - mx * 2 - cw * 19) + 'px';
    }

    /* ---------- drawing ---------- */
    function fadeCanvas(amount) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + amount + ')';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    // Phosphor text: soft glow pass, then R/G/B passes offset for chromatic aberration.
    function phosphor(s, x, y, a, split, rgb) {
      if (!s || a <= 0) return;
      rgb = rgb || AMBER;
      ctx.globalCompositeOperation = 'source-over';
      {
        ctx.shadowColor = 'rgba(' + rgb[0] + ',' + (rgb[1] - 30) + ',' + Math.max(rgb[2] - 50, 0) + ',' + (0.85 * a) + ')';
        ctx.shadowBlur = fs * 0.9;
        ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (0.28 * a) + ')';
        ctx.fillText(s, x, y);
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(' + rgb[0] + ',0,0,' + a + ')';
      ctx.fillText(s, x - split, y);
      ctx.fillStyle = 'rgba(0,' + rgb[1] + ',0,' + a + ')';
      ctx.fillText(s, x, y);
      ctx.fillStyle = 'rgba(0,0,' + rgb[2] + ',' + a + ')';
      ctx.fillText(s, x + split, y);
      ctx.globalCompositeOperation = 'source-over';
    }

    function corrupt(s, prob) {
      if (prob <= 0) return s;
      var out = '';
      for (var i = 0; i < s.length; i++) {
        out += (s[i] !== ' ' && Math.random() < prob) ? HEX[(Math.random() * 16) | 0] : s[i];
      }
      return out;
    }

    // Returns the visible terminal rows as [{text, x, y, a, style}].
    function terminalRows(t) {
      var rows = [];
      var bootT = t - t0;
      var all = phase !== 'boot';
      for (var i = 0; i < lines.length; i++) {
        var L = lines[i];
        var y = my + i * lh;
        var txt;
        if (all || reduce || mini) {
          txt = L.text + L.post;
        } else {
          var k = Math.floor((bootT - L.start) / L.charMs);
          if (k < 0) continue;
          txt = L.text.slice(0, Math.min(k, L.text.length));
          var postAt = L.start + L.text.length * L.charMs + L.hold;
          if (bootT >= postAt) txt += L.post;
        }
        rows.push({ text: txt, x: mx, y: y, a: L.style === 'hi' ? 1 : 0.86, style: L.style });
      }
      if (all || reduce || mini || bootT >= lines.promptAt) {
        var py = my + promptRow() * lh;
        rows.push({ text: 'enter access code: ' + code, x: mx, y: py, a: 1, style: 'prompt' });
        for (var j = 0; j < extra.length; j++) {
          rows.push({ text: extra[j].text, x: mx, y: py + (j + 2) * lh, a: extra[j].style === 'hi' ? 1 : 0.86, style: extra[j].style });
        }
        if ((phase === 'prompt' || phase === 'boot') && !coarse && !reduce && extra.length === 0) {
          rows.push({ text: 'type anything, then press enter \u21b5', x: mx, y: py + 2 * lh, a: 0.38, style: 'dim' });
        }
      }
      return rows;
    }

    function drawTerminal(t, glitchK) {
      ctx.font = '400 ' + fs + 'px ' + FONT;
      ctx.textBaseline = 'alphabetic';
      var flick = reduce ? 1 : (0.955 + Math.random() * 0.045) * (Math.random() < 0.012 ? 0.82 : 1);
      var baseSplit = reduce ? 0 : Math.max(0.6, fs * 0.05);
      var rows = terminalRows(t);
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var split = baseSplit, dx = 0, txt = r.text;
        if (glitchK > 0) {
          split += Math.random() * fs * 0.9 * glitchK;
          if (Math.random() < 0.35 * glitchK) dx = rnd(-1, 1) * fs * 3 * glitchK;
          txt = corrupt(txt, 0.12 * glitchK);
        }
        phosphor(txt, r.x + dx, r.y, r.a * flick, split);
        if (r.style === 'prompt' && phase !== 'accept') {
          var on = reduce || ((t - lastInput) < 600) || (Math.floor((t - t0) / 530) % 2 === 0);
          if (on) {
            var cx = r.x + ctx.measureText(r.text).width + 2;
            ctx.shadowColor = 'rgba(255,160,60,.9)';
            ctx.shadowBlur = fs;
            ctx.fillStyle = 'rgba(255,198,120,' + (0.92 * flick) + ')';
            ctx.fillRect(cx, r.y - fs * 0.86, cw * 0.92, fs * 1.08);
            ctx.shadowBlur = 0;
            ctx.shadowColor = 'transparent';
          }
        }
      }
      return rows;
    }

    function glitchPost(k) {
      // Snapshot, then redraw in horizontal slices with tearing offsets.
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, buf.width, buf.height);
      bctx.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var y = 0, CW = canvas.width, CH = canvas.height;
      while (y < CH) {
        var h = Math.ceil(rnd(2, 46) * dpr);
        var off = Math.random() < 0.45 * k ? rnd(-1, 1) * CW * 0.09 * k : 0;
        ctx.drawImage(buf, 0, y, CW, h, off, y, CW, h);
        if (off && Math.random() < 0.4) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.5;
          ctx.drawImage(buf, 0, y, CW, h, -off * 0.6, y + rnd(-6, 6) * dpr, CW, h);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
        y += h;
      }
      // neon interference bars
      ctx.globalCompositeOperation = 'lighter';
      var bars = Math.round(k * 7);
      for (var i = 0; i < bars; i++) {
        ctx.globalAlpha = rnd(0.05, 0.22) * k;
        ctx.fillStyle = pick(NEON);
        ctx.fillRect(0, Math.random() * CH, CW, rnd(1, 10) * dpr);
      }
      // static
      ctx.globalAlpha = 0.28 * k;
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate((Math.random() * 160) | 0, (Math.random() * 160) | 0);
      ctx.fillStyle = pick(noise);
      ctx.fillRect(-160, -160, CW + 320, CH + 320);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    /* ---------- rain ---------- */
    function dissolve(rows) {
      dissolved = true;
      ctx.font = '400 ' + fs + 'px ' + FONT;
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        for (var c = 0; c < r.text.length; c++) {
          if (r.text[c] === ' ') continue;
          drops.push({
            x: r.x + c * cw, y: r.y, vy: rnd(-40, 30), ch: r.text[c],
            delay: rnd(0, 260) + c * 4, color: pick(NEON), born: 0, swap: rnd(40, 140)
          });
        }
      }
    }

    function spawnStream(prefill) {
      var layer = Math.random();
      var scale = layer < 0.3 ? 0.7 : layer < 0.82 ? 1 : 1.35;
      var col = (Math.random() * cols) | 0;
      var cell = Math.round(fs * 1.15 * scale);
      var vs = Math.max(H, 600) / 900;
      streams.push({
        x: col * colW + rnd(-2, 2),
        y: prefill ? rnd(-H * 0.6, H * 0.35) : rnd(-H * 0.3, -cell),
        v: rnd(420, 900) * vs * (scale === 1.35 ? 1.25 : scale === 0.7 ? 0.7 : 1),
        cell: cell,
        scale: scale,
        a: scale === 0.7 ? 0.5 : scale === 1 ? 0.9 : 1,
        color: pick(NEON),
        last: -1e9,
        hc: -1e9,
        head: '',
        wide: Math.random() < 0.55
      });
    }

    function drawRain(t, dt) {
      var rt = t - acceptAt - TL.rain;
      var dur = TL.end - TL.rain;
      var p = clamp(rt / dur, 0, 1);
      var accel = 1 + 4.5 * p * p;

      // phosphor trails: fade previous frame (frame-rate independent)
      fadeCanvas(1 - Math.pow(1 - (0.16 + 0.1 * p), dt / 16.67));

      // spawn: density ramps up to fill the screen; scaled by area so phones fill too
      if (!streams.burst) {
        streams.burst = true;
        for (var b = 0; b < cols * (mini ? 3 : 1.2); b++) spawnStream(true);
      }
      var perCol = (mini ? 8 : 14) * (0.4 + 1.9 * p) * clamp(H / (cols * colW) * 0.9, 1, 2.6);
      var want = cols * perCol * (dt / dur);
      while (want > 0) {
        if (Math.random() < want) spawnStream(false);
        want -= 1;
      }
      if (streams.length > 1400) streams.splice(0, streams.length - 1400);

      var sizes = [0.7, 1, 1.35];
      ctx.globalCompositeOperation = 'source-over';
      ctx.textBaseline = 'alphabetic';
      for (var si = 0; si < 3; si++) {
        var sc = sizes[si];
        ctx.font = (sc > 1 ? '600 ' : '500 ') + Math.round(fs * sc) + 'px ' + FONT;
        for (var i = 0; i < streams.length; i++) {
          var s = streams[i];
          if (s.scale !== sc) continue;
          var ny = s.y + s.v * accel * dt / 1000;
          var firstCell = Math.ceil(Math.max(s.y, s.last + s.cell) / s.cell);
          var lastCell = Math.floor(ny / s.cell);
          if (lastCell - firstCell > 10) firstCell = lastCell - 10;
          ctx.fillStyle = s.color;
          ctx.globalAlpha = s.a * 0.95;
          for (var c = firstCell; c < lastCell; c++) {
            var yy = c * s.cell;
            if (yy < -s.cell || yy > H + s.cell) continue;
            ctx.fillText(s.wide ? hex2() : bit(), s.x, yy);
            s.last = yy;
          }
          // bright head: one glyph per cell, white-hot over the stream colour
          var hc = lastCell * s.cell;
          if (hc !== s.hc) { s.hc = hc; s.head = s.wide ? hex2() : bit(); s.last = hc; }
          if (hc > -s.cell && hc < H + s.cell) {
            ctx.globalAlpha = s.a;
            ctx.fillText(s.head, s.x, hc);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = s.a * 0.3;
            ctx.fillStyle = '#ffffff';
            ctx.fillText(s.head, s.x, hc);
            ctx.globalCompositeOperation = 'source-over';
          }
          s.y = ny;
        }
      }
      // remove finished
      for (var k = streams.length - 1; k >= 0; k--) if (streams[k].y > H + streams[k].cell * 2) streams.splice(k, 1);

      // dissolving terminal glyphs
      ctx.font = '500 ' + fs + 'px ' + FONT;
      for (var d = drops.length - 1; d >= 0; d--) {
        var q = drops[d];
        var age = rt - q.delay;
        if (age < 0) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgb(255,186,92)';
          ctx.fillText(q.ch, q.x, q.y);
          continue;
        }
        q.vy += (mini ? 9000 : 2600) * accel * dt / 1000;
        q.y += q.vy * dt / 1000;
        if (age > q.born + q.swap) { q.ch = glyph(); q.born = age; q.swap = rnd(30, 110); }
        var mixK = clamp(age / 180, 0, 1);
        ctx.globalAlpha = 1;
        ctx.fillStyle = mixK < 1 ? 'rgb(255,186,92)' : q.color;
        if (mixK < 1) { ctx.globalAlpha = 1 - mixK; ctx.fillText(q.ch, q.x, q.y); ctx.globalAlpha = mixK; ctx.fillStyle = q.color; }
        ctx.fillText(q.ch, q.x, q.y);
        if (q.y > H + fs * 2) drops.splice(d, 1);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------- loop ---------- */
    function frame(t) {
      raf = 0;
      if (phase === 'done') return;
      resize();
      var dt = clamp(t - lastFrame, 0, 50);
      lastFrame = t;

      if (phase === 'boot' && t - t0 >= lines.promptAt) toPrompt(t);

      if (phase !== 'accept' || reduce) {
        fadeCanvas(reduce ? 1 : 1 - Math.pow(0.45, dt / 16.67));
        drawTerminal(t, 0);
      } else {
        var at = t - acceptAt;
        if (at < TL.rain) {
          // count the world loader up, then tear the screen apart
          var pct = Math.round(clamp(at / (TL.rain * 0.85), 0, 1) * 100);
          loadLine.post = pct + '%';
          var gk = at < TL.glitch ? (at / TL.glitch) * 0.18 : 0.35 + 0.65 * clamp((at - TL.glitch) / (TL.rain - TL.glitch), 0, 1);
          fadeCanvas(1 - Math.pow(0.4, dt / 16.67));
          var rows = drawTerminal(t, gk);
          if (at >= TL.glitch) {
            if (!flash) { flash = 1; ctx.fillStyle = 'rgba(255,214,160,.22)'; ctx.fillRect(0, 0, W, H); }
            glitchPost(gk);
          }
          canvas.style.transform = at >= TL.glitch ? 'translate(' + rnd(-4, 4) * gk + 'px,' + rnd(-2, 2) * gk + 'px)' : '';
          frame.rows = rows;
        } else {
          if (!dissolved) {
            canvas.style.transform = '';
            ctx.clearRect(0, 0, W, H);
            dissolve(frame.rows || terminalRows(t));
            root.classList.add('fb-clear');
            fire('rain');
          }
          drawRain(t, dt);
          var gl = 1 - clamp((at - TL.rain) / 280, 0, 1);
          if (gl > 0 && !mini) glitchPost(gl * 0.6);
          if (at >= TL.fade) canvas.style.opacity = String(1 - clamp((at - TL.fade) / (TL.end - TL.fade), 0, 1));
          if (at >= TL.end) { finish(); return; }
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function toPrompt(t) {
      phase = 'prompt';
      lastInput = t;
      if (coarse || reduce) tap.classList.add('fb-show');
      if (!reduce) armAuto();
    }

    function armAuto() {
      clearTimeout(autoTimer);
      if (reduce || phase !== 'prompt') return;
      autoTimer = setTimeout(function () {
        if (phase === 'prompt' && !code) autoType(AUTO_CODE, 95, true);
      }, AUTO_AFTER);
    }

    function autoType(str, ms, submitAfter) {
      autoTyping = true;
      var i = 0;
      (function step() {
        if (phase !== 'prompt' || !autoTyping) return;
        if (i < str.length) {
          code += str[i++];
          input.value = code;
          lastInput = performance.now();
          autoTimer = setTimeout(step, ms * rnd(0.7, 1.3));
        } else if (submitAfter) {
          autoTimer = setTimeout(function () { autoTyping = false; accept(); }, 320);
        }
      })();
    }

    function accept() {
      if (phase === 'accept' || phase === 'done') return;
      if (phase === 'boot') { t0 = performance.now() - lines.promptAt; toPrompt(performance.now()); return; }
      if (!code.trim()) { autoType(AUTO_CODE, 34, true); return; }
      clearTimeout(autoTimer);
      phase = 'accept';
      acceptAt = performance.now();
      tap.classList.remove('fb-show');
      input.blur();
      input.disabled = true;
      extra.push({ text: 'access code accepted', style: 'hi' });
      try { window.sessionStorage.setItem(STORE_KEY, code); } catch (e) { /* private mode */ }
      fire('accept');
      if (reduce) {
        loadLine.post = '100%';
        fire('rain');
        root.classList.add('fb-out');
        autoTimer = setTimeout(finish, 420);
      }
    }

    function fire(which) {
      if (which === 'rain' && !fired.accept) fire('accept');
      if (which === 'done' && !fired.rain) fire('rain');
      if (fired[which]) return;
      fired[which] = true;
      if (which === 'accept') call(opts.onAccept, code || AUTO_CODE);
      else if (which === 'rain') call(opts.onRainStart);
      else call(opts.onDone);
    }

    function teardown() {
      phase = 'done';
      clearTimeout(autoTimer);
      autoTyping = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onResize);
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      if (root.parentNode) root.parentNode.removeChild(root);
    }
    function finish() {
      if (phase === 'done') return;
      if (!code) code = AUTO_CODE;
      teardown();
      fire('done');
    }
    function skip() {
      if (phase === 'done') return;
      if (!code) code = (input.value || '').trim() || AUTO_CODE;
      try { window.sessionStorage.setItem(STORE_KEY, code); } catch (e) { /* ignore */ }
      finish();
    }

    /* ---------- events ---------- */
    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); skip(); }
    }
    function onResize() { if (!raf && phase !== 'done') raf = requestAnimationFrame(frame); }
    input.addEventListener('input', function () {
      if (phase === 'accept' || phase === 'done') return;
      autoTyping = false;
      code = input.value.replace(/[\r\n]/g, '');
      lastInput = performance.now();
      armAuto();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); autoTyping = false; accept(); }
    });
    tap.addEventListener('click', function () { autoTyping = false; accept(); });
    skipBtn.addEventListener('click', function (e) { e.stopPropagation(); skip(); });
    root.addEventListener('click', function (e) {
      if (e.target === tap || e.target === skipBtn || phase === 'accept' || phase === 'done' || input.disabled) return;
      input.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);

    /* ---------- go ---------- */
    resize();
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }

    var go = function () {
      t0 = performance.now();
      lastFrame = t0;
      if (mini) {
        code = stored || AUTO_CODE;
        input.value = code;
        phase = 'prompt';
        accept();
      } else if (phase === 'boot' && (reduce || lines.promptAt === 0)) {
        toPrompt(t0);
      }
      if (!raf && phase !== 'done') raf = requestAnimationFrame(frame);
    };
    var started = false;
    var once = function () { if (!started) { started = true; go(); } };
    if (document.fonts && document.fonts.load) {
      document.fonts.load('400 16px "JetBrains Mono"').then(once, once);
      setTimeout(once, 450);
    } else {
      once();
    }

    return {
      root: root,
      input: input,
      skip: skip,
      destroy: function () { teardown(); },
      get phase() { return phase; }
    };
  }

  window.FilmBoot = { start: start, version: '1.0.0' };
})();
