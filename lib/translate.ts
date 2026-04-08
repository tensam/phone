// Deterministic mock translator used by the demo. In production tuwa would
// stream audio through a real-time ASR + MT + TTS pipeline; here we just
// return pre-baked phrases so the UI feels alive without external APIs.

import { findLanguage } from "./languages";

type Phrase = {
  match: RegExp;
  translations: Record<string, string>;
};

const PHRASES: Phrase[] = [
  {
    match: /book.*(table|reservation)|reserve.*table/i,
    translations: {
      en: "I'd like to book a table for two at 7 PM tonight, please.",
      zh: "你好，我想预订今晚七点的两人位。",
      ja: "こんにちは、今夜7時に2名で席を予約したいのですが。",
      ko: "안녕하세요, 오늘 저녁 7시에 2명 자리를 예약하고 싶습니다.",
      es: "Hola, quisiera reservar una mesa para dos a las 7 de la noche.",
      fr: "Bonjour, je voudrais réserver une table pour deux à 19 heures.",
      de: "Hallo, ich möchte einen Tisch für zwei um 19 Uhr reservieren.",
      it: "Salve, vorrei prenotare un tavolo per due alle 19.",
      pt: "Olá, gostaria de reservar uma mesa para duas pessoas às 19h.",
      ru: "Здравствуйте, я бы хотел забронировать столик на двоих на 19:00.",
      ar: "مرحبًا، أود حجز طاولة لشخصين في الساعة السابعة مساءً.",
      hi: "नमस्ते, मैं आज रात 7 बजे दो लोगों के लिए टेबल बुक करना चाहता हूँ।",
      vi: "Xin chào, tôi muốn đặt bàn cho hai người lúc 7 giờ tối nay.",
      th: "สวัสดี ฉันอยากจองโต๊ะสำหรับสองคนในเวลา 19:00 น.",
      tr: "Merhaba, bu akşam saat 19:00 için iki kişilik masa ayırtmak istiyorum.",
    },
  },
  {
    match: /appointment|doctor|clinic/i,
    translations: {
      en: "I'm calling to schedule an appointment for next week.",
      zh: "你好，我想预约下周的门诊。",
      ja: "来週の予約を取りたくてお電話しました。",
      ko: "다음 주 진료 예약을 잡고 싶어서 전화드렸습니다.",
      es: "Llamo para programar una cita para la próxima semana.",
      fr: "Je vous appelle pour prendre un rendez-vous la semaine prochaine.",
      de: "Ich rufe an, um einen Termin für nächste Woche zu vereinbaren.",
    },
  },
  {
    match: /hello|hi\b|how are you/i,
    translations: {
      en: "Hello, how are you today?",
      zh: "你好，你今天怎么样？",
      ja: "こんにちは、お元気ですか？",
      ko: "안녕하세요, 오늘 어떻게 지내세요?",
      es: "Hola, ¿cómo estás hoy?",
      fr: "Bonjour, comment allez-vous aujourd'hui ?",
      de: "Hallo, wie geht es Ihnen heute?",
      it: "Ciao, come stai oggi?",
      pt: "Olá, como você está hoje?",
      ru: "Здравствуйте, как ваши дела сегодня?",
      ar: "مرحبًا، كيف حالك اليوم؟",
      hi: "नमस्ते, आप आज कैसे हैं?",
    },
  },
  {
    match: /thank/i,
    translations: {
      en: "Thank you so much for your help.",
      zh: "非常感谢您的帮助。",
      ja: "ご協力ありがとうございます。",
      ko: "도와주셔서 정말 감사합니다.",
      es: "Muchas gracias por tu ayuda.",
      fr: "Merci beaucoup pour votre aide.",
      de: "Vielen Dank für Ihre Hilfe.",
    },
  },
];

/**
 * Translate a single line. If no phrase matches, fall back to wrapping the
 * source with a locale-tagged stub so the UI still shows something meaningful.
 */
export function translate(line: string, targetCode: string): string {
  const lang = findLanguage(targetCode);
  if (!lang) return line;

  for (const phrase of PHRASES) {
    if (phrase.match.test(line)) {
      const hit = phrase.translations[targetCode];
      if (hit) return hit;
    }
  }

  // Fallback: use the language's sample phrase as a stand-in so the UI shows
  // script in the correct language even for un-canned sentences.
  return `${lang.sample} — (${line})`;
}

/** Deterministic pseudo-latency per target language, so the UI feels real. */
export function estimatedLatencyMs(targetCode: string): number {
  const base = 280;
  const jitter = (targetCode.charCodeAt(0) ?? 0) % 80;
  return base + jitter;
}
