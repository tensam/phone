// Twilio integration helpers.
//
// The tuwa hotline is implemented with Twilio Programmable Voice:
//
//  1. User buys a phone number on Twilio and points its "A call comes in"
//     webhook at https://<your-deployment>/api/twilio/voice
//  2. Twilio POSTs form-encoded call metadata to that endpoint; we respond
//     with TwiML that (a) greets the caller in the tuwa voice and (b)
//     opens a bi-directional Media Stream back to /api/twilio/stream
//  3. Our stream handler receives µ-law frames, pipes them through the
//     translation pipeline (ASR → MT → TTS), and writes translated audio
//     back to Twilio.
//
// This module contains the helpers (auth check, TwiML builders, outbound
// call initiation). The HTTP handlers live under app/api/twilio/*.

import crypto from "node:crypto";
import { env } from "./env";

export function isTwilioConfigured(): boolean {
  return Boolean(env.twilioAccountSid && env.twilioAuthToken);
}

/**
 * Verify a Twilio webhook request by recomputing the X-Twilio-Signature
 * header (HMAC-SHA1 of the full URL + sorted POST params, keyed with the
 * account's auth token). Returns true if the request is authentic.
 */
export function verifyTwilioSignature(
  url: string,
  params: Record<string, string>,
  signatureHeader: string | null,
): boolean {
  if (!env.twilioAuthToken) return false;
  if (!signatureHeader) return false;
  const sortedKeys = Object.keys(params).sort();
  const data =
    url + sortedKeys.map((k) => `${k}${params[k]}`).join("");
  const expected = crypto
    .createHmac("sha1", env.twilioAuthToken)
    .update(data)
    .digest("base64");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(signatureHeader),
    );
  } catch {
    return false;
  }
}

/**
 * TwiML for the inbound "transfer hotline" flow: greet the caller, prompt
 * them for the number + language, and open a bi-directional Media Stream
 * so we can do the real-time translation.
 */
export function hotlineTwiml(): string {
  const wsUrl = env.publicBaseUrl
    .replace(/^https?/, "wss")
    .replace(/^http/, "ws");
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna" language="en-US">Welcome to tuwa. Say the phone number you want to call, followed by the language you speak.</Say>
  <Connect>
    <Stream url="${wsUrl}/api/twilio/stream" track="both_tracks" />
  </Connect>
</Response>`;
}

/**
 * TwiML for an outbound leg dialed on behalf of the user (or an outbound
 * agent task). This opens a Media Stream as soon as the callee answers
 * so we can pipe audio through the translator.
 */
export function bridgedCallTwiml(): string {
  const wsUrl = env.publicBaseUrl
    .replace(/^https?/, "wss")
    .replace(/^http/, "ws");
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${wsUrl}/api/twilio/stream" track="both_tracks" />
  </Connect>
</Response>`;
}

/**
 * Place an outbound call via Twilio's REST API. Returns Twilio's call SID
 * or throws. Only works when TWILIO_* env vars are set.
 */
export async function placeOutboundCall(opts: {
  to: string;
  from?: string;
}): Promise<string> {
  if (!isTwilioConfigured()) {
    throw new Error("Twilio is not configured — set TWILIO_* env vars");
  }
  const from = opts.from ?? env.twilioFromNumber;
  if (!from) throw new Error("TWILIO_FROM_NUMBER not set");

  const auth = Buffer.from(
    `${env.twilioAccountSid}:${env.twilioAuthToken}`,
  ).toString("base64");

  const body = new URLSearchParams({
    To: opts.to,
    From: from,
    Url: `${env.publicBaseUrl}/api/twilio/voice/bridge`,
    StatusCallback: `${env.publicBaseUrl}/api/twilio/status`,
    "StatusCallbackEvent": "completed",
  });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Calls.json`,
    {
      method: "POST",
      headers: {
        authorization: `Basic ${auth}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );
  if (!res.ok) {
    throw new Error(`twilio ${res.status}: ${await res.text().catch(() => "")}`);
  }
  const json = await res.json();
  return json.sid as string;
}
