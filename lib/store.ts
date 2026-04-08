// In-memory demo store. Everything lives in module state: the Next dev server
// keeps one instance per process, which is fine for a prototype. Swap for
// Postgres / Redis when this graduates from a vibe-demo.

export type CallDirection = "outbound" | "inbound" | "bridge";

export type TranscriptTurn = {
  id: string;
  at: string;
  speaker: "you" | "peer" | "agent";
  source: string;
  sourceLang: string;
  translated: string;
  targetLang: string;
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
  /** Which voice preset was used for TTS on the user side. */
  voiceId: string;
  /** Linked outbound task, if any. */
  taskId?: string;
  /** Linked external agent, if any (openclaw, claude-code, etc). */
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
  /** Inbound phone number assigned to this agent on the tuwa network. */
  inboundNumber: string;
  allowOutbound: boolean;
  allowInbound: boolean;
  voiceId: string;
  createdAt: string;
};

export type VoicePreset = {
  id: string;
  label: string;
  language: string;
  sampleCount: number;
  /** Clone quality improves with each call, capped at 100. */
  quality: number;
  isDefault: boolean;
};

type DB = {
  calls: Call[];
  tasks: OutboundTask[];
  agents: ExternalAgent[];
  voices: VoicePreset[];
  hotline: string;
};

const globalKey = "__tuwa_store__" as const;

function seed(): DB {
  const now = new Date();
  const iso = (minAgo: number) =>
    new Date(now.getTime() - minAgo * 60_000).toISOString();

  const voices: VoicePreset[] = [
    {
      id: "v_default_you",
      label: "Your voice",
      language: "en",
      sampleCount: 14,
      quality: 72,
      isDefault: true,
    },
    {
      id: "v_warm_f",
      label: "Warm — Hana",
      language: "ja",
      sampleCount: 0,
      quality: 100,
      isDefault: false,
    },
    {
      id: "v_crisp_m",
      label: "Crisp — Mateo",
      language: "es",
      sampleCount: 0,
      quality: 100,
      isDefault: false,
    },
    {
      id: "v_calm_f",
      label: "Calm — Aaliyah",
      language: "ar",
      sampleCount: 0,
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
    {
      id: "t_clinic",
      createdAt: iso(20),
      title: "Schedule dermatology follow-up",
      instructions:
        "Call Dr. Lim's clinic, reschedule my existing appointment to any afternoon slot next week.",
      peerNumber: "+65 6100 2233",
      peerLang: "zh",
      yourLang: "en",
      scheduledAt: iso(-30),
      status: "scheduled",
      voiceId: "v_default_you",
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
    {
      id: "c_hotel_ma",
      direction: "bridge",
      peerNumber: "+212 5 24 38 80 00",
      peerName: "Riad Marrakech",
      yourLang: "en",
      peerLang: "ar",
      startedAt: iso(300),
      endedAt: iso(296),
      durationSeconds: 241,
      voiceId: "v_default_you",
      status: "completed",
      costCents: 28,
      transcript: [
        {
          id: "h1",
          at: iso(300),
          speaker: "you",
          source: "Hi, checking about my booking for next Tuesday.",
          sourceLang: "en",
          translated: "مرحبًا، أتصل للاستفسار عن حجزي ليوم الثلاثاء المقبل.",
          targetLang: "ar",
        },
        {
          id: "h2",
          at: iso(299),
          speaker: "peer",
          source: "أهلاً بك، الحجز مؤكد. هل تحتاج نقلًا من المطار؟",
          sourceLang: "ar",
          translated:
            "Welcome — your booking is confirmed. Do you need an airport pickup?",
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

// @ts-expect-error augmenting globalThis for hot-reload safety
const store: DB = globalThis[globalKey] ?? ((globalThis[globalKey] = seed()));

export function getStore(): DB {
  return store;
}

export function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function addCall(call: Call): Call {
  store.calls.unshift(call);
  return call;
}

export function addTask(task: OutboundTask): OutboundTask {
  store.tasks.unshift(task);
  return task;
}

export function addAgent(agent: ExternalAgent): ExternalAgent {
  store.agents.unshift(agent);
  return agent;
}

export function updateVoice(
  id: string,
  mutator: (v: VoicePreset) => VoicePreset,
): VoicePreset | undefined {
  const idx = store.voices.findIndex((v) => v.id === id);
  if (idx === -1) return undefined;
  store.voices[idx] = mutator(store.voices[idx]);
  return store.voices[idx];
}
