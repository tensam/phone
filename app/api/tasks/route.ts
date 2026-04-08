import { NextResponse } from "next/server";
import { addTask, getStore, randomId, type OutboundTask } from "@/lib/store";
import { runOutboundTask } from "@/lib/pipeline/dispatcher";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ tasks: getStore().tasks });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const required = [
    "title",
    "instructions",
    "peerNumber",
    "peerLang",
    "yourLang",
    "voiceId",
    "scheduledAt",
  ];
  for (const k of required) {
    if (!body[k]) {
      return NextResponse.json({ error: `missing ${k}` }, { status: 400 });
    }
  }

  const task: OutboundTask = addTask({
    id: randomId("t"),
    createdAt: new Date().toISOString(),
    title: String(body.title),
    instructions: String(body.instructions),
    peerNumber: String(body.peerNumber),
    peerLang: String(body.peerLang),
    yourLang: String(body.yourLang),
    scheduledAt: String(body.scheduledAt),
    status: "scheduled",
    voiceId: String(body.voiceId),
  });

  // If the task is scheduled for "now" (or in the past), dispatch it
  // immediately. We intentionally await the dispatcher here so the POST
  // response contains the completed call — the outbound agent has to run
  // to completion anyway, and this lets the UI refresh to show the result.
  const due = Date.parse(task.scheduledAt) <= Date.now();
  if (due) {
    await runOutboundTask(task);
  }

  return NextResponse.json({ task });
}
