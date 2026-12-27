'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { Content, SectionKey } from '../../lib/content';
import { FacebookPanel } from './FacebookPanel';
import { FieldSet } from './FieldEditor';
import { PANELS } from './fields';
import { api, ApiError } from './upload';

const SECTION_LABELS: Record<SectionKey, string> = {
  about: 'เกี่ยวกับเรา',
  programs: 'หลักสูตรและรุ่นอายุ',
  matches: 'การแข่งขัน',
  news: 'ข่าวสาร',
  videos: 'วิดีโอ',
  gallery: 'ภาพกิจกรรม',
  facilities: 'สนามและศูนย์ฝึก',
  staff: 'ทีมงาน',
};

const TABS = [
  ...PANELS.slice(0, 5).map(({ key, label }) => ({ key: key as string, label })),
  { key: 'facebook', label: 'Facebook และไลฟ์' },
  ...PANELS.slice(5).map(({ key, label }) => ({ key: key as string, label })),
  { key: 'layout', label: 'ลำดับหน้าแรก' },
];

export function Login({ ready }: { ready: boolean }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      location.reload();
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <img src="/img/logo-small.webp" alt="" width="140" height="140" />
      <h1>หลังบ้านสโมสร</h1>
      {ready ? (
        <form onSubmit={submit}>
          <label htmlFor="password">รหัสผ่าน</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
          {error && (
            <p className="problem" role="alert">
              {error}
            </p>
          )}
          <button disabled={busy}>เข้าสู่ระบบ</button>
        </form>
      ) : (
        <p>
          ยังเข้าใช้งานไม่ได้ ต้องตั้งค่า ADMIN_PASSWORD (อย่างน้อย 12 ตัวอักษร) และ AUTH_SECRET (อย่างน้อย 32
          ตัวอักษร) ใน Vercel แล้ว deploy ใหม่
        </p>
      )}
    </main>
  );
}

export function Admin({ initial, initialEtag, canSave }: { initial: Content; initialEtag: string | null; canSave: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [etag, setEtag] = useState(initialEtag);
  const [tab, setTab] = useState(TABS[0]!.key);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(null);
  // เปลี่ยนเลขเพื่อสร้างฟอร์มใหม่เมื่อย้อนการแก้ไข
  const [revision, setRevision] = useState(0);
  const dirty = draft !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = (key: keyof Content, value: unknown) => {
    setNotice(null);
    setDraft((old) => ({ ...old, [key]: value }));
  };

  async function save() {
    const sent = draft;
    setBusy(true);
    setNotice(null);
    try {
      const result = await api<{ etag: string }>('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: sent, etag }),
      });
      setEtag(result.etag);
      setSaved(sent);
      setNotice({ text: 'บันทึกแล้ว หน้าเว็บอัปเดตเรียบร้อย', bad: false });
    } catch (problem) {
      const error = problem as ApiError;
      const section = TABS.find((item) => item.key === error.path?.[0]);
      const row = error.path?.find((part) => typeof part === 'number');
      const where = section ? `${section.label}${typeof row === 'number' ? ` รายการที่ ${row + 1}` : ''}: ` : '';
      if (section) setTab(section.key);
      setNotice({ text: where + error.message, bad: true });
    } finally {
      setBusy(false);
    }
  }

  const panel = PANELS.find((item) => item.key === tab);
  const moveSection = (index: number, by: number) => {
    const next = [...draft.layout];
    [next[index], next[index + by]] = [next[index + by]!, next[index]!];
    update('layout', next);
  };

  return (
    <div className="admin">
      <aside>
        <div className="admin-brand">
          <img src="/img/logo-small.webp" alt="" width="44" height="44" />
          <strong>หลังบ้านสโมสร</strong>
        </div>
        <nav aria-label="หมวดข้อมูล">
          {TABS.map((item) => (
            <button key={item.key} type="button" aria-current={tab === item.key ? 'page' : undefined} onClick={() => setTab(item.key)}>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="admin-out">
          <a href="/" target="_blank" rel="noopener">
            เปิดหน้าเว็บ
          </a>
          <button
            type="button"
            className="quiet"
            onClick={async () => {
              await api('/api/admin/session', { method: 'DELETE' });
              location.reload();
            }}
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>

      <main>
        <h1>{TABS.find((item) => item.key === tab)!.label}</h1>
        {!canSave && (
          <p className="problem">ยังไม่ได้เชื่อมที่เก็บข้อมูล (Vercel Blob) จึงดูได้แต่ยังบันทึกไม่ได้</p>
        )}
        <div key={`${tab}-${revision}`}>
          {panel && (
            <>
              {panel.help && <p className="help">{panel.help}</p>}
              <FieldSet fields={panel.fields} value={draft[panel.key]} onChange={(value) => update(panel.key, value)} />
            </>
          )}
          {tab === 'facebook' && <FacebookPanel value={draft.facebook} onChange={(value) => update('facebook', value)} />}
          {tab === 'layout' && (
            <>
              <p className="help">เรียงลำดับและซ่อนส่วนต่าง ๆ ของหน้าแรก ส่วนที่ยังไม่มีข้อมูลจะไม่แสดงแม้เปิดไว้</p>
              <ol className="layout-list">
                {draft.layout.map((entry, index) => (
                  <li key={entry.key}>
                    <label className="toggle">
                      <input
                        type="checkbox"
                        checked={entry.visible}
                        onChange={(e) =>
                          update('layout', draft.layout.map((old, i) => (i === index ? { ...old, visible: e.target.checked } : old)))
                        }
                      />
                      {SECTION_LABELS[entry.key]}
                    </label>
                    <button type="button" className="quiet" disabled={index === 0} onClick={() => moveSection(index, -1)} aria-label={`เลื่อน ${SECTION_LABELS[entry.key]} ขึ้น`}>
                      ขึ้น
                    </button>
                    <button type="button" className="quiet" disabled={index === draft.layout.length - 1} onClick={() => moveSection(index, 1)} aria-label={`เลื่อน ${SECTION_LABELS[entry.key]} ลง`}>
                      ลง
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>

        {(dirty || notice) && (
          <div className="save-bar" role="status">
            <span className={notice?.bad ? 'problem' : undefined}>{notice?.text ?? 'มีการแก้ไขที่ยังไม่บันทึก'}</span>
            {dirty && (
              <>
                <button
                  type="button"
                  className="quiet"
                  disabled={busy}
                  onClick={() => {
                    setDraft(saved);
                    setNotice(null);
                    setRevision((n) => n + 1);
                  }}
                >
                  ย้อนการแก้ไข
                </button>
                <button type="button" onClick={save} disabled={busy || !canSave}>
                  {busy ? 'กำลังบันทึก…' : 'บันทึก'}
                </button>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
