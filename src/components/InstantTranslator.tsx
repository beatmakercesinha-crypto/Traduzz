import React, { useState, useEffect, useRef, useCallback } from "react";
import { Language, TranslationResponse, FormalityLevel, TTSSettings } from "../types";
import { SUPPORTED_LANGUAGES, getLanguageByCode } from "../data/languages";
import { LanguageSelector } from "./LanguageSelector";
import { VoiceWaveVisualizer } from "./VoiceWaveVisualizer";
import { translateOffline } from "../services/offlineTranslator";
import {
  speakText,
  stopSpeaking,
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
} from "../services/speechService";
import { addHistoryRecord } from "../services/historyService";
import {
  ArrowLeftRight,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Star,
  Sparkles,
  WifiOff,
  X,
  SlidersHorizontal,
  Layers,
  Info,
} from "lucide-react";

interface InstantTranslatorProps {
  isOfflineMode: boolean;
  ttsSettings: TTSSettings;
  onOpenVoiceSettings: () => void;
  onOpenPacksModal: () => void;
  initialSourceText?: string;
  initialSourceLang?: string;
  initialTargetLang?: string;
}

export const InstantTranslator: React.FC<InstantTranslatorProps> = ({
  isOfflineMode,
  ttsSettings,
  onOpenVoiceSettings,
  onOpenPacksModal,
  initialSourceText = "",
  initialSourceLang = "auto",
  initialTargetLang = "en",
}) => {
  const [sourceText, setSourceText] = useState(initialSourceText);
  const [sourceLang, setSourceLang] = useState(initialSourceLang);
  const [targetLang, setTargetLang] = useState(initialTargetLang);
  const [formality, setFormality] = useState<FormalityLevel>("neutral");

  const [translationResult, setTranslationResult] = useState<TranslationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [detectedLangCode, setDetectedLangCode] = useState<string | null>(null);

  // Audio / Mic states
  const [isListening, setIsListening] = useState(false);
  const [speechInterim, setSpeechInterim] = useState("");
  const [isSpeakingSource, setIsSpeakingSource] = useState(false);
  const [isSpeakingTarget, setIsSpeakingTarget] = useState(false);

  // UI status
  const [isCopied, setIsCopied] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);

  // Modals for language selection
  const [isSourceSelectorOpen, setIsSourceSelectorOpen] = useState(false);
  const [isTargetSelectorOpen, setIsTargetSelectorOpen] = useState(false);

  const recognitionRef = useRef<any>(null);
  const debounceTimerRef = useRef<any>(null);

  // Update if initial props change (from history click)
  useEffect(() => {
    if (initialSourceText) {
      setSourceText(initialSourceText);
      if (initialSourceLang) setSourceLang(initialSourceLang);
      if (initialTargetLang) setTargetLang(initialTargetLang);
    }
  }, [initialSourceText, initialSourceLang, initialTargetLang]);

  // Translation handler
  const handleTranslate = useCallback(
    async (textToTranslate: string, sLang: string, tLang: string, form: FormalityLevel) => {
      if (!textToTranslate || textToTranslate.trim().length === 0) {
        setTranslationResult(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      // If in offline mode, execute offline engine immediately
      if (isOfflineMode) {
        const offlineRes = translateOffline(textToTranslate, sLang, tLang);
        setTranslationResult(offlineRes);
        setDetectedLangCode(offlineRes.detectedSourceLang || null);
        setIsLoading(false);

        // Save to history
        const saved = addHistoryRecord(
          textToTranslate,
          offlineRes.translatedText,
          sLang === "auto" ? offlineRes.detectedSourceLang || "pt" : sLang,
          tLang,
          true,
          offlineRes.phonetic,
          offlineRes.alternatives
        );
        setLastSavedId(saved.id);

        if (ttsSettings.autoSpeak && offlineRes.translatedText) {
          speakText(offlineRes.translatedText, tLang, {
            accentCode: ttsSettings.preferredAccents[tLang],
            speed: ttsSettings.speed,
            pitch: ttsSettings.pitch,
          });
        }
        return;
      }

      // Online translation via Gemini backend
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: textToTranslate,
            sourceLang: sLang,
            targetLang: tLang,
            formality: form,
          }),
        });

        if (!response.ok) {
          throw new Error("Falha na chamada da API");
        }

        const data = await response.json();
        if (data.success && data.translatedText) {
          setTranslationResult(data);
          setDetectedLangCode(data.detectedSourceLang || null);

          // Save to history
          const saved = addHistoryRecord(
            textToTranslate,
            data.translatedText,
            sLang === "auto" ? data.detectedSourceLang || "pt" : sLang,
            tLang,
            false,
            data.phonetic,
            data.alternatives
          );
          setLastSavedId(saved.id);

          if (ttsSettings.autoSpeak && data.translatedText) {
            speakText(data.translatedText, tLang, {
              accentCode: ttsSettings.preferredAccents[tLang],
              speed: ttsSettings.speed,
              pitch: ttsSettings.pitch,
            });
          }
        } else {
          // Fallback to local offline dictionary
          const fallbackRes = translateOffline(textToTranslate, sLang, tLang);
          setTranslationResult(fallbackRes);
          setDetectedLangCode(fallbackRes.detectedSourceLang || null);

          addHistoryRecord(
            textToTranslate,
            fallbackRes.translatedText,
            sLang === "auto" ? fallbackRes.detectedSourceLang || "pt" : sLang,
            tLang,
            true,
            fallbackRes.phonetic,
            fallbackRes.alternatives
          );
        }
      } catch (err) {
        // Seamless fallback to offline dictionary
        const fallbackRes = translateOffline(textToTranslate, sLang, tLang);
        setTranslationResult(fallbackRes);
        setDetectedLangCode(fallbackRes.detectedSourceLang || null);

        addHistoryRecord(
          textToTranslate,
          fallbackRes.translatedText,
          sLang === "auto" ? fallbackRes.detectedSourceLang || "pt" : sLang,
          tLang,
          true,
          fallbackRes.phonetic,
          fallbackRes.alternatives
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isOfflineMode, ttsSettings]
  );

  // Debounced translation as user types
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!sourceText.trim()) {
      setTranslationResult(null);
      setIsLoading(false);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      handleTranslate(sourceText, sourceLang, targetLang, formality);
    }, 500);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [sourceText, sourceLang, targetLang, formality, handleTranslate]);

  // Voice speech recognition
  const handleToggleVoiceInput = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      alert("Reconhecimento de voz não é suportado pelo seu navegador atual.");
      return;
    }

    const effectiveLang = sourceLang === "auto" ? "pt" : sourceLang;
    const accent = ttsSettings.preferredAccents[effectiveLang];

    const recognizer = createSpeechRecognizer(effectiveLang, accent, {
      onStart: () => {
        setIsListening(true);
        setSpeechInterim("");
      },
      onResult: (transcript, isFinal) => {
        if (isFinal) {
          setSourceText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setSpeechInterim("");
          setIsListening(false);
        } else {
          setSpeechInterim(transcript);
        }
      },
      onError: (err) => {
        console.warn("Erro no microfone:", err);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });

    if (recognizer) {
      recognitionRef.current = recognizer;
      try {
        recognizer.start();
      } catch (e) {
        console.error("Falha ao iniciar microfone", e);
        setIsListening(false);
      }
    }
  };

  // Text to speech for source text
  const handleSpeakSource = async () => {
    if (isSpeakingSource) {
      stopSpeaking();
      setIsSpeakingSource(false);
      return;
    }

    const langToSpeak = sourceLang === "auto" ? (detectedLangCode || "pt") : sourceLang;
    setIsSpeakingSource(true);
    await speakText(sourceText, langToSpeak, {
      accentCode: ttsSettings.preferredAccents[langToSpeak],
      speed: ttsSettings.speed,
      pitch: ttsSettings.pitch,
      onEnd: () => setIsSpeakingSource(false),
      onError: () => setIsSpeakingSource(false),
    });
  };

  // Text to speech for translated text
  const handleSpeakTarget = async () => {
    if (!translationResult?.translatedText) return;

    if (isSpeakingTarget) {
      stopSpeaking();
      setIsSpeakingTarget(false);
      return;
    }

    setIsSpeakingTarget(true);
    await speakText(translationResult.translatedText, targetLang, {
      accentCode: ttsSettings.preferredAccents[targetLang],
      speed: ttsSettings.speed,
      pitch: ttsSettings.pitch,
      onEnd: () => setIsSpeakingTarget(false),
      onError: () => setIsSpeakingTarget(false),
    });
  };

  // Swap languages
  const handleSwapLanguages = () => {
    if (sourceLang === "auto") {
      const newSource = targetLang;
      const newTarget = detectedLangCode || "pt";
      setSourceLang(newSource);
      setTargetLang(newTarget);
      if (translationResult?.translatedText) {
        setSourceText(translationResult.translatedText);
      }
    } else {
      const oldSource = sourceLang;
      const oldTarget = targetLang;
      setSourceLang(oldTarget);
      setTargetLang(oldSource);
      if (translationResult?.translatedText) {
        setSourceText(translationResult.translatedText);
      }
    }
  };

  const handleCopy = () => {
    if (translationResult?.translatedText) {
      navigator.clipboard.writeText(translationResult.translatedText);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const sourceLangObj = getLanguageByCode(sourceLang);
  const targetLangObj = getLanguageByCode(targetLang);
  const detectedObj = detectedLangCode ? getLanguageByCode(detectedLangCode) : null;

  return (
    <div id="instant-translator-workspace" className="max-w-5xl mx-auto space-y-4 animate-fade-in">
      {/* Top Controls: Language Bars & Formality & Settings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Languages Switcher Row */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
          {/* Source Language Button */}
          <button
            id="open-source-language-selector-btn"
            onClick={() => setIsSourceSelectorOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-all shadow-2xs"
          >
            <span className="text-lg leading-none">{sourceLangObj.flag}</span>
            <span>{sourceLangObj.name}</span>
            {sourceLang === "auto" && detectedObj && (
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-normal">
                ({detectedObj.name})
              </span>
            )}
          </button>

          {/* Swap Button */}
          <button
            id="swap-languages-btn"
            onClick={handleSwapLanguages}
            className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors border border-transparent hover:border-indigo-200"
            title="Trocar idiomas de origem e destino"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          {/* Target Language Button */}
          <button
            id="open-target-language-selector-btn"
            onClick={() => setIsTargetSelectorOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-all shadow-2xs"
          >
            <span className="text-lg leading-none">{targetLangObj.flag}</span>
            <span>{targetLangObj.name}</span>
          </button>
        </div>

        {/* Formality level & Quick Voice Settings */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {/* Formality pills */}
          {!isOfflineMode && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-medium">
              <button
                id="formality-neutral-btn"
                onClick={() => setFormality("neutral")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  formality === "neutral"
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                Neutro
              </button>
              <button
                id="formality-formal-btn"
                onClick={() => setFormality("formal")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  formality === "formal"
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                Formal
              </button>
              <button
                id="formality-informal-btn"
                onClick={() => setFormality("informal")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  formality === "informal"
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                Informal
              </button>
            </div>
          )}

          {/* Quick Voice Settings Trigger */}
          <button
            id="trigger-voice-settings-btn"
            onClick={onOpenVoiceSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
            title="Configurar velocidade da voz e sotaques"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">Voz ({ttsSettings.speed}x)</span>
          </button>
        </div>
      </div>

      {/* Real-time Voice Waveform Banner when listening */}
      {isListening && (
        <VoiceWaveVisualizer
          isActive={isListening}
          variant="banner"
          color="indigo"
          label={`Ouvindo voz em ${sourceLangObj.name}...`}
          interimText={speechInterim}
          onStop={handleToggleVoiceInput}
        />
      )}

      {/* Main Split Cards Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Source Text Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[280px] focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400 transition-all">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {sourceLangObj.name}
              </span>
              {sourceText.length > 0 && (
                <button
                  id="clear-source-text-btn"
                  onClick={() => {
                    setSourceText("");
                    setTranslationResult(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md transition-colors"
                  title="Limpar texto"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <textarea
              id="source-translation-textarea"
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Digite o texto ou use o microfone para falar..."
              rows={6}
              className="w-full bg-transparent text-slate-900 dark:text-white placeholder-slate-400 text-base sm:text-lg resize-none focus:outline-none leading-relaxed"
            />

            {/* Interim live speech transcript */}
            {isListening && speechInterim && (
              <div className="text-xs text-indigo-600 dark:text-indigo-400 italic bg-indigo-50/50 dark:bg-indigo-950/40 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900 flex items-center justify-between gap-2">
                <span>Ouvindo: &quot;{speechInterim}&quot;</span>
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
              </div>
            )}
          </div>

          {/* Bottom actions for Source Card */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              {/* Mic Button */}
              <button
                id="voice-input-mic-btn"
                onClick={handleToggleVoiceInput}
                className={`p-2.5 rounded-xl transition-all flex items-center gap-2 ${
                  isListening
                    ? "bg-rose-600 text-white shadow-md animate-pulse"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700"
                }`}
                title={isListening ? "Parar gravação" : "Falar em voz alta"}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {isListening && <span className="text-xs font-semibold">Ouvindo...</span>}
              </button>

              {/* Speak Source Text */}
              {sourceText.trim().length > 0 && (
                <button
                  id="speak-source-btn"
                  onClick={handleSpeakSource}
                  className={`p-2.5 rounded-xl transition-colors ${
                    isSpeakingSource
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                  title="Ouvir texto original"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}

              {isListening && (
                <VoiceWaveVisualizer
                  isActive={isListening}
                  variant="inline"
                  color="rose"
                  label="Áudio Ativo"
                />
              )}
            </div>

            <div className="text-xs text-slate-400 font-mono">
              {sourceText.length} caracteres
            </div>
          </div>
        </div>

        {/* Translated Text Card */}
        <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[280px]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {targetLangObj.name}
                </span>

                {translationResult?.isOffline ? (
                  <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                    <WifiOff className="w-2.5 h-2.5" /> Motor Offline
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40">
                    <Sparkles className="w-2.5 h-2.5" /> IA Gemini
                  </span>
                )}
              </div>

              {isLoading && (
                <div className="flex items-center gap-1.5 text-xs text-indigo-500 font-medium">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                  Traduzindo...
                </div>
              )}
            </div>

            {/* Main translation output */}
            <div className="min-h-[120px]">
              {translationResult?.translatedText ? (
                <div className="space-y-2">
                  <p className="text-slate-900 dark:text-white text-base sm:text-lg font-medium leading-relaxed">
                    {translationResult.translatedText}
                  </p>

                  {/* Phonetic guide / pronunciation assistance */}
                  {translationResult.phonetic && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-100/70 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-xs font-mono">
                      <span>Pronúncia:</span>
                      <strong>{translationResult.phonetic}</strong>
                    </div>
                  )}

                  {/* Grammatical notes */}
                  {translationResult.grammaticalNotes && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 bg-white/60 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200/50 dark:border-slate-700/50 flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                      <span>{translationResult.grammaticalNotes}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-slate-400 dark:text-slate-500 text-base italic">
                  {isLoading ? "Processando tradução instantânea..." : "A tradução aparecerá aqui automaticamente..."}
                </p>
              )}
            </div>
          </div>

          {/* Bottom actions for Target Card */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200/80 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              {/* Text to speech read aloud */}
              <button
                id="speak-target-btn"
                onClick={handleSpeakTarget}
                disabled={!translationResult?.translatedText}
                className={`p-2.5 rounded-xl transition-colors flex items-center gap-1.5 ${
                  isSpeakingTarget
                    ? "bg-indigo-600 text-white shadow-sm"
                    : translationResult?.translatedText
                    ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100"
                    : "bg-slate-200/50 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                }`}
                title="Ouvir tradução em voz alta no idioma de destino"
              >
                <Volume2 className="w-4 h-4" />
                <span className="text-xs font-semibold">
                  {isSpeakingTarget ? "Falando..." : "Ouvir Tradução"}
                </span>
              </button>

              {isSpeakingTarget && (
                <VoiceWaveVisualizer isActive={isSpeakingTarget} color="bg-indigo-500" label="Reproduzindo..." />
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Copy button */}
              <button
                id="copy-translation-btn"
                onClick={handleCopy}
                disabled={!translationResult?.translatedText}
                className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-40"
                title="Copiar tradução"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Alternative Phrasings Banner */}
      {translationResult?.alternatives && translationResult.alternatives.length > 1 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            Outras formas de dizer:
          </div>
          <div className="flex flex-wrap gap-2">
            {translationResult.alternatives.slice(0, 3).map((alt, idx) => (
              <button
                key={idx}
                id={`alternative-phrase-btn-${idx}`}
                onClick={() => {
                  setTranslationResult((prev) => (prev ? { ...prev, translatedText: alt } : null));
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs text-slate-700 dark:text-slate-300 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                &quot;{alt}&quot;
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Language Modals */}
      <LanguageSelector
        isOpen={isSourceSelectorOpen}
        onClose={() => setIsSourceSelectorOpen(false)}
        selectedCode={sourceLang}
        onSelect={(code) => setSourceLang(code)}
        allowAuto={true}
        title="Idioma de Origem"
        isOfflineMode={isOfflineMode}
      />

      <LanguageSelector
        isOpen={isTargetSelectorOpen}
        onClose={() => setIsTargetSelectorOpen(false)}
        selectedCode={targetLang}
        onSelect={(code) => setTargetLang(code)}
        allowAuto={false}
        title="Idioma de Destino"
        isOfflineMode={isOfflineMode}
      />
    </div>
  );
};
