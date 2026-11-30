import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraOff,
  Delete,
  RefreshCw,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { HandLandmarker as HandLandmarkerType } from '@mediapipe/tasks-vision';
import {
  type CaptionWord,
  type LandmarkPoint,
} from '../utils/librasClassifier';
import { LiveSignGate } from '../utils/liveSignGate';
import { referenceCrop, toPythonHands } from '../utils/pythonHands';

interface LiveCandidateInfo {
  signId: string;
  label: string;
  gloss: string;
  confidence: number;
  handshapeHint: string;
}

// Em desenvolvimento local, o backend padrao fica na porta 8000.
// Em producao, a URL precisa ser configurada explicitamente.
const API_URL = (
  import.meta.env.VITE_LIBRAS_API_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')
).replace(/\/$/, '');
// Modo antigo (envia foto JPEG): mais lento, usado só se a API não aceitar pontos.
const IMAGE_INTERVAL_MS = 250;
// Modo novo: envia só os pontos das mãos ~12x por segundo (igual à coleta).
const POINTS_INTERVAL_MS = 80;
// Com vários sinais o modelo costuma acertar com 55–75%; 72% descartava metade.
const DEFAULT_CONFIDENCE = 0.5;
// Mesma versão do pacote @mediapipe/tasks-vision instalado (antes: 0.10.14).
const MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

type Candidate = { sinal: string; confianca: number };

type PredictionResponse = {
  sinal: string | null;
  confianca: number;
  candidato?: Candidate | null;
  top?: Candidate[];
  maos_detectadas: number;
  modo?: 'estatico' | 'sequencia';
  temporal_disponivel?: boolean;
  temporal_versao?: number | null;
  progresso_temporal?: number;
};

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function drawHandSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
  width: number,
  height: number,
  mirrored: boolean
) {
  const mapX = (x: number) => (mirrored ? (1 - x) * width : x * width);
  const mapY = (y: number) => y * height;

  // Draw reference joints connections
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  ctx.lineWidth = 3;
  ctx.strokeStyle = isDark ? '#B383B7' : '#F66F97';
  ctx.lineCap = 'round';

  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const a = landmarks[startIdx];
    const b = landmarks[endIdx];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(mapX(a.x), mapY(a.y));
    ctx.lineTo(mapX(b.x), mapY(b.y));
    ctx.stroke();
  }

  // Draw 21 landmark keypoints
  landmarks.forEach((pt, idx) => {
    const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
    ctx.beginPath();
    ctx.arc(mapX(pt.x), mapY(pt.y), isTip ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = isTip ? (isDark ? '#F66F97' : '#FEB860') : '#F6EDDE';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#3B1E0E';
    ctx.stroke();
  });
}

export const CameraTranslatorView: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wristHistoryRef = useRef<LandmarkPoint[]>([]);
  const rafRef = useRef<number>(0);
  const requestInFlightRef = useRef(false);
  const liveGateRef = useRef(new LiveSignGate(2, DEFAULT_CONFIDENCE));
  const resetTemporalRef = useRef(false);
  const cameraSessionRef = useRef(0);

  const [mode, setMode] = useState<'idle' | 'camera'>('idle');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraStatus, setCameraStatus] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [liveCandidate, setLiveCandidate] = useState<LiveCandidateInfo | null>(null);
  const [captions, setCaptions] = useState<CaptionWord[]>([]);

  const stopAllCapture = useCallback(() => {
    cameraSessionRef.current += 1;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    liveGateRef.current.reset();
    wristHistoryRef.current = [];
    setLiveCandidate(null);
    setMode('idle');
    setCameraStatus('');
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startLiveCamera = useCallback(async (targetFacing: 'user' | 'environment' = facingMode) => {
    stopAllCapture();
    const session = cameraSessionRef.current;
    setCameraError(null);
    setCameraStatus('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (session !== cameraSessionRef.current) return;
      setCameraError('Câmera indisponível neste navegador.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: targetFacing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (session !== cameraSessionRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (session !== cameraSessionRef.current) return;

      setMode('camera');
      setCameraStatus('Preparando...');

      // Lazy-load MediaPipe HandLandmarker
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      // Rastreamento contínuo (VIDEO) com limiares padrão: a segunda mão some
      // bem menos do que na detecção foto a foto que o Python fazia.
      const handOptions = {
        runningMode: 'VIDEO' as const,
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      };

      let handLandmarker: HandLandmarkerType;
      try {
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
          ...handOptions,
        });
      } catch {
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
          ...handOptions,
        });
      }

      if (session !== cameraSessionRef.current) return;

      if (!API_URL) setCameraError('Reconhecimento indisponível.');
      setCameraStatus(API_URL ? 'Câmera ativa' : '');

      // Evita misturar movimentos de cameras/navegadores distintos no Python.
      const pythonSessionId = `cam-${session}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      let analysisIntervalMs = IMAGE_INTERVAL_MS;

      // A API nova aceita os pontos já calculados pelo navegador: sem foto,
      // sem MediaPipe duplicado no Python, resposta em poucos milissegundos.
      let usePoints = false;
      if (API_URL) {
        try {
          const health = await fetch(`${API_URL}/saude`, { signal: AbortSignal.timeout(3000) });
          const info = await health.json();
          usePoints = Boolean(info?.aceita_pontos);
        } catch {
          usePoints = false;
        }
      }

      if (session !== cameraSessionRef.current) return;

      const handlePrediction = (prediction: PredictionResponse) => {
        if (session !== cameraSessionRef.current) return;
        analysisIntervalMs = prediction.temporal_disponivel ? 110 : IMAGE_INTERVAL_MS;
        setCameraStatus(
          prediction.maos_detectadas > 0 ? 'Câmera ativa · Mão detectada' : 'Câmera ativa'
        );

        // Melhor palpite do modelo, mesmo abaixo do limiar (diagnóstico).
        const candidate: Candidate | null = prediction.candidato
          ?? (prediction.sinal ? { sinal: prediction.sinal, confianca: prediction.confianca } : null);
        const threshold = DEFAULT_CONFIDENCE;
        if (!candidate || candidate.sinal.toLowerCase() === 'desconhecido') {
          setLiveCandidate(null);
          liveGateRef.current.push(null, 0);
          setCameraError(null);
          return;
        }
        const outros = (prediction.top ?? [])
          .filter((item) => item.sinal !== candidate.sinal)
          .slice(0, 2)
          .map((item) => `${item.sinal.toUpperCase()} ${Math.round(item.confianca * 100)}%`)
          .join(', ');
        const accepted = candidate.confianca >= threshold;
        const base = prediction.modo === 'sequencia' || prediction.candidato?.sinal !== prediction.sinal
          ? 'sequência de movimentos'
          : 'modelo estático do DuoManos';
        setLiveCandidate({
          signId: candidate.sinal.toLowerCase(),
          label: candidate.sinal.toUpperCase(),
          gloss: candidate.sinal.toUpperCase(),
          confidence: candidate.confianca,
          handshapeHint: `${accepted ? 'Previsão' : 'Abaixo do limiar'} · ${base}`
            + (outros ? ` · outras opções: ${outros}` : ''),
        });

        const confirmed = liveGateRef.current.push(candidate.sinal, candidate.confianca);
        if (confirmed) {
          // A janela de movimento recomeça: o sinal anterior não "vaza" para o próximo.
          resetTemporalRef.current = true;
          setCaptions((prev) => [
            ...prev,
            { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: confirmed, timestamp: Date.now() },
          ].slice(-16));
        }
        setCameraError(null);
      };

      const reportConnectionError = () => {
        if (session === cameraSessionRef.current) {
          setCameraError('Sem conexão com o reconhecimento.');
          setCameraStatus('Offline');
        }
      };

      const analyzePoints = async (
        result: { landmarks?: LandmarkPoint[][]; handedness?: Array<Array<{ categoryName?: string }>> },
        video: HTMLVideoElement
      ) => {
        if (requestInFlightRef.current || !API_URL) return;
        requestInFlightRef.current = true;
        try {
          const reiniciar = resetTemporalRef.current;
          resetTemporalRef.current = false;
          const response = await fetch(`${API_URL}/reconhecer_pontos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sessao: pythonSessionId,
              reiniciar,
              // Envia também leituras SEM mãos: o modelo de movimento precisa delas.
              maos: toPythonHands(
                (result.landmarks ?? []) as LandmarkPoint[][],
                result.handedness,
                video.videoWidth,
                video.videoHeight
              ),
            }),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          handlePrediction(await response.json());
        } catch {
          reportConnectionError();
        } finally {
          requestInFlightRef.current = false;
        }
      };

      const analyzeWithPython = async (video: HTMLVideoElement) => {
        if (requestInFlightRef.current || !API_URL) return;
        requestInFlightRef.current = true;
        try {
          // Recorte central 4:3, mesma proporção da webcam usada na coleta.
          const crop = referenceCrop(video.videoWidth, video.videoHeight);
          const frame = document.createElement('canvas');
          frame.width = 640;
          frame.height = Math.max(1, Math.round(640 * crop.sh / crop.sw));
          const ctx = frame.getContext('2d');
          if (!ctx) return;
          // Envie o frame sem espelhar: o Python aplica o mesmo flip usado na coleta.
          ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, frame.width, frame.height);
          const blob = await new Promise<Blob | null>((resolve) =>
            frame.toBlob(resolve, 'image/jpeg', 0.8)
          );
          if (!blob) return;
          const payload = new FormData();
          payload.append('imagem', blob, 'frame.jpg');
          payload.append('sessao', pythonSessionId);
          if (resetTemporalRef.current) {
            payload.append('reiniciar', 'true');
            resetTemporalRef.current = false;
          }
          const response = await fetch(`${API_URL}/reconhecer`, {
            method: 'POST',
            body: payload,
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          handlePrediction(await response.json());
        } catch {
          reportConnectionError();
        } finally {
          requestInFlightRef.current = false;
        }
      };

      let lastRequestAt = 0;

      let lastVideoTime = -1;
      const detectLoop = () => {
        const video = videoRef.current;
        const canvas = overlayCanvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const result = handLandmarker.detectForVideo(video, performance.now());

          const rect = canvas.getBoundingClientRect();
          const w = Math.max(rect.width, 320);
          const h = Math.max(rect.height, 240);
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, w, h);

            if (result.landmarks && result.landmarks.length > 0) {
              const primaryHand = result.landmarks[0] as LandmarkPoint[];
              wristHistoryRef.current = [
                ...wristHistoryRef.current.slice(-11),
                primaryHand[0],
              ];

              for (const hand of result.landmarks) {
                drawHandSkeleton(
                  ctx,
                  hand as LandmarkPoint[],
                  w,
                  h,
                  targetFacing === 'user'
                );
              }

              // As regras heurísticas permanecem apenas no Modo Demonstração.
              // Na câmera real usamos exclusivamente o modelo Python treinado.
            } else {
              setLiveCandidate(null);
              // A API é quem confirma as ausências, não cada frame do navegador.
            }
          }
          const now = performance.now();
          const interval = usePoints ? POINTS_INTERVAL_MS : analysisIntervalMs;
          if (API_URL && now - lastRequestAt >= interval && !requestInFlightRef.current) {
            lastRequestAt = now;
            if (usePoints) void analyzePoints(result, video);
            else void analyzeWithPython(video);
          }
        }

        rafRef.current = requestAnimationFrame(detectLoop);
      };

      rafRef.current = requestAnimationFrame(detectLoop);
    } catch {
      if (session !== cameraSessionRef.current) return;
      stopAllCapture();
      setCameraError('Permita o acesso à câmera no navegador.');
    }
  }, [facingMode, stopAllCapture]);

  // Mantém a câmera sempre ativa ao abrir a aba de Câmera
  useEffect(() => {
    void startLiveCamera(facingMode);
    return () => {
      stopAllCapture();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFlipCamera = () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    if (mode === 'camera') {
      void startLiveCamera(nextFacing);
    }
  };

  const fullPhraseText = captions.map((c) => c.text).join(' ');

  const handleSpeakCaptions = () => {
    if (!fullPhraseText || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(fullPhraseText);
    utterance.lang = 'pt-BR';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section aria-labelledby="camera-heading" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            id="camera-heading"
            className="text-2xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] sm:text-3xl [text-wrap:balance]"
          >
            Libras para Texto
          </h1>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            onClick={handleFlipCamera}
            aria-label="Alternar câmera frontal ou traseira"
            className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-4 py-2 text-sm font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#292929] dark:text-[#F3EFF5] dark:hover:bg-[#323232] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" />
            {facingMode === 'user' ? 'Câmera Frontal' : 'Câmera Traseira'}
          </button>
        </div>
      </div>

      {/* Main Camera Viewport & Persistent Subtitles */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#4A2511] dark:border-[#383838] bg-[#1E0E06] dark:bg-[#171717]">
        {/* Status Header */}
        {(mode === 'camera' && (cameraStatus || liveCandidate)) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#4A2511] dark:border-[#2F2F2F] px-4 py-2.5 sm:px-5 sm:py-3 text-xs text-[#EBDDCB] dark:text-[#C4BAC9]">
            {cameraStatus ? (
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <span>{cameraStatus}</span>
              </div>
            ) : (
              <div />
            )}
            {liveCandidate && (
              <span className="font-mono text-[#FEB860] dark:text-[#FF8EB2]">
                {liveCandidate.label}
              </span>
            )}
          </div>
        )}

        {/* Video + Landmark Overlay Canvas */}
        <div className="relative h-[250px] sm:h-[380px] desktop:h-[420px] bg-[#241208] dark:bg-[#171717] overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-cover ${
              mode === 'camera' ? 'opacity-100' : 'opacity-0 pointer-events-none'
            } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
          />

          <canvas
            ref={overlayCanvasRef}
            data-testid="camera-landmark-canvas"
            className="absolute inset-0 h-full w-full pointer-events-none"
          />

          {mode === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-[#EBDDCB] dark:text-[#C4BAC9]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3B1E0E] dark:bg-[#292929] text-[#FEB860] dark:text-[#F66F97] mb-3">
                <CameraOff className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold text-[#F6EDDE] dark:text-[#F3EFF5]">
                {cameraError ? 'Sem acesso à câmera' : 'Abrindo câmera...'}
              </p>
              {cameraError && (
                <p className="mt-1.5 max-w-xs text-xs text-[#D8C5B0] dark:text-[#9E93A4]">
                  {cameraError}
                </p>
              )}
            </div>
          )}
        </div>

          {/* High-Contrast Persistent Translation Subtitle Deck */}
          <div
            aria-live="polite"
            data-testid="camera-caption-box"
            className="border-t border-[#4A2511] dark:border-[#2F2F2F] bg-[#1E0E06] dark:bg-[#292929] px-5 py-4"
          >
            <p className="min-h-[34px] text-xl sm:text-2xl font-bold leading-snug text-[#F6EDDE] dark:text-[#F3EFF5]">
              {fullPhraseText || 'O texto aparecerá aqui'}
            </p>
          </div>

          {/* Caption Management Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4A2511] dark:border-[#2F2F2F] bg-[#1E0E06] dark:bg-[#292929] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSpeakCaptions}
                disabled={!fullPhraseText}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#F66F97] px-3.5 py-2 text-xs font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-40 whitespace-nowrap"
              >
                <Volume2 className="h-4 w-4" />
                Ouvir frase
              </button>
              <button
                type="button"
                onClick={() => setCaptions((prev) => prev.slice(0, -1))}
                disabled={captions.length === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#5A321C] bg-[#2D170C] px-3 py-2 text-xs font-medium text-[#F6EDDE] hover:bg-[#3B1E0E] dark:border-[#4A4A4A] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40 whitespace-nowrap"
              >
                <Delete className="h-4 w-4" />
                Apagar última
              </button>
              <button
                type="button"
                onClick={() => setCaptions([])}
                disabled={captions.length === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#5A321C] bg-[#2D170C] px-3 py-2 text-xs font-medium text-[#F6EDDE] hover:bg-[#3B1E0E] dark:border-[#4A4A4A] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40 whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                Limpar tela
              </button>
            </div>
          </div>
      </div>
    </section>
  );
};