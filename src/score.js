(function (root) {
  'use strict';

  // at: [bar, beat]. Four beats to a bar, two beats a second. One line is one change.
  root.Engine.score = [
    // bar 2
    { at: [2, 1], create: 'kip' },
    { at: [2, 2], style: 'pencil' },
    { at: [2, 3], look: 'code' },
    { at: [2, 4], look: 'you', open: 'Poses' },
    // bar 3
    { at: [3, 1], pose: 'thinking' },
    { at: [3, 2], pose: 'pitching' },
    { at: [3, 3], pose: 'laughing' },
    { at: [3, 4], pose: 'dunno' },
    // bar 4
    { at: [4, 1], pose: 'fed-up' },
    { at: [4, 1.5], pose: 'deal' },
    { at: [4, 2], pose: 'secret' },
    { at: [4, 2.5], pose: 'feel-bored' },
    { at: [4, 3], pose: 'feel-crying' },
    { at: [4, 3.5], pose: 'feel-flirting' },
    { at: [4, 4], pose: 'at-ease' },
    { at: [4, 4.5], open: 'Styles' },
    // bar 5
    { at: [5, 1], style: 'ink' },
    { at: [5, 2], style: 'felttip' },
    { at: [5, 3], style: 'ballpoint' },
    { at: [5, 4], style: 'watercolor' },
    // bar 6
    { at: [6, 1], style: 'riso' },
    { at: [6, 1.5], style: 'cutpaper' },
    { at: [6, 2], style: 'sticker', pose: 'thumbs-up' },
    { at: [6, 2.5], style: 'chalk' },
    { at: [6, 3], style: 'blueprint', pose: 'at-ease' },
    { at: [6, 3.5], style: 'pixel' },
    { at: [6, 4], style: 'lcd', pose: 'wave' },
    { at: [6, 4.5], style: 'onebit' },
    // bar 7
    { at: [7, 1], style: 'trails', pose: 'feel-excited' },
    { at: [7, 2], style: 'glitch', pose: 'feel-terrified' },
    { at: [7, 2.5], style: 'vhs' },
    { at: [7, 3], style: 'terminal', pose: 'pitching' },
    { at: [7, 3.5], style: 'led' },
    { at: [7, 4], style: 'thermal', pose: 'feel-furious' },
    { at: [7, 4.5], style: 'oscilloscope' },
    // bar 8
    { at: [8, 1], style: 'neon', pose: 'peace' },
    { at: [8, 2], style: 'hologram', palette: 'cyan', pose: 'at-ease' },
    { at: [8, 2.5], palette: 'green' },
    { at: [8, 3], palette: 'amber', pose: 'stop' },
    { at: [8, 3.5], palette: 'red' },
    { at: [8, 4], palette: 'pink', pose: 'feel-proud' },
    { at: [8, 4.5], palette: 'white' },
    // bar 9
    { at: [9, 1], style: 'pencil', pose: 'at-ease', open: 'Cast' },
    { at: [9, 2], who: 'boss' },
    { at: [9, 3], who: 'kid' },
    { at: [9, 4], who: 'elder' },
    // bar 10
    { at: [10, 1], who: 'gran' },
    { at: [10, 2], who: 'teen' },
    { at: [10, 3], who: 'clerk' },
    { at: [10, 4], who: 'kip', open: null },
    // bar 11
    { at: [11, 1], sheet: 'styles', grid: 3 },
    { at: [11, 3], grid: 5 },
    // bar 12
    { at: [12, 1], grid: 7 },
    { at: [12, 3], deal: 2 },
    // bar 13
    { at: [13, 1], deal: 3 },
    { at: [13, 3], sheet: null, open: 'Poses' },
    // bar 14
    { at: [14, 1], pose: 'eyes-suspicious' },
    { at: [14, 1.5], pose: 'eyes-wide' },
    { at: [14, 2], pose: 'eyes-sad' },
    { at: [14, 2.5], pose: 'eyes-wink' },
    { at: [14, 3], pose: 'mouth-gasp' },
    { at: [14, 3.5], pose: 'mouth-grit' },
    { at: [14, 4], pose: 'mouth-laugh' },
    { at: [14, 4.5], pose: 'mouth-smirk' },
    // bar 15
    { at: [15, 1], pose: 'hands-up' },
    { at: [15, 1.5], pose: 'hands-point' },
    { at: [15, 2], pose: 'hands-thumb' },
    { at: [15, 2.5], pose: 'hands-shrug' },
    { at: [15, 3], pose: 'turn' },
    { at: [15, 3.5], pose: 'hop' },
    { at: [15, 4], pose: 'at-ease', open: 'Design' },
    // bar 16
    { at: [16, 1], set: 'body.w', to: 1.6 },
    { at: [16, 2], set: 'body.h', to: 0.9 },
    { at: [16, 3], set: 'body.d', to: 1.0 },
    { at: [16, 4], set: 'body.corner', to: 0.8 },
    // bar 17
    { at: [17, 1], set: 'eyes.size', to: 0.19 },
    { at: [17, 2], set: 'eyes.apart', to: 0.3 },
    { at: [17, 3], set: 'brows.thick', to: 0.13 },
    { at: [17, 4], set: 'view.yaw', to: -0.4 },
    // bar 18
    { at: [18, 1], preset: 'kid' },
    { at: [18, 2], preset: 'boss' },
    { at: [18, 3], preset: 'elder' },
    { at: [18, 4], preset: 'kip', open: null },
    // bar 19
    { at: [19, 1], sheet: 'faces', grid: 4 },
    { at: [19, 3], grid: 5, deal: 2 },
    // bar 20
    { at: [20, 1], sheet: null, who: 'teen', style: 'riso', pose: 'feel-bored' },
    { at: [20, 2], who: 'gran', style: 'watercolor', pose: 'feel-flirting' },
    { at: [20, 3], who: 'boss', style: 'neon', pose: 'feel-furious' },
    { at: [20, 4], who: 'kid', style: 'pixel', pose: 'feel-excited' },
    // bar 21
    { at: [21, 1], who: 'clerk', style: 'blueprint', pose: 'feel-terrified' },
    { at: [21, 2], who: 'elder', style: 'chalk', pose: 'thinking' },
    { at: [21, 3], who: 'kip', style: 'pencil', pose: 'wave' },
    // bar 22
    { at: [22, 1], end: 'yours', open: 'Cast' }
  ];
})(window);
