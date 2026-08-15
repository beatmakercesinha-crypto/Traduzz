import { TranslationRecord } from "../types";

const HISTORY_STORAGE_KEY = "lingua_voice_history_records";

export function loadHistory(): TranslationRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Erro ao carregar histórico de traduções:", err);
    return [];
  }
}

export function saveHistory(records: TranslationRecord[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error("Erro ao salvar histórico:", err);
  }
}

export function addHistoryRecord(
  sourceText: string,
  translatedText: string,
  sourceLang: string,
  targetLang: string,
  isOffline: boolean = false,
  phonetic?: string,
  alternatives?: string[]
): TranslationRecord {
  const current = loadHistory();
  
  // Prevent immediate duplicates
  if (
    current.length > 0 &&
    current[0].sourceText.trim().toLowerCase() === sourceText.trim().toLowerCase() &&
    current[0].targetLang === targetLang &&
    current[0].sourceLang === sourceLang
  ) {
    return current[0];
  }

  const newRecord: TranslationRecord = {
    id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: Date.now(),
    sourceText: sourceText.trim(),
    translatedText: translatedText.trim(),
    sourceLang,
    targetLang,
    isOffline,
    phonetic,
    alternatives,
    isFavorite: false,
  };

  const updated = [newRecord, ...current].slice(0, 300); // Keep last 300 items
  saveHistory(updated);
  return newRecord;
}

export function deleteHistoryRecord(id: string): TranslationRecord[] {
  const current = loadHistory();
  const updated = current.filter((r) => r.id !== id);
  saveHistory(updated);
  return updated;
}

export function toggleFavoriteHistoryRecord(id: string): TranslationRecord[] {
  const current = loadHistory();
  const updated = current.map((r) =>
    r.id === id ? { ...r, isFavorite: !r.isFavorite } : r
  );
  saveHistory(updated);
  return updated;
}

export function clearAllHistory(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (err) {
    console.error("Erro ao limpar histórico:", err);
  }
}

export function exportHistoryAsJSON(): void {
  const current = loadHistory();
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(current, null, 2));
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `historico-traducoes-${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function exportHistoryAsTXT(): void {
  const current = loadHistory();
  let content = `=== HISTÓRICO DE TRADUÇÕES - VOZTRANSLATE AI ===\nGerado em: ${new Date().toLocaleString("pt-BR")}\n\n`;

  current.forEach((rec, idx) => {
    content += `[#${idx + 1}] ${new Date(rec.timestamp).toLocaleString("pt-BR")}\n`;
    content += `De: ${rec.sourceLang.toUpperCase()} -> Para: ${rec.targetLang.toUpperCase()} (${rec.isOffline ? "Offline" : "Online AI"})\n`;
    content += `Original: ${rec.sourceText}\n`;
    content += `Tradução: ${rec.translatedText}\n`;
    if (rec.phonetic) content += `Fonética: ${rec.phonetic}\n`;
    content += `------------------------------------------------------\n\n`;
  });

  const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(content);
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `historico-traducoes-${new Date().toISOString().slice(0, 10)}.txt`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}
