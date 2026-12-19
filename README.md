# Jangan Sampai Orang Tau — Tebak Kata Keluarga

Game tebak kata **multiplayer real-time** untuk keluarga, dimainkan **paralel dengan Google Meet**.
Suara & diskusi di Google Meet; aplikasi web ini mengurus room, pembagian kata rahasia, giliran, poin, dan panel Admin.

**Tech stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS · Supabase (Postgres + Realtime)

---

## ⚙️ Setup Singkat

### 1. Buat project Supabase
1. Daftar/masuk di <https://supabase.com> → **New project** (gratis cukup).
2. Buka **SQL Editor → New query**, salin seluruh isi [`supabase/schema.sql`](supabase/schema.sql), klik **Run**.
   Ini membuat tabel `rooms`, `room_secrets`, `players`, `guesses`, mengunci semuanya dengan RLS,
   dan mengaktifkan Realtime untuk tabel `rooms`.

### 2. Environment variables
Salin `.env.local.example` menjadi `.env.local`, lalu isi dari **Project Settings → API** (atau **API Keys**):

| Variabel | Diambil dari | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Publik |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / *publishable* key | Publik – hanya bisa membaca tabel `rooms` (untuk realtime) |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` / *secret* key | **RAHASIA** – hanya dipakai API route di server. Jangan beri prefix `NEXT_PUBLIC_` |

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

### 3. Jalankan
```bash
npm install
npm run dev          # http://localhost:3000
npm run dev:lan      # agar bisa dibuka HP di Wi-Fi yang sama: http://IP-LAPTOP:3000
```

### 4. Deploy (disarankan agar link bisa dibuka dari WhatsApp mana saja)
1. Push ke GitHub → **Import** di <https://vercel.com>.
2. Isi ketiga environment variable di atas pada **Settings → Environment Variables**.
3. Deploy, lalu bagikan link `https://nama-app.vercel.app`.

---

## 🎮 Alur Permainan

```
Lobby ──(Admin: Mulai)──▶ Ciri-Ciri ──(giliran terakhir)──▶ Sesi Menunjuk
                             ▲                                   │
                             └──(Admin: Lanjut Ronde Ciri-Ciri)──┘
                                                                 │ sisa 1 pemain
                                                                 ▼
                                   Lobby ◀──(Main Ronde Baru)── Selesai (+20 pemenang)
```

| Fase | Pemain | Admin |
|---|---|---|
| **Lobby** | Isi nama → menunggu | Lihat/kick pemain, ganti tema, **Mulai Permainan** |
| **Ciri-Ciri** | Lihat kata rahasia (bisa disembunyikan), urutan giliran, siapa yang bicara | **Lanjut ke Pemain Berikutnya** (otomatis ke Sesi Menunjuk setelah pemain terakhir) |
| **Sesi Menunjuk** | Tombol **Tunjuk / Tebak** ke pemain aktif lain; antrean tampil di semua layar | **Benar** (+10 penebak, target tereliminasi & katanya terbuka) / **Salah** (−5 penebak, +5 target) / **Lanjut Ronde Ciri-Ciri Berikutnya** |
| **Selesai** | Klasemen akhir, semua kata terbuka | **Main Ronde Baru** – akumulasi atau reset poin |

### Fitur lain
- **Panel Admin lengkap**: semua kata rahasia terlihat, edit poin manual (✏️), kick pemain, link pemulihan admin.
- **Mode Penonton**: pemain tereliminasi tetap melihat giliran, antrean tebakan & klasemen real-time.
- **Anti-Refresh**: sesi pemain/admin tersimpan di `localStorage` – refresh tetap kembali dengan nama, kata, dan poin yang sama.
- **Salin Link untuk WhatsApp** + tombol kirim langsung via `wa.me`.
- 6 tema bawaan × 30 kata (Makanan Indonesia, Hewan, Benda di Rumah, Profesi, Buah & Sayur, Tempat) + kata custom.

---

## 🔐 Arsitektur & Keamanan

- Semua perubahan state lewat **API route** (`/api/rooms/...`) yang memakai `service_role` key dan memvalidasi
  token admin/pemain. Klien tidak pernah menulis langsung ke database.
- Kata rahasia disimpan di tabel `players` yang **tidak bisa dibaca publik** (RLS). Endpoint `state` menyaring:
  pemain hanya menerima katanya sendiri + kata pemain yang sudah tereliminasi; admin menerima semua.
- Sinkronisasi: setiap aksi mem-bump `rooms.version` → **Supabase Realtime** memberi tahu semua perangkat →
  perangkat mengambil ulang state. Ada polling cadangan (3 detik jika realtime terputus) & refresh otomatis
  saat aplikasi dibuka kembali (mis. setelah pindah dari WhatsApp / Google Meet).

```
src/
├─ app/
│  ├─ page.tsx                  # Beranda: gabung room / buat room
│  ├─ room/[code]/page.tsx      # Halaman pemain
│  ├─ admin/[code]/page.tsx     # Panel admin
│  └─ api/rooms/…               # create, join, state, action (state machine)
├─ components/                  # UI (kartu kata, giliran, klasemen, antrean, tema)
└─ lib/                         # supabase client, game logic server, session, hook realtime, daftar kata
supabase/schema.sql             # skema database + RLS + realtime
```

## 💡 Tips Main
- Admin sebaiknya **tidak share screen** panel admin (berisi semua kata).
- Admin yang ingin ikut bermain: tekan **🎮 Ikut main** (sebaiknya dari HP lain agar adil).
- Jika HP admin hilang/ganti, gunakan **Link pemulihan Admin** yang sudah disimpan.
