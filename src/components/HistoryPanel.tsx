import React, { useState } from "react";
import { TranslationRecord } from "../types";
import { getLanguageByCode } from "../data/languages";
import { speakText, stopSpeaking } from "../services/speechService";
import {
  exportHistoryAsJSON,
  exportHistoryAsTXT,
} from "../services/historyService";
import {
  Search,
  Star,
  Trash2,
  Volume2,
  Copy,
  Check,
  Download,
  WifiOff,
  Sparkles,
  ArrowRight,
  Filter,
  Clock,
  RotateCcw,
} from "lucide-react";

interface HistoryPanelProps {
  records: TranslationRecord[];
  onDeleteRecord: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onClearAll: () => void;
  onSelectRecordToTranslate: (record: TranslationRecord) => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  records,
  onDeleteRecord,
  onToggleFavorite,
  onClearAll,
  onSelectRecordToTranslate,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFavoritesOnly, setFilterFavoritesOnly] = useState(false);
  const [filterLangPair, setFilterLangPair] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Extract unique language pairs
  const languagePairs: string[] = Array.from(
    new Set(records.map((r) => `${r.sourceLang}->${r.targetLang}`))
  );

  const filteredRecords = records.filter((r) => {
    if (filterFavoritesOnly && !r.isFavorite) return false;
    if (filterLangPair !== "all" && `${r.sourceLang}->${r.targetLang}` !== filterLangPair) return false;

    if (!searchTerm.trim()) return true;

    const term = searchTerm.toLowerCase();
    return (
      r.sourceText.toLowerCase().includes(term) ||
      r.translatedText.toLowerCase().includes(term) ||
      r.sourceLang.toLowerCase().includes(term) ||
      r.targetLang.toLowerCase().includes(term)
    );
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = async (id: string, text: string, langCode: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }

    setSpeakingId(id);
    await speakText(text, langCode, {
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  return (
    <div id="history-panel-container" className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Search and Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="history-search-input"
              type="text"
              placeholder="Pesquisar no histórico por texto ou tradução..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              id="toggle-fav-filter-btn"
              onClick={() => setFilterFavoritesOnly(!filterFavoritesOnly)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all ${
                filterFavoritesOnly
                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${filterFavoritesOnly ? "fill-amber-400 text-amber-400" : ""}`} />
              Favoritos {records.filter((r) => r.isFavorite).length > 0 && `(${records.filter((r) => r.isFavorite).length})`}
            </button>

            {/* Export Dropdown / Buttons */}
            <div className="flex items-center gap-1">
              <button
                id="export-json-btn"
                onClick={exportHistoryAsJSON}
                title="Exportar como JSON"
                className="flex items-center gap-1 px-2.5 py-2 text-xs font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                JSON
              </button>
              <button
                id="export-txt-btn"
                onClick={exportHistoryAsTXT}
                title="Exportar como TXT"
                className="flex items-center gap-1 px-2.5 py-2 text-xs font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                TXT
              </button>
            </div>

            {/* Clear all */}
            {records.length > 0 && (
              confirmClearAll ? (
                <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 p-1 rounded-xl border border-rose-200 dark:border-rose-800">
                  <button
                    id="confirm-clear-history-btn"
                    onClick={() => {
                      onClearAll();
                      setConfirmClearAll(false);
                    }}
                    className="px-2 py-1 text-xs font-bold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors"
                  >
                    Confirmar Limpeza
                  </button>
                  <button
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-lg"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  id="clear-all-history-btn"
                  onClick={() => setConfirmClearAll(true)}
                  className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-rose-300 rounded-xl transition-colors"
                  title="Limpar todo o histórico"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpar Tudo
                </button>
              )
            )}
          </div>
        </div>

        {/* Pair Filter Pills */}
        {languagePairs.length > 1 && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 overflow-x-auto pb-1 text-xs">
            <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Pares:
            </span>
            <button
              id="filter-pair-all-btn"
              onClick={() => setFilterLangPair("all")}
              className={`px-2.5 py-1 rounded-lg font-medium shrink-0 transition-all ${
                filterLangPair === "all"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              Todos ({records.length})
            </button>
            {languagePairs.map((pair) => {
              const [s, t] = pair.split("->");
              const sLang = getLanguageByCode(s);
              const tLang = getLanguageByCode(t);
              const count = records.filter((r) => `${r.sourceLang}->${r.targetLang}` === pair).length;

              return (
                <button
                  key={pair}
                  id={`filter-pair-${pair}`}
                  onClick={() => setFilterLangPair(pair)}
                  className={`px-2.5 py-1 rounded-lg font-medium shrink-0 transition-all flex items-center gap-1 ${
                    filterLangPair === pair
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  <span>{sLang.flag}</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                  <span>{tLang.flag}</span>
                  <span className="text-[11px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* History Items list */}
      <div className="space-y-3">
        {filteredRecords.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 mx-auto flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-slate-800 dark:text-slate-200 text-base">
              Nenhuma tradução encontrada
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchTerm || filterFavoritesOnly
                ? "Tente ajustar seus termos de pesquisa ou remover os filtros."
                : "Suas traduções salvas aparecerão automaticamente aqui com suporte para áudio, cópia e favoritos."}
            </p>
          </div>
        ) : (
          filteredRecords.map((record) => {
            const srcLangObj = getLanguageByCode(record.sourceLang);
            const tgtLangObj = getLanguageByCode(record.targetLang);
            const isSpeakingThis = speakingId === record.id;
            const isCopiedThis = copiedId === record.id;

            return (
              <div
                key={record.id}
                id={`history-item-${record.id}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-indigo-200 dark:hover:border-slate-700 transition-all space-y-3"
              >
                {/* Meta header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{srcLangObj.flag}</span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {srcLangObj.name}
                    </span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <span className="text-base">{tgtLangObj.flag}</span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {tgtLangObj.name}
                    </span>

                    {record.isOffline && (
                      <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                        <WifiOff className="w-2.5 h-2.5" /> Offline
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="hidden sm:inline">
                      {new Date(record.timestamp).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>

                    {/* Star button */}
                    <button
                      id={`star-btn-${record.id}`}
                      onClick={() => onToggleFavorite(record.id)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        record.isFavorite
                          ? "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title={record.isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                    >
                      <Star className={`w-4 h-4 ${record.isFavorite ? "fill-current" : ""}`} />
                    </button>

                    {/* Delete button */}
                    <button
                      id={`delete-history-${record.id}`}
                      onClick={() => onDeleteRecord(record.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                      title="Excluir tradução"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Content grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Source */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Original ({srcLangObj.name})
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                      {record.sourceText}
                    </p>
                  </div>

                  {/* Translation */}
                  <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-xl border border-indigo-100/80 dark:border-indigo-900/40">
                    <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                      <span>Tradução ({tgtLangObj.name})</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                      {record.translatedText}
                    </p>
                    {record.phonetic && (
                      <p className="text-xs text-indigo-600/80 dark:text-indigo-400/80 font-mono mt-1">
                        [{record.phonetic}]
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/60">
                  <button
                    id={`retranslate-btn-${record.id}`}
                    onClick={() => onSelectRecordToTranslate(record)}
                    className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Abrir no Tradutor
                  </button>

                  <div className="flex items-center gap-1">
                    {/* Speak translation */}
                    <button
                      id={`speak-history-btn-${record.id}`}
                      onClick={() => handleSpeak(record.id, record.translatedText, record.targetLang)}
                      className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg transition-colors ${
                        isSpeakingThis
                          ? "bg-indigo-600 text-white font-medium shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title="Ouvir tradução em voz alta"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {isSpeakingThis ? "Falando..." : "Ouvir"}
                    </button>

                    {/* Copy translation */}
                    <button
                      id={`copy-history-btn-${record.id}`}
                      onClick={() => handleCopy(record.id, record.translatedText)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      title="Copiar tradução"
                    >
                      {isCopiedThis ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
