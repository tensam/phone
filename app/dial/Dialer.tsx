"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LanguagePicker } from "@/components/LanguagePicker";
import { Waveform } from "@/components/Waveform";
import { findLanguage } from "@/lib/languages";
import { estimatedLatencyMs } from "@/lib/translate";
import type { VoicePreset } from "@/lib/store";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeak } from "@/hooks/useSpeak";

type TurnRow = {
  id: string;
  speaker: "you" | "peer";
  source: string;
  sourceLang: string;
  translated: string;
  targetLang: string;
  at: number;
  /** Latency of the translation step for this turn, in ms. */
  latencyMs?: number;
};

type CallState = "idle" | "ringing" | "live" | "ended";

const toLocale = (c: string) => {
  const map: Record<string, string> = {
    en: "en-US", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR",
    es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT",
    pt: "pt-PT", ru: "ru-RU", ar: "ar-SA", hi: "hi-IN",
    vi: "vi-VN", th: "th-TH", tr: "tr-TR", id: "id-ID",
  };
  return map[c] ?? c;
};

export function Dialer({ voices }: { voices: VoicePreset[] }) {
  const [number, setNumber] = useState("+81 3 5555 0199");
  const [yourLang, setYourLang] = useState("en");
  const [peerLang, setPeerLang] = useState("ja");
  const [voiceId, setVoiceId] = useState(
    voices.find((v) => v.isDefault)?.id ?? voices[0]?.id ?? "",
  );
  const [state, setState] = useState<CallState>("idle");
  const [turns, setTurns] = useState<TurnRow[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [translateProvider, setTranslateProvider] = useState<string>("");
  const timerRef = useRef<number | null>(null);
  const callStartedRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const turnsRef = useRef<TurnRow[]>([]);
  turnsRef.current = turns;

  const { speak, cancel: stopSpeaking } = useSpeak();

  // ---- Speech recognition ----
  const handleFinal = useCallback(
    async (text: string) => {
      if (muted) return;
      const sourceLang = yourLang;
      const targetLang = peerLang;

      // 1. Call the translation API.
      let translated = text;
      let latency = 0;
      let provider = "";
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, from: sourceLang, to: targetLang }),
        });
        if (res.ok) {
          const json = await res.json();
          translated = json.translated ?? text;
          latency = json.latencyMs ?? 0;
          provider = json.provider ?? "";
          setTranslateProvider(provider);
        }
      } catch (err) {
        console.warn("[tuwa dialer] translate failed:", err);
      }

      // 2. Push the new turn into the transcript.
      setTurns((prev) => [
        ...prev,
        {
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker: "you",
          source: text,
          sourceLang,
          translated,
          targetLang,
          at: Date.now(),
          latencyMs: latency,
        },
      ]);

      // 3. Speak the translation out loud so you can hear what the peer
      //    would have heard. This uses server TTS (ElevenLabs) when keyed
      //    or browser speechSynthesis otherwise.
      await speak(translated, { language: targetLang, voiceId });
    },
    [muted, yourLang, peerLang, voiceId, speak],
  );

  const { listening, interim, isSupported, start, stop } = useSpeechRecognition({
    lang: toLocale(yourLang),
    onFinal: handleFinal,
  });

  // ---- Call timer ----
  useEffect(() => {
    if (state !== "live") return;
    const t = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    timerRef.current = t;
    return () => window.clearInterval(t);
  }, [state]);

  // ---- Auto-scroll ----
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, interim]);

  const yourLangObj = findLanguage(yourLang);
  const peerLangObj = findLanguage(peerLang);
  const voice = voices.find((v) => v.id === voiceId);
  const displayLatency = useMemo(
    () => estimatedLatencyMs(peerLang),
    [peerLang],
  );

  // ---- Call lifecycle ----
  const startCall = useCallback(() => {
    setState("ringing");
    setTurns([]);
    setElapsed(0);
    callStartedRef.current = new Date().toISOString();
    window.setTimeout(() => {
      setState("live");
      start();
    }, 900);
  }, [start]);

  const endCall = useCallback(async () => {
    setState("ended");
    stop();
    stopSpeaking();
    if (timerRef.current) window.clearInterval(timerRef.current);

    // Persist the call to the server so it shows up in /calls.
    if (turnsRef.current.length > 0 && callStartedRef.current) {
      try {
        await fetch("/api/calls", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            direction: "outbound",
            peerNumber: number,
            yourLang,
            peerLang,
            voiceId,
            startedAt: callStartedRef.current,
            endedAt: new Date().toISOString(),
            transcript: turnsRef.current.map((t) => ({
              id: t.id,
              at: new Date(t.at).toISOString(),
              speaker: t.speaker,
              source: t.source,
              sourceLang: t.sourceLang,
              translated: t.translated,
              targetLang: t.targetLang,
            })),
          }),
        });
      } catch (err) {
        console.warn("[tuwa dialer] failed to save call:", err);
      }
    }
  }, [stop, stopSpeaking, number, yourLang, peerLang, voiceId]);

  const resetCall = useCallback(() => {
    setState("idle");
    setTurns([]);
    setElapsed(0);
  }, []);

  const injectPeerTurn = useCallback(
    async (sample: string) => {
      const sourceLang = peerLang;
      const targetLang = yourLang;
      let translated = sample;
      let latency = 0;
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: sample, from: sourceLang, to: targetLang }),
        });
        if (res.ok) {
          const json = await res.json();
          translated = json.translated ?? sample;
          latency = json.latencyMs ?? 0;
        }
      } catch {
        /* ignore */
      }
      setTurns((prev) => [
        ...prev,
        {
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker: "peer",
          source: sample,
          sourceLang,
          translated,
          targetLang,
          at: Date.now(),
          latencyMs: latency,
        },
      ]);
      await speak(translated, { language: targetLang });
    },
    [peerLang, yourLang, speak],
  );

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      {/* Left: phone */}
      <div className="rounded-[36px] border border-ink-100 bg-white p-6 shadow-card">
        <div className="mb-5 flex items-center justify-between text-xs text-ink-400">
          <span className="font-mono">tuwa · web dialer</span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> connected
          </span>
        </div>

        <div className="rounded-2xl bg-ink-50 p-4">
          <label className="block text-[10px] uppercase tracking-wider text-ink-400">
            Dialing
          </label>
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            disabled={state === "live" || state === "ringing"}
            className="mt-1 w-full bg-transparent font-display text-2xl font-medium tracking-tight text-ink-900 outline-none"
            placeholder="+1 415 555 0100"
          />
        </div>

        <div className="mt-4 grid gap-3">
          <LanguagePicker
            value={yourLang}
            onChange={setYourLang}
            label="You speak"
          />
          <LanguagePicker
            value={peerLang}
            onChange={setPeerLang}
            label="They hear"
          />
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-400">
              Your voice
            </span>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink-900"
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} · clone quality {v.quality}%
                </option>
              ))}
            </select>
          </label>
        </div>

        <DialPad
          onPress={(k) =>
            state === "idle" && setNumber((n) => (n + k).trim())
          }
        />

        <div className="mt-4">
          {state === "idle" && (
            <button
              onClick={startCall}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-green-500 py-4 text-base font-semibold text-white transition hover:bg-green-600"
            >
              <PhoneIcon /> Start call
            </button>
          )}
          {(state === "ringing" || state === "live") && (
            <div className="space-y-2">
              <button
                onClick={endCall}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-red-500 py-4 text-base font-semibold text-white transition hover:bg-red-600"
              >
                <PhoneDownIcon /> End call
              </button>
              <button
                onClick={() => setMuted((m) => !m)}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-ink-200 bg-white py-2 text-xs font-medium text-ink-700"
              >
                {muted ? "🔇 Unmute mic" : "🎙 Mute mic"}
              </button>
            </div>
          )}
          {state === "ended" && (
            <div className="flex flex-col gap-2">
              <Link
                href="/calls"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ink-900 py-3 text-sm font-medium text-white"
              >
                View transcript
              </Link>
              <button
                onClick={resetCall}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-ink-200 bg-white py-3 text-sm font-medium text-ink-700"
              >
                New call
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-ink-400">
          Demo dialer. Uses your microphone via the Web Speech API.
          <br />
          Voice: <span className="text-ink-600">{voice?.label}</span>
        </p>
      </div>

      {/* Right: live transcript */}
      <div className="flex min-h-[560px] flex-col rounded-[36px] border border-ink-100 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`h-2.5 w-2.5 rounded-full ${
                state === "live"
                  ? listening
                    ? "bg-green-500"
                    : "bg-yellow-400"
                  : state === "ringing"
                  ? "animate-pulse bg-yellow-400"
                  : state === "ended"
                  ? "bg-ink-300"
                  : "bg-ink-200"
              }`}
            />
            <div className="text-sm font-medium">
              {state === "idle" && "Ready"}
              {state === "ringing" && "Ringing…"}
              {state === "live" &&
                (listening ? "Live · listening" : "Live · paused")}
              {state === "ended" && "Call ended"}
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-ink-500">
            <span className="font-mono">
              {mm}:{ss}
            </span>
            <span>
              {yourLangObj?.flag} {yourLangObj?.native}
              {" ⇄ "}
              {peerLangObj?.flag} {peerLangObj?.native}
            </span>
            {translateProvider && (
              <span className="font-mono text-[11px] text-ink-400">
                {translateProvider} · {displayLatency}ms
              </span>
            )}
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-6"
          style={{ maxHeight: 520 }}
        >
          {turns.length === 0 && state === "idle" && (
            <EmptyHint isSupported={isSupported} />
          )}
          {state === "ringing" && (
            <div className="flex h-full items-center justify-center text-sm text-ink-400">
              <Waveform />
              <span className="ml-3">Connecting to {number}…</span>
            </div>
          )}
          <div className="space-y-5">
            {turns.map((t) => (
              <TurnBubble key={t.id} turn={t} />
            ))}
            {interim && state === "live" && (
              <div className="flex items-center gap-2 text-xs text-ink-400">
                <Waveform bars={10} />{" "}
                <span className="italic">&ldquo;{interim}&rdquo;</span>
              </div>
            )}
          </div>
        </div>

        {state === "live" && (
          <div className="flex flex-wrap items-center gap-3 border-t border-ink-100 px-6 py-4 text-xs text-ink-500">
            <span className="font-medium text-ink-700">
              Simulate peer reply:
            </span>
            {PEER_SAMPLES.map((s) => (
              <button
                key={s.label}
                onClick={() => injectPeerTurn(s.text(peerLang))}
                className="rounded-full border border-ink-200 bg-white px-3 py-1 text-ink-600 hover:border-ink-900 hover:text-ink-900"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const PEER_SAMPLES: {
  label: string;
  text: (lang: string) => string;
}[] = [
  {
    label: "greeting",
    text: (l) =>
      ({
        ja: "こんにちは、ご用件をお伺いします。",
        zh: "你好，请问有什么可以帮您？",
        ko: "안녕하세요, 무엇을 도와드릴까요?",
        es: "Hola, ¿en qué puedo ayudarle?",
        fr: "Bonjour, en quoi puis-je vous aider ?",
        de: "Hallo, wie kann ich Ihnen helfen?",
      }[l] ?? "Hello, how can I help you?"),
  },
  {
    label: "ask name",
    text: (l) =>
      ({
        ja: "お名前をお伺いできますか？",
        zh: "请问您贵姓？",
        ko: "성함을 알려주시겠어요?",
        es: "¿Me podría dar su nombre?",
        fr: "Puis-je avoir votre nom ?",
        de: "Darf ich Ihren Namen erfahren?",
      }[l] ?? "May I have your name, please?"),
  },
  {
    label: "confirm",
    text: (l) =>
      ({
        ja: "ご予約を確定いたしました。ありがとうございます。",
        zh: "已经为您确认了，感谢您的来电。",
        ko: "예약이 확정되었습니다. 감사합니다.",
        es: "Su reserva ha sido confirmada. ¡Gracias!",
        fr: "Votre réservation est confirmée. Merci beaucoup.",
        de: "Ihre Reservierung ist bestätigt. Vielen Dank.",
      }[l] ?? "Your reservation is confirmed. Thank you."),
  },
];

function EmptyHint({ isSupported }: { isSupported: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="rounded-full bg-ink-50 p-4">
        <PhoneIcon size={24} />
      </div>
      <p className="mt-5 max-w-sm text-sm text-ink-500">
        {isSupported
          ? "Press Start call, then speak into your mic. tuwa will transcribe, translate, and speak the other side."
          : "Your browser doesn't support the Web Speech API. Try Chrome or Edge, or set ELEVENLABS_API_KEY + DEEPGRAM_API_KEY to use the server path."}
      </p>
    </div>
  );
}

function TurnBubble({ turn }: { turn: TurnRow }) {
  const isYou = turn.speaker === "you";
  const src = findLanguage(turn.sourceLang);
  const dst = findLanguage(turn.targetLang);
  return (
    <div className={`flex flex-col ${isYou ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[78%] rounded-2xl px-4 py-3 ${
          isYou
            ? "rounded-br-sm bg-ink-900 text-white"
            : "rounded-bl-sm bg-ink-50 text-ink-900"
        }`}
      >
        <div className="text-[11px] uppercase tracking-wider opacity-60">
          {isYou ? "you" : "peer"} · {src?.flag} {src?.native}
        </div>
        <div className="mt-1 text-[15px] leading-snug">{turn.source}</div>
      </div>
      <div className="mt-1.5 max-w-[78%] rounded-2xl border border-dashed border-ink-200 px-4 py-2 text-sm text-ink-500">
        <span className="mr-2 text-[10px] uppercase tracking-wider text-ink-400">
          → {dst?.flag} {dst?.native}
        </span>
        {turn.translated}
        {typeof turn.latencyMs === "number" && turn.latencyMs > 0 && (
          <span className="ml-2 font-mono text-[10px] text-ink-400">
            {turn.latencyMs}ms
          </span>
        )}
      </div>
    </div>
  );
}

function DialPad({ onPress }: { onPress: (k: string) => void }) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      {keys.map((k) => (
        <button
          key={k}
          onClick={() => onPress(k)}
          className="dial-btn"
          type="button"
          aria-label={`Dial ${k}`}
        >
          {k}
        </button>
      ))}
    </div>
  );
}

function PhoneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M4 5.5C4 4.67 4.67 4 5.5 4h2a1.5 1.5 0 0 1 1.46 1.14l.75 3a1.5 1.5 0 0 1-.4 1.42l-1.12 1.12a14 14 0 0 0 6.13 6.13l1.12-1.12a1.5 1.5 0 0 1 1.42-.4l3 .75A1.5 1.5 0 0 1 20 16.5v2c0 .83-.67 1.5-1.5 1.5C11 20 4 13 4 5.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PhoneDownIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M2 12.8c0-1.8 1.1-3.4 2.8-4.2a16 16 0 0 1 14.4 0A4.7 4.7 0 0 1 22 12.8v1.3a1.5 1.5 0 0 1-1.5 1.5h-2.2a1.5 1.5 0 0 1-1.46-1.14l-.35-1.4a1.5 1.5 0 0 0-.92-1.06 11 11 0 0 0-7.14 0 1.5 1.5 0 0 0-.92 1.06l-.35 1.4A1.5 1.5 0 0 1 5.7 15.6H3.5A1.5 1.5 0 0 1 2 14.1Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
