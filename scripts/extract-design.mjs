// One-off: pull fonts, CSS and SVG defs out of the approved design file.
import fs from 'node:fs';
const html = fs.readFileSync('design/filthy-dishes-maison.html', 'utf8');
const lines = html.split('\n');
// fonts (line 8)
let faces = '';
const re = /@font-face\{font-family:"([^"]+)";font-weight:(\d+);font-style:(\w+);font-display:swap;src:url\(data:font\/woff2;base64,([^)]+)\)[^}]*\}/g;
for (const m of lines[7].matchAll(re)) {
  const file = `${m[1].replace(/\s+/g, '')}-${m[2]}${m[3] === 'italic' ? 'i' : ''}.woff2`;
  fs.writeFileSync('public/fonts/' + file, Buffer.from(m[4], 'base64'));
  faces += `@font-face{font-family:"${m[1]}";font-weight:${m[2]};font-style:${m[3]};font-display:swap;src:url(/fonts/${file}) format("woff2")}\n`;
}
const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).filter(s => !s.includes('base64'));
fs.writeFileSync('src/styles/design.css', '/* Copied verbatim from design/filthy-dishes-maison.html */\n' + faces + styles.join('\n'));
const defs = html.match(/<svg width="0" height="0"[\s\S]*?<\/defs><\/svg>/)[0];
fs.writeFileSync('src/lib/defs.svg.ts', 'export const SVG_DEFS = ' + JSON.stringify(defs) + ';\n');
console.log('ok', faces.split('\n').length - 1, 'fonts');
