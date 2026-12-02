(function (root) {
  'use strict';
  var E = root.Engine;

  // ---- the actor: every design value and pose channel is a spring chasing a target

  function Actor(who) {
    var d = E.designOf(who), p = E.resolve(E.slots()), k;
    this.who = who;
    this.slots = E.slots();
    this.d = {};
    this.p = {};
    this.shape = {};
    this.t = 0;
    this.blinkAt = 1.5;
    this.look = { x: 0, y: 0 };
    this.gaze = { x: 0, y: 0 };
    for (k in d) this.d[k] = { x: d[k], v: 0, to: d[k] };
    for (k in p) {
      if (typeof p[k] === 'number') this.p[k] = { x: p[k], v: 0, to: p[k] };
      else this.shape[k] = p[k];
    }
  }

  Actor.prototype.cast = function (who) {
    var d = E.designOf(who);
    this.who = who;
    for (var k in d) this.d[k].to = d[k];
  };

  Actor.prototype.set = function (key, value) { this.d[key].to = value; };

  Actor.prototype.pose = function (name) {
    var p = E.resolve(E.take(this.slots, name));
    for (var k in p) {
      if (typeof p[k] === 'number') this.p[k].to = p[k];
      else this.shape[k] = p[k];
    }
  };

  Actor.prototype.snap = function () {
    var k;
    for (k in this.d) { this.d[k].x = this.d[k].to; this.d[k].v = 0; }
    for (k in this.p) { this.p[k].x = this.p[k].to; this.p[k].v = 0; }
    this.gaze.x = this.look.x;
    this.gaze.y = this.look.y;
  };

  Actor.prototype.pop = function () {
    this.p['body.stretch'].x = 0.3;
    this.p['body.y'].x = 0.5;
  };

  Actor.prototype.step = function (dt) {
    var k, e = this.d['motion.energy'].x, ease = Math.min(1, dt * 12);
    this.t += dt;
    for (k in this.d) E.spring(this.d[k], this.d[k].to, dt, 150, 16);
    for (k in this.p) E.spring(this.p[k], this.p[k].to, dt, 320, 24);
    var dart = Math.floor(this.t * 0.7 * e);
    this.gaze.x += (this.look.x + (E.hash(dart) - 0.5) * 0.22 - this.gaze.x) * ease;
    this.gaze.y += (this.look.y + (E.hash(dart + 0.5) - 0.5) * 0.14 - this.gaze.y) * ease;
  };

  // the pose plus everything that happens when nothing is happening
  Actor.prototype.state = function () {
    var d = {}, p = {}, k, t = this.t;
    for (k in this.d) d[k] = this.d[k].x;
    for (k in this.p) p[k] = this.p[k].x;
    for (k in this.shape) p[k] = this.shape[k];

    var e = d['motion.energy'], hop = Math.abs(Math.sin(t * 6.5)) * p['fx.bounce'], blink = t - this.blinkAt;
    p['body.stretch'] += Math.sin(t * 1.7 * e) * 0.012 + hop * 0.04;
    p['body.lean'] += Math.sin(t * 0.9 * e) * 0.008 * e;
    p['body.y'] += hop * 0.09;
    p['body.x'] += Math.sin(t * 52) * 0.012 * p['fx.shake'];
    p['handL.y'] += Math.sin(t * 1.3 * e) * 0.012 + Math.sin(t * 43) * 0.01 * p['fx.shake'];
    p['handR.y'] += Math.sin(t * 1.3 * e + 1.7) * 0.012 + Math.sin(t * 39) * 0.01 * p['fx.shake'];
    p['handR.rot'] += Math.sin(t * 10) * 16 * p['fx.wave'];
    p['eyes.x'] += this.gaze.x;
    p['eyes.y'] += this.gaze.y;
    if (blink > 0.16) this.blinkAt = t + (1.6 + E.hash(t) * 3.4) / e;
    else if (blink >= 0) p['eyes.open'] *= Math.abs(blink / 0.08 - 1);

    return E.stateOf(this.who, d, p, t);
  };

  E.Actor = Actor;

  // ---- the stage: one canvas, one actor, one skin; or a sheet of stills

  // detail: how much of the full resolution each style gets. A style that cannot hold the frame rate is stepped down
  var Stage = E.Stage = { style: 'pencil', palette: 'cyan', room: 1, roomTo: 1, sheet: null, fresh: true, detail: {}, cost: 0 };

  Stage.mount = function (canvas) {
    Stage.canvas = canvas;
    Stage.ctx = canvas.getContext('2d');
    Stage.actor = new Actor(E.castOrder[0]);
    Stage.resize();
  };

  function fit() {
    var box = Stage.canvas.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1) * (Stage.sheet ? 1 : Stage.detail[Stage.style] || 1);
    var w = Math.max(2, Math.round(box.width * dpr)), h = Math.max(2, Math.round(box.height * dpr));
    if (w === Stage.canvas.width && h === Stage.canvas.height) return;
    Stage.canvas.width = w;
    Stage.canvas.height = h;
    Stage.fresh = true;
    Stage.cost = 0;
  }

  Stage.resize = function () {
    fit();
    if (Stage.sheet) Stage.sheet.cells.forEach(function (cell) { cell.canvas = null; });
  };

  Stage.skin = function (name, palette) {
    if (!E.skins[name]) throw new Error('no style called ' + name);
    Stage.style = name;
    if (palette) Stage.palette = palette;
    Stage.fresh = true;
    Stage.cost = 0;
    fit();
  };

  var INKS = ['#2b2b2e', '#2b2b2e', '#3d55c4', '#c9453a'];

  // a sheet is n by n stills. 'styles' varies everything, 'faces' is one character through every attitude
  Stage.deal = function (kind, grid, seed) {
    var feels = E.poseOrder.filter(function (n) { return E.poses[n].kind === 'feel'; }), beams = Object.keys(E.beams), cells = [];
    for (var i = 0; i < grid * grid; i++) {
      var pick = i * 7 + seed * 13;
      cells.push(kind === 'faces'
        ? { who: Stage.actor.who, style: 'pencil', pose: feels[(i + seed * 5) % feels.length], ink: INKS[Math.floor(E.hash(pick) * INKS.length)] }
        : { who: E.castOrder[(i + seed) % E.castOrder.length], style: E.skinOrder[(i * 5 + seed * 3) % E.skinOrder.length], pose: feels[pick % feels.length], palette: beams[pick % beams.length] });
    }
    Stage.sheet = { grid: grid, cells: cells };
    fit();
  };

  Stage.close = function () { Stage.sheet = null; Stage.fresh = true; fit(); };

  function drawSheet(c, w, h, now) {
    var sheet = Stage.sheet, n = sheet.grid, room = w * Stage.room, size = Math.floor(Math.min(room * 0.96 / n, h * 0.86 / n));
    var x0 = (room - size * n) / 2, y0 = (h * 0.93 - size * n) / 2, started = performance.now();
    c.fillStyle = E.paper;
    c.fillRect(0, 0, w, h);
    sheet.cells.forEach(function (cell, i) {
      if (!cell.canvas && performance.now() - started < 9) {
        cell.canvas = document.createElement('canvas');
        cell.canvas.width = cell.canvas.height = size;
        E.render(cell.canvas.getContext('2d'), size, size, E.still(cell.who, cell.pose, 2 + i), cell.style, { still: true, t: 2 + i, lite: n > 3, ink: cell.ink, palette: cell.palette, zoom: 1.15, ground: 0.84 });
        if (cell.at == null) cell.at = now;
      }
      if (!cell.canvas) return;
      var age = Math.min(1, (now - cell.at) / 0.22), s = size * (0.7 + 0.3 * (1 - Math.pow(1 - age, 3)));
      c.globalAlpha = age;
      c.drawImage(cell.canvas, x0 + (i % n + 0.5) * size - s / 2, y0 + (Math.floor(i / n) + 0.5) * size - s / 2, s, s);
    });
    c.globalAlpha = 1;
  }

  Stage.frame = function (dt) {
    var c = Stage.ctx, w = Stage.canvas.width, h = Stage.canvas.height, actor = Stage.actor;
    actor.step(dt);
    Stage.room += (Stage.roomTo - Stage.room) * Math.min(1, dt * 10);
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (Stage.sheet) return drawSheet(c, w, h, actor.t);
    var started = performance.now(), detail = Stage.detail[Stage.style] || 1;
    E.render(c, w, h, actor.state(), Stage.style, { t: actor.t, first: Stage.fresh, room: Stage.room, palette: Stage.palette });
    Stage.fresh = false;
    Stage.cost = Stage.cost * 0.9 + (performance.now() - started) * 0.1;
    if (Stage.cost > 22 && detail > 0.5) {
      Stage.detail[Stage.style] = detail - 0.25;
      fit();
    }
  };

  E.thumb = function (canvas, S, style, env) {
    E.render(canvas.getContext('2d'), canvas.width, canvas.height, S, style, Object.assign({ still: true, t: 2, lite: true, ground: 0.8 }, env));
  };
})(window);
