import React, { useState, useEffect } from "react";
import { AppTab, TranslationRecord, TTSSettings, LanguagePack } from "./types";
import { Header } from "./components/Header";
import { InstantTranslator } from "./components/InstantTranslator";
import { ConversationMode } from "./components/ConversationMode";
import { HistoryPanel } from "./components/HistoryPanel";
import { VoiceSettingsModal } from "./components/VoiceSettingsModal";
import { LanguagePacksModal } from "./components/LanguagePacksModal";
import { OfflineNotificationBanner } from "./components/OfflineNotificationBanner";
import {
  loadTTSSettings,
  saveTTSSettings,
  DEFAULT_TTS_SETTINGS,
} from "./services/speechService";
import {
  loadHistory,
  deleteHistoryRecord,
  toggleFavoriteHistoryRecord,
  clearAllHistory,
} from "./services/historyService";
import { loadLanguagePacks } from "./services/languagePacksService";
import {
  Sparkles,
  Zap,
  MessageSquare,
  History,
  DownloadCloud,
  ShieldCheck,
  Globe2,
} from "lucide-react";

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>("translate");
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [isManualOffline, setIsManualOffline] = useState<boolean>(false);

  // Settings & Storage State
  const [ttsSettings, setTtsSettings] = useState<TTSSettings>(() => loadTTSSettings());
  const [historyRecords, setHistoryRecords] = useState<TranslationRecord[]>(() => loadHistory());
  const [languagePacks, setLanguagePacks] = useState<LanguagePack[]>(() => loadLanguagePacks());

  // Modals
  const [isVoiceSettingsOpen, setIsVoiceSettingsOpen] = useState(false);
  const [isPacksModalOpen, setIsPacksModalOpen] = useState(false);

  // Selected history record to translate
  const [selectedRecordToTranslate, setSelectedRecordToTranslate] = useState<TranslationRecord | null>(null);

  // Monitor network connectivity
  useEffect(() => {
    const handleOnline = () => setIsNetworkOnline(true);
    const handleOffline = () => setIsNetworkOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Poll / refresh history on window focus
  useEffect(() => {
    const refreshData = () => {
      setHistoryRecords(loadHistory());
      setLanguagePacks(loadLanguagePacks());
    };

    window.addEventListener("focus", refreshData);
    return () => window.removeEventListener("focus", refreshData);
  }, []);

  const isEffectiveOffline = isManualOffline || !isNetworkOnline;

  const handleToggleOfflineMode = () => {
    setIsManualOffline((prev) => !prev);
  };

  const handleSaveTtsSettings = (newSettings: TTSSettings) => {
    setTtsSettings(newSettings);
    saveTTSSettings(newSettings);
  };

  const handleDeleteHistory = (id: string) => {
    const updated = deleteHistoryRecord(id);
    setHistoryRecords(updated);
  };

  const handleToggleFavoriteHistory = (id: string) => {
    const updated = toggleFavoriteHistoryRecord(id);
    setHistoryRecords(updated);
  };

  const handleClearAllHistory = () => {
    clearAllHistory();
    setHistoryRecords([]);
  };

  const handleSelectRecordToTranslate = (record: TranslationRecord) => {
    setSelectedRecordToTranslate(record);
    setCurrentTab("translate");
  };

  const downloadedPacksCount = languagePacks.filter((p) => p.downloaded).length;

  return (
    <div className="min-h-screen bg-slate-100/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      {/* Top Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isOfflineMode={isEffectiveOffline}
        onToggleOfflineMode={handleToggleOfflineMode}
        isNetworkOnline={isNetworkOnline}
        historyCount={historyRecords.length}
        downloadedPacksCount={downloadedPacksCount}
        onOpenVoiceSettings={() => setIsVoiceSettingsOpen(true)}
        onOpenPacksModal={() => setIsPacksModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Offline Banner if active */}
        <OfflineNotificationBanner
          isOfflineMode={isEffectiveOffline}
          onOpenPacksModal={() => setIsPacksModalOpen(true)}
          onDisableOfflineMode={isManualOffline ? () => setIsManualOffline(false) : undefined}
        />

        {/* Tab 1: Instant Translator */}
        {currentTab === "translate" && (
          <InstantTranslator
            isOfflineMode={isEffectiveOffline}
            ttsSettings={ttsSettings}
            onOpenVoiceSettings={() => setIsVoiceSettingsOpen(true)}
            onOpenPacksModal={() => setIsPacksModalOpen(true)}
            initialSourceText={selectedRecordToTranslate?.sourceText || ""}
            initialSourceLang={selectedRecordToTranslate?.sourceLang || "auto"}
            initialTargetLang={selectedRecordToTranslate?.targetLang || "en"}
          />
        )}

        {/* Tab 2: Conversation Mode */}
        {currentTab === "conversation" && (
          <ConversationMode
            isOfflineMode={isEffectiveOffline}
            ttsSettings={ttsSettings}
            onOpenVoiceSettings={() => setIsVoiceSettingsOpen(true)}
          />
        )}

        {/* Tab 3: History & Favorites */}
        {currentTab === "history" && (
          <HistoryPanel
            records={historyRecords}
            onDeleteRecord={handleDeleteHistory}
            onToggleFavorite={handleToggleFavoriteHistory}
            onClearAll={handleClearAllHistory}
            onSelectRecordToTranslate={handleSelectRecordToTranslate}
          />
        )}
      </main>

      {/* Modals */}
      <VoiceSettingsModal
        isOpen={isVoiceSettingsOpen}
        onClose={() => setIsVoiceSettingsOpen(false)}
        settings={ttsSettings}
        onSave={handleSaveTtsSettings}
      />

      <LanguagePacksModal
        isOpen={isPacksModalOpen}
        onClose={() => setIsPacksModalOpen(false)}
        onPacksUpdated={() => setLanguagePacks(loadLanguagePacks())}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/50 py-4 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-indigo-500" />
            <span>VozTranslate AI • Tradução Instantânea & Voz Offline</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Motor Duplo: Gemini 3.7 Flash + Dicionários Locais</span>
            <span>•</span>
            <button
              onClick={() => setIsPacksModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {downloadedPacksCount} Pacotes Offline Prontos
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
