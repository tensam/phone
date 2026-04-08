import { NextResponse } from "next/server";
import { env, providers } from "@/lib/env";
import { isTwilioConfigured } from "@/lib/twilio";

export const runtime = "nodejs";

/**
 * Health + provider status. Safe to expose — we never return the keys
 * themselves, only whether each provider is "real" or falling back.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    providers: {
      translation: providers.translation,
      tts: providers.tts,
      asr: providers.asr,
      telephony: providers.telephony,
    },
    features: {
      anthropic: Boolean(env.anthropicApiKey),
      elevenlabs: Boolean(env.elevenlabsApiKey),
      deepgram: Boolean(env.deepgramApiKey),
      twilio: isTwilioConfigured(),
    },
  });
}
