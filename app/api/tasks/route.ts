import { NextResponse } from "next/server";
import { addTask, getStore, randomId } from "@/lib/store";

export async function GET() {
  return NextResponse.json({ tasks: getStore().tasks });
}

export async function POST(req: Request) {
  const body = await req.json();
  const required = ["title", "instructions", "peerNumber", "peerLang", "yourLang", "voiceId", "scheduledAt"];
  for (const k of required) {
    if (!body[k]) {
      return NextResponse.json({ error: `missing ${k}` }, { status: 400 });
    }
  }
  const task = addTask({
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
  return NextResponse.json({ task });
}
