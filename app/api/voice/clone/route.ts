import { NextResponse } from "next/server";
import {
  computeQuality,
  saveLocalSample,
  uploadToElevenLabs,
} from "@/lib/pipeline/voiceClone";
import { getVoice, updateVoice } from "@/lib/store";

export const runtime = "nodejs";

/** Hard cap on uploaded sample size — webm/opus is ~16 KB/s, so 25 MB
 * is roughly 25 minutes of speech, well above any reasonable IVC sample. */
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/**
 * Accept a voice sample upload (multipart form) and either:
 *   - forward to ElevenLabs IVC (when ELEVENLABS_API_KEY is set), and/or
 *   - save the webm blob locally under public/voices.
 *
 * The voice's quality is recomputed from the real accumulated audio
 * duration. No fake counters.
 */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json(
      { error: "expected multipart form data" },
      { status: 400 },
    );
  }

  const voiceId = String(form.get("voiceId") ?? "");
  const seconds = Number(form.get("seconds") ?? 0);
  const file = form.get("sample");
  if (!voiceId || !(file instanceof Blob)) {
    return NextResponse.json(
      { error: "voiceId and sample are required" },
      { status: 400 },
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `sample too large (max ${MAX_UPLOAD_BYTES} bytes)` },
      { status: 413 },
    );
  }

  const existing = getVoice(voiceId);
  if (!existing) {
    return NextResponse.json({ error: "voice not found" }, { status: 404 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const savedPath = await saveLocalSample(voiceId, bytes, "webm");

  // When a real cloning key is set, upload the sample.
  const externalId =
    (await uploadToElevenLabs(existing.label, [
      { bytes, filename: `${voiceId}-${Date.now()}.webm` },
    ])) ?? existing.externalId;

  const newTotal = existing.totalSeconds + (isFinite(seconds) ? seconds : 0);
  const updated = updateVoice(voiceId, (v) => ({
    ...v,
    sampleCount: v.sampleCount + 1,
    totalSeconds: newTotal,
    quality: computeQuality(newTotal),
    lastSampleUrl: savedPath ?? v.lastSampleUrl,
    externalId: externalId ?? v.externalId,
  }));

  return NextResponse.json({ voice: updated });
}
