import React, { useState } from "react";
import { LanguagePack } from "../types";
import { loadLanguagePacks, saveLanguagePacks } from "../services/languagePacksService";
import { translateOffline } from "../services/offlineTranslator";
import { Download, Trash2, CheckCircle2, WifiOff, HardDrive, Sparkles, X, RefreshCw, ArrowRight } from "lucide-react";

interface LanguagePacksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPacksUpdated?: () => void;
}

export const LanguagePacksModal: React.FC<LanguagePacksModalProps> = ({
  isOpen,
  onClose,
  onPacksUpdated,
}) => {
  const [packs, setPacks] = useState<LanguagePack[]>(() => loadLanguagePacks());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [testInput, setTestInput] = useState("Onde fica o aeroporto?");
  const [testResult, setTestResult] = useState("");

  if (!isOpen) return null;

  const totalDownloadedMB = packs
    .filter((p) => p.downloaded)
    .reduce((acc, p) => acc + p.sizeMB, 0);

  const handleDownload = (pack: LanguagePack) => {
    if (downloadingId) return;

    setDownloadingId(pack.id);
    setDownloadProgress(10);

    let current = 10;
    const interval = setInterval(() => {
      current += Math.floor(Math.random() * 20) + 15;
      if (current >= 100) {
        current = 100;
        clearInterval(interval);

        setTimeout(() => {
          const updated = packs.map((p) =>
            p.id === pack.id
              ? { ...p, downloaded: true, lastUpdated: Date.now(), downloading: false }
              : p
          );
          setPacks(updated);
          saveLanguagePacks(updated);
          setDownloadingId(null);
          setDownloadProgress(0);
          onPacksUpdated?.();
        }, 400);
      }
      setDownloadProgress(Math.min(current, 100));
    }, 250);
  };

  const handleDelete = (pack: LanguagePack) => {
    const updated = packs.map((p) =>
      p.id === pack.id ? { ...p, downloaded: false } : p
    );
    setPacks(updated);
    saveLanguagePacks(updated);
    onPacksUpdated?.();
  };

  const handleTestOfflineTranslation = () => {
    const res = translateOffline(testInput, "pt", "en");
    setTestResult(res.translatedText);
  };

  return (
    <div
      id="language-packs-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <WifiOff className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Pacotes de Idiomas Offline
              </h3>
              <p className="text-xs text-slate-500">
                Baixe modelos e dicionários neurais leves para traduzir sem internet
              </p>
            </div>
          </div>
          <button
            id="close-language-packs-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Storage Bar */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <HardDrive className="w-4 h-4 text-indigo-500" />
            <span>Armazenamento Offline Ocupado:</span>
            <strong className="font-semibold text-slate-900 dark:text-white">
              {totalDownloadedMB.toFixed(1)} MB
            </strong>
          </div>
          <div className="text-xs text-slate-500 font-medium">
            {packs.filter((p) => p.downloaded).length} de {packs.length} pacotes instalados
          </div>
        </div>

        {/* Packs list */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {packs.map((pack) => {
            const isDownloading = downloadingId === pack.id;

            return (
              <div
                key={pack.id}
                id={`pack-card-${pack.langCode}`}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  pack.downloaded
                    ? "bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 shadow-xs"
                    : "bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-3xl leading-none">{pack.flag}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                        {pack.name}
                      </h4>
                      <span className="text-xs text-slate-400">({pack.nativeName})</span>
                      {pack.downloaded && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                          <CheckCircle2 className="w-3 h-3" />
                          Instalado
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>Tamanho: {pack.sizeMB.toFixed(1)} MB</span>
                      <span>•</span>
                      <span>{pack.entriesCount.toLocaleString()} verbetes & frases</span>
                      <span>•</span>
                      <span>v{pack.version}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {isDownloading ? (
                    <div className="w-32 flex flex-col items-center gap-1">
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-600 h-full rounded-full transition-all duration-200"
                          style={{ width: `${downloadProgress}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono">
                        Baixando {downloadProgress}%
                      </span>
                    </div>
                  ) : pack.downloaded ? (
                    <button
                      id={`delete-pack-${pack.langCode}`}
                      onClick={() => handleDelete(pack)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors border border-transparent hover:border-rose-200 dark:hover:border-rose-800"
                      title="Remover pacote para liberar espaço"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remover
                    </button>
                  ) : (
                    <button
                      id={`download-pack-${pack.langCode}`}
                      onClick={() => handleDownload(pack)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Baixar ({pack.sizeMB.toFixed(0)} MB)
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Test Offline Translation Box */}
          <div className="mt-4 p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Teste de Tradução com Motor Offline
            </div>
            <div className="flex gap-2">
              <input
                id="test-offline-input"
                type="text"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Digite algo em português..."
                className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                id="test-offline-btn"
                onClick={handleTestOfflineTranslation}
                className="px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-1"
              >
                Testar <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            {testResult && (
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-indigo-200 dark:border-indigo-900/80 text-xs text-indigo-950 dark:text-indigo-100">
                <strong>Resultado Offline (EN):</strong> {testResult}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            id="close-packs-modal-btn"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 rounded-xl shadow-xs transition-colors"
          >
            Concluído
          </button>
        </div>
      </div>
    </div>
  );
};
