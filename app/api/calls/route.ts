import { NextResponse } from "next/server";
import {
  addCall,
  getStore,
  randomId,
  type TranscriptTurn,
} from "@/lib/store";
import { translate } from "@/lib/pipeline/translate";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ calls: getStore().calls });
}

/**
 * Create a new call record. The request may include a fully-formed
 * transcript (from a completed browser call), or just a seed phrase in
 * which case we'll run it through the real translator to bootstrap a
 * single-turn transcript.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const id = randomId("c");
  const startedAt = body.startedAt ?? new Date().toISOString();
  const endedAt = body.endedAt ?? new Date().toISOString();
  const yourLang = body.yourLang ?? "en";
  const peerLang = body.peerLang ?? "ja";

  let transcript: TranscriptTurn[];
  if (Array.isArray(body.transcript) && body.transcript.length > 0) {
    // Trust the client-supplied transcript (it's the real recorded one).
    transcript = body.transcript as TranscriptTurn[];
  } else {
    const seed: string =
      body.seed ?? "Hello, I'd like to book a table for two at 7pm tonight.";
    const translated = await translate(seed, yourLang, peerLang);
    transcript = [
      {
        id: randomId("tr"),
        at: startedAt,
        speaker: "you",
        source: seed,
        sourceLang: yourLang,
        translated: translated.text,
        targetLang: peerLang,
      },
    ];
  }

  const durationSeconds =
    Number(body.durationSeconds) ||
    Math.max(
      1,
      Math.round(
        (Date.parse(endedAt) - Date.parse(startedAt)) / 1000,
      ) || 60,
    );

  const call = addCall({
    id,
    direction: body.direction ?? "outbound",
    peerNumber: String(body.peerNumber ?? "+1 415 555 0100"),
    peerName: body.peerName,
    yourLang,
    peerLang,
    startedAt,
    endedAt,
    durationSeconds,
    voiceId: String(body.voiceId ?? "v_default_you"),
    taskId: body.taskId,
    agentId: body.agentId,
    status: body.status ?? "completed",
    costCents: body.costCents ?? Math.max(6, Math.round(durationSeconds / 8)),
    transcript,
  });

  return NextResponse.json({ call });
}
