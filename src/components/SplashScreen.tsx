import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  authReady: boolean;
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ authReady, onFinish }) => {
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const p1 = window.setTimeout(() => setProgress(62), 180);
    const p2 = window.setTimeout(() => setProgress(100), 900);
    const doneTimer = window.setTimeout(() => setMinDelayDone(true), 1400);

    return () => {
      window.clearTimeout(p1);
      window.clearTimeout(p2);
      window.clearTimeout(doneTimer);
    };
  }, []);

  useEffect(() => {
    if (minDelayDone && authReady) {
      const exitTimer = window.setTimeout(onFinish, 120);
      return () => window.clearTimeout(exitTimer);
    }
  }, [minDelayDone, authReady, onFinish]);

  return (
    <div
      data-testid="splash-screen"
      role="status"
      aria-label="Iniciando DuoManos"
      className="min-h-screen flex flex-col items-center justify-center bg-[#F6EDDE] px-6 text-[#3B1E0E] dark:bg-[#1F1F1F] dark:text-[#F3EFF5]"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-full bg-[#FEB860]/30 dark:bg-[#8B5D8E]/35 blur-md animate-pulse"
          />
          <img
            src="/assets/aistudio/image_a583b568.png"
            alt="Logo DuoManos"
            className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full object-cover border-4 border-[#FFFDF9] dark:border-[#383838] shadow-lg"
          />
        </div>

        <h1 className="mt-6 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5]">
          DuoManos
        </h1>

        <div
          aria-hidden="true"
          className="mt-6 h-1.5 w-44 overflow-hidden rounded-full bg-[#E2D2BA] dark:bg-[#323232]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F66F97] via-[#FA500B] to-[#8B5D8E] dark:from-[#8B5D8E] dark:via-[#B383B7] dark:to-[#DFC2E3] transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
