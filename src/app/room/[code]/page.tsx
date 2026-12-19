'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArtThumb,
  Avatar,
  Button,
  Card,
  ErrorBanner,
  FullScreenMessage,
  Loading,
  PhaseBadge,
  SectionTitle,
} from '@/components/ui';
import {
  EventToast,
  GuessQueue,
  Leaderboard,
  LiveDot,
  SpeakerBanner,
  TurnOrder,
  WordCard,
} from '@/components/game';
import { postJson, sendAction } from '@/lib/api';
import { clearPlayerSession, getPlayerSession, savePlayerSession, type PlayerSession } from '@/lib/session';
import { useRoomState } from '@/lib/useRoom';
import type { RoomState } from '@/lib/types';
import { getThemeImage } from '@/lib/words';

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code || '').toUpperCase();
  const [session, setSession] = useState<PlayerSession | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setSession(getPlayerSession(code));
    setReady(true);
  }, [code]);

  const { state, error, loading, live, refresh } = useRoomState(code, { playerToken: session?.token }, ready);

  useEffect(() => {
    if (state?.invalidPlayer && session) {
      clearPlayerSession(code);
      setSession(null);
      setNotice('Kamu dikeluarkan dari room oleh Admin. Silakan bergabung ulang jika diperlukan.');
    }
  }, [state?.invalidPlayer, session, code]);

  if (!ready || (loading && !state)) return <Loading />;
  if (!state) {
    return (
      <FullScreenMessage image="/assets/pointing-target.png" title="Room tidak ditemukan">
        <p>{error}</p>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-xl bg-teal-400 px-4 text-sm font-semibold text-slate-950 hover:bg-teal-300"
        >
          Kembali ke beranda
        </Link>
      </FullScreenMessage>
    );
  }

  if (session && !state.me && !state.invalidPlayer) return <Loading />;

  if (!session || !state.me) {
    return (
      <JoinScreen
        code={code}
        state={state}
        notice={notice}
        onJoined={(s) => {
          savePlayerSession(code, s);
          setNotice(null);
          setSession(s);
        }}
      />
    );
  }

  return <GameScreen code={code} state={state} session={session} live={live} refresh={refresh} />;
}

/* ===================================================================== */
/* JOIN                                                                   */
/* ===================================================================== */

function JoinScreen({
  code,
  state,
  notice,
  onJoined,
}: {
  code: string;
  state: RoomState;
  notice: string | null;
  onJoined: (s: PlayerSession) => void;
}) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inProgress = state.room.phase === 'describing' || state.room.phase === 'pointing';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await postJson<{ playerId: string; token: string; name: string }>(`/api/rooms/${code}/join`, { name });
      onJoined(res);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-3.5">
          <ArtThumb src={getThemeImage(state.room.theme_key)} alt={state.room.theme_name} size="md" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-300">
              Room <span className="font-mono font-semibold text-teal-300">{code}</span>
            </p>
            <h1 className="truncate text-lg font-semibold text-white">Tema: {state.room.theme_name}</h1>
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-xl border border-amber-400/50 bg-amber-500/20 px-3.5 py-2.5 text-sm text-amber-100">
            {notice}
          </div>
        )}

        <div className="mt-5 border-t border-slate-700 pt-4">
          {inProgress ? (
            <div className="py-2 text-center">
              <ArtThumb src="/assets/lobby-waiting.png" alt="Permainan berlangsung" size="md" className="mx-auto" />
              <p className="mt-2.5 text-base font-semibold text-white">Permainan sedang berlangsung</p>
              <p className="mt-1 text-sm text-slate-200">
                Tunggu ronde ini selesai, lalu muat ulang halaman untuk ikut bergabung.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-white">Nama panggilan</label>
                <p className="text-xs text-slate-300">Nama ini akan tampil di urutan giliran dan klasemen.</p>
              </div>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Tante Rina"
                maxLength={20}
                autoFocus
                className="input-field"
              />
              <Button type="submit" variant="primary" disabled={busy || !name.trim()}>
                {busy ? 'Bergabung...' : 'Masuk ke Lobby'}
              </Button>
            </form>
          )}
        </div>
      </Card>

      {state.players.length > 0 && (
        <Card>
          <SectionTitle>
            {inProgress ? 'Klasemen sementara' : `Pemain bergabung (${state.players.length})`}
          </SectionTitle>
          {inProgress ? (
            <Leaderboard players={state.players} />
          ) : (
            <PlayerChips names={state.players.map((p) => p.name)} />
          )}
        </Card>
      )}

      <ErrorBanner message={err} onClose={() => setErr(null)} />
    </div>
  );
}

function PlayerChips({ names, me }: { names: string[]; me?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {names.map((n) => (
        <span
          key={n}
          className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-medium ${
            n === me
              ? 'border-teal-300/60 bg-teal-400/20 text-white'
              : 'border-slate-600 bg-slate-700/80 text-white'
          }`}
        >
          <Avatar name={n} />
          <span>{n}</span>
        </span>
      ))}
    </div>
  );
}

/* ===================================================================== */
/* GAME                                                                   */
/* ===================================================================== */

function GameScreen({
  code,
  state,
  session,
  live,
  refresh,
}: {
  code: string;
  state: RoomState;
  session: PlayerSession;
  live: boolean;
  refresh: () => Promise<void>;
}) {
  const { room, players, guesses } = state;
  const me = state.me!;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const eliminated = me.status === 'eliminated';
  const inGame = room.phase === 'describing' || room.phase === 'pointing';

  const act = async (action: string, payload: Record<string, unknown> = {}) => {
    setBusy(true);
    setErr(null);
    try {
      await sendAction(code, { action, playerToken: session.token, ...payload });
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
      refresh();
    } finally {
      setBusy(false);
    }
  };

  const speakerId = room.turn_order[room.current_turn];
  const speaker = players.find((p) => p.id === speakerId);
  const winner = players.find((p) => p.id === room.winner_id);

  return (
    <div className="space-y-4">
      <EventToast event={room.last_event} />

      {/* Status Bar Pemain */}
      <div className="surface-card flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={me.name} size="lg" dim={eliminated} />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-white">{me.name}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <PhaseBadge phase={room.phase} />
              <LiveDot live={live} />
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] font-medium text-slate-300">Poin</p>
          <p className={`text-xl font-bold tabular-nums ${me.score < 0 ? 'text-rose-300' : 'text-teal-300'}`}>
            {me.score}
          </p>
        </div>
      </div>

      {/* LOBBY */}
      {room.phase === 'lobby' && (
        <>
          <Card>
            <div className="flex items-center gap-4">
              <ArtThumb src="/assets/lobby-waiting.png" alt="Menunggu mulai" size="lg" />
              <div className="min-w-0">
                <p className="text-base font-semibold text-white">Menunggu permainan dimulai</p>
                <p className="mt-0.5 text-sm text-slate-200">
                  Admin akan memulai permainan setelah semua anggota keluarga masuk.
                </p>
                <p className="mt-1.5 text-xs font-semibold text-teal-300">Tema: {room.theme_name}</p>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle>Pemain di lobby ({players.length})</SectionTitle>
            <PlayerChips names={players.map((p) => p.name)} me={me.name} />
          </Card>
        </>
      )}

      {/* IN GAME */}
      {inGame && (
        <>
          <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-200">
            <span>Permainan ke-{room.game_number}</span>
            <span>Putaran ciri-ciri ke-{room.round}</span>
          </div>

          {eliminated ? (
            <Card>
              <div className="flex items-center gap-3.5">
                <ArtThumb src="/assets/spectator-watch.png" alt="Mode penonton" size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Mode penonton</p>
                  <p className="text-sm text-slate-200">
                    Kata milikmu sudah tertebak: <strong className="font-semibold text-teal-300">{me.word}</strong>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Kamu tetap dapat menyimak giliran bicara dan klasemen.
                  </p>
                </div>
              </div>
            </Card>
          ) : (
            <WordCard word={me.word} themeName={room.theme_name} themeKey={room.theme_key} />
          )}

          {room.phase === 'describing' && <SpeakerBanner speaker={speaker} isMe={speakerId === me.id} />}

          {room.phase === 'pointing' && (
            <>
              <GuessQueue guesses={guesses} players={players} meId={me.id} />
              {!eliminated && <PointPanel state={state} busy={busy} act={act} />}
            </>
          )}

          <Card>
            <SectionTitle>Urutan giliran</SectionTitle>
            <TurnOrder
              order={room.turn_order}
              players={players}
              currentTurn={room.current_turn}
              phase={room.phase}
              meId={me.id}
            />
          </Card>
        </>
      )}

      {/* FINISHED */}
      {room.phase === 'finished' && (
        <Card className="border-amber-400/50 bg-amber-500/20">
          <div className="flex items-center gap-4">
            <ArtThumb src="/assets/winner-trophy.png" alt="Pemenang" size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-200">Pemain terakhir yang bertahan</p>
              <p className="mt-0.5 truncate text-2xl font-bold text-white">{winner?.name ?? '—'}</p>
              {winner && <p className="text-sm font-semibold text-amber-200">Bonus +20 poin</p>}
              <p className="mt-1 text-xs text-slate-200">Menunggu Admin memulai ronde baru...</p>
            </div>
          </div>
        </Card>
      )}

      {room.phase !== 'lobby' && (
        <Card>
          <SectionTitle>{room.phase === 'finished' ? 'Klasemen akhir' : 'Klasemen poin'}</SectionTitle>
          <Leaderboard players={players} meId={me.id} winnerId={room.winner_id} />
        </Card>
      )}

      <p className="text-center text-xs text-slate-300">
        Room {code} · Sesi tersimpan otomatis di browser ini
      </p>

      <ErrorBanner message={err} onClose={() => setErr(null)} />
    </div>
  );
}

function PointPanel({
  state,
  busy,
  act,
}: {
  state: RoomState;
  busy: boolean;
  act: (action: string, payload?: Record<string, unknown>) => Promise<void>;
}) {
  const me = state.me!;
  const alreadyGuessed = (state.room.guessed_player_ids ?? []).includes(me.id);
  const myGuess = state.guesses.find((g) => g.guesser_id === me.id);
  const targets = state.players.filter((p) => p.status === 'active' && p.id !== me.id);

  if (alreadyGuessed) {
    return (
      <Card>
        <p className="text-sm font-semibold text-teal-300">Kesempatan menebak sudah digunakan</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-200">
          Setiap pemain hanya mendapat maksimal 1 kali menebak di satu sesi menunjuk. Tunggu sesi ini selesai atau lanjut ke putaran ciri-ciri berikutnya.
        </p>
      </Card>
    );
  }

  if (myGuess) {
    const pos = state.guesses.findIndex((g) => g.id === myGuess.id) + 1;
    const target = state.players.find((p) => p.id === myGuess.target_id);
    return (
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              Menunjuk {target?.name}
            </p>
            <p className="text-xs text-slate-200">
              {pos === 1 ? 'Giliranmu menyebutkan tebakan di Google Meet' : `Antrean ke-${pos}`}
            </p>
          </div>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => act('cancel_guess')}>
            Batalkan
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <SectionTitle
        action={<span className="text-xs font-medium text-teal-300">Maks. 1x tebak</span>}
      >
        Pilih pemain yang ingin ditebak
      </SectionTitle>
      <ul className="space-y-2">
        {targets.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-900/50 px-3.5 py-2.5"
          >
            <Avatar name={p.name} />
            <span className="min-w-0 flex-1 truncate text-base font-medium text-white">{p.name}</span>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => act('guess', { targetId: p.id })}>
              Tunjuk / Tebak
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
