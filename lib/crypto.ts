import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';

const key = (secret: string, purpose: string) =>
  Buffer.from(hkdfSync('sha256', secret, 'unjai-academy', purpose, 32));

export function safeEqual(a: string, b: string): boolean {
  const k = randomBytes(32);
  const digest = (v: string) => createHmac('sha256', k).update(v).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/** ผูกกับรหัสผ่านปัจจุบันด้วย เปลี่ยนรหัสแล้วทุกเครื่องต้องเข้าสู่ระบบใหม่ */
const sessionMac = (expires: string, secret: string, password: string) =>
  createHmac('sha256', key(secret, 'session')).update(`${expires}\n${password}`).digest('base64url');

export function createSession(secret: string, password: string, expiresAt: number): string {
  const expires = String(expiresAt);
  return `${expires}.${sessionMac(expires, secret, password)}`;
}

export function verifySession(token: string, secret: string, password: string, now = Date.now()): boolean {
  const [expires, mac, extra] = token.split('.');
  if (!expires || !mac || extra !== undefined || !/^\d+$/.test(expires)) return false;
  return safeEqual(mac, sessionMac(expires, secret, password)) && Number(expires) > now;
}

export function encrypt(plain: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(secret, 'encrypt'), iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
}

export function decrypt(sealed: string, secret: string): string {
  const raw = Buffer.from(sealed, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key(secret, 'encrypt'), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
}
