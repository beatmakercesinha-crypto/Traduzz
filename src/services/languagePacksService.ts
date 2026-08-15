import { LanguagePack } from "../types";
import { SUPPORTED_LANGUAGES } from "../data/languages";

const STORAGE_KEY = "lingua_voice_language_packs";

const DEFAULT_PACKS: LanguagePack[] = SUPPORTED_LANGUAGES.map((lang) => ({
  id: `pack-${lang.code}`,
  langCode: lang.code,
  name: lang.name,
  nativeName: lang.nativeName,
  flag: lang.flag,
  sizeMB: lang.code === "pt" || lang.code === "en" || lang.code === "es" ? 34.5 : 42.0,
  downloaded: lang.code === "pt" || lang.code === "en", // default pre-installed core packs
  version: "2.4.0",
  entriesCount: lang.code === "pt" || lang.code === "en" ? 12500 : 8400,
  lastUpdated: Date.now() - 86400000 * 3,
}));

export function loadLanguagePacks(): LanguagePack[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PACKS));
      return DEFAULT_PACKS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_PACKS;
  }
}

export function saveLanguagePacks(packs: LanguagePack[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(packs));
  } catch (err) {
    console.error("Falha ao salvar pacotes de idiomas", err);
  }
}

export function isLanguageDownloaded(langCode: string): boolean {
  if (langCode === "auto") return true;
  const packs = loadLanguagePacks();
  const pack = packs.find((p) => p.langCode === langCode);
  return pack ? pack.downloaded : false;
}
