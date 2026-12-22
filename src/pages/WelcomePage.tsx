import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { HayyeLogo } from '../components/BotanicalDecors';
import { PWAInstallBanner } from '../components/PWAInstallBanner';

export const WelcomePage: React.FC = () => {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/inicio" replace />;
  }

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh relative flex flex-col justify-between overflow-hidden bg-[#163A2B] md:shadow-[0_24px_64px_rgba(22,58,43,0.18)]">
        <img
          src="/src/assets/images/splash_botanical_wellness_1796416708707.jpg"
          alt="Ambiente botânico sereno HAYYE"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#163A2B] via-[#163A2B]/65 to-[#163A2B]/40" />

        <div className="relative z-10 px-6 pt-10 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <HayyeLogo variant="light" size="lg" />
          </div>
          <PWAInstallBanner compact />
        </div>

        <div className="relative z-10 px-6 pb-10 pt-12 flex flex-col gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A35A] font-medium mb-2">
              Bem-estar integrativo
            </p>
            <h1 className="font-display text-4xl leading-[1.12] font-semibold text-[#FBF8F2]">
              Saúde integrativa. Vida plena.
            </h1>
            <p className="text-sm text-[#F6EFE3]/85 mt-3 leading-relaxed">
              Suplementação consciente, acompanhamento personalizado e uma comunidade de cuidado direto para sua rotina.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              to="/entrar"
              className="w-full h-12 rounded-[20px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center shadow-lg active:scale-[0.99] transition-transform"
            >
              Entrar
            </Link>

            <Link
              to="/cadastro"
              className="w-full h-12 rounded-[20px] border border-[#F6EFE3]/70 bg-[#163A2B]/35 backdrop-blur-xs text-[#FBF8F2] font-medium text-sm flex items-center justify-center hover:bg-white/10 transition-colors"
            >
              Criar conta
            </Link>
          </div>

          <div className="flex justify-center pt-1">
            <Link
              to="/ajuda"
              className="inline-flex items-center gap-1.5 text-xs text-[#F6EFE3]/85 hover:text-[#C9A35A] transition-colors py-2 px-3"
            >
              <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Precisa de ajuda?</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
