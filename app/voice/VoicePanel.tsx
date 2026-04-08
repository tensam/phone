"use client";

import { useState } from "react";
import type { VoicePreset } from "@/lib/store";
import { findLanguage } from "@/lib/languages";

export function VoicePanel({ voices: initial }: { voices: VoicePreset[] }) {
  const [voices, setVoices] = useState(initial);
  const [recording, setRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);

  function startRecord() {
    setRecording(true);
    setRecordProgress(0);
    const int = window.setInterval(() => {
      setRecordProgress((p) => {
        if (p >= 100) {
          window.clearInterval(int);
          setRecording(false);
          setVoices((vs) =>
            vs.map((v) =>
              v.isDefault
                ? {
                    ...v,
                    sampleCount: v.sampleCount + 1,
                    quality: Math.min(100, v.quality + 6),
                  }
                : v,
            ),
          );
          return 100;
        }
        return p + 5;
      });
    }, 60);
  }

  function setDefault(id: string) {
    setVoices((vs) =>
      vs.map((v) => ({ ...v, isDefault: v.id === id })),
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {voices.map((v) => {
          const lang = findLanguage(v.language);
          return (
            <div
              key={v.id}
              className={`rounded-3xl border p-6 shadow-card transition ${
                v.isDefault
                  ? "border-ink-900 bg-white"
                  : "border-ink-100 bg-white/70"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-display text-xl font-semibold">
                      {v.label}
                    </h4>
                    {v.isDefault && (
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent">
                        default
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-ink-500">
                    Primary training language: {lang?.flag} {lang?.native}
                  </div>
                </div>
                {!v.isDefault && (
                  <button
                    onClick={() => setDefault(v.id)}
                    className="rounded-full border border-ink-200 px-3 py-1.5 text-xs text-ink-700 hover:border-ink-900"
                  >
                    Set as default
                  </button>
                )}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs text-ink-500">
                  <span>clone quality</span>
                  <span className="font-mono text-ink-900">{v.quality}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-ink-100">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${v.quality}%` }}
                  />
                </div>
                <div className="mt-2 text-[11px] text-ink-400">
                  {v.sampleCount} samples learned · updated after every call
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <aside className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
        <h3 className="font-display text-lg font-semibold">Teach tuwa</h3>
        <p className="mt-2 text-sm text-ink-500">
          Read the passage below aloud to add a new sample to your default
          voice. No audio is actually uploaded in the demo.
        </p>
        <div className="mt-5 rounded-2xl bg-ink-50 p-4 text-sm italic text-ink-700">
          &ldquo;The rain in Spain falls mainly on the plain. I’m teaching my
          AI voice to sound like me, one sentence at a time.&rdquo;
        </div>
        <button
          onClick={startRecord}
          disabled={recording}
          className="mt-5 w-full rounded-full bg-ink-900 py-3 text-sm font-semibold text-white transition hover:bg-ink-800 disabled:opacity-60"
        >
          {recording ? `Recording… ${recordProgress}%` : "● Record sample"}
        </button>
        {recording && (
          <div className="mt-3 h-1.5 w-full rounded-full bg-ink-100">
            <div
              className="h-full rounded-full bg-red-500 transition-all"
              style={{ width: `${recordProgress}%` }}
            />
          </div>
        )}
      </aside>
    </div>
  );
}
