import { authConfig, checkPassword, endSession, jsonError, sameOrigin, startSession } from '../../../../lib/auth';

const WINDOW = 15 * 60 * 1000;
const LIMIT = 10;
const failures = new Map<string, { count: number; until: number }>();

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError('คำขอไม่ถูกต้อง', 403);
  if (!authConfig()) return jsonError('ยังไม่ได้ตั้งค่า ADMIN_PASSWORD และ AUTH_SECRET', 503);

  // นับแยกตามเซิร์ฟเวอร์แต่ละตัว ช่วยชะลอการเดารหัส ส่วนด่านหลักคือรหัสผ่านที่ยาว
  const ip = request.headers.get('x-real-ip') ?? 'local';
  const now = Date.now();
  for (const [key, value] of failures) if (value.until < now) failures.delete(key);
  const record = failures.get(ip);
  if (record && record.count >= LIMIT) return jsonError('ลองผิดหลายครั้งเกินไป กรุณารอ 15 นาที', 429);

  const { password } = await request.json().catch(() => ({}));
  if (typeof password !== 'string' || !checkPassword(password)) {
    failures.set(ip, { count: (record?.count ?? 0) + 1, until: now + WINDOW });
    return jsonError('รหัสผ่านไม่ถูกต้อง', 401);
  }
  failures.delete(ip);
  await startSession();
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return jsonError('คำขอไม่ถูกต้อง', 403);
  await endSession();
  return Response.json({ ok: true });
}
