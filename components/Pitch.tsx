/** เส้นสนามจากมุมสูง โลโก้จะยืนอยู่ที่จุดเขี่ยบอลกลางสนาม */
export function Pitch() {
  return (
    <svg className="pitch" viewBox="0 0 1200 780" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="10" y="10" width="1180" height="760" />
      <path d="M600 10v760" />
      <circle cx="600" cy="390" r="190" />
      <path d="M10 170h200v440H10M10 285h75v210H10M210 315a95 95 0 0 1 0 150" />
      <path d="M1190 170H990v440h200M1190 285h-75v210h75M990 315a95 95 0 0 0 0 150" />
      <path d="M10 32a22 22 0 0 0 22-22M1168 10a22 22 0 0 0 22 22M10 748a22 22 0 0 1 22 22M1168 770a22 22 0 0 1 22-22" />
    </svg>
  );
}
