import React from 'react';
import { CheckCircle2, Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B1E0E]/60 dark:bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-29_at_13.41.05_3e9c4472.jpeg"
              alt="Logo DuoManos"
              className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-[#E2D2BA] dark:ring-[#383838]"
            />
            <div>
              <h2 id="install-modal-title" className="text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Instalar o DuoManos
              </h2>
              <p className="text-xs text-[#7D5D49] dark:text-[#9E93A4]">
                Aplicativo Web Progressivo (PWA) pronto para Android e Desktop
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de instalação"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#7D5D49] hover:bg-[#EFE4D2] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:bg-[#323232] dark:hover:text-[#F3EFF5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-[#6E4B35] dark:text-[#C4BAC9]">
          {isInstalled ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>
                O aplicativo já está instalado neste dispositivo e operando em modo independente.
              </span>
            </div>
          ) : isInstallable ? (
            <div className="rounded-xl border border-[#F7B5C8] bg-[#FFEAF0] dark:border-[#6A456D] dark:bg-[#312433] p-4 space-y-3">
              <p className="text-sm text-[#3B1E0E] dark:text-[#F3EFF5]">
                Instale o <strong>DuoManos</strong> diretamente na tela inicial do seu Android ou computador com suporte offline.
              </p>
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F66F97] px-5 py-2.5 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors"
              >
                <Download className="h-4 w-4" />
                Instalar Aplicativo Agora
              </button>
            </div>
          ) : isIOS ? (
            <div className="rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] dark:border-[#383838] dark:bg-[#171717] p-4 space-y-2 text-xs leading-relaxed">
              <p className="font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">Como instalar no iPhone / iPad (Safari):</p>
              <p>1. Toque no botão <strong>Compartilhar</strong> na barra do Safari.</p>
              <p>2. Role até <strong>Adicionar à Tela de Início</strong> e confirme.</p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] dark:border-[#383838] dark:bg-[#171717] p-4 space-y-2 text-xs leading-relaxed">
              <p className="font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">Instalação direta no Android (Chrome):</p>
              <p>
                Abra este endereço no Google Chrome do Android, toque no menu (⋮) e selecione <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong> para executá-lo em tela cheia com ícone nativo.
              </p>
            </div>
          )}

          <div className="border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B5D8E] dark:text-[#C79AC9]">
              Distribuição em formato APK (Android)
            </h3>
            <p className="text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
              Este projeto já inclui Manifesto Web App, ícones mascaráveis (192px e 512px), Service Worker offline e permissão de câmera configurada. Para gerar o pacote <code className="font-mono text-[#3B1E0E] dark:text-[#F3EFF5]">.apk</code> instalável:
            </p>
            <ol className="space-y-1 text-xs text-[#3B1E0E] dark:text-[#F3EFF5] font-mono bg-[#FAF4EA] dark:bg-[#171717] rounded-xl p-3 border border-[#E2D2BA] dark:border-[#383838]">
              <li>1. npm run build</li>
              <li>2. npx cap init &quot;DuoManos&quot; br.com.duomanos.libras</li>
              <li>3. npx cap add android &amp;&amp; npx cap sync</li>
            </ol>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[#E2D2BA] px-5 py-2 text-sm font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:text-[#F3EFF5] dark:hover:bg-[#323232]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
