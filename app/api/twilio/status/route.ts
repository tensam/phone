import { NextResponse } from "next/server";
import { updateCall } from "@/lib/store";
import { verifyTwilioSignature } from "@/lib/twilio";

export const runtime = "nodejs";

/**
 * Twilio call status callback. Twilio POSTs here when the call ends so
 * we can update cost, duration, and final status on our Call record.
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

  const callId = params.CallSid;
  const duration = Number(params.CallDuration ?? 0);
  const price = params.Price ? Math.abs(Number(params.Price) * 100) : 0;
  const status = params.CallStatus ?? "completed";

  if (callId) {
    updateCall(callId, (c) => ({
      ...c,
      durationSeconds: duration || c.durationSeconds,
      costCents: Math.round(price) || c.costCents,
      status: status === "completed" ? "completed" : "failed",
      endedAt: new Date().toISOString(),
    }));
  }

  return NextResponse.json({ ok: true });
}
