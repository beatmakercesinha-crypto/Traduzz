import React from "react";
import { WifiOff, DownloadCloud, Sparkles, X } from "lucide-react";

interface OfflineNotificationBannerProps {
  isOfflineMode: boolean;
  onOpenPacksModal: () => void;
  onDisableOfflineMode?: () => void;
}

export const OfflineNotificationBanner: React.FC<OfflineNotificationBannerProps> = ({
  isOfflineMode,
  onOpenPacksModal,
  onDisableOfflineMode,
}) => {
  if (!isOfflineMode) return null;

  return (
    <div
      id="offline-status-banner"
      className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-3.5 px-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200 animate-fade-in"
    >
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
          <WifiOff className="w-4 h-4" />
        </div>
        <div>
          <span className="font-semibold">Modo de Tradução e Voz Offline Ativado:</span> As traduções e a síntese de voz estão operando 100% no seu dispositivo com pacotes locais sem consumir internet.
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center">
        <button
          id="banner-manage-packs-btn"
          onClick={onOpenPacksModal}
          className="flex items-center gap-1 px-3 py-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shadow-2xs"
        >
          <DownloadCloud className="w-3.5 h-3.5" />
          Gerenciar Pacotes
        </button>

        {onDisableOfflineMode && (
          <button
            id="banner-switch-online-btn"
            onClick={onDisableOfflineMode}
            className="flex items-center gap-1 px-3 py-1.5 font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            Voltar Online
          </button>
        )}
      </div>
    </div>
  );
};
