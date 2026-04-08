import Link from "next/link";
import { getStore } from "@/lib/store";
import { findLanguage } from "@/lib/languages";
import { formatRelative } from "@/lib/format";
import { TaskComposer } from "./TaskComposer";

export const metadata = {
  title: "Outbound agent — tuwa",
};

export default function TasksPage() {
  const { tasks, voices } = getStore();

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-accent">
            founder’s favorite
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
            Outbound call agent
          </h1>
          <p className="mt-3 text-ink-500">
            Tell tuwa what to do. It dials the number at the time you want,
            explains the situation, achieves the goal, and returns a
            translated transcript.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <TaskComposer voices={voices} />

        <aside className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
          <h3 className="font-display text-lg font-semibold">Your tasks</h3>
          <ul className="mt-5 space-y-4">
            {tasks.map((t) => {
              const peer = findLanguage(t.peerLang);
              return (
                <li
                  key={t.id}
                  className="rounded-2xl border border-ink-100 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium text-ink-900">
                      {t.title}
                    </div>
                    <StatusPill status={t.status} />
                  </div>
                  <div className="mt-1 font-mono text-xs text-ink-400">
                    {t.peerNumber} · {peer?.flag} {peer?.native}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-ink-500">
                    {t.instructions}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-ink-400">
                      {formatRelative(t.createdAt)}
                    </span>
                    {t.callId && (
                      <Link
                        href={`/calls?focus=${t.callId}`}
                        className="text-xs font-medium text-accent hover:underline"
                      >
                        view transcript →
                      </Link>
                    )}
                  </div>
                  {t.result && (
                    <div className="mt-3 rounded-xl bg-green-50 p-3 text-xs text-green-700">
                      <span className="font-medium">Result:</span> {t.result}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      <section className="mt-16 rounded-3xl bg-ink-900 p-10 text-white">
        <h3 className="font-display text-2xl font-semibold">
          What can you ask tuwa to do?
        </h3>
        <ul className="mt-6 grid gap-4 text-sm text-ink-200 md:grid-cols-3">
          {[
            "Book a restaurant table for a specific time — with dietary notes.",
            "Reschedule a doctor’s appointment when you’re abroad.",
            "Negotiate a hotel late check-out in the hotel’s native language.",
            "Call a courier, get a delivery window, reschedule if needed.",
            "Dial a foreign government helpline and translate the reply.",
            "Talk to grandma in her village — in her dialect.",
          ].map((x) => (
            <li key={x} className="rounded-2xl bg-ink-800/60 p-4">
              {x}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function StatusPill({
  status,
}: {
  status: "scheduled" | "dialing" | "completed" | "failed";
}) {
  const styles = {
    scheduled: "bg-blue-50 text-blue-700",
    dialing: "bg-yellow-50 text-yellow-700",
    completed: "bg-green-50 text-green-700",
    failed: "bg-red-50 text-red-700",
  }[status];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${styles}`}
    >
      {status}
    </span>
  );
}
