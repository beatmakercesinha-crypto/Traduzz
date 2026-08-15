import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Lazy initialization of Gemini AI
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Language names dictionary for prompts
const LANGUAGE_NAMES: Record<string, string> = {
  pt: "Portuguese (Português)",
  en: "English (Inglês)",
  es: "Spanish (Español)",
  fr: "French (Français)",
  de: "German (Deutsch)",
  it: "Italian (Italiano)",
  ja: "Japanese (日本語)",
  zh: "Mandarin Chinese (中文)",
  ru: "Russian (Русский)",
  ar: "Arabic (العربية)",
  ko: "Korean (한국어)",
};

// In-memory cache for recent translations to save quota and speed up responses
const translationCache = new Map<string, any>();
const MAX_CACHE_SIZE = 500;

function getCacheKey(text: string, sourceLang: string, targetLang: string, formality: string): string {
  return `${sourceLang}->${targetLang}:${formality}:${text.trim().toLowerCase()}`;
}

// API: Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// API: Instant Translation with Gemini AI
app.post("/api/translate", async (req, res) => {
  try {
    const { text, sourceLang = "auto", targetLang = "pt", formality = "neutral", context } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "O texto para tradução é obrigatório." });
    }

    // Check cache first
    const cacheKey = getCacheKey(text, sourceLang, targetLang, formality);
    if (translationCache.has(cacheKey)) {
      const cached = translationCache.get(cacheKey);
      return res.json({
        ...cached,
        cached: true,
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        success: false,
        fallback: true,
        error: "GEMINI_API_KEY não configurada no servidor. Usando motor offline local.",
      });
    }

    const targetName = LANGUAGE_NAMES[targetLang] || targetLang;
    const sourceName = sourceLang === "auto" ? "auto-detect the language" : (LANGUAGE_NAMES[sourceLang] || sourceLang);

    const systemPrompt = `You are a world-class professional translator and linguist.
Translate the provided text accurately, naturally, and contextually from ${sourceName} to ${targetName}.
Formality style: ${formality}.
Context hint: ${context || "general conversation"}.

You must return structured JSON matching this exact schema:
- translatedText: accurate translation
- detectedSourceLang: 2-letter code of detected language (e.g. 'pt', 'en', 'es', 'fr', 'de', 'it', 'ja', 'zh', 'ru', 'ar', 'ko')
- detectedSourceName: full name of detected language
- phonetic: phonetic guide or romanization (e.g. IPA or Pinyin/Romaji if target is Asian language, or pronunciation aid)
- alternatives: list of 2-3 alternative natural ways to say this
- grammaticalNotes: short helpful explanation or cultural note if relevant (in Portuguese or English)
- formalityUsed: "formal" | "informal" | "neutral"`;

    const candidateModels = ["gemini-3.7-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
    let lastErrorMessage = "";
    let responseText: string | null = null;
    let successfulModel = "";
    let isRateLimited = false;

    for (const modelName of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: `Translate this text: """${text}"""`,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translatedText: { type: Type.STRING, description: "The main translated text" },
                detectedSourceLang: { type: Type.STRING, description: "2-letter language code" },
                detectedSourceName: { type: Type.STRING, description: "Full language name" },
                phonetic: { type: Type.STRING, description: "Phonetic pronunciation or romanization" },
                alternatives: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Alternative phrasing options",
                },
                grammaticalNotes: { type: Type.STRING, description: "Brief grammar/cultural insight" },
                formalityUsed: { type: Type.STRING, description: "Level of formality" },
              },
              required: ["translatedText", "detectedSourceLang"],
            },
          },
        });

        if (response.text) {
          responseText = response.text;
          successfulModel = modelName;
          break;
        }
      } catch (err: any) {
        lastErrorMessage = err?.message || String(err);
        if (lastErrorMessage.includes("429") || lastErrorMessage.includes("quota") || lastErrorMessage.includes("RESOURCE_EXHAUSTED")) {
          isRateLimited = true;
          // Quota exhausted on this model, try next without noisy logging
          continue;
        }
        // Small delay before trying next model
        await new Promise((r) => setTimeout(r, 200));
      }
    }

    if (!responseText) {
      // Return a graceful fallback response so frontend switches seamlessly to local offline engine
      return res.json({
        success: false,
        fallback: true,
        isRateLimited,
        message: isRateLimited
          ? "Cota da API temporariamente atingida. Alternando automaticamente para o motor local offline."
          : "Serviço de IA temporariamente indisponível. Alternando para o motor local offline.",
      });
    }

    const parsed = JSON.parse(responseText);
    const resultPayload = {
      success: true,
      ...parsed,
      targetLang,
      modelUsed: successfulModel,
    };

    // Store in cache
    if (translationCache.size > MAX_CACHE_SIZE) {
      const firstKey = translationCache.keys().next().value;
      if (firstKey) translationCache.delete(firstKey);
    }
    translationCache.set(cacheKey, resultPayload);

    return res.json(resultPayload);
  } catch (error: any) {
    return res.json({
      success: false,
      fallback: true,
      error: error?.message || "Erro no processamento da IA.",
    });
  }
});

// API: Download full extended offline dictionary pack
app.get("/api/packs/:langCode", (req, res) => {
  const { langCode } = req.params;
  // Send back metadata and base dictionary for offline installation
  res.json({
    langCode,
    version: "2.4.0",
    name: LANGUAGE_NAMES[langCode] || langCode,
    generatedAt: new Date().toISOString(),
  });
});

// Setup Vite / Static handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Translate Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
