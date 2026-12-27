/** ดูชนิดรูปจากเนื้อไฟล์จริง ไม่เชื่อชื่อไฟล์หรือ Content-Type ที่ส่งมา */
export function imageExtension(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  const starts = (signature: number[], at = 0) => signature.every((byte, i) => bytes[at + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return 'jpg';
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  return null;
}
