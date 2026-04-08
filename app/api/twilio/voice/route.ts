import { hotlineTwiml, verifyTwilioSignature } from "@/lib/twilio";

export const runtime = "nodejs";

/**
 * Inbound hotline handler. Twilio POSTs form-encoded call metadata here
 * when a caller dials the tuwa hotline number. We validate the signature
 * and reply with TwiML that greets the caller and opens a media stream.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const raw = await req.text();
  const params: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(raw)) params[k] = v;

  const sig = req.headers.get("x-twilio-signature");
  const valid = verifyTwilioSignature(url.toString(), params, sig);
  if (!valid && process.env.NODE_ENV === "production") {
    return new Response("forbidden", { status: 403 });
  }

  return new Response(hotlineTwiml(), {
    status: 200,
    headers: { "content-type": "text/xml" },
  });
}
