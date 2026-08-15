import { TTSSettings } from "../types";

export const DEFAULT_TTS_SETTINGS: TTSSettings = {
  speed: 1.0,
  pitch: 1.0,
  volume: 1.0,
  autoSpeak: false,
  selectedVoiceURI: "",
  preferredAccents: {
    pt: "pt-BR",
    en: "en-US",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    it: "it-IT",
    ja: "ja-JP",
    zh: "zh-CN",
    ru: "ru-RU",
    ar: "ar-SA",
    ko: "ko-KR",
  },
};

const TTS_SETTINGS_KEY = "lingua_voice_tts_settings";

export function loadTTSSettings(): TTSSettings {
  try {
    const raw = localStorage.getItem(TTS_SETTINGS_KEY);
    if (!raw) return DEFAULT_TTS_SETTINGS;
    return { ...DEFAULT_TTS_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_TTS_SETTINGS;
  }
}

export function saveTTSSettings(settings: TTSSettings): void {
  try {
    localStorage.setItem(TTS_SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error("Falha ao salvar configurações de TTS", err);
  }
}

// Get all browser synthesized voices
export function getAvailableVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve([]);
      return;
    }

    let voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }

    const onVoicesChanged = () => {
      voices = window.speechSynthesis.getVoices();
      window.speechSynthesis.removeEventListener("voiceschanged", onVoicesChanged);
      resolve(voices);
    };

    window.speechSynthesis.addEventListener("voiceschanged", onVoicesChanged);
    // Fallback timeout
    setTimeout(() => {
      resolve(window.speechSynthesis.getVoices());
    }, 500);
  });
}

// Find best matching voice for language & accent
export function getBestVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  langCode: string,
  accentCode?: string,
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  if (preferredVoiceURI) {
    const customMatch = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (customMatch) return customMatch;
  }

  const targetLang = accentCode || langCode;

  // 1. Exact match with accent (e.g. pt-BR)
  const exact = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
  if (exact) return exact;

  // 2. Starts with target accent
  const prefixMatch = voices.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith(targetLang.toLowerCase()));
  if (prefixMatch) return prefixMatch;

  // 3. Match 2-letter base code (e.g. pt)
  const baseMatch = voices.find((v) => v.lang.toLowerCase().startsWith(langCode.toLowerCase()));
  if (baseMatch) return baseMatch;

  return voices[0] || null;
}

// Speak text using SpeechSynthesis
export async function speakText(
  text: string,
  langCode: string,
  options?: {
    accentCode?: string;
    speed?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err: any) => void;
  }
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    console.warn("SpeechSynthesis não suportado neste navegador.");
    options?.onError?.(new Error("Síntese de voz não suportada."));
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  if (!text || text.trim().length === 0) return;

  const settings = loadTTSSettings();
  const voices = await getAvailableVoices();
  const preferredAccent = options?.accentCode || settings.preferredAccents[langCode] || langCode;
  const voice = getBestVoiceForLanguage(voices, langCode, preferredAccent, settings.selectedVoiceURI);

  const utterance = new SpeechSynthesisUtterance(text);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = preferredAccent;
  }

  utterance.rate = options?.speed ?? settings.speed;
  utterance.pitch = options?.pitch ?? settings.pitch;
  utterance.volume = settings.volume;

  utterance.onstart = () => {
    options?.onStart?.();
  };

  utterance.onend = () => {
    options?.onEnd?.();
  };

  utterance.onerror = (event) => {
    console.warn("Erro ao sintetizar fala:", event);
    options?.onEnd?.();
    options?.onError?.(event);
  };

  window.speechSynthesis.speak(utterance);
}

// Stop any currently playing speech
export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

// Check speech recognition support
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
}

// Create Speech Recognition instance
export function createSpeechRecognizer(
  langCode: string,
  accentCode?: string,
  callbacks?: {
    onResult?: (transcript: string, isFinal: boolean) => void;
    onError?: (error: any) => void;
    onEnd?: () => void;
    onStart?: () => void;
  }
) {
  if (!isSpeechRecognitionSupported()) return null;

  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const recognition = new SpeechRecognition();

  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = accentCode || (langCode === "en" ? "en-US" : langCode === "pt" ? "pt-BR" : langCode);

  recognition.onstart = () => {
    callbacks?.onStart?.();
  };

  recognition.onresult = (event: any) => {
    let interim = "";
    let final = "";

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        final += event.results[i][0].transcript;
      } else {
        interim += event.results[i][0].transcript;
      }
    }

    if (final) {
      callbacks?.onResult?.(final, true);
    } else if (interim) {
      callbacks?.onResult?.(interim, false);
    }
  };

  recognition.onerror = (event: any) => {
    callbacks?.onError?.(event);
  };

  recognition.onend = () => {
    callbacks?.onEnd?.();
  };

  return recognition;
}
