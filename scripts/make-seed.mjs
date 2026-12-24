// Builds seed/sample-dishes.sql from the 16 sample dishes in the approved design.
// Every row is marked is_sample = 1, so launch day removes them with one command.
import fs from 'node:fs';
const BAD = /[a-z]*(?:fuck|shit)[a-z]*|\b(?:cunt|bitch|bastard|arse|arsehole|ass|asshole|damn|piss|prick|dick|tit|twat|bollocks)(?:s|es|ed|y)?\b/gi;
const slugify = s => s.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
const P = (id, kind, words, pat, ink, price, tag, o = {}) => ({ id, kind, words, pat, ink, price, tag, ...o });
const SEED = [
P('s1','cup','Dainty As Fuck','poin','black',32,'Poinsettias, a gold rim and very good manners.',{xmas:1,isNew:1,feat:1}),
P('s2','plate','Kindly Fuck Off','rose','black',38,'Pink roses for the politest way to say it.',{isNew:1,feat:1}),
P('s3','plate','Not Today, Arsehole','oak','brown',38,'Autumn leaves and a firm boundary.',{isNew:1}),
P('s4','cup','Kindly Fuck Off','holly','red',32,'Holly berries and a festive warning.',{xmas:1,isNew:1}),
P('s5','plate','Absolute Shit Show','blue','blue',36,'Forget-me-nots, for the days you would rather forget.',{isNew:1}),
P('s6','plate','Merry Fucking Christmas','poin','black',42,'The centrepiece of a very honest Christmas dinner.',{xmas:1,isNew:1,feat:1}),
P('s7','plate','Mind Your Own Damn Business','rose','red',44,'For the relative who asks too many questions.'),
P('s8','cup','Dainty As Fuck','blue','black',28,'Blue florals, a delicate handle, a filthy mouth.',{was:34}),
P('s9','plate','Eat Your Damn Supper','blue','blue',38,'Dinner time, non-negotiable.'),
P('s10','cup','This Is Probably Gin','rose','black',30,'It is not tea.'),
P('s11','plate','Bless This Shit Show','oak','brown',30,'A blessing for the whole household.',{was:40}),
P('s12','plate','Go Home, Bitches','holly','red',40,'For the end of the party.',{xmas:1}),
P('s13','cup','Tea, Bitch?','oak','brown',32,'Hospitality, but make it honest.'),
P('s14','plate','Nobody Asked You','rose','black',34,'Roses for unsolicited advice.',{was:42}),
P('s15','cup','Not Before Coffee','blue','blue',26,'Morning rules, in gold trim.',{was:32}),
P('s16','plate','Classy As Fuck','rose','black',38,'Gone to a good home.',{sold:1})];
const q = s => `'${String(s).replace(/'/g, "''")}'`;
const used = new Set();
const now = Date.UTC(2026, 11, 1);
const rows = SEED.map((d, i) => {
  let slug = slugify(d.words.replace(BAD, ' '));
  if (used.has(slug)) slug += '-' + (d.kind === 'cup' ? 'teacup' : 'plate');
  for (let n = 2; used.has(slug); n++) slug = slug.replace(/-\d+$/, '') + '-' + n;
  used.add(slug);
  const price = (d.was || d.price) * 100, sale = d.was ? d.price * 100 : 'NULL';
  return `(${q(d.id)}, ${q(slug)}, ${q(d.words)}, ${q(d.kind)}, ${q(d.pat)}, ${q(d.ink)}, ${q(d.tag)}, '', ${price}, ${sale}, '[]', ${d.xmas ? 1 : 0}, ${d.feat ? 1 : 0}, ${d.isNew ? 1 : 0}, ${d.sold ? 1 : 0}, ${now + (SEED.length - i) * 3600e3}, 1)`;
});
fs.writeFileSync('seed/sample-dishes.sql', `-- Sample dishes from the approved design. Removed at launch: DELETE FROM products WHERE is_sample = 1;
INSERT OR IGNORE INTO products (id, slug, words, kind, pattern, ink, tagline, description, price_cents, sale_price_cents, photos, christmas, featured, is_new, sold, added_at, is_sample) VALUES
${rows.join(',\n')};
`);
console.log([...used].join(' '));
