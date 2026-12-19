'use client';
import { useState } from 'react';
import { IconBan, IconCheck, IconCopy, IconEdit, IconLock, IconShare, IconX } from '@/components/icons';
import { ArtThumb, Avatar, Button, Card, PhaseBadge, SectionTitle } from '@/components/ui';
import { GuessQueue, Leaderboard, LiveDot, SpeakerBanner, TurnOrder, WordCard } from '@/components/game';
import { ThemePicker } from '@/components/ThemePicker';
import type { Guess, Phase, PublicPlayer } from '@/lib/types';
import { getThemeImage, THEMES } from '@/lib/words';

type RoleView = 'player' | 'admin';
type PlayerScenario = 'join' | 'lobby' | 'my_turn' | 'other_turn' | 'pointing' | 'spectator' | 'finished';
type AdminScenario = 'lobby' | 'describing' | 'pointing' | 'finished';

const SAMPLE_PLAYERS: PublicPlayer[] = [
  { id: 'p1', name: 'Ayah Budi', score: 25, status: 'active', word: 'Rendang' },
  { id: 'p2', name: 'Tante Rina', score: 15, status: 'active', word: 'Nasi Goreng' },
  { id: 'p3', name: 'Kak Dinda', score: 10, status: 'active', word: 'Sate Ayam' },
  { id: 'p4', name: 'Om Hendra', score: -5, status: 'eliminated', word: 'Pempek' },
];

const SAMPLE_GUESSES: Guess[] = [
  { id: 'g1', guesser_id: 'p3', target_id: 'p2', created_at: '2026-12-18T12:00:00Z' },
  { id: 'g2', guesser_id: 'p1', target_id: 'p3', created_at: '2026-12-18T12:00:05Z' },
];

const PLAYER_TABS: { key: PlayerScenario; label: string }[] = [
  { key: 'join', label: '1. Input Nama' },
  { key: 'lobby', label: '2. Lobby' },
  { key: 'my_turn', label: '3. Giliran Saya' },
  { key: 'other_turn', label: '4. Giliran Lawan' },
  { key: 'pointing', label: '5. Sesi Menunjuk' },
  { key: 'spectator', label: '6. Mode Penonton' },
  { key: 'finished', label: '7. Selesai / Juara' },
];

const ADMIN_TABS: { key: AdminScenario; label: string }[] = [
  { key: 'lobby', label: '1. Lobby & Undangan' },
  { key: 'describing', label: '2. Kontrol Ciri-Ciri' },
  { key: 'pointing', label: '3. Verifikasi Tebakan' },
  { key: 'finished', label: '4. Akhir & Ronde Baru' },
];

export default function PreviewClient() {
  const [role, setRole] = useState<RoleView>('player');
  const [pTab, setPTab] = useState<PlayerScenario>('my_turn');
  const [aTab, setATab] = useState<AdminScenario>('pointing');
  const [themeKey, setThemeKey] = useState(THEMES[0].key);
  const [customText, setCustomText] = useState('');
  const [editingTheme, setEditingTheme] = useState(false);
  const [editingScoreId, setEditingScoreId] = useState<string | null>('p1');
  const [queuedSelf, setQueuedSelf] = useState(false);

  const activeOrder = ['p1', 'p2', 'p3'];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-teal-400/40 bg-slate-800 p-3.5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-teal-300">Mode Pratinjau Lokal (Hanya Development)</p>
            <p className="text-xs text-slate-200">Halaman ini otomatis nonaktif (404) saat di-deploy ke Vercel.</p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-600 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setRole('player')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                role === 'player' ? 'bg-teal-400 text-slate-950' : 'text-slate-200 hover:text-white'
              }`}
            >
              Layar Pemain
            </button>
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                role === 'admin' ? 'bg-teal-400 text-slate-950' : 'text-slate-200 hover:text-white'
              }`}
            >
              Layar Admin
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {role === 'player'
            ? PLAYER_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setPTab(t.key)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    pTab === t.key
                      ? 'border-teal-300 bg-teal-400 font-semibold text-slate-950'
                      : 'border-slate-600 bg-slate-700 text-white hover:bg-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))
            : ADMIN_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setATab(t.key)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    aTab === t.key
                      ? 'border-teal-300 bg-teal-400 font-semibold text-slate-950'
                      : 'border-slate-600 bg-slate-700 text-white hover:bg-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
        </div>
      </div>

      {role === 'player' && pTab === 'join' && (
        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-3.5">
              <ArtThumb src={getThemeImage('makanan')} alt="Makanan Indonesia" size="md" />
              <div>
                <p className="text-xs font-medium text-slate-300">
                  Room <span className="font-mono font-semibold text-teal-300">K7PQ2</span>
                </p>
                <h1 className="text-lg font-semibold text-white">Tema: Makanan Indonesia</h1>
              </div>
            </div>
            <div className="mt-5 border-t border-slate-700 pt-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-white">Nama panggilan</label>
                  <p className="text-xs text-slate-300">Nama ini akan tampil di urutan giliran dan klasemen.</p>
                </div>
                <input defaultValue="Tante Rina" className="input-field" />
                <Button variant="primary" onClick={() => setPTab('lobby')}>
                  Masuk ke Lobby
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle>Pemain bergabung (3)</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {['Ayah Budi', 'Kak Dinda', 'Om Hendra'].map((n) => (
                <span
                  key={n}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-600 bg-slate-700/80 py-1 pl-1 pr-3 text-sm font-medium text-white"
                >
                  <Avatar name={n} />
                  <span>{n}</span>
                </span>
              ))}
            </div>
          </Card>
        </div>
      )}

      {role === 'player' && pTab !== 'join' && (
        <div className="space-y-4">
          <div className="surface-card flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name="Tante Rina" size="lg" dim={pTab === 'spectator'} />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-white">Tante Rina</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <PhaseBadge
                    phase={
                      pTab === 'lobby'
                        ? 'lobby'
                        : pTab === 'pointing'
                          ? 'pointing'
                          : pTab === 'finished'
                            ? 'finished'
                            : ('describing' as Phase)
                    }
                  />
                  <LiveDot live={true} />
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] font-medium text-slate-300">Poin</p>
              <p className="text-xl font-bold tabular-nums text-teal-300">15</p>
            </div>
          </div>

          {pTab === 'lobby' && (
            <>
              <Card>
                <div className="flex items-center gap-4">
                  <ArtThumb src="/assets/lobby-waiting.png" alt="Menunggu mulai" size="lg" />
                  <div>
                    <p className="text-base font-semibold text-white">Menunggu permainan dimulai</p>
                    <p className="mt-0.5 text-sm text-slate-200">
                      Admin akan memulai permainan setelah semua anggota keluarga masuk.
                    </p>
                    <p className="mt-1.5 text-xs font-semibold text-teal-300">Tema: Makanan Indonesia</p>
                  </div>
                </div>
              </Card>
              <Card>
                <SectionTitle>Pemain di lobby (4)</SectionTitle>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_PLAYERS.map((p) => (
                    <span
                      key={p.id}
                      className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-medium ${
                        p.id === 'p2'
                          ? 'border-teal-300/60 bg-teal-400/20 text-white'
                          : 'border-slate-600 bg-slate-700/80 text-white'
                      }`}
                    >
                      <Avatar name={p.name} />
                      <span>{p.name}</span>
                    </span>
                  ))}
                </div>
              </Card>
            </>
          )}

          {(pTab === 'my_turn' || pTab === 'other_turn' || pTab === 'pointing' || pTab === 'spectator') && (
            <>
              <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-200">
                <span>Permainan ke-1</span>
                <span>Putaran ciri-ciri ke-2</span>
              </div>

              {pTab === 'spectator' ? (
                <Card>
                  <div className="flex items-center gap-3.5">
                    <ArtThumb src="/assets/spectator-watch.png" alt="Mode penonton" size="md" />
                    <div>
                      <p className="text-sm font-semibold text-white">Mode penonton</p>
                      <p className="text-sm text-slate-200">
                        Kata milikmu sudah tertebak:{' '}
                        <strong className="font-semibold text-teal-300">Nasi Goreng</strong>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Kamu tetap dapat menyimak giliran bicara dan klasemen.
                      </p>
                    </div>
                  </div>
                </Card>
              ) : (
                <WordCard word="Nasi Goreng" themeName="Makanan Indonesia" themeKey="makanan" />
              )}

              {pTab === 'my_turn' && <SpeakerBanner speaker={SAMPLE_PLAYERS[1]} isMe={true} />}
              {(pTab === 'other_turn' || pTab === 'spectator') && (
                <SpeakerBanner speaker={SAMPLE_PLAYERS[0]} isMe={false} />
              )}

              {pTab === 'pointing' && (
                <>
                  <GuessQueue guesses={SAMPLE_GUESSES} players={SAMPLE_PLAYERS} meId="p2" />
                  {queuedSelf ? (
                    <Card>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-white">Menunjuk Ayah Budi</p>
                          <p className="text-xs text-slate-200">Antrean ke-3</p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setQueuedSelf(false)}>
                          Batalkan
                        </Button>
                      </div>
                    </Card>
                  ) : (
                    <Card>
                      <SectionTitle
                        action={<span className="text-xs font-medium text-teal-300">Maks. 1x tebak</span>}
                      >
                        Pilih pemain yang ingin ditebak
                      </SectionTitle>
                      <ul className="space-y-2">
                        {[SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[2]].map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-900/50 px-3.5 py-2.5"
                          >
                            <Avatar name={p.name} />
                            <span className="min-w-0 flex-1 truncate text-base font-medium text-white">
                              {p.name}
                            </span>
                            <Button variant="secondary" size="sm" onClick={() => setQueuedSelf(true)}>
                              Tunjuk / Tebak
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  )}
                </>
              )}

              <Card>
                <SectionTitle>Urutan giliran</SectionTitle>
                <TurnOrder
                  order={activeOrder}
                  players={SAMPLE_PLAYERS}
                  currentTurn={pTab === 'my_turn' ? 1 : 0}
                  phase={pTab === 'pointing' ? 'pointing' : 'describing'}
                  meId="p2"
                />
              </Card>
            </>
          )}

          {pTab === 'finished' && (
            <Card className="border-amber-400/50 bg-amber-500/20">
              <div className="flex items-center gap-4">
                <ArtThumb src="/assets/winner-trophy.png" alt="Pemenang" size="lg" />
                <div>
                  <p className="text-xs font-semibold text-amber-200">Pemain terakhir yang bertahan</p>
                  <p className="mt-0.5 text-2xl font-bold text-white">Ayah Budi</p>
                  <p className="text-sm font-semibold text-amber-200">Bonus +20 poin</p>
                  <p className="mt-1 text-xs text-slate-200">Menunggu Admin memulai ronde baru...</p>
                </div>
              </div>
            </Card>
          )}

          {pTab !== 'lobby' && (
            <Card>
              <SectionTitle>{pTab === 'finished' ? 'Klasemen akhir' : 'Klasemen poin'}</SectionTitle>
              <Leaderboard
                players={SAMPLE_PLAYERS.map((p) => ({
                  ...p,
                  word: pTab === 'finished' || p.status === 'eliminated' ? p.word : null,
                }))}
                meId="p2"
                winnerId={pTab === 'finished' ? 'p1' : null}
              />
            </Card>
          )}
        </div>
      )}

      {role === 'admin' && (
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span className="font-semibold text-teal-300">Panel Admin</span>
              <LiveDot live={true} />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <ArtThumb src={getThemeImage(themeKey)} alt="Tema" size="md" />
                <div className="min-w-0">
                  <p className="font-mono text-2xl font-bold tracking-widest text-white">K7PQ2</p>
                  <p className="truncate text-xs text-slate-200">
                    Makanan Indonesia {aTab !== 'lobby' && '· Game 1 · Putaran 2'}
                  </p>
                </div>
              </div>
              <PhaseBadge phase={aTab} />
            </div>
          </Card>

          {aTab === 'lobby' ? (
            <Card>
              <SectionTitle>Link undangan</SectionTitle>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-700/75 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-white">
                    https://jangansampaiorangtau.vercel.app/room/K7PQ2
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-teal-300">Salin URL</span>
                </div>
                <Button variant="primary">
                  <IconCopy size={16} />
                  <span>Salin Link untuk WhatsApp</span>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <span className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-500 bg-slate-700 px-3 text-sm font-medium text-white shadow-sm">
                    <IconShare size={15} />
                    <span>Kirim WhatsApp</span>
                  </span>
                  <span className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-500 bg-slate-700 px-3 text-sm font-medium text-white shadow-sm">
                    Ikut bermain
                  </span>
                </div>
              </div>
            </Card>
          ) : (
            <details className="surface-card px-5 py-3.5">
              <summary className="cursor-pointer text-sm font-semibold text-white">Link undangan pemain</summary>
              <p className="mt-2 font-mono text-xs text-slate-200">
                https://jangansampaiorangtau.vercel.app/room/K7PQ2
              </p>
            </details>
          )}

          {aTab === 'lobby' && (
            <Card>
              <SectionTitle>Persiapan permainan</SectionTitle>
              <p className="text-sm text-slate-200">
                4 pemain sudah masuk. Tekan tombol di bawah jika semua pemain sudah siap.
              </p>
              <Button variant="success" className="mt-3.5" onClick={() => setATab('describing')}>
                Mulai Permainan
              </Button>
              <div className="mt-4 border-t border-slate-700 pt-4">
                {!editingTheme ? (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-300">Tema kata saat ini</p>
                      <p className="text-sm font-semibold text-white">Makanan Indonesia</p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => setEditingTheme(true)}>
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
                      <Button variant="secondary" size="md" className="flex-1" onClick={() => setEditingTheme(false)}>
                        Batal
                      </Button>
                      <Button variant="primary" size="md" className="flex-1" onClick={() => setEditingTheme(false)}>
                        Simpan tema
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </Card>
          )}

          {aTab === 'describing' && (
            <Card>
              <SectionTitle action={<span className="text-xs font-medium text-slate-300">2 / 3</span>}>
                Giliran menyebutkan ciri-ciri
              </SectionTitle>
              <div className="surface-inset p-4">
                <p className="text-xs text-slate-300">Sedang berbicara</p>
                <p className="mt-0.5 text-xl font-semibold text-white">Tante Rina</p>
                <p className="mt-1 text-sm text-slate-200">
                  Kata rahasia: <strong className="font-semibold text-teal-300">Nasi Goreng</strong>
                </p>
              </div>
              <Button className="mt-3.5" variant="primary" onClick={() => setATab('pointing')}>
                Lanjut ke Pemain Berikutnya
              </Button>
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300">
                <span>Berikutnya: Kak Dinda</span>
                <button
                  type="button"
                  onClick={() => setATab('pointing')}
                  className="font-semibold text-teal-300 hover:text-teal-200 hover:underline"
                >
                  Langsung sesi menunjuk
                </button>
              </div>
            </Card>
          )}

          {aTab === 'pointing' && (
            <Card>
              <SectionTitle>Sesi menunjuk & verifikasi</SectionTitle>
              <GuessQueue
                guesses={SAMPLE_GUESSES}
                players={SAMPLE_PLAYERS}
                renderHeadActions={(_g, target) => (
                  <div className="mt-3.5 rounded-xl border border-slate-500/80 bg-slate-800 p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-slate-200">Kata milik {target?.name}:</span>
                      <span className="text-lg font-bold text-teal-300">{target?.word}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Button variant="success" size="md">
                        <IconCheck size={16} />
                        <span>Benar</span>
                      </Button>
                      <Button variant="danger" size="md">
                        <IconX size={16} />
                        <span>Salah</span>
                      </Button>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300">
                      <span>Benar: +10 (lawan gugur) · Salah: −5 / +5</span>
                      <span className="font-semibold text-slate-200">Lewati</span>
                    </div>
                  </div>
                )}
              />
              <Button variant="secondary" className="mt-3.5" onClick={() => setATab('describing')}>
                Lanjut Ronde Ciri-Ciri Berikutnya
              </Button>
            </Card>
          )}

          {aTab === 'finished' && (
            <>
              <Card className="border-amber-400/50 bg-amber-500/20">
                <div className="flex items-center gap-4">
                  <ArtThumb src="/assets/winner-trophy.png" alt="Pemenang" size="lg" />
                  <div>
                    <p className="text-xs font-semibold text-amber-200">Bertahan terakhir</p>
                    <p className="mt-0.5 text-2xl font-bold text-white">Ayah Budi</p>
                    <p className="text-sm font-semibold text-amber-200">+20 poin bonus</p>
                  </div>
                </div>
              </Card>
              <Card>
                <SectionTitle>Klasemen akhir</SectionTitle>
                <Leaderboard players={SAMPLE_PLAYERS} winnerId="p1" />
              </Card>
              <Card>
                <SectionTitle>Main ronde baru</SectionTitle>
                <div className="space-y-2">
                  <Button variant="primary" onClick={() => setATab('lobby')}>
                    Main Ronde Baru (Akumulasi Poin)
                  </Button>
                  <Button variant="secondary" onClick={() => setATab('lobby')}>
                    Mulai Baru & Reset Poin
                  </Button>
                </div>
              </Card>
            </>
          )}

          {(aTab === 'describing' || aTab === 'pointing') && (
            <Card>
              <SectionTitle>Urutan giliran</SectionTitle>
              <TurnOrder order={activeOrder} players={SAMPLE_PLAYERS} currentTurn={1} phase={aTab} />
            </Card>
          )}

          <Card>
            <SectionTitle>Daftar pemain (4)</SectionTitle>
            <ul className="divide-y divide-slate-700">
              {SAMPLE_PLAYERS.map((p) => (
                <li key={p.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} dim={p.status === 'eliminated'} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{p.name}</p>
                      {aTab !== 'lobby' && (
                        <p className="text-xs text-slate-300">
                          {p.status === 'eliminated' ? 'Tereliminasi' : 'Aktif'} ·{' '}
                          <span className="font-semibold text-teal-300">{p.word}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingScoreId(editingScoreId === p.id ? null : p.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-700 px-2.5 text-sm font-semibold tabular-nums text-white hover:bg-slate-600"
                    >
                      <span className={p.score < 0 ? 'text-rose-300' : ''}>{p.score}</span>
                      <IconEdit size={13} className="text-slate-300" />
                    </button>
                    {aTab === 'lobby' && (
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300">
                        <IconBan size={16} />
                      </span>
                    )}
                  </div>
                  {editingScoreId === p.id && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-600 bg-slate-700/70 p-2.5">
                      <div className="flex flex-1 items-center gap-1.5">
                        <Button variant="secondary" size="sm">
                          −5
                        </Button>
                        <input
                          defaultValue={p.score}
                          className="h-9 w-20 min-w-0 flex-1 rounded-lg border border-slate-500 bg-slate-900 px-2 text-center text-sm font-semibold tabular-nums text-white"
                        />
                        <Button variant="secondary" size="sm">
                          +5
                        </Button>
                      </div>
                      <Button variant="primary" size="sm" onClick={() => setEditingScoreId(null)}>
                        Simpan
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {aTab !== 'lobby' && (
              <p className="mt-3 flex items-center gap-1.5 border-t border-slate-700 pt-3 text-xs text-slate-300">
                <IconLock size={14} className="text-teal-300" />
                <span>Kata rahasia seluruh pemain tampil di sini. Jangan bagikan layar ini di Google Meet.</span>
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
