import React from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, ShieldCheck, XCircle } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';

export const PublicReferralPage: React.FC = () => {
  const { appLink } = useSiteSettings();

  return (
    <>
      <PageSeo
        title="Indique e ganhe · HAYYE Saúde Integrativa"
        description="Entenda como funciona o programa de indicação direta da HAYYE: simples, transparente e sem marketing multinível."
        path="/indique"
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-16 space-y-14">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
            Indicação direta e transparente
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
            Indique e ganhe com transparência
          </h1>
          <p className="text-base sm:text-lg text-[#163A2B]/80 leading-relaxed">
            Qualquer cliente cadastrado na HAYYE pode compartilhar seu link pessoal. Quando alguém se cadastra pelo seu link e realiza compras pagas, você recebe comissão direta — e esse vínculo permanece para sempre.
          </p>
        </div>

        <MotionReveal>
          <div className="rounded-3xl bg-[#F6EFE3] border border-[#C9A35A]/35 p-8 sm:p-10 space-y-6">
            <h2 className="font-display text-3xl font-semibold text-[#163A2B]">
              Um exemplo simples de como funciona
            </h2>

            <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-4">
              <p className="text-base sm:text-lg font-medium text-[#163A2B] leading-relaxed">
                “Você indica a Ana: ganha nas compras da Ana. A Ana indica o João: quem ganha é a Ana, não você.”
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm">
                <div className="rounded-xl bg-[#FBF8F2] p-4 flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#24533F] shrink-0 mt-0.5" />
                  <p className="text-[#163A2B]/85">
                    <strong>Comissão de 1º nível:</strong> válida sobre pedidos pagos feitos por quem você indicou diretamente.
                  </p>
                </div>

                <div className="rounded-xl bg-[#FBF8F2] p-4 flex items-start gap-2.5">
                  <XCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <p className="text-[#163A2B]/85">
                    <strong>Não é marketing multinível:</strong> não existe ganho sobre indicados de indicados nem estrutura em pirâmide.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </MotionReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01. Compartilhe seu link',
              text: 'Acesse o aplicativo HAYYE e copie seu link pessoal ou QR Code de indicação.',
            },
            {
              step: '02. Vínculo permanente',
              text: 'Quem cria conta pelo seu link fica vinculado diretamente a você para futuras compras.',
            },
            {
              step: '03. Regras claras',
              text: 'Percentuais, prazos de liberação e solicitações de saque via Pix ficam transparentes no extrato do app.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-2"
            >
              <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                {item.step}
              </h3>
              <p className="text-sm text-[#163A2B]/75 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="rounded-3xl bg-[#163A2B] text-[#FBF8F2] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs text-[#C9A35A] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Sem promessa de ganhos fixos
            </div>
            <h2 className="font-display text-3xl font-semibold">
              Quer começar a indicar?
            </h2>
            <p className="text-sm text-[#FBF8F2]/80">
              Entre no aplicativo da HAYYE para gerar seu link exclusivo e acompanhar suas indicações diretas.
            </p>
          </div>
          <a
            href={appLink('/indicacoes')}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shrink-0"
          >
            Pegar meu link no app
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </>
  );
};
