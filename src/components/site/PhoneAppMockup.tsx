import React from 'react';
import { BookOpen, HeartPulse, ShoppingBag, Sparkles } from 'lucide-react';
import { HayyeLogo } from '../BotanicalDecors';

export const PhoneAppMockup: React.FC = () => {
  return (
    <div className="relative mx-auto w-[280px] sm:w-[300px] rounded-[44px] bg-[#163A2B] p-3 shadow-[0_28px_60px_rgba(22,58,43,0.22)] border-4 border-[#24533F]">
      {/* Notch */}
      <div className="w-24 h-5 bg-[#163A2B] rounded-b-2xl mx-auto mb-1" />

      {/* Screen */}
      <div className="rounded-[34px] bg-[#FBF8F2] overflow-hidden border border-[#C9A35A]/25">
        <div className="bg-[#163A2B] px-5 pt-4 pb-6 text-[#FBF8F2] space-y-3">
          <div className="flex items-center justify-between">
            <HayyeLogo variant="light" size="sm" />
            <span className="text-[10px] text-[#C9A35A] font-medium">PWA</span>
          </div>
          <div>
            <p className="text-[11px] text-[#FBF8F2]/70">Seu cuidado diário</p>
            <p className="font-display text-xl font-semibold leading-tight">
              Rotina em equilíbrio
            </p>
          </div>
        </div>

        <div className="p-4 space-y-3 -mt-3 bg-[#FBF8F2] rounded-t-[20px]">
          <div className="rounded-2xl overflow-hidden h-28 relative border border-[#163A2B]/10">
            <img
              src="/src/assets/images/splash_botanical_wellness_1796416708707.jpg"
              alt="Aplicativo HAYYE saúde integrativa"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#163A2B]/80 via-[#163A2B]/20 to-transparent flex items-end p-3">
              <p className="text-xs font-medium text-[#FBF8F2]">
                Plano personalizado & Suplementação
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#F6EFE3] p-3 space-y-1">
              <ShoppingBag className="w-4 h-4 text-[#24533F]" />
              <p className="text-xs font-semibold text-[#163A2B]">Loja</p>
              <p className="text-[10px] text-[#163A2B]/65">Fórmulas puras</p>
            </div>
            <div className="rounded-xl bg-[#F6EFE3] p-3 space-y-1">
              <HeartPulse className="w-4 h-4 text-[#24533F]" />
              <p className="text-xs font-semibold text-[#163A2B]">Meu cuidado</p>
              <p className="text-[10px] text-[#163A2B]/65">Hábitos e metas</p>
            </div>
            <div className="rounded-xl bg-[#F6EFE3] p-3 space-y-1">
              <BookOpen className="w-4 h-4 text-[#24533F]" />
              <p className="text-xs font-semibold text-[#163A2B]">Conteúdos</p>
              <p className="text-[10px] text-[#163A2B]/65">Aulas e receitas</p>
            </div>
            <div className="rounded-xl bg-[#F6EFE3] p-3 space-y-1">
              <Sparkles className="w-4 h-4 text-[#C9A35A]" />
              <p className="text-xs font-semibold text-[#163A2B]">Indicações</p>
              <p className="text-[10px] text-[#163A2B]/65">Comissão direta</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
