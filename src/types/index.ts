export interface LanguageAccent {
  label: string;
  code: string; // e.g. 'pt-BR', 'pt-PT', 'en-US', 'en-GB'
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  speechCode: string;
  accents: LanguageAccent[];
  defaultVoiceHint?: string;
  supportedOffline?: boolean;
}

export interface TranslationRecord {
  id: string;
  timestamp: number;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  phonetic?: string;
  isFavorite: boolean;
  isOffline: boolean;
  alternatives?: string[];
  grammaticalNotes?: string[];
}

export interface LanguagePack {
  id: string;
  langCode: string;
  name: string;
  nativeName: string;
  flag: string;
  sizeMB: number;
  downloaded: boolean;
  downloadProgress?: number;
  downloading?: boolean;
  version: string;
  entriesCount: number;
  lastUpdated?: number;
}

export interface TTSSettings {
  speed: number; // 0.5 to 2.0
  pitch: number; // 0.5 to 1.5
  volume: number; // 0.0 to 1.0
  autoSpeak: boolean;
  selectedVoiceURI: string;
  preferredAccents: Record<string, string>; // langCode -> accentCode (e.g. 'en' -> 'en-GB')
}

export interface TranslationResponse {
  translatedText: string;
  detectedSourceLang?: string;
  detectedSourceName?: string;
  phonetic?: string;
  alternatives?: string[];
  grammaticalNotes?: string;
  formalityUsed?: string;
  isOffline?: boolean;
}

export type FormalityLevel = "neutral" | "formal" | "informal";
export type AppTab = "translate" | "conversation" | "history" | "packs";
