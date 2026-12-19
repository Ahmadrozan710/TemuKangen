'use client';
import { CUSTOM_THEME, parseCustomWords, THEMES } from '@/lib/words';
import { IconCheck } from './icons';

export function ThemePicker({
  value,
  onChange,
  customText,
  onCustomText,
}: {
  value: string;
  onChange: (key: string) => void;
  customText: string;
  onCustomText: (t: string) => void;
}) {
  const all = [
    ...THEMES.map((t) => ({
      key: t.key,
      name: t.name,
      image: t.image,
      count: t.words.length,
    })),
    { key: CUSTOM_THEME.key, name: CUSTOM_THEME.name, image: CUSTOM_THEME.image, count: null },
  ];
  const customCount = parseCustomWords(customText).length;

  return (
    <div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {all.map((t) => {
          const active = value === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onChange(t.key)}
              className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                active
                  ? 'border-teal-300 bg-teal-400/20 ring-1 ring-teal-300'
                  : 'border-slate-600 bg-slate-700/75 hover:border-slate-500 hover:bg-slate-700'
              }`}
            >
              <img
                src={t.image}
                alt={t.name}
                className="h-11 w-11 shrink-0 rounded-lg border border-slate-500/70 bg-slate-600 object-cover"
              />
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{t.name}</span>
                <span className="block text-xs text-slate-300">
                  {t.count ? `${t.count} kata` : 'Input manual'}
                </span>
              </div>
              {active && (
                <span className="mr-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-400 text-slate-950">
                  <IconCheck size={12} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {value === CUSTOM_THEME.key && (
        <div className="mt-3 rounded-xl border border-slate-600 bg-slate-700/60 p-3.5">
          <label className="mb-1.5 block text-sm font-medium text-white">
            Daftar kata custom (pisahkan per baris atau dengan koma)
          </label>
          <textarea
            value={customText}
            onChange={(e) => onCustomText(e.target.value)}
            rows={4}
            placeholder={'Opa\nKue Nastar\nMudik\nRumah Nenek'}
            className="w-full rounded-lg border border-slate-500 bg-slate-900/90 p-3 text-sm text-white outline-none placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25"
          />
          <p className={`mt-1.5 text-xs font-medium ${customCount >= 3 ? 'text-teal-300' : 'text-rose-300'}`}>
            {customCount} kata tercatat (minimal sebanyak jumlah pemain)
          </p>
        </div>
      )}
    </div>
  );
}
