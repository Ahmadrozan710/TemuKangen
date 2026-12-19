'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  IconBan,
  IconCheck,
  IconCopy,
  IconEdit,
  IconLock,
  IconShare,
  IconX,
} from '@/components/icons';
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
import { EventToast, GuessQueue, Leaderboard, LiveDot, TurnOrder } from '@/components/game';
import { ThemePicker } from '@/components/ThemePicker';
import { copyText, sendAction } from '@/lib/api';
import { getAdminToken, saveAdminToken } from '@/lib/session';
import { useRoomState } from '@/lib/useRoom';
import type { PublicPlayer, RoomState } from '@/lib/types';
import { CUSTOM_THEME, getThemeImage } from '@/lib/words';

type Act = (action: string, payload?: Record<string, unknown>, confirmMsg?: string) => Promise<void>;

export default function AdminPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code || '').toUpperCase();
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const key = url.searchParams.get('key');
    if (key) {
      saveAdminToken(code, key);
      window.history.replaceState(null, '', url.pathname);
    }
    setAdminToken(getAdminToken(code));
    setReady(true);
  }, [code]);

  const { state, error, loading, live, refresh } = useRoomState(code, { adminToken }, ready);

  const act: Act = async (action, payload = {}, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusy(true);
    setErr(null);
    try {
      await sendAction(code, { action, adminToken, ...payload });
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
      refresh();
    } finally {
      setBusy(false);
    }
  };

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
  if (!state.isAdmin) {
    return (
      <FullScreenMessage image="/assets/lobby-waiting.png" title="Akses khusus Admin">
        <p>
          Halaman ini hanya bisa dibuka dari browser pembuat room atau melalui link pemulihan Admin.
        </p>
        <Link
          href={`/room/${code}`}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-teal-400 px-4 text-sm font-semibold text-slate-950 hover:bg-teal-300"
        >
          Masuk sebagai pemain
        </Link>
      </FullScreenMessage>
    );
  }

  const { room } = state;

  return (
    <div className="space-y-4">
      <EventToast event={room.last_event} />

      {/* Header Admin */}
      <Card>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <span className="font-semibold text-teal-300">Panel Admin</span>
          <LiveDot live={live} />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <ArtThumb src={getThemeImage(room.theme_key)} alt={room.theme_name} size="md" />
            <div className="min-w-0">
              <p className="font-mono text-2xl font-bold tracking-widest text-white">{code}</p>
              <p className="truncate text-xs text-slate-200">
                {room.theme_name}
                {room.phase !== 'lobby' && ` · Game ${room.game_number} · Putaran ${room.round}`}
              </p>
            </div>
          </div>
          <PhaseBadge phase={room.phase} />
        </div>
      </Card>

      <InviteBox code={code} adminToken={adminToken!} collapsed={room.phase !== 'lobby'} />

      {room.phase === 'lobby' && <LobbyControls state={state} busy={busy} act={act} />}
      {room.phase === 'describing' && <DescribingControls state={state} busy={busy} act={act} />}
      {room.phase === 'pointing' && <PointingControls state={state} busy={busy} act={act} />}
      {room.phase === 'finished' && <FinishedControls state={state} busy={busy} act={act} />}

      {(room.phase === 'describing' || room.phase === 'pointing') && (
        <Card>
          <SectionTitle>Urutan giliran</SectionTitle>
          <TurnOrder
            order={room.turn_order}
            players={state.players}
            currentTurn={room.current_turn}
            phase={room.phase}
          />
        </Card>
      )}

      <PlayerManager state={state} busy={busy} act={act} />

      <ErrorBanner message={err} onClose={() => setErr(null)} />
    </div>
  );
}

/* ===================================================================== */

function InviteBox({ code, adminToken, collapsed }: { code: string; adminToken: string; collapsed: boolean }) {
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);
  const link = `${origin}/room/${code}`;
  const waText = `Ayo main *Jangan Sampai Orang Tau*!\n\n1. Masuk ke Google Meet dulu\n2. Buka link permainan ini di HP:\n${link}\n\nKode room: ${code}`;
  const adminLink = `${origin}/admin/${code}?key=${adminToken}`;

  const doCopy = async (text: string, label: string) => {
    const ok = await copyText(text);
    setCopied(ok ? label : 'Gagal menyalin otomatis, silakan salin manual.');
    setTimeout(() => setCopied(null), 2500);
  };

  const body = (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-700/75 px-3 py-2">
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-white">{link}</span>
        <button
          type="button"
          onClick={() => doCopy(link, 'Link room disalin')}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-teal-300 hover:bg-teal-400/15"
        >
          Salin URL
        </button>
      </div>

      <Button variant="primary" onClick={() => doCopy(waText, 'Pesan undangan disalin ke clipboard')}>
        <IconCopy size={16} />
        <span>Salin Link untuk WhatsApp</span>
      </Button>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-500 bg-slate-700 px-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-600"
        >
          <IconShare size={15} />
          <span>Kirim WhatsApp</span>
        </a>
        <a
          href={`/room/${code}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-500 bg-slate-700 px-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-600"
        >
          Ikut bermain
        </a>
      </div>

      {copied && <p className="text-center text-xs font-semibold text-teal-300">{copied}</p>}

      <details className="pt-1 text-xs text-slate-300">
        <summary className="cursor-pointer font-medium text-slate-200 hover:text-white">
          Link pemulihan Admin (untuk pindah perangkat)
        </summary>
        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-600 bg-slate-700/70 px-3 py-2">
          <span className="text-slate-200">Jangan bagikan link ini ke pemain.</span>
          <button
            type="button"
            onClick={() => doCopy(adminLink, 'Link Admin disalin')}
            className="shrink-0 font-semibold text-teal-300 underline"
          >
            Salin link
          </button>
        </div>
      </details>
    </div>
  );

  if (collapsed) {
    return (
      <details className="surface-card px-5 py-3.5">
        <summary className="cursor-pointer text-sm font-semibold text-white">
          Link undangan pemain
        </summary>
        <div className="mt-3">{body}</div>
      </details>
    );
  }

  return (
    <Card>
      <SectionTitle>Link undangan</SectionTitle>
      {body}
    </Card>
  );
}

/* ===================================================================== */

function LobbyControls({ state, busy, act }: { state: RoomState; busy: boolean; act: Act }) {
  const { room, players } = state;
  const [editing, setEditing] = useState(false);
  const [themeKey, setThemeKey] = useState(room.theme_key);
  const [customText, setCustomText] = useState((state.customWords ?? []).join('\n'));

  return (
    <Card>
      <SectionTitle>Persiapan permainan</SectionTitle>
      <p className="text-sm text-slate-200">
        {players.length} pemain sudah masuk.{' '}
        {players.length < 2
          ? 'Minimal 2 pemain untuk memulai (disarankan 3 orang atau lebih).'
          : 'Tekan tombol di bawah jika semua pemain sudah siap.'}
      </p>

      <Button
        variant="success"
        className="mt-3.5"
        disabled={busy || players.length < 2}
        onClick={() => act('start', {}, `Mulai permainan dengan ${players.length} pemain?`)}
      >
        Mulai Permainan
      </Button>

      <div className="mt-4 border-t border-slate-700 pt-4">
        {!editing ? (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-300">Tema kata saat ini</p>
              <p className="text-sm font-semibold text-white">{room.theme_name}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              Ganti tema
            </Button>
          </div>
        ) : (
          <>
            <ThemePicker
              value={themeKey}
              onChange={setThemeKey}
              customText={customText}
              onCustomText={setCustomText}
            />
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" size="md" className="flex-1" onClick={() => setEditing(false)}>
                Batal
              </Button>
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                disabled={busy}
                onClick={async () => {
                  await act('set_theme', {
                    themeKey,
                    customWords: themeKey === CUSTOM_THEME.key ? customText : undefined,
                  });
                  setEditing(false);
                }}
              >
                Simpan tema
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

function DescribingControls({ state, busy, act }: { state: RoomState; busy: boolean; act: Act }) {
  const { room, players } = state;
  const speakerId = room.turn_order[room.current_turn];
  const speaker = players.find((p) => p.id === speakerId);
  const isLast = room.current_turn >= room.turn_order.length - 1;
  const nextP = players.find((p) => p.id === room.turn_order[room.current_turn + 1]);

  return (
    <Card>
      <SectionTitle
        action={
          <span className="text-xs font-medium text-slate-300">
            {room.current_turn + 1} / {room.turn_order.length}
          </span>
        }
      >
        Giliran menyebutkan ciri-ciri
      </SectionTitle>

      <div className="surface-inset p-4">
        <p className="text-xs text-slate-300">Sedang berbicara</p>
        <p className="mt-0.5 text-xl font-semibold text-white">{speaker?.name ?? '—'}</p>
        {speaker?.word && (
          <p className="mt-1 text-sm text-slate-200">
            Kata rahasia: <strong className="font-semibold text-teal-300">{speaker.word}</strong>
          </p>
        )}
      </div>

      <Button
        className="mt-3.5"
        variant={isLast ? 'warning' : 'primary'}
        disabled={busy}
        onClick={() => act('next_turn', { expectedTurn: room.current_turn })}
      >
        {isLast ? 'Lanjut ke Sesi Menunjuk' : 'Lanjut ke Pemain Berikutnya'}
      </Button>

      {!isLast && (
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300">
          <span>Berikutnya: {nextP?.name ?? '—'}</span>
          <button
            type="button"
            disabled={busy}
            onClick={() => act('start_pointing', {}, 'Lewati sisa giliran dan langsung masuk Sesi Menunjuk?')}
            className="font-semibold text-teal-300 hover:text-teal-200 hover:underline"
          >
            Langsung sesi menunjuk
          </button>
        </div>
      )}
    </Card>
  );
}

function PointingControls({ state, busy, act }: { state: RoomState; busy: boolean; act: Act }) {
  const { guesses, players, room } = state;
  const guessedSet = new Set(room.guessed_player_ids ?? []);
  const activePlayers = players.filter((p) => p.status === 'active');
  const usedActiveCount = activePlayers.filter((p) => guessedSet.has(p.id)).length;
  const allUsed = activePlayers.length > 0 && usedActiveCount >= activePlayers.length && guesses.length === 0;

  return (
    <Card>
      <SectionTitle
        action={
          <span className="text-xs font-medium text-slate-300">
            Sudah menebak: {usedActiveCount}/{activePlayers.length}
          </span>
        }
      >
        Sesi menunjuk & verifikasi
      </SectionTitle>
      <GuessQueue
        guesses={guesses}
        players={players}
        renderHeadActions={(g, target) => (
          <div className="mt-3.5 rounded-xl border border-slate-500/80 bg-slate-800 p-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-200">Kata milik {target?.name}:</span>
              <span className="text-lg font-bold text-teal-300">{target?.word ?? '—'}</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button
                variant="success"
                size="md"
                disabled={busy}
                onClick={() => act('resolve', { guessId: g.id, correct: true })}
              >
                <IconCheck size={16} />
                <span>Benar</span>
              </Button>
              <Button
                variant="danger"
                size="md"
                disabled={busy}
                onClick={() => act('resolve', { guessId: g.id, correct: false })}
              >
                <IconX size={16} />
                <span>Salah</span>
              </Button>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300">
              <span>Benar: +10 (lawan gugur) · Salah: −5 / +5</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => act('skip_guess', { guessId: g.id })}
                className="font-semibold text-slate-200 hover:text-white hover:underline"
              >
                Lewati
              </button>
            </div>
          </div>
        )}
      />

      {allUsed && (
        <p className="mt-3 rounded-xl border border-teal-400/40 bg-teal-400/15 px-3.5 py-2 text-center text-xs font-medium text-teal-200">
          Seluruh pemain aktif sudah menggunakan jatah 1x menebak di sesi ini.
        </p>
      )}

      <Button
        variant={allUsed ? 'primary' : 'secondary'}
        className="mt-3.5"
        disabled={busy}
        onClick={() =>
          act(
            'next_round',
            {},
            guesses.length > 0
              ? `Masih ada ${guesses.length} antrean tebakan. Tetap lanjut ke putaran ciri-ciri berikutnya?`
              : undefined,
          )
        }
      >
        Lanjut Ronde Ciri-Ciri Berikutnya
      </Button>
    </Card>
  );
}

function FinishedControls({ state, busy, act }: { state: RoomState; busy: boolean; act: Act }) {
  const winner = state.players.find((p) => p.id === state.room.winner_id);
  return (
    <>
      <Card className="border-amber-400/50 bg-amber-500/20">
        <div className="flex items-center gap-4">
          <ArtThumb src="/assets/winner-trophy.png" alt="Pemenang" size="lg" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-200">Bertahan terakhir</p>
            <p className="mt-0.5 truncate text-2xl font-bold text-white">{winner?.name ?? '—'}</p>
            {winner && <p className="text-sm font-semibold text-amber-200">+20 poin bonus</p>}
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle>Klasemen akhir</SectionTitle>
        <Leaderboard players={state.players} winnerId={state.room.winner_id} />
      </Card>

      <Card>
        <SectionTitle>Main ronde baru</SectionTitle>
        <div className="space-y-2">
          <Button variant="primary" disabled={busy} onClick={() => act('new_game', { resetScores: false })}>
            Main Ronde Baru (Akumulasi Poin)
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => act('new_game', { resetScores: true }, 'Reset semua poin pemain kembali ke 0?')}
          >
            Mulai Baru & Reset Poin
          </Button>
          <p className="pt-1 text-xs text-slate-300">
            Pemain akan kembali ke lobby dan kamu bisa mengganti tema kata sebelum memulai.
          </p>
        </div>
      </Card>
    </>
  );
}

/* ===================================================================== */

function PlayerManager({ state, busy, act }: { state: RoomState; busy: boolean; act: Act }) {
  const { players, room } = state;
  return (
    <Card>
      <SectionTitle>Daftar pemain ({players.length})</SectionTitle>
      {players.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-200">
          Belum ada pemain yang masuk. Bagikan link undangan ke grup WhatsApp.
        </p>
      ) : (
        <ul className="divide-y divide-slate-700">
          {players.map((p) => (
            <PlayerRow key={p.id} p={p} busy={busy} act={act} inGame={room.phase !== 'lobby'} />
          ))}
        </ul>
      )}
      {room.phase !== 'lobby' && (
        <p className="mt-3 flex items-center gap-1.5 border-t border-slate-700 pt-3 text-xs text-slate-300">
          <IconLock size={14} className="text-teal-300" />
          <span>Kata rahasia seluruh pemain tampil di sini. Jangan bagikan layar ini di Google Meet.</span>
        </p>
      )}
    </Card>
  );
}

function PlayerRow({ p, busy, act, inGame }: { p: PublicPlayer; busy: boolean; act: Act; inGame: boolean }) {
  const [editing, setEditing] = useState(false);
  const [score, setScore] = useState(String(p.score));
  useEffect(() => {
    if (!editing) setScore(String(p.score));
  }, [p.score, editing]);

  const save = async () => {
    await act('set_score', { playerId: p.id, score: Number(score) });
    setEditing(false);
  };

  return (
    <li className="py-2.5 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <Avatar name={p.name} dim={p.status === 'eliminated'} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{p.name}</p>
          {inGame && (
            <p className="text-xs text-slate-300">
              {p.status === 'eliminated' ? 'Tereliminasi' : 'Aktif'}
              {p.word && (
                <>
                  {' · '}
                  <span className="font-semibold text-teal-300">{p.word}</span>
                </>
              )}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setEditing((e) => !e)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-700 px-2.5 text-sm font-semibold tabular-nums text-white hover:bg-slate-600"
          title="Edit poin manual"
        >
          <span className={p.score < 0 ? 'text-rose-300' : ''}>{p.score}</span>
          <IconEdit size={13} className="text-slate-300" />
        </button>

        {!inGame && (
          <button
            type="button"
            onClick={() => act('kick', { playerId: p.id }, `Keluarkan "${p.name}" dari room?`)}
            disabled={busy}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-rose-500/25 hover:text-rose-200 disabled:opacity-40"
            title="Keluarkan pemain"
            aria-label={`Keluarkan ${p.name}`}
          >
            <IconBan size={16} />
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-600 bg-slate-700/70 p-2.5">
          <div className="flex flex-1 items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => setScore(String(Number(score || 0) - 5))}>
              −5
            </Button>
            <input
              type="number"
              inputMode="numeric"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="h-9 w-20 min-w-0 flex-1 rounded-lg border border-slate-500 bg-slate-900 px-2 text-center text-sm font-semibold tabular-nums text-white outline-none focus:border-teal-400"
            />
            <Button variant="secondary" size="sm" onClick={() => setScore(String(Number(score || 0) + 5))}>
              +5
            </Button>
          </div>
          <div className="flex gap-1.5">
            <Button
              variant="primary"
              size="sm"
              disabled={busy || score === '' || Number.isNaN(Number(score))}
              onClick={save}
            >
              Simpan
            </Button>
            {inGame && (
              <Button
                variant="danger"
                size="sm"
                disabled={busy}
                onClick={() => act('kick', { playerId: p.id }, `Keluarkan "${p.name}" dari room?`)}
              >
                Kick
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
