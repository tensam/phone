import { NextResponse } from "next/server";
import { translate, estimatedLatencyMs } from "@/lib/translate";

export async function POST(req: Request) {
  const { text, target } = await req.json();
  if (typeof text !== "string" || typeof target !== "string") {
    return NextResponse.json(
      { error: "text and target are required" },
      { status: 400 },
    );
  }
  return NextResponse.json({
    text,
    target,
    translated: translate(text, target),
    latencyMs: estimatedLatencyMs(target),
  });
}
