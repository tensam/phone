"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VoicePreset } from "@/lib/store";
import { findLanguage } from "@/lib/languages";

const SAMPLE_PASSAGE =
  "The rain in Spain falls mainly on the plain. " +
  "I'm teaching my AI voice to sound like me, one sentence at a time. " +
  "Hello — this is a voice sample for tuwa, the AI phone network.";

export function VoicePanel({ voices: initial }: { voices: VoicePreset[] }) {
  const [voices, setVoices] = useState(initial);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastSample, setLastSample] = useState<{
    url: string;
    seconds: number;
  } | null>(null);
  const [uploading, setUploading] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const defaultVoice = voices.find((v) => v.isDefault);

  const startRecording = useCallback(async () => {
    setError(null);
    if (!defaultVoice) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mr = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "audio/webm",
      });
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType });
        const url = URL.createObjectURL(blob);
        const seconds = Math.max(
          1,
          Math.round(
            (Date.now() - (startedAtRef.current ?? Date.now())) / 1000,
          ),
        );
        setLastSample({ url, seconds });

        // Upload to the server (which will persist + maybe forward to
        // ElevenLabs IVC).
        setUploading(true);
        try {
          const form = new FormData();
          form.append("voiceId", defaultVoice.id);
          form.append("seconds", String(seconds));
          form.append("sample", blob, `sample-${Date.now()}.webm`);
          const res = await fetch("/api/voice/clone", {
            method: "POST",
            body: form,
          });
          if (res.ok) {
            const json = await res.json();
            if (json?.voice) {
              setVoices((vs) =>
                vs.map((v) => (v.id === json.voice.id ? json.voice : v)),
              );
            }
          } else {
            setError(`Upload failed (${res.status})`);
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setUploading(false);
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
          }
        }
      };

      mediaRecorderRef.current = mr;
      startedAtRef.current = Date.now();
      setElapsed(0);
      timerRef.current = window.setInterval(() => {
        setElapsed(
          Math.round((Date.now() - (startedAtRef.current ?? Date.now())) / 1000),
        );
      }, 200);
      mr.start();
      setRecording(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Microphone permission denied: ${err.message}`
          : "Microphone permission denied",
      );
    }
  }, [defaultVoice]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
  }, []);

  const setDefault = (id: string) => {
    setVoices((vs) => vs.map((v) => ({ ...v, isDefault: v.id === id })));
  };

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
                    {v.externalId && (
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-green-700">
                        cloned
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
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${v.quality}%` }}
                  />
                </div>
                <div className="mt-2 text-[11px] text-ink-400">
                  {v.sampleCount} samples · {v.totalSeconds}s of audio ·{" "}
                  quality is a function of accumulated duration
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
          voice. We record via <code className="font-mono text-[11px]">MediaRecorder</code>, upload to the server, and
          (when <code className="font-mono text-[11px]">ELEVENLABS_API_KEY</code> is set) forward to ElevenLabs Instant Voice Cloning.
        </p>
        <div className="mt-5 rounded-2xl bg-ink-50 p-4 text-sm italic text-ink-700">
          &ldquo;{SAMPLE_PASSAGE}&rdquo;
        </div>

        {recording ? (
          <button
            onClick={stopRecording}
            className="mt-5 w-full rounded-full bg-red-500 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
          >
            ■ Stop · {elapsed}s
          </button>
        ) : (
          <button
            onClick={startRecording}
            disabled={uploading}
            className="mt-5 w-full rounded-full bg-ink-900 py-3 text-sm font-semibold text-white transition hover:bg-ink-800 disabled:opacity-60"
          >
            {uploading ? "Uploading…" : "● Record sample"}
          </button>
        )}

        {recording && (
          <div className="mt-3 h-1.5 w-full rounded-full bg-ink-100">
            <div
              className="h-full rounded-full bg-red-500 transition-all"
              style={{ width: `${Math.min(100, (elapsed / 30) * 100)}%` }}
            />
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
            {error}
          </p>
        )}

        {lastSample && (
          <div className="mt-5">
            <div className="text-[11px] uppercase tracking-wider text-ink-400">
              last sample — {lastSample.seconds}s
            </div>
            <audio
              controls
              src={lastSample.url}
              className="mt-2 w-full"
            />
          </div>
        )}
      </aside>
    </div>
  );
}
