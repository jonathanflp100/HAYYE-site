import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { BotanicalSprig } from '../../components/BotanicalDecors';
import { LeadForm } from '../../components/site/LeadForm';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';

export const PublicProfessionalsPage: React.FC = () => {
  const { appLink } = useSiteSettings();

  return (
    <>
      <PageSeo
        title="Para profissionais de saúde · HAYYE Saúde Integrativa"
        description="Conheça os benefícios exclusivos para profissionais aprovados na HAYYE: condições diferenciadas, programa HAYYE Rewards e conteúdos técnicos."
        path="/profissionais"
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F6EFE3] to-[#FBF8F2] border-b border-[#163A2B]/8">
        <BotanicalSprig className="w-72 h-72 text-[#163A2B]/7 absolute -top-10 -right-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-20 relative z-10">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
              Médicos, nutricionistas e profissionais habilitados
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B] leading-[1.08]">
              Parceria científica e prática clínica com a HAYYE
            </h1>
            <p className="text-base sm:text-lg text-[#163A2B]/80 leading-relaxed">
              Apoie seus pacientes com suplementação selecionada, acompanhamento de hábitos pelo app e acesso exclusivo aos programas profissionais da plataforma.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={appLink('/cadastro')}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shadow-sm"
              >
                Ir para o cadastro no app
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                to="/rewards"
                className="border border-[#163A2B]/25 bg-white text-[#163A2B] font-semibold text-sm px-6 h-12 rounded-full inline-flex items-center gap-2 hover:border-[#163A2B]"
              >
                Conhecer HAYYE Rewards
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Como liberar o preço profissional (HAYYE Academy) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-14">
        <div className="rounded-3xl bg-[#F6EFE3] border border-[#C9A35A]/45 p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#163A2B]">
                Como liberar o preço profissional
              </h2>
              <p className="text-sm sm:text-base text-[#163A2B]/85 leading-relaxed">
                Para ter o preço profissional, basta ser aluno(a) de qualquer curso da Dra. Maryanne. Ainda não é?{' '}
                <Link
                  to="/cursos"
                  className="font-semibold text-[#24533F] underline underline-offset-4 hover:text-[#163A2B]"
                >
                  Conheça os cursos.
                </Link>
              </p>
            </div>
          </div>

          <Link
            to="/cursos"
            className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2 shadow-sm shrink-0 whitespace-nowrap"
          >
            Conheça os cursos
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Benefícios exclusivos */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
            Benefícios para profissionais aprovados
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
            O que você encontra após a aprovação
          </h2>
        </div>

        <MotionReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Sparkles,
                title: 'Condição comercial diferenciada',
                text: 'Acesso à tabela exclusiva para profissionais aprovados diretamente dentro do aplicativo, mantendo total separação da vitrine pública.',
              },
              {
                icon: Award,
                title: 'HAYYE Rewards por campanha',
                text: 'Participação na escada Bronze, Prata, Ouro e Diamante com metas objetivas de compras, novos compradores e recompras.',
              },
              {
                icon: BookOpen,
                title: 'Conteúdos técnicos e guias',
                text: 'Materiais curados pela Dra. Maryanne sobre formulações, uso consciente e hábitos integrativos para compartilhar com seus clientes.',
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className="rounded-3xl bg-white border border-[#163A2B]/10 p-7 space-y-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#F6EFE3] text-[#163A2B] flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#24533F]" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                    {b.title}
                  </h3>
                  <p className="text-sm text-[#163A2B]/75 leading-relaxed">{b.text}</p>
                </div>
              );
            })}
          </div>
        </MotionReveal>
      </section>

      {/* Como funciona a aprovação */}
      <section className="bg-[#F6EFE3] border-y border-[#163A2B]/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
              Validação de registro
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
              Como funciona a aprovação profissional
            </h2>
            <p className="text-sm text-[#163A2B]/75">
              Para preservar a seriedade clínica da plataforma, o perfil profissional passa por verificação manual antes da liberação.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: ClipboardCheck,
                step: 'Etapa 01 · Cadastro no app',
                desc: 'Crie sua conta no aplicativo HAYYE selecionando o perfil profissional e informando sua área de atuação.',
              },
              {
                icon: ShieldCheck,
                step: 'Etapa 02 · Envio do conselho',
                desc: 'Informe seu número de registro ativo (como CRM, CRN ou conselho equivalente) para conferência pela nossa equipe.',
              },
              {
                icon: HeartHandshake,
                step: 'Etapa 03 · Liberação imediata após análise',
                desc: 'Assim que aprovado, o app habilita condições profissionais, link de indicação direta e acesso completo ao módulo Rewards.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-3"
                >
                  <Icon className="w-5 h-5 text-[#C9A35A]" />
                  <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                    {item.step}
                  </h3>
                  <p className="text-sm text-[#163A2B]/75 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Formulário profissional */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
            Fale com nossa equipe de relacionamento profissional
          </h2>
          <p className="text-sm sm:text-base text-[#163A2B]/80 leading-relaxed">
            Quer tirar dúvidas sobre portfólio, campanhas Rewards ou aprovação do seu registro antes de criar sua conta? Envie sua mensagem ao lado.
          </p>
          <ul className="space-y-2.5 text-sm text-[#163A2B]/80 pt-1">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#24533F] shrink-0 mt-1" />
              <span>Indicação direta e transparente, sem modelo multinível</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#24533F] shrink-0 mt-1" />
              <span>Materiais educativos revisados para uso responsável</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#24533F] shrink-0 mt-1" />
              <span>Atendimento dedicado para profissionais parceiros</span>
            </li>
          </ul>
          <div className="pt-2">
            <a
              href={appLink('/cadastro')}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shadow-sm"
            >
              Ir para o cadastro no app
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          <LeadForm
            defaultInterest="profissional"
            lockInterest
            title="Cadastro de interesse profissional"
            subtitle="Conte-nos sua especialidade e cidade para agilizarmos seu atendimento."
            submitLabel="Enviar solicitação"
          />
        </div>
      </section>
    </>
  );
};
