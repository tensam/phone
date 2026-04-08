// Real translation pipeline.
//
// We support three providers and auto-select based on env:
//
//  1. "claude"    — when ANTHROPIC_API_KEY is set. Streams via Messages API.
//  2. "mymemory"  — free, no key required. 1000 words/day anonymous quota.
//  3. "mock"      — deterministic offline fallback, used in tests / when both
//                   "claude" and "mymemory" fail.
//
// The client-facing contract is a single async `translate(text, from, to)`
// that returns a translated string. It MUST never throw — on provider failure
// we cascade down to the mock translator so the demo keeps working.

import { env, providers } from "../env";
import { findLanguage } from "../languages";

export type TranslateResult = {
  text: string;
  provider: "claude" | "mymemory" | "mock";
  latencyMs: number;
};

export async function translate(
  text: string,
  from: string,
  to: string,
): Promise<TranslateResult> {
  const started = Date.now();
  if (!text.trim() || from === to) {
    return { text, provider: "mock", latencyMs: 0 };
  }

  // Preferred provider first, then cascade.
  const order: Array<"claude" | "mymemory" | "mock"> =
    providers.translation === "claude"
      ? ["claude", "mymemory", "mock"]
      : providers.translation === "mymemory"
        ? ["mymemory", "mock"]
        : ["mock"];

  for (const provider of order) {
    try {
      const out = await runProvider(provider, text, from, to);
      if (out) {
        return { text: out, provider, latencyMs: Date.now() - started };
      }
    } catch (err) {
      // Fall through to the next provider.
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[tuwa translate] ${provider} failed:`, err);
      }
    }
  }

  return {
    text: mockTranslate(text, to),
    provider: "mock",
    latencyMs: Date.now() - started,
  };
}

async function runProvider(
  provider: "claude" | "mymemory" | "mock",
  text: string,
  from: string,
  to: string,
): Promise<string | null> {
  switch (provider) {
    case "claude":
      return translateWithClaude(text, from, to);
    case "mymemory":
      return translateWithMyMemory(text, from, to);
    case "mock":
      return mockTranslate(text, to);
  }
}

// ---------------------------------------------------------------------------
// Claude — Anthropic Messages API
// ---------------------------------------------------------------------------

async function translateWithClaude(
  text: string,
  from: string,
  to: string,
): Promise<string | null> {
  if (!env.anthropicApiKey) return null;
  const fromLang = findLanguage(from);
  const toLang = findLanguage(to);

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal: AbortSignal.timeout(8_000),
    headers: {
      "content-type": "application/json",
      "x-api-key": env.anthropicApiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system:
        "You are a simultaneous interpreter working on a phone call. " +
        "Translate the user's message into the target language. " +
        "Preserve tone, politeness, and phone-call register. " +
        "Respond with ONLY the translated sentence — no commentary, no " +
        "quotes, no explanation.",
      messages: [
        {
          role: "user",
          content: `Translate from ${fromLang?.name ?? from} to ${
            toLang?.name ?? to
          }:\n\n${text}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`claude ${res.status}: ${await res.text().catch(() => "")}`);
  }
  const json = await res.json();
  const out: string | undefined = json?.content?.[0]?.text;
  return out?.trim() ?? null;
}

// ---------------------------------------------------------------------------
// MyMemory — free, no key required.
//   GET https://api.mymemory.translated.net/get?q=...&langpair=en|ja
// ---------------------------------------------------------------------------

async function translateWithMyMemory(
  text: string,
  from: string,
  to: string,
): Promise<string | null> {
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", `${from}|${to}`);
  // "de" = "device" hint, not required but helps quota.
  url.searchParams.set("de", "tuwa@demo.local");

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(3_500),
  });
  if (!res.ok) {
    throw new Error(`mymemory ${res.status}`);
  }
  const json = await res.json();
  const translated: string | undefined = json?.responseData?.translatedText;
  if (!translated) return null;
  // MyMemory occasionally returns HTML-escaped entities.
  return decodeEntities(translated.trim());
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

// ---------------------------------------------------------------------------
// Mock — deterministic, offline, always available.
// ---------------------------------------------------------------------------

export function mockTranslate(text: string, target: string): string {
  const lang = findLanguage(target);
  if (!lang) return text;
  return `${lang.sample} — (${text})`;
}

export function estimatedLatencyMs(target: string): number {
  const base = 280;
  const jitter = (target.charCodeAt(0) ?? 0) % 80;
  return base + jitter;
}
