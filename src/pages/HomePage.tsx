import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  Clock,
  ShoppingBag,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { resolveContentCoverUrl } from '../lib/media';
import { useAuth } from '../hooks/useAuth';
import { useCareProgress } from '../hooks/useCareProgress';
import { getFirstName } from '../lib/format';
import type { ContentItem } from '../types';
import { AppShell } from '../components/AppShell';
import { BotanicalSprig } from '../components/BotanicalDecors';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PWAInstallBanner } from '../components/PWAInstallBanner';

export const HomePage: React.FC = () => {
  const { profile, user, profileLoading } = useAuth();
  const careProgress = useCareProgress();
  const [recentContents, setRecentContents] = useState<ContentItem[]>([]);
  const [loadingContents, setLoadingContents] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoadingContents(false);
      return;
    }
    let active = true;

    supabase
      .from('contents')
      .select('id, title, cover_url, category, kind, duration_min, created_at')
      .eq('published', true)
      .order('created_at', { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (active) {
          setRecentContents(Array.isArray(data) ? (data as ContentItem[]) : []);
          setLoadingContents(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const firstName = getFirstName(
    profile?.full_name || (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0]
  );

  const progressPct = careProgress.percent;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const careHeadline = careProgress.activePlan
    ? careProgress.activePlan.title || 'Seu plano personalizado'
    : 'Jornada de cuidado contínuo';

  const careSubtitle = careProgress.loading
    ? 'Carregando seu progresso de hoje...'
    : careProgress.activePlan
      ? `${careProgress.completedCount} de ${careProgress.totalItems} ${
          careProgress.totalItems === 1 ? 'meta concluída hoje' : 'metas concluídas hoje'
        }`
      : careProgress.hasResponse
        ? 'Seu perfil foi enviado. Plano em preparação.'
        : careProgress.hasConsent
          ? 'Responda o questionário para montar seu plano.'
          : 'Aceite o termo e inicie seu acompanhamento.';

  return (
    <AppShell>
      <div className="px-4 pt-5 pb-6 space-y-6">
        <section className="relative">
          {profileLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-8 w-44 rounded-lg bg-[#F6EFE3]" />
              <div className="h-4 w-56 rounded bg-[#F6EFE3]" />
            </div>
          ) : (
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#163A2B] leading-tight">
                Olá, {firstName}!
              </h1>
              <p className="text-sm text-[#163A2B]/70 mt-1">
                Seu espaço diário de saúde integrativa.
              </p>
            </div>
          )}
        </section>

        <PWAInstallBanner />

        <section>
          <Link
            to="/meu-cuidado"
            className="block rounded-[20px] bg-[#F6EFE3] p-5 shadow-[0_6px_24px_rgba(22,58,43,0.06)] relative overflow-hidden group transition-transform active:scale-[0.99]"
          >
            <BotanicalSprig className="w-28 h-28 text-[#163A2B]/7 absolute -bottom-5 -right-5 pointer-events-none" />
            <div className="flex items-center gap-4">
              <div className="relative w-[72px] h-[72px] shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke="#163A2B"
                    strokeOpacity="0.12"
                    strokeWidth="6"
                  />
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke="#C9A35A"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <span className="absolute text-sm font-semibold text-[#163A2B] tabular-nums">
                  {progressPct}%
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[#24533F]">Seu acompanhamento</p>
                <h2 className="font-display text-xl font-semibold text-[#163A2B] mt-0.5 leading-snug truncate">
                  {careHeadline}
                </h2>
                <p className="text-xs text-[#163A2B]/70 mt-1">
                  {careSubtitle}
                </p>
              </div>
            </div>
          </Link>
        </section>

        <section>
          <Link
            to="/loja"
            className="block rounded-[20px] overflow-hidden relative shadow-[0_10px_28px_rgba(22,58,43,0.12)] group"
          >
            <div className="aspect-[16/9] w-full">
              <ImageWithFallback
                src="/src/assets/images/banner_integrative_wellness_1796416707861.jpg"
                alt="Suplementos HAYYE - Bem-estar de dentro para fora"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#163A2B]/90 via-[#163A2B]/35 to-transparent flex flex-col justify-end p-5">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#C9A35A] font-medium">
                Fórmulas puras
              </span>
              <div className="flex items-end justify-between gap-3 mt-1">
                <h2 className="font-display text-2xl font-semibold text-[#FBF8F2] leading-tight">
                  Bem-estar de dentro para fora
                </h2>
                <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl gold-cta-gradient text-[#163A2B] text-xs font-semibold shrink-0">
                  Ver loja
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </Link>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-[#163A2B] mb-3">
            Acesso rápido
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/loja"
              className="rounded-[20px] bg-[#F6EFE3] p-4 flex items-center gap-3 hover:bg-[#EFE4D1] transition-colors"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#163A2B] truncate">Loja</p>
                <p className="text-[11px] text-[#163A2B]/65 truncate">Suplementos</p>
              </div>
            </Link>

            <Link
              to="/pedidos"
              className="rounded-[20px] bg-[#F6EFE3] p-4 flex items-center gap-3 hover:bg-[#EFE4D1] transition-colors"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#24533F] text-[#FBF8F2] flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#163A2B] truncate">Meus pedidos</p>
                <p className="text-[11px] text-[#163A2B]/65 truncate">Rastreio e status</p>
              </div>
            </Link>

            <Link
              to="/indicacoes"
              className="rounded-[20px] bg-[#F6EFE3] p-4 flex items-center gap-3 hover:bg-[#EFE4D1] transition-colors"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#C9A35A]/25 text-[#163A2B] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#163A2B] truncate">Indicações</p>
                <p className="text-[11px] text-[#163A2B]/65 truncate">Compartilhar</p>
              </div>
            </Link>

            <Link
              to="/perfil"
              className="rounded-[20px] bg-[#F6EFE3] p-4 flex items-center gap-3 hover:bg-[#EFE4D1] transition-colors"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#163A2B]/10 text-[#163A2B] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#163A2B] truncate">Perfil</p>
                <p className="text-[11px] text-[#163A2B]/65 truncate">Dados e conta</p>
              </div>
            </Link>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Conteúdos para você
            </h2>
            <Link
              to="/conteudos"
              className="text-xs font-medium text-[#24533F] hover:text-[#163A2B]"
            >
              Ver todos
            </Link>
          </div>

          {loadingContents ? (
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="w-[240px] h-[215px] shrink-0 rounded-[20px] bg-[#F6EFE3] animate-pulse"
                />
              ))}
            </div>
          ) : recentContents.length === 0 ? (
            <Link
              to="/conteudos"
              className="rounded-[20px] bg-[#F6EFE3] p-5 flex items-center gap-3.5"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#163A2B]">
                  Aprenda com a HAYYE
                </p>
                <p className="text-xs text-[#163A2B]/65">
                  Acesse nossa biblioteca de aulas, receitas e materiais educativos.
                </p>
              </div>
            </Link>
          ) : (
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
              {recentContents.map((card) => {
                const coverUrl = resolveContentCoverUrl(card.cover_url);
                return (
                  <Link
                    key={card.id}
                    to={`/conteudos/${card.id}`}
                    className="w-[240px] shrink-0 rounded-[20px] bg-[#F6EFE3] overflow-hidden shadow-[0_4px_16px_rgba(22,58,43,0.05)] group"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFE4D1]">
                      <ImageWithFallback
                        src={coverUrl}
                        alt={card.title}
                        fallbackLabel={card.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#24533F]">
                        <span className="truncate">{card.category || 'Educativo'}</span>
                        {card.duration_min ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 shrink-0 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {card.duration_min} min
                            </span>
                          </>
                        ) : null}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#163A2B] mt-1 leading-snug line-clamp-2">
                        {card.title}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <Link
            to="/hayye-care"
            className="flex items-center justify-between gap-3 rounded-[20px] border border-[#C9A35A]/35 bg-[#FBF8F2] p-4 hover:bg-[#F6EFE3]/50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#163A2B]">HAYYE Care</p>
                <p className="text-xs text-[#163A2B]/65 truncate">
                  Conheça o programa de acompanhamento contínuo
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#163A2B]/60 shrink-0" />
          </Link>
        </section>
      </div>
    </AppShell>
  );
};
