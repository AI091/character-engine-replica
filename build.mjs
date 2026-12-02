// Inlines every source file into one page. The page reads its own <script> text to fill the code panes.
import { readFileSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url);
const files = ['engine/core.js', 'engine/face.js', 'engine/rig.js', 'engine/character.js', 'engine/skins.js', 'engine/stage.js', 'score.js', 'app.js'];

// index.html fills the window; embed.html is a fixed-height block for frames that size themselves to their content
const frames = {
  'index.html': 'html, body { height: 100%; overflow: hidden; background: var(--paper); } #app { height: 100%; }',
  'embed.html': '#app { height: 700px; border-radius: var(--radius, 10px); }'
};

const scripts = files.map((file) => {
  const text = readFileSync(new URL(`src/${file}`, here), 'utf8');
  if (text.includes('</script')) throw new Error(`${file} contains a closing script tag`);
  return `<script data-file="${file}">\n${text}</script>`;
});

const page = readFileSync(new URL('src/page.html', here), 'utf8').replace('<!--SCRIPTS-->', scripts.join('\n'));
for (const [name, frame] of Object.entries(frames)) {
  writeFileSync(new URL(name, here), page.replace('/*FRAME*/', frame));
  console.log(`${name} ${(page.length / 1024).toFixed(0)} KB`);
}
