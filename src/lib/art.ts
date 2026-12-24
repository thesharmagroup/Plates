/* Drawings of dishes and table scenes, ported line for line from design/filthy-dishes-maison.html.
   Real photos replace these; the drawings remain the fallback when a dish has no photo yet. */
import { BAD, PATTERNS, INKS } from '../../shared/catalog';

export interface ArtDish { kind: 'plate' | 'cup'; words: string; pattern: string; ink: string }

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const PAT: Record<string, string> = Object.fromEntries(Object.keys(PATTERNS).map(k => [k, k]));
const INK: Record<string, string> = INKS;

let uid = 0;
const spray = (p: string, a: number, r: number, k = 1) => `<g transform="rotate(${a} 200 200) translate(200 ${200 - r}) scale(${k})"><g fill="${p == 'oak' ? '#7d8a35' : '#4d7f4c'}"><use href="#leaf" transform="translate(12 4) rotate(14)"/><use href="#leaf" transform="translate(-12 4) rotate(166)"/><use href="#leaf" transform="translate(30 10) rotate(-22) scale(.7)"/><use href="#leaf" transform="translate(-30 10) rotate(202) scale(.7)"/></g><use href="#${p}" transform="translate(-27 6) rotate(-20) scale(.62)"/><use href="#${p}" transform="translate(27 6) rotate(20) scale(.62)"/><use href="#${p}"/></g>`;
const scallop = (r: number, n: number, d: number) => { let s = ''; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2, q = r + d * Math.abs(Math.sin(a * n / 2)); s += (i ? 'L' : 'M') + (200 + q * Math.cos(a)).toFixed(1) + ' ' + (200 + q * Math.sin(a)).toFixed(1); } return s + 'Z'; };
const EDGE = scallop(184, 16, 9), EDGE2 = scallop(176, 16, 9);
function wrap(w: string): string[] {
  const t = w.trim().split(/\s+/).filter(Boolean); if (!t.length) return [' ']; let best: [number, string[]] | null = null; const N = Math.min(4, t.length);
  const go = (i: number, l: string[]) => { if (i == t.length) { const m = Math.max(...l.map(x => x.length)), sc = Math.min(230 / (m * .42), 190 / (l.length * .92)); if (!best || sc > best[0]) best = [sc, l]; return; } if (l.length < N) go(i + 1, [...l, t[i]]); if (l.length) go(i + 1, [...l.slice(0, -1), l.at(-1) + ' ' + t[i]]); };
  if (t.length < 10) go(0, []); else best = [0, [w.slice(0, 24), w.slice(24, 48)]];
  return best![1];
}
export function dish(d: ArtDish, plain?: boolean) {
  const id = 't' + uid++, p = PAT[d.pattern] ? d.pattern : 'rose', ink = INK[d.ink] || INK.black, w = String(d.words || '').slice(0, 48); let s;
  if (d.kind == 'cup') {
    s = `<circle cx="200" cy="200" r="190" fill="url(#gl)"/><circle cx="200" cy="200" r="186" fill="none" stroke="url(#au)" stroke-width="5"/>${[45, 135, 225, 315].map(a => spray(p, a, 158, .82)).join('')}
  <circle cx="206" cy="212" r="122" fill="#5b0f22" opacity=".16"/><path d="M306 172C360 150 372 240 308 232" fill="none" stroke="#e6ddd0" stroke-width="19"/><path d="M306 172C360 150 372 240 308 232" fill="none" stroke="#fffdf7" stroke-width="13"/>
  <circle cx="200" cy="200" r="120" fill="url(#gl)"/><circle cx="200" cy="200" r="118" fill="none" stroke="url(#au)" stroke-width="4"/><circle cx="200" cy="208" r="70" fill="url(#tea)"/><ellipse cx="178" cy="180" rx="26" ry="11" fill="#fff" opacity=".22" transform="rotate(-28 178 180)"/>
  <path id="${id}" d="M114 200A86 86 0 1 1 286 200" fill="none"/>${plain ? '' : `<text class="w" data-arc font-family="Niconne,cursive" font-size="40" fill="${ink}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(w)}</textPath></text>`}`;
  } else {
    const L = wrap(w);
    s = `<path d="${EDGE}" fill="url(#gl)"/><path d="${EDGE2}" fill="none" stroke="url(#au)" stroke-width="4.500"/><circle cx="200" cy="200" r="128" fill="url(#well)"/><circle cx="200" cy="200" r="128" fill="none" stroke="#cfc3b2" stroke-width="1.500" opacity=".7"/>${[38, 142, 218, 322].map(a => spray(p, a, 143)).join('')}
  ${plain ? '' : `<g class="ls">${L.map(l => `<text class="w" font-family="Niconne,cursive" font-size="60" fill="${ink}" text-anchor="middle" x="200" y="200">${esc(l)}</text>`).join('')}</g>`}`;
  }
  return `<svg class="dish" viewBox="0 0 400 400" role="img" aria-label="${esc(d.kind == 'cup' ? 'Teacup' : 'Plate')}" data-pat="${p}">${s}<g class="hide"></g></svg>`;
}
/* size lettering to the dish, then plant a flower on every letter of a bad word */
export function fit(root: Element | null) {
  if (!root) return;
  root.querySelectorAll<SVGSVGElement>('svg.dish').forEach(sv => {
    const T = [...sv.querySelectorAll<SVGTextElement>('text.w')]; if (!T.length || !T[0].getComputedTextLength()) return;
    const arc = T[0].hasAttribute('data-arc'); let z: number;
    if (arc) { T[0].setAttribute('font-size', '40'); z = Math.min(46, 40 * 245 / T[0].getComputedTextLength()); T[0].setAttribute('font-size', String(z)); }
    else { T.forEach(t => t.setAttribute('font-size', '60')); z = Math.min(92, 60 * 222 / Math.max(...T.map(t => t.getComputedTextLength())), 176 / (T.length * .86)); T.forEach((t, i) => { t.setAttribute('font-size', String(z)); t.setAttribute('y', String(200 + z * .28 + (i - (T.length - 1) / 2) * z * .88)); }); }
    const pat = sv.dataset.pat; let h = '';
    T.forEach(t => {
      const s = t.textContent || '';
      for (const m of s.matchAll(BAD)) {
        const n = m[0].length;
        for (let i = m.index!; i < m.index! + n; i++) {
          try {
            const a = t.getStartPositionOfChar(i), b = t.getEndPositionOfChar(i), r = t.getRotationOfChar(i) * Math.PI / 180, u = z * .27, x = (a.x + b.x) / 2 + Math.sin(r) * u, y = (a.y + b.y) / 2 - Math.cos(r) * u, k = z / 60 * (1.22 + .2 * ((i * 7) % 3) / 2);
            h += `<g transform="translate(${x.toFixed(1)} ${(y + ((i % 2) * 2 - 1) * z * .14).toFixed(1)}) rotate(${i * 47}) scale(${k.toFixed(2)})"><g class="fl" style="transition-delay:${i * 35}ms"><use href="#${pat}"/></g></g>`;
          } catch { /* character not rendered */ }
        }
      }
    });
    sv.querySelector('.hide')!.innerHTML = h;
  });
}

/* ---------- table scenes ---------- */
let sid = 0;
const CUT: Record<string, string> = { fork: 'M-9-48H-6.400V-22H-3.870V-48H-1.270V-22H1.270V-48H3.870V-22H6.400V-48H9V-14Q9-4 2.500-1L3.200 46Q3.200 52 0 52Q-3.200 52-3.200 46L-2.500-1Q-9-4-9-14Z', knife: 'M-3-50Q4.500-48 4.500-30L4.500 4 4 6 4 46Q4 52 0 52Q-4 52-4 46L-4 6-3 4Z', spoon: 'M0-50C7-50 9-40 9-35C9-28 4-23 2-22Q2.500 0 3.500 46Q3.500 52 0 52Q-3.500 52-3.500 46Q-2.500 0-2-22C-4-23-9-28-9-35C-9-40-7-50 0-50Z' };
export const LIN: Record<string, (string | number)[]> = { rose: ['#efd6d4', '#d2a9a6'], blue: ['#dbe4ec', '#aebfd0'], poin: ['#edf2ea', '#2f6b48', 1], holly: ['#edf2ea', '#2f6b48', 1], oak: ['#ebdfcd', '#c9b08b'], ox: ['#5e1427', '#3a0a16'], kraft: ['#e2cfb4', '#b99a70'], white: ['#f7f2ea', '#ddd1c1'] };
const scal = (R: number, n: number, d: number) => { let s = ''; for (let i = 0; i <= n * 8; i++) { const a = i / (n * 8) * Math.PI * 2, r = R - d + d * Math.abs(Math.sin(a * n / 2)); s += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); } return s + 'Z'; };
const stampIn = (c: string) => `<g fill="none" stroke="${c}"><circle cx="100" cy="100" r="97" stroke-width="1.600"/><circle cx="100" cy="100" r="60" stroke-width=".9"/></g><path id="sta" d="M26 100a74 74 0 0 1 148 0" fill="none"/><path id="stb" d="M16 100a84 84 0 0 0 168 0" fill="none"/><g font-family="Inter,sans-serif" font-size="12" letter-spacing="4.600" fill="${c}" text-anchor="middle"><text><textPath href="#sta" startOffset="50%">INAPPROPRIATE</textPath></text><text><textPath href="#stb" startOffset="50%">VINTAGE CHINA</textPath></text></g><text x="100" y="111" text-anchor="middle" font-family="Niconne,cursive" font-size="33" fill="${c}">Filthy Dishes</text>`;
export const stamp = () => `<svg class="stp" viewBox="0 0 200 200" aria-hidden="true">${stampIn('currentColor')}</svg>`;
interface SceneOpts { w: number; h: number; par?: string; cl?: (string | number)[]; so?: number; bg?: string; items: any[] }
export function scene(o: SceneOpts) {
  const id = 'q' + (sid++), { w, h } = o, k = Math.max(w, h) / 1000; let sh = '', it = '', df = '', n = 0;
  for (const x of o.items) {
    const r = x.r || 0, t = `translate(${x.x} ${x.y}) rotate(${r})`;
    if (x.t == 'dish') { const s = x.s; sh += `<circle cx="${x.x + s * .035}" cy="${x.y + s * .055}" r="${s * .47}"/>`; it += `<g transform="rotate(${r} ${x.x} ${x.y})">${dish(x.d, x.plain).replace('<svg class="dish"', `<svg class="dish nd" x="${x.x - s / 2}" y="${x.y - s / 2}" width="${s}" height="${s}"`)}</g>`; }
    else if (CUT[x.t]) { const c = x.s / 104; sh += `<path transform="translate(${x.x + 9 * k} ${x.y + 14 * k}) rotate(${r}) scale(${c})" d="${CUT[x.t]}"/>`; it += `<path transform="${t} scale(${c})" d="${CUT[x.t]}" fill="url(#au)"/>`; }
    else if (x.t == 'nap') { const a = -x.w / 2, b = -x.h / 2, m = x.w * .07; sh += `<rect transform="translate(${x.x + 7 * k} ${x.y + 12 * k}) rotate(${r})" x="${a}" y="${b}" width="${x.w}" height="${x.h}" rx="6"/>`; it += `<g transform="${t}"><rect x="${a}" y="${b}" width="${x.w}" height="${x.h}" rx="6" fill="${x.c || '#f4ede3'}"/><rect x="${a + m}" y="${b + m}" width="${x.w - 2 * m}" height="${x.h - 2 * m}" fill="none" stroke="${x.st || '#b88a3e'}" stroke-width="${2.600 * k}" stroke-dasharray="${7 * k} ${5 * k}"/><path d="M${a} ${x.h * .15}L${-a} ${-x.h * .05}" stroke="#000" stroke-opacity=".05" stroke-width="${14 * k}"/></g>`; }
    else if (x.t == 'doily') { const R = x.s / 2; sh += `<circle cx="${x.x + R * .04}" cy="${x.y + R * .07}" r="${R * .96}"/>`; it += `<g transform="translate(${x.x} ${x.y})"><path d="${scal(R, 30, R * .07)}" fill="#fffdf9"/><circle r="${R * .84}" fill="none" stroke="#e6dccf" stroke-width="${R * .05}" stroke-dasharray="${R * .025} ${R * .045}"/><circle r="${R * .71}" fill="none" stroke="#ece3d8" stroke-width="${R * .018}"/><circle r="${R * .6}" fill="none" stroke="#e6dccf" stroke-width="${R * .04}" stroke-dasharray="${R * .02} ${R * .035}"/></g>`; }
    else if (x.t == 'spr') { it += `<g transform="${t} scale(${x.s / 100})"><g fill="${x.pat == 'oak' ? '#7d8a35' : '#4d7f4c'}"><use href="#leaf" transform="rotate(-150)"/><use href="#leaf" transform="rotate(-20)"/><use href="#leaf" transform="translate(-4 16) rotate(105) scale(.8)"/></g><use href="#${x.pat}" transform="scale(1.300)"/><use href="#${x.pat}" transform="translate(36 20) scale(.8)"/></g>`; sh += `<circle cx="${x.x + 8 * k}" cy="${x.y + 12 * k}" r="${x.s * .33}"/>`; }
    else if (x.t == 'bau') { const R = x.s / 2, g = id + 'b' + (n++); df += `<radialGradient id="${g}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${x.c[0]}"/><stop offset="1" stop-color="${x.c[1]}"/></radialGradient>`; sh += `<circle cx="${x.x + R * .15}" cy="${x.y + R * .25}" r="${R}"/>`; it += `<g transform="${t}"><circle r="${R}" fill="url(#${g})"/><ellipse cx="${-R * .36}" cy="${-R * .38}" rx="${R * .28}" ry="${R * .15}" fill="#fff" opacity=".55" transform="rotate(-35 ${-R * .36} ${-R * .38})"/><rect x="${-R * .22}" y="${-R * 1.13}" width="${R * .44}" height="${R * .24}" rx="${R * .05}" fill="url(#au)"/></g>`; }
    else if (x.t == 'tag') { sh += `<rect transform="translate(${x.x + 8 * k} ${x.y + 12 * k}) rotate(${r}) scale(${x.s / 100})" x="-40" y="-70" width="80" height="140"/>`; it += `<g transform="${t} scale(${x.s / 100})"><path d="M-22-70H22L40-52V70H-40V-52Z" fill="#cda877"/><circle cy="-48" r="7" fill="#f4ece0"/><path d="M0-48C-10-80-40-90-70-84" fill="none" stroke="#7a5534" stroke-width="2"/><text y="14" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="34" font-weight="600" fill="#5a2b1c">Sale</text><path d="M-24 30H24" stroke="#5a2b1c" stroke-width="1.500"/></g>`; }
    else if (x.t == 'under') { const R = x.s / 2; sh += `<circle cx="${x.x + R * .06}" cy="${x.y + R * .1}" r="${R * .97}"/>`; it += `<g transform="translate(${x.x} ${x.y})"><circle r="${R}" fill="url(#gl)"/><circle r="${R * .64}" fill="none" stroke="#d8cdbf" stroke-width="${R * .045}"/><circle r="${R * .6}" fill="#f4eee5"/><svg x="${-R * .44}" y="${-R * .44}" width="${R * .88}" height="${R * .88}" viewBox="0 0 200 200">${stampIn('#86675a')}</svg></g>`; }
  }
  const c = o.cl, bg = c ? `<pattern id="${id}c" width="${c[2] ? 44 : 5}" height="${c[2] ? 44 : 5}" patternUnits="userSpaceOnUse">${c[2] ? `<rect width="44" height="44" fill="${c[0]}"/><rect width="44" height="22" fill="${c[1]}" opacity=".26"/><rect width="22" height="44" fill="${c[1]}" opacity=".26"/>` : `<rect width="5" height="5" fill="${c[0]}"/><path d="M0 .6H5M.6 0V5" stroke="${c[1]}" stroke-width=".7" opacity=".45"/>`}</pattern>` : '';
  return `<svg class="scn" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${o.par || 'xMidYMid slice'}" aria-hidden="true"><defs>${bg}${df}<filter id="${id}f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${10 * k}"/></filter><radialGradient id="${id}l" cx=".3" cy=".18" r="1.050"><stop offset="0" stop-color="#fff" stop-opacity="${c ? .2 : .35}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${c ? .24 : .08}"/></radialGradient></defs><rect width="${w}" height="${h}" fill="${c ? `url(#${id}c)` : o.bg || '#efe9e3'}"/><g filter="url(#${id}f)" opacity="${o.so || (c ? .34 : .2)}">${sh}</g>${it}<rect width="${w}" height="${h}" fill="url(#${id}l)"/></svg>`;
}
export const studio = (d: ArtDish, z?: boolean) => scene({ w: 800, h: 1000, items: [{ t: 'dish', d, x: 400, y: z ? 560 : 480, s: z ? 1380 : 600 }] });
export const life = (d: ArtDish) => scene({ w: 800, h: 1000, cl: LIN[d.pattern] || LIN.rose, items: [{ t: 'nap', x: 640, y: 880, w: 460, h: 300, r: -14 }, { t: d.kind == 'cup' ? 'spoon' : 'fork', x: 100, y: 520, s: 540, r: 3 }, { t: 'dish', d, x: 440, y: 470, s: d.kind == 'cup' ? 560 : 650, r: -7 }, { t: 'spr', pat: d.pattern, x: 690, y: 140, s: 110, r: 30 }] });
export const under = () => scene({ w: 800, h: 1000, items: [{ t: 'under', x: 400, y: 480, s: 600 }] });

// The design's own drawn dishes, used as decoration in the hero and collection scenes.
const A = (kind: 'plate' | 'cup', words: string, pattern: string, ink: string): ArtDish => ({ kind, words, pattern, ink });
const SEEDART = [A('cup', 'Dainty As Fuck', 'poin', 'black'), A('plate', 'Kindly Fuck Off', 'rose', 'black'), A('plate', 'Not Today, Arsehole', 'oak', 'brown'), A('cup', 'Kindly Fuck Off', 'holly', 'red'), A('plate', 'Absolute Shit Show', 'blue', 'blue'), A('plate', 'Merry Fucking Christmas', 'poin', 'black'), A('plate', 'Mind Your Own Damn Business', 'rose', 'red'), A('cup', 'Dainty As Fuck', 'blue', 'black'), A('plate', 'Eat Your Damn Supper', 'blue', 'blue'), A('cup', 'This Is Probably Gin', 'rose', 'black'), A('plate', 'Bless This Shit Show', 'oak', 'brown'), A('plate', 'Go Home, Bitches', 'holly', 'red'), A('cup', 'Tea, Bitch?', 'oak', 'brown'), A('plate', 'Nobody Asked You', 'rose', 'black'), A('cup', 'Not Before Coffee', 'blue', 'blue')];
const S = (i: number) => SEEDART[i];
export const HERO = () => scene({ w: 1600, h: 900, par: 'xMaxYMid slice', cl: LIN.ox, so: .5, items: [{ t: 'nap', x: 1290, y: 720, w: 520, h: 360, r: -10, c: '#efe6da' }, { t: 'fork', x: 850, y: 470, s: 440, r: 4 }, { t: 'knife', x: 1530, y: 470, s: 460, r: -3 }, { t: 'dish', d: S(1), x: 1190, y: 440, s: 620, r: -6 }, { t: 'doily', x: 860, y: 110, s: 330 }, { t: 'dish', d: S(7), x: 860, y: 110, s: 250, r: 20 }, { t: 'spr', pat: 'rose', x: 1460, y: 110, s: 150, r: 40 }, { t: 'spr', pat: 'rose', x: 980, y: 830, s: 120, r: -60 }] });
export const HEROM = () => scene({ w: 900, h: 1500, par: 'xMidYMin slice', cl: LIN.ox, so: .5, items: [{ t: 'nap', x: 720, y: 860, w: 440, h: 320, r: -12, c: '#efe6da' }, { t: 'fork', x: 90, y: 520, s: 520, r: 4 }, { t: 'dish', d: S(1), x: 500, y: 500, s: 700, r: -6 }, { t: 'spr', pat: 'rose', x: 800, y: 140, s: 140, r: 40 }, { t: 'doily', x: 180, y: 1080, s: 330 }, { t: 'dish', d: S(7), x: 180, y: 1080, s: 250, r: 20 }] });
export const XMAS = () => scene({ w: 1000, h: 1200, cl: LIN.poin, items: [{ t: 'dish', d: S(5), x: 520, y: 560, s: 780, r: -8 }, { t: 'doily', x: 190, y: 1040, s: 420 }, { t: 'dish', d: S(3), x: 190, y: 1040, s: 320, r: 15 }, { t: 'bau', x: 860, y: 170, s: 130, c: ['#e04a55', '#8f0f1d'] }, { t: 'bau', x: 950, y: 310, s: 88, c: ['#f3dc9b', '#9a671a'] }, { t: 'bau', x: 760, y: 1110, s: 100, c: ['#f3dc9b', '#9a671a'] }, { t: 'spr', pat: 'holly', x: 150, y: 150, s: 170, r: -20 }, { t: 'spr', pat: 'poin', x: 880, y: 1000, s: 150, r: 120 }] });
export const CS: Record<string, () => string> = {
  plates: () => scene({ w: 1200, h: 800, cl: LIN.rose, items: [{ t: 'fork', x: 110, y: 420, s: 430, r: -4 }, { t: 'dish', d: S(13), x: 380, y: 420, s: 560, r: -12 }, { t: 'dish', d: S(6), x: 830, y: 330, s: 520, r: 10 }, { t: 'dish', d: S(8), x: 1060, y: 720, s: 400, r: -4 }] }),
  teacups: () => scene({ w: 1200, h: 800, cl: LIN.blue, items: [{ t: 'doily', x: 300, y: 340, s: 430 }, { t: 'dish', d: S(14), x: 300, y: 340, s: 310, r: -10 }, { t: 'spoon', x: 560, y: 170, s: 300, r: 62 }, { t: 'doily', x: 800, y: 520, s: 450 }, { t: 'dish', d: S(9), x: 800, y: 520, s: 320, r: 12 }, { t: 'dish', d: S(7), x: 1090, y: 190, s: 270, r: -30 }] }),
  christmas: () => scene({ w: 1200, h: 800, cl: LIN.holly, items: [{ t: 'dish', d: S(11), x: 540, y: 410, s: 600, r: -6 }, { t: 'dish', d: S(0), x: 1010, y: 600, s: 300, r: 20 }, { t: 'bau', x: 130, y: 170, s: 110, c: ['#e04a55', '#8f0f1d'] }, { t: 'bau', x: 200, y: 650, s: 80, c: ['#f3dc9b', '#9a671a'] }, { t: 'spr', pat: 'holly', x: 960, y: 150, s: 160, r: 30 }, { t: 'spr', pat: 'poin', x: 150, y: 450, s: 130, r: -40 }] }),
  new: () => scene({ w: 1200, h: 800, cl: LIN.oak, items: [{ t: 'knife', x: 150, y: 420, s: 440, r: 3 }, { t: 'dish', d: S(2), x: 500, y: 420, s: 580, r: 8 }, { t: 'dish', d: S(12), x: 960, y: 300, s: 300, r: -12 }, { t: 'spr', pat: 'oak', x: 960, y: 640, s: 150, r: -20 }] }),
  sale: () => scene({ w: 1200, h: 800, cl: LIN.kraft, items: [{ t: 'dish', d: S(10), x: 470, y: 430, s: 570, r: -5 }, { t: 'dish', d: S(14), x: 900, y: 560, s: 300, r: 14 }, { t: 'tag', x: 980, y: 210, s: 150, r: 12 }] }),
  custom: () => scene({ w: 1600, h: 700, par: 'xMaxYMid slice', cl: LIN.white, items: [{ t: 'fork', x: 700, y: 360, s: 420, r: 4 }, { t: 'nap', x: 1460, y: 130, w: 380, h: 260, r: 12, c: '#f0e2e2', st: '#6e1630' }, { t: 'dish', d: { kind: 'plate', words: 'Your Words Here', pattern: 'blue', ink: 'blue' }, x: 1040, y: 360, s: 560, r: -6 }, { t: 'dish', d: { kind: 'cup', words: 'And Here Too', pattern: 'rose', ink: 'black' }, x: 1400, y: 540, s: 300, r: 10 }] }),
};
export const BAN = (k: string, list: ArtDish[]) => {
  const L = (list.length ? list : SEEDART).slice(0, 4), cl = LIN[({ plates: 'rose', teacups: 'blue', christmas: 'holly', new: 'oak', sale: 'kraft' } as Record<string, string>)[k] || 'ox'];
  return scene({ w: 1600, h: 520, cl, so: .4, items: L.map((d, i) => ({ t: 'dish', d, x: 330 + i * 390, y: i % 2 ? 300 : 230, s: d.kind == 'cup' ? 320 : 420, r: [-8, 12, -4, 9][i] })) });
};
export const AR = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.400" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
