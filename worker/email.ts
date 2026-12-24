import { clean, money } from '../shared/catalog';
import type { Env } from './env';

const escH = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export async function sendEmail(env: Env, to: string, subject: string, text: string) {
  const html = `<div style="font:15px/1.6 Georgia,serif;color:#231b1e;max-width:560px">${escH(text).replace(/\n/g, '<br>')}</div>`;
  let status = 'logged';
  if (env.RESEND_API_KEY && to) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text, html, reply_to: env.OWNER_EMAIL || undefined }),
      });
      status = r.ok ? 'sent' : `failed ${r.status}`;
    } catch (e) { status = 'failed'; }
  } else {
    console.log(`[email not sent: no RESEND_API_KEY] to=${to} subject=${subject}\n${text}`);
  }
  await env.DB.prepare('INSERT INTO email_log (to_addr, subject, body, status, at) VALUES (?, ?, ?, ?, ?)').bind(to, subject, text, status, Date.now()).run();
}

interface OrderForMail {
  number: number; name: string; email: string; phone: string; address: Record<string, string>; shipping_label: string;
  subtotal_cents: number; shipping_cents: number; tax_cents: number; total_cents: number;
  items: { words: string; kind: string; custom: number; pattern: string; ink: string; note: string; price_cents: number }[];
}

function body(o: OrderForMail, forOwner: boolean) {
  const kind = (k: string) => (k === 'cup' ? 'Teacup and saucer' : 'Plate');
  const lines = o.items.map(i => {
    const w = forOwner ? i.words : clean(i.words);
    let s = `- "${w}", ${kind(i.kind)}${i.custom ? ' (made to order)' : ''}: ${money(i.price_cents)}`;
    if (i.custom) s += `\n  Flowers: ${i.pattern}. Lettering: ${i.ink}.${i.note ? `\n  Notes: ${i.note}` : ''}`;
    return s;
  });
  const a = o.address;
  return [
    forOwner ? `New order #${o.number} from ${o.name} (${o.email}${o.phone ? ', ' + o.phone : ''}).` : `Hi ${o.name.split(' ')[0]},\n\nThanks for your order. Here is what you bought.`,
    '', `Order #${o.number}`, ...lines, '',
    `Subtotal: ${money(o.subtotal_cents)}`, `Shipping (${o.shipping_label}): ${money(o.shipping_cents)}`, `Tax: ${money(o.tax_cents)}`, `Total: ${money(o.total_cents)} CAD`,
    '', 'Shipping to:', `${o.name}`, `${a.line1}${a.line2 ? ', ' + a.line2 : ''}`, `${a.city}, ${a.province} ${a.postal}`, 'Canada',
    '', forOwner ? 'Open the orders list in the store admin to update its status.' : 'We will email you again when it ships. Reply to this email with any questions.\n\nFilthy Dishes',
  ].join('\n');
}

export async function orderEmails(env: Env, o: OrderForMail) {
  await sendEmail(env, o.email, `Your Filthy Dishes order #${o.number}`, body(o, false));
  if (env.OWNER_EMAIL) await sendEmail(env, env.OWNER_EMAIL, `New order #${o.number}: ${money(o.total_cents)}`, body(o, true) + `\n\n${env.SITE_URL}/admin/orders`);
  else console.log('[owner alert skipped: OWNER_EMAIL not set]');
}

export async function shippedEmail(env: Env, o: { number: number; name: string; email: string }) {
  await sendEmail(env, o.email, `Your Filthy Dishes order #${o.number} has shipped`, `Hi ${o.name.split(' ')[0]},\n\nYour order #${o.number} is on its way.\n\nFilthy Dishes`);
}
