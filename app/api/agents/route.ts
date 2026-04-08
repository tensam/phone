import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { addAgent, getStore, randomId } from "@/lib/store";
import type { ExternalAgent } from "@/lib/store";

export const runtime = "nodejs";

const VALID_PROVIDERS: ExternalAgent["provider"][] = [
  "openclaw",
  "claude-code",
  "codex",
  "custom",
];

export async function GET() {
  return NextResponse.json({ agents: getStore().agents });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const provider = body.provider as ExternalAgent["provider"];
  if (!VALID_PROVIDERS.includes(provider)) {
    return NextResponse.json({ error: "invalid provider" }, { status: 400 });
  }
  const agent = addAgent({
    id: randomId("a"),
    name: String(body.name ?? `${provider} agent`),
    provider,
    endpoint: String(body.endpoint ?? ""),
    inboundNumber: nextInboundNumber(),
    allowInbound: Boolean(body.allowInbound ?? true),
    allowOutbound: Boolean(body.allowOutbound ?? true),
    voiceId: String(body.voiceId ?? "v_default_you"),
    createdAt: new Date().toISOString(),
    // Generate a real shared secret so webhook requests are signable.
    secret: crypto.randomBytes(24).toString("hex"),
  });
  return NextResponse.json({ agent });
}

function nextInboundNumber(): string {
  const n = Math.floor(1000 + Math.random() * 8999);
  return `+1 415 555 0${n.toString().slice(0, 3)}`;
}
