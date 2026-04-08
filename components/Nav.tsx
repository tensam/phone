import Link from "next/link";

const LINKS: { href: string; label: string }[] = [
  { href: "/dial", label: "Dial" },
  { href: "/tasks", label: "Outbound agent" },
  { href: "/agents", label: "Agents" },
  { href: "/calls", label: "Calls" },
  { href: "/voice", label: "Voice" },
  { href: "/pricing", label: "Pricing" },
];

export function Nav() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-ink-100/80 bg-[#fafaf9]/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <Logo />
          <span className="font-display text-lg font-semibold tracking-tight">
            tuwa
          </span>
          <span className="rounded-full bg-ink-100 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-500">
            beta
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-ink-500 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="transition hover:text-ink-900"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/dial"
          className="rounded-full bg-ink-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-800"
        >
          Start a call
        </Link>
      </div>
    </header>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <circle cx="16" cy="16" r="15" stroke="#0f0f0e" strokeWidth="1.5" />
      <path
        d="M10 12.5C10 11.1 11.1 10 12.5 10h1.2c.6 0 1.1.4 1.3 1l.9 3a1.4 1.4 0 0 1-.4 1.4l-1 .9a10 10 0 0 0 4.3 4.3l.9-1a1.4 1.4 0 0 1 1.4-.4l3 .9c.6.2 1 .7 1 1.3v1.2c0 1.4-1.1 2.5-2.5 2.5C15.3 25 7 16.7 7 12.5"
        stroke="#ff5a1f"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
