"use client";

import { LANGUAGES } from "@/lib/languages";

type Props = {
  value: string;
  onChange: (code: string) => void;
  label?: string;
  className?: string;
};

export function LanguagePicker({ value, onChange, label, className }: Props) {
  return (
    <label className={`block ${className ?? ""}`}>
      {label ? (
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-400">
          {label}
        </span>
      ) : null}
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl border border-ink-200 bg-white px-4 py-2.5 pr-9 text-sm text-ink-900 outline-none transition focus:border-ink-900"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.flag}  {l.native} — {l.name}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400">
          ▾
        </span>
      </div>
    </label>
  );
}
