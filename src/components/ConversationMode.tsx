import React, { useState, useRef } from "react";
import { Language, TTSSettings } from "../types";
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
  Mic,
  MicOff,
  Volume2,
  Trash2,
  ArrowRightLeft,
  WifiOff,
  Sparkles,
  RotateCcw,
  MessageSquare,
} from "lucide-react";

interface ConversationMessage {
  id: string;
  sender: "personA" | "personB";
  originalText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  timestamp: number;
}

interface ConversationModeProps {
  isOfflineMode: boolean;
  ttsSettings: TTSSettings;
  onOpenVoiceSettings: () => void;
}

export const ConversationMode: React.FC<ConversationModeProps> = ({
  isOfflineMode,
  ttsSettings,
  onOpenVoiceSettings,
}) => {
  const [langA, setLangA] = useState("pt");
  const [langB, setLangB] = useState("en");

  const [activeSpeaker, setActiveSpeaker] = useState<"personA" | "personB" | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const [isSelectorAOpen, setIsSelectorAOpen] = useState(false);
  const [isSelectorBOpen, setIsSelectorBOpen] = useState(false);

  const recognizerRef = useRef<any>(null);

  const langAObj = getLanguageByCode(langA);
  const langBObj = getLanguageByCode(langB);

  const handleTranslateAndSpeak = async (
    text: string,
    sender: "personA" | "personB",
    src: string,
    tgt: string
  ) => {
    let translated = "";

    if (isOfflineMode) {
      const res = translateOffline(text, src, tgt);
      translated = res.translatedText;
    } else {
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            sourceLang: src,
            targetLang: tgt,
            formality: "neutral",
          }),
        });
        const data = await response.json();
        translated = data.translatedText || translateOffline(text, src, tgt).translatedText;
      } catch {
        translated = translateOffline(text, src, tgt).translatedText;
      }
    }

    const newMsg: ConversationMessage = {
      id: `conv_${Date.now()}`,
      sender,
      originalText: text,
      translatedText: translated,
      sourceLang: src,
      targetLang: tgt,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, newMsg]);

    // Save to history
    addHistoryRecord(text, translated, src, tgt, isOfflineMode);

    // Automatically speak the translated text in target language
    if (translated) {
      setSpeakingMessageId(newMsg.id);
      await speakText(translated, tgt, {
        accentCode: ttsSettings.preferredAccents[tgt],
        speed: ttsSettings.speed,
        pitch: ttsSettings.pitch,
        onEnd: () => setSpeakingMessageId(null),
        onError: () => setSpeakingMessageId(null),
      });
    }
  };

  const handleStartListening = (speaker: "personA" | "personB") => {
    if (activeSpeaker === speaker) {
      if (recognizerRef.current) recognizerRef.current.stop();
      setActiveSpeaker(null);
      return;
    }

    stopSpeaking();
    setSpeakingMessageId(null);

    if (!isSpeechRecognitionSupported()) {
      alert("Reconhecimento de voz não suportado neste navegador.");
      return;
    }

    const currentSrc = speaker === "personA" ? langA : langB;
    const currentTgt = speaker === "personA" ? langB : langA;
    const accent = ttsSettings.preferredAccents[currentSrc] || currentSrc;

    const recognizer = createSpeechRecognizer(currentSrc, accent, {
      onStart: () => {
        setActiveSpeaker(speaker);
        setInterimTranscript("");
      },
      onResult: (transcript, isFinal) => {
        if (isFinal) {
          setActiveSpeaker(null);
          setInterimTranscript("");
          handleTranslateAndSpeak(transcript, speaker, currentSrc, currentTgt);
        } else {
          setInterimTranscript(transcript);
        }
      },
      onError: (err) => {
        console.warn("Erro no reconhecimento de voz:", err);
        setActiveSpeaker(null);
      },
      onEnd: () => {
        setActiveSpeaker(null);
      },
    });

    if (recognizer) {
      recognizerRef.current = recognizer;
      try {
        recognizer.start();
      } catch (e) {
        console.error(e);
        setActiveSpeaker(null);
      }
    }
  };

  const handleReplaySpeech = async (msg: ConversationMessage) => {
    if (speakingMessageId === msg.id) {
      stopSpeaking();
      setSpeakingMessageId(null);
      return;
    }

    setSpeakingMessageId(msg.id);
    await speakText(msg.translatedText, msg.targetLang, {
      accentCode: ttsSettings.preferredAccents[msg.targetLang],
      speed: ttsSettings.speed,
      pitch: ttsSettings.pitch,
      onEnd: () => setSpeakingMessageId(null),
      onError: () => setSpeakingMessageId(null),
    });
  };

  return (
    <div id="conversation-mode-container" className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      {/* Top Header & Language Pair config */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">
              Modo Conversação Bilíngue
            </h3>
            <p className="text-xs text-slate-500">
              Tradução simultânea de voz entre 2 pessoas em tempo real
            </p>
          </div>
        </div>

        {/* Language pickers */}
        <div className="flex items-center gap-2">
          <button
            id="conv-lang-a-btn"
            onClick={() => setIsSelectorAOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
          >
            <span>{langAObj.flag}</span>
            <span>{langAObj.name}</span>
          </button>

          <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />

          <button
            id="conv-lang-b-btn"
            onClick={() => setIsSelectorBOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
          >
            <span>{langBObj.flag}</span>
            <span>{langBObj.name}</span>
          </button>

          {messages.length > 0 && (
            <button
              id="clear-conversation-btn"
              onClick={() => setMessages([])}
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors ml-2"
              title="Limpar conversa"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Transcript Timeline */}
      <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 min-h-[340px] max-h-[460px] overflow-y-auto space-y-3">
        {messages.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center space-y-2 text-slate-400">
            <Mic className="w-8 h-8 text-indigo-400/60 animate-bounce" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Pressione o microfone correspondente para começar a falar
            </p>
            <p className="text-xs max-w-sm">
              Cada pessoa fala no seu idioma e o aplicativo traduzirá e pronunciará a resposta automaticamente.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isPersonA = msg.sender === "personA";
            const senderLang = getLanguageByCode(msg.sourceLang);
            const targetLang = getLanguageByCode(msg.targetLang);
            const isSpeakingThis = speakingMessageId === msg.id;

            return (
              <div
                key={msg.id}
                id={`conv-msg-${msg.id}`}
                className={`flex flex-col max-w-[85%] ${
                  isPersonA ? "mr-auto items-start" : "ml-auto items-end"
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-1 px-1">
                  <span>{senderLang.flag}</span>
                  <span className="font-semibold">{isPersonA ? "Pessoa A" : "Pessoa B"}</span>
                  <span>({senderLang.name} → {targetLang.name})</span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl space-y-1.5 shadow-2xs ${
                    isPersonA
                      ? "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-tl-xs"
                      : "bg-indigo-600 text-white rounded-tr-xs"
                  }`}
                >
                  <p className={`text-xs ${isPersonA ? "text-slate-500" : "text-indigo-100"} italic`}>
                    &quot;{msg.originalText}&quot;
                  </p>
                  <p className="text-sm font-semibold leading-relaxed">
                    {msg.translatedText}
                  </p>
                </div>

                <button
                  id={`replay-conv-${msg.id}`}
                  onClick={() => handleReplaySpeech(msg)}
                  className="flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline mt-1 px-1"
                >
                  <Volume2 className="w-3 h-3" />
                  {isSpeakingThis ? "Falando..." : "Ouvir novamente"}
                </button>
              </div>
            );
          })
        )}

        {/* Live speaking indicator in transcript with real-time waveform */}
        {activeSpeaker && (
          <div className="pt-2">
            <VoiceWaveVisualizer
              isActive={!!activeSpeaker}
              variant="banner"
              color={activeSpeaker === "personA" ? "indigo" : "emerald"}
              label={`Ouvindo ${activeSpeaker === "personA" ? `Pessoa A (${langAObj.name})` : `Pessoa B (${langBObj.name})`}...`}
              interimText={interimTranscript}
              onStop={() => handleStartListening(activeSpeaker)}
            />
          </div>
        )}
      </div>

      {/* Dual Big Push-to-Talk Microphone Buttons (Split Floor) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Person A Mic */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{langAObj.flag}</span>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Pessoa A ({langAObj.name})
              </span>
            </div>
            {activeSpeaker === "personA" && (
              <VoiceWaveVisualizer isActive={true} variant="inline" color="indigo" label="Gravando" />
            )}
          </div>

          <button
            id="mic-person-a-btn"
            onClick={() => handleStartListening("personA")}
            className={`w-full py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-3 transition-all shadow-md ${
              activeSpeaker === "personA"
                ? "bg-rose-600 text-white animate-pulse"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {activeSpeaker === "personA" ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span>{activeSpeaker === "personA" ? "Ouvindo... (Clique para parar)" : `Falar em ${langAObj.name}`}</span>
          </button>
        </div>

        {/* Person B Mic */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{langBObj.flag}</span>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Pessoa B ({langBObj.name})
              </span>
            </div>
            {activeSpeaker === "personB" && (
              <VoiceWaveVisualizer isActive={true} variant="inline" color="emerald" label="Gravando" />
            )}
          </div>

          <button
            id="mic-person-b-btn"
            onClick={() => handleStartListening("personB")}
            className={`w-full py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-3 transition-all shadow-md ${
              activeSpeaker === "personB"
                ? "bg-rose-600 text-white animate-pulse"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {activeSpeaker === "personB" ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span>{activeSpeaker === "personB" ? "Ouvindo... (Clique para parar)" : `Falar em ${langBObj.name}`}</span>
          </button>
        </div>
      </div>

      {/* Language Modals */}
      <LanguageSelector
        isOpen={isSelectorAOpen}
        onClose={() => setIsSelectorAOpen(false)}
        selectedCode={langA}
        onSelect={(c) => setLangA(c)}
        allowAuto={false}
        title="Idioma da Pessoa A"
        isOfflineMode={isOfflineMode}
      />
      <LanguageSelector
        isOpen={isSelectorBOpen}
        onClose={() => setIsSelectorBOpen(false)}
        selectedCode={langB}
        onSelect={(c) => setLangB(c)}
        allowAuto={false}
        title="Idioma da Pessoa B"
        isOfflineMode={isOfflineMode}
      />
    </div>
  );
};
