import { NextResponse } from 'next/server';
import { fetchAllCards } from '@/lib/cards';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cards = await fetchAllCards();
    return NextResponse.json(cards, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to fetch cards' }, { status: 500 });
  }
}
