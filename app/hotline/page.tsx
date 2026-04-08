import Link from "next/link";
import { getStore } from "@/lib/store";
import { LANGUAGES } from "@/lib/languages";

export const metadata = {
  title: "Transfer hotline — tuwa",
};

export default function HotlinePage() {
  const { hotline } = getStore();
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">
        no app required
      </p>
      <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
        The tuwa transfer hotline
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-500">
        You don’t even need the tuwa app. Dial the hotline from any phone — a
        landline, a flip phone, a payphone, anywhere in the world — tell
        tuwa the number you want to reach, and speak your native language.
        The other side hears theirs.
      </p>

      <div className="mt-10 flex flex-wrap items-center gap-6 rounded-3xl border border-ink-100 bg-white p-8 shadow-card">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent/10 text-4xl">
          ☎
        </div>
        <div className="flex-1">
          <div className="text-xs uppercase tracking-wider text-ink-400">
            toll-free
          </div>
          <div className="mt-1 font-display text-4xl font-semibold">
            {hotline}
          </div>
          <div className="mt-1 text-sm text-ink-500">
            Say: “Call <span className="font-mono">+81 3 1234 5678</span>, I
            speak English.” That’s it.
          </div>
        </div>
        <Link
          href="/dial"
          className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-ink-800"
        >
          Or use the web dialer →
        </Link>
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold">
          Works from any phone, to any phone
        </h2>
        <ul className="mt-5 grid gap-3 text-sm text-ink-600 md:grid-cols-2">
          <li className="rounded-2xl border border-ink-100 bg-white p-4">
            📞 Landline in rural Kenya → mobile in Tokyo.
          </li>
          <li className="rounded-2xl border border-ink-100 bg-white p-4">
            📱 Cell phone in Jakarta → call center in Berlin.
          </li>
          <li className="rounded-2xl border border-ink-100 bg-white p-4">
            ☎ Payphone in Lima → grandma in Quanzhou.
          </li>
          <li className="rounded-2xl border border-ink-100 bg-white p-4">
            🛰 Satellite phone in the Pacific → hospital in Cairo.
          </li>
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold">
          Speak any of these
        </h2>
        <p className="mt-2 text-sm text-ink-500">
          Just say the name of your language when the hotline answers.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <span
              key={l.code}
              className="inline-flex items-center gap-1 rounded-full border border-ink-100 bg-white px-3 py-1.5 text-xs text-ink-600"
            >
              <span>{l.flag}</span>
              <span>{l.native}</span>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
