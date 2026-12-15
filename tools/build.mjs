// Inlines src/*.js into src/template.html and writes index.html (one self-contained page).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let html = readFileSync(join(root, 'src/template.html'), 'utf8');
for (const [tag, file] of [['DATA', 'data.js'], ['SIM', 'sim.js'], ['ART', 'art.js'], ['APP', 'app.js']]) {
  const code = readFileSync(join(root, 'src', file), 'utf8');
  html = html.replace(`/*${tag}*/`, () => code);
}
writeFileSync(join(root, 'index.html'), html);
console.log(`Built index.html (${(html.length / 1024).toFixed(0)} KB)`);
