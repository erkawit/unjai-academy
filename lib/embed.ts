/** สร้างที่อยู่เครื่องเล่นจากลิงก์วิดีโอ Facebook หรือ YouTube คืน null ถ้าไม่รู้จัก */
export function videoEmbedUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.replace(/^(www|m|web)\./, '');

  if (host === 'youtu.be' || host === 'youtube.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    const id =
      host === 'youtu.be'
        ? parts[0]
        : ['live', 'shorts', 'embed'].includes(parts[0] ?? '')
          ? parts[1]
          : url.searchParams.get('v');
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (host === 'facebook.com' || host === 'fb.watch') {
    const query = new URLSearchParams({ href: url.toString(), show_text: 'false' });
    return `https://www.facebook.com/plugins/video.php?${query}`;
  }
  return null;
}

export function pageBoxUrl(pageUrl: string): string | null {
  try {
    const url = new URL(pageUrl);
    if (!/(^|\.)facebook\.com$/.test(url.hostname)) return null;
    const query = new URLSearchParams({
      href: url.toString(),
      tabs: 'timeline',
      width: '500',
      height: '640',
      small_header: 'true',
      adapt_container_width: 'true',
      hide_cover: 'false',
      show_facepile: 'false',
    });
    return `https://www.facebook.com/plugins/page.php?${query}`;
  } catch {
    return null;
  }
}
