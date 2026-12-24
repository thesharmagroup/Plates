import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { Art, Arrow, fly } from '../components/bits';
import { life, studio } from '../lib/art';
import { CUSTOM_WORDS_MAX, INKS, NOTE_MAX, PATTERNS, money, type Ink, type Kind, type Pattern } from '../../shared/catalog';

const DRAFT = 'fd-custom';
export default function Custom() {
  const { config, addCustom } = useStore();
  const [f, setF] = useState<{ words: string; kind: Kind; pattern: Pattern; ink: Ink; note: string }>(() => { try { return { words: 'Eat Your Damn Supper', kind: 'plate', pattern: 'blue', ink: 'blue', note: '', ...JSON.parse(sessionStorage.getItem(DRAFT) || '{}') }; } catch { return { words: 'Eat Your Damn Supper', kind: 'plate', pattern: 'blue', ink: 'blue', note: '' }; } });
  const [cv, setCv] = useState(1), [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const cus = useRef<HTMLDivElement>(null);
  const set = (k: keyof typeof f, v: string) => { const x = { ...f, [k]: v }; setF(x); sessionStorage.setItem(DRAFT, JSON.stringify(x)); };
  const x = { ...f, words: f.words.trim() || 'Your Words Here' };
  const html1 = useMemo(() => studio(x), [x.words, x.kind, x.pattern, x.ink]);
  const html2 = useMemo(() => life(x), [x.words, x.kind, x.pattern, x.ink]);
  const CP = config?.customPrices;
  const price = CP?.[f.kind] ?? null;
  const open = !!(CP?.plate || CP?.cup);
  document.title = 'Design your own | Filthy Dishes';
  return <div className="in"><section className="cu"><div className="cuv"><div className="cus" id="cus" ref={cus}><Art html={html1} /><Art html={html2} style={{ opacity: cv == 2 ? 1 : 0 }} /></div>
    <div className="tog" role="group" aria-label="Preview"><button type="button" aria-pressed={cv == 1} onClick={() => setCv(1)}>Studio</button><button type="button" aria-pressed={cv == 2} onClick={() => setCv(2)}>On the table</button></div></div>
    <form className="cuf" id="cf" onSubmit={e => {
      e.preventDefault();
      if (!f.words.trim()) { setMsg({ t: 'Add the words you want on your dish.', bad: true }); (e.currentTarget.elements.namedItem('words') as HTMLInputElement).focus(); return; }
      if (!price) { setMsg({ t: 'Custom orders are not open yet. Check back soon.', bad: true }); return; }
      addCustom({ kind: f.kind, words: f.words.trim(), pattern: f.pattern, ink: f.ink, note: f.note.trim() }); fly(cus.current);
      setMsg({ t: 'Added to your cart. Change the words to design another.' }); sessionStorage.removeItem(DRAFT);
    }}><div><p className="eb">Made to order</p><h1>Design your own dish</h1><p>Pick the dish, the flowers and what it says. Every one is made on real vintage china, so no two are quite the same.</p></div>
      <label className="fld">What it says<input name="words" maxLength={CUSTOM_WORDS_MAX} required autoComplete="off" value={f.words} onChange={e => set('words', e.target.value)} /><span className="er" id="wc" style={{ color: 'var(--mut)' }}>{f.words.length} of {CUSTOM_WORDS_MAX} characters</span></label>
      <fieldset><legend>Dish</legend><div className="opts big">{([['plate', 'Plate'], ['cup', 'Teacup and saucer']] as const).map(([v, l]) => <label key={v}><input type="radio" name="kind" value={v} checked={f.kind == v} onChange={() => set('kind', v)} /><span><b>{l}</b>{CP?.[v] ? money(CP[v]) : 'Price coming soon'}</span></label>)}</div></fieldset>
      <fieldset><legend>Flowers</legend><div className="opts">{Object.entries(PATTERNS).map(([k, v]) => <label key={k}><input type="radio" name="pat" value={k} checked={f.pattern == k} onChange={() => set('pattern', k)} /><span><svg viewBox="-28 -28 56 56" aria-hidden="true"><use href={`#${k}`} /></svg>{v}</span></label>)}</div></fieldset>
      <fieldset><legend>Lettering</legend><div className="opts">{Object.entries(INKS).map(([k, c]) => <label key={k}><input type="radio" name="ink" value={k} checked={f.ink == k} onChange={() => set('ink', k)} /><span><i className="dot" style={{ background: c }}></i>{k.replace(/^./, x => x.toUpperCase())}</span></label>)}</div></fieldset>
      <label className="fld">Notes for the maker (optional)<textarea name="note" maxLength={NOTE_MAX} placeholder="A name, a date, or anything else" value={f.note} onChange={e => set('note', e.target.value)}></textarea></label>
      <div className="row"><span className="pr" id="cp">{price ? money(price) : ''}</span><button className="btn" disabled={!!config && !open}>{config && !open ? 'Opening soon' : <>Add to cart <Arrow /></>}</button></div><p className="msg" id="cm" role="status" style={msg?.bad ? { color: '#a3162d' } : undefined}>{msg?.t}</p></form></section></div>;
}
