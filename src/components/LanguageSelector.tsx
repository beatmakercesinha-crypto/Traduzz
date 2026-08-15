import React, { useState } from "react";
import { Language } from "../types";
import { SUPPORTED_LANGUAGES, AUTO_DETECT_LANGUAGE } from "../data/languages";
import { isLanguageDownloaded } from "../services/languagePacksService";
import { Check, Search, Globe, WifiOff, X } from "lucide-react";

interface LanguageSelectorProps {
  selectedCode: string;
  onSelect: (langCode: string) => void;
  allowAuto?: boolean;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  isOfflineMode?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedCode,
  onSelect,
  allowAuto = false,
  isOpen,
  onClose,
  title = "Selecionar Idioma",
  isOfflineMode = false,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  if (!isOpen) return null;

  const languagesList = allowAuto
    ? [AUTO_DETECT_LANGUAGE, ...SUPPORTED_LANGUAGES]
    : SUPPORTED_LANGUAGES;

  const filtered = languagesList.filter(
    (l) =>
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div
      id="language-selector-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">{title}</h3>
          </div>
          <button
            id="close-language-selector-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="language-search-input"
              type="text"
              placeholder="Buscar idioma ou país..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
          </div>
        </div>

        {/* Language List */}
        <div className="overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60 flex-1">
          {filtered.map((lang) => {
            const isSelected = selectedCode === lang.code;
            const downloaded = isLanguageDownloaded(lang.code);

            return (
              <button
                key={lang.code}
                id={`select-lang-${lang.code}`}
                onClick={() => {
                  onSelect(lang.code);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl transition-all text-left ${
                  isSelected
                    ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl leading-none">{lang.flag}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{lang.name}</span>
                      {lang.code !== "auto" && (
                        <span className="text-xs uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                          {lang.code}
                        </span>
                      )}
                    </div>
                    {lang.nativeName !== lang.name && (
                      <span className="text-xs text-slate-400 dark:text-slate-500">{lang.nativeName}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {lang.code !== "auto" && downloaded && (
                    <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-medium border border-emerald-200 dark:border-emerald-800/40">
                      <WifiOff className="w-3 h-3" />
                      Offline
                    </span>
                  )}
                  {isSelected && (
                    <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="py-8 text-center text-slate-400 text-sm">
              Nenhum idioma encontrado para &quot;{searchTerm}&quot;.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
