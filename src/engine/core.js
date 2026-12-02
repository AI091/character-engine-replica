(function (root) {
  'use strict';

  var E = root.Engine = { skins: {}, skinOrder: [], cast: {}, castOrder: [], poses: {}, poseOrder: [], kinds: {} };
  var TAU = E.TAU = Math.PI * 2;

  E.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  E.lerp = function (a, b, t) { return a + (b - a) * t; };
  E.hash = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---- paths: every shape is a list of [x, y] in character units, y up

  E.arc = function (cx, cy, rx, ry, a0, a1, n) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return out;
  };

  E.oval = function (cx, cy, rx, ry, n) {
    var out = E.arc(cx, cy, rx, ry, 0, TAU, n || 28);
    out.pop();
    return out;
  };

  // k = 2 is an ellipse, higher k squares the corners off
  E.squircle = function (cx, cy, rx, ry, k, n) {
    var out = [], e = 2 / k;
    n = n || 40;
    for (var i = 0; i < n; i++) {
      var a = TAU * i / n, c = Math.cos(a), s = Math.sin(a);
      out.push([cx + rx * Math.sign(c) * Math.pow(Math.abs(c), e), cy + ry * Math.sign(s) * Math.pow(Math.abs(s), e)]);
    }
    return out;
  };

  E.quad = function (a, b, c, n) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]);
    }
    return out;
  };

  E.line = function (a, b, n) {
    var out = [];
    for (var i = 0; i <= n; i++) out.push([E.lerp(a[0], b[0], i / n), E.lerp(a[1], b[1], i / n)]);
    return out;
  };

  // a finger: both ends round
  E.pill = function (x0, y0, x1, y1, r) {
    var a = Math.atan2(y1 - y0, x1 - x0), h = Math.PI / 2;
    return E.arc(x1, y1, r, r, a + h, a - h, 8).concat(E.arc(x0, y0, r, r, a - h, a - 3 * h, 8));
  };

  // a centre line thickened into a closed shape; width(u) is the full thickness at u in 0..1
  E.band = function (pts, width) {
    var left = [], right = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, w = width(i / (n - 1)) / 2;
      left.push([pts[i][0] - dy / len * w, pts[i][1] + dx / len * w]);
      right.push([pts[i][0] + dy / len * w, pts[i][1] - dx / len * w]);
    }
    return left.concat(right.reverse());
  };

  // long straight runs get extra points, so a wobbly line has something to wobble
  E.dense = function (pts, closed, max) {
    var out = [], n = pts.length, m = closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var a = pts[i], b = pts[(i + 1) % n], k = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / max);
      out.push(a);
      for (var j = 1; j <= k; j++) out.push([E.lerp(a[0], b[0], j / (k + 1)), E.lerp(a[1], b[1], j / (k + 1))]);
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  };

  E.hull = function (pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), lo = [], up = [], i;
    function turn(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    for (i = 0; i < p.length; i++) {
      while (lo.length > 1 && turn(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop();
      lo.push(p[i]);
    }
    for (i = p.length - 1; i >= 0; i--) {
      while (up.length > 1 && turn(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop();
      up.push(p[i]);
    }
    lo.pop(); up.pop();
    return lo.concat(up);
  };

  // ---- colour

  E.rgb = function (hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  E.mix = function (a, b, t) {
    var x = E.rgb(a), y = E.rgb(b);
    return '#' + ((1 << 24) + (Math.round(E.lerp(x[0], y[0], t)) << 16) + (Math.round(E.lerp(x[1], y[1], t)) << 8) + Math.round(E.lerp(x[2], y[2], t))).toString(16).slice(1);
  };
  E.rgba = function (hex, a) { var c = E.rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };

  // ---- poses: a pose is one part per slot. An attitude fills every slot, a part replaces one.
  // A character pack supplies E.partKinds as [kind, label, the part a slot starts on]

  E.slots = function () {
    var slots = { extra: {} };
    E.partKinds.forEach(function (kind) { slots[kind[0]] = kind[2]; });
    return slots;
  };

  E.take = function (slots, name) {
    var pose = E.poses[name];
    if (!pose) throw new Error('no pose called ' + name);
    if (pose.kind !== 'feel') { slots[pose.kind] = name; return slots; }
    pose.parts.forEach(function (part) { slots[E.poses[part].kind] = part; });
    slots.extra = pose.set;
    return slots;
  };

  E.resolve = function (slots) {
    var out = Object.assign({}, E.neutral);
    E.partKinds.forEach(function (kind) { Object.assign(out, E.poses[slots[kind[0]]].set); });
    return Object.assign(out, slots.extra);
  };

  E.designOf = function (who) {
    var d = {};
    E.design.forEach(function (row) { d[row[0]] = row[5]; });
    return Object.assign(d, E.cast[who].d);
  };

  // everything a skin needs to draw one frame of one character
  E.stateOf = function (who, d, p, t) {
    var cast = E.cast[who];
    return { who: who, kind: cast.kind, color: cast.color, d: d, p: p, t: t };
  };

  // a frozen frame of a character in a pose, for thumbnails and sheets
  E.still = function (who, pose, t) {
    return E.stateOf(who, E.designOf(who), E.resolve(E.take(E.slots(), pose)), t || 0);
  };

  // ---- springs: a channel is { x, v }

  E.spring = function (ch, target, dt, k, c) {
    var steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (var i = 0; i < steps; i++) {
      ch.v += (-k * (ch.x - target) - c * ch.v) * h;
      ch.x += ch.v * h;
    }
  };

  // ---- canvases the skins borrow for their in-between passes

  var pool = {};
  E.scratch = function (key, w, h, read) {
    var cv = pool[key] || (pool[key] = document.createElement('canvas'));
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var x = cv.getContext('2d', { willReadFrequently: !!read });
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
    x.shadowBlur = 0; x.shadowColor = 'transparent';
    return x;
  };

  // where the character stands in a canvas: U is pixels per unit, (cx, cy) is the spot on the ground
  E.view = function (w, h, env) {
    var room = w * (env.room == null ? 1 : env.room);
    var U = Math.min(room / 3.5, h / 3.3) * (env.zoom || 1);
    return { U: U, cx: room * 0.5 + (env.left || 0) * w, cy: h * (env.ground || 0.79), W: w, H: h };
  };
})(window);
