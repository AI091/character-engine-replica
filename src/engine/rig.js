(function (root) {
  'use strict';
  var E = root.Engine;

  E.title = 'Character engine';
  E.files = { rig: 'engine/rig.js', character: 'engine/character.js' };
  E.partKinds = [['body', 'Body', 'neutral'], ['eyes', 'Eyes', 'eyes-open'], ['mouth', 'Mouths', 'mouth-smile'], ['hands', 'Hands', 'hands-rest']];

  // ---- design: what a character is built from. key, group, label, min, max, default

  E.design = [
    ['body.w',        'body',  'Width',           0.55, 1.80, 1.12],
    ['body.h',        'body',  'Height',          0.70, 2.30, 1.28],
    ['body.d',        'body',  'Thickness',       0.25, 1.20, 0.62],
    ['body.taper',    'body',  'Taper',          -0.30, 0.30, 0.07],
    ['body.corner',   'body',  'Corner size',     0.00, 0.90, 0.30],
    ['view.yaw',      'body',  'Seen from the side', -0.60, 0.60, 0.36],
    ['view.pitch',    'body',  'Seen from above', 0.06, 0.50, 0.26],
    ['view.persp',    'body',  'Perspective',     0.00, 0.30, 0.12],
    ['rest.lean',     'body',  'Rest: lean',     -0.20, 0.20, 0.00],
    ['rest.bend',     'body',  'Rest: bend',     -0.20, 0.20, 0.00],

    ['eyes.size',     'eyes',  'Size',            0.06, 0.24, 0.105],
    ['eyes.tall',     'eyes',  'Tall',            0.70, 2.00, 1.50],
    ['eyes.apart',    'eyes',  'Apart',           0.10, 0.42, 0.20],
    ['eyes.y',        'eyes',  'Height',          0.52, 0.90, 0.72],
    ['eyes.shape',    'eyes',  'Shape',           0.00, 1.00, 0.60],
    ['eyes.pupil',    'eyes',  'Pupil',           0.30, 1.00, 0.72],
    ['eyes.lid',      'eyes',  'Rest lid',        0.00, 0.60, 0.22],
    ['eyes.lashes',   'eyes',  'Lashes',          0.00, 4.00, 0.00],

    ['brows.thick',   'brows', 'Thick',           0.02, 0.14, 0.07],
    ['brows.len',     'brows', 'Length',          0.08, 0.36, 0.17],
    ['brows.gap',     'brows', 'Height',          0.02, 0.30, 0.10],

    ['mouth.y',       'mouth', 'Height',          0.20, 0.62, 0.42],
    ['mouth.gape',    'mouth', 'Gape',            0.06, 0.45, 0.22],
    ['mouth.curve',   'mouth', 'Curve',           0.00, 0.22, 0.08],

    ['hands.size',    'hands', 'Size',            0.12, 0.40, 0.21],
    ['hands.out',     'hands', 'Reach',           0.10, 0.80, 0.36],

    ['motion.energy', 'motion', 'Energy',         0.30, 2.20, 1.00]
  ];

  E.groups = {
    body:   'Proportions do the casting. Short and wide reads young.',
    eyes:   'Most of the acting. Small and high is adult and dry.',
    brows:  'Thick and low is trouble.',
    mouth:  'The seam the top half lifts off.',
    hands:  'Big hands read loud.',
    motion: 'How much it moves when nothing is happening.'
  };

  // ---- pose channels: what moves

  E.neutral = {
    'body.x': 0, 'body.y': 0, 'body.lean': 0, 'body.stretch': 1, 'body.twist': 0, 'body.bend': 0, 'body.nod': 0,
    'eyes.open': 1, 'eyes.lid': 0, 'eyes.squint': 0, 'eyes.x': 0, 'eyes.y': 0, 'eyes.pupil': 1, 'eyes.wink': 0,
    'brow.y': 0, 'brow.ang': 0, 'brow.curve': 0.25, 'brow.skew': 0,
    'mouth.open': 0, 'mouth.smile': 0.3, 'mouth.teeth': 0, 'mouth.tongue': 0, 'mouth.skew': 0,
    'handL.x': 1, 'handL.y': 0.34, 'handL.rot': 174, 'handL.shape': 'relaxed',
    'handR.x': 1, 'handR.y': 0.34, 'handR.rot': 174, 'handR.shape': 'relaxed',
    'fx.blush': 0, 'fx.tears': 0, 'fx.shake': 0, 'fx.bounce': 0, 'fx.wave': 0
  };

  function part(kind) {
    return function (name, set) {
      E.poses[name] = { name: name, kind: kind, set: set };
      E.poseOrder.push(name);
    };
  }
  var body = part('body'), eyes = part('eyes'), mouth = part('mouth'), hands = part('hands');

  function feel(name, parts, extra) {
    E.poses[name] = { name: name, kind: 'feel', parts: parts, set: extra || {} };
    E.poseOrder.push(name);
  }

  function hand(key, o) { var out = {}; for (var k in o) out[key + '.' + k] = o[k]; return out; }
  function L(o) { return hand('handL', o); }
  function R(o) { return hand('handR', o); }
  function both(o) { return Object.assign(L(o), R(o)); }
  var REST = { x: 1, y: 0.34, rot: 174, shape: 'relaxed' };

  // ---- body: where the weight goes

  body('neutral',    {});
  body('lean-in',    { 'body.lean': -0.09, 'body.bend': -0.05, 'body.x': -0.05, 'body.stretch': 0.98 });
  body('lean-back',  { 'body.lean': 0.10, 'body.x': 0.04, 'body.stretch': 1.03, 'body.nod': -0.06 });
  body('tilt',       { 'body.lean': 0.14 });
  body('bow',        { 'body.stretch': 0.90, 'body.nod': 0.10 });
  body('proud',      { 'body.stretch': 1.07, 'body.lean': 0.04, 'body.nod': -0.08 });
  body('recoil',     { 'body.lean': 0.15, 'body.x': 0.14, 'body.stretch': 1.04 });
  body('cower',      { 'body.stretch': 0.84, 'body.lean': -0.05, 'body.nod': 0.06 });
  body('sway',       { 'body.lean': 0.06, 'body.bend': 0.09 });
  body('turn',       { 'body.twist': -0.62 });
  body('hop',        { 'body.y': 0.22, 'body.stretch': 1.10 });
  body('bounce',     { 'fx.bounce': 1 });

  // ---- eyes: lids, pupils and brows together

  eyes('eyes-open',       {});
  eyes('eyes-bright',     { 'eyes.open': 1.12, 'brow.y': 0.5 });
  eyes('eyes-wide',       { 'eyes.open': 1.25, 'eyes.pupil': 0.7, 'brow.y': 0.9 });
  eyes('eyes-happy',      { 'eyes.open': 0, 'eyes.squint': 1, 'brow.y': 0.4 });
  eyes('eyes-shut',       { 'eyes.open': 0, 'brow.y': -0.2 });
  eyes('eyes-shut-tight', { 'eyes.open': 0, 'eyes.squint': 0.5, 'eyes.lid': 0.6, 'brow.ang': 0.6, 'brow.y': -0.7 });
  eyes('eyes-half',       { 'eyes.open': 0.55, 'brow.y': -0.2 });
  eyes('eyes-sleepy',     { 'eyes.open': 0.34, 'eyes.lid': -0.2, 'brow.y': -0.3, 'brow.ang': -0.2 });
  eyes('eyes-angry',      { 'eyes.open': 0.8, 'eyes.lid': 0.75, 'brow.ang': 0.95, 'brow.y': -0.9, 'brow.curve': 0 });
  eyes('eyes-sad',        { 'eyes.open': 0.8, 'eyes.lid': -0.6, 'brow.ang': -0.85, 'brow.y': 0.3 });
  eyes('eyes-suspicious', { 'eyes.open': 0.42, 'eyes.squint': 0.35, 'eyes.x': -0.7, 'brow.ang': 0.4, 'brow.y': -0.6 });
  eyes('eyes-smug',       { 'eyes.open': 0.5, 'eyes.squint': 0.3, 'brow.y': 0.3, 'brow.skew': 0.5 });
  eyes('eyes-up',         { 'eyes.x': 0.35, 'eyes.y': 0.85, 'brow.y': 0.5, 'brow.skew': 0.4 });
  eyes('eyes-side',       { 'eyes.x': -0.9 });
  eyes('eyes-wink',       { 'eyes.wink': 1, 'eyes.squint': 0.3, 'brow.skew': -0.6, 'brow.y': 0.2 });
  eyes('eyes-skeptic',    { 'eyes.open': 0.75, 'brow.skew': 1, 'brow.y': 0.2 });
  eyes('eyes-terrified',  { 'eyes.open': 1.3, 'eyes.pupil': 0.42, 'brow.ang': -0.6, 'brow.y': 1 });

  // ---- mouth: the seam, and how far the top half lifts off it

  mouth('mouth-smile',  {});
  mouth('mouth-flat',   { 'mouth.smile': 0 });
  mouth('mouth-grin',   { 'mouth.smile': 0.95, 'mouth.open': 0.32, 'mouth.teeth': 1 });
  mouth('mouth-laugh',  { 'mouth.smile': 0.85, 'mouth.open': 1, 'mouth.teeth': 1, 'mouth.tongue': 1 });
  mouth('mouth-frown',  { 'mouth.smile': -0.85 });
  mouth('mouth-wail',   { 'mouth.smile': -0.75, 'mouth.open': 0.85, 'mouth.tongue': 1 });
  mouth('mouth-gasp',   { 'mouth.smile': -0.1, 'mouth.open': 0.8 });
  mouth('mouth-ooh',    { 'mouth.smile': 0, 'mouth.open': 0.28 });
  mouth('mouth-smirk',  { 'mouth.smile': 0.5, 'mouth.skew': 0.9 });
  mouth('mouth-grit',   { 'mouth.smile': -0.35, 'mouth.open': 0.5, 'mouth.teeth': 2 });
  mouth('mouth-talk',   { 'mouth.smile': 0.3, 'mouth.open': 0.42 });
  mouth('mouth-agape',  { 'mouth.smile': -0.1, 'mouth.open': 1.25, 'mouth.tongue': 1 });

  // ---- hands: x is how far out from the body, y how high, rot turns the fingers outward (0 is up)

  hands('hands-rest',   both(REST));
  hands('hands-hips',   both({ x: 0.80, y: 0.30, rot: 118, shape: 'fist' }));
  hands('hands-up',     both({ x: 1.12, y: 0.98, rot: 14, shape: 'open' }));
  hands('hands-out',    both({ x: 1.32, y: 0.58, rot: 58, shape: 'open' }));
  hands('hands-shrug',  both({ x: 1.28, y: 0.70, rot: 74, shape: 'flat' }));
  hands('hands-fists',  both({ x: 1.06, y: 0.78, rot: 18, shape: 'fist' }));
  hands('hands-cheeks', both({ x: 0.50, y: 0.50, rot: -12, shape: 'flat' }));
  hands('hands-plot',   both({ x: 0.22, y: 0.20, rot: -52, shape: 'flat' }));
  hands('hands-chin',   Object.assign(L(REST), R({ x: 0.44, y: 0.24, rot: -24, shape: 'point' })));
  hands('hands-point',  Object.assign(R(REST), L({ x: 1.34, y: 0.66, rot: 84, shape: 'point' })));
  hands('hands-thumb',  Object.assign(L(REST), R({ x: 1.12, y: 0.66, rot: 6, shape: 'thumb' })));
  hands('hands-wave',   Object.assign(L(REST), R({ x: 1.16, y: 1.0, rot: 12, shape: 'open' }), { 'fx.wave': 1 }));
  hands('hands-deal',   Object.assign(L(REST), R({ x: 0.72, y: 0.46, rot: 96, shape: 'flat' })));
  hands('hands-secret', Object.assign(R(REST), L({ x: 0.66, y: 0.40, rot: -14, shape: 'flat' })));
  hands('hands-stop',   Object.assign(L(REST), R({ x: 0.92, y: 0.70, rot: 2, shape: 'flat' })));
  hands('hands-peace',  Object.assign(L(REST), R({ x: 1.12, y: 0.86, rot: 10, shape: 'peace' })));
  hands('hands-cheek',  Object.assign(L(REST), R({ x: 0.74, y: 0.52, rot: -10, shape: 'flat' })));

  // ---- attitudes: one of each, plus whatever only this one needs

  feel('at-ease',          ['neutral', 'eyes-open', 'mouth-smile', 'hands-rest']);
  feel('thinking',         ['tilt', 'eyes-up', 'mouth-smirk', 'hands-chin']);
  feel('pitching',         ['lean-in', 'eyes-bright', 'mouth-grin', 'hands-out']);
  feel('laughing',         ['lean-back', 'eyes-happy', 'mouth-laugh', 'hands-hips'], { 'fx.bounce': 1 });
  feel('dunno',            ['neutral', 'eyes-skeptic', 'mouth-flat', 'hands-shrug']);
  feel('fed-up',           ['bow', 'eyes-half', 'mouth-frown', 'hands-hips']);
  feel('deal',             ['lean-in', 'eyes-open', 'mouth-grin', 'hands-deal']);
  feel('secret',           ['lean-in', 'eyes-wink', 'mouth-smirk', 'hands-secret']);
  feel('thumbs-up',        ['neutral', 'eyes-happy', 'mouth-grin', 'hands-thumb']);
  feel('wave',             ['tilt', 'eyes-bright', 'mouth-grin', 'hands-wave']);
  feel('point',            ['lean-in', 'eyes-side', 'mouth-talk', 'hands-point']);
  feel('stop',             ['recoil', 'eyes-angry', 'mouth-flat', 'hands-stop']);
  feel('peace',            ['tilt', 'eyes-happy', 'mouth-grin', 'hands-peace']);
  feel('feel-happy',       ['bounce', 'eyes-happy', 'mouth-grin', 'hands-rest']);
  feel('feel-excited',     ['hop', 'eyes-wide', 'mouth-laugh', 'hands-up'], { 'fx.bounce': 1 });
  feel('feel-furious',     ['lean-in', 'eyes-angry', 'mouth-grit', 'hands-fists'], { 'fx.shake': 1 });
  feel('feel-sulking',     ['bow', 'eyes-sad', 'mouth-frown', 'hands-rest'], { 'eyes.x': 0.7, 'eyes.y': -0.6 });
  feel('feel-flirting',    ['sway', 'eyes-half', 'mouth-smirk', 'hands-cheek'], { 'fx.blush': 1, 'brow.skew': 0.6 });
  feel('feel-bored',       ['sway', 'eyes-sleepy', 'mouth-flat', 'hands-rest'], { 'eyes.x': 0.8 });
  feel('feel-terrified',   ['recoil', 'eyes-terrified', 'mouth-gasp', 'hands-up'], { 'fx.shake': 0.6 });
  feel('feel-proud',       ['proud', 'eyes-smug', 'mouth-smirk', 'hands-hips']);
  feel('feel-embarrassed', ['cower', 'eyes-sad', 'mouth-flat', 'hands-cheeks'], { 'fx.blush': 1, 'eyes.y': -0.7 });
  feel('feel-crying',      ['bow', 'eyes-shut-tight', 'mouth-wail', 'hands-rest'], { 'fx.tears': 1 });
  feel('feel-plotting',    ['lean-in', 'eyes-suspicious', 'mouth-grin', 'hands-plot']);
  feel('feel-sleepy',      ['bow', 'eyes-shut', 'mouth-ooh', 'hands-rest']);
  feel('feel-surprised',   ['hop', 'eyes-wide', 'mouth-gasp', 'hands-up']);
})(window);
