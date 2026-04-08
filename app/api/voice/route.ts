import { NextResponse } from "next/server";
import { getStore, updateVoice } from "@/lib/store";

export async function GET() {
  return NextResponse.json({ voices: getStore().voices });
}

/** Simulate adding a new voice training sample. */
export async function POST(req: Request) {
  const { voiceId } = await req.json();
  if (typeof voiceId !== "string") {
    return NextResponse.json({ error: "voiceId is required" }, { status: 400 });
  }
  const updated = updateVoice(voiceId, (v) => ({
    ...v,
    sampleCount: v.sampleCount + 1,
    quality: Math.min(100, v.quality + 5),
  }));
  if (!updated) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ voice: updated });
}
