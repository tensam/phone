import { getStore } from "@/lib/store";
import { VoicePanel } from "./VoicePanel";

export const metadata = {
  title: "Voice — tuwa",
};

export default function VoicePage() {
  const { voices } = getStore();
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-10 max-w-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Your voice, learned from your calls
        </h1>
        <p className="mt-3 text-ink-500">
          Every call you make makes your AI voice sound a little more like
          you. You can also pick from tuwa’s curated presets, or clone a new
          voice from a short sample.
        </p>
      </div>

      <VoicePanel voices={voices} />

      <section className="mt-16 rounded-3xl border border-ink-100 bg-white p-8 shadow-card">
        <h3 className="font-display text-lg font-semibold">
          How cloning works
        </h3>
        <ol className="mt-5 space-y-4 text-sm text-ink-600">
          <li>
            <span className="font-medium text-ink-900">1. Bootstrap.</span>{" "}
            Record a 30-second sample, or let tuwa build an initial voice from
            your first call.
          </li>
          <li>
            <span className="font-medium text-ink-900">2. Adapt.</span> After
            every call, tuwa incrementally fine-tunes your voice model with
            the new audio. Clone quality asymptotes toward 100%.
          </li>
          <li>
            <span className="font-medium text-ink-900">3. Lock.</span> You can
            freeze your voice at any time. A frozen voice never learns from
            new calls.
          </li>
        </ol>
      </section>
    </div>
  );
}
