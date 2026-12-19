'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getBrowserSupabase } from './supabase-browser';
import type { RoomState } from './types';

interface Tokens {
  playerToken?: string | null;
  adminToken?: string | null;
}

/**
 * Ambil state room dari API dan sinkronkan secara real-time.
 * Setiap mutasi di server mem-bump `rooms.version` -> Supabase Realtime memberi tahu
 * semua klien -> klien mengambil ulang state (yang sudah disaring sesuai hak akses).
 * Ada polling cadangan jika koneksi realtime terputus.
 */
export function useRoomState(code: string, tokens: Tokens, enabled = true) {
  const [state, setState] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const seq = useRef(0);
  const { playerToken, adminToken } = tokens;

  const refresh = useCallback(async () => {
    if (!code) return;
    const mySeq = ++seq.current;
    try {
      const headers: Record<string, string> = {};
      if (playerToken) headers['x-player-token'] = playerToken;
      if (adminToken) headers['x-admin-token'] = adminToken;
      const res = await fetch(`/api/rooms/${code}/state`, { headers, cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (mySeq !== seq.current) return; // ada request yang lebih baru
      if (!res.ok) {
        setError((data as { error?: string }).error || 'Gagal memuat room.');
        if (res.status === 404) setState(null);
      } else {
        setError(null);
        setState(data as RoomState);
      }
    } catch {
      if (mySeq === seq.current) setError('Koneksi terputus. Mencoba lagi…');
    } finally {
      if (mySeq === seq.current) setLoading(false);
    }
  }, [code, playerToken, adminToken]);

  // Ambil state awal & setiap token berubah
  useEffect(() => {
    if (!enabled) return;
    refresh();
  }, [enabled, refresh]);

  // Realtime subscription
  useEffect(() => {
    if (!enabled || !code) return;
    const sb = getBrowserSupabase();
    if (!sb) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const channel = sb
      .channel(`room-${code}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${code}` }, () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => refresh(), 80);
      })
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED');
        if (status === 'SUBSCRIBED') refresh();
      });
    return () => {
      if (timer) clearTimeout(timer);
      sb.removeChannel(channel);
    };
  }, [enabled, code, refresh]);

  // Polling cadangan + refresh saat aplikasi dibuka kembali (HP di-lock / pindah ke WhatsApp/Meet)
  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, live ? 15000 : 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [enabled, live, refresh]);

  return { state, error, loading, live, refresh };
}
