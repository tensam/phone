"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Text-to-speech hook. Tries the tuwa server's /api/tts endpoint first
 * (which returns MP3 bytes when ELEVENLABS_API_KEY is configured) and
 * falls back to the browser's speechSynthesis API when the server
 * responds with 204 No Content (the free default).
 *
 * Both paths return a promise that resolves when playback finishes,
 * so callers can sequence multiple utterances.
 */
export function useSpeak() {
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  const speak = useCallback(
    async (
      text: string,
      opts: { language?: string; voiceId?: string } = {},
    ) => {
      if (!text.trim()) return;
      setSpeaking(true);
      try {
        // 1. Try the server.
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(opts.voiceId ? { text, ...opts } : { text, ...opts }),
        });

        if (res.status === 200) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          await playAudioUrl(url, audioRef);
          URL.revokeObjectURL(url);
          return;
        }

        // 2. 204 — fall back to speechSynthesis.
        if (res.status === 204) {
          await browserSpeak(text, opts.language, voices);
          return;
        }
      } catch (err) {
        console.warn("[tuwa speak] server tts failed, falling back:", err);
        await browserSpeak(text, opts.language, voices);
      } finally {
        setSpeaking(false);
      }
    },
    [voices],
  );

  const cancel = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setSpeaking(false);
  }, []);

  return { speak, speaking, cancel, voices };
}

function playAudioUrl(
  url: string,
  ref: React.MutableRefObject<HTMLAudioElement | null>,
): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    ref.current = audio;
    audio.onended = () => resolve();
    audio.onerror = () => resolve();
    audio.play().catch(() => resolve());
  });
}

function browserSpeak(
  text: string,
  language: string | undefined,
  voices: SpeechSynthesisVoice[],
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    if (language) u.lang = normalizeLocale(language);
    const matching = voices.find((v) =>
      v.lang.toLowerCase().startsWith(normalizeLocale(language ?? "en").toLowerCase()),
    );
    if (matching) u.voice = matching;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

/**
 * Convert tuwa's ISO-639 language codes into BCP-47 locales that
 * speechSynthesis expects (e.g. "zh" -> "zh-CN", "ja" -> "ja-JP").
 */
function normalizeLocale(code: string): string {
  const map: Record<string, string> = {
    en: "en-US",
    zh: "zh-CN",
    ja: "ja-JP",
    ko: "ko-KR",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    it: "it-IT",
    pt: "pt-PT",
    ru: "ru-RU",
    ar: "ar-SA",
    hi: "hi-IN",
    bn: "bn-BD",
    ur: "ur-PK",
    tr: "tr-TR",
    vi: "vi-VN",
    th: "th-TH",
    id: "id-ID",
    ms: "ms-MY",
    fil: "fil-PH",
    sw: "sw-KE",
    pl: "pl-PL",
    nl: "nl-NL",
    sv: "sv-SE",
    no: "nb-NO",
    fi: "fi-FI",
    da: "da-DK",
    cs: "cs-CZ",
    el: "el-GR",
    he: "he-IL",
    fa: "fa-IR",
    uk: "uk-UA",
    ro: "ro-RO",
    hu: "hu-HU",
  };
  return map[code] ?? code;
}
