export interface Theme {
  key: string;
  name: string;
  subtitle: string;
  image: string;
  words: string[];
}

export const THEMES: Theme[] = [
  {
    key: 'makanan',
    name: 'Makanan Indonesia',
    subtitle: 'Kuliner nusantara favorit',
    image: '/assets/theme-makanan.png',
    words: [
      'Rendang', 'Nasi Goreng', 'Sate Ayam', 'Bakso', 'Gado-Gado', 'Soto Ayam', 'Rawon', 'Pempek',
      'Gudeg', 'Nasi Uduk', 'Martabak Manis', 'Mie Ayam', 'Ketoprak', 'Siomay', 'Batagor', 'Opor Ayam',
      'Rujak', 'Pecel Lele', 'Klepon', 'Lontong Sayur', 'Bubur Ayam', 'Seblak', 'Ayam Geprek',
      'Coto Makassar', 'Papeda', 'Serabi', 'Kerak Telor', 'Lumpia', 'Es Cendol', 'Tahu Gejrot',
    ],
  },
  {
    key: 'hewan',
    name: 'Hewan',
    subtitle: 'Satwa darat, laut & udara',
    image: '/assets/theme-hewan.png',
    words: [
      'Kucing', 'Anjing', 'Gajah', 'Jerapah', 'Harimau', 'Singa', 'Monyet', 'Kelinci', 'Kuda', 'Sapi',
      'Kambing', 'Ayam', 'Bebek', 'Ular', 'Buaya', 'Kura-Kura', 'Lumba-Lumba', 'Ikan Hiu', 'Burung Hantu',
      'Kupu-Kupu', 'Semut', 'Lebah', 'Kanguru', 'Panda', 'Pinguin', 'Zebra', 'Unta', 'Komodo',
      'Orang Utan', 'Katak',
    ],
  },
  {
    key: 'rumah',
    name: 'Benda di Rumah',
    subtitle: 'Perabotan sehari-hari',
    image: '/assets/theme-rumah.png',
    words: [
      'Kulkas', 'Televisi', 'Sapu', 'Kasur', 'Bantal', 'Lemari', 'Kipas Angin', 'Rice Cooker', 'Setrika',
      'Mesin Cuci', 'Sendok', 'Piring', 'Gelas', 'Cermin', 'Jam Dinding', 'Sikat Gigi', 'Handuk', 'Payung',
      'Remote TV', 'Kompor', 'Ember', 'Gayung', 'Sofa', 'Lampu', 'Gunting', 'Kunci', 'Tempat Sampah',
      'Rak Sepatu', 'Dispenser', 'Selimut',
    ],
  },
  {
    key: 'profesi',
    name: 'Profesi',
    subtitle: 'Pekerjaan & cita-cita',
    image: '/assets/theme-profesi.png',
    words: [
      'Dokter', 'Guru', 'Polisi', 'Pilot', 'Petani', 'Nelayan', 'Koki', 'Pemadam Kebakaran', 'Tentara',
      'Perawat', 'Dokter Gigi', 'Arsitek', 'Penyanyi', 'Pelukis', 'Wartawan', 'Hakim', 'Pengacara',
      'Montir', 'Tukang Cukur', 'Satpam', 'Masinis', 'Astronot', 'Programmer', 'Penjahit', 'Fotografer',
      'Kurir', 'Pramugari', 'Youtuber', 'Tukang Kayu', 'Atlet',
    ],
  },
  {
    key: 'buahsayur',
    name: 'Buah & Sayur',
    subtitle: 'Segar dari kebun & pasar',
    image: '/assets/theme-buahsayur.png',
    words: [
      'Apel', 'Pisang', 'Mangga', 'Semangka', 'Durian', 'Rambutan', 'Jeruk', 'Anggur', 'Nanas', 'Pepaya',
      'Salak', 'Manggis', 'Alpukat', 'Stroberi', 'Melon', 'Kelapa', 'Wortel', 'Bayam', 'Kangkung', 'Tomat',
      'Terong', 'Brokoli', 'Kentang', 'Jagung', 'Cabai', 'Bawang Merah', 'Timun', 'Kol', 'Labu', 'Buncis',
    ],
  },
  {
    key: 'tempat',
    name: 'Tempat',
    subtitle: 'Lokasi umum & wisata',
    image: '/assets/theme-tempat.png',
    words: [
      'Pantai', 'Gunung', 'Pasar', 'Sekolah', 'Rumah Sakit', 'Masjid', 'Bandara', 'Stasiun',
      'Kebun Binatang', 'Mall', 'Bioskop', 'Perpustakaan', 'Kolam Renang', 'Sawah', 'Hutan',
      'Kantor Polisi', 'Restoran', 'Salon', 'Bengkel', 'Apotek', 'Taman', 'Kampus', 'Museum',
      'Pelabuhan', 'Kebun Teh', 'Terminal Bus', 'Toko Roti', 'Hotel', 'Stadion', 'Kantor Pos',
    ],
  },
];

export const CUSTOM_THEME = {
  key: 'custom',
  name: 'Kata Custom',
  subtitle: 'Tulis daftar kata sendiri',
  image: '/assets/theme-custom.png',
};

export function findTheme(key: string): Theme | undefined {
  return THEMES.find((t) => t.key === key);
}

export function getThemeImage(key: string): string {
  if (key === CUSTOM_THEME.key) return CUSTOM_THEME.image;
  return findTheme(key)?.image ?? CUSTOM_THEME.image;
}

/** Pecah teks (per baris / koma) menjadi daftar kata unik. */
export function parseCustomWords(input: string | string[] | undefined | null): string[] {
  const raw = Array.isArray(input) ? input : String(input ?? '').split(/[\n,;]+/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of raw) {
    const w = String(r).trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!w) continue;
    const k = w.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(w);
    if (out.length >= 300) break;
  }
  return out;
}
