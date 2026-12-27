import 'server-only';
import { cookies } from 'next/headers';
import { createSession, safeEqual, verifySession } from './crypto';

const COOKIE = 'unjai_admin';
const MAX_AGE = 60 * 60 * 24 * 7;

/** คืนค่า null ถ้ายังตั้งค่าไม่ครบหรือสั้นเกินไป ระบบจะไม่เปิดให้เข้าหลังบ้าน */
export function authConfig(): { password: string; secret: string } | null {
  const password = process.env.ADMIN_PASSWORD ?? '';
  const secret = process.env.AUTH_SECRET ?? '';
  return password.length >= 12 && secret.length >= 32 ? { password, secret } : null;
}

export async function isAdmin(): Promise<boolean> {
  const config = authConfig();
  const token = (await cookies()).get(COOKIE)?.value;
  return Boolean(config && token && verifySession(token, config.secret, config.password));
}

export function checkPassword(input: string): boolean {
  const config = authConfig();
  return Boolean(config && safeEqual(input, config.password));
}

export async function startSession() {
  const config = authConfig();
  if (!config) throw new Error('auth is not configured');
  (await cookies()).set(
    COOKIE,
    createSession(config.secret, config.password, Date.now() + MAX_AGE * 1000),
    {
      httpOnly: true,
      secure: Boolean(process.env.VERCEL),
      sameSite: 'strict',
      path: '/',
      maxAge: MAX_AGE,
    },
  );
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const jsonError = (message: string, status: number) =>
  Response.json({ error: message }, { status });

/** ตรวจว่าคำขอมาจากเว็บเราเอง ใช้กับทุกคำขอที่เปลี่ยนข้อมูล */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** คืน Response เมื่อไม่ผ่าน, null เมื่อผ่าน */
export async function guard(request: Request): Promise<Response | null> {
  if (request.method !== 'GET' && !sameOrigin(request)) return jsonError('คำขอไม่ถูกต้อง', 403);
  if (!(await isAdmin())) return jsonError('กรุณาเข้าสู่ระบบใหม่', 401);
  return null;
}
