import React from 'react';
import { ExternalLink, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { buildWhatsappSupportHref } from '../../lib/siteConfig';
import { LeadForm } from '../../components/site/LeadForm';
import { PageSeo } from '../../components/site/PageSeo';

export const PublicContactPage: React.FC = () => {
  const { settings, appLink } = useSiteSettings();
  const whatsappHref = buildWhatsappSupportHref(settings.support_whatsapp);

  return (
    <>
      <PageSeo
        title="Contato · HAYYE Saúde Integrativa"
        description="Entre em contato com a equipe da HAYYE para dúvidas sobre produtos, parcerias profissionais ou uso do aplicativo."
        path="/contato"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
                Atendimento HAYYE
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
                Fale com nossa equipe
              </h1>
              <p className="text-base text-[#163A2B]/80 leading-relaxed">
                Tem dúvidas sobre suplementos, cadastro profissional, parcerias ou acesso ao aplicativo? Envie sua mensagem ou utilize nossos canais oficiais.
              </p>
            </div>

            {whatsappHref && (
              <div className="rounded-2xl bg-[#F6EFE3] border border-[#C9A35A]/35 p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-[#163A2B]">
                  <MessageCircle className="w-5 h-5 text-[#24533F]" />
                  <h2 className="font-display text-2xl font-semibold">
                    Atendimento via WhatsApp
                  </h2>
                </div>
                <p className="text-sm text-[#163A2B]/75">
                  Converse diretamente com nosso suporte para orientações rápidas sobre pedidos ou acesso ao PWA.
                </p>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2 shadow-sm"
                >
                  Chamar no WhatsApp
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#163A2B]">
                <Mail className="w-4 h-4 text-[#C9A35A]" />
                <span className="text-sm font-semibold">Já usa o aplicativo HAYYE?</span>
              </div>
              <p className="text-xs text-[#163A2B]/70 leading-relaxed">
                Para acompanhar pedidos, extrato de indicações, consultas no HAYYE Care ou seu plano de hábitos, acesse diretamente o app.
              </p>
              <a
                href={appLink('/')}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#24533F] inline-flex items-center gap-1.5 hover:underline underline-offset-4"
              >
                Abrir o aplicativo agora
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#163A2B]/65 pt-1">
              <ShieldCheck className="w-4 h-4 text-[#24533F] shrink-0 mt-0.5" />
              <p>
                Este canal não realiza atendimentos médicos de emergência. Em caso de urgência, ligue 192 ou procure um pronto-socorro.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <LeadForm
              defaultInterest="contato"
              title="Enviar mensagem para a HAYYE"
              subtitle="Preencha os campos abaixo para falar com nossa equipe."
              submitLabel="Enviar contato"
            />
          </div>
        </div>
      </div>
    </>
  );
};
