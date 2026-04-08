import Link from "next/link";

export const metadata = {
  title: "Pricing — tuwa",
};

const TIERS = [
  {
    name: "Free",
    price: "$0",
    period: "per month",
    tag: "just try it",
    features: [
      "20 minutes / month of tuwa-bridged calls",
      "1 voice clone (starts at ~70% quality)",
      "Real-time translation across all 112 languages",
      "Full transcripts with dual-language view",
    ],
    cta: "Get started",
    href: "/dial",
    featured: false,
  },
  {
    name: "Traveler",
    price: "$12",
    period: "per month",
    tag: "most popular",
    features: [
      "300 minutes / month of bridged calls",
      "3 voice clones",
      "Outbound call agent — up to 20 tasks / month",
      "Transfer hotline access from any phone",
      "Priority routing for international legs",
    ],
    cta: "Choose Traveler",
    href: "/dial",
    featured: true,
  },
  {
    name: "Agent pro",
    price: "$39",
    period: "per month",
    tag: "for builders",
    features: [
      "Everything in Traveler",
      "Unlimited outbound tasks",
      "Connect your own agents (openclaw, claude code, codex, custom)",
      "Dedicated inbound number per agent",
      "Webhook + SSE streaming API",
    ],
    cta: "Build with tuwa",
    href: "/agents",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-5xl font-semibold tracking-tight">
          Simple to use. Simple to pay.
        </h1>
        <p className="mt-4 text-lg text-ink-500">
          Free monthly quota, fixed plans, and overage billed by the minute.
          No per-country surprise fees.
        </p>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-3">
        {TIERS.map((t) => (
          <div
            key={t.name}
            className={`rounded-3xl border p-8 ${
              t.featured
                ? "border-ink-900 bg-ink-900 text-white shadow-card"
                : "border-ink-100 bg-white text-ink-900 shadow-card"
            }`}
          >
            <div className="flex items-start justify-between">
              <h3 className="font-display text-xl font-semibold">{t.name}</h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                  t.featured
                    ? "bg-accent text-white"
                    : "bg-ink-50 text-ink-500"
                }`}
              >
                {t.tag}
              </span>
            </div>
            <div className="mt-6 flex items-baseline gap-2">
              <div className="font-display text-4xl font-semibold">
                {t.price}
              </div>
              <div
                className={`text-sm ${
                  t.featured ? "text-ink-300" : "text-ink-400"
                }`}
              >
                {t.period}
              </div>
            </div>
            <ul className="mt-6 space-y-3 text-sm">
              {t.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span
                    className={
                      t.featured ? "text-accent" : "text-accent"
                    }
                  >
                    ✓
                  </span>
                  <span
                    className={t.featured ? "text-ink-100" : "text-ink-600"}
                  >
                    {f}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href={t.href}
              className={`mt-8 block rounded-full py-3 text-center text-sm font-semibold transition ${
                t.featured
                  ? "bg-accent text-white hover:bg-accent/90"
                  : "bg-ink-900 text-white hover:bg-ink-800"
              }`}
            >
              {t.cta}
            </Link>
          </div>
        ))}
      </div>

      <section className="mt-20 rounded-3xl border border-ink-100 bg-white p-10 shadow-card">
        <h3 className="font-display text-2xl font-semibold">
          Pay-as-you-go rates
        </h3>
        <p className="mt-2 text-sm text-ink-500">
          Once you exceed your plan’s included minutes, extra usage is billed
          at these flat rates. No carrier markups.
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-ink-50 text-left text-xs uppercase tracking-wider text-ink-400">
                <th className="px-5 py-3">Region</th>
                <th className="px-5 py-3">Bridged call</th>
                <th className="px-5 py-3">Outbound task</th>
                <th className="px-5 py-3">Voice clone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {[
                ["North America", "$0.06 / min", "$0.40 / call", "included"],
                ["Europe", "$0.09 / min", "$0.50 / call", "included"],
                ["Asia & Oceania", "$0.09 / min", "$0.50 / call", "included"],
                ["Rest of world", "$0.12 / min", "$0.60 / call", "included"],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((c, i) => (
                    <td
                      key={i}
                      className={`px-5 py-4 ${
                        i === 0 ? "font-medium text-ink-900" : "text-ink-600"
                      }`}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
