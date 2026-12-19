import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/supabase-server';
import {
  check,
  errorResponse,
  finishGame,
  GameError,
  getGuessedIds,
  getGuesses,
  getPlayers,
  getRoom,
  makeEvent,
  normalizeCode,
  shuffle,
  updateRoom,
  verifyAdmin,
  type PlayerRow,
  type RoomRow,
} from '@/lib/game-server';
import { CUSTOM_THEME, findTheme, parseCustomWords } from '@/lib/words';

export const dynamic = 'force-dynamic';

type Body = Record<string, unknown>;

export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const body = (await req.json().catch(() => ({}))) as Body;
    const action = String(body.action || '');

    if (action === 'guess' || action === 'cancel_guess') {
      await handlePlayer(code, action, body);
    } else {
      await handleAdmin(code, action, body);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

/* ===================================================================== */
/* PLAYER ACTIONS                                                         */
/* ===================================================================== */

async function handlePlayer(code: string, action: string, body: Body) {
  const room = await getRoom(code);
  const token = String(body.playerToken || '');
  if (!token) throw new GameError('Sesi pemain tidak valid.', 401);
  const players = await getPlayers(code);
  const me = players.find((p) => p.token === token);
  if (!me) throw new GameError('Kamu sudah tidak terdaftar di room ini.', 401);

  if (action === 'cancel_guess') {
    const { error } = await db().from('guesses').delete().eq('room_id', code).eq('guesser_id', me.id);
    check(error);
    await updateRoom(code);
    return;
  }

  // action === 'guess'
  if (room.phase !== 'pointing') throw new GameError('Sesi Menunjuk belum dibuka.');
  if (me.status !== 'active') throw new GameError('Kamu sudah tereliminasi, tidak bisa menunjuk.');
  if (getGuessedIds(room).includes(me.id)) {
    throw new GameError('Kamu sudah menggunakan kesempatan menebak (maksimal 1 kali per sesi menunjuk).', 409);
  }
  const targetId = String(body.targetId || '');
  if (targetId === me.id) throw new GameError('Tidak bisa menunjuk diri sendiri.');
  const target = players.find((p) => p.id === targetId);
  if (!target || target.status !== 'active') throw new GameError('Pemain tersebut sudah tidak bisa ditebak.');

  const { error } = await db()
    .from('guesses')
    .insert({ room_id: code, guesser_id: me.id, target_id: target.id });
  if (error) {
    if (error.code === '23505') throw new GameError('Kamu sudah ada di antrean. Batalkan dulu jika ingin ganti target.', 409);
    check(error);
  }
  await updateRoom(code);
}

/* ===================================================================== */
/* ADMIN ACTIONS                                                          */
/* ===================================================================== */

async function handleAdmin(code: string, action: string, body: Body) {
  const room = await getRoom(code);
  const secrets = await verifyAdmin(code, body.adminToken);

  switch (action) {
    case 'set_theme':
      return setTheme(code, room, body);
    case 'start':
      return startGame(code, room, secrets.custom_words);
    case 'next_turn':
      return nextTurn(code, room, body);
    case 'start_pointing':
      if (room.phase !== 'describing') throw new GameError('Bukan fase ciri-ciri.');
      return updateRoom(code, { phase: 'pointing', last_event: null });
    case 'resolve':
      return resolveGuess(code, room, body);
    case 'skip_guess':
      return skipGuess(code, room, body);
    case 'next_round':
      return nextRound(code, room);
    case 'new_game':
      return newGame(code, body);
    case 'set_score':
      return setScore(code, body);
    case 'kick':
      return kick(code, room, body);
    default:
      throw new GameError('Aksi tidak dikenal.');
  }
}

async function setTheme(code: string, room: RoomRow, body: Body) {
  if (room.phase !== 'lobby' && room.phase !== 'finished') {
    throw new GameError('Tema hanya bisa diganti sebelum permainan dimulai.');
  }
  const key = String(body.themeKey || '');
  if (key === CUSTOM_THEME.key) {
    const words = parseCustomWords(body.customWords as string | string[]);
    if (words.length < 3) throw new GameError('Masukkan minimal 3 kata custom.');
    const { error } = await db().from('room_secrets').update({ custom_words: words }).eq('room_id', code);
    check(error);
    const name = String(body.customName || '').trim().slice(0, 40) || CUSTOM_THEME.name;
    return updateRoom(code, { theme_key: key, theme_name: name });
  }
  const theme = findTheme(key);
  if (!theme) throw new GameError('Tema tidak dikenal.');
  return updateRoom(code, { theme_key: theme.key, theme_name: theme.name });
}

/** Fase Pembagian Kata & Pengacakan Urutan. */
async function startGame(code: string, room: RoomRow, customWords: string[]) {
  if (room.phase !== 'lobby') throw new GameError('Permainan sudah berjalan. Gunakan "Main Ronde Baru".');
  const players = await getPlayers(code);
  if (players.length < 2) throw new GameError('Minimal 2 pemain untuk memulai (disarankan 3+).');

  const pool =
    room.theme_key === CUSTOM_THEME.key ? parseCustomWords(customWords) : findTheme(room.theme_key)?.words ?? [];
  const unique = parseCustomWords(pool);
  if (unique.length < players.length) {
    throw new GameError(
      `Jumlah kata di tema (${unique.length}) lebih sedikit dari jumlah pemain (${players.length}). Tambah kata custom atau ganti tema.`,
    );
  }

  const words = shuffle(unique).slice(0, players.length);
  const results = await Promise.all(
    players.map((p, i) => db().from('players').update({ secret_word: words[i], status: 'active' }).eq('id', p.id)),
  );
  results.forEach((r) => check(r.error));

  const { error } = await db().from('guesses').delete().eq('room_id', code);
  check(error);

  await updateRoom(code, {
    phase: 'describing',
    turn_order: shuffle(players.map((p) => p.id)),
    current_turn: 0,
    round: 1,
    game_number: room.game_number + 1,
    winner_id: null,
    last_event: null,
  });
}

/** Admin: "Lanjut ke Pemain Berikutnya". Setelah pemain terakhir -> otomatis Sesi Menunjuk. */
async function nextTurn(code: string, room: RoomRow, body: Body) {
  if (room.phase !== 'describing') throw new GameError('Bukan fase ciri-ciri.');
  // Cegah double-tap: abaikan jika index yang dilihat admin sudah usang.
  if (typeof body.expectedTurn === 'number' && body.expectedTurn !== room.current_turn) return;
  if (room.current_turn >= room.turn_order.length - 1) {
    return updateRoom(code, { phase: 'pointing', last_event: null });
  }
  return updateRoom(code, { current_turn: room.current_turn + 1 });
}

async function resolveGuess(code: string, room: RoomRow, body: Body) {
  if (room.phase !== 'pointing') throw new GameError('Bukan Sesi Menunjuk.');
  const guesses = await getGuesses(code);
  const head = guesses[0];
  if (!head || head.id !== body.guessId) throw new GameError('Tebakan ini sudah diproses. Layar akan diperbarui.', 409);

  const players = await getPlayers(code);
  const guesser = players.find((p) => p.id === head.guesser_id);
  const target = players.find((p) => p.id === head.target_id);

  const delHead = async () => {
    const { error } = await db().from('guesses').delete().eq('id', head.id);
    check(error);
  };

  if (!guesser || !target || guesser.status !== 'active' || target.status !== 'active') {
    await delHead();
    return updateRoom(code);
  }

  const prevGuessed = getGuessedIds(room);
  const nextGuessed = prevGuessed.includes(guesser.id) ? prevGuessed : [...prevGuessed, guesser.id];

  if (body.correct === true) {
    // BENAR: penebak +10, target tereliminasi & katanya terbuka
    const r1 = await db().from('players').update({ score: guesser.score + 10 }).eq('id', guesser.id);
    check(r1.error);
    const r2 = await db().from('players').update({ status: 'eliminated' }).eq('id', target.id);
    check(r2.error);
    const r3 = await db()
      .from('guesses')
      .delete()
      .eq('room_id', code)
      .or(`target_id.eq.${target.id},guesser_id.eq.${target.id}`);
    check(r3.error);

    const eventData = {
      guesserName: guesser.name,
      targetName: target.name,
      word: target.secret_word,
      guessedIds: nextGuessed,
    };
    const remaining = players.filter((p) => p.status === 'active' && p.id !== target.id);
    if (remaining.length <= 1) {
      const winner = remaining[0] ? { ...remaining[0] } : undefined;
      if (winner && winner.id === guesser.id) winner.score = guesser.score + 10;
      return finishGame(code, winner, eventData);
    }
    return updateRoom(code, {
      turn_order: room.turn_order.filter((id) => id !== target.id),
      last_event: makeEvent({ type: 'correct', ...eventData }),
    });
  }

  // SALAH: penebak -5, target +5
  const r1 = await db().from('players').update({ score: guesser.score - 5 }).eq('id', guesser.id);
  check(r1.error);
  const r2 = await db().from('players').update({ score: target.score + 5 }).eq('id', target.id);
  check(r2.error);
  await delHead();
  return updateRoom(code, {
    last_event: makeEvent({
      type: 'wrong',
      guesserName: guesser.name,
      targetName: target.name,
      guessedIds: nextGuessed,
    }),
  });
}

async function skipGuess(code: string, room: RoomRow, body: Body) {
  const guessId = String(body.guessId || '');
  const guesses = await getGuesses(code);
  const g = guesses.find((x) => x.id === guessId);
  if (!g) return updateRoom(code);
  const players = await getPlayers(code);
  const { error } = await db().from('guesses').delete().eq('id', g.id);
  check(error);
  return updateRoom(code, {
    last_event: makeEvent({
      type: 'skip',
      guesserName: players.find((p) => p.id === g.guesser_id)?.name,
      targetName: players.find((p) => p.id === g.target_id)?.name,
      guessedIds: getGuessedIds(room),
    }),
  });
}

/** Admin: "Lanjut Ronde Ciri-Ciri Berikutnya" – hanya pemain yang masih bertahan. */
async function nextRound(code: string, room: RoomRow) {
  if (room.phase !== 'pointing') throw new GameError('Bukan Sesi Menunjuk.');
  const players = await getPlayers(code);
  const activeIds = new Set(players.filter((p) => p.status === 'active').map((p) => p.id));
  const order = room.turn_order.filter((id) => activeIds.has(id));
  // pemain aktif yang (karena sesuatu) tidak ada di urutan, tambahkan di akhir
  activeIds.forEach((id) => {
    if (!order.includes(id)) order.push(id);
  });
  const { error } = await db().from('guesses').delete().eq('room_id', code);
  check(error);
  return updateRoom(code, {
    phase: 'describing',
    turn_order: order,
    current_turn: 0,
    round: room.round + 1,
    last_event: null,
  });
}

/** Admin: "Main Ronde Baru" (akumulasi / reset poin). Kembali ke lobby. */
async function newGame(code: string, body: Body) {
  const reset = body.resetScores === true;
  const patch: Partial<PlayerRow> = { status: 'active', secret_word: null };
  if (reset) patch.score = 0;
  const r1 = await db().from('players').update(patch).eq('room_id', code);
  check(r1.error);
  const r2 = await db().from('guesses').delete().eq('room_id', code);
  check(r2.error);
  return updateRoom(code, {
    phase: 'lobby',
    turn_order: [],
    current_turn: 0,
    round: 0,
    winner_id: null,
    last_event: null,
  });
}

async function setScore(code: string, body: Body) {
  const playerId = String(body.playerId || '');
  const score = Math.round(Number(body.score));
  if (!Number.isFinite(score) || Math.abs(score) > 100000) throw new GameError('Poin tidak valid.');
  const { error } = await db().from('players').update({ score }).eq('id', playerId).eq('room_id', code);
  check(error);
  return updateRoom(code);
}

async function kick(code: string, room: RoomRow, body: Body) {
  const playerId = String(body.playerId || '');
  const players = await getPlayers(code);
  const target = players.find((p) => p.id === playerId);
  if (!target) return updateRoom(code);

  const { error } = await db().from('players').delete().eq('id', playerId);
  check(error);

  if (room.phase !== 'describing' && room.phase !== 'pointing') return updateRoom(code);

  const idx = room.turn_order.indexOf(playerId);
  const order = room.turn_order.filter((id) => id !== playerId);
  let current = room.current_turn;
  if (idx >= 0 && idx < current) current -= 1;
  if (current > order.length - 1) current = Math.max(0, order.length - 1);

  const remaining = players.filter((p) => p.status === 'active' && p.id !== playerId);
  if (remaining.length <= 1) {
    await updateRoom(code, { turn_order: order, current_turn: current });
    return finishGame(code, remaining[0]);
  }

  // Jika pemain yang di-kick adalah pembicara terakhir di fase ciri-ciri, langsung ke Sesi Menunjuk.
  if (room.phase === 'describing' && idx === room.turn_order.length - 1 && idx === room.current_turn) {
    return updateRoom(code, { turn_order: order, current_turn: current, phase: 'pointing', last_event: null });
  }
  return updateRoom(code, { turn_order: order, current_turn: current });
}
