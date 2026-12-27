import type { Content } from '../../lib/content';

type Base = { key: string; label: string; hint?: string };
export type Field =
  | (Base & { kind: 'text' | 'area' | 'image' | 'date' | 'time' | 'url' | 'score' | 'toggle' })
  | (Base & {
      kind: 'list';
      /** คำเรียกหนึ่งรายการ ใช้บนปุ่มเพิ่ม */
      noun: string;
      /** ช่องที่ใช้เป็นหัวรายการตอนย่อ เรียงตามลำดับที่ต้องการ */
      titleKeys: string[];
      fields: Field[];
      create?: () => Record<string, unknown>;
      /** เพิ่มรายการใหม่ไว้บนสุด */
      newestFirst?: boolean;
    });

export type Panel = { key: Exclude<keyof Content, 'layout'>; label: string; help?: string; fields: Field[] };

const heading: Field = { key: 'title', label: 'หัวข้อของส่วนนี้บนหน้าเว็บ', kind: 'text' };
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());

export const PANELS: Panel[] = [
  {
    key: 'news',
    label: 'ข่าวสาร',
    help: 'ข่าวที่เขียนเองจะแสดงรวมกับโพสต์จากเพจ เรียงตามวันที่',
    fields: [
      heading,
      {
        key: 'items',
        label: 'ข่าว',
        kind: 'list',
        noun: 'ข่าว',
        titleKeys: ['title', 'date'],
        newestFirst: true,
        create: () => ({ id: `news-${crypto.randomUUID().slice(0, 13)}`, date: today(), published: false }),
        fields: [
          { key: 'published', label: 'เผยแพร่บนหน้าเว็บ', kind: 'toggle', hint: 'ปิดไว้เพื่อเก็บเป็นฉบับร่าง' },
          { key: 'title', label: 'หัวข้อข่าว', kind: 'text' },
          { key: 'date', label: 'วันที่', kind: 'date' },
          { key: 'image', label: 'ภาพหลัก', kind: 'image' },
          { key: 'body', label: 'เนื้อข่าว', kind: 'area' },
        ],
      },
    ],
  },
  {
    key: 'matches',
    label: 'การแข่งขัน',
    help: 'ใส่สกอร์ครบสองทีมเมื่อแข่งจบ ระบบจะย้ายจากนัดต่อไปไปเป็นผลการแข่งขันให้เอง',
    fields: [
      heading,
      {
        key: 'items',
        label: 'นัดแข่งขัน',
        kind: 'list',
        noun: 'นัดแข่งขัน',
        titleKeys: ['opponent', 'date'],
        newestFirst: true,
        create: () => ({ date: today() }),
        fields: [
          { key: 'date', label: 'วันที่แข่ง', kind: 'date' },
          { key: 'time', label: 'เวลา', kind: 'time' },
          { key: 'team', label: 'ทีมของเรา', kind: 'text', hint: 'เช่น อุ่นใจ U12' },
          { key: 'opponent', label: 'คู่แข่ง', kind: 'text' },
          { key: 'competition', label: 'รายการ', kind: 'text' },
          { key: 'venue', label: 'สนาม', kind: 'text' },
          { key: 'ourScore', label: 'สกอร์เรา', kind: 'score' },
          { key: 'theirScore', label: 'สกอร์คู่แข่ง', kind: 'score' },
        ],
      },
    ],
  },
  {
    key: 'programs',
    label: 'หลักสูตรและรุ่นอายุ',
    fields: [
      heading,
      { key: 'intro', label: 'คำเกริ่น', kind: 'area' },
      {
        key: 'items',
        label: 'หลักสูตร',
        kind: 'list',
        noun: 'หลักสูตร',
        titleKeys: ['name', 'ages'],
        fields: [
          { key: 'name', label: 'ชื่อหลักสูตรหรือรุ่น', kind: 'text' },
          { key: 'ages', label: 'ช่วงอายุ', kind: 'text' },
          { key: 'schedule', label: 'วันและเวลาฝึก', kind: 'text' },
          { key: 'fee', label: 'ค่าฝึก', kind: 'text', hint: 'เว้นว่างได้ถ้าไม่ต้องการแสดง' },
          { key: 'text', label: 'รายละเอียด', kind: 'area' },
          { key: 'image', label: 'ภาพ', kind: 'image' },
        ],
      },
    ],
  },
  {
    key: 'gallery',
    label: 'ภาพกิจกรรม',
    help: 'ภาพที่อัปโหลดเองแสดงก่อนภาพจากเพจ หน้าเว็บแสดงสูงสุด 12 ภาพ',
    fields: [
      heading,
      {
        key: 'items',
        label: 'ภาพ',
        kind: 'list',
        noun: 'ภาพ',
        titleKeys: ['caption'],
        newestFirst: true,
        fields: [
          { key: 'image', label: 'ภาพ', kind: 'image' },
          { key: 'caption', label: 'คำบรรยาย', kind: 'text' },
        ],
      },
    ],
  },
  {
    key: 'videos',
    label: 'วิดีโอ',
    help: 'วางลิงก์วิดีโอสาธารณะจาก Facebook หรือ YouTube หน้าเว็บแสดงสูงสุด 6 คลิป',
    fields: [
      heading,
      {
        key: 'items',
        label: 'วิดีโอ',
        kind: 'list',
        noun: 'วิดีโอ',
        titleKeys: ['title', 'url'],
        newestFirst: true,
        fields: [
          { key: 'title', label: 'ชื่อคลิป', kind: 'text' },
          { key: 'url', label: 'ลิงก์วิดีโอ', kind: 'url' },
        ],
      },
    ],
  },
  {
    key: 'staff',
    label: 'ทีมงานและผู้ฝึกสอน',
    fields: [
      heading,
      {
        key: 'items',
        label: 'ทีมงาน',
        kind: 'list',
        noun: 'ทีมงาน',
        titleKeys: ['name', 'role'],
        fields: [
          { key: 'name', label: 'ชื่อ', kind: 'text' },
          { key: 'role', label: 'ตำแหน่ง', kind: 'text' },
          { key: 'credential', label: 'ใบอนุญาตหรือคุณวุฒิ', kind: 'text' },
          { key: 'photo', label: 'ภาพถ่าย', kind: 'image' },
          { key: 'quote', label: 'คำกล่าว', kind: 'area', hint: 'ถ้าใส่ จะแสดงเป็นแถวใหญ่เต็มความกว้าง' },
        ],
      },
    ],
  },
  {
    key: 'facilities',
    label: 'สนามและศูนย์ฝึก',
    fields: [
      heading,
      {
        key: 'items',
        label: 'สิ่งอำนวยความสะดวก',
        kind: 'list',
        noun: 'รายการ',
        titleKeys: ['title'],
        fields: [
          { key: 'title', label: 'ชื่อ', kind: 'text' },
          { key: 'text', label: 'รายละเอียด', kind: 'area' },
          { key: 'image', label: 'ภาพ', kind: 'image' },
        ],
      },
    ],
  },
  {
    key: 'hero',
    label: 'ส่วนเปิดหน้าแรก',
    fields: [
      { key: 'title', label: 'ข้อความใหญ่', kind: 'area' },
      { key: 'text', label: 'ข้อความรอง', kind: 'area' },
      { key: 'image', label: 'ภาพพื้นหลัง', kind: 'image', hint: 'ภาพแนวนอน กว้างอย่างน้อย 1600 พิกเซล ถ้าไม่ใส่จะเป็นลายเส้นสนาม' },
      { key: 'primaryLabel', label: 'ปุ่มหลัก', kind: 'text' },
      { key: 'primaryLink', label: 'ลิงก์ปุ่มหลัก', kind: 'text', hint: 'ใส่ https://… หรือ #contact, #programs, #news' },
      { key: 'secondaryLabel', label: 'ปุ่มรอง', kind: 'text' },
      { key: 'secondaryLink', label: 'ลิงก์ปุ่มรอง', kind: 'text' },
    ],
  },
  {
    key: 'about',
    label: 'เกี่ยวกับเรา',
    fields: [
      heading,
      { key: 'body', label: 'เนื้อหา', kind: 'area', hint: 'เว้นหนึ่งบรรทัดเพื่อขึ้นย่อหน้าใหม่' },
      { key: 'image', label: 'ภาพประกอบ', kind: 'image' },
      { key: 'calloutTitle', label: 'ข้อความเด่น', kind: 'text' },
      { key: 'calloutText', label: 'คำอธิบายข้อความเด่น', kind: 'area' },
      {
        key: 'pillars',
        label: 'หลักการของเรา',
        kind: 'list',
        noun: 'หลักการ',
        titleKeys: ['title', 'subtitle'],
        fields: [
          { key: 'title', label: 'ชื่อ', kind: 'text' },
          { key: 'subtitle', label: 'ชื่อภาษาอังกฤษ', kind: 'text' },
          { key: 'text', label: 'คำอธิบาย', kind: 'area' },
        ],
      },
    ],
  },
  {
    key: 'contact',
    label: 'ติดต่อและโซเชียล',
    fields: [
      { key: 'title', label: 'หัวข้อ', kind: 'text' },
      { key: 'text', label: 'คำเชิญชวน', kind: 'area' },
      { key: 'phone', label: 'เบอร์โทร', kind: 'text' },
      { key: 'email', label: 'อีเมล', kind: 'text' },
      { key: 'address', label: 'ที่อยู่', kind: 'area' },
      { key: 'mapUrl', label: 'ลิงก์ Google Maps', kind: 'url' },
      { key: 'facebook', label: 'ลิงก์ Facebook', kind: 'url' },
      { key: 'line', label: 'ลิงก์ LINE', kind: 'url' },
      { key: 'instagram', label: 'ลิงก์ Instagram', kind: 'url' },
      { key: 'tiktok', label: 'ลิงก์ TikTok', kind: 'url' },
      { key: 'youtube', label: 'ลิงก์ YouTube', kind: 'url' },
    ],
  },
  {
    key: 'site',
    label: 'ข้อมูลสโมสร',
    fields: [
      { key: 'name', label: 'ชื่อสโมสร', kind: 'text' },
      { key: 'nickname', label: 'ฉายา', kind: 'text' },
      { key: 'motto', label: 'คติประจำสโมสร', kind: 'text' },
      { key: 'logo', label: 'ตราสโมสร', kind: 'image' },
      { key: 'description', label: 'คำอธิบายเว็บไซต์', kind: 'area', hint: 'แสดงใน Google และตอนแชร์ลิงก์' },
    ],
  },
];

export const FACEBOOK_FIELDS: Field[] = [
  { key: 'liveUrl', label: 'ลิงก์ไลฟ์ที่กำลังถ่ายทอด', kind: 'url', hint: 'วางลิงก์วิดีโอไลฟ์จาก Facebook หรือ YouTube แล้วบันทึก หน้าเว็บจะขึ้นไลฟ์ภายใน 1-2 นาที ลบออกเมื่อจบไลฟ์' },
  { key: 'liveTitle', label: 'ชื่อไลฟ์', kind: 'text' },
  { key: 'pageUrl', label: 'ลิงก์เพจ', kind: 'url', hint: 'ใช้ลิงก์เต็มของเพจ เช่น https://www.facebook.com/ชื่อเพจ ไม่ใช่ลิงก์จากปุ่มแชร์' },
  { key: 'showPageBox', label: 'แสดงกล่องโพสต์จากเพจ เมื่อยังไม่ได้เชื่อมเพจ', kind: 'toggle' },
  { key: 'showPosts', label: 'แสดงโพสต์จากเพจในส่วนข่าวสาร', kind: 'toggle' },
  { key: 'showPhotos', label: 'แสดงภาพจากเพจในส่วนภาพกิจกรรม', kind: 'toggle' },
  { key: 'showVideos', label: 'แสดงวิดีโอจากเพจ', kind: 'toggle' },
  { key: 'showLive', label: 'ขึ้นไลฟ์อัตโนมัติเมื่อเพจกำลังไลฟ์', kind: 'toggle' },
];
