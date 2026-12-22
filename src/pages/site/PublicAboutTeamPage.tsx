import React, { useEffect, useState } from 'react';
import { CalendarCheck, ExternalLink, HeartPulse, ShieldCheck, Stethoscope } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { resolveCareProPhotoUrl } from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { BotanicalSprig } from '../../components/BotanicalDecors';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';
import { SafeImage } from '../../components/site/SafeImage';

interface CareProfessionalPublic {
  id: string;
  name: string;
  photo_url: string | null;
  specialty: string | null;
  credentials: string | null;
  bio: string | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HY';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const PublicAboutTeamPage: React.FC = () => {
  const { settings, appLink } = useSiteSettings();
  const [team, setTeam] = useState<CareProfessionalPublic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadTeam() {
      setLoading(true);
      try {
        if (!supabase) {
          if (mounted) setTeam([]);
          return;
        }
        const { data, error } = await supabase
          .from('care_professionals')
          .select('id, name, photo_url, specialty, credentials, bio')
          .eq('active', true);

        if (!mounted || error || !Array.isArray(data)) {
          if (mounted) setTeam([]);
          return;
        }
        setTeam(data as CareProfessionalPublic[]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadTeam();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <PageSeo
        title="Dra. Maryanne e equipe · HAYYE Saúde Integrativa"
        description="Conheça a curadoria científica da Dra. Maryanne, a metodologia integrativa da HAYYE e a equipe multidisciplinar de cuidado."
        path="/sobre"
      />

      {/* Apresentação Dra. Maryanne */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F6EFE3] to-[#FBF8F2] border-b border-[#163A2B]/8">
        <BotanicalSprig className="w-72 h-72 text-[#163A2B]/7 absolute -top-8 -right-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-5">
            <div className="aspect-[4/5] rounded-3xl overflow-hidden bg-[#F6EFE3] border border-[#C9A35A]/35 shadow-lg">
              <img
                src="/src/assets/images/dra_maryanne_portrait_1796417871243.jpg"
                alt="Dra. Maryanne — Curadoria e metodologia HAYYE"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
              Liderança científica e cuidado humano
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
              Dra. Maryanne e equipe HAYYE
            </h1>
            <p className="text-base sm:text-lg text-[#163A2B]/85 leading-relaxed whitespace-pre-line">
              {settings.site_doctor_bio}
            </p>
            <div className="rounded-2xl bg-white/85 border border-[#163A2B]/10 p-6 space-y-2">
              <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                Nossa metodologia de saúde integrativa
              </h2>
              <p className="text-sm text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                {settings.site_about}
              </p>
            </div>
            <div className="pt-2">
              <a
                href={appLink('/hayye-care')}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shadow-sm"
              >
                Agendar pelo app
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Pilares metodológicos */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <MotionReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: 'Rigor nas formulações',
                desc: 'Seleção criteriosa de matérias-primas, transparência de ingredientes e orientação clara de uso.',
              },
              {
                icon: HeartPulse,
                title: 'Hábitos sustentáveis',
                desc: 'Pequenas metas diárias de hidratação, sono, movimento e nutrição acompanhadas no aplicativo.',
              },
              {
                icon: Stethoscope,
                title: 'Acolhimento sem excessos',
                desc: 'Quando o usuário deseja atendimento individualizado, o HAYYE Care conecta com profissionais habilitados de forma opcional e transparente.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F6EFE3] text-[#24533F] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#163A2B]/75 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </MotionReveal>
      </section>

      {/* Equipe multidisciplinar (care_professionals) */}
      <section className="bg-[#F6EFE3]/75 border-y border-[#163A2B]/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
                HAYYE Care
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
                Equipe de atendimento
              </h2>
              <p className="text-sm text-[#163A2B]/75">
                Profissionais disponíveis para consultas online ou presenciais diretamente pelo aplicativo.
              </p>
            </div>
            <a
              href={appLink('/hayye-care')}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2"
            >
              Agendar pelo app
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="h-72 rounded-3xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : team.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#163A2B]/10 p-10 text-center space-y-3 max-w-2xl mx-auto">
              <CalendarCheck className="w-8 h-8 text-[#C9A35A] mx-auto" />
              <p className="text-sm text-[#163A2B]/75">
                Os perfis da equipe multidisciplinar ficam disponíveis e atualizados diretamente no módulo HAYYE Care do aplicativo.
              </p>
              <a
                href={appLink('/hayye-care')}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-6 h-10 rounded-full inline-flex items-center gap-2"
              >
                Agendar pelo app
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : (
            <MotionReveal>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {team.map((pro) => {
                  const photo = resolveCareProPhotoUrl(pro.photo_url);
                  return (
                    <article
                      key={pro.id}
                      className="rounded-3xl bg-white border border-[#163A2B]/10 p-6 flex flex-col justify-between space-y-5"
                    >
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#F6EFE3] border border-[#C9A35A]/30 shrink-0 flex items-center justify-center">
                            <SafeImage
                              src={photo}
                              alt={pro.name}
                              className="w-full h-full object-cover"
                              fallback={
                                <span className="font-display text-xl font-semibold text-[#163A2B]">
                                  {getInitials(pro.name)}
                                </span>
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display text-2xl font-semibold text-[#163A2B] leading-snug">
                              {pro.name}
                            </h3>
                            {pro.specialty && (
                              <p className="text-xs font-semibold text-[#24533F]">
                                {pro.specialty}
                              </p>
                            )}
                            {pro.credentials && (
                              <p className="text-xs text-[#163A2B]/65 mt-0.5">
                                {pro.credentials}
                              </p>
                            )}
                          </div>
                        </div>

                        {pro.bio && (
                          <p className="text-sm text-[#163A2B]/80 leading-relaxed">
                            {pro.bio}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#163A2B]/8">
                        <a
                          href={appLink('/hayye-care')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#163A2B] inline-flex items-center gap-1.5 hover:underline underline-offset-4"
                        >
                          Agendar pelo app
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </MotionReveal>
          )}
        </div>
      </section>
    </>
  );
};
