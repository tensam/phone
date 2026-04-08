import Link from "next/link";
import { Logo } from "./Nav";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-ink-100/80 bg-white/40">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-6 py-14 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2">
            <Logo size={20} />
            <span className="font-display text-base font-semibold">tuwa</span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-ink-500">
            An AI phone network connecting people who speak different
            languages — and the agents on the internet.
          </p>
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-ink-400">
            vibe product #13
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
            Product
          </h4>
          <ul className="space-y-2 text-sm text-ink-600">
            <li><Link href="/dial">Web dialer</Link></li>
            <li><Link href="/tasks">Outbound agent</Link></li>
            <li><Link href="/agents">Connect an agent</Link></li>
            <li><Link href="/voice">Voice cloning</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
            Network
          </h4>
          <ul className="space-y-2 text-sm text-ink-600">
            <li><Link href="/hotline">Transfer hotline</Link></li>
            <li><Link href="/calls">Call history</Link></li>
            <li><Link href="/pricing">Pricing</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
            About
          </h4>
          <p className="text-sm text-ink-600">
            Named after the Japanese word 通話 (tsūwa) — “a phone call.”
          </p>
        </div>
      </div>
      <div className="border-t border-ink-100/80 px-6 py-4">
        <p className="mx-auto max-w-6xl text-xs text-ink-400">
          © {new Date().getFullYear()} tuwa. A demo, not a carrier. Do not
          dial real numbers.
        </p>
      </div>
    </footer>
  );
}
