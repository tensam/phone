import { NextResponse } from "next/server";
import { dispatchAgentTurn } from "@/lib/pipeline/agent";
import { getAgent } from "@/lib/store";

export const runtime = "nodejs";

/**
 * Single-turn agent dispatch. Used by the web dialer when the user is
 * bridged to an external agent (e.g. openclaw, claude code) rather than
 * a human. The dialer streams each caller turn to this endpoint and plays
 * the agent's reply through TTS.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const agentId: string | undefined = body?.agentId;
  const callId: string = body?.callId ?? "c_unknown";
  const turn: number = Number(body?.turn ?? 0);
  const callerLang: string = body?.caller_lang ?? "en";
  const original: string = body?.turn_text_original ?? "";
  const english: string = body?.turn_text_en ?? original;
  const history = Array.isArray(body?.history) ? body.history : [];

  if (!agentId) {
    return NextResponse.json({ error: "agentId required" }, { status: 400 });
  }
  const agent = getAgent(agentId);
  if (!agent) {
    return NextResponse.json({ error: "agent not found" }, { status: 404 });
  }

  const reply = await dispatchAgentTurn(agent, {
    call_id: callId,
    turn,
    caller_lang: callerLang,
    turn_text_original: original,
    turn_text_en: english,
    history,
  });

  return NextResponse.json(reply);
}
