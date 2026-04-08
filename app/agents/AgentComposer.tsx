"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ExternalAgent, VoicePreset } from "@/lib/store";

const PROVIDERS: {
  id: ExternalAgent["provider"];
  label: string;
  endpoint: string;
  hint: string;
}[] = [
  {
    id: "openclaw",
    label: "openclaw",
    endpoint: "https://api.openclaw.example/v1/agent",
    hint: "Give your openclaw research agent a phone number.",
  },
  {
    id: "claude-code",
    label: "claude code",
    endpoint: "https://api.anthropic.com/v1/agent",
    hint: "An always-dialable engineer teammate.",
  },
  {
    id: "codex",
    label: "codex",
    endpoint: "https://api.openai.example/v1/codex/agent",
    hint: "Let codex pair with you over a phone call.",
  },
  {
    id: "custom",
    label: "custom endpoint",
    endpoint: "https://your-agent.example/tuwa",
    hint: "Any HTTP webhook that speaks the tuwa agent protocol.",
  },
];

export function AgentComposer({ voices }: { voices: VoicePreset[] }) {
  const router = useRouter();
  const [provider, setProvider] = useState<ExternalAgent["provider"]>("openclaw");
  const [name, setName] = useState("openclaw research bot");
  const [endpoint, setEndpoint] = useState(PROVIDERS[0].endpoint);
  const [allowInbound, setAllowInbound] = useState(true);
  const [allowOutbound, setAllowOutbound] = useState(true);
  const [voiceId, setVoiceId] = useState(voices[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);

  function pickProvider(id: ExternalAgent["provider"]) {
    const p = PROVIDERS.find((x) => x.id === id)!;
    setProvider(id);
    setEndpoint(p.endpoint);
    setName(`${p.label} agent`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        provider,
        name,
        endpoint,
        allowInbound,
        allowOutbound,
        voiceId,
      }),
    });
    setSubmitting(false);
    if (res.ok) router.refresh();
  }

  const hint = PROVIDERS.find((x) => x.id === provider)?.hint;

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl border border-ink-100 bg-white p-8 shadow-card"
    >
      <span className="text-xs uppercase tracking-wider text-ink-400">
        Provider
      </span>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => pickProvider(p.id)}
            className={`rounded-2xl border px-4 py-3 text-left transition ${
              provider === p.id
                ? "border-ink-900 bg-ink-50"
                : "border-ink-200 bg-white hover:border-ink-300"
            }`}
          >
            <div className="text-sm font-medium">{p.label}</div>
            <div className="mt-0.5 font-mono text-[11px] text-ink-400">
              {p.endpoint.replace(/^https?:\/\//, "")}
            </div>
          </button>
        ))}
      </div>
      {hint && <p className="mt-2 text-xs text-ink-500">{hint}</p>}

      <label className="mt-6 block">
        <span className="text-xs uppercase tracking-wider text-ink-400">
          Agent display name
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink-900"
        />
      </label>

      <label className="mt-5 block">
        <span className="text-xs uppercase tracking-wider text-ink-400">
          Endpoint
        </span>
        <input
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 font-mono text-sm outline-none focus:border-ink-900"
        />
      </label>

      <label className="mt-5 block">
        <span className="text-xs uppercase tracking-wider text-ink-400">
          Voice
        </span>
        <select
          value={voiceId}
          onChange={(e) => setVoiceId(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink-900"
        >
          {voices.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-6 flex flex-wrap gap-4">
        <Toggle
          checked={allowInbound}
          onChange={setAllowInbound}
          label="Inbound calls"
        />
        <Toggle
          checked={allowOutbound}
          onChange={setAllowOutbound}
          label="Outbound calls"
        />
      </div>

      <div className="mt-8 flex justify-end">
        <button
          disabled={submitting}
          className="rounded-full bg-ink-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink-800 disabled:opacity-60"
        >
          {submitting ? "Connecting…" : "Connect agent →"}
        </button>
      </div>
    </form>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
        checked
          ? "border-ink-900 bg-ink-900 text-white"
          : "border-ink-200 text-ink-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          checked ? "bg-accent" : "bg-ink-300"
        }`}
      />
      {label}
    </button>
  );
}
