import React from "react";
import { AppTab } from "../types";
import {
  Languages,
  MessageSquare,
  History,
  DownloadCloud,
  Sliders,
  Wifi,
  WifiOff,
  Sparkles,
  Zap,
} from "lucide-react";

interface HeaderProps {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isOfflineMode: boolean;
  onToggleOfflineMode: () => void;
  isNetworkOnline: boolean;
  historyCount: number;
  downloadedPacksCount: number;
  onOpenVoiceSettings: () => void;
  onOpenPacksModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  isOfflineMode,
  onToggleOfflineMode,
  isNetworkOnline,
  historyCount,
  downloadedPacksCount,
  onOpenVoiceSettings,
  onOpenPacksModal,
}) => {
  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand & Status Indicator */}
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
                  VozTranslate AI
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40">
                  v2.5
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Tradução instantânea inteligente & voz offline
              </p>
            </div>
          </div>

          {/* Quick Offline Switch on Mobile */}
          <div className="flex md:hidden items-center gap-2">
            <button
              id="mobile-offline-toggle-btn"
              onClick={onToggleOfflineMode}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl border transition-all ${
                isOfflineMode
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" />
              {isOfflineMode ? "Offline" : "Online"}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-2xl w-full md:w-auto overflow-x-auto">
          <button
            id="tab-translate-btn"
            onClick={() => onSelectTab("translate")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              currentTab === "translate"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Instantâneo
          </button>

          <button
            id="tab-conversation-btn"
            onClick={() => onSelectTab("conversation")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              currentTab === "conversation"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Conversação
          </button>

          <button
            id="tab-history-btn"
            onClick={() => onSelectTab("history")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              currentTab === "history"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Histórico
            {historyCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono">
                {historyCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right Tools: Offline Mode Toggle, Voice Settings, Pack Manager */}
        <div className="hidden md:flex items-center gap-2.5">
          {/* Offline Mode Switch */}
          <button
            id="desktop-offline-toggle-btn"
            onClick={onToggleOfflineMode}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              isOfflineMode
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 shadow-xs"
                : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
            }`}
            title="Alternar entre tradução online com Gemini AI e tradução offline local"
          >
            {isOfflineMode ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <WifiOff className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Modo Offline Ativo</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Online AI (Gemini)</span>
              </>
            )}
          </button>

          {/* Download Packs Button */}
          <button
            id="header-open-packs-btn"
            onClick={onOpenPacksModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            title="Gerenciar pacotes de idiomas para download offline"
          >
            <DownloadCloud className="w-3.5 h-3.5 text-indigo-500" />
            <span>Pacotes ({downloadedPacksCount})</span>
          </button>

          {/* Voice Settings Button */}
          <button
            id="header-open-voice-settings-btn"
            onClick={onOpenVoiceSettings}
            className="p-2 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            title="Configurações de Text-to-Speech (TTS) e sotaques"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
