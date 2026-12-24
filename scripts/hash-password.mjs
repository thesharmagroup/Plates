// Usage: node scripts/hash-password.mjs 'the owner password'
// Prints a value for the ADMIN_PASSWORD_HASH secret.
import { webcrypto as c } from 'node:crypto';
const pw = process.argv[2];
if (!pw || pw.length < 12) { console.error('Give a password of at least 12 characters.'); process.exit(1); }
const salt = c.getRandomValues(new Uint8Array(16));
const key = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
const bits = await c.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256);
const b64 = u => Buffer.from(u).toString('base64');
console.log(`pbkdf2_sha256$100000$${b64(salt)}$${b64(new Uint8Array(bits))}`);
