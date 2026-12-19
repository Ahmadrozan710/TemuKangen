'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Guess, LastEvent, Phase, PublicPlayer } from '@/lib/types';
import { getThemeImage } from '@/lib/words';
import {
  IconArrowRight,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconMic,
  IconTrophy,
  IconX,
  RankBadge,
} from './icons';
import { ArtThumb, Avatar } from './ui';

/* ------------------------------------------------------------------ */
/* Kartu kata rahasia dengan tombol sembunyikan / tampilkan             */
/* ------------------------------------------------------------------ */
export function WordCard({
  word,
  themeName,
  themeKey,
}: {
  word: string | null;
  themeName: string;
  themeKey?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="surface-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {themeKey && <ArtThumb src={getThemeImage(themeKey)} alt={themeName} size="sm" />}
          <div>
            <p className="text-xs font-medium text-slate-300">Kata rahasia kamu</p>
            <p className="text-sm font-semibold text-white">Tema: {themeName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-700 px-3 text-xs font-semibold text-white transition hover:bg-slate-600"
        >
          {show ? <IconEyeOff size={15} /> : <IconEye size={15} />}
          <span>{show ? 'Sembunyikan' : 'Tampilkan'}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="mt-4 block w-full select-none rounded-xl border border-slate-500/80 bg-slate-700/80 px-4 py-7 text-center transition hover:bg-slate-700"
        aria-label={show ? 'Sembunyikan kata' : 'Tampilkan kata'}
      >
        {show ? (
          <span className="block animate-fadeIn break-words text-3xl font-bold tracking-tight text-teal-200">
            {word ?? '—'}
          </span>
        ) : (
          <div className="space-y-1">
            <span className="block text-xl font-semibold tracking-[0.35em] text-slate-300">••••••</span>
            <span className="block text-xs font-medium text-slate-200">Ketuk untuk melihat kata</span>
          </div>
        )}
      </button>

      <p className="mt-3 text-xs text-slate-300">
        Sebutkan ciri-cirinya saja di Google Meet, jangan ucapkan katanya langsung.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Banner siapa yang sedang bicara                                     */
/* ------------------------------------------------------------------ */
export function SpeakerBanner({ speaker, isMe }: { speaker: PublicPlayer | undefined; isMe: boolean }) {
  if (!speaker) return null;
  if (isMe) {
    return (
      <div className="animate-fadeIn rounded-2xl border border-teal-400/60 bg-slate-800 p-4 shadow-md ring-1 ring-teal-400/25">
        <div className="flex items-center gap-3.5">
          <ArtThumb src="/assets/speaker-turn.png" alt="Giliran bicara" size="md" />
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded-md bg-teal-400 px-2 py-0.5 text-xs font-bold text-slate-950">
              Giliran kamu
            </span>
            <p className="mt-1 text-lg font-semibold text-white">Sebutkan 1 ciri-ciri katamu</p>
            <p className="text-sm text-slate-200">Sampaikan secara lisan di Google Meet.</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="surface-card p-4">
      <div className="flex items-center gap-3.5">
        <ArtThumb src="/assets/speaker-turn.png" alt="Sedang berbicara" size="md" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-300">Sedang mendapat giliran</p>
          <p className="mt-0.5 truncate text-xl font-semibold text-white">{speaker.name}</p>
          <p className="text-sm text-slate-200">Dengarkan ciri-cirinya di Google Meet.</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Urutan giliran                                                      */
/* ------------------------------------------------------------------ */
export function TurnOrder({
  order,
  players,
  currentTurn,
  phase,
  meId,
}: {
  order: string[];
  players: PublicPlayer[];
  currentTurn: number;
  phase: Phase;
  meId?: string | null;
}) {
  const map = new Map(players.map((p) => [p.id, p]));
  return (
    <ol className="space-y-2">
      {order.map((id, i) => {
        const p = map.get(id);
        if (!p) return null;
        const isCurrent = phase === 'describing' && i === currentTurn;
        const done = phase === 'pointing' || (phase === 'describing' && i < currentTurn);
        return (
          <li
            key={id}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
              isCurrent
                ? 'border-teal-400/60 bg-slate-700/90 shadow-sm ring-1 ring-teal-400/20'
                : done
                  ? 'border-slate-700/60 bg-slate-900/35 opacity-70'
                  : 'border-slate-700/80 bg-slate-900/50'
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                isCurrent
                  ? 'bg-teal-400/20 text-teal-200 ring-1 ring-inset ring-teal-400/35'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {i + 1}
            </span>
            <Avatar name={p.name} />
            <span className="min-w-0 flex-1 truncate text-base font-medium text-white">
              {p.name}
              {id === meId && (
                <span className="ml-2 rounded bg-teal-400/20 px-1.5 py-0.5 text-xs font-semibold text-teal-200">
                  Kamu
                </span>
              )}
            </span>
            {isCurrent ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-teal-400 px-3 py-1 text-xs font-bold text-slate-950">
                <IconMic size={13} /> Bicara
              </span>
            ) : done ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-teal-300">
                <IconCheck size={14} /> Selesai
              </span>
            ) : (
              <span className="shrink-0 text-xs font-medium text-slate-400">Menunggu</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Klasemen                                                            */
/* ------------------------------------------------------------------ */
export function Leaderboard({
  players,
  meId,
  winnerId,
  renderExtra,
}: {
  players: PublicPlayer[];
  meId?: string | null;
  winnerId?: string | null;
  renderExtra?: (p: PublicPlayer) => ReactNode;
}) {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  let lastScore: number | null = null;
  let lastRank = 0;
  return (
    <ul className="divide-y divide-slate-700">
      {sorted.map((p, i) => {
        const rank = p.score === lastScore ? lastRank : i + 1;
        lastScore = p.score;
        lastRank = rank;
        const eliminated = p.status === 'eliminated';
        const isWinner = p.id === winnerId;
        const isMe = p.id === meId;
        return (
          <li key={p.id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-center gap-3">
              <RankBadge rank={rank} />
              <Avatar name={p.name} dim={eliminated && !isWinner} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-base font-medium text-white">{p.name}</span>
                  {isWinner && (
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-950">
                      Pemenang
                    </span>
                  )}
                  {isMe && (
                    <span className="rounded bg-teal-400/25 px-1.5 py-0.5 text-[11px] font-semibold text-teal-200">
                      Kamu
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">
                  {eliminated ? 'Tereliminasi' : 'Bertahan'}
                  {p.word && (
                    <>
                      {' · '}Kata: <span className="font-semibold text-teal-300">{p.word}</span>
                    </>
                  )}
                </p>
              </div>
              <span
                className={`text-base font-bold tabular-nums ${
                  p.score < 0 ? 'text-rose-300' : 'text-white'
                }`}
              >
                {p.score}
              </span>
            </div>
            {renderExtra?.(p)}
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Antrean tebakan                                                     */
/* ------------------------------------------------------------------ */
export function GuessQueue({
  guesses,
  players,
  meId,
  renderHeadActions,
}: {
  guesses: Guess[];
  players: PublicPlayer[];
  meId?: string | null;
  renderHeadActions?: (g: Guess, target: PublicPlayer | undefined) => ReactNode;
}) {
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '?';
  const head = guesses[0];
  if (!head) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-500 bg-slate-800/90 p-5 text-center">
        <ArtThumb src="/assets/pointing-target.png" alt="Menunggu tebakan" size="md" className="mx-auto" />
        <p className="mt-2.5 text-sm font-semibold text-white">Belum ada pemain yang menunjuk</p>
        <p className="mt-0.5 text-xs text-slate-300">
          Pilih salah satu pemain aktif jika kamu ingin menebak katanya.
        </p>
      </div>
    );
  }
  const target = players.find((p) => p.id === head.target_id);
  const you = (id: string) => (id === meId ? ' (Kamu)' : '');
  return (
    <div className="space-y-3">
      <div className="animate-fadeIn rounded-2xl border border-rose-400/50 bg-rose-500/20 p-4 shadow-md">
        <div className="flex items-start gap-3.5">
          <ArtThumb src="/assets/pointing-target.png" alt="Menebak kata" size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-rose-200">Antrean tebakan saat ini</p>
            <p className="mt-0.5 text-base font-semibold leading-snug text-white">
              {name(head.guesser_id)}
              {you(head.guesser_id)}{' '}
              <span className="font-normal text-rose-100">ingin menebak kata milik</span>{' '}
              {name(head.target_id)}
              {you(head.target_id)}
            </p>
            <p className="mt-1 text-xs text-slate-200">Sebutkan tebakanmu lewat Google Meet.</p>
          </div>
        </div>
        {renderHeadActions?.(head, target)}
      </div>

      {guesses.length > 1 && (
        <div className="surface-inset px-4 py-3">
          <p className="mb-1.5 text-xs font-medium text-slate-300">Antrean berikutnya</p>
          <ol className="space-y-1">
            {guesses.slice(1).map((g, i) => (
              <li key={g.id} className="flex flex-wrap items-center gap-1.5 text-sm text-white">
                <span className="w-4 text-xs text-slate-300">{i + 2}.</span>
                <span className="font-medium">
                  {name(g.guesser_id)}
                  {you(g.guesser_id)}
                </span>
                <IconArrowRight size={13} className="text-teal-300" />
                <span className="font-medium">
                  {name(g.target_id)}
                  {you(g.target_id)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Notifikasi hasil tebakan                                            */
/* ------------------------------------------------------------------ */
export function EventToast({ event }: { event: LastEvent | null }) {
  const [visible, setVisible] = useState<LastEvent | null>(null);
  const seen = useRef<string | null | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = event?.id ?? null;

  useEffect(() => {
    if (seen.current === undefined) {
      seen.current = id;
      return;
    }
    if (!event || !id || seen.current === id) return;
    seen.current = id;
    setVisible(event);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(null), 5500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  if (!visible) return null;
  let accent = 'border-slate-500 bg-slate-800 text-white';
  let content: ReactNode = null;
  if (visible.type === 'correct') {
    accent = 'border-emerald-400/60 bg-emerald-900 text-white';
    content = (
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
          <IconCheck size={13} />
        </span>
        <div className="text-left text-sm">
          <p className="font-semibold">
            Tebakan benar — kata milik {visible.targetName} adalah “{visible.word}”
          </p>
          <p className="text-xs text-emerald-200">
            {visible.guesserName} +10 poin · {visible.targetName} tereliminasi
          </p>
        </div>
      </div>
    );
  } else if (visible.type === 'wrong') {
    accent = 'border-rose-400/60 bg-rose-900 text-white';
    content = (
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-400 text-slate-950">
          <IconX size={13} />
        </span>
        <div className="text-left text-sm">
          <p className="font-semibold">Tebakan kurang tepat</p>
          <p className="text-xs text-rose-200">
            {visible.guesserName} −5 poin · {visible.targetName} +5 poin
          </p>
        </div>
      </div>
    );
  } else if (visible.type === 'winner') {
    accent = 'border-amber-400/60 bg-amber-900 text-white';
    content = (
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950">
          <IconTrophy size={13} />
        </span>
        <div className="text-left text-sm">
          <p className="font-semibold">Permainan selesai</p>
          {visible.winnerName && (
            <p className="text-xs text-amber-200">
              {visible.winnerName} bertahan terakhir dan mendapat +20 poin.
            </p>
          )}
        </div>
      </div>
    );
  } else {
    content = (
      <p className="text-sm">
        Giliran tebak {visible.guesserName} terhadap {visible.targetName} dilewati.
      </p>
    );
  }

  return (
    <div
      onClick={() => setVisible(null)}
      className={`fixed inset-x-0 top-16 z-50 mx-auto w-[92%] max-w-md animate-fadeIn cursor-pointer rounded-xl border px-4 py-3 shadow-2xl ${accent}`}
    >
      {content}
    </div>
  );
}

export function LiveDot({ live }: { live: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200"
      title={live ? 'Tersambung real-time' : 'Menyinkronkan...'}
    >
      <span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-400' : 'animate-pulse bg-amber-300'}`} />
      {live ? 'Terhubung' : 'Sinkronisasi'}
    </span>
  );
}
