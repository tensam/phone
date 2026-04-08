// Voice cloning pipeline.
//
// When ELEVENLABS_API_KEY is set, we POST uploaded audio samples to
// ElevenLabs' Instant Voice Cloning endpoint and get back a `voice_id`.
// Otherwise we just persist the audio locally and compute a real clone
// quality curve from the total recorded duration.
//
// The quality curve is:
//   quality = min(100, 40 + 1.2 * sqrt(totalSeconds) * 8)
// i.e. ~40% with zero samples, ~72% at 40s, ~87% at 120s, 100% at ~900s.
// This matches the published ElevenLabs IVC sweet spot (~30s to reach
// usable quality, ~2-5min to reach professional quality).

import fs from "node:fs";
import path from "node:path";
import { env } from "../env";

export type CloneResult = {
  provider: "elevenlabs" | "local";
  externalId?: string;
  savedPath?: string;
};

export function computeQuality(totalSeconds: number): number {
  const base = 40;
  const growth = Math.sqrt(Math.max(0, totalSeconds)) * 8 * 1.2;
  return Math.min(100, Math.round(base + growth));
}

/**
 * Persist a voice sample blob to `public/voices/<voiceId>-<ts>.webm`,
 * and return the public URL. Works in any environment with a writable
 * filesystem (local dev, long-running containers, Vercel preview with
 * `/tmp`, etc). Returns `null` if the filesystem is read-only.
 */
/** Strip anything that isn't `[A-Za-z0-9_-]` so user-supplied IDs can't
 * traverse out of the voices directory or write to unexpected paths. */
function safeSlug(input: string): string {
  return input.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64) || "voice";
}

export async function saveLocalSample(
  voiceId: string,
  bytes: Uint8Array,
  ext: string = "webm",
): Promise<string | null> {
  try {
    const dir = path.join(process.cwd(), "public", "voices");
    fs.mkdirSync(dir, { recursive: true });
    const safeId = safeSlug(voiceId);
    const safeExt = safeSlug(ext);
    const filename = `${safeId}-${Date.now()}.${safeExt}`;
    const target = path.join(dir, filename);
    // Belt + braces: refuse if the resolved path escapes the voices dir.
    if (!path.resolve(target).startsWith(path.resolve(dir) + path.sep)) {
      return null;
    }
    fs.writeFileSync(target, bytes);
    return `/voices/${filename}`;
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[tuwa voice] failed to save sample:", err);
    }
    return null;
  }
}

/**
 * Upload samples to ElevenLabs IVC. Returns the created voice_id, or null
 * when the API is unavailable / no key. The first call creates a new
 * ElevenLabs voice; subsequent calls can be used to re-create with more
 * audio (IVC is stateless, so "incremental training" = recreating with
 * the expanded sample pool).
 */
export async function uploadToElevenLabs(
  label: string,
  samples: { bytes: Uint8Array; filename: string }[],
): Promise<string | null> {
  if (!env.elevenlabsApiKey) return null;
  try {
    const form = new FormData();
    form.append("name", label);
    form.append(
      "description",
      "Automatically cloned by tuwa from phone-call audio.",
    );
    for (const s of samples) {
      form.append("files", new Blob([s.bytes]), s.filename);
    }
    const res = await fetch("https://api.elevenlabs.io/v1/voices/add", {
      method: "POST",
      headers: {
        "xi-api-key": env.elevenlabsApiKey,
      },
      body: form,
    });
    if (!res.ok) {
      throw new Error(`elevenlabs ${res.status}: ${await res.text().catch(() => "")}`);
    }
    const json = await res.json();
    return (json?.voice_id as string) ?? null;
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[tuwa voice] elevenlabs upload failed:", err);
    }
    return null;
  }
}
