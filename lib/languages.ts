// A curated subset of the 100+ languages tuwa claims to support. Used across
// the dialer, live-translation UI, and outbound-agent task composer.

export type Language = {
  code: string;
  name: string;
  native: string;
  flag: string;
  /** A short sample phrase used for the live-translation preview. */
  sample: string;
};

export const LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English", flag: "🇺🇸", sample: "Hello, how can I help you today?" },
  { code: "zh", name: "Chinese", native: "中文", flag: "🇨🇳", sample: "你好，今天我能帮你什么？" },
  { code: "ja", name: "Japanese", native: "日本語", flag: "🇯🇵", sample: "こんにちは、ご用件をお伺いします。" },
  { code: "ko", name: "Korean", native: "한국어", flag: "🇰🇷", sample: "안녕하세요, 무엇을 도와드릴까요?" },
  { code: "es", name: "Spanish", native: "Español", flag: "🇪🇸", sample: "Hola, ¿en qué puedo ayudarte hoy?" },
  { code: "fr", name: "French", native: "Français", flag: "🇫🇷", sample: "Bonjour, comment puis-je vous aider ?" },
  { code: "de", name: "German", native: "Deutsch", flag: "🇩🇪", sample: "Hallo, wie kann ich Ihnen helfen?" },
  { code: "it", name: "Italian", native: "Italiano", flag: "🇮🇹", sample: "Ciao, come posso aiutarti oggi?" },
  { code: "pt", name: "Portuguese", native: "Português", flag: "🇵🇹", sample: "Olá, em que posso ajudar?" },
  { code: "ru", name: "Russian", native: "Русский", flag: "🇷🇺", sample: "Здравствуйте, чем я могу вам помочь?" },
  { code: "ar", name: "Arabic", native: "العربية", flag: "🇸🇦", sample: "مرحبًا، كيف يمكنني مساعدتك اليوم؟" },
  { code: "hi", name: "Hindi", native: "हिन्दी", flag: "🇮🇳", sample: "नमस्ते, मैं आपकी कैसे मदद कर सकता हूँ?" },
  { code: "bn", name: "Bengali", native: "বাংলা", flag: "🇧🇩", sample: "হ্যালো, আমি কীভাবে সাহায্য করতে পারি?" },
  { code: "ur", name: "Urdu", native: "اردو", flag: "🇵🇰", sample: "ہیلو، میں آپ کی کیسے مدد کر سکتا ہوں؟" },
  { code: "tr", name: "Turkish", native: "Türkçe", flag: "🇹🇷", sample: "Merhaba, size nasıl yardımcı olabilirim?" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", flag: "🇻🇳", sample: "Xin chào, tôi có thể giúp gì cho bạn?" },
  { code: "th", name: "Thai", native: "ไทย", flag: "🇹🇭", sample: "สวัสดี ฉันช่วยอะไรคุณได้บ้าง?" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", flag: "🇮🇩", sample: "Halo, ada yang bisa saya bantu?" },
  { code: "ms", name: "Malay", native: "Bahasa Melayu", flag: "🇲🇾", sample: "Hai, bagaimana saya boleh membantu anda?" },
  { code: "fil", name: "Filipino", native: "Filipino", flag: "🇵🇭", sample: "Kumusta, paano kita matutulungan?" },
  { code: "sw", name: "Swahili", native: "Kiswahili", flag: "🇰🇪", sample: "Habari, nikusaidieje leo?" },
  { code: "am", name: "Amharic", native: "አማርኛ", flag: "🇪🇹", sample: "ሰላም፣ እንዴት ልረዳዎት እችላለሁ?" },
  { code: "ha", name: "Hausa", native: "Hausa", flag: "🇳🇬", sample: "Sannu, yaya zan iya taimaka maka yau?" },
  { code: "yo", name: "Yoruba", native: "Yorùbá", flag: "🇳🇬", sample: "Bawo, bawo ni mo ṣe le ran ọ lọwọ?" },
  { code: "pl", name: "Polish", native: "Polski", flag: "🇵🇱", sample: "Cześć, w czym mogę pomóc?" },
  { code: "nl", name: "Dutch", native: "Nederlands", flag: "🇳🇱", sample: "Hallo, waarmee kan ik u helpen?" },
  { code: "sv", name: "Swedish", native: "Svenska", flag: "🇸🇪", sample: "Hej, hur kan jag hjälpa dig idag?" },
  { code: "no", name: "Norwegian", native: "Norsk", flag: "🇳🇴", sample: "Hei, hvordan kan jeg hjelpe deg?" },
  { code: "fi", name: "Finnish", native: "Suomi", flag: "🇫🇮", sample: "Hei, miten voin auttaa sinua?" },
  { code: "da", name: "Danish", native: "Dansk", flag: "🇩🇰", sample: "Hej, hvordan kan jeg hjælpe dig?" },
  { code: "cs", name: "Czech", native: "Čeština", flag: "🇨🇿", sample: "Dobrý den, jak vám mohu pomoci?" },
  { code: "el", name: "Greek", native: "Ελληνικά", flag: "🇬🇷", sample: "Γεια σας, πώς μπορώ να βοηθήσω;" },
  { code: "he", name: "Hebrew", native: "עברית", flag: "🇮🇱", sample: "שלום, כיצד אוכל לעזור לך?" },
  { code: "fa", name: "Persian", native: "فارسی", flag: "🇮🇷", sample: "سلام، چطور می‌توانم کمکتان کنم؟" },
  { code: "uk", name: "Ukrainian", native: "Українська", flag: "🇺🇦", sample: "Вітаю, чим можу допомогти?" },
  { code: "ro", name: "Romanian", native: "Română", flag: "🇷🇴", sample: "Bună ziua, cu ce vă pot ajuta?" },
  { code: "hu", name: "Hungarian", native: "Magyar", flag: "🇭🇺", sample: "Szia, miben segíthetek?" },
  { code: "haw", name: "Hawaiian", native: "ʻŌlelo Hawaiʻi", flag: "🏝️", sample: "Aloha, pehea au e kōkua ai iā ʻoe?" },
  { code: "mi", name: "Māori", native: "Māori", flag: "🇳🇿", sample: "Kia ora, me pēhea taku āwhina i a koe?" },
  { code: "mn", name: "Mongolian", native: "Монгол", flag: "🇲🇳", sample: "Сайн байна уу, танд хэрхэн туслах вэ?" },
];

export const TOTAL_LANGUAGES_SUPPORTED = 112;

export function findLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}
