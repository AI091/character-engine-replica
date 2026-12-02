# Character engine replica

A recreation of the code-driven character engine David Hill showed in
[this post](https://x.com/iamdavidhill/status/2124986830236106897): a script on the left, a character drawn by code on the right, and panels that switch character, style, pose, attitude and design details. One line of the script is one change.

The character is an original box, not the one in the video.

## Run

```sh
node build.mjs   # writes index.html (fills the window) and embed.html (fixed height)
```

Open `index.html` in a browser. There are no dependencies. `index.html?t=12.5&hold=1` opens the page paused at that second of the script.

## Layout

| File | What it holds |
|---|---|
| `src/engine/core.js` | paths, colour, springs, how poses combine |
| `src/engine/face.js` | eyes, brows, cheeks, and the builder that turns a state into a display list |
| `src/engine/rig.js` | design sliders, pose parts, attitudes |
| `src/engine/character.js` | the cast, the box and its hands |
| `src/engine/skins.js` | the 23 styles |
| `src/engine/stage.js` | the actor, idle motion, sheets |
| `src/score.js` | the 42-second script |
| `src/app.js`, `src/page.html` | panels, code panes, player |

## Checking

Both scripts need `chromium` on the path, and a built page.

```sh
./shot.sh <name> <WxH> "t=<seconds>&hold=1"        # the page at a point in the script
./sheet.sh <name> <W,H> "mode=styles|poses|cast"   # every style, pose or character in one image
```

`test/perf.html?styles=pencil,neon` reports milliseconds per frame in the page title.

## Not built

The timeline editor with tracks, the camera formats, the particle dissolve, the Motion, Voice and Puppet tabs, and sound.
