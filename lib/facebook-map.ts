export type FacebookPost = { id: string; text: string; createdAt: string; url: string; image: string };
export type FacebookPhoto = { id: string; src: string; url: string; caption: string };
export type FacebookVideo = { id: string; title: string; url: string };

/** Graph API ส่งลิงก์วิดีโอมาเป็นพาธ เช่น /page/videos/123/ */
export const absoluteUrl = (value: string) => new URL(value, 'https://www.facebook.com').toString();

export const mapPosts = (rows: any[]): FacebookPost[] =>
  rows
    .filter((row) => row.permalink_url && (row.message || row.full_picture))
    .map((row) => ({
      id: row.id,
      text: row.message ?? '',
      createdAt: row.created_time,
      url: absoluteUrl(row.permalink_url),
      image: row.full_picture ?? '',
    }));

/** เลือกรูปที่เล็กที่สุดที่ยังกว้างพอ เพื่อไม่ให้หน้าเว็บโหลดไฟล์ต้นฉบับ */
export const mapPhotos = (rows: any[]): FacebookPhoto[] =>
  rows.flatMap((row) => {
    const images = [...(row.images ?? [])].sort((a, b) => a.width - b.width);
    const best = images.find((image) => image.width >= 700) ?? images.at(-1);
    return best
      ? [{ id: row.id, src: best.source, url: absoluteUrl(row.link ?? `/${row.id}`), caption: row.name ?? '' }]
      : [];
  });

export const mapVideos = (rows: any[]): FacebookVideo[] =>
  rows
    .filter((row) => row.permalink_url)
    .map((row) => ({
      id: row.id,
      title: row.title || (row.description ?? '').split('\n')[0].slice(0, 120),
      url: absoluteUrl(row.permalink_url),
    }));
