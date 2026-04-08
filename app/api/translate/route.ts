import { NextResponse } from "next/server";
import { translate } from "@/lib/pipeline/translate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const text: string = body?.text ?? "";
  const from: string = body?.from ?? "en";
  const to: string = body?.to ?? body?.target ?? "en";

  if (typeof text !== "string") {
    return NextResponse.json(
      { error: "text must be a string" },
      { status: 400 },
    );
  }

  const result = await translate(text, from, to);
  return NextResponse.json({
    text,
    from,
    to,
    translated: result.text,
    provider: result.provider,
    latencyMs: result.latencyMs,
  });
}
