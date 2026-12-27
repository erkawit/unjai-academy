const ZONE = 'Asia/Bangkok';

/** วันที่ล้วน (YYYY-MM-DD) ไม่มีเขตเวลา จึงอ่านและแสดงเป็น UTC เพื่อไม่ให้วันเลื่อน */
export function thaiDate(value: string, style: 'long' | 'short' = 'long'): string {
  if (!value) return '';
  const plain = /^\d{4}-\d{2}-\d{2}$/.test(value);
  // Facebook ส่งเขตเวลาแบบ +0000 ซึ่งบางเบราว์เซอร์ไม่รับ
  const when = new Date(plain ? `${value}T00:00:00Z` : value.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  if (Number.isNaN(when.getTime())) return '';
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: style === 'long' ? 'numeric' : '2-digit',
    timeZone: plain ? 'UTC' : ZONE,
  }).format(when);
}

export const bangkokDay = (when: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(when);

export function firstLine(value: string, max = 110): string {
  const line = value.trim().split('\n')[0]?.trim() ?? '';
  return line.length > max ? `${line.slice(0, max).trimEnd()}…` : line;
}
