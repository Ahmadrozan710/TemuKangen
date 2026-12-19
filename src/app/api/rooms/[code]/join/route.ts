import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/supabase-server';
import {
  check,
  errorResponse,
  GameError,
  getPlayers,
  getRoom,
  normalizeCode,
  randomToken,
  updateRoom,
} from '@/lib/game-server';

export const dynamic = 'force-dynamic';

const MAX_PLAYERS = 40;

/** Pemain bergabung ke room hanya dengan nama (tanpa akun). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 20);
    if (name.length < 1) throw new GameError('Nama tidak boleh kosong.');

    const room = await getRoom(code);
    if (room.phase === 'describing' || room.phase === 'pointing') {
      throw new GameError('Permainan sedang berlangsung. Tunggu sampai ronde selesai, lalu coba lagi ya.', 409);
    }

    const players = await getPlayers(code);
    if (players.length >= MAX_PLAYERS) throw new GameError('Room sudah penuh.', 409);
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      throw new GameError(`Nama "${name}" sudah dipakai. Tambahkan inisial, misal "${name} B".`, 409);
    }

    const token = randomToken();
    const { data, error } = await db()
      .from('players')
      .insert({ room_id: code, name, token, status: 'active', score: 0 })
      .select('id')
      .single();
    check(error);

    await updateRoom(code);
    return NextResponse.json({ playerId: (data as { id: string }).id, token, name });
  } catch (e) {
    return errorResponse(e);
  }
}
