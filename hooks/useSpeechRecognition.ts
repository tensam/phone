"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimal type shims for the Web Speech API — TS doesn't ship these by
// default, and @types/dom-speech-recognition adds a dep. This is enough
// for our usage.

interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  [index: number]: { transcript: string; confidence: number };
}
interface SpeechRecognitionResultList {
  readonly length: number;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}
interface ISpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type Options = {
  lang: string;
  onFinal: (text: string) => void;
  onInterim?: (text: string) => void;
};

type Ctor = new () => ISpeechRecognition;

function getCtor(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: Ctor;
    webkitSpeechRecognition?: Ctor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Browser-native speech recognition hook. Uses the Web Speech API, which
 * is free and ships in Chrome/Edge/Safari. Returns null `isSupported`
 * when the browser doesn't expose it — call sites should fall back to a
 * text-input mode.
 */
export function useSpeechRecognition(opts: Options) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [isSupported, setIsSupported] = useState(true);
  const recRef = useRef<ISpeechRecognition | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  // Tracks user intent: true between explicit start() and stop() calls.
  // Used to auto-restart the recognizer after Chrome silently ends it
  // (which happens every ~30-60s of silence in continuous mode).
  const wantListeningRef = useRef(false);

  useEffect(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      setIsSupported(false);
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = opts.lang;

    rec.onresult = (e) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const chunk = result[0].transcript;
        if (result.isFinal) finalText += chunk;
        else interimText += chunk;
      }
      if (interimText) {
        setInterim(interimText);
        optsRef.current.onInterim?.(interimText);
      }
      if (finalText.trim()) {
        setInterim("");
        optsRef.current.onFinal(finalText.trim());
      }
    };

    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      console.warn("[tuwa asr] error:", e.error);
    };

    rec.onend = () => {
      // Chrome ends the recognizer after ~30s of silence even with
      // continuous=true. If the user hasn't explicitly stopped, restart.
      if (wantListeningRef.current) {
        try {
          rec.start();
          return;
        } catch {
          /* race — fall through */
        }
      }
      setListening(false);
    };

    recRef.current = rec;
    return () => {
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
      recRef.current = null;
    };
    // Intentionally run once; the language is updated via ref below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (recRef.current) {
      recRef.current.lang = opts.lang;
    }
  }, [opts.lang]);

  const start = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    wantListeningRef.current = true;
    try {
      rec.start();
      setListening(true);
    } catch {
      // Already running — no-op.
    }
  }, []);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    const rec = recRef.current;
    if (!rec) return;
    try {
      rec.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }, []);

  return { listening, interim, isSupported, start, stop };
}
