"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LanguagePicker } from "@/components/LanguagePicker";
import { Waveform } from "@/components/Waveform";
import { findLanguage } from "@/lib/languages";
import { translate, estimatedLatencyMs } from "@/lib/translate";
import type { VoicePreset } from "@/lib/store";

type TurnRow = {
  id: string;
  speaker: "you" | "peer";
  source: string;
  sourceLang: string;
  translated: string;
  targetLang: string;
  at: number;
};

type CallState = "idle" | "ringing" | "live" | "ended";

const SAMPLE_SCRIPT: { speaker: "you" | "peer"; text: string }[] = [
  { speaker: "you", text: "Hello, I'd like to book a table for two at 7 PM tonight, please." },
  { speaker: "peer", text: "もちろんです。お名前を伺ってもよろしいですか？" },
  { speaker: "you", text: "It's under Sam. One note — no shellfish, please." },
  { speaker: "peer", text: "承知いたしました。確認いたします、少々お待ちください。" },
  { speaker: "you", text: "Thank you for your help." },
  { speaker: "peer", text: "ご予約を確定いたしました。お待ちしております。" },
];

export function Dialer({ voices }: { voices: VoicePreset[] }) {
  const [number, setNumber] = useState("+81 3 5555 0199");
  const [yourLang, setYourLang] = useState("en");
  const [peerLang, setPeerLang] = useState("ja");
  const [voiceId, setVoiceId] = useState(
    voices.find((v) => v.isDefault)?.id ?? voices[0]?.id ?? "",
  );
  const [state, setState] = useState<CallState>("idle");
  const [turns, setTurns] = useState<TurnRow[]>([]);
  const [composing, setComposing] = useState<string>("");
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<number | null>(null);
  const scriptIdxRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Call timer
  useEffect(() => {
    if (state !== "live") return;
    const t = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    timerRef.current = t;
    return () => window.clearInterval(t);
  }, [state]);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, composing]);

  const yourLangObj = findLanguage(yourLang);
  const peerLangObj = findLanguage(peerLang);
  const voice = voices.find((v) => v.id === voiceId);

  const latency = useMemo(
    () => estimatedLatencyMs(peerLang),
    [peerLang],
  );

  function startCall() {
    setState("ringing");
    setTurns([]);
    setElapsed(0);
    scriptIdxRef.current = 0;
    setTimeout(() => {
      setState("live");
      pumpNextTurn();
    }, 1400);
  }

  function endCall() {
    setState("ended");
    if (timerRef.current) window.clearInterval(timerRef.current);
  }

  function resetCall() {
    setState("idle");
    setTurns([]);
    setComposing("");
    setElapsed(0);
  }

  function pumpNextTurn() {
    const line = SAMPLE_SCRIPT[scriptIdxRef.current];
    if (!line) return;
    scriptIdxRef.current += 1;
    const sourceLang = line.speaker === "you" ? yourLang : peerLang;
    const targetLang = line.speaker === "you" ? peerLang : yourLang;

    // "Composing" indicator while translation is streaming in
    setComposing(line.speaker === "you" ? "you are speaking…" : "peer is speaking…");
    window.setTimeout(() => {
      const translated = translate(line.text, targetLang);
      setTurns((prev) => [
        ...prev,
        {
          id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker: line.speaker,
          source: line.text,
          sourceLang,
          translated,
          targetLang,
          at: Date.now(),
        },
      ]);
      setComposing("");
      if (scriptIdxRef.current < SAMPLE_SCRIPT.length) {
        window.setTimeout(pumpNextTurn, 1800);
      }
    }, 1200);
  }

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
            <button
              onClick={endCall}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-red-500 py-4 text-base font-semibold text-white transition hover:bg-red-600"
            >
              <PhoneDownIcon /> End call
            </button>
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
          Demo only. No real numbers are dialed. Voice:{" "}
          <span className="text-ink-600">{voice?.label}</span>
        </p>
      </div>

      {/* Right: live transcript */}
      <div className="flex min-h-[560px] flex-col rounded-[36px] border border-ink-100 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`h-2.5 w-2.5 rounded-full ${
                state === "live"
                  ? "bg-green-500"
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
              {state === "live" && "Live · translating in real time"}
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
            <span>latency ~{latency}ms</span>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-6"
          style={{ maxHeight: 520 }}
        >
          {turns.length === 0 && state === "idle" && (
            <EmptyHint />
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
            {composing && state === "live" && (
              <div className="flex items-center gap-2 text-xs text-ink-400">
                <Waveform bars={10} /> {composing}
              </div>
            )}
          </div>
        </div>

        {state === "live" && (
          <div className="border-t border-ink-100 px-6 py-4 text-xs text-ink-500">
            You can switch languages mid-call. Try picking a different
            &quot;You speak&quot; or &quot;They hear&quot; — tuwa adapts on the next turn.
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyHint() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="rounded-full bg-ink-50 p-4">
        <PhoneIcon size={24} />
      </div>
      <p className="mt-5 max-w-sm text-sm text-ink-500">
        Start a call to see real-time translation land here. Every turn is
        transcribed in both languages.
      </p>
    </div>
  );
}

function TurnBubble({ turn }: { turn: TurnRow }) {
  const isYou = turn.speaker === "you";
  const src = findLanguage(turn.sourceLang);
  const dst = findLanguage(turn.targetLang);
  return (
    <div
      className={`flex flex-col ${
        isYou ? "items-end" : "items-start"
      }`}
    >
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
      <div
        className={`mt-1.5 max-w-[78%] rounded-2xl border border-dashed px-4 py-2 text-sm ${
          isYou
            ? "border-ink-200 text-ink-500"
            : "border-ink-200 text-ink-500"
        }`}
      >
        <span className="mr-2 text-[10px] uppercase tracking-wider text-ink-400">
          → {dst?.flag} {dst?.native}
        </span>
        {turn.translated}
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
