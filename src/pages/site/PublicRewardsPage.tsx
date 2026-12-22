import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Gem,
  Medal,
  Package,
  Plane,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { formatBRL, formatDateBR } from '../../lib/format';
import {
  fetchPublicCampaign,
  fetchPublicRewards,
  resolveCampaignBannerUrl,
  resolveRewardAssetUrl,
  type PublicCampaign,
  type PublicRewardTier,
} from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { BotanicalSprig } from '../../components/BotanicalDecors';
import { LeadForm } from '../../components/site/LeadForm';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';
import { SafeImage } from '../../components/site/SafeImage';

interface TierVisualStyle {
  kickerText: string;
  cardBorder: string;
  cardBg: string;
  accentBar: string;
  stepHeightClass: string;
  railHeightClass: string;
  isDiamond: boolean;
  medalColor: string;
  medalSurface: string;
  dividerClass: string;
}

function getTierVisualStyle(tierName: string, index: number): TierVisualStyle {
  const normalized = tierName.toLowerCase();
  if (normalized.includes('diamante') || index === 3) {
    return {
      kickerText: 'text-sky-300',
      cardBorder: 'border-sky-300/45 shadow-[0_22px_50px_rgba(2,132,199,0.18)]',
      cardBg: 'bg-gradient-to-br from-[#163A2B] via-[#1C4735] to-[#0F2A1F] text-[#FBF8F2]',
      accentBar: 'from-sky-300 via-sky-400 to-cyan-200',
      stepHeightClass: 'lg:mt-0',
      railHeightClass: 'h-16 bg-gradient-to-t from-sky-600 to-sky-300',
      isDiamond: true,
      medalColor: 'text-sky-300',
      medalSurface: 'bg-sky-400/15 border border-sky-300/40',
      dividerClass: 'border-sky-300/20',
    };
  }
  if (normalized.includes('ouro') || index === 2) {
    return {
      kickerText: 'text-[#8C6422]',
      cardBorder: 'border-[#C9A35A]/60 shadow-[0_18px_40px_rgba(201,163,90,0.16)]',
      cardBg: 'bg-gradient-to-br from-[#FFFDF8] to-[#F6EFE3] text-[#163A2B]',
      accentBar: 'from-[#D9B872] to-[#B98E45]',
      stepHeightClass: 'lg:mt-5',
      railHeightClass: 'h-12 bg-gradient-to-t from-[#B98E45] to-[#DFC281]',
      isDiamond: false,
      medalColor: 'text-[#B98E45]',
      medalSurface: 'bg-[#F6EFE3] border border-[#C9A35A]/45',
      dividerClass: 'border-[#163A2B]/10',
    };
  }
  if (normalized.includes('prata') || index === 1) {
    return {
      kickerText: 'text-slate-600',
      cardBorder: 'border-slate-300/80 shadow-[0_12px_30px_rgba(22,58,43,0.06)]',
      cardBg: 'bg-white text-[#163A2B]',
      accentBar: 'from-slate-300 to-slate-400',
      stepHeightClass: 'lg:mt-10',
      railHeightClass: 'h-8 bg-gradient-to-t from-slate-400 to-slate-200',
      isDiamond: false,
      medalColor: 'text-slate-500',
      medalSurface: 'bg-slate-100 border border-slate-300/80',
      dividerClass: 'border-[#163A2B]/10',
    };
  }
  return {
    kickerText: 'text-amber-800',
    cardBorder: 'border-amber-700/25 shadow-[0_10px_24px_rgba(22,58,43,0.05)]',
    cardBg: 'bg-white text-[#163A2B]',
    accentBar: 'from-amber-700 to-amber-500',
    stepHeightClass: 'lg:mt-14',
    railHeightClass: 'h-5 bg-gradient-to-t from-amber-700 to-amber-500',
    isDiamond: false,
    medalColor: 'text-amber-700',
    medalSurface: 'bg-amber-50 border border-amber-700/25',
    dividerClass: 'border-[#163A2B]/10',
  };
}

interface RewardKindMeta {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

function getRewardKindMeta(kind?: string | null): RewardKindMeta {
  const normalized = (kind || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  switch (normalized) {
    case 'placa':
      return { label: 'Placa', Icon: Award };
    case 'trofeu':
      return { label: 'Troféu', Icon: Trophy };
    case 'viagem':
      return { label: 'Viagem', Icon: Plane };
    case 'certificado':
      return { label: 'Certificado', Icon: ScrollText };
    case 'evento':
      return { label: 'Evento', Icon: Ticket };
    case 'kit':
      return { label: 'Kit', Icon: Package };
    default:
      return { label: kind?.trim() || 'Prêmio', Icon: Award };
  }
}

export const PublicRewardsPage: React.FC = () => {
  const { appLink } = useSiteSettings();
  const [tiers, setTiers] = useState<PublicRewardTier[]>([]);
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [focusSignal, setFocusSignal] = useState(0);
  const formSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      try {
        const [rewardsData, campaignData] = await Promise.all([
          fetchPublicRewards(),
          fetchPublicCampaign(),
        ]);
        if (mounted) {
          setTiers(rewardsData);
          setCampaign(campaignData);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const campaignBannerUrl = campaign ? resolveCampaignBannerUrl(campaign.banner_url) : null;
  const campaignPeriodText = campaign
    ? campaign.period_start && campaign.period_end
      ? `${formatDateBR(campaign.period_start)} – ${formatDateBR(campaign.period_end)}`
      : campaign.period_start
      ? `A partir de ${formatDateBR(campaign.period_start)}`
      : campaign.period_end
      ? `Até ${formatDateBR(campaign.period_end)}`
      : null
    : null;

  const openProfessionalForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setFocusSignal((prev) => prev + 1);
  };

  const totalRewardsCount = tiers.reduce((acc, tier) => acc + tier.rewards.length, 0);
  const hasVisibleTiers = tiers.length > 0 && tiers.some((t) => t.tier_name.trim().length > 0);

  return (
    <>
      <PageSeo
        title="HAYYE Rewards · Programa de reconhecimento para profissionais"
        description="Conheça a escada Bronze, Prata, Ouro e Diamante do HAYYE Rewards, exclusivo para profissionais de saúde aprovados na campanha vigente."
        path="/rewards"
      />

      {/* Hero Editorial Flagship */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#163A2B] via-[#1B4432] to-[#112C21] text-[#FBF8F2] border-b border-[#C9A35A]/30">
        <BotanicalSprig className="w-96 h-96 text-[#C9A35A]/12 absolute -top-16 -right-16 pointer-events-none" />
        <BotanicalSprig className="w-64 h-64 text-[#FBF8F2]/6 absolute -bottom-16 -left-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-[#DFC281]">
                <Award className="w-4 h-4" />
                Exclusivo para profissionais de saúde aprovados
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[60px] font-semibold leading-[1.06] tracking-tight">
                HAYYE Rewards
              </h1>

              <p className="text-base sm:text-lg text-[#FBF8F2]/85 leading-relaxed max-w-xl">
                Um programa de reconhecimento estruturado por campanhas que valoriza a consistência clínica e o acompanhamento contínuo dos seus pacientes — avançando pelos níveis Bronze, Prata, Ouro e Diamante.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={openProfessionalForm}
                  className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shadow-md cursor-pointer transition-transform active:scale-[0.99] whitespace-nowrap"
                >
                  Sou profissional: quero participar
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={appLink('/rewards')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-[#FBF8F2]/30 hover:border-[#C9A35A] text-[#FBF8F2] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Ver progresso no app
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              {/* Ascending Emblem Staircase Visual */}
              <div className="rounded-3xl bg-[#24533F]/55 border border-[#C9A35A]/30 p-7 space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-[#DFC281]">
                    <CalendarClock className="w-5 h-5" />
                    <h2 className="font-display text-2xl font-semibold text-[#FBF8F2]">
                      Escada de níveis
                    </h2>
                  </div>
                  <span className="text-xs text-[#FBF8F2]/70">Campanha vigente</span>
                </div>

                <div className="grid grid-cols-4 gap-3 items-end pt-3" aria-hidden="true">
                  {[
                    { name: 'Bronze', bar: 'h-8 from-amber-700 to-amber-500', iconColor: 'text-amber-400', diamond: false },
                    { name: 'Prata', bar: 'h-13 from-slate-400 to-slate-200', iconColor: 'text-slate-200', diamond: false },
                    { name: 'Ouro', bar: 'h-18 from-[#B98E45] to-[#DFC281]', iconColor: 'text-[#DFC281]', diamond: false },
                    { name: 'Diamante', bar: 'h-24 from-sky-600 to-sky-300', iconColor: 'text-sky-300', diamond: true },
                  ].map((step) => (
                    <div key={step.name} className="flex flex-col items-center gap-2">
                      {step.diamond ? (
                        <Gem className={`w-6 h-6 ${step.iconColor}`} />
                      ) : (
                        <Medal className={`w-5 h-5 ${step.iconColor}`} />
                      )}
                      <div className={`w-full rounded-t-xl bg-gradient-to-t ${step.bar}`} />
                      <span className="text-xs text-[#FBF8F2]/85 font-medium">{step.name}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#FBF8F2]/12 space-y-2.5 text-sm text-[#FBF8F2]/80">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#DFC281] shrink-0 mt-1" />
                    <span>Exclusivo para perfis profissionais com registro validado.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#DFC281] shrink-0 mt-1" />
                    <span>Metas dos 3 pilares e prêmios atualizados a cada campanha.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Campanha Atual (oculto quando public_campaign() retorna nulo) */}
      {campaign && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-14">
          <MotionReveal>
            <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-[#F6EFE3] to-[#FBF8F2] border border-[#C9A35A]/45 shadow-[0_14px_38px_rgba(22,58,43,0.08)]">
              <div
                className={`grid grid-cols-1 ${
                  campaignBannerUrl ? 'lg:grid-cols-12' : ''
                } items-stretch`}
              >
                {campaignBannerUrl && (
                  <div className="lg:col-span-5 min-h-[220px] bg-[#163A2B] overflow-hidden">
                    <SafeImage
                      src={campaignBannerUrl}
                      alt={campaign.name || 'Campanha atual HAYYE Rewards'}
                      className="w-full h-full object-cover"
                      loading="eager"
                      fallback={
                        <div className="w-full h-full flex items-center justify-center bg-[#163A2B] text-[#C9A35A]/70">
                          <Trophy className="w-10 h-10" />
                        </div>
                      }
                    />
                  </div>
                )}

                <div
                  className={`${
                    campaignBannerUrl ? 'lg:col-span-7' : ''
                  } p-7 sm:p-10 flex flex-col justify-center space-y-4`}
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#8C6422]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#C9A35A]" />
                      Campanha atual
                    </span>
                    {campaignPeriodText && (
                      <span className="inline-flex items-center gap-1.5 text-[#163A2B]/70">
                        <CalendarDays className="w-3.5 h-3.5 text-[#24533F]" />
                        {campaignPeriodText}
                      </span>
                    )}
                  </div>

                  {campaign.name && (
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B] leading-tight">
                      {campaign.name}
                    </h2>
                  )}

                  {campaign.description && (
                    <p className="text-sm sm:text-base text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                      {campaign.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </MotionReveal>
        </section>
      )}

      {/* Os 3 Pilares */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-18">
        <MotionReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-medium text-[#24533F]">Critérios objetivos</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
                Três pilares para avançar de nível
              </h2>
            </div>
            <p className="text-sm text-[#163A2B]/75 max-w-md leading-relaxed">
              O avanço dentro de cada campanha considera simultaneamente os três indicadores acompanhados em tempo real no aplicativo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                number: '01',
                icon: ShoppingBag,
                title: 'Cota de compras',
                desc: 'Volume acumulado em pedidos pagos no período da campanha vigente, contabilizado em R$.',
              },
              {
                number: '02',
                icon: UserPlus,
                title: 'Novos indicados compradores',
                desc: 'Novas pessoas que acessaram pelo seu link pessoal e concluíram a primeira compra paga.',
              },
              {
                number: '03',
                icon: RefreshCw,
                title: 'Clientes que recompraram',
                desc: 'Clientes diretos que mantiveram continuidade no cuidado realizando novas compras dentro da campanha.',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.number}
                  className="pt-6 border-t border-[#163A2B]/15 space-y-3"
                >
                  <div className="flex items-center justify-between text-[#24533F]">
                    <span className="font-display text-2xl font-semibold tabular-nums text-[#C9A35A]">
                      {pillar.number}
                    </span>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#163A2B]/75 leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </MotionReveal>
      </section>

      {/* Escada de Níveis + Prêmios da Campanha */}
      <section className="bg-[#F6EFE3]/85 border-y border-[#163A2B]/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-medium text-[#24533F]">Escada de progressão</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
                Níveis e prêmios da campanha
              </h2>
              <p className="text-sm text-[#163A2B]/75 leading-relaxed">
                Metas e prêmios abaixo valem conforme a campanha vigente exibida no aplicativo.
              </p>
            </div>
            <button
              type="button"
              onClick={openProfessionalForm}
              className="border border-[#163A2B] text-[#163A2B] hover:bg-[#163A2B] hover:text-[#FBF8F2] text-sm font-semibold px-6 h-11 rounded-full inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              Sou profissional: quero participar
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-[420px] rounded-3xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : !hasVisibleTiers ? (
            <div className="rounded-3xl bg-white border border-[#C9A35A]/30 p-12 text-center space-y-4 max-w-2xl mx-auto">
              <div className="w-14 h-14 rounded-full bg-[#F6EFE3] text-[#C9A35A] flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="font-display text-3xl font-semibold text-[#163A2B]">
                Prêmios da campanha em breve
              </h3>
              <p className="text-sm text-[#163A2B]/75 leading-relaxed">
                Os níveis e prêmios da próxima campanha estão sendo preparados pela equipe HAYYE. Profissionais aprovados acompanham metas, conquistas e resgates diretamente no aplicativo.
              </p>
              <button
                type="button"
                onClick={openProfessionalForm}
                className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-11 rounded-full inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                Sou profissional: quero participar
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <MotionReveal>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
                {tiers.map((tier, idx) => {
                  const visual = getTierVisualStyle(tier.tier_name, idx);
                  const isDarkCard = visual.isDiamond;

                  return (
                    <div
                      key={`${tier.tier_name}-${tier.tier_order}-${idx}`}
                      className={`rounded-3xl border overflow-hidden flex flex-col transition-transform duration-300 ${visual.cardBg} ${visual.cardBorder} ${visual.stepHeightClass}`}
                    >
                      <div className={`h-1.5 w-full bg-gradient-to-r ${visual.accentBar}`} />

                      <div className="p-6 space-y-5 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className={`text-xs font-medium ${visual.kickerText}`}>
                              Degrau {idx + 1} · {isDarkCard ? 'Nível máximo' : 'Campanha vigente'}
                            </p>
                            <h3 className="font-display text-3xl font-semibold pt-0.5">
                              {tier.tier_name}
                            </h3>
                          </div>

                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${visual.medalSurface}`}
                          >
                            {visual.isDiamond ? (
                              <Gem className="w-6 h-6 text-sky-400" />
                            ) : (
                              <Medal className={`w-6 h-6 ${visual.medalColor}`} />
                            )}
                          </div>
                        </div>

                        {/* Metas dos 3 pilares (sem aninhamento de card-em-card) */}
                        <dl className={`pt-4 pb-4 border-y space-y-2.5 text-sm ${visual.dividerClass}`}>
                          <div className="flex items-baseline justify-between gap-2">
                            <dt className={isDarkCard ? 'text-[#FBF8F2]/75 text-xs' : 'text-[#163A2B]/70 text-xs'}>
                              Cota de compras
                            </dt>
                            <dd className="tabular-nums font-semibold">
                              {formatBRL(tier.min_purchases)}
                            </dd>
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <dt className={isDarkCard ? 'text-[#FBF8F2]/75 text-xs' : 'text-[#163A2B]/70 text-xs'}>
                              Novos compradores
                            </dt>
                            <dd className="tabular-nums font-semibold">
                              {tier.min_new_buyers}
                            </dd>
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <dt className={isDarkCard ? 'text-[#FBF8F2]/75 text-xs' : 'text-[#163A2B]/70 text-xs'}>
                              Recompras
                            </dt>
                            <dd className="tabular-nums font-semibold">
                              {tier.min_repurchase_clients}
                            </dd>
                          </div>
                        </dl>

                        {/* Prêmios do nível */}
                        <div className="space-y-3 flex-1">
                          <p
                            className={`text-xs font-semibold ${
                              isDarkCard ? 'text-[#DFC281]' : 'text-[#24533F]'
                            }`}
                          >
                            Prêmios deste nível
                          </p>

                          {tier.rewards.length === 0 ? (
                            <p
                              className={`text-xs italic ${
                                isDarkCard ? 'text-[#FBF8F2]/65' : 'text-[#163A2B]/60'
                              }`}
                            >
                              Prêmios da campanha em breve
                            </p>
                          ) : (
                            <div className="space-y-4">
                              {tier.rewards.map((reward, rIdx) => {
                                const imgUrl = resolveRewardAssetUrl(reward.image_url);
                                const kindMeta = getRewardKindMeta(reward.kind);
                                const KindIcon = kindMeta.Icon;
                                const isHighlight = Boolean(reward.highlight);
                                const isCampaignDelivery =
                                  (reward.delivery_mode || '').trim().toLowerCase() === 'campanha';

                                const containerClass = isHighlight
                                  ? isDarkCard
                                    ? 'rounded-2xl p-3 bg-gradient-to-br from-[#24533F]/95 to-[#163A2B] border border-[#DFC281] shadow-[0_10px_28px_rgba(201,163,90,0.22)] space-y-2.5'
                                    : 'rounded-2xl p-3 bg-gradient-to-br from-[#FCF4E0] via-[#F8ECCE] to-[#EFE0B8] border border-[#C9A35A] shadow-[0_10px_24px_rgba(201,163,90,0.18)] space-y-2.5'
                                  : 'space-y-2.5';

                                return (
                                  <div
                                    key={`${reward.name}-${rIdx}`}
                                    className={containerClass}
                                  >
                                    <div
                                      className={`aspect-[16/10] w-full rounded-xl overflow-hidden ${
                                        isDarkCard ? 'bg-[#0E261C]' : 'bg-[#F6EFE3]'
                                      }`}
                                    >
                                      <SafeImage
                                        src={imgUrl}
                                        alt={reward.name}
                                        className="w-full h-full object-cover"
                                        fallback={
                                          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5">
                                            <KindIcon
                                              className={`w-7 h-7 ${
                                                isHighlight
                                                  ? isDarkCard
                                                    ? 'text-[#DFC281]'
                                                    : 'text-[#B98E45]'
                                                  : isDarkCard
                                                  ? 'text-sky-400/75'
                                                  : 'text-[#C9A35A]/80'
                                              }`}
                                            />
                                          </div>
                                        }
                                      />
                                    </div>
                                    <div className="space-y-1.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
                                        <span
                                          className={`inline-flex items-center gap-1 ${
                                            isHighlight
                                              ? isDarkCard
                                                ? 'text-[#DFC281]'
                                                : 'text-[#8C6422]'
                                              : isDarkCard
                                              ? 'text-sky-200/85'
                                              : 'text-[#24533F]'
                                          }`}
                                        >
                                          <KindIcon className="w-3.5 h-3.5 shrink-0" />
                                          {kindMeta.label}
                                        </span>

                                        {isHighlight && (
                                          <span
                                            className={`inline-flex items-center gap-1 font-semibold ${
                                              isDarkCard ? 'text-[#DFC281]' : 'text-[#8C6422]'
                                            }`}
                                          >
                                            <Sparkles className="w-3 h-3" />
                                            Destaque
                                          </span>
                                        )}
                                      </div>

                                      <h4 className="font-semibold text-sm leading-snug">
                                        {reward.name}
                                      </h4>

                                      {reward.description && (
                                        <p
                                          className={`text-xs leading-relaxed ${
                                            isDarkCard
                                              ? 'text-[#FBF8F2]/80'
                                              : 'text-[#163A2B]/75'
                                          }`}
                                        >
                                          {reward.description}
                                        </p>
                                      )}

                                      {isCampaignDelivery && (
                                        <span
                                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                                            isDarkCard
                                              ? 'border-[#DFC281]/50 bg-[#163A2B]/60 text-[#DFC281]'
                                              : 'border-[#C9A35A]/60 bg-[#FBF8F2] text-[#8C6422]'
                                          }`}
                                        >
                                          <CalendarClock className="w-3 h-3 shrink-0" />
                                          Fim da campanha
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalRewardsCount === 0 && (
                <div className="rounded-2xl bg-white border border-[#C9A35A]/35 p-6 text-center text-sm text-[#163A2B]/75">
                  Prêmios da campanha em breve — novas recompensas estão sendo cadastradas pela equipe HAYYE.
                </div>
              )}
            </MotionReveal>
          )}
        </div>
      </section>

      {/* Como participar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-18 pb-6">
        <MotionReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: ClipboardCheck,
                title: '1. Envie seu interesse',
                desc: 'Preencha o formulário abaixo ou crie sua conta profissional diretamente no aplicativo HAYYE.',
              },
              {
                icon: ShieldCheck,
                title: '2. Validação do conselho',
                desc: 'Nossa equipe confere seu registro profissional ativo para liberar o perfil aprovado com segurança.',
              },
              {
                icon: Award,
                title: '3. Acompanhe suas metas',
                desc: 'No módulo Rewards do app, acompanhe sua evolução na campanha vigente e resgate seus prêmios.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="space-y-2.5">
                  <Icon className="w-5 h-5 text-[#C9A35A]" />
                  <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#163A2B]/75 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </MotionReveal>
      </section>

      {/* Bloco de Adesão + Formulário Profissional */}
      <section
        id="participar-rewards"
        ref={formSectionRef}
        className="max-w-6xl mx-auto px-4 sm:px-8 pt-14"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-[#24533F]">
              <ShieldCheck className="w-4 h-4" />
              Cadastro profissional
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
              Sou profissional: quero participar
            </h2>
            <p className="text-sm sm:text-base text-[#163A2B]/80 leading-relaxed">
              Deixe seus dados para receber orientações da nossa equipe ou acesse diretamente o aplicativo para enviar seu registro profissional para validação.
            </p>
            <p className="pt-4 border-t border-[#163A2B]/12 text-xs text-[#163A2B]/70 leading-relaxed">
              O programa HAYYE Rewards é exclusivo para profissionais aprovados. Metas e prêmios são renovados por campanha vigente e conferidos integralmente pelo aplicativo.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={appLink('/cadastro')}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#163A2B] text-[#163A2B] hover:bg-[#163A2B] hover:text-[#FBF8F2] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Ir para o cadastro no app
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                to="/profissionais"
                className="text-sm font-semibold text-[#24533F] inline-flex items-center gap-1.5 px-3 h-11 hover:underline underline-offset-4 whitespace-nowrap"
              >
                Benefícios para profissionais
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <LeadForm
              defaultInterest="profissional"
              lockInterest
              focusSignal={focusSignal}
              title="Solicitar contato para profissionais"
              subtitle="Informe seu nome, e-mail, telefone e registro/especialidade na mensagem."
              submitLabel="Quero participar como profissional"
            />
          </div>
        </div>
      </section>
    </>
  );
};
