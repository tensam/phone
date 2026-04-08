import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-32 text-center">
      <div className="font-mono text-xs uppercase tracking-widest text-accent">
        404 · disconnected
      </div>
      <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
        We couldn&apos;t patch that call through.
      </h1>
      <p className="mt-5 text-ink-500">
        The page you dialed doesn&apos;t exist. Try the web dialer, or head back
        home.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/"
          className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-medium text-white"
        >
          ← Back home
        </Link>
        <Link
          href="/dial"
          className="rounded-full border border-ink-200 bg-white px-5 py-2.5 text-sm font-medium text-ink-900"
        >
          Open the dialer
        </Link>
      </div>
    </div>
  );
}
