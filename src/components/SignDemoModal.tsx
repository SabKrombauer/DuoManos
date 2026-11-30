import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { type LibrasSign } from '../data/librasSigns';
import {
  catalogItemToSign,
  formatEntryLabel,
  type VlibrasCatalogItem,
} from '../utils/vlibrasCatalog';
import { VLibrasPlayer, type VLibrasAvatarId } from './VLibrasPlayer';

interface SignDemoModalProps {
  item: VlibrasCatalogItem;
  defaultAvatar?: VLibrasAvatarId;
  defaultSpeed?: 0.7 | 1 | 1.4;
  isPracticed: boolean;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onPracticeSign?: (signId: string) => void;
  onSpeak: (text: string) => void;
}

const AVATARS: Array<{ id: VLibrasAvatarId; label: string }> = [
  { id: 'icaro', label: 'Ícaro' },
  { id: 'hosana', label: 'Hosana' },
  { id: 'guga', label: 'Guga' },
];

export const SignDemoModal: React.FC<SignDemoModalProps> = ({
  item,
  defaultAvatar = 'icaro',
  defaultSpeed = 1,
  isPracticed,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onClose,
  onPracticeSign,
  onSpeak,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [speed, setSpeed] = useState<0.7 | 1 | 1.4>(defaultSpeed);
  const [avatar, setAvatar] = useState<VLibrasAvatarId>(defaultAvatar);
  const [replayKey, setReplayKey] = useState(0);

  const sign: LibrasSign = catalogItemToSign(item);
  const label = formatEntryLabel(item);

  // Reset playback state cleanly whenever navigating to another sign in the gallery
  useEffect(() => {
    setIsPlaying(true);
    setReplayKey((k) => k + 1);
  }, [item.gloss]);

  // Continuous loop timer when "Repetição contínua" is active
  useEffect(() => {
    if (!isPlaying || !isLooping) return;
    const intervalMs = speed === 0.7 ? 5200 : speed === 1.4 ? 3200 : 4000;
    const timer = window.setInterval(() => {
      setReplayKey((k) => k + 1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, isLooping, speed, item.gloss]);

  // Keyboard shortcuts: Escape to close, ArrowLeft/ArrowRight to browse gallery signs
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      } else if (ev.key === 'ArrowLeft' && canPrev) {
        onPrev();
      } else if (ev.key === 'ArrowRight' && canNext) {
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, canPrev, canNext, onPrev, onNext]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-demo-modal-title"
      data-testid="sign-demo-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B1E0E]/60 dark:bg-black/75 p-2.5 sm:p-5 backdrop-blur-xs"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EFE5D6] dark:border-[#2F2F2F] px-4 py-2.5 sm:px-6 sm:py-3.5">
          <div className="min-w-0">
            <h2
              id="sign-demo-modal-title"
              data-testid="sign-demo-modal-title"
              className="truncate text-lg sm:text-xl font-bold text-[#3B1E0E] dark:text-[#F3EFF5]"
            >
              {label}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!canPrev}
              onClick={onPrev}
              aria-label="Sinal anterior da galeria"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canNext}
              onClick={onNext}
              aria-label="Próximo sinal da galeria"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar demonstração"
              data-testid="sign-demo-modal-close"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#7D5D49] hover:bg-[#EFE4D2] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:bg-[#323232] dark:hover:text-[#F3EFF5]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
          <div className="grid grid-cols-1 gap-3.5 sm:gap-6 desktop:grid-cols-12 desktop:items-start">
            {/* Left (7 cols): Video-Style Demonstration Player */}
            <div className="overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#171717] desktop:col-span-7">
              <div className="relative h-48 sm:h-72 desktop:h-88 bg-[#FFFDF9] dark:bg-[#171717]">
                <VLibrasPlayer
                  gloss={item.gloss}
                  isPlaying={isPlaying}
                  speed={speed}
                  avatar={avatar}
                  showSubtitles={true}
                  replayKey={replayKey}
                  title={`Demonstração do sinal ${label}`}
                />
              </div>

              {/* Transport Controls Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE5D6] dark:border-[#2F2F2F] bg-[#FFFDF9] dark:bg-[#292929] px-3.5 py-2.5 sm:px-4 sm:py-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pausar demonstração' : 'Reproduzir demonstração'}
                    title={isPlaying ? 'Pausar' : 'Reproduzir'}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-[#F66F97] text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(true);
                      setReplayKey((k) => k + 1);
                    }}
                    aria-label="Repetir demonstração"
                    title="Repetir"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    aria-pressed={isLooping}
                    aria-label={isLooping ? 'Desativar repetição contínua' : 'Ativar repetição contínua'}
                    title="Repetição contínua"
                    onClick={() => setIsLooping((l) => !l)}
                    className={`inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl transition-colors ${
                      isLooping
                        ? 'bg-[#8B5D8E] text-white'
                        : 'border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]'
                    }`}
                  >
                    <Repeat className="h-4 w-4" />
                  </button>
                </div>

                {/* Speed Controls */}
                <div className="flex items-center gap-1" role="group" aria-label="Velocidade do vídeo">
                  {([0.7, 1, 1.4] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSpeed(spd)}
                      className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-mono font-semibold tabular-nums transition-colors ${
                        speed === spd
                          ? 'bg-[#8B5D8E] text-white'
                          : 'bg-[#EFE4D2] text-[#6E4B35] hover:bg-[#E5D7C0] dark:bg-[#323232] dark:text-[#C4BAC9] dark:hover:bg-[#3C3C3C]'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Avatar Picker */}
              <div className="flex items-center justify-between gap-2 border-t border-[#EFE5D6] dark:border-[#2F2F2F] bg-[#FAF4EA] dark:bg-[#171717] px-3.5 py-2 sm:px-4 sm:py-2.5">
                <span className="text-xs font-medium text-[#6E4B35] dark:text-[#C4BAC9]">Intérprete 3D:</span>
                <div className="inline-flex items-center gap-1" role="group" aria-label="Escolher avatar da demonstração">
                  {AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        avatar === av.id
                          ? 'bg-[#FFFDF9] text-[#3B1E0E] shadow-xs ring-1 ring-[#E2D2BA] dark:bg-[#292929] dark:text-[#F3EFF5] dark:ring-[#4A4A4A]'
                          : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                      }`}
                    >
                      {av.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right (5 cols): Audio & Actions */}
            <div className="space-y-3 sm:space-y-4 desktop:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#7D5D49] dark:text-[#9E93A4]">
                  Ouvir palavra em português
                </span>
                <button
                  type="button"
                  onClick={() => onSpeak(item.word)}
                  aria-label={`Ouvir pronúncia de ${item.word}`}
                  className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#E2D2BA] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {onPracticeSign && (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onPracticeSign(sign.id)}
                    className={`inline-flex w-full min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                      isPracticed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isPracticed ? 'Sinal já praticado' : 'Registrar prática (+15 XP)'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
