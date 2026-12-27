import { z } from 'zod';

/** ลิงก์ที่ยอมให้แสดงบนเว็บ กัน javascript: และรูปแบบอื่นที่รันโค้ดได้ */
export function isSafeLink(value: string): boolean {
  return value === '' || /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(value);
}

const text = z.string().trim().max(300).default('');
const longText = z.string().trim().max(20000).default('');
const link = z
  .string()
  .trim()
  .max(1000)
  .refine(isSafeLink, 'ลิงก์ต้องขึ้นต้นด้วย https://')
  .default('');
const webUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === '' || /^https?:\/\//i.test(v), 'ลิงก์ต้องขึ้นต้นด้วย https://')
  .default('');
const image = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === '' || /^(https:\/\/|\/(?!\/))/i.test(v), 'ที่อยู่รูปไม่ถูกต้อง')
  .default('');
const date = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'วันที่ไม่ถูกต้อง')
  .default('');
const time = z
  .string()
  .regex(/^(\d{2}:\d{2})?$/, 'เวลาไม่ถูกต้อง')
  .default('');
const score = z
  .string()
  .trim()
  .regex(/^\d{0,2}$/, 'สกอร์ต้องเป็นตัวเลข')
  .default('');

export const SECTION_KEYS = [
  'about',
  'programs',
  'matches',
  'news',
  'videos',
  'gallery',
  'facilities',
  'staff',
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const contentSchema = z.object({
  site: z
    .object({
      name: text,
      nickname: text,
      motto: text,
      description: longText,
      logo: image,
    })
    .prefault({}),
  hero: z
    .object({
      title: text,
      text: longText,
      image,
      primaryLabel: text,
      primaryLink: link,
      secondaryLabel: text,
      secondaryLink: link,
    })
    .prefault({}),
  about: z
    .object({
      title: text,
      body: longText,
      image,
      calloutTitle: text,
      calloutText: longText,
      pillars: z.array(z.object({ title: text, subtitle: text, text: longText })).max(6).default([]),
    })
    .prefault({}),
  programs: z
    .object({
      title: text,
      intro: longText,
      items: z
        .array(
          z.object({ name: text, ages: text, schedule: text, fee: text, text: longText, image }),
        )
        .max(30)
        .default([]),
    })
    .prefault({}),
  matches: z
    .object({
      title: text,
      items: z
        .array(
          z.object({
            date,
            time,
            team: text,
            opponent: text,
            competition: text,
            venue: text,
            ourScore: score,
            theirScore: score,
          }),
        )
        .max(300)
        .default([]),
    })
    .prefault({}),
  news: z
    .object({
      title: text,
      items: z
        .array(
          z.object({
            id: z.string().regex(/^[a-z0-9-]{4,60}$/),
            title: text,
            date,
            image,
            body: longText,
            published: z.boolean().default(false),
          }),
        )
        .max(500)
        .default([]),
    })
    .prefault({}),
  videos: z
    .object({
      title: text,
      items: z.array(z.object({ title: text, url: webUrl })).max(60).default([]),
    })
    .prefault({}),
  gallery: z
    .object({
      title: text,
      items: z.array(z.object({ image, caption: text })).max(200).default([]),
    })
    .prefault({}),
  facilities: z
    .object({
      title: text,
      items: z.array(z.object({ title: text, text: longText, image })).max(30).default([]),
    })
    .prefault({}),
  staff: z
    .object({
      title: text,
      items: z
        .array(z.object({ name: text, role: text, credential: text, quote: longText, photo: image }))
        .max(60)
        .default([]),
    })
    .prefault({}),
  contact: z
    .object({
      title: text,
      text: longText,
      address: longText,
      mapUrl: webUrl,
      phone: text,
      email: text,
      line: webUrl,
      facebook: webUrl,
      instagram: webUrl,
      tiktok: webUrl,
      youtube: webUrl,
    })
    .prefault({}),
  facebook: z
    .object({
      pageUrl: webUrl,
      liveUrl: webUrl,
      liveTitle: text,
      showPosts: z.boolean().default(true),
      showPhotos: z.boolean().default(true),
      showVideos: z.boolean().default(true),
      showLive: z.boolean().default(true),
      showPageBox: z.boolean().default(true),
      hiddenPostIds: z.array(z.string().max(100)).max(1000).default([]),
    })
    .prefault({}),
  layout: z
    .array(z.object({ key: z.enum(SECTION_KEYS), visible: z.boolean().default(true) }))
    .default([]),
});

export type Content = z.infer<typeof contentSchema>;

/** เติมส่วนที่ขาดและตัดตัวซ้ำ เพื่อให้ข้อมูลเก่าใช้ได้เมื่อมีส่วนใหม่เพิ่มเข้ามา */
export function normalizeLayout(layout: Content['layout']): Content['layout'] {
  const seen = new Set<SectionKey>();
  const kept = layout.filter(({ key }) => !seen.has(key) && seen.add(key));
  const missing = SECTION_KEYS.filter((key) => !seen.has(key));
  return [...kept, ...missing.map((key) => ({ key, visible: true }))];
}

export function parseContent(raw: unknown): Content {
  const content = contentSchema.parse(raw);
  return { ...content, layout: normalizeLayout(content.layout) };
}

/** เนื้อหาจากเว็บไซต์เดิม ใช้จนกว่าจะมีการบันทึกครั้งแรกจากหลังบ้าน */
export const defaultContent: Content = parseContent({
  site: {
    name: 'UNJAI FOOTBALL ACADEMY',
    nickname: 'The Grey Lions',
    motto: 'Where Dreams Become Reality.',
    description:
      'อุ่นใจ ฟุตบอล อะคาเดมี สถาบันพัฒนาและฝึกหัดนักฟุตบอลเยาวชน จังหวัดอุดรธานี ยึดหลักทักษะ วินัย และอนาคต',
    logo: '/img/logo.webp',
  },
  hero: {
    title: 'พลังแห่งศรัทธา\nสู่ความสำเร็จที่แท้จริง',
    text: 'สถาบันพัฒนาและฝึกหัดนักฟุตบอลเยาวชน จังหวัดอุดรธานี เราไม่ได้สร้างแค่นักฟุตบอล แต่เราสร้างผู้นำที่แข็งแกร่งทั้งร่างกายและจิตใจ',
    primaryLabel: 'ติดต่อสมัครฝึกซ้อม',
    primaryLink: '#contact',
    secondaryLabel: 'รู้จักอะคาเดมีของเรา',
    secondaryLink: '#about',
  },
  about: {
    title: 'ปฐมบทแห่งความมุ่งมั่น',
    body: 'จากรากฐานที่แข็งแกร่งของโรงเรียนอนุบาลอุ่นใจ สู่การยกระดับความเชื่อมั่นใน UNJAI ACADEMY เราขับเคลื่อนด้วยพลังแห่งสัญลักษณ์ "สิงโตสีเทา" (The Grey Lions) ที่สะท้อนถึงความน่าเกรงขาม ความเป็นผู้นำที่สุขุม และความน่าเชื่อถือระดับสูงสุด\n\nระบบของเราออกแบบมาเพื่อปลุกพลังแฝงในตัวนักกีฬา โดยยึดหลักทักษะ (Skills) วินัย (Discipline) และอนาคต (Future) เป็นเข็มทิศนำทางสู่เส้นทางอาชีพอย่างยั่งยืน',
    calloutTitle: 'เราไม่ได้สร้างแค่นักฟุตบอล แต่เราสร้างผู้นำ',
    calloutText: 'แข็งแกร่งทั้งร่างกายและจิตใจ ด้วยมาตรฐานระดับสากลและเทคโนโลยีที่ทันสมัย',
    pillars: [
      { title: 'ทักษะ', subtitle: 'Skills' },
      { title: 'วินัย', subtitle: 'Discipline' },
      { title: 'อนาคต', subtitle: 'Future' },
    ],
  },
  programs: { title: 'หลักสูตรและรุ่นอายุ' },
  matches: { title: 'ตารางแข่งขันและผลการแข่งขัน' },
  news: { title: 'ข่าวสารและกิจกรรม' },
  videos: { title: 'วิดีโอจากสนาม' },
  gallery: { title: 'ภาพกิจกรรม' },
  facilities: {
    title: 'อาณาจักรแห่งการฝึกซ้อม',
    items: [
      { title: 'FIFA Quality Pro', text: '3 สนามมาตรฐาน พร้อมระบบไฟส่องสว่างทรงพลัง' },
      { title: 'ศูนย์ฟิตเนสกีฬา', text: 'เสริมสร้างความแข็งแกร่งโดยผู้เชี่ยวชาญเวชศาสตร์การกีฬา' },
      { title: 'Tactical Room', text: 'ห้องวิเคราะห์เกมพร้อมจอ Interactive เพื่อความเฉียบขาด' },
      { title: 'คลับเฮาส์พรีเมียม', text: 'พื้นที่รวมพลังและผ่อนคลายสำหรับครอบครัวและนักกีฬา' },
    ],
  },
  staff: {
    title: 'ผู้บริหารและทีมผู้ฝึกสอน',
    items: [
      {
        name: 'นายเอกวิทย์ ลาดล้าย',
        role: 'Academy Director & Founder',
        quote:
          'ขับเคลื่อนองค์กรด้วยความทันสมัย นำแนวคิด Data-Driven มาประยุกต์ใช้อย่างเป็นรูปธรรม เพื่อประเมินและดึงศักยภาพสูงสุดของนักกีฬาออกมา',
      },
      { name: 'หัวหน้าผู้ฝึกสอน', role: 'Head Coach', credential: 'ผู้เชี่ยวชาญระดับ AFC Pro License' },
    ],
  },
  contact: {
    title: 'มาเป็นส่วนหนึ่งของสิงโตสีเทา',
    text: 'สอบถามการสมัคร ตารางฝึกซ้อม หรือนัดเข้าชมอะคาเดมีได้ทุกช่องทาง',
    address: 'จังหวัดอุดรธานี ประเทศไทย',
    email: 'contact@unjaifootball.academy',
    facebook: 'https://www.facebook.com/share/1ABsH95x1a/',
  },
  facebook: { pageUrl: 'https://www.facebook.com/UnjaiAcademy' },
});
