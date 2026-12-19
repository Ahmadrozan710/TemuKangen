import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/supabase-server';
import { check, errorResponse, GameError, randomToken } from '@/lib/game-server';
import { CUSTOM_THEME, findTheme, parseCustomWords } from '@/lib/words';

export const dynamic = 'force-dynamic';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function makeCode(len = 5) {
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => ALPHABET[n % ALPHABET.length]).join('');
}

/** Buat room baru (Admin). */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const themeKey = String(body.themeKey || '');
    let themeName: string;
    let customWords: string[] = [];

    if (themeKey === CUSTOM_THEME.key) {
      customWords = parseCustomWords(body.customWords);
      if (customWords.length < 3) throw new GameError('Masukkan minimal 3 kata custom (pisahkan per baris atau koma).');
      themeName = String(body.customName || '').trim().slice(0, 40) || CUSTOM_THEME.name;
    } else {
      const theme = findTheme(themeKey);
      if (!theme) throw new GameError('Tema tidak dikenal.');
      themeName = theme.name;
    }

    const adminToken = randomToken();
    let code = '';
    for (let i = 0; i < 6; i++) {
      const candidate = makeCode();
      const { error } = await db().from('rooms').insert({
        id: candidate,
        theme_key: themeKey,
        theme_name: themeName,
        version: Date.now(),
      });
      if (!error) {
        code = candidate;
        break;
      }
      if (error.code !== '23505') check(error); // 23505 = kode duplikat, coba lagi
    }
    if (!code) throw new GameError('Gagal membuat kode room, coba lagi.', 500);

    const { error } = await db()
      .from('room_secrets')
      .insert({ room_id: code, admin_token: adminToken, custom_words: customWords });
    check(error);

    return NextResponse.json({ code, adminToken });
  } catch (e) {
    return errorResponse(e);
  }
}
