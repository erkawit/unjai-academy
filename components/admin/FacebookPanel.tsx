'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Content } from '../../lib/content';
import type { FacebookPost } from '../../lib/facebook-map';
import { firstLine, thaiDate } from '../../lib/format';
import { FieldSet } from './FieldEditor';
import { FACEBOOK_FIELDS } from './fields';
import { api } from './upload';

type Status = { connected: boolean; pageName?: string; expiresAt?: number | null; posts?: FacebookPost[] };
type Value = Content['facebook'];

export function FacebookPanel({ value, onChange }: { value: Value; onChange: (value: Value) => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [form, setForm] = useState({ token: '', appId: '', appSecret: '' });
  const [pages, setPages] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);
  const load = useCallback(() => run(async () => setStatus(await api('/api/admin/facebook'))), [run]);
  useEffect(() => {
    load();
  }, [load]);

  const connect = (pageId?: string) =>
    run(async () => {
      const result = await api('/api/admin/facebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, pageId }),
      });
      if (result.choose) return setPages(result.choose);
      setPages([]);
      setForm({ token: '', appId: '', appSecret: '' });
      setStatus(await api('/api/admin/facebook'));
    });

  const hidden = new Set(value.hiddenPostIds);
  const togglePost = (id: string) =>
    onChange({
      ...value,
      hiddenPostIds: hidden.has(id) ? value.hiddenPostIds.filter((other) => other !== id) : [...value.hiddenPostIds, id],
    });
  const input = (key: keyof typeof form, label: string, type = 'text') => (
    <div className="field wide">
      <label htmlFor={`fb-${key}`}>{label}</label>
      <input id={`fb-${key}`} type={type} autoComplete="off" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  return (
    <>
      <FieldSet fields={FACEBOOK_FIELDS} value={value} onChange={(next) => onChange(next as Value)} />

      <section className="box">
        <h3>เชื่อมเพจเพื่อดึงโพสต์ ภาพ วิดีโอ และไลฟ์อัตโนมัติ</h3>
        {error && <p className="problem">{error}</p>}
        {status?.connected ? (
          <>
            <p>
              เชื่อมกับเพจ <strong>{status.pageName}</strong> แล้ว
              {status.expiresAt ? ` สิทธิ์หมดอายุ ${thaiDate(new Date(status.expiresAt * 1000).toISOString())}` : ''}
            </p>
            {Boolean(status.expiresAt) && (
              <p className="problem">โทเคนนี้มีวันหมดอายุ เชื่อมใหม่โดยใส่ App ID และ App Secret เพื่อให้ใช้ได้ต่อเนื่อง</p>
            )}
            <button
              type="button"
              className="quiet danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api('/api/admin/facebook', { method: 'DELETE' });
                  setStatus({ connected: false });
                })
              }
            >
              ยกเลิกการเชื่อม
            </button>
          </>
        ) : (
          status && (
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                connect();
              }}
            >
              <p>
                ต้องเป็นผู้ดูแลเพจ ขั้นตอนอยู่ใน{' '}
                <a href="https://github.com/erkawit/unjai-academy#เชื่อมเพจ-facebook" target="_blank" rel="noopener noreferrer">
                  คู่มือเชื่อมเพจ
                </a>{' '}
                ระหว่างที่ยังไม่เชื่อม หน้าเว็บใช้กล่องโพสต์จากเพจและลิงก์ที่ใส่เองได้ตามปกติ
              </p>
              {input('token', 'Access Token', 'password')}
              {input('appId', 'App ID')}
              {input('appSecret', 'App Secret', 'password')}
              <p className="hint">App ID และ App Secret ใช้ครั้งเดียวเพื่อขอโทเคนที่ไม่หมดอายุ ระบบไม่เก็บไว้</p>
              {pages.length > 0 ? (
                <div className="choices">
                  <p>เลือกเพจที่ต้องการ</p>
                  {pages.map((page) => (
                    <button key={page.id} type="button" disabled={busy} onClick={() => connect(page.id)}>
                      {page.name}
                    </button>
                  ))}
                </div>
              ) : (
                <button type="submit" disabled={busy || !form.token}>
                  {busy ? 'กำลังตรวจสอบ…' : 'เชื่อมเพจ'}
                </button>
              )}
            </form>
          )
        )}
      </section>

      {Boolean(status?.posts?.length) && (
        <section className="box">
          <h3>โพสต์จากเพจที่แสดงบนเว็บ</h3>
          <p className="hint">เอาเครื่องหมายออกเพื่อซ่อนโพสต์จากหน้าเว็บ แล้วกดบันทึก</p>
          <ul className="posts">
            {status!.posts!.map((post) => (
              <li key={post.id}>
                <label className="toggle">
                  <input type="checkbox" checked={!hidden.has(post.id)} onChange={() => togglePost(post.id)} />
                  <span>
                    {firstLine(post.text) || 'โพสต์ภาพ'}
                    <small className="hint">{thaiDate(post.createdAt)}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
