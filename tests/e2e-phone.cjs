const { chromium, devices } = require('playwright');
// Phone-size end-to-end test. Needs `npm run dev` running with DEV_FAKE_STRIPE=1 and the local
// test settings loaded (npm run db:test-settings:local). Run: node tests/e2e-phone.cjs
// Admin password is the one in your .dev.vars; set ADMIN_PW to it.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'test-shots'); fs.mkdirSync(OUT, { recursive: true });
const B = process.env.BASE || 'http://localhost:5173', S = n => path.join(OUT, `m-${n}.png`);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const step = m => console.log('✓', m);
  const fill = async () => {
    for (const [n, v] of Object.entries({ email: 'test.buyer@example.com', phone: '709 555 0123', first: 'Test', last: 'Buyer', addr: '1 Water St', city: "St. John's", postal: 'A1C 5M2' })) await p.fill(`[name=${n}]`, v);
    await p.selectOption('[name=prov]', 'Newfoundland and Labrador');
  };

  // 1. Buy a one-of-a-kind dish
  await p.goto(B + '/shop/plates'); await p.waitForSelector('.pc');
  await p.selectOption('#so', 'lo'); await p.screenshot({ path: S('1-shop') });
  await p.goto(B + '/product/kindly-off'); await p.waitForSelector('.pinfo h1');
  await p.screenshot({ path: S('2-product') });
  await p.click('.pa .btn:not(.sq)'); await p.waitForTimeout(900);
  step('added "Kindly F*** Off" to cart: badge=' + await p.textContent('#cn'));
  await p.goto(B + '/cart'); await p.screenshot({ path: S('3-cart') });
  await p.click('.sum .btn'); await p.waitForSelector('#co');
  await fill(); await p.waitForSelector('[name=rate]');
  await p.screenshot({ path: S('4-checkout'), fullPage: true });
  await p.click('#co .btn'); await p.waitForURL(/fake-stripe/);
  const held = await (await fetch(B + '/api/products')).json();
  step('dish held during checkout: ' + held.find(x => x.slug === 'kindly-off').held);
  await p.fill('[name=card]', '4242424242424242'); await p.screenshot({ path: S('5-pay') });
  await p.click('button'); await p.waitForURL(/checkout\/success/); await p.waitForSelector('text=Your order is in', { timeout: 20000 });
  await p.screenshot({ path: S('6-success') });
  const after = await (await fetch(B + '/api/products')).json();
  step('dish sold after webhook: ' + after.find(x => x.slug === 'kindly-off').sold + '; cart badge="' + await p.textContent('#cn') + '"');

  // 2. Custom dish
  await p.goto(B + '/design-your-own'); await p.waitForSelector('#cf');
  await p.fill('[name=words]', 'Bless This Damn Kitchen');
  await p.check('[name=kind][value=cup]'); await p.check('[name=pat][value=holly]'); await p.check('[name=ink][value=red]');
  await p.fill('[name=note]', 'For Mum, 70th birthday');
  await p.screenshot({ path: S('7-custom') });
  await p.click('#cf .btn'); await p.waitForSelector('text=Added to your cart.');
  await p.goto(B + '/checkout'); await p.waitForSelector('#co'); await fill(); await p.waitForSelector('[name=rate]');
  await p.click('#co .btn'); await p.waitForURL(/fake-stripe/);
  await p.fill('[name=card]', '4242424242424242'); await p.click('button');
  await p.waitForSelector('text=Your order is in', { timeout: 20000 }); step('custom order paid');

  // 3. Owner adds a dish from the admin, with a phone photo
  await p.goto(B + '/admin'); await p.fill('[type=password]', 'wrong-password'); await p.click('main form .btn');
  await p.waitForSelector('text=That password is not right'); step('wrong password refused');
  await p.fill('[type=password]', process.env.ADMIN_PW || 'local-test-password-123'); await p.click('main form .btn');
  await p.waitForSelector('text=Add a new dish');
  await p.fill('[name=words]', 'Wash Your Own Damn Dishes'); await p.fill('[placeholder="Pink roses and a firm boundary"]', 'A gentle reminder in forget-me-nots.');
  await p.locator('select').nth(1).selectOption('blue'); await p.locator('[placeholder="38"]').fill('41');
  await p.setInputFiles('input[type=file]', [__dirname + '/phone-photo.jpg']);
  await p.waitForSelector('img[alt="Photo 1"]', { timeout: 20000 });
  await p.screenshot({ path: S('8-admin-form'), fullPage: true });
  await p.click('text=Add to the shop'); await p.waitForSelector('text=Added. It is now first in New arrivals.');
  const np = (await (await fetch(B + '/api/products')).json()).find(x => x.words === 'Wash Your Own Damn Dishes');
  step('new dish live at /product/' + np.slug + ' with photo ' + np.photos[0]);
  const img = await fetch(B + np.photos[0]); step(`photo served: ${img.headers.get('content-type')}, ${(await img.arrayBuffer()).byteLength} bytes`);
  await p.goto(B + '/shop/new'); await p.waitForSelector('.pc img.ph'); await p.screenshot({ path: S('9-shop-with-photo') });
  await p.goto(B + '/admin/orders'); await p.waitForSelector('text=Order #'); await p.screenshot({ path: S('10-orders'), fullPage: true });
  await p.goto(B + '/product/' + np.slug); await p.waitForSelector('.gm img'); await p.screenshot({ path: S('11-product-photo') });
  if (errs.length) console.log('PAGE ERRORS:\n' + errs.join('\n'));
  await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
