import 'server-only';
import { NextResponse } from 'next/server';
import { db } from './supabase-server';
import type { LastEvent, Phase, PlayerStatus } from './types';

export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface RoomRow {
  id: string;
  theme_key: string;
  theme_name: string;
  phase: Phase;
  turn_order: string[];
  current_turn: number;
  round: number;
  game_number: number;
  winner_id: string | null;
  last_event: LastEvent | null;
  version: number;
}

export interface PlayerRow {
  id: string;
  room_id: string;
  name: string;
  token: string;
  secret_word: string | null;
  status: PlayerStatus;
  score: number;
  joined_at: string;
}

export interface GuessRow {
  id: string;
  room_id: string;
  guesser_id: string;
  target_id: string;
  created_at: string;
}

export function check(error: { message: string } | null) {
  if (error) throw new GameError(error.message, 500);
}

export function normalizeCode(code: string): string {
  return decodeURIComponent(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export function randomToken(): string {
  return crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function getRoom(code: string): Promise<RoomRow> {
  const { data, error } = await db().from('rooms').select('*').eq('id', code).maybeSingle();
  check(error);
  if (!data) throw new GameError('Room tidak ditemukan. Periksa kembali link/kode room.', 404);
  return data as RoomRow;
}

export async function getPlayers(code: string): Promise<PlayerRow[]> {
  const { data, error } = await db()
    .from('players')
    .select('*')
    .eq('room_id', code)
    .order('joined_at', { ascending: true });
  check(error);
  return (data ?? []) as PlayerRow[];
}

export async function getGuesses(code: string): Promise<GuessRow[]> {
  const { data, error } = await db()
    .from('guesses')
    .select('*')
    .eq('room_id', code)
    .order('created_at', { ascending: true });
  check(error);
  return (data ?? []) as GuessRow[];
}

export async function getSecrets(code: string): Promise<{ admin_token: string; custom_words: string[] }> {
  const { data, error } = await db()
    .from('room_secrets')
    .select('admin_token, custom_words')
    .eq('room_id', code)
    .maybeSingle();
  check(error);
  if (!data) throw new GameError('Room tidak ditemukan.', 404);
  return data as { admin_token: string; custom_words: string[] };
}

export async function verifyAdmin(code: string, token: unknown) {
  const secrets = await getSecrets(code);
  if (!token || typeof token !== 'string' || token !== secrets.admin_token) {
    throw new GameError('Akses admin ditolak.', 403);
  }
  return secrets;
}

/** Update room + bump version agar semua klien (via Realtime) mengambil state terbaru. */
export async function updateRoom(code: string, patch: Partial<RoomRow> = {}) {
  const { error } = await db()
    .from('rooms')
    .update({ ...patch, version: Date.now(), updated_at: new Date().toISOString() })
    .eq('id', code);
  check(error);
}

export function makeEvent(e: Omit<LastEvent, 'id' | 'at'>): LastEvent {
  return { ...e, id: crypto.randomUUID(), at: Date.now() };
}

/** Daftar ID pemain yang sudah memakai 1x kesempatan menebak di Sesi Menunjuk aktif. */
export function getGuessedIds(room: Pick<RoomRow, 'phase' | 'last_event'>): string[] {
  if (room.phase !== 'pointing') return [];
  const raw = room.last_event?.guessedIds;
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
}

/** Akhiri permainan: pemenang (pemain terakhir bertahan) mendapat +20. */
export async function finishGame(code: string, winner: PlayerRow | undefined, extra?: Partial<LastEvent>) {
  if (winner) {
    const { error } = await db()
      .from('players')
      .update({ score: winner.score + 20 })
      .eq('id', winner.id);
    check(error);
  }
  const { error } = await db().from('guesses').delete().eq('room_id', code);
  check(error);
  await updateRoom(code, {
    phase: 'finished',
    winner_id: winner?.id ?? null,
    last_event: makeEvent({ ...extra, type: 'winner', winnerName: winner?.name ?? null }),
  });
}

export function errorResponse(e: unknown) {
  if (e instanceof GameError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  console.error(e);
  const msg = e instanceof Error ? e.message : 'Terjadi kesalahan server';
  return NextResponse.json({ error: msg }, { status: 500 });
}
