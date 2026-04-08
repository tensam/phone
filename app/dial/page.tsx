import { Dialer } from "./Dialer";
import { getStore } from "@/lib/store";

export const metadata = {
  title: "Dial — tuwa",
};

export default function DialPage() {
  const { voices } = getStore();
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-10 max-w-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Web dialer
        </h1>
        <p className="mt-3 text-ink-500">
          Dial any number, pick your voice, and speak your native language.
          The other side hears theirs — in your voice — in real time.
        </p>
      </div>
      <Dialer voices={voices} />
    </div>
  );
}
