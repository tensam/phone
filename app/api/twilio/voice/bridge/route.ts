import { bridgedCallTwiml, verifyTwilioSignature } from "@/lib/twilio";

export const runtime = "nodejs";

/**
 * Outbound-leg TwiML handler. Twilio hits this when the callee picks up
 * a call we initiated via `placeOutboundCall`. We open a media stream
 * so we can pipe audio through the translator.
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

  return new Response(bridgedCallTwiml(), {
    status: 200,
    headers: { "content-type": "text/xml" },
  });
}
