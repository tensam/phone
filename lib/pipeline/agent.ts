// External agent bridge.
//
// An "agent" on tuwa is any HTTP endpoint that speaks the tuwa agent
// protocol (documented on /agents). For each call turn, we POST a JSON
// payload to agent.endpoint with the call state, and the agent returns
// the next thing to say plus an optional `end_call` flag.
//
// When the user configures a Claude-backed agent and we have an
// ANTHROPIC_API_KEY, we can also run the agent inline via the Messages API
// (so you don't need to deploy a separate webhook just to demo it).
//
// This module never throws: if the agent call fails we return a graceful
// fallback turn so the conversation on the phone doesn't stall.

import crypto from "node:crypto";
import { env } from "../env";
import { findLanguage } from "../languages";
import type { ExternalAgent, TranscriptTurn } from "../store";

export type AgentTurnRequest = {
  call_id: string;
  turn: number;
  caller_lang: string;
  turn_text_original: string;
  turn_text_en: string;
  history: TranscriptTurn[];
};

export type AgentTurnResponse = {
  reply_lang: string;
  reply_text: string;
  end_call: boolean;
  provider: "webhook" | "claude" | "fallback";
};

/**
 * Dispatch a single turn to an external agent. Returns a reply the caller
 * can synthesize into speech. The caller is responsible for translation
 * into the peer's language if `reply_lang` differs.
 */
export async function dispatchAgentTurn(
  agent: ExternalAgent,
  req: AgentTurnRequest,
): Promise<AgentTurnResponse> {
  // 1. If this is a Claude-code / openclaw agent and we happen to have an
  //    Anthropic key, we can run it inline.
  if (
    (agent.provider === "claude-code" || agent.provider === "openclaw") &&
    env.anthropicApiKey
  ) {
    const out = await runInlineClaude(agent, req).catch(() => null);
    if (out) return out;
  }

  // 2. Otherwise POST to the agent's webhook.
  try {
    const body = JSON.stringify(req);
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "user-agent": "tuwa/1.0 (+https://tuwa.ai)",
    };
    if (agent.secret) {
      const sig = crypto
        .createHmac("sha256", agent.secret)
        .update(body)
        .digest("hex");
      headers["x-tuwa-signature"] = `sha256=${sig}`;
    }
    const res = await fetch(agent.endpoint, {
      method: "POST",
      headers,
      body,
      // 8s hard budget — otherwise the phone call stalls.
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      throw new Error(`agent ${res.status}`);
    }
    const json = (await res.json()) as Partial<AgentTurnResponse>;
    return {
      reply_lang: json.reply_lang ?? "en",
      reply_text: json.reply_text ?? fallbackText(req.caller_lang),
      end_call: Boolean(json.end_call),
      provider: "webhook",
    };
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[tuwa agent] dispatch failed:", err);
    }
    return {
      reply_lang: req.caller_lang,
      reply_text: fallbackText(req.caller_lang),
      end_call: false,
      provider: "fallback",
    };
  }
}

// ---------------------------------------------------------------------------
// Inline Claude agent — lets you demo the agent bridge with just an
// ANTHROPIC_API_KEY, no separate webhook to deploy.
// ---------------------------------------------------------------------------

async function runInlineClaude(
  agent: ExternalAgent,
  req: AgentTurnRequest,
): Promise<AgentTurnResponse | null> {
  const callerLang = findLanguage(req.caller_lang)?.name ?? req.caller_lang;
  const history = req.history
    .slice(-12)
    .map((t) => `${t.speaker.toUpperCase()}: ${t.source}`)
    .join("\n");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.anthropicApiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      system:
        `You are "${agent.name}", an AI agent connected to the tuwa phone ` +
        `network. You are currently on a phone call. Keep replies short ` +
        `(1-2 sentences), conversational, and phone-appropriate. Always ` +
        `reply in the caller's language (${callerLang}). If the caller is ` +
        `clearly wrapping up, finish the call politely.`,
      messages: [
        {
          role: "user",
          content: `Call history so far:\n${history}\n\nLatest caller turn:\n${req.turn_text_original}\n\nRespond in ${callerLang}. Return only the words to say next.`,
        },
      ],
    }),
  });

  if (!res.ok) return null;
  const json = await res.json();
  const reply: string | undefined = json?.content?.[0]?.text;
  if (!reply) return null;
  return {
    reply_lang: req.caller_lang,
    reply_text: reply.trim(),
    end_call: /\b(goodbye|bye|have a (good|great) day|さようなら|再见|再會)\b/i.test(
      reply,
    ),
    provider: "claude",
  };
}

function fallbackText(lang: string): string {
  switch (lang) {
    case "zh":
      return "抱歉，系统暂时无法回应，请稍后再试。";
    case "ja":
      return "申し訳ありません。ただいまシステムに問題が発生しております。";
    case "es":
      return "Lo siento, en este momento no puedo responder. Por favor intente más tarde.";
    case "fr":
      return "Désolé, je ne peux pas répondre pour le moment. Veuillez réessayer plus tard.";
    case "de":
      return "Entschuldigung, im Moment kann ich nicht antworten. Bitte versuchen Sie es später erneut.";
    default:
      return "Sorry, I'm unable to respond at the moment. Please try again later.";
  }
}
