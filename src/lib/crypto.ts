/** Local-only password hashing (PBKDF2-SHA256). Passwords never leave the device. */
const enc = new TextEncoder();

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));

export function newSalt(): string {
  const s = new Uint8Array(16);
  crypto.getRandomValues(s);
  return toHex(s.buffer);
}

export async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: 120_000 }, key, 256);
  return toHex(bits);
}

export async function verifyPassword(password: string, saltHex: string, hash: string): Promise<boolean> {
  const h = await hashPassword(password, saltHex);
  if (h.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}
