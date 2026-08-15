import { Language } from "../types";

export const SUPPORTED_LANGUAGES: Language[] = [
  {
    code: "pt",
    name: "Português",
    nativeName: "Português",
    flag: "🇧🇷",
    speechCode: "pt-BR",
    supportedOffline: true,
    accents: [
      { label: "Português (Brasil)", code: "pt-BR" },
      { label: "Português (Portugal)", code: "pt-PT" },
    ],
  },
  {
    code: "en",
    name: "Inglês",
    nativeName: "English",
    flag: "🇺🇸",
    speechCode: "en-US",
    supportedOffline: true,
    accents: [
      { label: "Inglês (Estados Unidos)", code: "en-US" },
      { label: "Inglês (Reino Unido)", code: "en-GB" },
      { label: "Inglês (Austrália)", code: "en-AU" },
      { label: "Inglês (Canadá)", code: "en-CA" },
    ],
  },
  {
    code: "es",
    name: "Espanhol",
    nativeName: "Español",
    flag: "🇪🇸",
    speechCode: "es-ES",
    supportedOffline: true,
    accents: [
      { label: "Espanhol (Espanha)", code: "es-ES" },
      { label: "Espanhol (México)", code: "es-MX" },
      { label: "Espanhol (Argentina)", code: "es-AR" },
      { label: "Espanhol (Colômbia)", code: "es-CO" },
    ],
  },
  {
    code: "fr",
    name: "Francês",
    nativeName: "Français",
    flag: "🇫🇷",
    speechCode: "fr-FR",
    supportedOffline: true,
    accents: [
      { label: "Francês (França)", code: "fr-FR" },
      { label: "Francês (Canadá)", code: "fr-CA" },
    ],
  },
  {
    code: "de",
    name: "Alemão",
    nativeName: "Deutsch",
    flag: "🇩🇪",
    speechCode: "de-DE",
    supportedOffline: true,
    accents: [
      { label: "Alemão (Alemanha)", code: "de-DE" },
      { label: "Alemão (Áustria)", code: "de-AT" },
    ],
  },
  {
    code: "it",
    name: "Italiano",
    nativeName: "Italiano",
    flag: "🇮🇹",
    speechCode: "it-IT",
    supportedOffline: true,
    accents: [
      { label: "Italiano (Itália)", code: "it-IT" },
    ],
  },
  {
    code: "ja",
    name: "Japonês",
    nativeName: "日本語",
    flag: "🇯🇵",
    speechCode: "ja-JP",
    supportedOffline: true,
    accents: [
      { label: "Japonês (Japão)", code: "ja-JP" },
    ],
  },
  {
    code: "zh",
    name: "Chinês (Mandarim)",
    nativeName: "中文",
    flag: "🇨🇳",
    speechCode: "zh-CN",
    supportedOffline: true,
    accents: [
      { label: "Mandarim (China Simplificado)", code: "zh-CN" },
      { label: "Mandarim (Taiwan Tradicional)", code: "zh-TW" },
    ],
  },
  {
    code: "ru",
    name: "Russo",
    nativeName: "Русский",
    flag: "🇷🇺",
    speechCode: "ru-RU",
    supportedOffline: true,
    accents: [
      { label: "Russo (Rússia)", code: "ru-RU" },
    ],
  },
  {
    code: "ar",
    name: "Árabe",
    nativeName: "العربية",
    flag: "🇸🇦",
    speechCode: "ar-SA",
    supportedOffline: true,
    accents: [
      { label: "Árabe (Arábia Saudita)", code: "ar-SA" },
      { label: "Árabe (Egito)", code: "ar-EG" },
    ],
  },
  {
    code: "ko",
    name: "Coreano",
    nativeName: "한국어",
    flag: "🇰🇷",
    speechCode: "ko-KR",
    supportedOffline: true,
    accents: [
      { label: "Coreano (Coreia do Sul)", code: "ko-KR" },
    ],
  },
];

export const AUTO_DETECT_LANGUAGE: Language = {
  code: "auto",
  name: "Detectar idioma",
  nativeName: "Auto Detect",
  flag: "✨",
  speechCode: "pt-BR",
  accents: [{ label: "Automático", code: "auto" }],
};

export function getLanguageByCode(code: string): Language {
  if (code === "auto") return AUTO_DETECT_LANGUAGE;
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}
