// Runtime config. We read everything from process.env with sensible defaults,
// and expose a `providers` hint so the rest of the app can pick the real path
// when a key is present and the free / mock path when it isn't.
//
// No API key is required to run the app — every feature has a free fallback:
//  - translation: free (MyMemory public endpoint, no key)
//  - ASR: free (in-browser Web Speech API)
//  - TTS: free (in-browser speechSynthesis)
//  - voice recording: free (MediaRecorder API)
//  - agent bridge: free (any HTTP endpoint the user configures)
//  - persistence: free (JSON file under ./data)
//
// When keys are present, we upgrade to better providers transparently.

export const env = {
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  elevenlabsApiKey: process.env.ELEVENLABS_API_KEY ?? "",
  deepgramApiKey: process.env.DEEPGRAM_API_KEY ?? "",

  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? "",
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? "",
  twilioHotlineNumber: process.env.TWILIO_HOTLINE_NUMBER ?? "+1 888 886 2968",

  /** Public URL of this deployment — used by Twilio webhooks. */
  publicBaseUrl:
    process.env.NEXT_PUBLIC_BASE_URL ??
    process.env.VERCEL_URL ??
    "http://localhost:3000",

  /** Translation provider preference, overridable via env. */
  translationProvider:
    (process.env.TUWA_TRANSLATION_PROVIDER as
      | "claude"
      | "mymemory"
      | "mock"
      | undefined) ?? undefined,
};

export const providers = {
  translation: ((): "claude" | "mymemory" | "mock" => {
    if (env.translationProvider) return env.translationProvider;
    if (env.anthropicApiKey) return "claude";
    return "mymemory"; // free default, no key
  })(),

  tts: ((): "elevenlabs" | "browser" => {
    if (env.elevenlabsApiKey) return "elevenlabs";
    return "browser"; // free default, client-side speechSynthesis
  })(),

  asr: ((): "deepgram" | "browser" => {
    if (env.deepgramApiKey) return "deepgram";
    return "browser"; // free default, client-side Web Speech API
  })(),

  telephony: ((): "twilio" | "none" => {
    if (env.twilioAccountSid && env.twilioAuthToken) return "twilio";
    return "none";
  })(),
};

export function isKeyed(provider: keyof typeof providers): boolean {
  return providers[provider] !== "mock" && providers[provider] !== "none";
}
