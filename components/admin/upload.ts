const MAX_SIDE = 2000;

export async function api<T = any>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError('เชื่อมต่ออินเทอร์เน็ตไม่ได้ ข้อมูลยังไม่ถูกบันทึก');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(data?.error ?? 'ระบบขัดข้อง กรุณาลองใหม่', data?.path, response.status);
  return data;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly path?: (string | number)[],
    readonly status?: number,
  ) {
    super(message);
  }
}

/** ย่อรูปในเบราว์เซอร์ก่อนส่ง เพื่อให้หน้าเว็บโหลดเร็วและไม่เกินขนาดที่เซิร์ฟเวอร์รับได้ */
export async function uploadImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ApiError('เปิดรูปนี้ไม่ได้ กรุณาใช้ไฟล์ JPG, PNG หรือ WebP');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  let blob = await encode('image/webp');
  // Safari บางรุ่นเข้ารหัส WebP ไม่ได้ และจะส่ง PNG กลับมาแทน
  if (blob?.type !== 'image/webp' && file.type !== 'image/png') blob = await encode('image/jpeg');
  if (!blob) throw new ApiError('ย่อรูปไม่สำเร็จ กรุณาลองรูปอื่น');
  return (await api<{ url: string }>('/api/admin/upload', { method: 'POST', body: blob })).url;
}
