import { NextRequest, NextResponse } from 'next/server';
import {
  getGuessedIds,
  getGuesses,
  getPlayers,
  getRoom,
  getSecrets,
  errorResponse,
  normalizeCode,
} from '@/lib/game-server';
import type { RoomState } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Ambil state room. Kata rahasia disaring sesuai hak akses:
 * - Admin   : melihat semua kata
 * - Pemain  : hanya katanya sendiri + kata pemain yang sudah tereliminasi
 * - Selesai : semua kata dibuka ke publik
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const adminToken = req.headers.get('x-admin-token');
    const playerToken = req.headers.get('x-player-token');

    const room = await getRoom(code);
    const [players, guesses] = await Promise.all([getPlayers(code), getGuesses(code)]);

    let isAdmin = false;
    let customWords: string[] | undefined;
    if (adminToken) {
      const secrets = await getSecrets(code);
      isAdmin = secrets.admin_token === adminToken;
      if (isAdmin) customWords = secrets.custom_words;
    }

    let me: RoomState['me'] = null;
    let invalidPlayer = false;
    if (playerToken) {
      const p = players.find((x) => x.token === playerToken);
      if (p) me = { id: p.id, name: p.name, word: p.secret_word, status: p.status, score: p.score };
      else invalidPlayer = true;
    }

    const revealAll = room.phase === 'finished';
    const inGame = room.phase !== 'lobby';
    const guessedPlayerIds = getGuessedIds(room);

    const state: RoomState = {
      room: {
        id: room.id,
        theme_key: room.theme_key,
        theme_name: room.theme_name,
        phase: room.phase,
        turn_order: room.turn_order ?? [],
        current_turn: room.current_turn,
        round: room.round,
        game_number: room.game_number,
        winner_id: room.winner_id,
        last_event: room.last_event?.id ? room.last_event : null,
        guessed_player_ids: guessedPlayerIds,
        version: room.version,
      },
      players: players.map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        status: p.status,
        word: inGame && (isAdmin || revealAll || p.status === 'eliminated') ? p.secret_word : null,
      })),
      guesses: guesses.map((g) => ({
        id: g.id,
        guesser_id: g.guesser_id,
        target_id: g.target_id,
        created_at: g.created_at,
      })),
      me,
      isAdmin,
      invalidPlayer,
      customWords,
    };

    return NextResponse.json(state, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
