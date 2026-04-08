import { NextResponse } from "next/server";
import { synthesize } from "@/lib/pipeline/tts";
import { getVoice } from "@/lib/store";

export const runtime = "nodejs";

/**
 * Server-side TTS.
 *
 * - If ELEVENLABS_API_KEY is set, returns `audio/mpeg` bytes.
 * - Otherwise returns `204 No Content` with headers instructing the client
 *   to use the browser's speechSynthesis API instead (the free fallback).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const text: string = body?.text ?? "";
  const language: string | undefined = body?.language;
  const voiceId: string | undefined = body?.voiceId;

  if (!text.trim()) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }

  // If the caller passed a tuwa preset id, look up its externalId (if any)
  // so we can forward to ElevenLabs. Otherwise, pass-through.
  const preset = voiceId ? getVoice(voiceId) : undefined;
  const resolvedVoice = preset?.externalId ?? voiceId;

  const result = await synthesize(text, {
    voiceId: resolvedVoice,
    language,
  });

  if (result.audio) {
    return new Response(result.audio, {
      status: 200,
      headers: {
        "content-type": "audio/mpeg",
        "x-tuwa-provider": result.provider,
        "x-tuwa-latency-ms": String(result.latencyMs),
        "cache-control": "no-store",
      },
    });
  }

  // Free fallback — tell the client to use speechSynthesis.
  return new Response(null, {
    status: 204,
    headers: {
      "x-tuwa-provider": "browser",
      "x-tuwa-fallback": "speechSynthesis",
      "x-tuwa-language": language ?? "",
    },
  });
}
