"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LanguagePicker } from "@/components/LanguagePicker";
import type { VoicePreset } from "@/lib/store";

const EXAMPLES = [
  {
    title: "Book a table",
    instructions:
      "Call Sushi Yasuda and reserve a table for 2 at 7pm this Friday. Prefer the sushi bar if possible. Confirm dietary note: no shellfish.",
    number: "+1 212 972 1001",
    peerLang: "ja",
  },
  {
    title: "Reschedule an appointment",
    instructions:
      "Call Dr. Lim's clinic and reschedule my appointment from Tuesday morning to any afternoon slot next week.",
    number: "+65 6100 2233",
    peerLang: "zh",
  },
  {
    title: "Late check-out",
    instructions:
      "Call the hotel and politely ask for a 2pm late check-out tomorrow. Mention I am a returning guest.",
    number: "+33 1 44 58 10 10",
    peerLang: "fr",
  },
];

export function TaskComposer({ voices }: { voices: VoicePreset[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("Reserve 7pm table at Sushi Yasuda");
  const [instructions, setInstructions] = useState(EXAMPLES[0].instructions);
  const [number, setNumber] = useState(EXAMPLES[0].number);
  const [peerLang, setPeerLang] = useState(EXAMPLES[0].peerLang);
  const [yourLang, setYourLang] = useState("en");
  const [voiceId, setVoiceId] = useState(
    voices.find((v) => v.isDefault)?.id ?? voices[0]?.id ?? "",
  );
  const [when, setWhen] = useState<"now" | "later">("now");
  const [whenIso, setWhenIso] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    return d.toISOString().slice(0, 16);
  });
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        instructions,
        peerNumber: number,
        peerLang,
        yourLang,
        voiceId,
        scheduledAt: when === "now" ? new Date().toISOString() : new Date(whenIso).toISOString(),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl border border-ink-100 bg-white p-8 shadow-card"
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.title}
            type="button"
            onClick={() => {
              setTitle(ex.title);
              setInstructions(ex.instructions);
              setNumber(ex.number);
              setPeerLang(ex.peerLang);
            }}
            className="rounded-full border border-ink-200 px-3 py-1.5 text-xs text-ink-600 transition hover:border-ink-900 hover:text-ink-900"
          >
            {ex.title}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="text-xs uppercase tracking-wider text-ink-400">
          Task title
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink-900"
        />
      </label>

      <label className="mt-5 block">
        <span className="text-xs uppercase tracking-wider text-ink-400">
          Instructions for the agent
        </span>
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          rows={5}
          className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm leading-relaxed outline-none focus:border-ink-900"
        />
      </label>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-ink-400">
            Number to call
          </span>
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 font-mono text-sm outline-none focus:border-ink-900"
          />
        </label>
        <label className="block">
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
                {v.label} · {v.quality}%
              </option>
            ))}
          </select>
        </label>
        <LanguagePicker
          value={yourLang}
          onChange={setYourLang}
          label="You think in"
        />
        <LanguagePicker
          value={peerLang}
          onChange={setPeerLang}
          label="Agent will speak in"
        />
      </div>

      <div className="mt-5">
        <span className="text-xs uppercase tracking-wider text-ink-400">
          When to call
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setWhen("now")}
            className={`rounded-full px-4 py-2 text-xs font-medium ${
              when === "now"
                ? "bg-ink-900 text-white"
                : "border border-ink-200 text-ink-600"
            }`}
          >
            Now
          </button>
          <button
            type="button"
            onClick={() => setWhen("later")}
            className={`rounded-full px-4 py-2 text-xs font-medium ${
              when === "later"
                ? "bg-ink-900 text-white"
                : "border border-ink-200 text-ink-600"
            }`}
          >
            Schedule
          </button>
          {when === "later" && (
            <input
              type="datetime-local"
              value={whenIso}
              onChange={(e) => setWhenIso(e.target.value)}
              className="rounded-xl border border-ink-200 px-3 py-1.5 text-xs"
            />
          )}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <p className="text-xs text-ink-400">
          tuwa will record and translate the entire call for you.
        </p>
        <button
          disabled={submitting}
          type="submit"
          className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent/90 disabled:opacity-60"
        >
          {submitting ? "Queuing…" : "Queue the call →"}
        </button>
      </div>
    </form>
  );
}
