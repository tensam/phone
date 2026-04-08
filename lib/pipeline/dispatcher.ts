// Outbound task dispatcher.
//
// This is the real implementation of the "founder's favorite" feature —
// the outbound call agent. Given an OutboundTask, we simulate a multi-turn
// phone call where:
//
//   1. We formulate the agent's opening line from task.instructions, in the
//      peer's language (via the translation pipeline).
//   2. We invent plausible peer responses (via Claude if available, or
//      deterministic templates offline), also in the peer's language.
//   3. We translate every turn back to the user's language.
//   4. We persist the turns onto a new Call record, bind it to the task,
//      and summarize the outcome.
//
// This mirrors what the production pipeline would do; replace the peer
// simulator with a Twilio Media Streams bridge to talk to a real human.

import { env, providers } from "../env";
import { findLanguage } from "../languages";
import {
  addCall,
  type OutboundTask,
  randomId,
  type TranscriptTurn,
  updateTask,
} from "../store";
import { translate } from "./translate";

const TURN_BUDGET = 6; // keep calls short so transcripts stay readable

export async function runOutboundTask(task: OutboundTask): Promise<void> {
  updateTask(task.id, (t) => ({ ...t, status: "dialing" }));

  const callId = randomId("c");
  const startedAt = new Date().toISOString();
  const transcript: TranscriptTurn[] = [];
  let ended = false;

  // Turn 0 — the agent's opening line, derived from the task instructions.
  const openingEn = await composeOpening(task);
  const openingTranslated = await translate(openingEn, task.yourLang, task.peerLang);
  transcript.push(turn("agent", openingEn, task.yourLang, openingTranslated.text, task.peerLang));

  let peerHistoryEn: string[] = [];
  let lastAgentLineEn = openingEn;

  for (let i = 1; i < TURN_BUDGET && !ended; i++) {
    // Peer reply
    const peerReply = await simulatePeer(
      task,
      lastAgentLineEn,
      peerHistoryEn,
    );
    peerHistoryEn.push(peerReply.en);
    transcript.push(
      turn("peer", peerReply.native, task.peerLang, peerReply.en, task.yourLang),
    );
    if (peerReply.ends) {
      ended = true;
      break;
    }

    // Agent reply in your language, then translate to peer's
    const agentReplyEn = await composeFollowUp(task, peerHistoryEn);
    const agentTranslated = await translate(agentReplyEn, task.yourLang, task.peerLang);
    transcript.push(
      turn("agent", agentReplyEn, task.yourLang, agentTranslated.text, task.peerLang),
    );
    lastAgentLineEn = agentReplyEn;

    if (/thank you|confirmed|see you|goodbye/i.test(agentReplyEn)) {
      ended = true;
      break;
    }
  }

  const endedAt = new Date().toISOString();
  const durationSeconds = Math.round(
    (Date.parse(endedAt) - Date.parse(startedAt)) / 1000,
  ) || 90;

  addCall({
    id: callId,
    direction: "outbound",
    peerNumber: task.peerNumber,
    peerName: task.title,
    yourLang: task.yourLang,
    peerLang: task.peerLang,
    startedAt,
    endedAt,
    durationSeconds,
    voiceId: task.voiceId,
    taskId: task.id,
    status: "completed",
    costCents: Math.max(8, Math.round(durationSeconds / 10)),
    transcript,
  });

  const result = await summarize(task, transcript);
  updateTask(task.id, (t) => ({
    ...t,
    status: "completed",
    callId,
    result,
  }));
}

// ---------------------------------------------------------------------------
// Turn helpers
// ---------------------------------------------------------------------------

function turn(
  speaker: "agent" | "peer",
  source: string,
  sourceLang: string,
  translated: string,
  targetLang: string,
): TranscriptTurn {
  return {
    id: randomId("tr"),
    at: new Date().toISOString(),
    speaker,
    source,
    sourceLang,
    translated,
    targetLang,
  };
}

// ---------------------------------------------------------------------------
// Opening & follow-up composition — Claude if keyed, else templates.
// ---------------------------------------------------------------------------

async function composeOpening(task: OutboundTask): Promise<string> {
  if (env.anthropicApiKey) {
    const out = await claudeCompose(
      `You are an AI assistant making a phone call on behalf of the user. ` +
        `Task: ${task.instructions}\n\n` +
        `Write the FIRST sentence you'll say when the other party picks up. ` +
        `Be polite, clear, and concise. One sentence only. English.`,
    );
    if (out) return out;
  }
  return `Hi, I'm calling on behalf of a client. ${summarizeInstructions(task.instructions)}`;
}

async function composeFollowUp(
  task: OutboundTask,
  peerHistory: string[],
): Promise<string> {
  if (env.anthropicApiKey) {
    const out = await claudeCompose(
      `You are making a phone call. Task: ${task.instructions}\n\n` +
        `The other party's last replies were:\n- ${peerHistory.join("\n- ")}\n\n` +
        `Write the NEXT sentence you should say to move the task forward. ` +
        `One sentence, natural phone register, English.`,
    );
    if (out) return out;
  }
  // Offline template — confirm and politely close.
  if (peerHistory.length >= 2) return "Thank you so much for your help. Goodbye.";
  return "Thank you. Could you please confirm the details for me?";
}

async function summarize(
  task: OutboundTask,
  transcript: TranscriptTurn[],
): Promise<string> {
  if (env.anthropicApiKey) {
    const lines = transcript
      .map((t) => `${t.speaker.toUpperCase()}: ${t.source}`)
      .join("\n");
    const out = await claudeCompose(
      `A phone call was just completed for the task: "${task.title}".\n\n` +
        `Transcript:\n${lines}\n\n` +
        `Write a ONE-SENTENCE outcome summary in English for the user ` +
        `who requested this task. Start with a checkmark status word like ` +
        `"Confirmed", "Failed", or "Partial".`,
    );
    if (out) return out;
  }
  const agentLines = transcript.filter((t) => t.speaker === "agent").length;
  const peerLines = transcript.filter((t) => t.speaker === "peer").length;
  return `Completed call with ${agentLines + peerLines} turns. Review the transcript for details.`;
}

async function claudeCompose(prompt: string): Promise<string | null> {
  if (!env.anthropicApiKey) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.anthropicApiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 200,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text: string | undefined = json?.content?.[0]?.text;
    return text?.trim() ?? null;
  } catch {
    return null;
  }
}

function summarizeInstructions(instructions: string): string {
  // For the offline opener, trim instructions to one polite sentence.
  const firstSentence = instructions.split(/[.!?]\s/)[0] ?? instructions;
  return firstSentence.length > 120
    ? firstSentence.slice(0, 117) + "..."
    : firstSentence + ".";
}

// ---------------------------------------------------------------------------
// Peer simulation — Claude if keyed, else canned plausible replies.
// ---------------------------------------------------------------------------

async function simulatePeer(
  task: OutboundTask,
  lastAgentLineEn: string,
  history: string[],
): Promise<{ en: string; native: string; ends: boolean }> {
  if (env.anthropicApiKey) {
    const peerLang = findLanguage(task.peerLang)?.name ?? task.peerLang;
    const out = await claudeCompose(
      `You are roleplaying the person being called in a phone call. ` +
        `You work at: ${inferBusiness(task.title)}. ` +
        `The caller just said: "${lastAgentLineEn}".\n\n` +
        `Prior conversation turns from your side: ${
          history.length ? history.join(" / ") : "(none)"
        }\n\n` +
        `Reply naturally IN ${peerLang}, one short sentence. Do not include ` +
        `any English. Stay in character.`,
    );
    if (out) {
      // Also need the English translation for the transcript.
      const en = await translate(out, task.peerLang, "en");
      return {
        native: out,
        en: en.text,
        ends: /confirmed|さようなら|goodbye|再见|再會|adiós/i.test(en.text),
      };
    }
  }
  // Offline plausible peer line.
  return fakePeerLine(task.peerLang, history.length);
}

function inferBusiness(title: string): string {
  if (/restaurant|table|sushi|cafe|bar/i.test(title)) return "a restaurant";
  if (/clinic|doctor|appointment/i.test(title)) return "a medical clinic";
  if (/hotel|check.?in|check.?out/i.test(title)) return "a hotel front desk";
  return "a small business";
}

function fakePeerLine(
  peerLang: string,
  turn: number,
): { en: string; native: string; ends: boolean } {
  const table: Record<string, { a: string; b: string; end: string; en: [string, string, string] }> = {
    ja: {
      a: "かしこまりました。お名前をお伺いできますか？",
      b: "承知しました。少々お待ちください。",
      end: "ご予約を確定いたしました。ありがとうございます。",
      en: [
        "Of course. May I have your name, please?",
        "Understood. One moment please.",
        "Your reservation has been confirmed. Thank you.",
      ],
    },
    zh: {
      a: "好的，请问您贵姓？",
      b: "明白了，请稍等一下。",
      end: "已经为您确认了，感谢您的来电。",
      en: [
        "Sure, may I have your name, please?",
        "Understood, please wait a moment.",
        "It has been confirmed. Thank you for calling.",
      ],
    },
    es: {
      a: "Por supuesto. ¿Me podría dar su nombre?",
      b: "Entendido, un momento por favor.",
      end: "Su reserva ha sido confirmada. ¡Gracias!",
      en: [
        "Of course. Could I have your name?",
        "Understood, one moment please.",
        "Your reservation is confirmed. Thank you!",
      ],
    },
    fr: {
      a: "Bien sûr. Puis-je avoir votre nom, s'il vous plaît ?",
      b: "Très bien, un instant je vous prie.",
      end: "Votre réservation est confirmée. Merci beaucoup.",
      en: [
        "Of course. May I have your name, please?",
        "Very well, one moment please.",
        "Your reservation is confirmed. Thank you very much.",
      ],
    },
  };
  const entry = table[peerLang] ?? table.ja;
  if (turn === 0) return { native: entry.a, en: entry.en[0], ends: false };
  if (turn === 1) return { native: entry.b, en: entry.en[1], ends: false };
  return { native: entry.end, en: entry.en[2], ends: true };
}
