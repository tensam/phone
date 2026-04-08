export const runtime = "nodejs";

/**
 * Twilio Media Streams WebSocket endpoint.
 *
 * Next.js's App Router does not expose a first-class WebSocket API from
 * route handlers — Twilio Media Streams requires a true WS upgrade. In
 * production you'd run this endpoint on a dedicated Node process (see
 * `scripts/twilio-stream.mjs`) that:
 *
 *  1. Accepts the Twilio `<Stream>` WS handshake.
 *  2. Decodes the incoming 8kHz µ-law frames coming from the caller.
 *  3. Feeds them to a streaming ASR (Deepgram / Whisper-streaming).
 *  4. Translates each stable partial with `lib/pipeline/translate`.
 *  5. Streams translated text into a streaming TTS (ElevenLabs WS).
 *  6. Re-encodes to µ-law 8kHz and writes the `media` events back.
 *
 * This HTTP route exists only to return 426 ("upgrade required") so the
 * endpoint is discoverable and the Next build stays aware of it.
 */
export function GET() {
  return new Response(
    JSON.stringify({
      error: "WebSocket upgrade required",
      hint: "Run the media stream worker from scripts/twilio-stream.mjs",
    }),
    {
      status: 426,
      headers: {
        "content-type": "application/json",
        upgrade: "websocket",
      },
    },
  );
}
