'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconArrowRight } from '@/components/icons';
import { ArtThumb, Button, Card, ErrorBanner, SectionTitle } from '@/components/ui';
import { ThemePicker } from '@/components/ThemePicker';
import { postJson } from '@/lib/api';
import { getLastAdminRoom, saveAdminToken } from '@/lib/session';
import { THEMES } from '@/lib/words';

export default function HomePage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [themeKey, setThemeKey] = useState(THEMES[0].key);
  const [customText, setCustomText] = useState('');
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lastAdmin, setLastAdmin] = useState<string | null>(null);

  useEffect(() => setLastAdmin(getLastAdminRoom()), []);

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code) router.push(`/room/${code}`);
  };

  const create = async () => {
    setCreating(true);
    setErr(null);
    try {
      const res = await postJson<{ code: string; adminToken: string }>('/api/rooms', {
        themeKey,
        customWords: customText,
      });
      saveAdminToken(res.code, res.adminToken);
      router.push(`/admin/${res.code}`);
    } catch (e) {
      setErr((e as Error).message);
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Intro & Join */}
      <Card>
        <div className="flex items-center gap-4">
          <ArtThumb src="/assets/hero-family.png" alt="Ilustrasi keluarga bermain" size="lg" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Jangan Sampai Orang Tau
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">
              Diskusi suara tetap di Google Meet, sementara pembagian kata, giliran, dan poin diatur dari sini.
            </p>
          </div>
        </div>

        <form onSubmit={join} className="mt-5 border-t border-slate-700 pt-4">
          <label className="mb-1.5 block text-xs font-semibold text-slate-200">
            Punya kode room?
          </label>
          <div className="flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Masukkan kode"
              maxLength={8}
              autoCapitalize="characters"
              className="h-11 min-w-0 flex-1 rounded-xl border border-slate-500 bg-slate-900/90 px-3.5 font-mono text-base font-semibold uppercase tracking-widest text-white outline-none transition placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25"
            />
            <Button
              type="submit"
              variant="secondary"
              size="md"
              className="h-11 shrink-0 px-4"
              disabled={!joinCode.trim()}
            >
              <span>Masuk</span>
              <IconArrowRight size={16} />
            </Button>
          </div>
          <p className="mt-1.5 text-xs text-slate-300">
            Jika mendapat link dari WhatsApp, langsung buka link tersebut tanpa mengetik kode.
          </p>
        </form>
      </Card>

      {/* Sesi Admin Tersimpan */}
      {lastAdmin && (
        <div className="surface-card flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-xs text-slate-300">Room aktif milikmu</p>
            <p className="font-mono text-base font-semibold tracking-wider text-white">{lastAdmin}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => router.push(`/admin/${lastAdmin}`)}>
            Buka Panel Admin
          </Button>
        </div>
      )}

      {/* Buat Room Baru */}
      <Card>
        <SectionTitle>Buat room baru (Admin)</SectionTitle>
        <p className="mb-3.5 text-sm text-slate-200">
          Pilih tema kata yang akan dibagikan secara acak ke setiap pemain.
        </p>
        <ThemePicker
          value={themeKey}
          onChange={setThemeKey}
          customText={customText}
          onCustomText={setCustomText}
        />
        <Button variant="primary" className="mt-4" onClick={create} disabled={creating}>
          {creating ? 'Membuat room...' : 'Buat Room'}
        </Button>
      </Card>

      {/* Cara Main */}
      <Card>
        <SectionTitle>Cara bermain</SectionTitle>
        <ol className="space-y-2 text-sm leading-relaxed text-slate-200">
          <li className="flex gap-2.5">
            <span className="font-semibold text-teal-300">1.</span>
            <span>Semua peserta bergabung di panggilan Google Meet.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-semibold text-teal-300">2.</span>
            <span>Admin membuat room dan membagikan link undangan ke grup WhatsApp.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-semibold text-teal-300">3.</span>
            <span>Tiap pemain mendapat 1 kata rahasia berbeda, lalu bergiliran menyebutkan 1 ciri-ciri.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-semibold text-teal-300">4.</span>
            <span>Di sesi menunjuk, tebak kata pemain lain: benar +10 (lawan gugur), salah −5 (lawan +5).</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-semibold text-teal-300">5.</span>
            <span>Pemain terakhir yang bertahan mendapat tambahan +20 poin.</span>
          </li>
        </ol>
      </Card>

      {process.env.NODE_ENV !== 'production' && (
        <p className="pt-1 text-center text-xs text-slate-300">
          Ingin mengecek seluruh tampilan Pemain & Admin?{' '}
          <Link href="/preview" className="font-semibold text-teal-300 underline underline-offset-2 hover:text-teal-200">
            Buka Pratinjau UI
          </Link>
        </p>
      )}

      <ErrorBanner message={err} onClose={() => setErr(null)} />
    </div>
  );
}
