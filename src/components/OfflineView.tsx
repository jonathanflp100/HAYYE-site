import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { HayyeLogo } from './BotanicalDecors';

export const OfflineBanner: React.FC = () => (
  <div className="bg-amber-900 text-[#FBF8F2] px-4 py-2 text-xs flex items-center justify-center gap-2">
    <WifiOff className="w-3.5 h-3.5 text-[#C9A35A] shrink-0" />
    <span>Você está offline. Alguns recursos dependem de conexão.</span>
  </div>
);

export const OfflineFallbackCard: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6 py-12">
    <div className="w-16 h-16 rounded-full bg-[#F6EFE3] border border-[#C9A35A]/30 flex items-center justify-center mb-5">
      <WifiOff className="w-7 h-7 text-[#163A2B]" strokeWidth={1.6} />
    </div>
    <HayyeLogo size="sm" />
    <h2 className="font-display text-2xl font-semibold text-[#163A2B] mt-4">
      Sem conexão com a internet
    </h2>
    <p className="text-sm text-[#163A2B]/70 mt-2 max-w-[300px] leading-relaxed">
      Não foi possível atualizar seus dados agora. Verifique sua conexão e tente novamente.
    </p>
    <button
      type="button"
      onClick={onRetry || (() => window.location.reload())}
      className="mt-6 inline-flex items-center gap-2 px-5 h-11 rounded-[16px] bg-[#163A2B] text-[#FBF8F2] text-sm font-medium hover:bg-[#24533F] transition-colors"
    >
      <RefreshCw className="w-4 h-4" />
      Tentar novamente
    </button>
  </div>
);
