import { NextResponse } from "next/server";
import { addCall, getStore, randomId } from "@/lib/store";
import { translate } from "@/lib/translate";

export async function GET() {
  return NextResponse.json({ calls: getStore().calls });
}

/**
 * Create a new call. The demo server immediately "completes" the call and
 * builds a mock transcript based on whatever seed phrase you send so the
 * UI has something real to display.
 */
export async function POST(req: Request) {
  const body = await req.json();
  const id = randomId("c");
  const now = new Date().toISOString();
  const yourLang = body.yourLang ?? "en";
  const peerLang = body.peerLang ?? "ja";
  const seed: string = body.seed ?? "Hello, I'd like to book a table for two at 7pm tonight.";

  const call = addCall({
    id,
    direction: body.direction ?? "outbound",
    peerNumber: String(body.peerNumber ?? "+1 415 555 0100"),
    peerName: body.peerName,
    yourLang,
    peerLang,
    startedAt: now,
    endedAt: now,
    durationSeconds: body.durationSeconds ?? 64,
    voiceId: String(body.voiceId ?? "v_default_you"),
    taskId: body.taskId,
    agentId: body.agentId,
    status: "completed",
    costCents: body.costCents ?? 8,
    transcript: [
      {
        id: randomId("tr"),
        at: now,
        speaker: "you",
        source: seed,
        sourceLang: yourLang,
        translated: translate(seed, peerLang),
        targetLang: peerLang,
      },
    ],
  });
  return NextResponse.json({ call });
}
