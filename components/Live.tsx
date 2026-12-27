'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Live } from '../lib/live';

const LiveContext = createContext<Live | null>(null);

/** ถามสถานะไลฟ์ทุก 1 นาทีเฉพาะตอนที่ผู้ชมเปิดแท็บอยู่ */
export function LiveProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState<Live | null>(null);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch('/api/live');
        if (!response.ok) return;
        const next: Live | null = (await response.json()).live;
        // คงอ็อบเจกต์เดิมไว้ถ้าเป็นไลฟ์เดิม เครื่องเล่นจะได้ไม่โหลดใหม่
        if (!stopped) setLive((old) => (old?.embedUrl === next?.embedUrl ? old : next));
      } catch {
        // เน็ตหลุดชั่วคราว รอบหน้าลองใหม่
      }
    };
    check();
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  return <LiveContext value={live}>{children}</LiveContext>;
}

export function LiveLink() {
  const live = useContext(LiveContext);
  return live ? (
    <a className="live-link" href="/#live">
      กำลังไลฟ์
    </a>
  ) : null;
}

export function LiveStage() {
  const live = useContext(LiveContext);
  if (!live) return null;
  return (
    <section id="live" className="live-stage" aria-label="ถ่ายทอดสด">
      <div className="wrap">
        <div className="live-head">
          <span className="live-tag">สด</span>
          <h2>{live.title}</h2>
          <a href={live.url} target="_blank" rel="noopener noreferrer">
            ดูที่ต้นทาง
          </a>
        </div>
        <div className="video-frame">
          <iframe src={live.embedUrl} title={live.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      </div>
    </section>
  );
}
