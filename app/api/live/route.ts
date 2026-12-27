import { getLive } from '../../../lib/live';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { live: await getLive() },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=30' } },
  );
}
