import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { isSafeHttpUrl, supabase } from '../lib/supabase';
import { formatDateTimeBR } from '../lib/format';
import { toLocalDateKey } from '../lib/careHelpers';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type {
  CareAppointment,
  CareMode,
  CareProfessional,
  CareSlot,
} from '../types';
import { AppShell } from '../components/AppShell';
import { BotanicalSprig } from '../components/BotanicalDecors';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ListSkeleton } from '../components/Skeletons';

const APPOINTMENT_STATUS_META: Record<string, { label: string; className: string }> = {
  solicitada: {
    label: 'Solicitada',
    className: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  confirmada: {
    label: 'Confirmada',
    className: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
  cancelada: {
    label: 'Cancelada',
    className: 'bg-rose-50 text-rose-800 border border-rose-200',
  },
  realizada: {
    label: 'Realizada',
    className: 'bg-[#163A2B]/10 text-[#163A2B] border border-[#163A2B]/20',
  },
};

function resolveProfessionalPhoto(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed) || trimmed.startsWith('/')) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('care-professionals').getPublicUrl(clean);
  return data?.publicUrl || null;
}

function getModalities(prof: CareProfessional): CareMode[] {
  const rawList = prof.modalities || prof.modes || [];
  const normalized = rawList
    .map((m) => String(m).trim().toLowerCase())
    .filter((m): m is CareMode => m === 'online' || m === 'presencial');
  return normalized.length > 0 ? normalized : ['online', 'presencial'];
}

function formatDayChipLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
    .format(date)
    .replace('.', '')
    .trim();
  const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capWeekday} ${String(d).padStart(2, '0')}`;
}

function formatTimeHHMM(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const HayyeCarePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'profissionais' | 'consultas'>('profissionais');
  const [professionals, setProfessionals] = useState<CareProfessional[]>([]);
  const [appointments, setAppointments] = useState<CareAppointment[]>([]);
  const [slotTimeById, setSlotTimeById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selected professional profile & slots
  const [selectedProf, setSelectedProf] = useState<CareProfessional | null>(null);
  const [slots, setSlots] = useState<CareSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<CareSlot | null>(null);

  // Booking modal / panel state
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingMode, setBookingMode] = useState<CareMode>('online');
  const [bookingReason, setBookingReason] = useState('');
  const [shareHealthData, setShareHealthData] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Reschedule / Cancel state
  const [rescheduleTarget, setRescheduleTarget] = useState<CareAppointment | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadCareData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const [profRes, apptRes] = await Promise.all([
        supabase.from('care_professionals').select('*').eq('active', true),
        supabase
          .from('appointments')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (profRes.error && apptRes.error) {
        setErrorMsg('Não foi possível carregar os dados do HAYYE Care agora.');
      }

      const profList = Array.isArray(profRes.data)
        ? (profRes.data as CareProfessional[])
        : [];
      setProfessionals(profList);

      const apptList = Array.isArray(apptRes.data)
        ? (apptRes.data as CareAppointment[])
        : [];
      setAppointments(apptList);

      const missingTimeSlotIds = apptList
        .filter((a) => !a.starts_at && !a.scheduled_at && a.slot_id)
        .map((a) => a.slot_id as string);

      if (missingTimeSlotIds.length > 0) {
        const { data: slotRows } = await supabase
          .from('care_slots')
          .select('id, starts_at')
          .in('id', missingTimeSlotIds);
        if (Array.isArray(slotRows)) {
          const map: Record<string, string> = {};
          slotRows.forEach((row) => {
            if (row.id && row.starts_at) {
              map[row.id as string] = row.starts_at as string;
            }
          });
          setSlotTimeById(map);
        }
      }
    } catch {
      setErrorMsg('Falha de conexão ao carregar o HAYYE Care.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadCareData();
  }, [loadCareData]);

  const loadSlotsForProfessional = useCallback(async (prof: CareProfessional) => {
    if (!supabase) return;
    setLoadingSlots(true);
    setSlots([]);
    setSelectedDayKey('');
    setSelectedSlot(null);

    try {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('care_slots')
        .select('*')
        .eq('professional_id', prof.id)
        .eq('is_booked', false)
        .gt('starts_at', nowIso)
        .order('starts_at', { ascending: true });

      if (!error && Array.isArray(data)) {
        const available = data as CareSlot[];
        setSlots(available);
        if (available.length > 0) {
          const firstKey = toLocalDateKey(available[0].starts_at);
          setSelectedDayKey(firstKey);
          setSelectedSlot(available[0]);
        }
      }
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  const handleOpenProfessional = (prof: CareProfessional) => {
    setSelectedProf(prof);
    const modes = getModalities(prof);
    setBookingMode(modes[0]);
    void loadSlotsForProfessional(prof);
  };

  const slotsByDay = useMemo(() => {
    const grouped: Record<string, CareSlot[]> = {};
    slots.forEach((slot) => {
      const key = toLocalDateKey(slot.starts_at);
      if (!key) return;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(slot);
    });
    return grouped;
  }, [slots]);

  const dayKeys = useMemo(() => Object.keys(slotsByDay).sort(), [slotsByDay]);
  const daySlots = useMemo(
    () => (selectedDayKey ? slotsByDay[selectedDayKey] || [] : []),
    [selectedDayKey, slotsByDay]
  );

  const profMap = useMemo(() => {
    const map = new Map<string, CareProfessional>();
    professionals.forEach((p) => map.set(p.id, p));
    return map;
  }, [professionals]);

  const handleOpenBooking = () => {
    if (!selectedSlot) {
      showToast('Selecione um dia e horário disponível primeiro.', 'info');
      return;
    }
    if (selectedProf) {
      const modes = getModalities(selectedProf);
      setBookingMode(modes[0]);
    }
    setShowBookingModal(true);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !selectedSlot) return;

    setSubmittingBooking(true);
    try {
      // Se estiver reagendando, cancela a consulta anterior antes de confirmar a nova
      if (rescheduleTarget) {
        const { error: cancelErr } = await supabase.rpc('cancel_appointment', {
          p_id: rescheduleTarget.id,
        });
        if (cancelErr) {
          showToast(
            cancelErr.message || 'Não foi possível cancelar a consulta anterior para reagendar.',
            'error'
          );
          return;
        }
      }

      const { data: bookedData, error: bookError } = await supabase.rpc('book_appointment', {
        p_slot_id: selectedSlot.id,
        p_mode: bookingMode,
        p_reason: bookingReason.trim() || null,
      });

      if (bookError) {
        showToast(bookError.message || 'Não foi possível concluir o agendamento.', 'error');
        return;
      }

      // Se o usuário optou por compartilhar o questionário de saúde, registra consentimento/opção
      if (shareHealthData) {
        try {
          const createdId =
            typeof bookedData === 'string'
              ? bookedData
              : (bookedData as { id?: string; appointment_id?: string } | null)?.id ||
                (bookedData as { appointment_id?: string } | null)?.appointment_id;

          if (createdId) {
            await supabase
              .from('appointments')
              .update({ share_health_data: true })
              .eq('id', createdId)
              .eq('user_id', user.id);
          }

          await supabase.from('consent_records').insert({
            user_id: user.id,
            consent_type: 'share_health_data',
            granted: true,
            version: 'v1',
          });
        } catch {
          // Segue sem bloquear a confirmação caso a tabela opcional varie
        }
      }

      showToast(
        rescheduleTarget
          ? 'Consulta reagendada com sucesso!'
          : 'Consulta solicitada com sucesso!',
        'success'
      );
      setShowBookingModal(false);
      setBookingReason('');
      setShareHealthData(false);
      setRescheduleTarget(null);
      setSelectedProf(null);
      setActiveTab('consultas');
      await loadCareData();
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    if (!supabase) return;
    setCancellingId(appointmentId);
    try {
      const { error } = await supabase.rpc('cancel_appointment', {
        p_id: appointmentId,
      });

      if (error) {
        showToast(error.message || 'Não foi possível cancelar a consulta.', 'error');
        return;
      }

      showToast('Consulta cancelada.', 'info');
      await loadCareData();
    } finally {
      setCancellingId(null);
    }
  };

  const handleStartReschedule = (appt: CareAppointment) => {
    const prof = appt.professional_id ? profMap.get(appt.professional_id) : undefined;
    setRescheduleTarget(appt);
    if (prof) {
      setActiveTab('profissionais');
      handleOpenProfessional(prof);
    } else {
      setActiveTab('profissionais');
      setSelectedProf(null);
      showToast('Escolha o profissional e o novo horário desejado.', 'info');
    }
  };

  const emergencyBanner = (
    <div className="rounded-[16px] border border-rose-200 bg-rose-50/90 px-4 py-3 flex items-start gap-2.5">
      <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" strokeWidth={1.8} />
      <p className="text-xs text-rose-900 leading-relaxed font-medium">
        Em caso de urgência, não aguarde agendamento: ligue 192 ou procure um pronto-socorro.
      </p>
    </div>
  );

  // Perfil do profissional selecionado
  if (selectedProf) {
    const photoUrl = resolveProfessionalPhoto(selectedProf.photo_url);
    const modes = getModalities(selectedProf);

    return (
      <AppShell title="HAYYE Care" showBack>
        <div className="px-4 pt-4 pb-10 space-y-5">
          {emergencyBanner}

          {rescheduleTarget && (
            <div className="rounded-[16px] bg-[#F6EFE3] border border-[#C9A35A]/50 p-3.5 flex items-center justify-between gap-3">
              <p className="text-xs text-[#163A2B] leading-snug">
                Reagendando consulta: escolha o novo horário abaixo ou clique em Agora não para manter como está.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRescheduleTarget(null);
                  setSelectedProf(null);
                  setActiveTab('consultas');
                }}
                className="px-3 h-8 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/15 text-xs font-semibold text-[#163A2B] shrink-0"
              >
                Agora não
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSelectedProf(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24533F] hover:text-[#163A2B]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para profissionais
          </button>

          {/* Card de perfil */}
          <section className="rounded-[24px] bg-[#F6EFE3] p-5 space-y-4 relative overflow-hidden shadow-[0_8px_24px_rgba(22,58,43,0.06)]">
            <BotanicalSprig className="w-28 h-28 text-[#163A2B]/7 -top-4 -right-6 absolute pointer-events-none" />

            <div className="flex items-start gap-4 relative z-10">
              <div className="w-20 h-20 rounded-[20px] overflow-hidden bg-[#EFE4D1] shrink-0 border border-[#C9A35A]/30">
                <ImageWithFallback
                  src={photoUrl}
                  alt={selectedProf.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <h2 className="font-display text-2xl font-semibold text-[#163A2B] leading-tight">
                  {selectedProf.name}
                </h2>
                {selectedProf.specialty && (
                  <p className="text-xs font-semibold text-[#24533F]">
                    {selectedProf.specialty}
                  </p>
                )}
                {selectedProf.credentials && (
                  <p className="text-[11px] text-[#163A2B]/65">
                    {selectedProf.credentials}
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {typeof selectedProf.rating === 'number' && selectedProf.rating > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#FBF8F2] text-xs font-bold text-[#163A2B] tabular-nums">
                      <Star className="w-3.5 h-3.5 text-[#C9A35A] fill-[#C9A35A]" />
                      {selectedProf.rating.toFixed(1)}
                    </span>
                  )}
                  {modes.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#163A2B]/10 text-[#163A2B] text-[10px] font-semibold"
                    >
                      {m === 'online' ? (
                        <Video className="w-3 h-3" />
                      ) : (
                        <MapPin className="w-3 h-3" />
                      )}
                      {m === 'online' ? 'Online' : 'Presencial'}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {selectedProf.bio && (
              <div className="pt-2 border-t border-[#163A2B]/10">
                <p className="text-sm text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                  {selectedProf.bio}
                </p>
              </div>
            )}
          </section>

          {/* Próximos horários (chips por dia) */}
          <section className="rounded-[24px] bg-[#F6EFE3] p-5 space-y-4 shadow-[0_6px_20px_rgba(22,58,43,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#24533F]" />
                Próximos horários
              </h3>
            </div>

            {loadingSlots ? (
              <div className="flex items-center gap-2 text-xs text-[#163A2B]/65 py-4">
                <Loader2 className="w-4 h-4 animate-spin" />
                Buscando horários disponíveis...
              </div>
            ) : dayKeys.length === 0 ? (
              <p className="text-xs text-[#163A2B]/70 leading-relaxed">
                Nenhum horário livre encontrado para este profissional nos próximos dias.
              </p>
            ) : (
              <>
                {/* Chips por dia: Qui 24, Sex 25... */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
                  {dayKeys.map((dKey) => {
                    const active = dKey === selectedDayKey;
                    return (
                      <button
                        key={dKey}
                        type="button"
                        onClick={() => {
                          setSelectedDayKey(dKey);
                          const firstOfDay = slotsByDay[dKey]?.[0] || null;
                          setSelectedSlot(firstOfDay);
                        }}
                        className={`px-3.5 h-10 rounded-[14px] text-xs font-semibold shrink-0 transition-colors ${
                          active
                            ? 'bg-[#163A2B] text-[#FBF8F2] shadow-xs'
                            : 'bg-[#FBF8F2] text-[#163A2B] border border-[#163A2B]/12 hover:bg-[#EFE4D1]'
                        }`}
                      >
                        {formatDayChipLabel(dKey)}
                      </button>
                    );
                  })}
                </div>

                {/* Chips de horários do dia selecionado */}
                <div className="grid grid-cols-3 gap-2">
                  {daySlots.map((slot) => {
                    const active = selectedSlot?.id === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`h-10 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors tabular-nums ${
                          active
                            ? 'bg-[#C9A35A]/25 border-[#C9A35A] text-[#163A2B]'
                            : 'bg-[#FBF8F2] border-[#163A2B]/12 text-[#163A2B]/80 hover:border-[#24533F]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 text-[#24533F]" />
                        {formatTimeHHMM(slot.starts_at)}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(null);
                      setSelectedProf(null);
                    }}
                    className="h-12 rounded-[16px] border border-[#163A2B]/20 bg-[#FBF8F2] text-[#163A2B] text-xs font-semibold hover:bg-[#EFE4D1] transition-colors"
                  >
                    Agora não
                  </button>

                  <button
                    type="button"
                    disabled={!selectedSlot}
                    onClick={handleOpenBooking}
                    className="h-12 rounded-[16px] gold-cta-gradient text-[#163A2B] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    Agendar
                  </button>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Modal de confirmação de agendamento */}
        {showBookingModal && selectedSlot && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar agendamento"
            className="fixed inset-0 z-50 bg-[#163A2B]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="w-full max-w-[460px] rounded-t-[24px] sm:rounded-[24px] bg-[#FBF8F2] p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                  {rescheduleTarget ? 'Confirmar reagendamento' : 'Agendar consulta'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  aria-label="Fechar"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#163A2B]/65 hover:bg-[#F6EFE3]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-[16px] bg-[#F6EFE3] p-3.5 text-xs space-y-1">
                <p className="font-semibold text-[#163A2B]">{selectedProf.name}</p>
                <p className="text-[#24533F] font-medium">
                  {formatDateTimeBR(selectedSlot.starts_at)}
                </p>
              </div>

              <form onSubmit={handleConfirmBooking} className="space-y-3.5">
                <div>
                  <span className="block text-xs font-medium text-[#163A2B]/80 mb-1.5">
                    Modalidade
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {modes.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBookingMode(m)}
                        className={`h-10 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                          bookingMode === m
                            ? 'bg-[#163A2B] text-[#FBF8F2] border-[#163A2B]'
                            : 'bg-[#F6EFE3]/70 text-[#163A2B] border-[#163A2B]/12'
                        }`}
                      >
                        {m === 'online' ? (
                          <Video className="w-3.5 h-3.5" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5" />
                        )}
                        {m === 'online' ? 'Online' : 'Presencial'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-reason"
                    className="block text-xs font-medium text-[#163A2B]/80 mb-1"
                  >
                    Motivo da consulta (opcional)
                  </label>
                  <textarea
                    id="booking-reason"
                    rows={3}
                    value={bookingReason}
                    onChange={(e) => setBookingReason(e.target.value)}
                    placeholder="Conte brevemente o que gostaria de abordar..."
                    className="w-full p-3 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-[14px] bg-[#F6EFE3] p-3.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shareHealthData}
                    onChange={(e) => setShareHealthData(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#163A2B] shrink-0"
                  />
                  <span className="text-xs text-[#163A2B]/85 leading-relaxed">
                    Compartilhar as respostas do meu questionário do <strong>Meu cuidado</strong> com este profissional (opcional).
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowBookingModal(false)}
                    className="h-11 rounded-[14px] border border-[#163A2B]/20 bg-[#FBF8F2] text-[#163A2B] text-xs font-semibold"
                  >
                    Agora não
                  </button>

                  <button
                    type="submit"
                    disabled={submittingBooking}
                    className="h-11 rounded-[14px] gold-cta-gradient text-[#163A2B] text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {submittingBooking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {submittingBooking ? 'Confirmando...' : 'Confirmar'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AppShell>
    );
  }

  return (
    <AppShell title="HAYYE Care" showBack>
      <div className="px-4 pt-4 pb-10 space-y-4">
        {emergencyBanner}

        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-[14px] bg-[#F6EFE3] p-1 border border-[#163A2B]/10">
            <button
              type="button"
              onClick={() => setActiveTab('profissionais')}
              className={`px-3.5 h-8 rounded-[10px] text-xs font-semibold transition-colors ${
                activeTab === 'profissionais'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'text-[#163A2B]/70'
              }`}
            >
              Profissionais
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('consultas')}
              className={`px-3.5 h-8 rounded-[10px] text-xs font-semibold transition-colors ${
                activeTab === 'consultas'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'text-[#163A2B]/70'
              }`}
            >
              Minhas consultas
            </button>
          </div>
        </div>

        {loading ? (
          <ListSkeleton rows={3} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadCareData}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : activeTab === 'profissionais' ? (
          <div className="space-y-3.5">
            {professionals.length === 0 ? (
              <div className="rounded-[20px] bg-[#F6EFE3] p-8 text-center space-y-2">
                <HeartHandshake className="w-8 h-8 text-[#163A2B]/35 mx-auto" strokeWidth={1.5} />
                <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                  Nenhum profissional disponível
                </h2>
                <p className="text-xs text-[#163A2B]/65">
                  Novos profissionais serão listados aqui em breve.
                </p>
              </div>
            ) : (
              professionals.map((prof) => {
                const photoUrl = resolveProfessionalPhoto(prof.photo_url);
                const modes = getModalities(prof);

                return (
                  <article
                    key={prof.id}
                    className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.06)]"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-16 h-16 rounded-[16px] overflow-hidden bg-[#EFE4D1] shrink-0 border border-[#C9A35A]/25">
                        <ImageWithFallback
                          src={photoUrl}
                          alt={prof.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-display text-xl font-semibold text-[#163A2B] leading-snug">
                            {prof.name}
                          </h2>
                          {typeof prof.rating === 'number' && prof.rating > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#FBF8F2] text-[11px] font-bold text-[#163A2B] shrink-0 tabular-nums">
                              <Star className="w-3 h-3 text-[#C9A35A] fill-[#C9A35A]" />
                              {prof.rating.toFixed(1)}
                            </span>
                          )}
                        </div>

                        {prof.specialty && (
                          <p className="text-xs font-semibold text-[#24533F]">
                            {prof.specialty}
                          </p>
                        )}
                        {prof.credentials && (
                          <p className="text-[11px] text-[#163A2B]/65">
                            {prof.credentials}
                          </p>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          {modes.map((m) => (
                            <span
                              key={m}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#FBF8F2] text-[#163A2B] text-[10px] font-medium"
                            >
                              {m === 'online' ? (
                                <Video className="w-2.5 h-2.5 text-[#24533F]" />
                              ) : (
                                <MapPin className="w-2.5 h-2.5 text-[#24533F]" />
                              )}
                              {m === 'online' ? 'Online' : 'Presencial'}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenProfessional(prof)}
                      className="w-full h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold hover:bg-[#24533F] transition-colors"
                    >
                      Ver perfil e horários
                    </button>
                  </article>
                );
              })
            )}
          </div>
        ) : (
          /* Aba Minhas consultas */
          <div className="space-y-3.5">
            {appointments.length === 0 ? (
              <div className="rounded-[20px] bg-[#F6EFE3] p-8 text-center space-y-3">
                <CalendarClock className="w-8 h-8 text-[#163A2B]/35 mx-auto" strokeWidth={1.5} />
                <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                  Nenhuma consulta agendada
                </h2>
                <p className="text-xs text-[#163A2B]/70">
                  Caso deseje, conheça nossa equipe de profissionais integrativos.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('profissionais')}
                    className="px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold"
                  >
                    Ver profissionais
                  </button>
                </div>
              </div>
            ) : (
              appointments.map((appt) => {
                const statusKey = (appt.status || 'solicitada').toLowerCase();
                const statusMeta = APPOINTMENT_STATUS_META[statusKey] || {
                  label: appt.status,
                  className: 'bg-[#FBF8F2] text-[#163A2B] border border-[#163A2B]/15',
                };
                const prof = appt.professional_id ? profMap.get(appt.professional_id) : undefined;
                const profName =
                  appt.professional_name || prof?.name || 'Profissional HAYYE Care';
                const scheduledAt =
                  appt.starts_at ||
                  appt.scheduled_at ||
                  (appt.slot_id ? slotTimeById[appt.slot_id] : null);
                const canModify =
                  statusKey === 'solicitada' || statusKey === 'confirmada';

                return (
                  <article
                    key={appt.id}
                    className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.06)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[10px] text-[11px] font-semibold ${statusMeta.className}`}
                        >
                          {statusKey === 'confirmada' || statusKey === 'realizada' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : statusKey === 'cancelada' ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {statusMeta.label}
                        </span>
                        <h3 className="font-display text-xl font-semibold text-[#163A2B] pt-1 truncate">
                          {profName}
                        </h3>
                        {prof?.specialty && (
                          <p className="text-xs text-[#24533F] font-medium">
                            {prof.specialty}
                          </p>
                        )}
                      </div>

                      {appt.mode && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] bg-[#FBF8F2] text-[#163A2B] text-[10px] font-semibold shrink-0">
                          {appt.mode === 'online' ? (
                            <Video className="w-3 h-3 text-[#24533F]" />
                          ) : (
                            <MapPin className="w-3 h-3 text-[#24533F]" />
                          )}
                          {appt.mode === 'online' ? 'Online' : 'Presencial'}
                        </span>
                      )}
                    </div>

                    {scheduledAt && (
                      <p className="text-xs font-medium text-[#163A2B] flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-[#24533F]" />
                        {formatDateTimeBR(scheduledAt)}
                      </p>
                    )}

                    {appt.reason && (
                      <p className="text-xs text-[#163A2B]/75 bg-[#FBF8F2] rounded-[12px] p-3">
                        {appt.reason}
                      </p>
                    )}

                    {appt.share_health_data && (
                      <p className="text-[11px] text-[#24533F] flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Questionário compartilhado com consentimento
                      </p>
                    )}

                    {canModify && (
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={cancellingId === appt.id}
                          onClick={() => handleCancelAppointment(appt.id)}
                          className="h-9 rounded-[12px] border border-rose-300 bg-rose-50/70 text-rose-800 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-100 disabled:opacity-60"
                        >
                          {cancellingId === appt.id && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          )}
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartReschedule(appt)}
                          className="h-9 rounded-[12px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold hover:bg-[#24533F]"
                        >
                          Reagendar
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
};
