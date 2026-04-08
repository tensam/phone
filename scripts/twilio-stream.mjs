#!/usr/bin/env node
// Twilio Media Streams worker for the tuwa hotline.
//
// Twilio opens a WebSocket to this process when a call is bridged via
// the <Connect><Stream/></Connect> TwiML served by /api/twilio/voice.
// Each inbound frame is a JSON message with a base64-encoded payload of
// 8kHz mu-law audio (20ms frames, 160 bytes each). We:
//
//   1. Decode mu-law -> PCM16
//   2. Accumulate into a rolling buffer with VAD
//   3. On utterance end, POST the utterance to our ASR + translate API
//   4. Pipe the translated text through TTS (ElevenLabs, 8kHz mu-law)
//   5. Write `media` events back to Twilio with the translated audio
//
// Usage:
//   node scripts/twilio-stream.mjs
//
// Env:
//   PORT                       (default 8787)
//   TUWA_BASE_URL              (default http://localhost:3000)
//   ELEVENLABS_API_KEY         (required to synthesize voice back out)
//   DEEPGRAM_API_KEY           (optional; uses Deepgram streaming ASR)

import http from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT ?? 8787);
const BASE = process.env.TUWA_BASE_URL ?? "http://localhost:3000";
const EL_KEY = process.env.ELEVENLABS_API_KEY ?? "";

// ---------------------------------------------------------------------------
// Minimal WebSocket server (RFC 6455). Avoids an `ws` dependency.
// ---------------------------------------------------------------------------

const MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

const server = http.createServer((_req, res) => {
  res.writeHead(426, { "content-type": "text/plain" });
  res.end("Upgrade required — connect via WebSocket.\n");
});

server.on("upgrade", (req, socket) => {
  const key = req.headers["sec-websocket-key"];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash("sha1")
    .update(String(key) + MAGIC)
    .digest("base64");

  socket.write(
    [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${accept}`,
      "\r\n",
    ].join("\r\n"),
  );

  const session = new CallSession(socket);
  session.run();
});

server.listen(PORT, () => {
  console.log(`[tuwa-stream] listening on ws://0.0.0.0:${PORT}`);
});

// ---------------------------------------------------------------------------
// Per-call session
// ---------------------------------------------------------------------------

class CallSession {
  constructor(socket) {
    this.socket = socket;
    this.streamSid = null;
    this.pcmBuffer = []; // Int16Array chunks
    this.silentFrames = 0;
    this.callerLang = "en";
    this.peerLang = "ja";
  }

  run() {
    this.socket.on("data", (chunk) => this.onData(chunk));
    this.socket.on("close", () => this.onClose());
    this.socket.on("error", () => this.onClose());
  }

  onClose() {
    console.log("[tuwa-stream] call ended:", this.streamSid);
  }

  onData(chunk) {
    // Extremely naive RFC 6455 frame parser — sufficient for Twilio's
    // single-frame-per-message JSON stream. Production should use `ws`.
    let offset = 0;
    while (offset < chunk.length) {
      const byte2 = chunk[offset + 1];
      const masked = (byte2 & 0x80) !== 0;
      let len = byte2 & 0x7f;
      let headerSize = 2;
      if (len === 126) {
        len = chunk.readUInt16BE(offset + 2);
        headerSize = 4;
      } else if (len === 127) {
        len = Number(chunk.readBigUInt64BE(offset + 2));
        headerSize = 10;
      }
      let mask = null;
      if (masked) {
        mask = chunk.slice(offset + headerSize, offset + headerSize + 4);
        headerSize += 4;
      }
      const payload = chunk.slice(offset + headerSize, offset + headerSize + len);
      const decoded = masked
        ? Buffer.from(payload.map((b, i) => b ^ mask[i % 4]))
        : payload;
      this.onMessage(decoded.toString("utf8"));
      offset += headerSize + len;
    }
  }

  onMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    switch (msg.event) {
      case "start":
        this.streamSid = msg.start?.streamSid;
        this.callerLang = msg.start?.customParameters?.callerLang ?? "en";
        this.peerLang = msg.start?.customParameters?.peerLang ?? "ja";
        console.log("[tuwa-stream] call started:", this.streamSid);
        break;
      case "media":
        this.onAudioFrame(Buffer.from(msg.media.payload, "base64"));
        break;
      case "stop":
        this.flushUtterance();
        break;
    }
  }

  onAudioFrame(muLawFrame) {
    const pcm = muLawToPcm16(muLawFrame);
    this.pcmBuffer.push(pcm);

    // Super-naive energy-based VAD.
    const rms = rmsOfPcm16(pcm);
    if (rms < 200) {
      this.silentFrames += 1;
      if (this.silentFrames > 25) {
        // ~500ms of silence -> end of utterance
        this.flushUtterance();
      }
    } else {
      this.silentFrames = 0;
    }
  }

  async flushUtterance() {
    if (this.pcmBuffer.length === 0) return;
    const pcm = concatInt16(this.pcmBuffer);
    this.pcmBuffer = [];
    this.silentFrames = 0;

    // 1. ASR — POST to a generic transcription endpoint.
    const text = await transcribe(pcm).catch(() => "");
    if (!text) return;

    // 2. Translate via the tuwa app server.
    const translated = await fetch(`${BASE}/api/translate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        from: this.callerLang,
        to: this.peerLang,
      }),
    }).then((r) => r.json());

    // 3. TTS — ElevenLabs -> mu-law 8kHz -> Twilio media events.
    if (translated?.translated) {
      await this.speak(translated.translated);
    }
  }

  async speak(text) {
    if (!EL_KEY) return;
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM?output_format=ulaw_8000`,
      {
        method: "POST",
        headers: {
          "xi-api-key": EL_KEY,
          "content-type": "application/json",
          accept: "audio/basic",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5",
        }),
      },
    );
    if (!res.ok) return;
    const audio = Buffer.from(await res.arrayBuffer());
    // Chunk into 160-byte frames and send as Twilio media events.
    for (let i = 0; i < audio.length; i += 160) {
      const frame = audio.slice(i, i + 160);
      this.sendMediaFrame(frame);
    }
  }

  sendMediaFrame(muLawBuf) {
    const msg = JSON.stringify({
      event: "media",
      streamSid: this.streamSid,
      media: { payload: muLawBuf.toString("base64") },
    });
    this.sendText(msg);
  }

  sendText(text) {
    const payload = Buffer.from(text, "utf8");
    let header;
    if (payload.length < 126) {
      header = Buffer.from([0x81, payload.length]);
    } else if (payload.length < 65536) {
      header = Buffer.alloc(4);
      header.writeUInt8(0x81, 0);
      header.writeUInt8(126, 1);
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(10);
      header.writeUInt8(0x81, 0);
      header.writeUInt8(127, 1);
      header.writeBigUInt64BE(BigInt(payload.length), 2);
    }
    this.socket.write(Buffer.concat([header, payload]));
  }
}

// ---------------------------------------------------------------------------
// Audio helpers
// ---------------------------------------------------------------------------

function muLawToPcm16(muLawBuf) {
  const out = new Int16Array(muLawBuf.length);
  for (let i = 0; i < muLawBuf.length; i++) {
    let u = ~muLawBuf[i] & 0xff;
    const sign = u & 0x80;
    const exponent = (u >> 4) & 0x07;
    const mantissa = u & 0x0f;
    let sample = ((mantissa << 3) + 0x84) << exponent;
    sample -= 0x84;
    out[i] = sign ? -sample : sample;
  }
  return out;
}

function rmsOfPcm16(pcm) {
  let sum = 0;
  for (let i = 0; i < pcm.length; i++) sum += pcm[i] * pcm[i];
  return Math.sqrt(sum / pcm.length);
}

function concatInt16(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Int16Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// ASR — Deepgram streaming if keyed, otherwise Whisper via HTTP upload.
// ---------------------------------------------------------------------------

async function transcribe(pcm) {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key) return ""; // offline stub
  const wav = pcm16ToWav(pcm, 8000);
  const res = await fetch(
    "https://api.deepgram.com/v1/listen?model=nova-2-phonecall&smart_format=true",
    {
      method: "POST",
      headers: {
        authorization: `Token ${key}`,
        "content-type": "audio/wav",
      },
      body: wav,
    },
  );
  if (!res.ok) return "";
  const json = await res.json();
  return (
    json?.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? ""
  );
}

function pcm16ToWav(pcm, sampleRate) {
  const byteLength = pcm.length * 2;
  const buf = Buffer.alloc(44 + byteLength);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + byteLength, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); // fmt chunk size
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(byteLength, 40);
  for (let i = 0; i < pcm.length; i++) {
    buf.writeInt16LE(pcm[i], 44 + i * 2);
  }
  return buf;
}
