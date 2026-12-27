'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Field } from './fields';
import { uploadImage } from './upload';

type Row = Record<string, any>;
type ListField = Extract<Field, { kind: 'list' }>;
type Props = { field: Field; value: any; onChange: (value: any) => void };

export function FieldSet({ fields, value, onChange }: { fields: Field[]; value: Row; onChange: (value: Row) => void }) {
  return (
    <div className="fields">
      {fields.map((field) => (
        <FieldEditor
          key={field.key}
          field={field}
          value={value[field.key]}
          onChange={(next) => onChange({ ...value, [field.key]: next })}
        />
      ))}
    </div>
  );
}

const INPUT_TYPES = { text: 'text', url: 'url', date: 'date', time: 'time', score: 'text' } as const;

function FieldEditor({ field, value, onChange }: Props) {
  const id = useId();
  const hint = field.hint && (
    <small id={`${id}-hint`} className="hint">
      {field.hint}
    </small>
  );
  const described = field.hint ? { 'aria-describedby': `${id}-hint` } : {};

  if (field.kind === 'list') return <ListEditor field={field} value={value ?? []} onChange={onChange} />;
  if (field.kind === 'toggle') {
    return (
      <div className="field wide">
        <label className="toggle">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} {...described} />
          {field.label}
        </label>
        {hint}
      </div>
    );
  }
  if (field.kind === 'image') return <ImageEditor field={field} value={value ?? ''} onChange={onChange} />;
  return (
    <div className={field.kind === 'area' || field.kind === 'url' ? 'field wide' : 'field'}>
      <label htmlFor={id}>{field.label}</label>
      {field.kind === 'area' ? (
        <textarea id={id} rows={field.key === 'body' ? 9 : 3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...described} />
      ) : (
        <input
          id={id}
          type={INPUT_TYPES[field.kind]}
          inputMode={field.kind === 'score' ? 'numeric' : undefined}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          {...described}
        />
      )}
      {hint}
    </div>
  );
}

function ImageEditor({ field, value, onChange }: Props) {
  const id = useId();
  const [state, setState] = useState<{ busy: boolean; error: string }>({ busy: false, error: '' });
  // ระหว่างอัปโหลดผู้ใช้อาจพิมพ์ช่องอื่นต่อ จึงต้องเรียก onChange ตัวล่าสุด ไม่งั้นข้อความที่พิมพ์จะหาย
  const latest = useRef<Props['onChange'] | null>(onChange);
  useEffect(() => {
    latest.current = onChange;
    return () => {
      latest.current = null;
    };
  }, [onChange]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setState({ busy: true, error: '' });
    try {
      const url = await uploadImage(file);
      latest.current?.(url);
      setState({ busy: false, error: '' });
    } catch (error) {
      setState({ busy: false, error: (error as Error).message });
    }
  }

  return (
    <div className="field wide">
      <label htmlFor={id}>{field.label}</label>
      <div className="image-row">
        {value && <img src={value} alt="" />}
        <div>
          <input
            id={id}
            type="file"
            accept="image/*"
            disabled={state.busy}
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          {value && (
            <button type="button" className="quiet" onClick={() => onChange('')}>
              เอาภาพออก
            </button>
          )}
          {state.busy && <small className="hint">กำลังอัปโหลด…</small>}
          {state.error && <small className="problem">{state.error}</small>}
          {field.hint && <small className="hint">{field.hint}</small>}
        </div>
      </div>
    </div>
  );
}

let nextKey = 0;

function ListEditor({ field, value, onChange }: { field: ListField; value: Row[]; onChange: (value: Row[]) => void }) {
  // คีย์คงที่ต่อรายการ เพื่อให้ช่องที่เปิดอยู่ตามรายการไปเมื่อสลับลำดับ
  const [keys, setKeys] = useState<number[]>(() => value.map(() => nextKey++));
  const [open, setOpen] = useState<number | null>(null);

  function apply(rows: Row[], rowKeys: number[]) {
    setKeys(rowKeys);
    onChange(rows);
  }
  function add() {
    const blank = field.fields.map((f) => [f.key, f.kind === 'toggle' ? false : f.kind === 'list' ? [] : '']);
    const row: Row = { ...Object.fromEntries(blank), ...field.create?.() };
    const key = nextKey++;
    if (field.newestFirst) apply([row, ...value], [key, ...keys]);
    else apply([...value, row], [...keys, key]);
    setOpen(key);
  }
  function move(index: number, by: number) {
    const swap = <T,>(items: T[]) => {
      const next = [...items];
      [next[index], next[index + by]] = [next[index + by]!, next[index]!];
      return next;
    };
    apply(swap(value), swap(keys));
  }

  return (
    <div className="field wide list">
      <div className="list-head">
        <h3>{field.label}</h3>
        <button type="button" onClick={add}>
          เพิ่ม{field.noun}
        </button>
      </div>
      {value.length === 0 && <p className="hint">ยังไม่มี{field.noun} ส่วนที่ว่างจะไม่แสดงบนหน้าเว็บ</p>}
      <ol>
        {value.map((row, index) => {
          const key = keys[index]!;
          const isOpen = open === key;
          const title = field.titleKeys.map((k) => row[k]).filter(Boolean).join(', ') || `${field.noun}ใหม่`;
          return (
            <li key={key}>
              <div className="item-head">
                <button type="button" className="item-title" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : key)}>
                  {(row.image || row.photo) && <img src={row.image || row.photo} alt="" />}
                  <span>{title}</span>
                  {row.published === false && <em>ฉบับร่าง</em>}
                </button>
                <button type="button" className="quiet" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`เลื่อน ${title} ขึ้น`}>
                  ขึ้น
                </button>
                <button type="button" className="quiet" disabled={index === value.length - 1} onClick={() => move(index, 1)} aria-label={`เลื่อน ${title} ลง`}>
                  ลง
                </button>
                <button
                  type="button"
                  className="quiet danger"
                  aria-label={`ลบ ${title}`}
                  onClick={() => apply(value.filter((_, i) => i !== index), keys.filter((_, i) => i !== index))}
                >
                  ลบ
                </button>
              </div>
              {isOpen && (
                <FieldSet
                  fields={field.fields}
                  value={row}
                  onChange={(next) => onChange(value.map((old, i) => (i === index ? next : old)))}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
