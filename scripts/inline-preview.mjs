// Turns dist-preview into one self-contained HTML file: filthy-dishes-preview.html
import fs from 'node:fs';
const dir = 'dist-preview';
let html = fs.readFileSync(`${dir}/index.html`, 'utf8');
const font = f => `url(data:font/woff2;base64,${fs.readFileSync('public/fonts/' + f).toString('base64')})`;
html = html.replace(/<link rel="preload"[^>]*>\n?/g, '');
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/, (_, f) => `<style>${fs.readFileSync(`${dir}/${f}`, 'utf8').replace(/url\((?:\.\.)?\/fonts\/([\w-]+\.woff2)\)/g, (_, n) => font(n))}</style>`);
html = html.replace(/<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/, (_, f) => '');
const js = fs.readdirSync(`${dir}/assets`).find(f => f.endsWith('.js'));
const code = fs.readFileSync(`${dir}/assets/${js}`, 'utf8').replace(/<\/script/g, () => '<\\/script');
html = html.replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
fs.writeFileSync('filthy-dishes-preview.html', html);
console.log('filthy-dishes-preview.html', Math.round(html.length / 1024) + ' KB');
