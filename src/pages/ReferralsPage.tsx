import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Filter,
  Info,
  Loader2,
  QrCode,
  RefreshCw,
  Share2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { supabase } from '../lib/supabase';
import {
  COMMISSION_STATUS_META,
  formatBRL,
  formatDateBR,
  PIX_KEY_TYPE_LABELS,
} from '../lib/format';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type {
  CommissionEntry,
  CommissionPayout,
  CommissionStatus,
  DirectReferral,
  PixKeyType,
  ReferralSummary,
} from '../types';
import { AppShell } from '../components/AppShell';
import { BotanicalSprig } from '../components/BotanicalDecors';
import { ListSkeleton } from '../components/Skeletons';

const DEFAULT_SUMMARY: ReferralSummary = {
  total_referrals: 0,
  buyers: 0,
  commission_pending: 0,
  commission_available: 0,
  commission_paid: 0,
};

const STATUS_FILTER_OPTIONS: { value: 'todos' | CommissionStatus; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'aprovada', label: 'Aprovada' },
  { value: 'disponivel', label: 'Disponível' },
  { value: 'paga', label: 'Paga' },
  { value: 'estornada', label: 'Estornada' },
];

const PIX_TYPE_OPTIONS: PixKeyType[] = ['cpf', 'cnpj', 'email', 'telefone', 'aleatoria'];

const PAYOUT_STATUS_LABELS: Record<string, { label: string; className: string }> = {
  pendente: {
    label: 'Em análise',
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
  pago: {
    label: 'Pago',
    className: 'bg-[#163A2B]/10 text-[#163A2B] border border-[#163A2B]/20',
  },
  paga: {
    label: 'Pago',
    className: 'bg-[#163A2B]/10 text-[#163A2B] border border-[#163A2B]/20',
  },
  recusado: {
    label: 'Recusado',
    className: 'bg-rose-50 text-rose-800 border border-rose-200',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-rose-50 text-rose-800 border border-rose-200',
  },
};

function getMonthKey(isoDate?: string | null): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export const ReferralsPage: React.FC = () => {
  const { profile, user } = useAuth();
  const { showToast } = useToast();

  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  const [summary, setSummary] = useState<ReferralSummary>(DEFAULT_SUMMARY);
  const [referrals, setReferrals] = useState<DirectReferral[]>([]);
  const [commissions, setCommissions] = useState<CommissionEntry[]>([]);
  const [payouts, setPayouts] = useState<CommissionPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters for Extrato
  const [statusFilter, setStatusFilter] = useState<'todos' | CommissionStatus>('todos');
  const [monthFilter, setMonthFilter] = useState<string>('todos');

  // Pix payout form state
  const [showPayoutForm, setShowPayoutForm] = useState(false);
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('cpf');
  const [pixKey, setPixKey] = useState('');
  const [submittingPayout, setSubmittingPayout] = useState(false);

  const referralCode = profile?.referral_code?.trim() || '';
  const referralLink = referralCode
    ? `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`
    : '';
  const whatsappShareText = referralLink
    ? `Olá! Conheça a HAYYE, saúde integrativa com suplementos puros e cuidado contínuo. Cadastre-se pelo meu link de indicação direta: ${referralLink}`
    : '';

  const loadReferralModule = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const [summaryRes, referralsRes, commissionsRes, payoutsRes] = await Promise.all([
        supabase.rpc('my_referral_summary'),
        supabase.rpc('my_referrals'),
        supabase
          .from('commissions')
          .select('created_at, amount, percent, base_amount, status, available_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('commission_payouts')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (summaryRes.error && referralsRes.error && commissionsRes.error) {
        setErrorMsg('Não foi possível carregar suas indicações no momento.');
      }

      if (!summaryRes.error && summaryRes.data) {
        const rawSummary = (
          Array.isArray(summaryRes.data) ? summaryRes.data[0] : summaryRes.data
        ) as Partial<ReferralSummary> | undefined;
        if (rawSummary) {
          setSummary({
            total_referrals: Number(rawSummary.total_referrals) || 0,
            buyers: Number(rawSummary.buyers) || 0,
            commission_pending: Number(rawSummary.commission_pending) || 0,
            commission_available: Number(rawSummary.commission_available) || 0,
            commission_paid: Number(rawSummary.commission_paid) || 0,
          });
        }
      }

      if (!referralsRes.error && Array.isArray(referralsRes.data)) {
        setReferrals(referralsRes.data as DirectReferral[]);
      }

      if (!commissionsRes.error && Array.isArray(commissionsRes.data)) {
        setCommissions(commissionsRes.data as CommissionEntry[]);
      }

      if (!payoutsRes.error && Array.isArray(payoutsRes.data)) {
        setPayouts(payoutsRes.data as CommissionPayout[]);
      }
    } catch {
      setErrorMsg('Falha de conexão ao carregar suas indicações.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadReferralModule();
  }, [loadReferralModule]);

  const handleCopyCode = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
      showToast('Código copiado!', 'success');
    } catch {
      showToast('Não foi possível copiar o código.', 'error');
    }
  };

  const handleCopyLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      showToast('Link de indicação copiado!', 'success');
    } catch {
      showToast('Não foi possível copiar o link.', 'error');
    }
  };

  const handleShare = async () => {
    if (!referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'HAYYE — Saúde Integrativa',
          text: `Olá! Conheça a HAYYE, saúde integrativa com suplementos puros e cuidado contínuo. Cadastre-se pelo meu link de indicação direta:`,
          url: referralLink,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(whatsappShareText);
      showToast('Texto pronto para WhatsApp copiado!', 'success');
    } catch {
      showToast('Não foi possível compartilhar agora.', 'error');
    }
  };

  const handleDownloadQrPng = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) {
      showToast('QR Code ainda não está pronto.', 'error');
      return;
    }

    try {
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `hayye-indicacao-${referralCode || 'qr'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('QR Code baixado em PNG!', 'success');
    } catch {
      showToast('Não foi possível baixar o QR Code.', 'error');
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || summary.commission_available <= 0) return;

    const trimmedKey = pixKey.trim();
    if (trimmedKey.length < 4) {
      showToast('Informe uma chave Pix válida.', 'error');
      return;
    }

    setSubmittingPayout(true);
    try {
      const { error } = await supabase.rpc('request_payout', {
        p_pix_key_type: pixKeyType,
        p_pix_key: trimmedKey,
      });

      if (error) {
        showToast(error.message || 'Não foi possível solicitar o saque.', 'error');
        return;
      }

      showToast('Solicitação de saque enviada com sucesso!', 'success');
      setPixKey('');
      setShowPayoutForm(false);
      await loadReferralModule();
    } finally {
      setSubmittingPayout(false);
    }
  };

  const monthOptions = useMemo(() => {
    const unique = new Set<string>();
    commissions.forEach((entry) => {
      const key = getMonthKey(entry.created_at);
      if (key) unique.add(key);
    });
    return Array.from(unique).sort((a, b) => b.localeCompare(a));
  }, [commissions]);

  const filteredCommissions = useMemo(
    () =>
      commissions.filter((entry) => {
        if (statusFilter !== 'todos' && entry.status !== statusFilter) {
          return false;
        }
        if (monthFilter !== 'todos' && getMonthKey(entry.created_at) !== monthFilter) {
          return false;
        }
        return true;
      }),
    [commissions, statusFilter, monthFilter]
  );

  const canRequestPayout = summary.commission_available > 0;

  return (
    <AppShell title="Indicações">
      <div className="px-4 pt-4 pb-10 space-y-5">
        {/* Topo: Card verde com código, copiar link, compartilhar e QR Code */}
        <section className="rounded-[24px] bg-[#163A2B] text-[#FBF8F2] p-5 relative overflow-hidden shadow-[0_12px_30px_rgba(22,58,43,0.18)]">
          <BotanicalSprig className="w-36 h-36 text-[#C9A35A]/12 -top-6 -right-8 absolute pointer-events-none" />
          <BotanicalSprig className="w-28 h-28 text-[#FBF8F2]/6 -bottom-8 -left-6 absolute pointer-events-none rotate-180" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9A35A] font-semibold">
                  Seu convite direto
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#FBF8F2] mt-0.5">
                  Compartilhe a HAYYE
                </h2>
              </div>

              {referralCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  title="Copiar código"
                  className="px-3 py-1.5 rounded-[12px] bg-[#24533F] border border-[#C9A35A]/40 flex items-center gap-1.5 text-xs font-mono font-bold tracking-wider text-[#FBF8F2] hover:bg-[#24533F]/80 transition-colors shrink-0"
                >
                  <span>{referralCode}</span>
                  <Copy className="w-3.5 h-3.5 text-[#C9A35A]" />
                </button>
              )}
            </div>

            {referralCode ? (
              <>
                <div className="rounded-[14px] bg-[#0F2A1F]/70 border border-[#FBF8F2]/12 px-3.5 py-2.5 text-xs font-mono text-[#F6EFE3]/90 break-all">
                  {referralLink}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="h-11 rounded-[16px] bg-[#FBF8F2] text-[#163A2B] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F6EFE3] transition-colors"
                  >
                    <Copy className="w-4 h-4" strokeWidth={1.75} />
                    Copiar link
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="h-11 rounded-[16px] gold-cta-gradient text-[#163A2B] text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition-transform"
                  >
                    <Share2 className="w-4 h-4" strokeWidth={1.75} />
                    Compartilhar
                  </button>
                </div>

                <div className="rounded-[20px] bg-[#24533F]/65 border border-[#FBF8F2]/12 p-4 flex flex-col sm:flex-row items-center gap-4">
                  <div
                    ref={qrContainerRef}
                    className="bg-white p-2.5 rounded-[16px] shadow-sm shrink-0"
                  >
                    <QRCodeCanvas
                      value={referralLink}
                      size={132}
                      level="M"
                      includeMargin={true}
                      fgColor="#163A2B"
                      bgColor="#FFFFFF"
                    />
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-2.5">
                    <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-[#C9A35A]">
                      <QrCode className="w-4 h-4" />
                      <span>QR Code exclusivo</span>
                    </div>
                    <p className="text-xs text-[#F6EFE3]/85 leading-relaxed">
                      Mostre para alguém escanear com a câmera ou baixe a imagem para compartilhar.
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadQrPng}
                      className="w-full sm:w-auto px-4 h-9 rounded-[12px] bg-[#FBF8F2]/12 hover:bg-[#FBF8F2]/20 border border-[#FBF8F2]/25 text-[#FBF8F2] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#C9A35A]" />
                      Baixar QR em PNG
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#F6EFE3]/75 leading-relaxed">
                Seu código de indicação está sendo carregado. Se preferir, atualize a página em instantes.
              </p>
            )}
          </div>
        </section>

        {loading ? (
          <ListSkeleton rows={4} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadReferralModule}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            {/* Resumo via RPC my_referral_summary() */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                  Resumo de comissões
                </h2>
                <span className="text-[11px] font-medium text-[#24533F] tabular-nums">
                  {summary.total_referrals}{' '}
                  {summary.total_referrals === 1 ? 'indicado' : 'indicados'} · {summary.buyers}{' '}
                  {summary.buyers === 1 ? 'comprador' : 'compradores'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-[20px] bg-[#F6EFE3] p-3.5 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
                  <p className="text-[11px] font-medium text-[#163A2B]/65">Pendente</p>
                  <p className="text-sm font-bold text-amber-800 mt-1 tabular-nums">
                    {formatBRL(summary.commission_pending)}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[#F6EFE3] p-3.5 border border-[#C9A35A]/45 shadow-[0_4px_16px_rgba(22,58,43,0.06)]">
                  <p className="text-[11px] font-medium text-[#24533F]">Disponível</p>
                  <p className="text-sm font-bold text-[#163A2B] mt-1 tabular-nums">
                    {formatBRL(summary.commission_available)}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[#F6EFE3] p-3.5 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
                  <p className="text-[11px] font-medium text-[#163A2B]/65">Pago</p>
                  <p className="text-sm font-bold text-[#24533F] mt-1 tabular-nums">
                    {formatBRL(summary.commission_paid)}
                  </p>
                </div>
              </div>

              {/* Solicitar saque */}
              <div className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#163A2B]">
                        Saldo disponível para saque
                      </p>
                      <p className="text-sm font-bold text-[#163A2B] tabular-nums">
                        {formatBRL(summary.commission_available)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canRequestPayout}
                    onClick={() => setShowPayoutForm((prev) => !prev)}
                    className={`px-4 h-10 rounded-[14px] text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
                      canRequestPayout
                        ? 'gold-cta-gradient text-[#163A2B] shadow-sm hover:opacity-95'
                        : 'bg-[#163A2B]/12 text-[#163A2B]/40 cursor-not-allowed'
                    }`}
                  >
                    {showPayoutForm ? (
                      <>
                        <X className="w-3.5 h-3.5" />
                        Cancelar
                      </>
                    ) : (
                      <>
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        Solicitar saque
                      </>
                    )}
                  </button>
                </div>

                {showPayoutForm && canRequestPayout && (
                  <form
                    onSubmit={handleRequestPayout}
                    className="pt-3 border-t border-[#163A2B]/10 space-y-3"
                  >
                    <div>
                      <label
                        htmlFor="pix-type"
                        className="block text-[11px] font-medium text-[#163A2B]/80 mb-1"
                      >
                        Tipo de chave Pix
                      </label>
                      <select
                        id="pix-type"
                        value={pixKeyType}
                        onChange={(e) => setPixKeyType(e.target.value as PixKeyType)}
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/15 text-xs text-[#163A2B] focus:outline-none focus:border-[#24533F]"
                      >
                        {PIX_TYPE_OPTIONS.map((typeOption) => (
                          <option key={typeOption} value={typeOption}>
                            {PIX_KEY_TYPE_LABELS[typeOption]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="pix-key"
                        className="block text-[11px] font-medium text-[#163A2B]/80 mb-1"
                      >
                        Chave Pix
                      </label>
                      <input
                        id="pix-key"
                        type="text"
                        required
                        value={pixKey}
                        onChange={(e) => setPixKey(e.target.value)}
                        placeholder={
                          pixKeyType === 'cpf'
                            ? '000.000.000-00'
                            : pixKeyType === 'cnpj'
                              ? '00.000.000/0000-00'
                              : pixKeyType === 'email'
                                ? 'seuemail@exemplo.com'
                                : pixKeyType === 'telefone'
                                  ? '+55 (11) 99999-9999'
                                  : 'Cole sua chave aleatória'
                        }
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/15 text-xs text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingPayout}
                      className="w-full h-11 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#24533F] disabled:opacity-60 transition-colors"
                    >
                      {submittingPayout && <Loader2 className="w-4 h-4 animate-spin" />}
                      {submittingPayout ? 'Enviando solicitação...' : 'Confirmar solicitação de saque'}
                    </button>
                  </form>
                )}
              </div>
            </section>

            {/* Meus indicados diretos (somente primeiro nome e data) */}
            <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#24533F]" strokeWidth={1.75} />
                  Meus indicados diretos
                </h2>
                <span className="text-xs font-semibold text-[#24533F] tabular-nums">
                  {referrals.length}
                </span>
              </div>

              {referrals.length === 0 ? (
                <p className="text-xs text-[#163A2B]/65 leading-relaxed">
                  Nenhuma pessoa cadastrada com seu link ainda. Compartilhe seu código acima para começar.
                </p>
              ) : (
                <ul className="divide-y divide-[#163A2B]/10">
                  {referrals.map((person, idx) => (
                    <li
                      key={`${person.first_name}-${person.joined_at}-${idx}`}
                      className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <span className="text-sm font-medium text-[#163A2B] truncate">
                        {person.first_name || 'Indicado'}
                      </span>
                      <span className="text-xs text-[#163A2B]/65 tabular-nums shrink-0">
                        {formatDateBR(person.joined_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Extrato de comissões */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                  Extrato
                </h2>
                <span className="text-xs text-[#163A2B]/65 tabular-nums">
                  {filteredCommissions.length}{' '}
                  {filteredCommissions.length === 1 ? 'lançamento' : 'lançamentos'}
                </span>
              </div>

              <div className="rounded-[20px] bg-[#F6EFE3] p-3.5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="filter-status"
                      className="flex items-center gap-1 text-[11px] font-medium text-[#163A2B]/70 mb-1"
                    >
                      <Filter className="w-3 h-3" />
                      Status
                    </label>
                    <select
                      id="filter-status"
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as 'todos' | CommissionStatus)
                      }
                      className="w-full h-9 px-2.5 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                    >
                      {STATUS_FILTER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="filter-month"
                      className="flex items-center gap-1 text-[11px] font-medium text-[#163A2B]/70 mb-1"
                    >
                      <Calendar className="w-3 h-3" />
                      Mês
                    </label>
                    <select
                      id="filter-month"
                      value={monthFilter}
                      onChange={(e) => setMonthFilter(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                    >
                      <option value="todos">Todos os meses</option>
                      {monthOptions.map((mKey) => (
                        <option key={mKey} value={mKey}>
                          {formatMonthLabel(mKey)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {filteredCommissions.length === 0 ? (
                <div className="rounded-[20px] bg-[#F6EFE3]/75 p-6 text-center text-xs text-[#163A2B]/65">
                  Nenhuma comissão encontrada para os filtros selecionados.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredCommissions.map((entry, idx) => {
                    const meta =
                      COMMISSION_STATUS_META[entry.status] ||
                      COMMISSION_STATUS_META.pendente;
                    return (
                      <article
                        key={`${entry.created_at}-${idx}`}
                        className="rounded-[20px] bg-[#F6EFE3] p-4 flex items-start justify-between gap-3 shadow-[0_4px_14px_rgba(22,58,43,0.04)]"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[10px] text-[11px] font-medium ${meta.bgClass} ${meta.textClass}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                              />
                              {meta.label}
                            </span>
                            <span className="text-xs text-[#163A2B]/65 tabular-nums">
                              {formatDateBR(entry.created_at)}
                            </span>
                          </div>

                          <p className="text-xs text-[#163A2B]/75 tabular-nums">
                            Base {formatBRL(entry.base_amount)} · {entry.percent}%
                          </p>

                          {entry.available_at && (
                            <p className="text-[11px] text-[#24533F] tabular-nums">
                              Disponível em {formatDateBR(entry.available_at)}
                            </p>
                          )}
                        </div>

                        <span className="text-base font-bold text-[#163A2B] tabular-nums shrink-0">
                          {formatBRL(entry.amount)}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Lista de saques */}
            <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#24533F]" />
                  Histórico de saques
                </h2>
                <span className="text-xs font-semibold text-[#24533F] tabular-nums">
                  {payouts.length}
                </span>
              </div>

              {payouts.length === 0 ? (
                <p className="text-xs text-[#163A2B]/65">
                  Você ainda não solicitou nenhum saque via Pix.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {payouts.map((payout, idx) => {
                    const rawStatus = (payout.status || 'pendente').toLowerCase();
                    const payoutMeta = PAYOUT_STATUS_LABELS[rawStatus] || {
                      label: payout.status || 'Em análise',
                      className: 'bg-[#FBF8F2] text-[#163A2B] border border-[#163A2B]/15',
                    };
                    const pixLabel =
                      payout.pix_key_type &&
                      PIX_KEY_TYPE_LABELS[payout.pix_key_type as PixKeyType]
                        ? PIX_KEY_TYPE_LABELS[payout.pix_key_type as PixKeyType]
                        : payout.pix_key_type;
                    const createdDate = payout.created_at || payout.requested_at;

                    return (
                      <div
                        key={payout.id || `${createdDate}-${idx}`}
                        className="rounded-[14px] bg-[#FBF8F2] p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[8px] text-[10px] font-semibold ${payoutMeta.className}`}
                            >
                              {payoutMeta.label}
                            </span>
                            {createdDate && (
                              <span className="text-[11px] text-[#163A2B]/60 tabular-nums">
                                {formatDateBR(createdDate)}
                              </span>
                            )}
                          </div>
                          {payout.pix_key && (
                            <p className="text-xs text-[#163A2B]/75 truncate">
                              {pixLabel ? `${pixLabel}: ` : 'Pix: '}
                              {payout.pix_key}
                            </p>
                          )}
                          {payout.paid_at && (
                            <p className="text-[11px] text-[#24533F] tabular-nums">
                              Pago em {formatDateBR(payout.paid_at)}
                            </p>
                          )}
                        </div>

                        <span className="text-sm font-bold text-[#163A2B] tabular-nums shrink-0">
                          {formatBRL(payout.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Bloco fixo "Como funciona" */}
        <section className="rounded-[20px] border border-[#C9A35A]/45 bg-[#FBF8F2] p-5 space-y-2">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#C9A35A] shrink-0" strokeWidth={2} />
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Como funciona
            </h2>
          </div>
          <p className="text-xs text-[#163A2B]/80 leading-relaxed">
            Você ganha comissão sobre as compras pagas das pessoas que você indicou diretamente, para sempre. Não existe ganho sobre indicados de indicados.
          </p>
        </section>
      </div>
    </AppShell>
  );
};
