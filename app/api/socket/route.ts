/**
 * Socket.io server for multiplayer games.
 * In Next.js App Router, we use a custom server approach.
 * This route simply exports a placeholder — see server.ts for the actual socket setup.
 */
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ message: 'WebSocket server runs via custom server (server.ts)' });
}
