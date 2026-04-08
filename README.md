# tuwa

> An AI phone network connecting people who speak different languages and the
> agents on the internet.

tuwa (named after the Japanese word 通話 _tsūwa_, "a phone call") is a web
prototype of an AI-powered telephone service. It lets anyone call anyone,
anywhere in the world, in their own native language — the other side hears
their own language in your cloned voice, and vice versa. It also exposes an
outbound-call agent ("book me a table, please"), and can bridge external AI
agents (openclaw, claude code, codex, or any HTTP endpoint) onto the
voice network.

This repo is a Next.js 14 app with an in-memory demo backend, built as a
faithful reference implementation of the product described in the original
tuwa.ai announcement.

## Features

- **Web dialer** — pick a number, pick your language, pick the other side's
  language, pick your cloned voice, and watch both sides of the conversation
  get transcribed and translated turn-by-turn in real time.
- **Transfer hotline** — a toll-free hotline that works from any phone, with
  no app required on either end.
- **Outbound call agent** — the founder's favorite. Give tuwa a task
  ("Reserve a table for two at 7pm at Sushi Yasuda, no shellfish"), a number,
  a time, and a voice, and it dials the number, explains the situation,
  achieves the goal, and returns a full translated transcript.
- **Agent bridge** — connect openclaw, claude code, codex, or any custom HTTP
  endpoint onto the tuwa voice network. Each gets an inbound phone number
  and can make outbound calls.
- **Voice cloning** — every call makes your AI voice a little more yours.
- **Call history** — every call saved, translated, and searchable.
- **Pricing** — free monthly quota, fixed plans, pay-as-you-go rates.

## Project layout

```
app/
  layout.tsx        Root layout with nav + footer
  page.tsx          Landing page
  dial/             Web dialer + live translation UI
  tasks/            Outbound-call agent composer
  agents/           External agent bridge
  calls/            Call history + transcripts
  voice/            Voice cloning settings
  pricing/          Pricing tiers + rates
  hotline/          Transfer hotline info
  api/
    calls/          GET/POST calls
    tasks/          GET/POST outbound tasks
    agents/         GET/POST external agents
    voice/          GET/POST voice training updates
    translate/      POST — deterministic mock translator
    hotline/        GET hotline number
components/
  Nav.tsx           Top nav + logo
  Footer.tsx
  LanguagePicker.tsx
  Waveform.tsx
lib/
  languages.ts      Curated list of the 112 supported languages
  translate.ts      Deterministic mock translation engine
  store.ts          In-memory demo store + types
  format.ts         Date / duration / money formatters
```

## Running locally

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Design notes

- The translation pipeline is deliberately deterministic and hermetic so the
  demo runs anywhere without API keys. In production, swap `lib/translate.ts`
  for a streaming ASR + MT + TTS pipeline (e.g. Whisper + Claude + a
  voice-clone TTS model). The public-facing contract (`/api/translate`,
  turn-level transcripts with source + target language) stays the same.
- The demo store is in-memory module state, hot-reload safe via `globalThis`.
  Swap for Postgres / Redis when graduating.
- No real numbers are dialed. This is a reference implementation.

## Non-goals for this prototype

- Actual telephony (SIP/PSTN trunking).
- Real voice cloning models (we simulate the quality curve).
- Authentication / billing / tenancy.

---

vibe product #13 · do not dial real numbers
