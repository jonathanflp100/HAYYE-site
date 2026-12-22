import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Gem,
  Gift,
  History,
  Loader2,
  Medal,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { isSafeHttpUrl, supabase } from '../lib/supabase';
import { formatBRL, formatDateBR } from '../lib/format';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type {
  AchievementItem,
  RewardCatalogItem,
  RewardPillar,
  RewardPillarKey,
  RewardRedemption,
  RewardsProgress,
  UserAchievement,
} from '../types';
import { AppShell } from '../components/AppShell';
import { BotanicalSprig } from '../components/BotanicalDecors';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ListSkeleton } from '../components/Skeletons';

type TierName = 'Bronze' | 'Prata' | 'Ouro' | 'Diamante';

const TIER_ORDER: TierName[] = ['Bronze', 'Prata', 'Ouro', 'Diamante'];

const DEFAULT_PILLARS: RewardPillar[] = [
  { key: 'compras', label: 'Cota de compras (R$)', value: 0, target: 0, percent: 0 },
  { key: 'indicacoes', label: 'Novos indicados compradores', value: 0, target: 0, percent: 0 },
  { key: 'recompras', label: 'Clientes que recompraram', value: 0, target: 0, percent: 0 },
];

const DEFAULT_PROGRESS: RewardsProgress = {
  campaign_name: 'Campanha HAYYE Rewards',
  period_start: null,
  period_end: null,
  current_tier: 'Bronze',
  next_tier: 'Prata',
  overall_percent: 0,
  pillars: DEFAULT_PILLARS,
};

const REDEMPTION_STATUS_META: Record<string, { label: string; className: string }> = {
  pendente: {
    label: 'Pendente',
    className: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  solicitado: {
    label: 'Solicitado',
    className: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  aprovado: {
    label: 'Aprovado',
    className: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  enviado: {
    label: 'Enviado',
    className: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  entregue: {
    label: 'Entregue',
    className: 'bg-[#163A2B]/10 text-[#163A2B] border border-[#163A2B]/20',
  },
  concluido: {
    label: 'Concluído',
    className: 'bg-[#163A2B]/10 text-[#163A2B] border border-[#163A2B]/20',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-rose-50 text-rose-800 border border-rose-200',
  },
};

function normalizeTier(raw?: string | null): TierName {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('diamante')) return 'Diamante';
  if (lower.includes('ouro')) return 'Ouro';
  if (lower.includes('prata')) return 'Prata';
  return 'Bronze';
}

function getTierRank(tier?: string | null): number {
  const normalized = normalizeTier(tier);
  return TIER_ORDER.indexOf(normalized);
}

function resolveRewardImageUrl(rawPath?: string | null): string | null {
  if (!rawPath) return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('rewards').getPublicUrl(clean);
  return data?.publicUrl || null;
}

const TierBadgeIcon: React.FC<{ tier: TierName; size?: 'sm' | 'md' | 'lg'; muted?: boolean }> = ({
  tier,
  size = 'md',
  muted = false,
}) => {
  const boxSize =
    size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-8 h-8' : 'w-11 h-11';
  const iconSize =
    size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  if (muted) {
    return (
      <div
        className={`${boxSize} rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white/40`}
      >
        {tier === 'Diamante' ? (
          <Gem className={iconSize} strokeWidth={1.75} />
        ) : (
          <Medal className={iconSize} strokeWidth={1.75} />
        )}
      </div>
    );
  }

  if (tier === 'Diamante') {
    return (
      <div
        className={`${boxSize} rounded-full bg-gradient-to-br from-sky-200 via-sky-400 to-blue-600 text-white flex items-center justify-center shadow-[0_6px_18px_rgba(56,189,248,0.4)] border border-sky-100/80`}
      >
        <Gem className={iconSize} strokeWidth={1.9} />
      </div>
    );
  }

  if (tier === 'Ouro') {
    return (
      <div
        className={`${boxSize} rounded-full bg-gradient-to-br from-[#F4D98C] via-[#C9A35A] to-[#986F2A] text-[#163A2B] flex items-center justify-center shadow-[0_6px_18px_rgba(201,163,90,0.45)] border border-[#FBF8F2]/60`}
      >
        <Trophy className={iconSize} strokeWidth={1.85} />
      </div>
    );
  }

  if (tier === 'Prata') {
    return (
      <div
        className={`${boxSize} rounded-full bg-gradient-to-br from-[#F1F5F9] via-[#CBD5E1] to-[#94A3B8] text-[#1E293B] flex items-center justify-center shadow-sm border border-white/70`}
      >
        <Medal className={iconSize} strokeWidth={1.8} />
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} rounded-full bg-gradient-to-br from-[#E2AA77] via-[#C07C46] to-[#8A4F21] text-[#FBF8F2] flex items-center justify-center shadow-sm border border-[#F3CBA6]/50`}
    >
      <Medal className={iconSize} strokeWidth={1.8} />
    </div>
  );
};

export const RewardsPage: React.FC = () => {
  const { user, profile, loading: authLoading, profileLoading } = useAuth();
  const { showToast } = useToast();

  const isApprovedProfessional =
    profile?.role === 'profissional' && profile?.professional_status === 'aprovado';

  const [progress, setProgress] = useState<RewardsProgress>(DEFAULT_PROGRESS);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [rewardsCatalog, setRewardsCatalog] = useState<RewardCatalogItem[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  const loadRewardsData = useCallback(async () => {
    if (!supabase || !user || !isApprovedProfessional) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const [progressRes, achievementsRes, userAchRes, rewardsRes, redemptionsRes] =
        await Promise.all([
          supabase.rpc('my_rewards_progress'),
          supabase.from('achievements').select('*'),
          supabase.from('user_achievements').select('*').eq('user_id', user.id),
          supabase.from('rewards').select('*'),
          supabase.from('reward_redemptions').select('*').eq('user_id', user.id),
        ]);

      if (progressRes.error && rewardsRes.error) {
        setErrorMsg('Não foi possível carregar seu painel Rewards agora.');
      }

      if (!progressRes.error && progressRes.data) {
        const raw = (
          Array.isArray(progressRes.data) ? progressRes.data[0] : progressRes.data
        ) as Partial<RewardsProgress> | undefined;

        if (raw) {
          const incomingPillars = Array.isArray(raw.pillars) ? raw.pillars : [];
          const mergedPillars: RewardPillar[] = DEFAULT_PILLARS.map((def) => {
            const match = incomingPillars.find((p) => p.key === def.key);
            if (!match) return def;
            return {
              key: def.key,
              label: match.label || def.label,
              value: Number(match.value) || 0,
              target: Number(match.target) || 0,
              percent: Math.min(100, Math.max(0, Number(match.percent) || 0)),
            };
          });

          setProgress({
            campaign_name: raw.campaign_name || 'Campanha HAYYE Rewards',
            period_start: raw.period_start || null,
            period_end: raw.period_end || null,
            current_tier: raw.current_tier || 'Bronze',
            next_tier: raw.next_tier ?? null,
            overall_percent: Math.min(100, Math.max(0, Number(raw.overall_percent) || 0)),
            pillars: mergedPillars,
          });
        }
      }

      if (!achievementsRes.error && Array.isArray(achievementsRes.data)) {
        setAchievements(achievementsRes.data as AchievementItem[]);
      }

      if (!userAchRes.error && Array.isArray(userAchRes.data)) {
        setUserAchievements(userAchRes.data as UserAchievement[]);
      }

      if (!rewardsRes.error && Array.isArray(rewardsRes.data)) {
        const activeRewards = (rewardsRes.data as RewardCatalogItem[])
          .filter((r) => r.active !== false)
          .sort(
            (a, b) =>
              getTierRank(a.min_tier || a.tier_required) -
              getTierRank(b.min_tier || b.tier_required)
          );
        setRewardsCatalog(activeRewards);
      }

      if (!redemptionsRes.error && Array.isArray(redemptionsRes.data)) {
        const sorted = [...(redemptionsRes.data as RewardRedemption[])].sort((a, b) => {
          const dateA = new Date(a.created_at || a.redeemed_at || 0).getTime();
          const dateB = new Date(b.created_at || b.redeemed_at || 0).getTime();
          return dateB - dateA;
        });
        setRedemptions(sorted);
      }
    } catch {
      setErrorMsg('Falha de conexão ao carregar Rewards.');
    } finally {
      setLoading(false);
    }
  }, [user, isApprovedProfessional]);

  useEffect(() => {
    if (!authLoading && !profileLoading && isApprovedProfessional) {
      loadRewardsData();
    }
  }, [authLoading, profileLoading, isApprovedProfessional, loadRewardsData]);

  const earnedMap = useMemo(() => {
    const map = new Map<string, UserAchievement>();
    userAchievements.forEach((ua) => {
      if (ua.achievement_id) {
        map.set(ua.achievement_id, ua);
      }
    });
    return map;
  }, [userAchievements]);

  const rewardNameMap = useMemo(() => {
    const map = new Map<string, string>();
    rewardsCatalog.forEach((r) => {
      map.set(r.id, r.name || r.title || 'Prêmio HAYYE');
    });
    return map;
  }, [rewardsCatalog]);

  const handleRedeem = async (reward: RewardCatalogItem) => {
    if (!supabase || reward.stock <= 0) return;

    setRedeemingId(reward.id);
    try {
      const { error } = await supabase.rpc('redeem_reward', {
        p_reward_id: reward.id,
      });

      if (error) {
        showToast(error.message || 'Não foi possível resgatar este prêmio.', 'error');
        return;
      }

      showToast(
        `Resgate de "${reward.name || reward.title || 'Prêmio'}" solicitado com sucesso!`,
        'success'
      );
      await loadRewardsData();
    } finally {
      setRedeemingId(null);
    }
  };

  if (authLoading || profileLoading) {
    return (
      <AppShell title="Rewards" showBack>
        <div className="px-4 pt-5">
          <ListSkeleton rows={4} />
        </div>
      </AppShell>
    );
  }

  if (!isApprovedProfessional) {
    return <Navigate to="/mais" replace />;
  }

  const currentTier = normalizeTier(progress.current_tier);
  const currentRank = getTierRank(currentTier);
  const nextTierNormalized = progress.next_tier ? normalizeTier(progress.next_tier) : null;

  const formatPillarValue = (key: RewardPillarKey, val: number) =>
    key === 'compras' ? formatBRL(val) : String(Math.round(val));

  const getPillarIcon = (key: RewardPillarKey) => {
    if (key === 'compras') return <ShoppingBag className="w-4 h-4 text-[#24533F]" />;
    if (key === 'indicacoes') return <Users className="w-4 h-4 text-[#24533F]" />;
    return <UserCheck className="w-4 h-4 text-[#24533F]" />;
  };

  return (
    <AppShell title="Rewards" showBack>
      <div className="px-4 pt-4 pb-10 space-y-5">
        {loading ? (
          <ListSkeleton rows={4} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadRewardsData}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            {/* Topo: Troféu, Nível Atual e Meta Geral */}
            <section className="rounded-[24px] bg-[#163A2B] text-[#FBF8F2] p-5 relative overflow-hidden shadow-[0_12px_30px_rgba(22,58,43,0.18)]">
              <BotanicalSprig className="w-36 h-36 text-[#C9A35A]/12 -top-6 -right-8 absolute pointer-events-none" />
              <BotanicalSprig className="w-28 h-28 text-[#FBF8F2]/6 -bottom-8 -left-6 absolute pointer-events-none rotate-180" />

              <div className="relative z-10 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-[#C9A35A] font-semibold">
                      <Sparkles className="w-3 h-3" />
                      {progress.campaign_name || 'Campanha Rewards'}
                    </span>
                    {(progress.period_start || progress.period_end) && (
                      <p className="text-[11px] text-[#F6EFE3]/70">
                        Ciclo: {formatDateBR(progress.period_start)} até{' '}
                        {formatDateBR(progress.period_end)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <TierBadgeIcon tier={currentTier} size="lg" />
                  <div>
                    <p className="text-xs text-[#F6EFE3]/75">Reconhecimento profissional</p>
                    <h2 className="font-display text-3xl font-semibold text-[#FBF8F2] leading-tight">
                      Seu nível atual: {currentTier}
                    </h2>
                  </div>
                </div>

                {/* Barra dourada da meta geral */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F6EFE3]/80 font-medium">Progresso do ciclo</span>
                    <span className="font-bold text-[#C9A35A] tabular-nums">
                      {Math.round(progress.overall_percent)}% da meta geral
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-[#0E271D] overflow-hidden border border-[#FBF8F2]/10">
                    <div
                      className="h-full rounded-full gold-cta-gradient transition-all duration-500"
                      style={{ width: `${progress.overall_percent}%` }}
                    />
                  </div>
                </div>

                {/* Medalhas de nível: Bronze, Prata, Ouro, Diamante */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {TIER_ORDER.map((tier, idx) => {
                    const reached = idx <= currentRank;
                    const isCurrent = tier === currentTier;
                    return (
                      <div
                        key={tier}
                        className={`rounded-[14px] p-2 flex flex-col items-center text-center gap-1.5 transition-all ${
                          isCurrent
                            ? 'bg-[#24533F] border border-[#C9A35A]/60 shadow-sm'
                            : reached
                              ? 'bg-[#24533F]/50 border border-[#FBF8F2]/10'
                              : 'bg-[#0F2A1F]/50 border border-[#FBF8F2]/5 opacity-65'
                        }`}
                      >
                        <TierBadgeIcon tier={tier} size="sm" muted={!reached} />
                        <span
                          className={`text-[11px] font-semibold ${
                            isCurrent
                              ? 'text-[#C9A35A]'
                              : reached
                                ? 'text-[#FBF8F2]'
                                : 'text-[#F6EFE3]/55'
                          }`}
                        >
                          {tier}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Três barras de pilar */}
            <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-4 shadow-[0_6px_20px_rgba(22,58,43,0.06)]">
              <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                Pilares da campanha
              </h2>

              <div className="space-y-4">
                {progress.pillars.map((pillar) => {
                  const pct = Math.min(100, Math.max(0, Math.round(pillar.percent)));
                  return (
                    <div key={pillar.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {getPillarIcon(pillar.key)}
                          <span className="text-xs font-semibold text-[#163A2B] truncate">
                            {pillar.label}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#24533F] tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-[#E6DAC3] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#24533F] via-[#C9A35A] to-[#D9B872] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#163A2B]/65 tabular-nums">
                        <span>Atual: {formatPillarValue(pillar.key, pillar.value)}</span>
                        <span>Meta: {formatPillarValue(pillar.key, pillar.target)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Próxima conquista */}
            <section className="rounded-[20px] border border-[#C9A35A]/45 bg-[#FBF8F2] p-5 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.05)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8F6A23]">
                      Próxima conquista
                    </p>
                    <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                      {nextTierNormalized
                        ? `Rumo ao nível ${nextTierNormalized}`
                        : 'Nível máximo alcançado!'}
                    </h2>
                  </div>
                </div>
                {nextTierNormalized && <TierBadgeIcon tier={nextTierNormalized} size="sm" />}
              </div>

              {nextTierNormalized ? (
                <div className="rounded-[16px] bg-[#F6EFE3] p-3.5 space-y-2">
                  {progress.pillars.map((pillar) => {
                    const remaining = Math.max(0, pillar.target - pillar.value);
                    const isDone = remaining <= 0;
                    return (
                      <div
                        key={pillar.key}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-[#163A2B]/80 truncate">{pillar.label}</span>
                        {isDone ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#24533F] shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Meta atingida
                          </span>
                        ) : (
                          <span className="font-semibold text-[#163A2B] tabular-nums shrink-0">
                            {pillar.key === 'compras'
                              ? `Faltam ${formatBRL(remaining)}`
                              : remaining === 1
                                ? 'Falta 1'
                                : `Faltam ${Math.ceil(remaining)}`}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#163A2B]/75 leading-relaxed">
                  Parabéns! Você atingiu o nível Diamante nesta campanha e desbloqueou o acesso máximo do catálogo de prêmios.
                </p>
              )}
            </section>

            {/* Suas conquistas */}
            <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3.5 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                  Suas conquistas
                </h2>
                <span className="text-xs font-semibold text-[#24533F] tabular-nums">
                  {userAchievements.length}/{achievements.length}
                </span>
              </div>

              {achievements.length === 0 ? (
                <p className="text-xs text-[#163A2B]/65">
                  Os selos de conquista aparecerão aqui conforme a campanha avançar.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {achievements.map((ach) => {
                    const earned = earnedMap.get(ach.id);
                    const isUnlocked = Boolean(earned);
                    const achTitle = ach.name || ach.title || 'Conquista';
                    const earnedDate =
                      earned?.earned_at || earned?.unlocked_at || earned?.created_at;

                    return (
                      <div
                        key={ach.id}
                        className={`rounded-[16px] p-3.5 flex flex-col items-center text-center gap-2 transition-all ${
                          isUnlocked
                            ? 'bg-[#FBF8F2] border border-[#C9A35A]/50 shadow-sm'
                            : 'bg-[#EDE4D3]/70 border border-[#163A2B]/8 opacity-75'
                        }`}
                      >
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center ${
                            isUnlocked
                              ? 'gold-cta-gradient text-[#163A2B] shadow-sm'
                              : 'bg-stone-300/80 text-stone-500 grayscale'
                          }`}
                        >
                          <Award className="w-6 h-6" strokeWidth={1.75} />
                        </div>

                        <div className="space-y-0.5">
                          <p
                            className={`text-xs font-semibold leading-snug ${
                              isUnlocked ? 'text-[#163A2B]' : 'text-stone-600'
                            }`}
                          >
                            {achTitle}
                          </p>
                          {ach.description && (
                            <p className="text-[10px] text-[#163A2B]/60 line-clamp-2 leading-snug">
                              {ach.description}
                            </p>
                          )}
                          {isUnlocked && earnedDate && (
                            <p className="text-[10px] font-medium text-[#24533F] pt-0.5">
                              {formatDateBR(earnedDate)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Catálogo de prêmios */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#163A2B] flex items-center gap-2">
                  <Gift className="w-5 h-5 text-[#C9A35A]" strokeWidth={1.8} />
                  Catálogo de prêmios
                </h2>
              </div>

              {rewardsCatalog.length === 0 ? (
                <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center text-xs text-[#163A2B]/65">
                  Nenhum prêmio disponível no catálogo no momento.
                </div>
              ) : (
                <div className="space-y-3">
                  {rewardsCatalog.map((reward) => {
                    const rewardName = reward.name || reward.title || 'Prêmio HAYYE';
                    const minTier = normalizeTier(reward.min_tier || reward.tier_required);
                    const minRank = getTierRank(minTier);
                    const hasTierAccess = currentRank >= minRank;
                    const hasStock = (reward.stock ?? 0) > 0;
                    const canRedeem = hasTierAccess && hasStock;
                    const isRedeeming = redeemingId === reward.id;
                    const imageUrl = resolveRewardImageUrl(reward.image_url);

                    return (
                      <article
                        key={reward.id}
                        className="rounded-[20px] bg-[#F6EFE3] p-4 flex gap-3.5 items-center shadow-[0_6px_20px_rgba(22,58,43,0.06)]"
                      >
                        <div className="w-20 h-20 rounded-[16px] overflow-hidden bg-[#EFE4D1] shrink-0">
                          <ImageWithFallback
                            src={imageUrl}
                            alt={rewardName}
                            fallbackLabel={rewardName}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#163A2B]/10 text-[#163A2B] text-[10px] font-semibold">
                                {minTier === 'Diamante' && (
                                  <Gem className="w-2.5 h-2.5 text-sky-600" />
                                )}
                                Nível mínimo: {minTier}
                              </span>
                              <span
                                className={`text-[10px] font-medium ${
                                  hasStock ? 'text-[#24533F]' : 'text-rose-700'
                                }`}
                              >
                                {hasStock ? `${reward.stock} em estoque` : 'Esgotado'}
                              </span>
                            </div>

                            <h3 className="font-display text-lg font-semibold text-[#163A2B] leading-snug line-clamp-2">
                              {rewardName}
                            </h3>
                            {reward.description && (
                              <p className="text-[11px] text-[#163A2B]/70 line-clamp-2 mt-0.5">
                                {reward.description}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!canRedeem || isRedeeming}
                            onClick={() => handleRedeem(reward)}
                            className={`w-full h-9 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                              canRedeem
                                ? 'gold-cta-gradient text-[#163A2B] shadow-sm hover:opacity-95'
                                : 'bg-[#163A2B]/12 text-[#163A2B]/45 cursor-not-allowed'
                            }`}
                          >
                            {isRedeeming && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {isRedeeming
                              ? 'Resgatando...'
                              : !hasStock
                                ? 'Sem estoque'
                                : !hasTierAccess
                                  ? `Requer nível ${minTier}`
                                  : 'Resgatar'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Histórico de resgates */}
            <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#24533F]" />
                  Histórico de resgates
                </h2>
                <span className="text-xs font-semibold text-[#24533F] tabular-nums">
                  {redemptions.length}
                </span>
              </div>

              {redemptions.length === 0 ? (
                <p className="text-xs text-[#163A2B]/65">
                  Você ainda não resgatou nenhum prêmio nesta campanha.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {redemptions.map((item) => {
                    const statusKey = (item.status || 'pendente').toLowerCase();
                    const statusMeta = REDEMPTION_STATUS_META[statusKey] || {
                      label: item.status || 'Em análise',
                      className: 'bg-[#FBF8F2] text-[#163A2B] border border-[#163A2B]/15',
                    };
                    const displayTitle =
                      item.reward_name || rewardNameMap.get(item.reward_id) || 'Prêmio HAYYE';
                    const displayDate = item.created_at || item.redeemed_at;

                    return (
                      <div
                        key={item.id}
                        className="rounded-[14px] bg-[#FBF8F2] p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-semibold text-[#163A2B] truncate">
                            {displayTitle}
                          </p>
                          {displayDate && (
                            <p className="text-[11px] text-[#163A2B]/60 tabular-nums">
                              {formatDateBR(displayDate)}
                            </p>
                          )}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-[8px] text-[10px] font-semibold shrink-0 ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
};
