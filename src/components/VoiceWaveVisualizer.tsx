import React, { useEffect, useRef, useState } from "react";
import { Mic, Waves, Activity } from "lucide-react";

interface VoiceWaveVisualizerProps {
  isActive: boolean;
  variant?: "inline" | "banner" | "card" | "circular";
  color?: string; // e.g. "indigo" | "emerald" | "rose"
  label?: string;
  interimText?: string;
  onStop?: () => void;
}

export const VoiceWaveVisualizer: React.FC<VoiceWaveVisualizerProps> = ({
  isActive,
  variant = "inline",
  color = "indigo",
  label = "Ouvindo voz em tempo real...",
  interimText,
  onStop,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [hasMicrophoneStream, setHasMicrophoneStream] = useState<boolean>(false);

  // Color mappings
  const colorMap = {
    indigo: {
      barPrimary: "#6366f1",
      barSecondary: "#818cf8",
      glow: "rgba(99, 102, 241, 0.4)",
      bgBadge: "bg-indigo-50 dark:bg-indigo-950/70",
      textBadge: "text-indigo-600 dark:text-indigo-400",
      borderBadge: "border-indigo-200 dark:border-indigo-800",
      accentDot: "bg-indigo-500",
    },
    emerald: {
      barPrimary: "#10b981",
      barSecondary: "#34d399",
      glow: "rgba(16, 185, 129, 0.4)",
      bgBadge: "bg-emerald-50 dark:bg-emerald-950/70",
      textBadge: "text-emerald-600 dark:text-emerald-400",
      borderBadge: "border-emerald-200 dark:border-emerald-800",
      accentDot: "bg-emerald-500",
    },
    rose: {
      barPrimary: "#f43f5e",
      barSecondary: "#fb7185",
      glow: "rgba(244, 63, 94, 0.4)",
      bgBadge: "bg-rose-50 dark:bg-rose-950/70",
      textBadge: "text-rose-600 dark:text-rose-400",
      borderBadge: "border-rose-200 dark:border-rose-800",
      accentDot: "bg-rose-500",
    },
  };

  const currentTheme = colorMap[color as keyof typeof colorMap] || colorMap.indigo;

  // Setup Web Audio API Analyzer for real-time waveform
  useEffect(() => {
    if (!isActive) {
      // Clean up audio resources
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
        animFrameIdRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      setHasMicrophoneStream(false);
      setAudioLevel(0);
      return;
    }

    let isMounted = true;

    async function initAudioStream() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("getUserMedia não suportado");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.75;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        setHasMicrophoneStream(true);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const renderFrame = () => {
          if (!analyserRef.current || !isMounted) return;

          analyserRef.current.getByteFrequencyData(dataArray);

          // Compute average audio level
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          setAudioLevel(Math.min(100, Math.round((avg / 255) * 100)));

          // Render canvas waveform
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
              const width = canvas.width;
              const height = canvas.height;
              ctx.clearRect(0, 0, width, height);

              const barCount = 28;
              const gap = 3;
              const totalGap = gap * (barCount - 1);
              const barWidth = Math.max(2, (width - totalGap) / barCount);

              for (let i = 0; i < barCount; i++) {
                const sampleIndex = Math.floor((i / barCount) * dataArray.length);
                const value = dataArray[sampleIndex] || 0;
                const percent = Math.max(0.12, value / 255);
                const barHeight = Math.max(4, percent * height * 0.9);
                const x = i * (barWidth + gap);
                const y = (height - barHeight) / 2;

                const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
                gradient.addColorStop(0, currentTheme.barSecondary);
                gradient.addColorStop(1, currentTheme.barPrimary);

                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
                ctx.fill();
              }
            }
          }

          animFrameIdRef.current = requestAnimationFrame(renderFrame);
        };

        renderFrame();
      } catch (err) {
        // Fallback to synthetic simulated waveform if getUserMedia is denied or blocked
        console.info("Microphone stream note: Usando animação simulada de áudio.", err);
        setHasMicrophoneStream(false);

        let tick = 0;
        const renderFallbackFrame = () => {
          if (!isMounted) return;
          tick += 0.15;
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
              const width = canvas.width;
              const height = canvas.height;
              ctx.clearRect(0, 0, width, height);

              const barCount = 28;
              const gap = 3;
              const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

              for (let i = 0; i < barCount; i++) {
                const sinVal = Math.sin(tick + i * 0.4);
                const percent = Math.max(0.15, (sinVal + 1) / 2 * 0.8 + 0.1);
                const barHeight = percent * height * 0.85;
                const x = i * (barWidth + gap);
                const y = (height - barHeight) / 2;

                const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
                gradient.addColorStop(0, currentTheme.barSecondary);
                gradient.addColorStop(1, currentTheme.barPrimary);

                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
                ctx.fill();
              }
            }
          }
          animFrameIdRef.current = requestAnimationFrame(renderFallbackFrame);
        };

        renderFallbackFrame();
      }
    }

    initAudioStream();

    return () => {
      isMounted = false;
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [isActive, color, currentTheme]);

  if (!isActive) return null;

  // Variant 1: Banner / Live Speech Panel (Prominent feedback)
  if (variant === "banner") {
    return (
      <div
        id="realtime-voice-waveform-banner"
        className="w-full bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-xl border border-indigo-500/30 flex flex-col gap-3 animate-fade-in relative overflow-hidden"
      >
        {/* Glowing background halo */}
        <div
          className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ backgroundColor: currentTheme.barPrimary }}
        />

        <div className="flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${currentTheme.accentDot}`}
              />
              <span className={`relative inline-flex rounded-full h-3 w-3 ${currentTheme.accentDot}`} />
            </span>
            <div className="flex items-center gap-1.5 font-semibold text-sm tracking-wide">
              <Mic className="w-4 h-4 text-indigo-400" />
              <span>{label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Decibel / volume meter tag */}
            <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono bg-white/10 px-2.5 py-1 rounded-lg border border-white/10">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>{hasMicrophoneStream ? `${audioLevel}% Vol` : "Ao Vivo"}</span>
            </div>

            {onStop && (
              <button
                id="stop-voice-input-btn"
                onClick={onStop}
                className="px-3 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors shadow-md"
              >
                Concluir
              </button>
            )}
          </div>
        </div>

        {/* Real-time HTML5 Canvas Waveform */}
        <div className="w-full bg-slate-950/60 rounded-xl p-2 border border-slate-800 flex items-center justify-center h-16 z-10">
          <canvas
            ref={canvasRef}
            width={400}
            height={50}
            className="w-full h-full max-w-lg"
          />
        </div>

        {/* Interim spoken transcript */}
        {interimText && (
          <div className="text-xs text-indigo-200 italic bg-white/5 border border-white/10 p-2.5 rounded-xl z-10">
            &quot;{interimText}&quot;
          </div>
        )}
      </div>
    );
  }

  // Variant 2: Card / Conversation view
  if (variant === "card") {
    return (
      <div
        id="voice-waveform-card"
        className="w-full bg-slate-900/90 text-white rounded-xl p-3 shadow-md border border-slate-700/60 flex items-center justify-between gap-3 animate-fade-in"
      >
        <div className="flex items-center gap-2 min-w-[120px]">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${currentTheme.accentDot}`} />
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${currentTheme.accentDot}`} />
          </span>
          <span className="text-xs font-medium text-slate-200">{label}</span>
        </div>

        <div className="flex-1 max-w-xs h-8">
          <canvas ref={canvasRef} width={240} height={32} className="w-full h-full" />
        </div>

        {onStop && (
          <button
            onClick={onStop}
            className="px-2.5 py-1 text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors shrink-0"
          >
            Parar
          </button>
        )}
      </div>
    );
  }

  // Variant 3: Default Inline Badge
  return (
    <div
      id="voice-waveform-inline"
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-sm backdrop-blur-md animate-fade-in ${currentTheme.bgBadge} ${currentTheme.textBadge} ${currentTheme.borderBadge}`}
    >
      <span className="relative flex h-2 w-2">
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${currentTheme.accentDot}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${currentTheme.accentDot}`} />
      </span>

      <div className="w-20 h-4 flex items-center">
        <canvas ref={canvasRef} width={80} height={16} className="w-full h-full" />
      </div>

      <span className="text-xs font-semibold">{label}</span>
    </div>
  );
};
