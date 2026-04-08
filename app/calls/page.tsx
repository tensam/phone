import { getStore } from "@/lib/store";
import { findLanguage } from "@/lib/languages";
import { formatCents, formatDuration, formatRelative, formatTime } from "@/lib/format";

export const metadata = {
  title: "Calls — tuwa",
};

type PageProps = {
  searchParams?: { focus?: string };
};

export default function CallsPage({ searchParams }: PageProps) {
  const { calls } = getStore();
  const focusId = searchParams?.focus;
  const focused =
    calls.find((c) => c.id === focusId) ?? calls[0];

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-10 max-w-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Calls
        </h1>
        <p className="mt-3 text-ink-500">
          Every call is transcribed and translated, turn by turn. Click one to
          see both sides of the conversation.
        </p>
      </div>

      {calls.length === 0 && (
        <div className="rounded-3xl border border-dashed border-ink-200 p-16 text-center text-ink-400">
          No calls yet. Head to the <a className="underline" href="/dial">dialer</a>.
        </div>
      )}

      {calls.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <aside>
            <ul className="space-y-2">
              {calls.map((c) => {
                const peer = findLanguage(c.peerLang);
                const you = findLanguage(c.yourLang);
                const active = focused?.id === c.id;
                return (
                  <li key={c.id}>
                    <a
                      href={`/calls?focus=${c.id}`}
                      className={`block rounded-2xl border p-4 transition ${
                        active
                          ? "border-ink-900 bg-white shadow-card"
                          : "border-ink-100 bg-white/70 hover:border-ink-300"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="text-sm font-medium text-ink-900">
                          {c.peerName ?? c.peerNumber}
                        </div>
                        <DirBadge dir={c.direction} />
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-ink-400">
                        {c.peerNumber}
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-500">
                        <span>
                          {you?.flag} {you?.native}
                        </span>
                        <span>⇄</span>
                        <span>
                          {peer?.flag} {peer?.native}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400">
                        <span>{formatRelative(c.startedAt)}</span>
                        <span>{formatDuration(c.durationSeconds)}</span>
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          </aside>

          {focused && (
            <section className="rounded-3xl border border-ink-100 bg-white p-8 shadow-card">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-100 pb-5">
                <div>
                  <div className="font-display text-2xl font-semibold">
                    {focused.peerName ?? "Unknown caller"}
                  </div>
                  <div className="mt-1 font-mono text-sm text-ink-500">
                    {focused.peerNumber}
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-right text-[11px] text-ink-500">
                  <dt className="text-ink-400">duration</dt>
                  <dd>{formatDuration(focused.durationSeconds)}</dd>
                  <dt className="text-ink-400">cost</dt>
                  <dd>{formatCents(focused.costCents)}</dd>
                  <dt className="text-ink-400">started</dt>
                  <dd>{formatTime(focused.startedAt)}</dd>
                  <dt className="text-ink-400">status</dt>
                  <dd className="capitalize">{focused.status}</dd>
                </dl>
              </header>

              <div className="mt-6 space-y-5">
                {focused.transcript.map((t) => {
                  const isYou = t.speaker === "you" || t.speaker === "agent";
                  const srcLang = findLanguage(t.sourceLang);
                  const tgtLang = findLanguage(t.targetLang);
                  return (
                    <div
                      key={t.id}
                      className={`flex flex-col ${
                        isYou ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-3 text-[15px] leading-snug ${
                          isYou
                            ? "rounded-br-sm bg-ink-900 text-white"
                            : "rounded-bl-sm bg-ink-50 text-ink-900"
                        }`}
                      >
                        <div className="text-[11px] uppercase tracking-wider opacity-60">
                          {t.speaker === "agent"
                            ? "agent"
                            : t.speaker === "you"
                            ? "you"
                            : "peer"}{" "}
                          · {srcLang?.flag} {srcLang?.native}
                        </div>
                        <div className="mt-1">{t.source}</div>
                      </div>
                      <div className="mt-1.5 max-w-[78%] rounded-2xl border border-dashed border-ink-200 px-4 py-2 text-sm text-ink-500">
                        <span className="mr-2 text-[10px] uppercase tracking-wider text-ink-400">
                          → {tgtLang?.flag} {tgtLang?.native}
                        </span>
                        {t.translated}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function DirBadge({ dir }: { dir: "outbound" | "inbound" | "bridge" }) {
  const label = { outbound: "out", inbound: "in", bridge: "bridge" }[dir];
  const color = {
    outbound: "bg-orange-50 text-orange-700",
    inbound: "bg-blue-50 text-blue-700",
    bridge: "bg-purple-50 text-purple-700",
  }[dir];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${color}`}
    >
      {label}
    </span>
  );
}
