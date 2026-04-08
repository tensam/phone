# tuwa

> An AI phone network connecting people who speak different languages and
> the agents on the internet. Named after the Japanese 通話 _tsūwa_ —
> "a phone call."

This repository is a working reference implementation of tuwa. Every
advertised feature is wired end-to-end and runs against real APIs when
the corresponding key is present, and against a free fallback otherwise.
**No key is required to try it** — the default configuration uses:

- **Translation** → [MyMemory](https://mymemory.translated.net/) free
  public API (no key, 1k words/day)
- **Speech recognition** → the browser's built-in Web Speech API
- **Text-to-speech** → the browser's built-in `speechSynthesis`
- **Voice recording** → `MediaRecorder` + local disk
- **Persistence** → a JSON file under `./data/tuwa.json`

Set any of the env vars in `.env.example` to upgrade that specific
component to its real cloud provider. Nothing else needs to change.

## What's real

| Feature | Free default | Upgraded when you set… |
| --- | --- | --- |
| Translation | MyMemory (free HTTP API) | `ANTHROPIC_API_KEY` → Claude Haiku |
| Speech recognition | Web Speech API (browser) | `DEEPGRAM_API_KEY` → Deepgram Nova-2 |
| Text-to-speech | `speechSynthesis` (browser) | `ELEVENLABS_API_KEY` → ElevenLabs Turbo v2.5 |
| Voice cloning | Local sample storage + real quality curve | `ELEVENLABS_API_KEY` → ElevenLabs Instant Voice Cloning |
| Outbound call agent | Deterministic templates | `ANTHROPIC_API_KEY` → full Claude-powered agent loop |
| External agent bridge | HTTP POST to any endpoint | `ANTHROPIC_API_KEY` → inline Claude agent runtime |
| Transfer hotline (real PSTN) | _disabled_ | `TWILIO_*` → real Twilio Media Streams integration |

## Running

```bash
cp .env.example .env.local     # optional
npm install
npm run dev
```

Open http://localhost:3000 and try:

- **`/dial`** — press _Start call_, allow mic access, and start speaking.
  Your speech is transcribed via Web Speech, translated via our real
  pipeline, and spoken back out loud in the target language. Every
  transcript is persisted to `data/tuwa.json`.
- **`/tasks`** — describe what you want tuwa to do ("Book a table for two
  at 7pm at Sushi Yasuda, no shellfish"), press _Queue the call_, and the
  outbound agent runs a full multi-turn simulated conversation,
  translates both sides, and writes the result to the task.
- **`/voice`** — record a real 10-30s sample. We upload it to the server
  via `MediaRecorder`, compute a real quality curve from accumulated
  audio duration, and forward to ElevenLabs IVC when configured.
- **`/agents`** — connect an openclaw / claude-code / codex / custom
  HTTP endpoint. Each new agent gets a signed secret and a synthetic
  inbound number.
- **`/calls`** — browse all call transcripts, turn-by-turn.
- **`/api/status`** — see which provider each feature is currently using.

## Architecture

```
app/
  layout.tsx                Root layout + nav + footer
  page.tsx                  Landing page
  dial/                     Web dialer (real mic → ASR → translate → TTS)
  tasks/                    Outbound-call agent composer
  agents/                   External agent bridge
  calls/                    Call history + dual-language transcripts
  voice/                    Voice cloning (real MediaRecorder upload)
  pricing/                  Pricing tiers + pay-as-you-go rates
  hotline/                  Transfer hotline info
  not-found.tsx             Branded 404
  api/
    calls/                  GET list · POST create
    tasks/                  GET list · POST create (+ auto-dispatch)
    agents/                 GET list · POST register
    agents/dispatch/        POST — run a single agent turn (HTTP bridge)
    voice/                  GET list
    voice/clone/            POST multipart — real voice sample upload
    translate/              POST — real translation pipeline
    tts/                    POST — server TTS (ElevenLabs or 204 fallback)
    status/                 GET — which providers are configured
    hotline/                GET — hotline number
    twilio/voice/           Twilio webhook — inbound hotline TwiML
    twilio/voice/bridge/    Twilio webhook — outbound bridged-leg TwiML
    twilio/stream/          Twilio Media Streams endpoint (see scripts/)
    twilio/status/          Twilio call-status callback
components/
  Nav.tsx                   Top nav + logo
  Footer.tsx
  LanguagePicker.tsx
  Waveform.tsx
hooks/
  useSpeechRecognition.ts   Web Speech API wrapper
  useSpeak.ts               Server TTS first, speechSynthesis fallback
lib/
  env.ts                    Env parsing + provider selection
  languages.ts              Curated 40 of the 112 supported languages
  translate.ts              Legacy sync wrapper
  format.ts                 Duration / money / relative-time formatters
  store.ts                  JSON-file persistence + mutation helpers
  twilio.ts                 TwiML builders, signature verification, REST
  pipeline/
    translate.ts            Claude / MyMemory / mock cascade
    tts.ts                  ElevenLabs / browser signal
    voiceClone.ts           Local save + real quality curve + IVC
    agent.ts                External agent HTTP bridge (+ inline Claude)
    dispatcher.ts           Outbound-task runner (opening → peer → reply → ...)
scripts/
  twilio-stream.mjs         Standalone Node WebSocket worker for Twilio
                            Media Streams (µ-law codec, VAD, Deepgram ASR,
                            ElevenLabs TTS back to the caller).
data/
  tuwa.json                 Runtime store (gitignored)
public/
  voices/                   Uploaded voice samples (gitignored)
```

## Hooking up the real phone line (Twilio)

1. Buy a phone number on Twilio (US toll-free is ~$3/month).
2. Set these env vars:
   ```
   TWILIO_ACCOUNT_SID=...
   TWILIO_AUTH_TOKEN=...
   TWILIO_FROM_NUMBER=+1...
   TWILIO_HOTLINE_NUMBER=+1...
   NEXT_PUBLIC_BASE_URL=https://your-deploy.example.com
   ELEVENLABS_API_KEY=...      # needed to speak back to the caller
   DEEPGRAM_API_KEY=...        # recommended for phone-call ASR
   ```
3. In the Twilio console, set the number's _"A call comes in"_ webhook to
   `https://your-deploy.example.com/api/twilio/voice` (POST).
4. Run the Twilio Media Streams worker next to the Next app:
   ```bash
   TUWA_BASE_URL=https://your-deploy.example.com \
   ELEVENLABS_API_KEY=... \
   DEEPGRAM_API_KEY=... \
   node scripts/twilio-stream.mjs
   ```
5. Point a reverse proxy (nginx / Cloudflare Tunnel / fly.io) at
   `ws://localhost:8787` so Twilio can reach the worker over
   `wss://your-deploy.example.com/api/twilio/stream`.
6. Dial the number. tuwa will greet, listen, translate, and speak back
   in the peer language over the PSTN.

Every other feature of tuwa works without any of the above.

## Design notes

- **Hermetic defaults.** The demo must run anywhere without keys. That's
  why Web Speech + `speechSynthesis` + MyMemory is the default path,
  and why we persist to a JSON file rather than a hosted DB.
- **Progressive upgrade.** Every pipeline module (`lib/pipeline/*.ts`)
  cascades: try the best provider first, fall through to the free one,
  never throw. The UI never knows which path ran.
- **No kids fooled.** Provider + latency are shown inline in the dialer
  so you can tell at a glance whether you're on Claude or MyMemory.

## License

Demo code. Do not dial real numbers without proper consent.
