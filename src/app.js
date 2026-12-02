(function (root) {
  'use strict';
  var E = root.Engine, Stage = E.Stage, BEAT = 0.5;
  function $(sel) { return document.querySelector(sel); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  // ---- the two code panes: the score on top, the engine file the current line reaches into below

  var TOKEN = /(\/\/.*$)|('(?:[^'\\]|\\.)*')|\b(\d+\.?\d*)\b/g;
  function paint(line) {
    return line.replace(/[&<>]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]; })
      .replace(TOKEN, function (m, note, text) { return '<span class="' + (note ? 'c' : text ? 's' : 'n') + '">' + m + '</span>'; });
  }

  var sources = {};
  function source(file) {
    return sources[file] || (sources[file] = document.querySelector('script[data-file="' + file + '"]').textContent.replace(/^\n/, '').split('\n'));
  }

  function Pane(node) {
    this.node = node;
    this.title = node.querySelector('header');
    this.body = node.querySelector('.lines');
  }
  Pane.prototype.show = function (file, lines) {
    if (this.file === file) return;
    this.file = file;
    this.title.textContent = file;
    this.body.innerHTML = lines.map(function (l) { return '<div>' + (paint(l) || ' ') + '</div>'; }).join('');
  };
  Pane.prototype.trim = function (count) {
    while (this.body.children.length > count) this.body.lastChild.remove();
  };
  Pane.prototype.add = function (line) {
    this.body.insertAdjacentHTML('beforeend', '<div>' + paint(line) + '</div>');
    return this.body.children.length - 1;
  };
  Pane.prototype.mark = function (index) {
    var row = this.body.children[index];
    if (this.hot) this.hot.classList.remove('hot');
    this.hot = row;
    if (!row) return;
    row.classList.add('hot');
    this.body.style.transform = 'translateY(' + Math.round(this.node.clientHeight * 0.42 - row.offsetTop) + 'px)';
  };

  var scorePane, enginePane;

  // which engine line a change lands on
  function reach(cue) {
    if (cue.pose) return [E.files.rig, "('" + cue.pose + "'"];
    if (cue.set) return [E.files.rig, "['" + cue.set + "'"];
    if (cue.who || cue.preset || cue.create) return [E.files.character, "cast('" + (cue.who || cue.preset || cue.create) + "'"];
    if (cue.style) return ['engine/skins.js', "skin('" + cue.style + "'"];
    if (cue.palette) return ['engine/skins.js', cue.palette + ": ['#"];
    if (cue.sheet || cue.grid || cue.deal) return ['engine/stage.js', 'Stage.deal = '];
    if (cue.look) return ['engine/stage.js', 'this.gaze.x +='];
    return null;
  }

  function showReach(cue) {
    var hit = reach(cue);
    if (!hit) return;
    var lines = source(hit[0]), index = lines.findIndex(function (l) { return l.indexOf(hit[1]) >= 0; });
    enginePane.show(hit[0], lines);
    enginePane.mark(index);
  }

  // ---- thumbnails: every one is a still the engine draws when it has a spare moment

  var jobs = [], thumbs = [], panel, tabs = {}, sliders = {}, ui = { tab: null, pose: 'at-ease', sheet: { kind: 'styles', grid: 3, seed: 1 }, driving: false, ended: false };

  function frozen(pose) {
    var a = Stage.actor, d = {};
    for (var k in a.d) d[k] = a.d[k].to;
    return E.stateOf(a.who, d, E.resolve(E.take(E.slots(), pose)), 2);
  }

  function thumb(grid, kind, name, label, draw) {
    var node = el('button', 'th'), cv = el('canvas');
    cv.width = cv.height = 176;
    node.dataset.kind = kind;
    node.dataset.name = name;
    node.appendChild(cv);
    node.appendChild(el('span', '', label));
    node.addEventListener('click', function () { drive(kind === 'who' ? { who: name } : kind === 'style' ? { style: name } : kind === 'palette' ? { style: 'hologram', palette: name } : { pose: name }); });
    grid.appendChild(node);
    thumbs.push({ node: node, tab: grid.closest('.tabbody'), stale: true, draw: function () { draw(cv); } });
    return node;
  }

  // only the open tab is kept fresh; the others catch up when they are opened
  function queue() {
    jobs = thumbs.filter(function (t) { return t.stale && t.tab === tabs[ui.tab]; });
  }

  function redraw() {
    thumbs.forEach(function (t) { t.stale = true; });
    queue();
  }

  var redrawTimer;
  function redrawSoon() { clearTimeout(redrawTimer); redrawTimer = setTimeout(redraw, 140); }

  function section(tab, title, note, cols) {
    var head = el('h4', '', title), grid = el('div', 'grid' + (cols === 3 ? ' three' : ''));
    if (note) head.appendChild(el('small', '', note));
    tab.appendChild(head);
    tab.appendChild(grid);
    return grid;
  }

  function nice(name) { return name.replace(/^(feel|eyes|mouth|hands)-/, '').replace(/-/g, ' '); }

  function buildPanel() {
    var bar = panel.querySelector('.tabs');
    ['Cast', 'Styles', 'Poses', 'Design'].forEach(function (name) {
      var button = el('button', '', name), body = el('div', 'tabbody');
      button.addEventListener('click', function () { take(); open(name); });
      bar.appendChild(button);
      panel.appendChild(body);
      tabs[name] = body;
      body.button = button;
    });

    var cast = section(tabs.Cast, 'Who plays it', E.castOrder.length + ' on the rig', 3);
    E.castOrder.forEach(function (name) {
      var who = E.cast[name], node = thumb(cast, 'who', name, who.label, function (cv) { E.thumb(cv, E.still(name, 'at-ease', 2), 'pencil', { zoom: 1.15, ground: 0.84 }); });
      node.title = who.about;
    });

    E.skinGroups.forEach(function (group) {
      var names = E.skinOrder.filter(function (n) { return E.skins[n].group === group[0]; }), grid = section(tabs.Styles, group[1], String(names.length));
      names.forEach(function (name) {
        var node = thumb(grid, 'style', name, E.skins[name].label, function (cv) { E.thumb(cv, frozen('wave'), name, { zoom: 1.3, ground: 0.86, palette: Stage.palette }); });
        node.title = E.skins[name].about;
      });
    });
    var beams = section(tabs.Styles, 'Hologram beams', String(Object.keys(E.beams).length));
    Object.keys(E.beams).forEach(function (name) {
      thumb(beams, 'palette', name, E.beams[name][1], function (cv) { E.thumb(cv, frozen('at-ease'), 'hologram', { zoom: 1.3, ground: 0.86, palette: name }); });
    });

    [['feel', 'Attitudes']].concat(E.partKinds).forEach(function (kind) {
      var names = E.poseOrder.filter(function (n) { return E.poses[n].kind === kind[0]; }), grid = section(tabs.Poses, kind[1], String(names.length));
      names.forEach(function (name) {
        thumb(grid, 'pose', name, nice(name), function (cv) { E.thumb(cv, frozen(name), 'pencil', { zoom: 1.15, ground: 0.84 }); });
      });
    });

    var group;
    E.design.forEach(function (row) {
      if (row[1] !== group) {
        group = row[1];
        var head = el('h4', '', group);
        head.appendChild(el('small', '', E.groups[group]));
        tabs.Design.appendChild(head);
      }
      var line = el('label', 'row'), input = el('input'), out = el('output');
      input.type = 'range';
      input.min = row[3];
      input.max = row[4];
      input.step = (row[4] - row[3]) / 200;
      line.appendChild(el('span', 'name', row[2]));
      line.appendChild(input);
      line.appendChild(out);
      input.addEventListener('input', function () { drive({ set: row[0], to: +(+input.value).toFixed(3) }); });
      tabs.Design.appendChild(line);
      sliders[row[0]] = { line: line, input: input, out: out };
    });
  }

  function open(name) {
    ui.tab = name;
    panel.classList.toggle('open', !!name);
    Object.keys(tabs).forEach(function (key) {
      tabs[key].classList.toggle('on', key === name);
      tabs[key].button.classList.toggle('on', key === name);
    });
    var stage = Stage.canvas.getBoundingClientRect();
    Stage.roomTo = name ? Math.max(0.3, 1 - (panel.offsetWidth + 28) / stage.width) : 1;
    queue();
  }

  function syncPanel() {
    var a = Stage.actor, s = a.slots, preset = E.designOf(a.who);
    thumbs.forEach(function (t) {
      var d = t.node.dataset, on = d.kind === 'who' ? d.name === a.who
        : d.kind === 'style' ? d.name === Stage.style
          : d.kind === 'palette' ? Stage.style === 'hologram' && d.name === Stage.palette
            : d.name === ui.pose || E.partKinds.some(function (kind) { return s[kind[0]] === d.name; });
      t.node.classList.toggle('on', on);
    });
    Object.keys(sliders).forEach(function (key) {
      var row = sliders[key], value = a.d[key].to;
      row.input.value = value;
      row.out.textContent = value.toFixed(Math.abs(value) < 1 ? 3 : 2);
      row.line.classList.toggle('changed', Math.abs(value - preset[key]) > 1e-6);
    });
  }

  // ---- one change, however it arrived: from the score or from a click

  function run(cue) {
    if (cue.create) {
      Stage.actor = new E.Actor(cue.create);
      Stage.actor.pop();
      Stage.close();
      redrawSoon();
    }
    if (cue.who || cue.preset) { Stage.actor.cast(cue.who || cue.preset); redrawSoon(); }
    if (cue.style || cue.palette) Stage.skin(cue.style || Stage.style, cue.palette);
    if (cue.pose) { Stage.actor.pose(cue.pose); ui.pose = cue.pose; }
    if (cue.set) { Stage.actor.set(cue.set, cue.to); redrawSoon(); }
    if (cue.look) Stage.actor.look = cue.look === 'code' ? { x: -0.85, y: 0.1 } : { x: 0, y: 0 };
    if (cue.sheet === null) Stage.close();
    if (cue.sheet || cue.grid || cue.deal) {
      ui.sheet = { kind: cue.sheet || ui.sheet.kind, grid: cue.grid || ui.sheet.grid, seed: cue.deal || 1 };
      Stage.deal(ui.sheet.kind, ui.sheet.grid, ui.sheet.seed);
    }
    if ('open' in cue) open(cue.open);
    if (cue.end) finish();
    syncPanel();
    showReach(cue);
  }

  // ---- the score player

  var cues = [], Player = { t: 0, next: 0, playing: true };

  function loadScore() {
    var lines = source('score.js'), first = lines.findIndex(function (l) { return /^\s*\/\/ bar/.test(l); }), last = lines.findIndex(function (l) { return /^\s*\];/.test(l); });
    var shown = lines.slice(first, last).map(function (l) { return l.replace(/^ {4}/, ''); }), at = 0;
    scorePane.show('score.js', shown);
    E.score.forEach(function (cue) {
      while (!/^\{ at:/.test(shown[at])) at++;
      cues.push({ cue: cue, time: ((cue.at[0] - 1) * 4 + cue.at[1] - 1) * BEAT, line: at++ });
    });
    Player.total = cues[cues.length - 1].time;
    Player.typed = shown[cues[0].line];
    Player.lines = shown.length;
  }

  function reset() {
    Stage.actor = new E.Actor(E.castOrder[0]);
    Stage.skin('pencil', 'cyan');
    Stage.close();
    ui.pose = 'at-ease';
    ui.ended = ui.driving = false;
    $('#paper').classList.remove('ended', 'driving');
    scorePane.trim(Player.lines);
    liveKey = null;
    open(null);
    Player.next = 0;
  }

  function seek(t) {
    reset();
    Player.t = t;
    while (Player.next < cues.length && cues[Player.next].time <= t) {
      run(cues[Player.next].cue);
      scorePane.mark(cues[Player.next].line);
      Player.next++;
    }
    Stage.actor.snap();
    Stage.room = Stage.roomTo;
    redraw();
  }

  function tick(dt) {
    var intro = $('#intro');
    if (Player.playing && !ui.ended) Player.t += dt;
    intro.classList.toggle('gone', Player.t >= cues[0].time);
    intro.firstChild.textContent = Player.typed.slice(0, Math.floor(Player.t / (cues[0].time * 0.8) * Player.typed.length));
    while (Player.playing && Player.next < cues.length && cues[Player.next].time <= Player.t) {
      var cue = cues[Player.next++];
      run(cue.cue);
      scorePane.mark(cue.line);
      point(cue.cue);
    }
    $('#bar i').style.width = Math.min(100, Player.t / Player.total * 100) + '%';
    $('#clock').textContent = Math.min(Player.t, Player.total).toFixed(1) + ' / ' + Player.total.toFixed(1) + ' s';
    $('#play').textContent = ui.ended ? 'Replay' : Player.playing ? 'Pause' : ui.driving ? 'Resume score' : 'Play';
  }

  function finish() {
    ui.ended = true;
    Player.playing = false;
    $('#paper').classList.add('ended');
    $('#cursor').style.opacity = 0;
  }

  // the score stops the moment a person touches anything
  function take() {
    if (ui.driving) return;
    Player.playing = false;
    ui.driving = true;
    $('#paper').classList.add('driving');
    $('#cursor').style.opacity = 0;
    scorePane.add('// you, live');
  }

  var liveKey, liveLine;
  function drive(cue) {
    var text = '{ now, ' + Object.keys(cue).map(function (k) { return k + ': ' + (typeof cue[k] === 'string' ? "'" + cue[k] + "'" : cue[k]); }).join(', ') + ' },';
    take();
    if (cue.sheet === undefined && Stage.sheet) Stage.close();
    if (cue.set && cue.set === liveKey) scorePane.body.children[liveLine].innerHTML = paint(text);
    else liveLine = scorePane.add(text);
    liveKey = cue.set;
    scorePane.mark(liveLine);
    run(cue);
  }

  // ---- the pointer that follows the score around the panel

  function point(cue) {
    var cursor = $('#cursor'), kind = cue.pose ? 'pose' : cue.who || cue.preset ? 'who' : cue.palette && !cue.style ? 'palette' : cue.style ? 'style' : null;
    var name = cue.pose || cue.who || cue.preset || (kind === 'palette' ? cue.palette : cue.style);
    var target = cue.set ? sliders[cue.set].input : kind && panel.querySelector('.tabbody.on .th[data-kind="' + kind + '"][data-name="' + name + '"]');
    if (!target || !ui.tab || !tabs[ui.tab].contains(target)) { cursor.style.opacity = 0; return; }
    var body = tabs[ui.tab], row = cue.set ? sliders[cue.set].line : target;
    body.scrollTop = row.offsetTop - body.clientHeight / 2 + row.offsetHeight / 2;
    var box = target.getBoundingClientRect(), home = $('#paper').getBoundingClientRect();
    var along = cue.set ? (cue.to - target.min) / (target.max - target.min) : 0.62;
    cursor.style.opacity = 1;
    cursor.style.transform = 'translate(' + Math.round(box.left - home.left + box.width * along) + 'px,' + Math.round(box.top - home.top + box.height * (cue.set ? 0.5 : 0.6)) + 'px)';
    cursor.classList.remove('tap');
    void cursor.offsetWidth;
    cursor.classList.add('tap');
  }

  // ---- boot

  function boot() {
    var paper = $('#paper'), last = performance.now(), q = new URLSearchParams(location.search);
    scorePane = new Pane($('#pane-score'));
    enginePane = new Pane($('#pane-engine'));
    panel = $('#panel');
    paper.style.backgroundImage = 'url(' + E.grain().toDataURL() + ')';
    Stage.mount($('#stage'));
    buildPanel();
    loadScore();
    enginePane.show(E.files.character, source(E.files.character));
    document.title = E.title;
    reset();
    syncPanel();

    $('#play').addEventListener('click', function () {
      if (ui.ended || ui.driving) seek(ui.ended ? 0 : Player.t);
      Player.playing = ui.ended || ui.driving ? true : !Player.playing;
    });
    $('#bar').addEventListener('click', function (e) {
      var box = this.getBoundingClientRect();
      seek((e.clientX - box.left) / box.width * Player.total);
      Player.playing = true;
    });
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); $('#play').click(); }
    });
    paper.addEventListener('pointermove', function (e) {
      if (Player.playing) return;
      var box = Stage.canvas.getBoundingClientRect(), room = box.width * Stage.room, U = Math.min(room / 3.5, box.height / 3.3);
      Stage.actor.look = {
        x: E.clamp((e.clientX - box.left - room / 2) / (U * 1.6), -1, 1),
        y: E.clamp((box.top + box.height * 0.79 - U * 0.9 - e.clientY) / (U * 1.6), -1, 1)
      };
    });
    root.addEventListener('resize', function () { Stage.resize(); open(ui.tab); });

    if (q.get('t')) { seek(+q.get('t')); Player.playing = !q.get('hold'); }

    requestAnimationFrame(function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000), started = performance.now();
      last = now;
      tick(dt);
      Stage.frame(dt);
      while (jobs.length && performance.now() - started < 10) {
        var job = jobs.shift();
        job.stale = false;
        job.draw();
      }
      requestAnimationFrame(frame);
    });
  }

  boot();
})(window);
