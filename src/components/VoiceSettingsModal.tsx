import React, { useState, useEffect } from "react";
import { TTSSettings, Language } from "../types";
import { SUPPORTED_LANGUAGES } from "../data/languages";
import { getAvailableVoices, speakText, stopSpeaking } from "../services/speechService";
import { Volume2, Sliders, X, Play, Square, Sparkles, Check } from "lucide-react";

interface VoiceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: TTSSettings;
  onSave: (settings: TTSSettings) => void;
}

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [currentSettings, setCurrentSettings] = useState<TTSSettings>(settings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isPlayingTest, setIsPlayingTest] = useState(false);
  const [selectedTabLang, setSelectedTabLang] = useState<string>("en");

  useEffect(() => {
    setCurrentSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (isOpen) {
      getAvailableVoices().then((v) => setVoices(v));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSpeedChange = (speed: number) => {
    const updated = { ...currentSettings, speed };
    setCurrentSettings(updated);
    onSave(updated);
  };

  const handlePitchChange = (pitch: number) => {
    const updated = { ...currentSettings, pitch };
    setCurrentSettings(updated);
    onSave(updated);
  };

  const handleAccentChange = (langCode: string, accentCode: string) => {
    const updated = {
      ...currentSettings,
      preferredAccents: {
        ...currentSettings.preferredAccents,
        [langCode]: accentCode,
      },
    };
    setCurrentSettings(updated);
    onSave(updated);
  };

  const handleAutoSpeakToggle = () => {
    const updated = { ...currentSettings, autoSpeak: !currentSettings.autoSpeak };
    setCurrentSettings(updated);
    onSave(updated);
  };

  const handleTestVoice = async () => {
    if (isPlayingTest) {
      stopSpeaking();
      setIsPlayingTest(false);
      return;
    }

    const testPhrases: Record<string, string> = {
      pt: "Olá! Esta é uma demonstração de síntese de voz em português com controle de sotaque e velocidade.",
      en: "Hello! This is a voice preview in English showcasing custom speech speed and accent customization.",
      es: "¡Hola! Esta es una prueba de voz en español con velocidad y acento ajustables.",
      fr: "Bonjour ! Ceci est un aperçu de la synthèse vocale en français.",
      de: "Hallo! Dies ist eine Sprachvorschau auf Deutsch mit angepasster Geschwindigkeit.",
      it: "Ciao! Questa è un'anteprima vocale in italiano.",
      ja: "こんにちは！これは日本語の音声プレビューです。",
      zh: "你好！这是中文语音预览，支持语速与发音定制。",
      ru: "Здравствуйте! Это демонстрация синтеза речи на русском языке.",
      ar: "مرحبا! هذه معاينة صوتية باللغة العربية.",
      ko: "안녕하세요! 이것은 한국어 음성 미리보기입니다.",
    };

    const phrase = testPhrases[selectedTabLang] || testPhrases.pt;
    const accent = currentSettings.preferredAccents[selectedTabLang];

    setIsPlayingTest(true);
    await speakText(phrase, selectedTabLang, {
      accentCode: accent,
      speed: currentSettings.speed,
      pitch: currentSettings.pitch,
      onEnd: () => setIsPlayingTest(false),
      onError: () => setIsPlayingTest(false),
    });
  };

  const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === selectedTabLang) || SUPPORTED_LANGUAGES[0];

  return (
    <div
      id="voice-settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Configurações de Voz & Text-to-Speech
              </h3>
              <p className="text-xs text-slate-500">
                Ajuste velocidade de fala, sotaques regionais e tom de áudio
              </p>
            </div>
          </div>
          <button
            id="close-voice-settings-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Speed Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Velocidade da Fala
              </label>
              <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                {currentSettings.speed}x
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((s) => (
                <button
                  key={s}
                  id={`speed-btn-${s}`}
                  onClick={() => handleSpeedChange(s)}
                  className={`py-2 px-1 text-xs font-medium rounded-xl border transition-all ${
                    currentSettings.speed === s
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* Pitch Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Tom da Voz (Pitch)
              </label>
              <span className="text-xs text-slate-500">
                {currentSettings.pitch < 1 ? "Grave" : currentSettings.pitch > 1 ? "Agudo" : "Natural"} ({currentSettings.pitch})
              </span>
            </div>
            <input
              id="pitch-slider-input"
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              value={currentSettings.pitch}
              onChange={(e) => handlePitchChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>Mais Grave</span>
              <span>Padrão (1.0)</span>
              <span>Mais Agudo</span>
            </div>
          </div>

          {/* Sotaques Regionais por Idioma */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-500" />
              Sotaques Regionais por Idioma
            </h4>

            {/* Language tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  id={`tab-accent-lang-${lang.code}`}
                  onClick={() => setSelectedTabLang(lang.code)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-all ${
                    selectedTabLang === lang.code
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.name}</span>
                </button>
              ))}
            </div>

            {/* Accent options for selected language */}
            <div className="mt-3 p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
              <div className="text-xs font-medium text-slate-500 mb-2">
                Sotaque selecionado para {activeLangObj.name}:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeLangObj.accents.map((acc) => {
                  const isSelected =
                    (currentSettings.preferredAccents[activeLangObj.code] || activeLangObj.speechCode) === acc.code;
                  return (
                    <button
                      key={acc.code}
                      id={`accent-choice-${acc.code}`}
                      onClick={() => handleAccentChange(activeLangObj.code, acc.code)}
                      className={`flex items-center justify-between p-2.5 rounded-lg text-xs font-medium transition-all ${
                        isSelected
                          ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-800"
                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <span>{acc.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Auto Speak Toggle */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Leitura Automática de Traduções
              </div>
              <div className="text-xs text-slate-500">
                Falar automaticamente o resultado após cada tradução
              </div>
            </div>
            <button
              id="auto-speak-toggle-btn"
              onClick={handleAutoSpeakToggle}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                currentSettings.autoSpeak ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  currentSettings.autoSpeak ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Footer with Test Button */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            id="test-voice-btn"
            onClick={handleTestVoice}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
              isPlayingTest
                ? "bg-rose-50 text-rose-600 border-rose-300 dark:bg-rose-950 dark:text-rose-300"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
            }`}
          >
            {isPlayingTest ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Parar Teste
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Testar Voz ({activeLangObj.name})
              </>
            )}
          </button>

          <button
            id="save-voice-settings-btn"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm transition-colors"
          >
            Salvar e Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
