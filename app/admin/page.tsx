import type { Metadata } from 'next';
import { Admin, Login } from '../../components/admin/Admin';
import { authConfig, isAdmin } from '../../lib/auth';
import { loadContent } from '../../lib/data';
import { storeReady } from '../../lib/store';
import './admin.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'หลังบ้าน', robots: { index: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) return <Login ready={authConfig() !== null} />;
  const { content, etag } = await loadContent();
  return <Admin initial={content} initialEtag={etag} canSave={storeReady()} />;
}
