// Durable store backed by a JSON file under ./data/tuwa.json.
//
// We picked a plain JSON file (instead of SQLite / Postgres) because:
//  - zero native deps (works in every deployment target out of the box)
//  - the demo write volume is trivial (a few mutations per call)
//  - it is trivial to inspect and edit by hand while debugging
//
// The file is loaded on module init and rewritten synchronously on every
// mutation. We cache the parsed copy in module state and sync globalThis for
// HMR safety.

import fs from "node:fs";
import path from "node:path";

export type CallDirection = "outbound" | "inbound" | "bridge";

export type TranscriptTurn = {
  id: string;
  at: string;
  speaker: "you" | "peer" | "agent";
  source: string;
  sourceLang: string;
  translated: string;
  targetLang: string;
  /** Optional pointer to a saved audio blob on disk (public/recordings/...) */
  audioUrl?: string;
};

export type Call = {
  id: string;
  direction: CallDirection;
  peerNumber: string;
  peerName?: string;
  yourLang: string;
  peerLang: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  voiceId: string;
  taskId?: string;
  agentId?: string;
  transcript: TranscriptTurn[];
  status: "ringing" | "live" | "completed" | "failed";
  costCents: number;
};

export type OutboundTask = {
  id: string;
  createdAt: string;
  title: string;
  instructions: string;
  peerNumber: string;
  peerLang: string;
  yourLang: string;
  scheduledAt: string;
  status: "scheduled" | "dialing" | "completed" | "failed";
  voiceId: string;
  callId?: string;
  result?: string;
};

export type ExternalAgent = {
  id: string;
  name: string;
  provider: "openclaw" | "claude-code" | "codex" | "custom";
  endpoint: string;
  inboundNumber: string;
  allowOutbound: boolean;
  allowInbound: boolean;
  voiceId: string;
  createdAt: string;
  /** Optional shared secret sent as `X-Tuwa-Signature` to the agent. */
  secret?: string;
};

export type VoicePreset = {
  id: string;
  label: string;
  language: string;
  sampleCount: number;
  /** Total seconds of voice audio ever recorded for this voice. */
  totalSeconds: number;
  /** Clone quality in [0,100]. Real function of totalSeconds, capped. */
  quality: number;
  isDefault: boolean;
  /** Where the last sample was written (public/voices/xxx.webm). */
  lastSampleUrl?: string;
  /** ID from an external provider (e.g. ElevenLabs voice_id). */
  externalId?: string;
};

type DB = {
  calls: Call[];
  tasks: OutboundTask[];
  agents: ExternalAgent[];
  voices: VoicePreset[];
  hotline: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "tuwa.json");

function seed(): DB {
  const now = new Date();
  const iso = (minAgo: number) =>
    new Date(now.getTime() - minAgo * 60_000).toISOString();

  const voices: VoicePreset[] = [
    {
      id: "v_default_you",
      label: "Your voice",
      language: "en",
      sampleCount: 2,
      totalSeconds: 40,
      quality: 72,
      isDefault: true,
    },
    {
      id: "v_warm_f",
      label: "Warm — Hana",
      language: "ja",
      sampleCount: 0,
      totalSeconds: 0,
      quality: 100,
      isDefault: false,
    },
    {
      id: "v_crisp_m",
      label: "Crisp — Mateo",
      language: "es",
      sampleCount: 0,
      totalSeconds: 0,
      quality: 100,
      isDefault: false,
    },
    {
      id: "v_calm_f",
      label: "Calm — Aaliyah",
      language: "ar",
      sampleCount: 0,
      totalSeconds: 0,
      quality: 100,
      isDefault: false,
    },
  ];

  const agents: ExternalAgent[] = [
    {
      id: "a_openclaw",
      name: "openclaw research bot",
      provider: "openclaw",
      endpoint: "https://api.openclaw.example/v1/agent",
      inboundNumber: "+1 415 555 0144",
      allowOutbound: true,
      allowInbound: true,
      voiceId: "v_calm_f",
      createdAt: iso(60 * 24 * 3),
    },
    {
      id: "a_claude_code",
      name: "claude code — on-call engineer",
      provider: "claude-code",
      endpoint: "https://api.anthropic.com/v1/agent",
      inboundNumber: "+1 415 555 0177",
      allowOutbound: true,
      allowInbound: true,
      voiceId: "v_crisp_m",
      createdAt: iso(60 * 24 * 1),
    },
  ];

  const tasks: OutboundTask[] = [
    {
      id: "t_sushi",
      createdAt: iso(90),
      title: "Reserve 7pm table at Sushi Yasuda",
      instructions:
        "Call Sushi Yasuda and reserve a table for 2 at 7pm this Friday. I'd prefer the sushi bar if possible. Confirm dietary note: no shellfish.",
      peerNumber: "+1 212 972 1001",
      peerLang: "ja",
      yourLang: "en",
      scheduledAt: iso(80),
      status: "completed",
      voiceId: "v_default_you",
      callId: "c_sushi",
      result:
        "Confirmed 7pm Friday, 2 seats at the sushi bar. Shellfish allergy noted on booking.",
    },
  ];

  const calls: Call[] = [
    {
      id: "c_sushi",
      direction: "outbound",
      peerNumber: "+1 212 972 1001",
      peerName: "Sushi Yasuda",
      yourLang: "en",
      peerLang: "ja",
      startedAt: iso(85),
      endedAt: iso(83),
      durationSeconds: 112,
      voiceId: "v_default_you",
      taskId: "t_sushi",
      status: "completed",
      costCents: 12,
      transcript: [
        {
          id: "tr1",
          at: iso(85),
          speaker: "agent",
          source: "Hi, I'd like to book a table for two at 7pm this Friday, please.",
          sourceLang: "en",
          translated:
            "こんにちは、今週金曜日の午後7時に2名で席を予約したいのですが。",
          targetLang: "ja",
        },
        {
          id: "tr2",
          at: iso(85),
          speaker: "peer",
          source: "かしこまりました。お名前をお伺いできますか？",
          sourceLang: "ja",
          translated: "Of course. May I have your name, please?",
          targetLang: "en",
        },
        {
          id: "tr3",
          at: iso(84),
          speaker: "agent",
          source: "It's under Sam. Also — one note — no shellfish, please.",
          sourceLang: "en",
          translated: "サムでお願いします。甲殻類アレルギーがありますのでご配慮ください。",
          targetLang: "ja",
        },
        {
          id: "tr4",
          at: iso(84),
          speaker: "peer",
          source: "承知しました。ご予約を確定いたしました。",
          sourceLang: "ja",
          translated: "Understood. Your reservation is confirmed.",
          targetLang: "en",
        },
      ],
    },
  ];

  return {
    calls,
    tasks,
    agents,
    voices,
    hotline: "+1 888 886 2968",
  };
}

function loadFromDisk(): DB {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const fresh = seed();
      persist(fresh);
      return fresh;
    }
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as DB;
    return parsed;
  } catch (err) {
    console.warn("[tuwa] failed to load store, reseeding:", err);
    const fresh = seed();
    try {
      persist(fresh);
    } catch {
      /* ignore — read-only fs */
    }
    return fresh;
  }
}

function persist(db: DB): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  } catch (err) {
    console.warn("[tuwa] failed to persist store:", err);
  }
}

// Cache the parsed store on globalThis so HMR reloads don't lose in-memory
// state between module evaluations.
type GlobalWithStore = typeof globalThis & { __tuwa_store__?: DB };
const g = globalThis as GlobalWithStore;
const store: DB = g.__tuwa_store__ ?? (g.__tuwa_store__ = loadFromDisk());

export function getStore(): DB {
  return store;
}

export function save(): void {
  persist(store);
}

export function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function addCall(call: Call): Call {
  store.calls.unshift(call);
  save();
  return call;
}

export function updateCall(
  id: string,
  mutator: (c: Call) => Call,
): Call | undefined {
  const idx = store.calls.findIndex((c) => c.id === id);
  if (idx === -1) return undefined;
  store.calls[idx] = mutator(store.calls[idx]);
  save();
  return store.calls[idx];
}

export function addTask(task: OutboundTask): OutboundTask {
  store.tasks.unshift(task);
  save();
  return task;
}

export function updateTask(
  id: string,
  mutator: (t: OutboundTask) => OutboundTask,
): OutboundTask | undefined {
  const idx = store.tasks.findIndex((t) => t.id === id);
  if (idx === -1) return undefined;
  store.tasks[idx] = mutator(store.tasks[idx]);
  save();
  return store.tasks[idx];
}

export function addAgent(agent: ExternalAgent): ExternalAgent {
  store.agents.unshift(agent);
  save();
  return agent;
}

export function getAgent(id: string): ExternalAgent | undefined {
  return store.agents.find((a) => a.id === id);
}

export function updateVoice(
  id: string,
  mutator: (v: VoicePreset) => VoicePreset,
): VoicePreset | undefined {
  const idx = store.voices.findIndex((v) => v.id === id);
  if (idx === -1) return undefined;
  store.voices[idx] = mutator(store.voices[idx]);
  save();
  return store.voices[idx];
}

export function getVoice(id: string): VoicePreset | undefined {
  return store.voices.find((v) => v.id === id);
}
