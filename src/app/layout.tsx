import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jangan Sampai Orang Tau — Tebak Kata Keluarga',
  description: 'Jangan Sampai Orang Tau: permainan tebak kata keluarga real-time via Google Meet.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F172A',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">
        <div className="min-h-dvh">
          <header className="border-b border-slate-700/90 bg-slate-800/95 backdrop-blur-sm">
            <div className="mx-auto flex h-14 w-full max-w-lg items-center justify-between px-4">
              <a href="/" className="flex items-center gap-2.5 text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-400 text-xs font-bold tracking-tight text-slate-950">
                  JS
                </span>
                <span className="text-[15px] font-semibold tracking-tight text-white">Jangan Sampai Orang Tau</span>
              </a>
              <span className="hidden text-xs font-medium text-slate-300 sm:inline">Tebak Kata</span>
            </div>
          </header>
          <main className="mx-auto w-full max-w-lg px-4 pb-16 pt-5">{children}</main>
        </div>
      </body>
    </html>
  );
}
