import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] left-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-[#3B1E0E]/15 dark:border-[#FF9EBE]/40 bg-[#FEB860] dark:bg-[#F66F97] px-3.5 py-2 text-xs font-semibold text-[#3B1E0E] shadow-lg sm:right-auto desktop:bottom-4"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Modo offline — Vocabulário e progresso locais ativos.</span>
    </div>
  );
};
