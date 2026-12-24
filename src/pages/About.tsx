import { Link } from 'react-router';
import { Arrow, Raw } from '../components/bits';
import { stamp } from '../lib/art';
import { ETSY, FB } from '../components/Layout';
export default function About() {
  document.title = 'About | Filthy Dishes';
  return <div className="in"><section className="abp"><div><p className="eb">Our story</p><h1 className="pt" style={{ marginBottom: 0 }}>A little sweary and a <em>little skeety.</em></h1><p>Filthy Dishes upcycles and repurposes vintage china dishes. Plates and teacups that spent decades on their best behaviour get a second life, and a few new words.</p><p>The florals, the gold rims and the gentle wear all stay. What changes is what they say.</p><div className="find"><Link className="btn" to="/shop">Shop the dishes <Arrow /></Link><a className="btn ol" href={FB} target="_blank" rel="noopener">Facebook</a><a className="btn ol" href={ETSY} target="_blank" rel="noopener">Etsy</a></div></div><Raw html={stamp()} /></section>
    <ol className="steps">{[['Rescued', 'Every piece starts as real vintage china, found and brought home.'], ['Rewritten', 'Then it gets something to say. The pattern stays right where it was.'], ['Rehomed', 'No two dishes turn up the same way twice. When one is gone, it is gone.']].map(([h, p], i) => <li key={h} className="rv" style={{ ['--d' as string]: `${i * .1}s` }}><b>Step {i + 1}</b><h3>{h}</h3><p>{p}</p></li>)}</ol></div>;
}
