import Link from "next/link";
import { LANGUAGES, TOTAL_LANGUAGES_SUPPORTED } from "@/lib/languages";
import { getStore } from "@/lib/store";

export default function HomePage() {
  const { hotline } = getStore();

  return (
    <div className="mx-auto max-w-6xl px-6">
      <Hero hotline={hotline} />
      <LanguageMarquee />
      <HowItWorks />
      <FavoriteFeature />
      <AgentBridge />
      <ClosingNote />
    </div>
  );
}

function Hero({ hotline }: { hotline: string }) {
  return (
    <section className="relative grain pt-20 pb-24">
      <div className="max-w-4xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
          vibe product #13 — now live
        </p>
        <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-ink-900 md:text-7xl">
          Call anyone in the world.
          <br />
          <span className="text-accent">In your own language.</span>
        </h1>
        <p className="mt-7 max-w-2xl text-lg leading-relaxed text-ink-600">
          tuwa is an AI phone network. Speak your native language — the other
          side hears theirs, in your own voice. Compatible with any phone.
          Landlines, mobiles, anywhere in the world. No app required on the
          other end.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            href="/dial"
            className="rounded-full bg-ink-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-ink-800"
          >
            Open the web dialer →
          </Link>
          <Link
            href="/hotline"
            className="rounded-full border border-ink-200 bg-white px-6 py-3 text-sm font-medium text-ink-900 transition hover:border-ink-900"
          >
            Or dial the hotline:{" "}
            <span className="font-mono">{hotline}</span>
          </Link>
        </div>
        <div className="mt-14 grid grid-cols-2 gap-8 max-w-2xl md:grid-cols-4">
          <Stat value={`${TOTAL_LANGUAGES_SUPPORTED}+`} label="languages" />
          <Stat value="<400ms" label="translation latency" />
          <Stat value="any phone" label="no app required" />
          <Stat value="your voice" label="voice-cloned TTS" />
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-display text-2xl font-semibold text-ink-900">
        {value}
      </div>
      <div className="mt-1 text-xs uppercase tracking-wider text-ink-400">
        {label}
      </div>
    </div>
  );
}

function LanguageMarquee() {
  return (
    <section className="mb-20 rounded-3xl border border-ink-100 bg-white/60 p-8 shadow-card">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold">
            用你的母语 · 给任何人打电话
          </h3>
          <p className="mt-1 text-sm text-ink-500">
            Real-time translation across 112 languages — switch mid-sentence.
          </p>
        </div>
        <Link
          href="/dial"
          className="text-sm font-medium text-accent hover:underline"
        >
          Try it →
        </Link>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {LANGUAGES.map((lang) => (
          <span
            key={lang.code}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink-100 bg-ink-50/50 px-3 py-1.5 text-xs text-ink-600"
          >
            <span>{lang.flag}</span>
            <span>{lang.native}</span>
          </span>
        ))}
        <span className="inline-flex items-center rounded-full border border-dashed border-ink-200 px-3 py-1.5 text-xs text-ink-400">
          + {TOTAL_LANGUAGES_SUPPORTED - LANGUAGES.length} more
        </span>
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Open tuwa — or dial the hotline",
    body:
      "Use the web dialer at any time, or call our free transfer hotline from any phone. Tell tuwa the number you want to reach.",
  },
  {
    n: "02",
    title: "Speak your native language",
    body:
      "tuwa bridges the call with real-time voice translation. The other side hears their native language in your cloned voice, and you hear theirs in yours.",
  },
  {
    n: "03",
    title: "Every call makes your voice more you",
    body:
      "Our voice model adapts after each call. Your AI voice starts close, and becomes indistinguishable over time.",
  },
  {
    n: "04",
    title: "Transcripts, translated, searchable",
    body:
      "Every conversation is recorded and translated turn-by-turn, so you can come back, search, and share later.",
  },
];

function HowItWorks() {
  return (
    <section className="mb-24">
      <h2 className="font-display text-3xl font-semibold tracking-tight">
        How it works
      </h2>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {STEPS.map((s) => (
          <div
            key={s.n}
            className="rounded-3xl border border-ink-100 bg-white p-7 shadow-card"
          >
            <div className="font-mono text-xs text-accent">{s.n}</div>
            <h3 className="mt-3 font-display text-xl font-semibold text-ink-900">
              {s.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-500">
              {s.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FavoriteFeature() {
  return (
    <section className="mb-24 overflow-hidden rounded-3xl bg-ink-900 text-white">
      <div className="grid gap-10 p-10 md:grid-cols-2 md:p-14">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-accent">
            founder’s favorite
          </p>
          <h2 className="mt-4 font-display text-3xl font-semibold md:text-4xl">
            The outbound call agent.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-ink-200">
            Just tell tuwa what needs to happen. “Book a table for two at Sushi
            Yasuda this Friday at 7pm. No shellfish.” tuwa dials the number at
            the time you want, explains the situation, achieves the goal, and
            returns a full translated transcript.
          </p>
          <Link
            href="/tasks"
            className="mt-8 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:bg-accent/90"
          >
            Give tuwa a task →
          </Link>
        </div>
        <div className="relative rounded-2xl border border-ink-700 bg-ink-800 p-6 font-mono text-[13px] leading-relaxed text-ink-100">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-300" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
            <span className="ml-3 text-xs text-ink-400">
              task — sushi yasuda, 7pm
            </span>
          </div>
          <div className="mt-5 space-y-3">
            <div>
              <span className="text-accent">→ tuwa</span>:{" "}
              こんにちは、今週金曜日の午後7時に2名で席を予約したいのですが。
            </div>
            <div>
              <span className="text-ink-400">← store</span>:
              かしこまりました。お名前をお伺いできますか？
            </div>
            <div>
              <span className="text-accent">→ tuwa</span>:
              サムでお願いします。甲殻類アレルギーがあります。
            </div>
            <div>
              <span className="text-ink-400">← store</span>:
              承知しました。ご予約を確定いたしました。
            </div>
            <div className="pt-4 text-green-300">
              ✓ completed · 1m 52s · $0.12
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AgentBridge() {
  return (
    <section className="mb-24">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            Connect your agent to the phone network.
          </h2>
          <p className="mt-3 max-w-2xl text-ink-500">
            Bring your own agent — openclaw, codex, claude code, or any HTTP
            endpoint. Give it an inbound number, let it make outbound calls.
            tuwa handles the voice, the translation, and the transcripts.
          </p>
        </div>
        <Link
          href="/agents"
          className="hidden text-sm font-medium text-accent hover:underline md:inline"
        >
          Bridge an agent →
        </Link>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          {
            name: "openclaw",
            desc: "Research agent that can pick up the phone.",
          },
          {
            name: "claude code",
            desc: "Your engineer on-call, dialable from any device.",
          },
          {
            name: "custom endpoint",
            desc: "Any HTTP webhook implementing the tuwa agent protocol.",
          },
        ].map((a) => (
          <div
            key={a.name}
            className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card"
          >
            <div className="font-display text-lg font-semibold">{a.name}</div>
            <p className="mt-2 text-sm text-ink-500">{a.desc}</p>
            <Link
              href="/agents"
              className="mt-5 inline-block text-xs font-medium uppercase tracking-wider text-accent"
            >
              connect →
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

function ClosingNote() {
  return (
    <section className="mb-28 max-w-3xl">
      <h2 className="font-display text-2xl font-semibold tracking-tight">
        Why the name?
      </h2>
      <p className="mt-5 text-base leading-relaxed text-ink-600">
        tuwa takes its name from the Japanese word 通話 <em>(tsūwa)</em> —
        literally “a phone call.” We started building this as a restaurant
        reservation helper for ourselves, and slowly realized how many people
        still can’t feel the change AI brings to the world. The phone is the
        simplest, most natural way to reach them. We hope tuwa helps the folks
        in remote places, in countries with low foreign-language literacy, and
        everyone in between, feel a little closer to everyone else.
      </p>
    </section>
  );
}
