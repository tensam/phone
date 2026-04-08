import { getStore } from "@/lib/store";
import { AgentComposer } from "./AgentComposer";
import { formatRelative } from "@/lib/format";

export const metadata = {
  title: "Agents — tuwa",
};

export default function AgentsPage() {
  const { agents, voices } = getStore();

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-10 max-w-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Bring your agent onto the phone network
        </h1>
        <p className="mt-3 text-ink-500">
          Connect openclaw, codex, claude code, or any HTTP endpoint that
          implements the tuwa agent protocol. Give it an inbound number, let
          it call out, and tuwa handles voice, translation, and transcripts
          end-to-end.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <AgentComposer voices={voices} />

        <aside>
          <h3 className="font-display text-lg font-semibold">Connected</h3>
          <ul className="mt-5 space-y-4">
            {agents.map((a) => (
              <li
                key={a.id}
                className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-semibold">{a.name}</div>
                    <div className="mt-0.5 text-[11px] uppercase tracking-wider text-ink-400">
                      {a.provider}
                    </div>
                  </div>
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-green-700">
                    live
                  </span>
                </div>
                <dl className="mt-4 space-y-2 text-xs">
                  <Row k="inbound" v={a.inboundNumber} mono />
                  <Row k="endpoint" v={a.endpoint} mono />
                  <Row
                    k="direction"
                    v={[
                      a.allowInbound ? "inbound" : null,
                      a.allowOutbound ? "outbound" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                  <Row k="connected" v={formatRelative(a.createdAt)} />
                </dl>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <section className="mt-16 rounded-3xl border border-ink-100 bg-white p-10 shadow-card">
        <h3 className="font-display text-2xl font-semibold">
          The agent protocol
        </h3>
        <p className="mt-3 max-w-2xl text-sm text-ink-500">
          tuwa POSTs each turn to your endpoint with the caller’s translated
          transcript, and expects a JSON response with what to say back.
          Streaming is supported over SSE.
        </p>
        <pre className="mt-6 overflow-x-auto rounded-2xl bg-ink-900 p-6 font-mono text-xs leading-relaxed text-ink-100">
{`POST https://your-agent.example/tuwa
Content-Type: application/json

{
  "call_id": "c_xxxxx",
  "turn": 3,
  "caller_lang": "ja",
  "turn_text_original": "今週金曜日の7時に予約したいのですが",
  "turn_text_en": "I'd like to book a reservation for 7pm this Friday",
  "history": [ /* ... prior turns ... */ ]
}

→ 200 OK
{
  "reply_lang": "en",
  "reply_text": "Sure, for how many people?",
  "end_call": false
}`}
        </pre>
      </section>
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="uppercase tracking-wider text-ink-400">{k}</dt>
      <dd className={`truncate text-ink-700 ${mono ? "font-mono" : ""}`}>
        {v}
      </dd>
    </div>
  );
}
