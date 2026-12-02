(function (root) {
  'use strict';
  var E = root.Engine;

  // ---- face parts every character shares. `map` puts points drawn on the face onto the stage

  // o: { s, x, y, rx, ry, k, open, tilt, squint, lookX, lookY, pupil, travelX, travelY, lashes }
  // s is the side (-1 left, 1 right); open runs 0 shut to 1
  E.eye = function (add, map, o) {
    var s = o.s, x = o.x, y = o.y, rx = o.rx, ry = o.ry, q = o.open, pr = o.pupil;
    function inner(dx) { return -s * dx / rx; }

    if (q < 0.1) {
      var arch = o.squint > 0.25 ? ry * 0.5 : -ry * 0.36, y0 = y - ry * 0.1;
      add(map(E.quad([x - rx, y0 - o.tilt * inner(-rx) * ry * 0.4], [x, y0 + arch * 2], [x + rx, y0 - o.tilt * inner(rx) * ry * 0.4], 10)), { line: 1.1, tag: 'eye' });
      return;
    }

    var white = map(E.squircle(x, y, rx, ry, o.k, 28));
    var px = x + o.lookX * o.travelX, py = y - ry * (1 - q) * 0.35 + o.lookY * o.travelY;
    add(white, { closed: true, fill: 'white', line: 0.7, tag: 'eye' });
    add(map(E.oval(px, py, pr, pr, 18)), { closed: true, fill: 'pupil', clip: white, tag: 'eye' });
    add(map(E.oval(px + pr * 0.34, py + pr * 0.36, pr * 0.3, pr * 0.3, 10)), { closed: true, fill: 'glint', clip: white, tag: 'eye' });

    if (q < 0.985 || Math.abs(o.tilt) > 0.03) {
      var lid = [];
      for (var i = 0; i <= 8; i++) {
        var dx = E.lerp(-1.3, 1.3, i / 8) * rx;
        lid.push([x + dx, y - ry + 2 * ry * q - o.tilt * inner(dx) * ry * 0.55]);
      }
      add(map(lid.concat([[x + 1.3 * rx, y + 2 * ry], [x - 1.3 * rx, y + 2 * ry]])), { closed: true, fill: 'lidskin', clip: white, tag: 'eye' });
      add(map(lid), { line: 1.1, clip: white, tag: 'eye' });
    }
    if (o.squint > 0.05) {
      var low = [];
      for (var j = 0; j <= 8; j++) {
        var lx = E.lerp(-1.3, 1.3, j / 8);
        low.push([x + lx * rx, y - ry + o.squint * ry * 0.9 + (1 - lx * lx) * ry * 0.22]);
      }
      add(map(low.concat([[x + 1.3 * rx, y - 2 * ry], [x - 1.3 * rx, y - 2 * ry]])), { closed: true, fill: 'lidskin', clip: white, tag: 'eye' });
      add(map(low), { line: 0.7, clip: white, tag: 'eye' });
    }
    for (var n = 0; n < Math.round(o.lashes) && q > 0.3; n++) {
      var a = (s > 0 ? 58 - n * 24 : 122 + n * 24) * Math.PI / 180, lash = [x + rx * Math.cos(a), y + ry * (2 * q - 1) + ry * 0.1];
      add(map([lash, [lash[0] + Math.cos(a) * rx * 0.55, lash[1] + Math.sin(a) * rx * 0.55]]), { line: 0.6, tag: 'eye' });
    }
  };

  // o: { s, x, y, len, thick, ang, curve }: ang lowers the inner end, curve arches the middle
  E.brow = function (add, map, o) {
    var spine = [];
    for (var b = 0; b <= 6; b++) {
      var u = b / 3 - 1;
      spine.push([o.x - o.s * u * o.len, o.y - o.ang * u * o.len * 0.6 + o.curve * (1 - u * u) * o.len * 0.3]);
    }
    add(map(E.band(spine, function (t) { return o.thick * (0.62 + 0.38 * t); })), { closed: true, fill: 'ink', line: 0.35, tag: 'brow' });
  };

  // o: { s, x, y, rx, ry, blush, tears, floor, t }: the cheek under one eye, and what runs down it
  E.cheek = function (add, map, o) {
    if (o.blush > 0.03) {
      add(map(E.oval(o.x + o.s * o.rx, o.y - o.ry - 0.07, o.rx * 0.85, o.rx * 0.42, 14)), { closed: true, fill: 'blush', alpha: E.clamp(o.blush, 0, 1) * 0.5, tag: 'blush' });
    }
    for (var k = 0; k < 2 && o.tears > 0.03; k++) {
      var fall = (o.t * 0.8 + k * 0.5 + (o.s > 0 ? 0.25 : 0)) % 1;
      add(map(E.oval(o.x + o.s * o.rx * 0.35, E.lerp(o.y - o.ry - 0.03, o.floor, fall), 0.026, 0.04, 10)), { closed: true, fill: 'tear', line: 0.5, alpha: E.clamp(o.tears, 0, 1), tag: 'tear' });
    }
  };

  // ---- build: a state in, a display list out. The character's kind draws; skins decide what every item looks like

  E.build = function (S) {
    var d = S.d, p = S.p, out = [], st = p['body.stretch'], sx = 1 / Math.sqrt(st), tall = d['body.h'];
    var lean = (d['rest.lean'] || 0) + p['body.lean'], bend = (d['rest.bend'] || 0) + p['body.bend'];
    var cl = Math.cos(lean), sl = Math.sin(lean), ox = p['body.x'], oy = p['body.y'];

    function add(pts, o) { o.pts = E.dense(pts, o.closed, 0.09); out.push(o); return o; }
    function warp(q) {
      var u = q[1] / tall, x = q[0] * sx + bend * u * u * tall, y = q[1] * st;
      return [ox + x * cl + y * sl, oy - x * sl + y * cl];
    }

    var ground = add([[0, 0], [1, 0], [0, 1]], { closed: true, fill: 'ground', tag: 'ground' });
    var body = E.kinds[S.kind](S, add, warp, { ox: ox, oy: oy, lean: lean, stretch: st });
    var reach = body.shadow / (1 + oy * 1.4);
    ground.pts = E.oval(ox, -0.03, reach, reach * 0.16, 24);
    ground.g = { x: ox, y: -0.03, rx: reach, ry: reach * 0.16 };
    out.anchor = { mouth: body.mouth, base: [ox, 0], height: body.height, width: body.width };
    return out;
  };
})(window);
