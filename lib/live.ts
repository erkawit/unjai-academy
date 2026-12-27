import 'server-only';
import { getContent } from './data';
import { videoEmbedUrl } from './embed';
import { getPageLive } from './facebook';

export type Live = { title: string; url: string; embedUrl: string };

/** ลิงก์ไลฟ์ที่ใส่เองในหลังบ้านมาก่อน แล้วจึงตรวจจากเพจอัตโนมัติ */
export async function getLive(): Promise<Live | null> {
  const { facebook } = await getContent();
  const found = facebook.liveUrl
    ? { title: facebook.liveTitle, url: facebook.liveUrl }
    : facebook.showLive
      ? await getPageLive()
      : null;
  const embedUrl = found && videoEmbedUrl(found.url);
  return found && embedUrl ? { ...found, title: found.title || 'ถ่ายทอดสด', embedUrl } : null;
}
