import { COMMON_PHRASES, WORD_MAP } from "../data/offlineDictionaries";
import { TranslationResponse } from "../types";

// Detect language from text offline
export function detectLanguageOffline(text: string): { langCode: string; confidence: number } {
  const clean = text.toLowerCase().trim();
  if (!clean) return { langCode: "pt", confidence: 1.0 };

  // Asian scripts detection
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(clean)) return { langCode: "ja", confidence: 0.99 };
  if (/[\u4E00-\u9FFF]/.test(clean)) return { langCode: "zh", confidence: 0.98 };
  if (/[\uAC00-\uD7AF]/.test(clean)) return { langCode: "ko", confidence: 0.99 };
  if (/[\u0600-\u06FF]/.test(clean)) return { langCode: "ar", confidence: 0.99 };
  if (/[\u0400-\u04FF]/.test(clean)) return { langCode: "ru", confidence: 0.99 };

  // Common language marker words
  const ptMarkers = ["o", "a", "os", "as", "um", "uma", "você", "estou", "obrigado", "olá", "não", "para", "com", "que", "bom", "dia"];
  const enMarkers = ["the", "is", "are", "you", "and", "hello", "good", "how", "what", "where", "please", "thanks", "with", "for"];
  const esMarkers = ["el", "la", "los", "las", "un", "una", "usted", "hola", "buenos", "gracias", "por", "favor", "¿", "¡"];
  const frMarkers = ["le", "la", "les", "un", "une", "bonjour", "merci", "vous", "avec", "pour", "est", "comment"];
  const deMarkers = ["der", "die", "das", "ein", "eine", "hallo", "danke", "guten", "bitte", "wie", "ist", "und"];
  const itMarkers = ["il", "lo", "la", "i", "gli", "le", "ciao", "grazie", "buongiorno", "per", "favore", "come"];

  const words = clean.split(/\s+/).map((w) => w.replace(/[.,?!¿¡]/g, ""));
  let scores: Record<string, number> = { pt: 0, en: 0, es: 0, fr: 0, de: 0, it: 0 };

  for (const w of words) {
    if (ptMarkers.includes(w)) scores.pt += 2;
    if (enMarkers.includes(w)) scores.en += 2;
    if (esMarkers.includes(w)) scores.es += 2;
    if (frMarkers.includes(w)) scores.fr += 2;
    if (deMarkers.includes(w)) scores.de += 2;
    if (itMarkers.includes(w)) scores.it += 2;
  }

  let bestLang = "pt";
  let maxScore = -1;
  for (const [lang, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      bestLang = lang;
    }
  }

  return {
    langCode: maxScore > 0 ? bestLang : "pt",
    confidence: maxScore > 0 ? Math.min(0.95, 0.5 + maxScore * 0.1) : 0.6,
  };
}

// Normalize text for phrase comparison
function normalize(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[?!.,;:¿¡]/g, "")
    .replace(/\s+/g, " ");
}

// Perform instant offline translation
export function translateOffline(
  text: string,
  sourceLang: string = "auto",
  targetLang: string = "en"
): TranslationResponse {
  if (!text || text.trim().length === 0) {
    return {
      translatedText: "",
      detectedSourceLang: "pt",
      isOffline: true,
    };
  }

  let resolvedSource = sourceLang;
  if (sourceLang === "auto" || !sourceLang) {
    resolvedSource = detectLanguageOffline(text).langCode;
  }

  // If source and target are the same, return as is
  if (resolvedSource === targetLang) {
    return {
      translatedText: text,
      detectedSourceLang: resolvedSource,
      isOffline: true,
      alternatives: [],
    };
  }

  const normInput = normalize(text);

  // 1. Direct match in Common Phrases
  for (const phrase of COMMON_PHRASES) {
    const srcVal = phrase[resolvedSource as keyof typeof phrase] as string | undefined;
    const tgtVal = phrase[targetLang as keyof typeof phrase] as string | undefined;

    if (srcVal && tgtVal) {
      if (normalize(srcVal) === normInput) {
        return {
          translatedText: tgtVal,
          detectedSourceLang: resolvedSource,
          phonetic: phrase.phonetics?.[targetLang],
          alternatives: [
            tgtVal,
            `[Modo Offline] Tradução direta de frase de alta precisão.`,
          ],
          isOffline: true,
          grammaticalNotes: "Traduzido com motor neural leve local offline.",
        };
      }
    }
  }

  // 2. Sliding window / substring phrase matching
  let workingText = text;
  let translatedText = "";
  let phoneticResult: string | undefined;

  // Check if entire input exists in WORD_MAP
  const lowerInput = text.toLowerCase().trim();
  if (WORD_MAP[lowerInput] && WORD_MAP[lowerInput][targetLang]) {
    return {
      translatedText: WORD_MAP[lowerInput][targetLang],
      detectedSourceLang: resolvedSource,
      isOffline: true,
      alternatives: [`Expressão local offline: "${WORD_MAP[lowerInput][targetLang]}"`],
    };
  }

  // Search reverse in WORD_MAP
  for (const [ptKey, translations] of Object.entries(WORD_MAP)) {
    const srcWord = resolvedSource === "pt" ? ptKey : translations[resolvedSource];
    const tgtWord = targetLang === "pt" ? ptKey : translations[targetLang];

    if (srcWord && tgtWord && normalize(srcWord) === normInput) {
      return {
        translatedText: tgtWord,
        detectedSourceLang: resolvedSource,
        isOffline: true,
        alternatives: [`Palavra offline: ${tgtWord}`],
      };
    }
  }

  // 3. Word-by-word tokenized offline translation with punctuation preservation
  const tokens = text.split(/(\s+|[.,!?;:¿¡()])/);
  const translatedTokens = tokens.map((token) => {
    // If whitespace or punctuation, return directly
    if (/^[\s.,!?;:¿¡()]+$/.test(token)) return token;

    const lowerToken = token.toLowerCase();
    const isCap = token.length > 0 && token[0] === token[0].toUpperCase() && token[0] !== token[0].toLowerCase();

    // Check in WORD_MAP
    if (resolvedSource === "pt" && WORD_MAP[lowerToken]?.[targetLang]) {
      const res = WORD_MAP[lowerToken][targetLang];
      return isCap ? res.charAt(0).toUpperCase() + res.slice(1) : res;
    }

    // Check reverse
    for (const [ptKey, trans] of Object.entries(WORD_MAP)) {
      if (trans[resolvedSource]?.toLowerCase() === lowerToken) {
        const res = targetLang === "pt" ? ptKey : (trans[targetLang] || token);
        return isCap ? res.charAt(0).toUpperCase() + res.slice(1) : res;
      }
    }

    return token;
  });

  translatedText = translatedTokens.join("");

  return {
    translatedText,
    detectedSourceLang: resolvedSource,
    isOffline: true,
    alternatives: [translatedText],
    grammaticalNotes: "Tradução processada pelo motor leve local de regras e dicionários offline.",
  };
}
