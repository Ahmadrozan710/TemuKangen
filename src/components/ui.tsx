import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Phase } from '@/lib/types';
import { IconAlert, IconX } from './icons';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'ghost';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold shadow-sm',
  secondary: 'bg-slate-700 hover:bg-slate-600 text-white border border-slate-500 shadow-sm',
  success: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold shadow-sm',
  danger: 'bg-rose-500 hover:bg-rose-400 text-white font-semibold shadow-sm',
  warning: 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold shadow-sm',
  ghost: 'bg-transparent hover:bg-slate-700/70 text-slate-200 hover:text-white',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-lg',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-12 w-full px-5 text-base rounded-xl',
  xl: 'h-13 w-full px-5 py-3.5 text-base rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'lg',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 active:opacity-90 disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`surface-card p-5 ${className}`}>{children}</section>;
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold text-white">{children}</h2>
      {action}
    </div>
  );
}

const AVATAR_TONES = [
  'bg-teal-400/25 text-teal-100 ring-teal-300/40',
  'bg-amber-400/25 text-amber-100 ring-amber-300/40',
  'bg-sky-400/25 text-sky-100 ring-sky-300/40',
  'bg-rose-400/25 text-rose-100 ring-rose-300/40',
  'bg-emerald-400/25 text-emerald-100 ring-emerald-300/40',
  'bg-indigo-400/25 text-indigo-100 ring-indigo-300/40',
  'bg-orange-400/25 text-orange-100 ring-orange-300/40',
];

export function Avatar({ name, dim = false, size = 'md' }: { name: string; dim?: boolean; size?: 'md' | 'lg' }) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const tone = AVATAR_TONES[h % AVATAR_TONES.length];
  const sz = size === 'lg' ? 'h-11 w-11 text-base' : 'h-8 w-8 text-sm';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset ${sz} ${
        dim ? 'bg-slate-700 text-slate-400 ring-slate-600' : tone
      }`}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

const PHASE_META: Record<Phase, { label: string; dot: string; cls: string }> = {
  lobby: {
    label: 'Lobby',
    dot: 'bg-sky-300',
    cls: 'bg-sky-400/20 text-sky-100 ring-sky-300/40',
  },
  describing: {
    label: 'Sesi Ciri-Ciri',
    dot: 'bg-amber-300',
    cls: 'bg-amber-400/20 text-amber-100 ring-amber-300/40',
  },
  pointing: {
    label: 'Sesi Menunjuk',
    dot: 'bg-rose-300',
    cls: 'bg-rose-400/20 text-rose-100 ring-rose-300/40',
  },
  finished: {
    label: 'Selesai',
    dot: 'bg-emerald-300',
    cls: 'bg-emerald-400/20 text-emerald-100 ring-emerald-300/40',
  },
};

export function PhaseBadge({ phase }: { phase: Phase }) {
  const p = PHASE_META[phase];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${p.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${p.dot}`} />
      {p.label}
    </span>
  );
}

export function ArtThumb({
  src,
  alt,
  size = 'md',
  className = '',
}: {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dim = size === 'lg' ? 'h-20 w-20 rounded-2xl' : size === 'sm' ? 'h-10 w-10 rounded-lg' : 'h-14 w-14 rounded-xl';
  return (
    <img
      src={src}
      alt={alt}
      className={`shrink-0 border border-slate-500/70 bg-slate-700 object-cover ${dim} ${className}`}
    />
  );
}

export function FullScreenMessage({
  image = '/assets/lobby-waiting.png',
  title,
  children,
}: {
  image?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center py-8">
      <div className="surface-card w-full max-w-sm p-6 text-center">
        <ArtThumb src={image} alt={title} size="lg" className="mx-auto" />
        <h1 className="mt-4 text-lg font-semibold text-white">{title}</h1>
        <div className="mt-2 space-y-3 text-sm text-slate-200">{children}</div>
      </div>
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-sm text-slate-200">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-teal-300" />
      <span>Memuat data room...</span>
    </div>
  );
}

export function ErrorBanner({ message, onClose }: { message: string | null; onClose?: () => void }) {
  if (!message) return null;
  return (
    <div className="fixed inset-x-0 bottom-4 z-50 mx-auto w-[92%] max-w-md animate-fadeIn rounded-xl border border-rose-400/50 bg-rose-900 px-4 py-3 text-sm font-medium text-white shadow-2xl">
      <div className="flex items-start gap-2.5">
        <IconAlert size={18} className="mt-0.5 text-rose-200" />
        <span className="flex-1 leading-relaxed">{message}</span>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-md p-0.5 text-rose-200 hover:bg-rose-800"
            aria-label="Tutup pemberitahuan"
          >
            <IconX size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
