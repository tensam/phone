// Server-side TTS pipeline.
//
// When ELEVENLABS_API_KEY is present, we call ElevenLabs Turbo v2.5 and
// return MP3 bytes. Otherwise we return null, and the browser falls back
// to `window.speechSynthesis` (free, built-in, supports 100+ voices across
// most modern browsers).
//
// The client treats the /api/tts endpoint as optional: if it returns 204
// (no-content) the client uses the Web Speech API itself.

import { env, providers } from "../env";

export type SynthesisResult = {
  /** Raw MP3 bytes. Null means "no server audio — use browser TTS". */
  audio: Uint8Array | null;
  provider: "elevenlabs" | "browser";
  latencyMs: number;
};

export async function synthesize(
  text: string,
  opts: {
    /** ElevenLabs voice ID, or a tuwa voice preset ID. */
    voiceId?: string;
    language?: string;
  } = {},
): Promise<SynthesisResult> {
  const started = Date.now();
  if (!text.trim()) {
    return { audio: null, provider: "browser", latencyMs: 0 };
  }

  if (providers.tts === "elevenlabs") {
    try {
      const audio = await synthesizeWithElevenLabs(text, opts);
      if (audio) {
        return { audio, provider: "elevenlabs", latencyMs: Date.now() - started };
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[tuwa tts] elevenlabs failed:", err);
      }
    }
  }

  // Free fallback: signal the client to run speechSynthesis locally.
  return { audio: null, provider: "browser", latencyMs: Date.now() - started };
}

// ---------------------------------------------------------------------------
// ElevenLabs — https://api.elevenlabs.io/v1/text-to-speech/:voiceId
// We use the non-streaming REST endpoint here for simplicity; /api/tts
// streams the response to the client so it still feels fast.
// ---------------------------------------------------------------------------

async function synthesizeWithElevenLabs(
  text: string,
  opts: { voiceId?: string; language?: string },
): Promise<Uint8Array | null> {
  if (!env.elevenlabsApiKey) return null;

  // Default to a general-purpose voice; users can override via voiceId.
  const voice = resolveElevenVoiceId(opts.voiceId);

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": env.elevenlabsApiKey,
        "content-type": "application/json",
        accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2_5",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.1,
          use_speaker_boost: true,
        },
        ...(opts.language ? { language_code: opts.language } : {}),
      }),
    },
  );

  if (!res.ok) {
    throw new Error(
      `elevenlabs ${res.status}: ${await res.text().catch(() => "")}`,
    );
  }
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Resolve a tuwa voice preset id to an ElevenLabs voice id. If the input
 * already looks like an ElevenLabs id (20+ chars, no `v_` prefix), pass it
 * through. Otherwise fall back to a public default.
 */
function resolveElevenVoiceId(input?: string): string {
  // ElevenLabs "Rachel" — one of their free public voices.
  const DEFAULT = "21m00Tcm4TlvDq8ikWAM";
  if (!input) return DEFAULT;
  if (input.startsWith("v_")) return DEFAULT; // tuwa preset, not an EL id
  return input;
}
