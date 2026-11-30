import React, { useEffect } from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import { tryLockMobilePortrait } from '../hooks/useViewportMode';

interface MobilePortraitLockProps {
  visible: boolean;
}

export const MobilePortraitLock: React.FC<MobilePortraitLockProps> = ({ visible }) => {
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [visible]);

  if (!visible) return null;

  const canTryFullscreenLock =
    typeof document !== 'undefined' &&
    typeof document.documentElement.requestFullscreen === 'function';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-portrait-lock-title"
      data-testid="mobile-portrait-lock"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F6EDDE] px-6 py-6 text-center text-[#3B1E0E] dark:bg-[#1F1F1F] dark:text-[#F3EFF5]"
    >
      <div className="max-w-sm rounded-3xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] px-6 py-6 shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE5EE] text-[#8B5D8E] dark:bg-[#4E2C53] dark:text-[#DFAFE4]">
          <div className="relative flex items-center justify-center">
            <Smartphone className="h-7 w-7" />
            <RotateCcw className="absolute -right-2 -top-2 h-4 w-4 text-[#F66F97] dark:text-[#FF8EB2]" />
          </div>
        </div>

        <h2
          id="mobile-portrait-lock-title"
          className="mt-4 font-display text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]"
        >
          Use na posição vertical
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
          No celular, o DuoManos fica travado no modo vertical. Gire o aparelho para continuar.
        </p>

        {canTryFullscreenLock && (
          <button
            type="button"
            onClick={() => void tryLockMobilePortrait(true)}
            className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-[#F66F97] px-4 py-2 text-xs font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors"
          >
            Travar em tela cheia vertical
          </button>
        )}
      </div>
    </div>
  );
};
