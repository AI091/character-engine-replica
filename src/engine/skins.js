(function (root) {
  'use strict';
  var E = root.Engine, TAU = E.TAU;
  var PAPER = E.paper = '#f4f3ee', GRAPHITE = '#2b2b2e', INK = '#17171a';

  E.skinGroups = [['drawn', 'Drawn'], ['print', 'Print and paste'], ['pixels', 'Pixels'], ['light', 'Screens and light'], ['glitch', 'Glitch']];

  function skin(name, label, group, about, render) {
    E.skins[name] = { name: name, label: label, group: group, about: about, render: render };
    E.skinOrder.push(name);
  }

  E.render = function (c, w, h, S, style, env) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    E.skins[style].render(c, w, h, S, env, E.view(w, h, env), E.build(S));
    c.restore();
  };

  // ---- the pens every skin shares

  function trace(c, pts, closed, vw, dx, dy) {
    var U = vw.U, x = vw.cx + (dx || 0), y = vw.cy + (dy || 0);
    c.beginPath();
    c.moveTo(x + pts[0][0] * U, y - pts[0][1] * U);
    for (var i = 1; i < pts.length; i++) c.lineTo(x + pts[i][0] * U, y - pts[i][1] * U);
    if (closed) c.closePath();
  }

  function wobble(pts, amp, seed) {
    var out = [], s = 0, a = E.hash(seed) * 40, b = E.hash(seed + 1) * 40, f = 5 + E.hash(seed + 2) * 4;
    for (var i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      out.push([
        pts[i][0] + amp * (Math.sin(s * f + a) * 0.6 + Math.sin(s * f * 2.7 + b) * 0.4),
        pts[i][1] + amp * (Math.sin(s * f * 1.3 + b) * 0.6 + Math.sin(s * f * 3.1 + a) * 0.4)
      ]);
    }
    return out;
  }

  function plain(it) { return it.tag !== 'constr' && it.tag !== 'wire'; }

  function each(c, list, vw, want, fn) {
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!want(it)) continue;
      if (it.clip) { c.save(); trace(c, it.clip, true, vw); c.clip(); }
      fn(it, i);
      if (it.clip) c.restore();
    }
  }

  function fill(c, it, vw, color, alpha) {
    c.globalAlpha = (alpha == null ? 1 : alpha) * (it.alpha == null ? 1 : it.alpha);
    c.fillStyle = color;
    trace(c, it.pts, true, vw);
    c.fill();
    c.globalAlpha = 1;
  }

  // o: { color, w, passes, amp, alpha, boil, dash }
  function sketchLine(c, it, vw, i, o) {
    var seed = i * 9.7 + (o.boil || 0) * 3.3, lw = vw.U * 0.02 * it.line * o.w;
    c.strokeStyle = o.color;
    c.lineJoin = c.lineCap = 'round';
    for (var k = 0; k < o.passes; k++) {
      c.globalAlpha = o.alpha * (0.7 + 0.3 * E.hash(seed + k * 7.3));
      c.lineWidth = lw * (0.75 + 0.5 * E.hash(seed + k * 3.1));
      if (o.dash) { c.setLineDash([vw.U * 0.07, vw.U * 0.012]); c.lineDashOffset = E.hash(seed + k) * 40; }
      trace(c, wobble(it.pts, o.amp, seed + k * 13), it.closed, vw);
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
  }

  // o: { color, gap, ang, alpha, w }: parallel strokes across a shape
  function hatch(c, pts, vw, o, seed) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var ca = Math.cos(o.ang), sa = Math.sin(o.ang), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 0.05;
    c.save();
    trace(c, pts, true, vw);
    c.clip();
    c.strokeStyle = o.color;
    c.lineCap = 'round';
    c.lineWidth = vw.U * 0.02 * o.w;
    for (var s = -R, k = 0; s <= R; s += o.gap * (0.75 + 0.5 * E.hash(seed + k)), k++) {
      var px = mx - sa * s, py = my + ca * s;
      c.globalAlpha = o.alpha * (0.55 + 0.45 * E.hash(seed + k * 1.7));
      trace(c, wobble(E.line([px - ca * R, py - sa * R], [px + ca * R, py + sa * R], 6), 0.006, seed + k), false, vw);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
  }

  var grainCv;
  E.grain = function () {
    if (grainCv) return grainCv;
    grainCv = document.createElement('canvas');
    grainCv.width = grainCv.height = 160;
    var x = grainCv.getContext('2d');
    for (var i = 0; i < 2600; i++) {
      x.fillStyle = E.hash(i) > 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.3)';
      x.fillRect(E.hash(i + 0.31) * 160, E.hash(i + 0.73) * 160, 1 + E.hash(i + 0.17), 1 + E.hash(i + 0.57));
    }
    return grainCv;
  };

  function paper(c, w, h, color, grain) {
    c.fillStyle = color || PAPER;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = grain == null ? 1 : grain;
    c.fillStyle = c.createPattern(E.grain(), 'repeat');
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
  }

  // a background that only changes with the canvas size is painted once and kept
  var backdrops = {};
  function backdrop(name, w, h, paint) {
    var key = name + w + 'x' + h;
    if (!backdrops[key]) {
      backdrops[key] = document.createElement('canvas');
      backdrops[key].width = w;
      backdrops[key].height = h;
      paint(backdrops[key].getContext('2d'));
    }
    return backdrops[key];
  }

  function softShadow(c, it, vw, color, alpha) {
    var g = it.g, rx = g.rx * vw.U * 1.2;
    c.save();
    c.translate(vw.cx + g.x * vw.U, vw.cy - g.y * vw.U);
    c.scale(1, 0.2);
    var grad = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, E.rgba(color, alpha));
    grad.addColorStop(0.55, E.rgba(color, alpha * 0.55));
    grad.addColorStop(1, E.rgba(color, 0));
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fill();
    c.restore();
  }

  // ---- three looks the skins are built from: sketched, inked, lit

  var DARK = { pupil: 0.9, ink: 0.9, mouth: 0.8 };

  // o: { ink, paper, constr, passes, w, alpha, amp, cross, dash }
  function sketched(c, list, vw, env, o) {
    var boil = env.still ? 0 : Math.floor(env.t * 8);
    var line = { color: o.ink, w: o.w || 1, passes: o.passes || 2, amp: o.amp || 0.007, alpha: o.alpha || 0.8, boil: boil, dash: o.dash };
    var tone = { color: o.ink, gap: 0.036, ang: 0.95, alpha: 0.42, w: 0.3 };
    each(c, list, vw, function (it) { return it.tag !== 'wire' && (o.constr || it.tag !== 'constr'); }, function (it, i) {
      var f = it.fill;
      if (it.tag === 'ground') return softShadow(c, it, vw, o.shadow || '#000000', 0.24);
      if (it.tag === 'constr') return sketchLine(c, it, vw, i, { color: i % 3 ? '#7ea2d8' : '#9d9da3', w: 1, passes: 1, amp: 0.004, alpha: 0.6 });
      if (f === 'shade') {
        hatch(c, it.pts, vw, tone, i);
        if (o.cross) hatch(c, it.pts, vw, Object.assign({}, tone, { ang: -0.5 }), i + 40);
      } else if (f === 'blush') {
        hatch(c, it.pts, vw, Object.assign({}, tone, { gap: 0.03, ang: 1.15, alpha: 1.1 * it.alpha }), i);
      } else if (DARK[f]) {
        fill(c, it, vw, o.ink, DARK[f]);
      } else if (f === 'tongue') {
        fill(c, it, vw, o.paper);
        hatch(c, it.pts, vw, Object.assign({}, tone, { gap: 0.026, ang: 0.3 }), i);
      } else if (f && f !== 'top') {
        fill(c, it, vw, o.paper);
      }
      if (it.line) sketchLine(c, it, vw, i, line);
    });
  }

  // flat fills from a palette and one clean line, each shape hiding what is behind it.
  // o: { line, w, amp, boil, min, dx, dy, constr, over, twice }; line is a colour or a function of the item,
  // over(it, i) draws on a shape after its fill, twice goes over every line again with a thinner, looser one
  function inked(c, list, vw, pal, o) {
    each(c, list, vw, o.constr ? function (it) { return it.tag !== 'wire'; } : plain, function (it, i) {
      var color = it.fill && pal[it.fill], stroke = typeof o.line === 'function' ? o.line(it) : o.line;
      if (it.tag === 'constr') {
        c.setLineDash([vw.U * 0.03, vw.U * 0.02]);
        c.globalAlpha = 0.5;
      }
      if (color) {
        c.globalAlpha = it.alpha == null ? 1 : it.alpha;
        c.fillStyle = color;
        trace(c, it.pts, true, vw, o.dx, o.dy);
        c.fill();
        c.globalAlpha = 1;
      }
      if (o.over) o.over(it, i);
      if (it.line && stroke) {
        c.strokeStyle = stroke;
        c.lineJoin = c.lineCap = 'round';
        c.lineWidth = Math.max(o.min || 0, vw.U * 0.02 * it.line * (o.w || 1));
        trace(c, o.amp ? wobble(it.pts, o.amp, i * 9.7 + (o.boil || 0) * 3.3) : it.pts, it.closed, vw);
        c.stroke();
        if (o.twice) {
          c.lineWidth *= 0.45;
          trace(c, wobble(it.pts, o.twice, i * 4.3 + (o.boil || 0) * 3.3), it.closed, vw);
          c.stroke();
        }
      }
      c.setLineDash([]);
      c.globalAlpha = 1;
    });
  }

  var GLOW = { pupil: 0.92, ink: 0.92, teeth: 0.92, tear: 0.92, tongue: 0.5 };

  // lines that glow. Everything is drawn once on a clear layer, where a shape rubs out what is behind it,
  // then the layer goes down blurred for the glow and sharp on top. The blur runs at a third of the size, on black,
  // so it is cheap and its faint outer edge does not band.
  // o: { tint(it), core, blur, see, alpha }
  function lit(c, w, h, list, vw, o) {
    var U = vw.U, x = E.scratch('glow', w, h);
    x.clearRect(0, 0, w, h);
    each(x, list, vw, o.see ? function (it) { return it.tag !== 'constr'; } : plain, function (it) {
      var f = it.fill, color = o.tint(it);
      if (it.tag === 'ground' || f === 'shade' || f === 'top' || f === 'glint' || f === 'blush') return;
      if (GLOW[f]) {
        fill(x, it, vw, color, GLOW[f]);
      } else if (f && o.see) {
        fill(x, it, vw, color, 0.07);
      } else if (f) {
        x.globalCompositeOperation = 'destination-out';
        fill(x, it, vw, '#000000');
        x.globalCompositeOperation = 'source-over';
      }
      if (!it.line) return;
      x.lineJoin = x.lineCap = 'round';
      x.globalAlpha = it.tag === 'wire' ? 0.4 : 1;
      x.strokeStyle = color;
      x.lineWidth = U * 0.02 * it.line * (it.tag === 'wire' ? 0.6 : 1);
      trace(x, it.pts, it.closed, vw);
      x.stroke();
      x.strokeStyle = o.core;
      x.lineWidth *= 0.36;
      x.stroke();
      x.globalAlpha = 1;
    });
    var dim = E.scratch('dim', w / 3, h / 3), halo = E.scratch('halo', w / 3, h / 3);
    dim.fillStyle = '#000000';
    dim.fillRect(0, 0, w, h);
    dim.drawImage(x.canvas, 0, 0, dim.canvas.width, dim.canvas.height);
    halo.filter = 'blur(' + (U * o.blur / 3).toFixed(1) + 'px)';
    halo.drawImage(dim.canvas, 0, 0);
    halo.filter = 'none';
    c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    c.globalCompositeOperation = 'lighter';
    c.drawImage(halo.canvas, 0, 0, w, h);
    c.drawImage(halo.canvas, 0, 0, w, h);
    c.drawImage(x.canvas, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  // ---- palettes

  function flat(S) {
    var b = S.color;
    return {
      side: E.mix(b, '#000000', 0.16), top: E.mix(b, '#ffffff', 0.32), body: b, shade: 'rgba(0,0,0,0.16)', lidskin: E.mix(b, '#000000', 0.1),
      mouth: '#3b1420', tongue: '#ff7b8a', teeth: '#ffffff', hand: '#ffffff', white: '#ffffff', pupil: INK, glint: '#ffffff', ink: INK,
      blush: '#ff5a78', tear: '#8fd6ff', ground: 'rgba(0,0,0,0.14)'
    };
  }

  function mono(light, dark, shade) {
    return {
      side: light, body: light, shade: shade, lidskin: light, mouth: dark, tongue: E.mix(light, dark, 0.35), teeth: light, hand: light,
      white: light, pupil: dark, glint: light, ink: dark, blush: E.rgba(dark, 0.25), tear: light, ground: E.rgba(dark, 0.16)
    };
  }

  // ---- drawn

  skin('pencil', 'Pencil', 'drawn', 'Graphite on paper. The construction lines stay in.', function (c, w, h, S, env, vw, list) {
    paper(c, w, h);
    sketched(c, list, vw, env, { ink: env.ink || GRAPHITE, paper: PAPER, constr: !env.lite, passes: env.lite ? 1 : 2 });
  });

  skin('ink', 'Brush ink', 'drawn', 'One loaded brush. White body, no second thoughts.', function (c, w, h, S, env, vw, list) {
    var boil = env.still ? 0 : Math.floor(env.t * 6);
    paper(c, w, h);
    inked(c, list, vw, mono('#ffffff', INK, 'rgba(0,0,0,0.13)'), { line: INK, w: 1.25, amp: 0.004, twice: 0.012, boil: boil });
  });

  skin('ballpoint', 'Ballpoint', 'drawn', 'Blue biro in a ruled notebook, gone over three times.', function (c, w, h, S, env, vw, list) {
    c.fillStyle = '#fbfbf6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(90,140,220,0.32)';
    for (var y = vw.cy % (vw.U * 0.17); y < h; y += vw.U * 0.17) c.fillRect(0, y, w, Math.max(1, vw.U * 0.005));
    c.fillStyle = 'rgba(230,80,80,0.5)';
    c.fillRect(vw.cx - vw.U * 1.55, 0, Math.max(1, vw.U * 0.006), h);
    sketched(c, list, vw, env, { ink: '#2038a8', paper: '#fbfbf6', passes: 3, w: 0.5, alpha: 0.7, amp: 0.009, cross: true, shadow: '#2038a8' });
  });

  skin('felttip', 'Felt-tip', 'drawn', 'Flat marker colour that never quite meets its outline.', function (c, w, h, S, env, vw, list) {
    var U = vw.U;
    paper(c, w, h);
    inked(c, list, vw, flat(S), {
      line: INK, w: 1.25, amp: 0.004, boil: env.still ? 0 : Math.floor(env.t * 6), dx: U * 0.014, dy: U * 0.011,
      over: function (it, i) { if (it.fill === 'body') hatch(c, it.pts, vw, { color: '#ffffff', gap: 0.06, ang: 0.25, alpha: 0.22, w: 0.9 }, i); }
    });
  });

  skin('watercolor', 'Watercolour', 'drawn', 'Three wet washes per shape and a pencil that got there first.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, b = S.color, dry = '#f6f3ea';
    var wash = { body: b, shade: E.mix(b, '#3a3550', 0.55), top: E.mix(b, '#ffffff', 0.55), mouth: '#5a2634', tongue: '#f08a96', pupil: '#2a2a3a', ink: '#2a2a3a', blush: '#f08a96', tear: '#8fc8ea', ground: '#8a8fa3' };
    paper(c, w, h, dry);
    var boil = env.still ? 0 : Math.floor(env.t * 6);
    var solid = { body: 1, side: 1, hand: 1, white: 1, teeth: 1, glint: 1, lidskin: 1, mouth: 1, tongue: 1, pupil: 1, ink: 1 };
    c.globalCompositeOperation = 'multiply';
    for (var n = 0; n < 5; n++) {
      var a = E.hash(n + b.length) * TAU, r = 0.35 + E.hash(n * 3.1) * 0.4;
      fill(c, { pts: wobble(E.oval(Math.cos(a) * 1.05, 0.7 + Math.sin(a) * 0.75, r, r * 0.8, 26), 0.07, n * 4) }, vw, E.mix(b, n % 2 ? '#7fb4e8' : '#ffffff', 0.45), 0.2);
    }
    c.globalCompositeOperation = 'source-over';
    each(c, list, vw, plain, function (it, i) {
      var f = it.fill, color = wash[f];
      if (solid[f]) fill(c, it, vw, f === 'lidskin' ? E.mix(b, dry, 0.3) : dry);
      if (color) {
        c.globalCompositeOperation = 'multiply';
        for (var k = 0; k < 3; k++) {
          fill(c, { pts: wobble(it.pts, 0.02, i * 5 + k * 31), alpha: it.alpha }, vw, color, 0.36);
          c.globalAlpha = 0.16;
          c.strokeStyle = color;
          c.lineWidth = U * 0.012;
          c.stroke();
          c.globalAlpha = 1;
        }
        c.globalCompositeOperation = 'source-over';
      }
      if (it.line) sketchLine(c, it, vw, i, { color: GRAPHITE, w: 0.5, passes: 2, amp: 0.008, alpha: 0.55, boil: boil });
    });
  });

  skin('chalk', 'Chalk', 'drawn', 'A blackboard that has been wiped, badly, many times.', function (c, w, h, S, env, vw, list) {
    var board = '#2b3935';
    c.drawImage(backdrop('board', w, h, function (b) {
      b.fillStyle = board;
      b.fillRect(0, 0, w, h);
      for (var n = 0; n < 7; n++) {
        var x = E.hash(n * 2.3) * w, y = E.hash(n * 5.1) * h, r = (0.25 + E.hash(n) * 0.3) * w, g = b.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.05)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        b.fillStyle = g;
        b.fillRect(0, 0, w, h);
      }
    }), 0, 0);
    sketched(c, list, vw, env, { ink: '#f1eee4', paper: board, passes: 2, w: 1.05, alpha: 0.82, amp: 0.006, dash: true });
  });

  skin('blueprint', 'Blueprint', 'drawn', 'The drawing the others were built from, dimensions included.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, blue = '#1d4f9f', white = '#eaf2ff', a = list.anchor;
    c.fillStyle = blue;
    c.fillRect(0, 0, w, h);
    for (var gx = vw.cx % (U * 0.1), i = 0; gx < w; gx += U * 0.1, i++) { c.fillStyle = 'rgba(255,255,255,' + (i % 5 ? 0.05 : 0.12) + ')'; c.fillRect(gx, 0, 1, h); }
    for (var gy = vw.cy % (U * 0.1), j = 0; gy < h; gy += U * 0.1, j++) { c.fillStyle = 'rgba(255,255,255,' + (j % 5 ? 0.05 : 0.12) + ')'; c.fillRect(0, gy, w, 1); }
    inked(c, list, vw, mono(blue, white, 'rgba(255,255,255,0.1)'), { line: white, w: 0.55, constr: true });

    var half = a.width / 2, left = a.base[0] - half - 0.62, low = -0.26;
    c.strokeStyle = c.fillStyle = white;
    c.lineWidth = Math.max(1, U * 0.006);
    c.font = Math.round(U * 0.075) + 'px ui-monospace, Menlo, Consolas, monospace';
    [[[left, 0], [left, a.height]], [[left - 0.05, 0], [left + 0.05, 0]], [[left - 0.05, a.height], [left + 0.05, a.height]],
      [[a.base[0] - half, low], [a.base[0] + half, low]], [[a.base[0] - half, low - 0.05], [a.base[0] - half, low + 0.05]], [[a.base[0] + half, low - 0.05], [a.base[0] + half, low + 0.05]]
    ].forEach(function (l) { trace(c, l, false, vw); c.stroke(); });
    c.textAlign = 'right';
    c.fillText('h ' + a.height.toFixed(2), vw.cx + (left - 0.08) * U, vw.cy - a.height / 2 * U);
    c.textAlign = 'center';
    c.fillText('w ' + a.width.toFixed(2), vw.cx + a.base[0] * U, vw.cy - (low - 0.14) * U);
  });

  skin('storybook', 'Storybook', 'drawn', 'How a mascot usually ships: flat colour, a soft grey outline, dark features.', function (c, w, h, S, env, vw, list) {
    var pal = flat(S), soft = E.mix(S.color, '#6f6f7d', 0.42);
    pal.side = E.mix(S.color, '#5b5470', 0.07);
    pal.shade = 'rgba(70,60,110,0.13)';
    pal.ground = 'rgba(60,40,110,0.13)';
    paper(c, w, h, '#ebe7f6', 0.5);
    inked(c, list, vw, pal, { w: 1.05, line: function (it) { return it.tag === 'body' || it.tag === 'hand' ? soft : '#271748'; } });
  });

  // ---- print and paste

  var dots = {};
  function halftone(c, size, color) {
    var key = size + color;
    if (!dots[key]) {
      var cv = document.createElement('canvas'), x = cv.getContext('2d');
      cv.width = cv.height = size * 2;
      x.fillStyle = color;
      [[size / 2, size / 2], [size * 1.5, size * 1.5]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], size * 0.34, 0, TAU); x.fill(); });
      dots[key] = cv;
    }
    return c.createPattern(dots[key], 'repeat');
  }

  skin('riso', 'Riso', 'print', 'Two drums, pink then blue, and the second never lands square.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, sheet = '#f3efe3', pink = '#ff5c9d', blue = '#1a5fd0', dotted = halftone(c, Math.max(3, Math.round(U * 0.022)), blue);
    var pal = {
      side: E.mix(pink, sheet, 0.35), top: E.mix(pink, sheet, 0.72), body: pink, lidskin: E.mix(pink, '#c2337a', 0.4), hand: sheet, white: sheet, teeth: sheet,
      glint: sheet, tongue: E.mix(pink, sheet, 0.3), mouth: blue, pupil: blue, ink: blue, blush: blue, tear: sheet, shade: dotted, ground: dotted
    };
    paper(c, w, h, sheet);
    each(c, list, vw, plain, function (it) {
      if (pal[it.fill]) {
        c.globalCompositeOperation = it.fill === 'shade' || it.fill === 'ground' ? 'multiply' : 'source-over';
        fill(c, it, vw, pal[it.fill]);
      }
      if (!it.line) return;
      c.globalCompositeOperation = 'multiply';
      c.strokeStyle = blue;
      c.lineJoin = c.lineCap = 'round';
      c.lineWidth = U * 0.022 * it.line;
      trace(c, it.pts, it.closed, vw, -U * 0.014, U * 0.009);
      c.stroke();
    });
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.55;
    c.fillStyle = c.createPattern(E.grain(), 'repeat');
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
  });

  skin('cutpaper', 'Cut paper', 'print', 'Scissors, coloured card and a lamp to one side. No outlines.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, pal = flat(S), lifts = { side: 1, body: 1, hand: 1, white: 1 };
    pal.hand = pal.white = pal.teeth = pal.glint = '#fbf8f0';
    pal.ground = 'rgba(0,0,0,0.25)';
    paper(c, w, h, '#22384a', 0.12);
    each(c, list, vw, plain, function (it, i) {
      if (pal[it.fill]) {
        if (lifts[it.fill]) { c.shadowColor = 'rgba(0,0,0,0.34)'; c.shadowBlur = U * 0.035; c.shadowOffsetY = U * 0.02; }
        fill(c, { pts: wobble(it.pts, 0.004, i), alpha: it.alpha }, vw, pal[it.fill]);
        c.shadowColor = 'transparent';
        c.shadowOffsetY = 0;
      } else if (it.line && !it.fill && it.tag !== 'body') {
        c.strokeStyle = INK;
        c.lineJoin = c.lineCap = 'round';
        c.lineWidth = U * 0.02 * it.line;
        trace(c, it.pts, it.closed, vw);
        c.stroke();
      }
    });
  });

  skin('sticker', 'Sticker', 'print', 'Die-cut with a white border, peeled and stuck down slightly crooked.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, edge = new Path2D();
    paper(c, w, h);
    c.translate(vw.cx, vw.cy - U * 0.6);
    c.rotate(-0.05);
    c.translate(-vw.cx, -vw.cy + U * 0.6);
    list.forEach(function (it) {
      if (it.clip || (it.fill !== 'body' && it.fill !== 'side' && it.fill !== 'hand')) return;
      edge.moveTo(vw.cx + it.pts[0][0] * U, vw.cy - it.pts[0][1] * U);
      for (var i = 1; i < it.pts.length; i++) edge.lineTo(vw.cx + it.pts[i][0] * U, vw.cy - it.pts[i][1] * U);
      edge.closePath();
    });
    c.lineJoin = 'round';
    c.strokeStyle = '#ffffff';
    c.lineWidth = U * 0.13;
    c.shadowColor = 'rgba(0,0,0,0.3)';
    c.shadowBlur = U * 0.05;
    c.shadowOffsetY = U * 0.025;
    c.stroke(edge);
    c.shadowColor = 'transparent';
    c.shadowOffsetY = 0;
    c.stroke(edge);
    var pal = flat(S);
    pal.ground = null;
    inked(c, list, vw, pal, { line: INK, w: 1.05 });
  });

  // ---- pixels: draw small, read the pixels back, put them up big

  function small(key, w, h, cellX, cellY) {
    var x = E.scratch(key, Math.ceil(w / cellX), Math.ceil(h / cellY), true);
    x.clearRect(0, 0, x.canvas.width, x.canvas.height);
    x.setTransform(1 / cellX, 0, 0, 1 / cellY, 0, 0);
    return x;
  }

  function pixels(x) {
    x.setTransform(1, 0, 0, 1, 0, 0);
    return x.getImageData(0, 0, x.canvas.width, x.canvas.height);
  }

  function enlarge(c, x, img, w, h) {
    x.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(x.canvas, 0, 0, w, h);
    c.imageSmoothingEnabled = true;
  }

  // colors[0] and colors[1] are the dark and the light that grey edge pixels snap to
  function nearest(img, colors) {
    var px = img.data, pal = colors.map(E.rgb);
    for (var i = 0; i < px.length; i += 4) {
      var best = 0, bestD = 1e9, grey = Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]) < 18;
      for (var k = grey ? 0 : 2; k < (grey ? 2 : pal.length); k++) {
        var dr = px[i] - pal[k][0], dg = px[i + 1] - pal[k][1], db = px[i + 2] - pal[k][2], dist = dr * dr + dg * dg + db * db;
        if (dist < bestD) { bestD = dist; best = k; }
      }
      px[i] = pal[best][0]; px[i + 1] = pal[best][1]; px[i + 2] = pal[best][2]; px[i + 3] = 255;
    }
  }

  function luma(px, i) { return px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; }

  skin('pixel', '16-bit sprite', 'pixels', 'Thirty-odd pixels per unit and a palette that fits on one hand.', function (c, w, h, S, env, vw, list) {
    var cell = Math.max(2, Math.round(vw.U / 40)), x = small('px', w, h, cell, cell), pal = flat(S), sky = '#cfe6ff', floor = '#a9d9a4';
    pal.shade = E.mix(pal.side, '#000000', 0.2);
    pal.ground = E.mix(floor, '#000000', 0.25);
    x.fillStyle = sky;
    x.fillRect(0, 0, w, h);
    x.fillStyle = floor;
    x.fillRect(0, vw.cy - vw.U * 0.12, w, h);
    inked(x, list, vw, pal, { line: INK, min: cell });
    var img = pixels(x);
    nearest(img, [INK, '#ffffff', sky, floor, pal.side, pal.top, pal.body, pal.shade, pal.ground, pal.lidskin, pal.mouth, pal.tongue, pal.blush, pal.tear]);
    enlarge(c, x, img, x.canvas.width * cell, x.canvas.height * cell);
  });

  skin('lcd', 'Handheld LCD', 'pixels', 'Four greens, one of them the screen itself.', function (c, w, h, S, env, vw, list) {
    var cell = Math.max(3, Math.round(vw.U / 36)), x = small('px', w, h, cell, cell), greens = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, w, h);
    var pal = mono('#ffffff', '#000000', '#8a8a8a');
    pal.side = '#b4b4b4';
    pal.ground = '#8a8a8a';
    inked(x, list, vw, pal, { line: '#000000', min: cell });
    var img = pixels(x), px = img.data;
    for (var i = 0; i < px.length; i += 4) {
      var l = luma(px, i), g = greens[l < 60 ? 0 : l < 150 ? 1 : l < 215 ? 2 : 3];
      px[i] = g[0]; px[i + 1] = g[1]; px[i + 2] = g[2]; px[i + 3] = 255;
    }
    enlarge(c, x, img, x.canvas.width * cell, x.canvas.height * cell);
    c.fillStyle = 'rgba(15,56,15,0.14)';
    for (var gx = 0; gx < w; gx += cell) c.fillRect(gx, 0, 1, h);
    for (var gy = 0; gy < h; gy += cell) c.fillRect(0, gy, w, 1);
  });

  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  skin('onebit', '1-bit dither', 'pixels', 'Black, white, and a grid of sixteen thresholds doing the greys.', function (c, w, h, S, env, vw, list) {
    var cell = Math.max(2, Math.round(vw.U / 85)), x = small('px', w, h, cell, cell), cw = x.canvas.width;
    x.fillStyle = '#f4f4f4';
    x.fillRect(0, 0, w, h);
    var pal = mono('#ffffff', '#000000', '#6e6e6e');
    pal.side = '#9c9c9c';
    pal.ground = '#7a7a7a';
    inked(x, list, vw, pal, { line: '#000000', min: cell * 1.6 });
    var img = pixels(x), px = img.data;
    for (var i = 0, n = 0; i < px.length; i += 4, n++) {
      var on = luma(px, i) > (BAYER[(n % cw & 3) + ((n / cw | 0) & 3) * 4] + 0.5) * 16;
      px[i] = on ? 238 : 24; px[i + 1] = on ? 236 : 24; px[i + 2] = on ? 226 : 28; px[i + 3] = 255;
    }
    enlarge(c, x, img, cw * cell, x.canvas.height * cell);
  });

  var RAMP = ' .:-=+*#%@';

  skin('terminal', 'Terminal', 'pixels', 'Ten characters, darkest to brightest, on a green phosphor tube.', function (c, w, h, S, env, vw, list) {
    var size = Math.max(7, Math.round(vw.U / 11)), font = 'bold ' + size + 'px ui-monospace, Menlo, Consolas, monospace';
    c.font = font;
    var cw = c.measureText('M').width, ch = size * 1.02, x = small('px', w, h, cw, ch);
    x.fillStyle = '#000000';
    x.fillRect(0, 0, w, h);
    inked(x, list, vw, {
      side: '#303030', top: '#5a5a5a', body: '#484848', shade: '#1e1e1e', lidskin: '#484848', mouth: '#080808', tongue: '#404040', teeth: '#d0d0d0',
      hand: '#707070', white: '#c4c4c4', pupil: '#000000', glint: '#ffffff', ink: '#ffffff', blush: '#909090', tear: '#ffffff', ground: '#181818'
    }, { line: '#ffffff', min: cw * 0.9 });
    var img = pixels(x), px = img.data, cols = x.canvas.width, rows = x.canvas.height;
    c.fillStyle = '#04110a';
    c.fillRect(0, 0, w, h);
    c.font = font;
    c.textBaseline = 'top';
    c.fillStyle = '#3dff7a';
    c.shadowColor = '#3dff7a';
    c.shadowBlur = size * 0.35;
    for (var r = 0; r < rows; r++) {
      var text = '';
      for (var k = 0; k < cols; k++) text += RAMP[Math.min(9, luma(px, (r * cols + k) * 4) / 25.6 | 0)];
      if (text.trim()) c.fillText(text, 0, r * ch);
    }
    var blink = env.still || env.t % 1 < 0.5 ? '█' : '';
    c.fillText('> engine --who ' + S.who + ' --style terminal ' + blink, cw * 2, h - ch * 2);
    c.shadowColor = 'transparent';
  });

  var lamps = {};
  function lampGrid(c, cell) {
    if (!lamps[cell]) {
      var cv = document.createElement('canvas'), x = cv.getContext('2d');
      cv.width = cv.height = cell;
      x.fillStyle = '#050506';
      x.fillRect(0, 0, cell, cell);
      x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      x.arc(cell / 2, cell / 2, cell * 0.4, 0, TAU);
      x.fill();
      lamps[cell] = cv;
    }
    return c.createPattern(lamps[cell], 'repeat');
  }

  skin('led', 'LED matrix', 'pixels', 'One lamp per pixel. Black is a lamp that is off.', function (c, w, h, S, env, vw, list) {
    var cell = Math.max(4, Math.round(vw.U / 21)), x = small('px', w, h, cell, cell), pal = flat(S);
    x.fillStyle = '#000000';
    x.fillRect(0, 0, w, h);
    pal.shade = 'rgba(0,0,0,0.3)';
    pal.ground = null;
    inked(x, list, vw, pal, { line: '#000000', min: cell * 0.8 });
    var img = pixels(x), px = img.data;
    for (var i = 0; i < px.length; i += 4) {
      if (luma(px, i) < 28) { px[i] = 23; px[i + 1] = 23; px[i + 2] = 27; }
    }
    enlarge(c, x, img, x.canvas.width * cell, x.canvas.height * cell);
    c.fillStyle = lampGrid(c, cell);
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.3;
    c.drawImage(x.canvas, 0, 0, x.canvas.width * cell, x.canvas.height * cell);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  });

  // ---- screens and light

  skin('neon', 'Neon', 'light', 'Bent glass tubes on a dark wall. One of them is on its way out.', function (c, w, h, S, env, vw, list) {
    var g = c.createRadialGradient(vw.cx, vw.cy - vw.U * 0.7, 0, vw.cx, vw.cy - vw.U * 0.7, vw.U * 2.4);
    var tubes = { hand: '#39e6ff', body: '#ff3ea5', mouth: '#ff3ea5', eye: '#ffe14a', brow: '#ffe14a', tear: '#39e6ff' };
    var dying = !env.still && E.hash(Math.floor(env.t * 13)) > 0.9;
    c.fillStyle = '#0b0b14';
    c.fillRect(0, 0, w, h);
    g.addColorStop(0, 'rgba(255,62,165,0.16)');
    g.addColorStop(1, 'rgba(255,62,165,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    lit(c, w, h, list, vw, { core: '#ffffff', blur: 0.07, tint: function (it) { return dying && it.tag === 'hand' ? '#16596a' : tubes[it.tag] || '#ff3ea5'; } });
  });

  E.beams = {
    cyan: ['#39e6ff', 'Cyan beam'], green: ['#44ff9a', 'Green beam'], amber: ['#ffb321', 'Amber beam'], red: ['#ff4747', 'Red laser'],
    blue: ['#5a8bff', 'Deep blue'], white: ['#e6f1ff', 'Ghost white'], pink: ['#ff5fd2', 'Pink beam'], violet: ['#a06bff', 'Violet beam']
  };

  skin('hologram', 'Hologram', 'light', 'Projected up from a ring on the floor. You can see through it.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, beam = E.beams[env.palette || 'cyan'][0], t = env.still ? 3.3 : env.t, a = list.anchor;
    var bx = vw.cx + a.base[0] * U, top = vw.cy - (a.height + 0.5) * U, cone = c.createLinearGradient(0, vw.cy, 0, top);
    c.fillStyle = '#03060a';
    c.fillRect(0, 0, w, h);
    cone.addColorStop(0, E.rgba(beam, 0.26));
    cone.addColorStop(1, E.rgba(beam, 0));
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(bx - U * 0.55, vw.cy); c.lineTo(bx - U * 1.5, top); c.lineTo(bx + U * 1.5, top); c.lineTo(bx + U * 0.55, vw.cy);
    c.fill();
    c.strokeStyle = beam;
    c.lineWidth = U * 0.014;
    [0.62, 0.86].forEach(function (r) { c.beginPath(); c.ellipse(bx, vw.cy + U * 0.03, U * r, U * r * 0.17, 0, 0, TAU); c.stroke(); });
    lit(c, w, h, list, vw, { see: true, core: '#ffffff', blur: 0.045, alpha: 0.78 + 0.22 * E.hash(Math.floor(t * 22)), tint: function () { return beam; } });

    c.fillStyle = 'rgba(0,0,0,0.38)';
    var pitch = Math.max(3, Math.round(U / 55));
    for (var y = (t * 22) % pitch; y < h; y += pitch) c.fillRect(0, y, w, Math.max(1, pitch / 3));
    c.fillStyle = E.rgba(beam, 0.04);
    c.fillRect(0, h - ((t * 0.22) % 1) * h * 1.2, w, h * 0.14);
    if (!env.still && E.hash(Math.floor(t * 5)) > 0.72) {
      var sy = E.hash(Math.floor(t * 5) + 0.4) * h * 0.8, sh = h * (0.03 + E.hash(Math.floor(t * 5) + 0.9) * 0.07);
      c.drawImage(c.canvas, 0, sy, w, sh, (E.hash(Math.floor(t * 30)) - 0.5) * U * 0.3, sy, w, sh);
    }
  });

  skin('oscilloscope', 'Oscilloscope', 'light', 'One green trace and a tube that takes a moment to forget.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, dark = '#030c06';
    c.fillStyle = env.first || env.still ? dark : 'rgba(3,12,6,0.3)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(70,255,130,0.07)';
    for (var gx = vw.cx % (U * 0.4); gx < w; gx += U * 0.4) c.fillRect(gx, 0, 1, h);
    for (var gy = vw.cy % (U * 0.4); gy < h; gy += U * 0.4) c.fillRect(0, gy, w, 1);
    lit(c, w, h, list, vw, { core: '#e2ffe9', blur: 0.06, tint: function () { return '#4dff86'; } });
  });

  var IRON = (function () {
    var stops = [[0, 0, 8], [44, 14, 132], [176, 24, 150], [242, 84, 40], [255, 196, 30], [255, 255, 228]], lut = [];
    for (var i = 0; i < 256; i++) {
      var f = i / 255 * (stops.length - 1), k = Math.min(stops.length - 2, f | 0), u = f - k;
      lut.push([E.lerp(stops[k][0], stops[k + 1][0], u), E.lerp(stops[k][1], stops[k + 1][1], u), E.lerp(stops[k][2], stops[k + 1][2], u)]);
    }
    return lut;
  })();

  skin('thermal', 'Thermal camera', 'light', 'Warm where it thinks, hottest inside the mouth.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, cell = Math.max(3, Math.round(U / 45)), x = small('px', w, h, cell, cell), a = list.anchor;
    x.fillStyle = '#161616';
    x.fillRect(0, 0, w, h);
    inked(x, list, vw, {
      side: '#6a6a6a', top: '#7c7c7c', body: '#8e8e8e', shade: '#585858', lidskin: '#9a9a9a', mouth: '#f2f2f2', tongue: '#ffffff', teeth: '#b4b4b4',
      hand: '#b0b0b0', white: '#c8c8c8', pupil: '#e2e2e2', glint: '#e2e2e2', ink: '#5e5e5e', blush: '#e8e8e8', tear: '#404040', ground: '#262626'
    }, { line: '#505050', min: cell });
    var soft = E.scratch('px2', x.canvas.width, x.canvas.height, true);
    soft.filter = 'blur(1.4px)';
    soft.drawImage(x.canvas, 0, 0);
    soft.filter = 'none';
    var img = pixels(soft), px = img.data;
    for (var i = 0; i < px.length; i += 4) {
      var heat = IRON[px[i]];
      px[i] = heat[0]; px[i + 1] = heat[1]; px[i + 2] = heat[2]; px[i + 3] = 255;
    }
    soft.putImageData(img, 0, 0);
    c.drawImage(soft.canvas, 0, 0, soft.canvas.width * cell, soft.canvas.height * cell);

    var mx = vw.cx + a.mouth[0] * U, my = vw.cy - a.mouth[1] * U, bar = c.createLinearGradient(0, h * 0.25, 0, h * 0.75);
    c.strokeStyle = c.fillStyle = '#ffffff';
    c.lineWidth = Math.max(1, U * 0.006);
    c.beginPath();
    c.moveTo(mx - U * 0.08, my); c.lineTo(mx + U * 0.08, my); c.moveTo(mx, my - U * 0.08); c.lineTo(mx, my + U * 0.08);
    c.stroke();
    c.font = 'bold ' + Math.round(U * 0.075) + 'px ui-monospace, Menlo, Consolas, monospace';
    c.fillText((36.6 + S.p['mouth.open'] * 1.9 + S.p['fx.shake'] * 2.4).toFixed(1) + '°C', mx + U * 0.11, my - U * 0.06);
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(function (s) { var k = IRON[Math.round((1 - s) * 255)]; bar.addColorStop(s, 'rgb(' + (k[0] | 0) + ',' + (k[1] | 0) + ',' + (k[2] | 0) + ')'); });
    c.fillStyle = bar;
    c.fillRect(vw.cx + U * 1.55, h * 0.25, U * 0.05, h * 0.5);
  });

  // ---- glitch: start from a clean frame, then damage it

  function clean(key, w, h, S, vw, list, bg) {
    var x = E.scratch(key, w, h);
    paper(x, w, h, bg);
    inked(x, list, vw, flat(S), { line: INK, w: 1.1 });
    return x.canvas;
  }

  // the three colour channels of a frame, each put down where it is told
  function split(c, frame, w, h, red, blue) {
    c.fillStyle = '#000000';
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    [['#ff0000', red], ['#00ff00', 0], ['#0000ff', blue]].forEach(function (ch) {
      var x = E.scratch('channel', w, h);
      x.drawImage(frame, 0, 0);
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = ch[0];
      x.fillRect(0, 0, w, h);
      c.drawImage(x.canvas, ch[1], 0);
    });
    c.globalCompositeOperation = 'source-over';
  }

  skin('glitch', 'Signal glitch', 'glitch', 'Colour channels that stop agreeing, a few rows at a time.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, beat = env.still ? 4 : Math.floor(env.t * 7), n = env.still ? 0.85 : E.hash(beat), kick = n > 0.5 ? (n - 0.5) * 2 : 0.06;
    var off = U * (0.008 + 0.07 * kick);
    split(c, clean('frame', w, h, S, vw, list), w, h, -off, off);
    for (var k = 0; k < 6; k++) {
      var y = E.hash(beat + k * 1.3) * h, rows = h * (0.015 + 0.07 * E.hash(beat + k * 2.9));
      c.drawImage(c.canvas, 0, y, w, rows, (E.hash(beat + k * 4.1) - 0.5) * U * 0.9 * kick, y, w, rows);
    }
    if (kick > 0.45) {
      c.globalCompositeOperation = 'difference';
      for (var b = 0; b < 3; b++) {
        c.fillStyle = ['#ff00aa', '#00ffd0', '#ffe600'][b];
        c.fillRect(E.hash(beat + b * 7.7) * w, E.hash(beat + b * 3.3) * h, U * (0.2 + E.hash(beat + b) * 0.8), U * 0.06);
      }
      c.globalCompositeOperation = 'source-over';
    }
  });

  skin('vhs', 'VHS tape', 'glitch', 'Taped over twice. The tracking needs a hand.', function (c, w, h, S, env, vw, list) {
    var U = vw.U, t = env.still ? 7.4 : env.t, line = Math.max(2, Math.round(U / 80));
    split(c, clean('frame', w, h, S, vw, list, '#d8d2c4'), w, h, -U * 0.014, U * 0.014);
    c.fillStyle = 'rgba(40,16,70,0.14)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.13)';
    for (var y = 0; y < h; y += line * 2) c.fillRect(0, y, w, line);
    var band = ((t * 0.19) % 1) * (h + U) - U * 0.5;
    c.drawImage(c.canvas, 0, band, w, U * 0.16, U * 0.12 * Math.sin(t * 9), band, w, U * 0.16);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    for (var k = 0; k < 26; k++) {
      var beat = Math.floor(t * 24) + k * 1.7, strip = k < 14 ? band + E.hash(beat) * U * 0.16 : h - E.hash(beat) * U * 0.09;
      c.fillRect(E.hash(beat + 0.5) * w, strip, U * (0.05 + E.hash(beat + 0.2) * 0.5), line);
    }
    c.font = 'bold ' + Math.round(U * 0.11) + 'px ui-monospace, Menlo, Consolas, monospace';
    c.fillStyle = '#ffffff';
    c.shadowColor = '#3a6bff';
    c.shadowOffsetX = U * 0.008;
    c.fillText('PLAY ▶', vw.cx - U * 1.5, vw.cy - U * 2.25);
    c.textAlign = 'right';
    c.fillText('SP 0:00:' + ('0' + Math.floor(t % 60)).slice(-2), vw.cx + U * 1.5, vw.cy + U * 0.42);
    c.shadowColor = 'transparent';
    c.shadowOffsetX = 0;
  });

  skin('trails', 'Window trails', 'glitch', 'A desktop that stopped repainting: every frame stays where it fell.', function (c, w, h, S, env, vw, list) {
    var white = mono('#ffffff', INK, 'rgba(0,0,0,0.13)'), U = vw.U;
    if (env.first || env.still) paper(c, w, h);
    c.fillStyle = E.rgba(PAPER, 0.022);
    c.fillRect(0, 0, w, h);
    for (var k = env.still ? 5 : 0; k >= 0; k--) {
      inked(c, list, { U: U, cx: vw.cx - k * U * 0.075, cy: vw.cy - k * U * 0.045 }, white, { line: INK, w: 1.15 });
    }
  });
})(window);
