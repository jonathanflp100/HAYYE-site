import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isDismissed, install, dismiss } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isDismissed) return null;
  if (!isInstallable && !isIOS) return null;

  return (
    <>
      <div
        className={`flex items-center justify-between gap-3 rounded-[20px] bg-[#163A2B] text-[#FBF8F2] shadow-sm ${
          compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#24533F] border border-[#C9A35A]/30 flex items-center justify-center shrink-0">
            <Download className="w-4 h-4 text-[#C9A35A]" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#FBF8F2] truncate">
              Instalar app HAYYE
            </p>
            <p className="text-[11px] text-[#F6EFE3]/80 truncate">
              {isIOS
                ? 'Adicione à Tela de Início do iPhone'
                : 'Acesso rápido na tela inicial do celular'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="px-3 py-1.5 rounded-xl gold-cta-gradient text-[#163A2B] text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-transform min-h-[34px]"
            >
              Instalar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="px-3 py-1.5 rounded-xl gold-cta-gradient text-[#163A2B] text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-transform min-h-[34px]"
            >
              Como instalar
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dispensar aviso de instalação"
            className="p-1.5 rounded-lg text-[#F6EFE3]/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-[440px] rounded-[24px] bg-[#FBF8F2] p-6 shadow-xl border border-[#163A2B]/10">
            <div className="flex items-center justify-between mb-3">
              <h3
                id="ios-install-title"
                className="font-display text-2xl font-semibold text-[#163A2B]"
              >
                Instalar no iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fechar instruções"
                className="p-2 rounded-full text-[#163A2B]/60 hover:bg-[#F6EFE3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#163A2B]/80 leading-relaxed mb-4">
              No Safari do iPhone, siga os passos abaixo para instalar o HAYYE como aplicativo:
            </p>
            <ol className="space-y-3 text-sm text-[#163A2B]">
              <li className="flex items-start gap-3 p-3 rounded-[16px] bg-[#F6EFE3]">
                <Share className="w-5 h-5 text-[#24533F] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>
                  Toque em <strong>Compartilhar</strong> na barra inferior do Safari.
                </span>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-[16px] bg-[#F6EFE3]">
                <PlusSquare className="w-5 h-5 text-[#24533F] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>
                  Role as opções e toque em <strong>Adicionar à Tela de Início</strong>.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full h-11 rounded-[16px] bg-[#163A2B] text-[#FBF8F2] text-sm font-medium hover:bg-[#24533F] transition-colors"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};
