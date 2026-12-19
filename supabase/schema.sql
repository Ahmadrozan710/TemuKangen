-- =====================================================================
-- TemuKangen – Tebak Kata Keluarga
-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor > New query
-- (aman dijalankan ulang)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- ROOMS: status permainan publik (TIDAK berisi data rahasia)
-- Satu-satunya tabel yang bisa dibaca anon -> dipakai untuk Realtime.
-- ---------------------------------------------------------------------
create table if not exists public.rooms (
  id           text primary key,                         -- kode room, mis. "K7PQ2"
  theme_key    text not null,
  theme_name   text not null,
  phase        text not null default 'lobby'
               check (phase in ('lobby', 'describing', 'pointing', 'finished')),
  turn_order   uuid[] not null default '{}',             -- urutan giliran (hanya pemain aktif)
  current_turn int not null default 0,                   -- index di turn_order
  round        int not null default 0,                   -- ronde ciri-ciri ke-
  game_number  int not null default 0,                   -- permainan ke-
  winner_id    uuid,
  last_event   jsonb,                                    -- hasil tebakan terakhir (untuk notifikasi)
  version      bigint not null default 0,                -- di-bump setiap ada perubahan
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ROOM_SECRETS: token admin + kata custom (hanya server)
-- ---------------------------------------------------------------------
create table if not exists public.room_secrets (
  room_id      text primary key references public.rooms(id) on delete cascade,
  admin_token  text not null,
  custom_words text[] not null default '{}'
);

-- ---------------------------------------------------------------------
-- PLAYERS: berisi token sesi & kata rahasia (hanya server)
-- ---------------------------------------------------------------------
create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  room_id     text not null references public.rooms(id) on delete cascade,
  name        text not null,
  token       text not null unique,
  secret_word text,
  status      text not null default 'active' check (status in ('active', 'eliminated')),
  score       int not null default 0,
  joined_at   timestamptz not null default now()
);
create index if not exists players_room_idx on public.players(room_id);

-- ---------------------------------------------------------------------
-- GUESSES: antrean tebakan pada Sesi Menunjuk
-- ---------------------------------------------------------------------
create table if not exists public.guesses (
  id         uuid primary key default gen_random_uuid(),
  room_id    text not null references public.rooms(id) on delete cascade,
  guesser_id uuid not null references public.players(id) on delete cascade,
  target_id  uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  unique (room_id, guesser_id)                           -- 1 antrean per pemain
);
create index if not exists guesses_room_idx on public.guesses(room_id, created_at);

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- Semua tabel dikunci. Hanya rooms yang boleh di-SELECT publik.
-- Semua penulisan dilakukan oleh API route Next.js memakai service_role key.
-- ---------------------------------------------------------------------
alter table public.rooms        enable row level security;
alter table public.room_secrets enable row level security;
alter table public.players      enable row level security;
alter table public.guesses      enable row level security;

drop policy if exists "rooms are publicly readable" on public.rooms;
create policy "rooms are publicly readable" on public.rooms
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------
-- REALTIME: siarkan perubahan tabel rooms
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.rooms;
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------
-- (Opsional) Bersihkan room lama, jalankan manual sesekali:
-- delete from public.rooms where updated_at < now() - interval '3 days';
-- ---------------------------------------------------------------------
