(function (root) {
  'use strict';
  var E = root.Engine, Q = Math.PI / 2;

  // ---- the cast: one rig, different numbers. Only what differs from the defaults in rig.js is listed

  function cast(name, label, about, color, d) {
    E.cast[name] = { name: name, kind: 'box', label: label, about: about, color: color, d: d };
    E.castOrder.push(name);
  }

  cast('kip', 'Kip', 'The regular. Sells anything, means most of it.', '#ffc93c', {});
  cast('boss', 'Boss', 'Width and depth; the heaviest brows, set lowest.', '#e5533d', { 'body.w': 1.5, 'body.h': 1.12, 'body.d': 0.85, 'body.taper': 0.12, 'eyes.size': 0.085, 'eyes.tall': 1.1, 'eyes.lid': 0.4, 'brows.thick': 0.12, 'brows.len': 0.26, 'brows.gap': 0.035, 'mouth.y': 0.38, 'mouth.gape': 0.3, 'hands.size': 0.29, 'motion.energy': 0.7 });
  cast('kid', 'Kid', 'Half the size, twice the eyes, cannot stand still.', '#7ddc9c', { 'body.w': 0.86, 'body.h': 0.86, 'body.d': 0.5, 'body.corner': 0.55, 'body.taper': 0, 'eyes.size': 0.15, 'eyes.tall': 1.25, 'eyes.apart': 0.24, 'eyes.y': 0.68, 'eyes.shape': 0.25, 'eyes.pupil': 0.85, 'eyes.lid': 0.05, 'brows.thick': 0.035, 'brows.len': 0.12, 'brows.gap': 0.1, 'mouth.y': 0.34, 'hands.size': 0.17, 'hands.out': 0.3, 'motion.energy': 1.8 });
  cast('elder', 'Tall thin elder', 'All height. Moves late and looks down at it.', '#9fb4c7', { 'body.w': 0.62, 'body.h': 2.0, 'body.d': 0.4, 'body.taper': -0.06, 'body.corner': 0.4, 'rest.bend': 0.07, 'rest.lean': -0.03, 'eyes.size': 0.075, 'eyes.tall': 1.3, 'eyes.y': 0.8, 'eyes.lid': 0.45, 'brows.thick': 0.05, 'brows.len': 0.13, 'brows.gap': 0.07, 'mouth.y': 0.6, 'mouth.gape': 0.12, 'hands.size': 0.17, 'motion.energy': 0.55 });
  cast('clerk', 'Nervous clerk', 'Narrow, upright, brows already up.', '#b9a7f0', { 'body.w': 0.82, 'body.h': 1.5, 'body.d': 0.5, 'body.taper': -0.1, 'body.corner': 0.2, 'eyes.size': 0.11, 'eyes.tall': 1.2, 'eyes.apart': 0.22, 'eyes.y': 0.76, 'eyes.pupil': 0.45, 'eyes.lid': 0, 'brows.thick': 0.04, 'brows.gap': 0.17, 'mouth.y': 0.5, 'mouth.gape': 0.14, 'hands.size': 0.18, 'motion.energy': 1.5 });
  cast('gran', 'Grandmother', 'Round corners, lashes, hands kept close.', '#f5a6c0', { 'body.w': 1.2, 'body.h': 1.05, 'body.d': 0.7, 'body.corner': 0.7, 'body.taper': -0.1, 'rest.bend': -0.04, 'eyes.size': 0.095, 'eyes.tall': 1.15, 'eyes.shape': 0.2, 'eyes.lid': 0.35, 'eyes.lashes': 3, 'brows.thick': 0.03, 'brows.len': 0.15, 'brows.gap': 0.13, 'mouth.y': 0.42, 'mouth.gape': 0.14, 'hands.size': 0.19, 'hands.out': 0.24, 'motion.energy': 0.7 });
  cast('teen', 'Teenager', 'Leans on nothing, half lids, big hands.', '#5fb0ff', { 'body.w': 0.9, 'body.h': 1.6, 'body.d': 0.5, 'body.taper': 0.14, 'rest.lean': 0.07, 'rest.bend': -0.1, 'eyes.size': 0.1, 'eyes.tall': 1.2, 'eyes.y': 0.77, 'eyes.lid': 0.5, 'brows.thick': 0.085, 'brows.len': 0.18, 'brows.gap': 0.05, 'mouth.y': 0.52, 'hands.size': 0.26, 'motion.energy': 0.85 });

  // ---- the box: two blocks that share a seam. The top one lifts off it to open the mouth

  E.kinds.box = function (S, add, warp, frame) {
    var d = S.d, p = S.p, w = d['body.w'], h = d['body.h'], hw = w / 2, zf = d['body.d'] / 2, zb = -zf;
    var yaw = d['view.yaw'] + p['body.twist'], pitch = d['view.pitch'] + p['body.nod'];
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var r = d['body.corner'] * Math.min(w, h * 0.92) / 2;
    var seam = E.clamp(d['mouth.y'] * h, r + 0.04, h - r - 0.04);
    var gap = Math.max(0, p['mouth.open']) * d['mouth.gape'] * h, top = h + gap;
    var smile = p['mouth.smile'], amp = d['mouth.curve'] * h, skew = p['mouth.skew'];
    var side = sy >= 0 ? -1 : 1;

    function proj(x, y, z) {
      var k = 1 + d['body.taper'] * (y / top - 0.5);
      var xr = x * k * cy + z * sy, zr = -x * k * sy + z * cy;
      var yr = y * cp - zr * sp, s = 1 + d['view.persp'] * (y * sp + zr * cp - h * 0.5 * sp);
      return warp([xr * s, (yr - h * 0.5) * s + h * 0.5]);
    }
    function at(pts, z) { return pts.map(function (q) { return proj(q[0], q[1], z); }); }

    function lower(x) { var u = x / hw; return seam + smile * amp * (u * u - 0.4) + skew * amp * 0.6 * u; }
    function upper(x) { var u = x / hw; return lower(x) + gap * (1 - 0.5 * Math.min(1, Math.abs(smile)) * u * u); }
    function along(fn, from, to, lift) {
      var out = [];
      for (var i = 0; i <= 12; i++) { var x = E.lerp(from, to, i / 12); out.push([x, fn(x) + (lift || 0)]); }
      return out;
    }

    var lowerFace = along(lower, hw, -hw).concat(E.arc(-hw + r, r, r, r, 2 * Q, 3 * Q, 6), E.arc(hw - r, r, r, r, 3 * Q, 4 * Q, 6));
    var upperFace = along(upper, -hw, hw).concat(E.arc(hw - r, top - r, r, r, 0, Q, 6), E.arc(-hw + r, top - r, r, r, Q, 2 * Q, 6));
    var opening = along(lower, -hw, hw).concat(along(upper, hw, -hw));

    function block(face) { return E.hull(at(face, zf).concat(at(face, zb))); }
    function strip(face, keep) { var pts = face.filter(keep); return E.hull(at(pts, zf).concat(at(pts, zb))); }
    function onSide(q) { return q[0] * side > hw - r * 0.4 - 1e-6; }
    function onTop(q) { return q[1] > top - r * 0.4 - 1e-6; }

    var lowerBlock = block(lowerFace), upperBlock = block(upperFace);
    add(lowerBlock, { closed: true, fill: 'side', tag: 'body' });
    add(strip(lowerFace, onSide), { closed: true, fill: 'shade', tag: 'shade' });
    add(lowerBlock, { closed: true, line: 1, tag: 'body' });
    add(upperBlock, { closed: true, fill: 'side', tag: 'body' });
    add(strip(upperFace, onTop), { closed: true, fill: 'top', tag: 'top' });
    add(strip(upperFace, onSide), { closed: true, fill: 'shade', tag: 'shade' });
    add(upperBlock, { closed: true, line: 1, tag: 'body' });

    if (gap > 0.004) {
      var hole = at(opening, zf), teeth = Math.min(gap * 0.42, 0.1 * h) * Math.min(1, p['mouth.teeth']);
      add(E.hull(hole.concat(at(opening, zb))), { closed: true, fill: 'mouth', line: 1, tag: 'mouth' });
      if (p['mouth.tongue'] > 0.05) {
        add(at(E.oval(0.04 * w, lower(0) + gap * 0.16, w * 0.22, gap * 0.34), zf), { closed: true, fill: 'tongue', line: 0.5, clip: hole, tag: 'mouth' });
      }
      if (teeth > 0.004) {
        var rows = p['mouth.teeth'] > 1.5 ? [[upper, -1], [lower, 1]] : [[upper, -1]];
        if (rows.length > 1) teeth = gap * 0.5;
        rows.forEach(function (row) {
          add(at(along(row[0], -hw * 0.94, hw * 0.94).concat(along(row[0], hw * 0.94, -hw * 0.94, row[1] * teeth)), zf), { closed: true, fill: 'teeth', line: 0.5, clip: hole, tag: 'mouth' });
          for (var i = 1; i < 8; i++) {
            var x = E.lerp(-hw, hw, i / 8) * 0.94;
            add(at([[x, row[0](x)], [x, row[0](x) + row[1] * teeth]], zf), { line: 0.4, clip: hole, tag: 'mouth' });
          }
        });
      }
    } else {
      add([proj(side * hw, lower(side * hw), zf), proj(side * hw, lower(side * hw), zb)], { line: 0.8, tag: 'body' });
    }

    add(at(lowerFace, zf), { closed: true, fill: 'body', line: 1, tag: 'body' });
    add(at(upperFace, zf), { closed: true, fill: 'body', line: 1, tag: 'body' });

    var eyeY = d['eyes.y'] * h + gap;
    [
      [[0, -0.14, zf], [0, top + 0.18, zf]], [[-hw - 0.16, eyeY, zf], [hw + 0.16, eyeY, zf]],
      [[-hw - 0.18, top, zf], [hw + 0.18, top, zf]], [[-hw - 0.14, 0, zf], [hw + 0.14, 0, zf]],
      [[-hw, -0.14, zf], [-hw, top + 0.16, zf]], [[hw, -0.14, zf], [hw, top + 0.16, zf]],
      [[-hw, top, zf + 0.12], [-hw, top, zb - 0.24]], [[hw, top, zf + 0.12], [hw, top, zb - 0.24]],
      [[side * hw, 0, zf + 0.12], [side * hw, 0, zb - 0.2]]
    ].forEach(function (l) { add([proj.apply(null, l[0]), proj.apply(null, l[1])], { line: 0.3, tag: 'constr' }); });

    for (var i = 1; i < 4; i++) {
      var gx = E.lerp(-hw, hw, i / 4), gy = top * i / 4;
      add([proj(gx, 0, zf), proj(gx, top, zf)], { line: 0.3, tag: 'wire' });
      add([proj(-hw, gy, zf), proj(hw, gy, zf)], { line: 0.3, tag: 'wire' });
      add([proj(gx, top, zf), proj(gx, top, zb)], { line: 0.3, tag: 'wire' });
      add([proj(side * hw, gy, zf), proj(side * hw, gy, zb)], { line: 0.3, tag: 'wire' });
    }

    function face(pts) { return pts.map(function (q) { return proj(q[0], q[1] > seam ? q[1] + gap : q[1], zf); }); }
    var ey = d['eyes.y'] * h, wide = E.clamp((p['eyes.open'] - 1) / 0.25, 0, 1);

    [-1, 1].forEach(function (s) {
      var rx = d['eyes.size'] * (1 + wide * 0.12), ry = rx * d['eyes.tall'], ex = s * d['eyes.apart'] * w, pr = rx * 0.78 * d['eyes.pupil'] * p['eyes.pupil'];
      var open = Math.min(1, p['eyes.open']) * (s > 0 ? 1 - p['eyes.wink'] : 1);
      E.eye(add, face, {
        s: s, x: ex, y: ey, rx: rx, ry: ry, k: 2 + 3 * d['eyes.shape'], open: open * (1 - d['eyes.lid'] * (1 - wide)), tilt: p['eyes.lid'], squint: p['eyes.squint'],
        lookX: E.clamp(p['eyes.x'], -1, 1), lookY: E.clamp(p['eyes.y'], -1, 1), pupil: pr, travelX: rx - pr * 0.55, travelY: (ry - pr * 0.55) * 0.8, lashes: d['eyes.lashes']
      });
      E.brow(add, face, { s: s, x: ex, y: ey + ry + d['brows.gap'] + p['brow.y'] * 0.07 + p['brow.skew'] * s * 0.06, len: d['brows.len'], thick: d['brows.thick'], ang: p['brow.ang'], curve: p['brow.curve'] });
      E.cheek(add, face, { s: s, x: ex, y: ey, rx: rx, ry: ry, blush: p['fx.blush'], tears: p['fx.tears'], floor: 0.12 * h, t: S.t });
    });

    gloves(S, add, frame, hw);

    return { mouth: proj(0, seam, zf), height: top, width: w, shadow: (hw * Math.abs(cy) + zf * Math.abs(sy)) * 1.1 };
  };

  // ---- hands: fingers are [x, angle, length] from the little finger in; thumb is [x, y, angle, length, over the palm]

  var HAND = {
    relaxed: { f: [[-0.33, -4, 0.32], [-0.11, -1, 0.38], [0.11, 1, 0.37], [0.33, 4, 0.31]], t: [0.40, 0.06, 24, 0.30, 0] },
    open:    { f: [[-0.36, -26, 0.58], [-0.12, -9, 0.76], [0.12, 8, 0.72], [0.36, 25, 0.58]], t: [0.42, -0.10, 68, 0.56, 0] },
    flat:    { f: [[-0.36, -5, 0.60], [-0.12, -2, 0.76], [0.12, 2, 0.72], [0.36, 5, 0.60]], t: [0.42, -0.06, 40, 0.48, 0] },
    fist:    { f: [[-0.36, 0, 0.13], [-0.12, 0, 0.17], [0.12, 0, 0.17], [0.36, 0, 0.13]], t: [0.44, -0.02, -62, 0.50, 1] },
    point:   { f: [[-0.36, 0, 0.13], [-0.12, 0, 0.17], [0.12, 0, 0.17], [0.36, 3, 0.92]], t: [0.44, -0.02, -62, 0.50, 1] },
    peace:   { f: [[-0.36, 0, 0.13], [-0.12, 0, 0.17], [0.12, -11, 0.86], [0.36, 12, 0.84]], t: [0.44, -0.02, -62, 0.50, 1] },
    thumb:   { f: [[-0.36, 0, 0.11], [-0.12, 0, 0.14], [0.12, 0, 0.14], [0.36, 0, 0.11]], t: [0.34, 0.22, 4, 0.66, 0] }
  };

  var handCache = {};
  function handShapes(shape) {
    if (handCache[shape]) return handCache[shape];
    var H = HAND[shape], t = H.t, polys = [];
    function finger(x, y, deg, len, rad) { var a = deg * Math.PI / 180; return E.pill(x, y, x + Math.sin(a) * len, y + Math.cos(a) * len, rad); }
    if (!t[4]) polys.push(finger(t[0], t[1], t[2], t[3], 0.135));
    H.f.forEach(function (f) { polys.push(finger(f[0], 0.26, f[1], f[2], 0.115)); });
    polys.push(E.squircle(0, 0, 0.5, 0.44, 3.2, 28));
    if (t[4]) polys.push(finger(t[0], t[1], t[2], t[3], 0.135));
    return (handCache[shape] = polys);
  }

  // frame: where the body ended up, so the hands can follow it part of the way
  function gloves(S, add, frame, hw) {
    var d = S.d, p = S.p, h = d['body.h'];
    [-1, 1].forEach(function (s) {
      var key = s < 0 ? 'handL' : 'handR', size = d['hands.size'], turn = p[key + '.rot'] * -s * Math.PI / 180;
      var cr = Math.cos(turn), sr = Math.sin(turn), mirror = -s;
      var hx = frame.ox * 0.85 + s * p[key + '.x'] * (hw + d['hands.out']) + frame.lean * p[key + '.y'] * h * 0.7;
      var hy = frame.oy * 0.7 + p[key + '.y'] * h * E.lerp(1, frame.stretch, 0.6);
      add(E.oval(hx, hy, size * 1.15, size * 1.15, 20), { closed: true, line: 0.3, tag: 'constr' });
      handShapes(p[key + '.shape']).forEach(function (poly) {
        add(poly.map(function (q) {
          var x = q[0] * mirror * size, y = q[1] * size;
          return [hx + x * cr - y * sr, hy + x * sr + y * cr];
        }), { closed: true, fill: 'hand', line: 0.8, tag: 'hand' });
      });
    });
  }
})(window);
