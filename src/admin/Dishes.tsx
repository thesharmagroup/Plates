import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { useStore } from '../store';
import { Img1, W } from '../components/bits';
import { INKS, MAX_PHOTOS, PATTERNS, WORDS_MAX, money, nowPrice, type Product } from '../../shared/catalog';
import { upload } from './photos';

type AP = Product & { isSample: boolean; photoKeys: string[] };
const blank = { words: '', slug: '', kind: 'plate', pattern: 'rose', ink: 'black', tagline: '', description: '', price: '', salePrice: '', christmas: false, featured: false, isNew: true, photoKeys: [] as string[] };
const dollars = (c: number | null) => (c ? String(c / 100) : '');
const cents = (s: string) => { const n = +String(s).replace(/[^\d.]/g, ''); return n ? Math.round(n * 100) : null; };

export default function Dishes() {
  const store = useStore();
  const [items, setItems] = useState<AP[] | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [f, setF] = useState({ ...blank });
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false), [uploading, setUploading] = useState(0);
  const [arm, setArm] = useState<string | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const src = (k: string) => urls[k] || '/img/' + k;
  const form = useRef<HTMLFormElement>(null);
  const load = () => api<AP[]>('/api/admin/products').then(setItems);
  useEffect(() => { load(); }, []);
  const done = () => { load(); store.refresh(); };

  const startEdit = (d: AP | null) => {
    setEdit(d?.id ?? null); setMsg(null);
    if (d) setUrls(u => ({ ...u, ...Object.fromEntries(d.photoKeys.map((k, i) => [k, d.photos[i]])) }));
    setF(d ? { words: d.words, slug: d.slug, kind: d.kind, pattern: d.pattern, ink: d.ink, tagline: d.tagline, description: d.description, price: dollars(d.price), salePrice: dollars(d.salePrice), christmas: d.christmas, featured: d.featured, isNew: d.isNew, photoKeys: d.photoKeys } : { ...blank });
    form.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => form.current?.querySelector<HTMLInputElement>('[name=words]')?.focus({ preventScroll: true }), 300);
  };
  const set = (k: string, v: unknown) => setF(x => ({ ...x, [k]: v }));

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PHOTOS - f.photoKeys.length;
    const list = [...files].slice(0, room);
    if (files.length > room) setMsg({ t: `Up to ${MAX_PHOTOS} photos per dish. The first ${room} were added.`, bad: true });
    setUploading(list.length);
    for (const file of list) {
      try { const r = await upload(file); setUrls(u => ({ ...u, [r.key]: r.url })); setF(x => ({ ...x, photoKeys: [...x.photoKeys, r.key].slice(0, MAX_PHOTOS) })); }
      catch (e) { setMsg({ t: (e as Error).message === 'resize' ? 'That photo could not be opened. Try a JPG or PNG.' : (e as Error).message, bad: true }); }
      setUploading(n => n - 1);
    }
  };
  const move = (i: number, d: number) => setF(x => { const k = [...x.photoKeys]; const j = i + d; if (j < 0 || j >= k.length) return x; [k[i], k[j]] = [k[j], k[i]]; return { ...x, photoKeys: k }; });

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    const body = { ...f, price: cents(f.price), salePrice: cents(f.salePrice) };
    if (!body.price) { setMsg({ t: 'Add a price, like 38.', bad: true }); return; }
    setBusy(true);
    try {
      await api(edit ? `/api/admin/products/${edit}` : '/api/admin/products', { method: edit ? 'PUT' : 'POST', body });
      setMsg({ t: edit ? 'Changes saved. They are live in the shop now.' : 'Added. It is now first in New arrivals.' });
      setEdit(null); setF({ ...blank }); done();
    } catch (x) { setMsg({ t: (x as Error).message, bad: true }); }
    setBusy(false);
  };
  const act = async (fn: () => Promise<unknown>) => { try { await fn(); done(); } catch (x) { setMsg({ t: (x as Error).message, bad: true }); } };

  return <div className="ow">
    <form className="fx" ref={form} onSubmit={save}>
      <h2 style={{ fontSize: 32 }}>{edit ? 'Edit a dish' : 'Add a new dish'}</h2>
      <label className="fld">What it says<input name="words" required maxLength={WORDS_MAX} autoComplete="off" value={f.words} onChange={e => set('words', e.target.value)} /></label>
      <div className="fr"><label className="fld">Dish<select value={f.kind} onChange={e => set('kind', e.target.value)}><option value="plate">Plate</option><option value="cup">Teacup and saucer</option></select></label>
        <label className="fld">Pattern<select value={f.pattern} onChange={e => set('pattern', e.target.value)}>{Object.entries(PATTERNS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label></div>
      <div className="fr"><label className="fld">Lettering<select value={f.ink} onChange={e => set('ink', e.target.value)}>{Object.keys(INKS).map(v => <option key={v} value={v}>{v.replace(/^./, c => c.toUpperCase())}</option>)}</select></label>
        <label className="fld">Short line<input maxLength={70} value={f.tagline} onChange={e => set('tagline', e.target.value)} placeholder="Pink roses and a firm boundary" /></label></div>
      <label className="fld">Description (optional)<textarea maxLength={2000} value={f.description} onChange={e => set('description', e.target.value)} placeholder="Leave empty to use the standard description" /></label>
      <div className="fr"><label className="fld">Price<input required inputMode="decimal" value={f.price} onChange={e => set('price', e.target.value)} placeholder="38" /></label>
        <label className="fld">Sale price (optional)<input inputMode="decimal" value={f.salePrice} onChange={e => set('salePrice', e.target.value)} placeholder="Lower than the price" /></label></div>
      <fieldset><legend>Photos ({f.photoKeys.length} of {MAX_PHOTOS}). The first is the main photo, the second shows on hover.</legend>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))', gap: 10 }}>
          {f.photoKeys.map((k, i) => <div key={k} style={{ display: 'grid', gap: 4 }}><div style={{ aspectRatio: '4/5', overflow: 'hidden', background: '#efe9e3', boxShadow: i === 0 ? '0 0 0 2px var(--ox)' : undefined }}><img className="ph" src={src(k)} alt={`Photo ${i + 1}`} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><button type="button" className="lk" style={{ margin: 0 }} aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)}>←</button><button type="button" className="lk" style={{ margin: 0 }} onClick={() => set('photoKeys', f.photoKeys.filter(x => x !== k))}>Remove</button><button type="button" className="lk" style={{ margin: 0 }} aria-label={`Move photo ${i + 1} later`} disabled={i === f.photoKeys.length - 1} onClick={() => move(i, 1)}>→</button></div></div>)}
        </div>
        {f.photoKeys.length < MAX_PHOTOS && <label className="btn ol" style={{ marginTop: 12, width: 'max-content' }}>{uploading ? `Uploading ${uploading}…` : 'Add photos'}<input type="file" accept="image/*" multiple className="sr" onChange={e => { addPhotos(e.target.files); e.target.value = ''; }} /></label>}
      </fieldset>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 24px' }}>{([['christmas', 'Christmas'], ['featured', 'Featured'], ['isNew', 'New arrival']] as const).map(([k, l]) => <label className="ck" key={k}><input type="checkbox" checked={f[k]} onChange={e => set(k, e.target.checked)} />{l}</label>)}</div>
      {edit && <label className="fld">Web address<input value={f.slug} onChange={e => set('slug', e.target.value)} /><span className="er" style={{ color: 'var(--mut)' }}>/product/{f.slug}</span></label>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}><button className="btn" disabled={busy || uploading > 0}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Add to the shop'}</button>{edit && <button type="button" className="btn ol" onClick={() => startEdit(null)}>Cancel</button>}</div>
      <p className="msg" role="status" style={msg?.bad ? { color: '#a3162d' } : undefined}>{msg?.t}</p>
    </form>
    <div><h2 style={{ fontSize: 32, marginBottom: 14 }}>In the shop ({items?.length ?? '…'})</h2>
      {items?.map(d => <div className="orow" key={d.id}><Img1 p={d} /><div><span><Link to={`/product/${d.slug}`}><W w={d.words} /></Link></span><small>{money(nowPrice(d))}, {d.sold ? 'sold' : d.held ? 'on hold at checkout' : 'in stock'}{d.isSample ? ', sample' : ''}</small></div>
        <div><button className="lk" onClick={() => startEdit(d)}>Edit</button><button className="lk" onClick={() => act(() => api(`/api/admin/products/${d.id}/sold`, { body: { sold: !d.sold } }))}>{d.sold ? 'Restock' : 'Mark sold'}</button>
          <button className="lk" onClick={() => { if (arm !== d.id) { setArm(d.id); setTimeout(() => setArm(a => (a === d.id ? null : a)), 3500); return; } setArm(null); act(() => api(`/api/admin/products/${d.id}`, { method: 'DELETE' })); }}>{arm === d.id ? 'Confirm delete' : 'Delete'}</button></div></div>)}
    </div>
  </div>;
}
