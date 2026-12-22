import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Apple,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Edit3,
  Heart,
  HeartHandshake,
  Leaf,
  Loader2,
  Moon,
  Pill,
  Plus,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { supabase } from '../lib/supabase';
import {
  buildWeeklyChartData,
  checkAndFireDueReminders,
  computeDailyProgress,
  normalizeReminderDays,
  WEEKDAYS_PT,
} from '../lib/careHelpers';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type {
  CarePlan,
  CarePlanItem,
  CareReminder,
  HabitLog,
  QuestionOption,
  Questionnaire,
  QuestionnaireQuestion,
} from '../types';
import { AppShell } from '../components/AppShell';
import { BotanicalSprig } from '../components/BotanicalDecors';
import { ListSkeleton } from '../components/Skeletons';

type AnswerValue = string | string[] | number;

function renderItemIcon(iconName?: string | null): React.ReactNode {
  const lower = (iconName || '').trim().toLowerCase();
  if (lower.includes('agua') || lower.includes('water') || lower.includes('drop')) {
    return <Droplets className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />;
  }
  if (lower.includes('sun') || lower.includes('sol') || lower.includes('manha')) {
    return <Sun className="w-5 h-5 text-[#C9A35A]" strokeWidth={1.75} />;
  }
  if (lower.includes('moon') || lower.includes('sono') || lower.includes('noite')) {
    return <Moon className="w-5 h-5 text-[#163A2B]" strokeWidth={1.75} />;
  }
  if (lower.includes('pill') || lower.includes('suplement') || lower.includes('caps')) {
    return <Pill className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />;
  }
  if (lower.includes('heart') || lower.includes('corac')) {
    return <Heart className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />;
  }
  if (lower.includes('food') || lower.includes('nutri') || lower.includes('apple')) {
    return <Apple className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />;
  }
  if (lower.includes('activ') || lower.includes('exerc') || lower.includes('walk')) {
    return <Activity className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />;
  }
  if (iconName && /\p{Emoji}/u.test(iconName) && !/^\d+$/.test(iconName)) {
    return <span className="text-lg leading-none">{iconName}</span>;
  }
  return <Leaf className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />;
}

function normalizeOption(opt: QuestionOption): { label: string; value: string } {
  if (typeof opt === 'string') {
    return { label: opt, value: opt };
  }
  return {
    label: opt.label || opt.value,
    value: opt.value || opt.label,
  };
}

export const MyCarePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [hasConsent, setHasConsent] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);

  // Questionnaire state
  const [activeQuestionnaire, setActiveQuestionnaire] = useState<Questionnaire | null>(null);
  const [hasResponse, setHasResponse] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [dismissedCareInvite, setDismissedCareInvite] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Care plan + logs state
  const [activePlan, setActivePlan] = useState<CarePlan | null>(null);
  const [planItems, setPlanItems] = useState<CarePlanItem[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [loggingItemId, setLoggingItemId] = useState<string | null>(null);

  // Reminders state
  const [reminders, setReminders] = useState<CareReminder[]>([]);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('08:00');
  const [remDays, setRemDays] = useState<string[]>(['seg', 'ter', 'qua', 'qui', 'sex']);
  const [savingReminder, setSavingReminder] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'default';
  });

  const loadModuleData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data: consentRows } = await supabase
        .from('consent_records')
        .select('id')
        .eq('user_id', user.id)
        .eq('consent_type', 'dados_saude')
        .eq('granted', true)
        .limit(1);

      const consented = Boolean(consentRows && consentRows.length > 0);
      setHasConsent(consented);

      if (!consented) {
        setLoading(false);
        return;
      }

      const [quizRes, respRes, planRes, logsRes, remRes] = await Promise.all([
        supabase.from('questionnaires').select('*'),
        supabase
          .from('questionnaire_responses')
          .select('id')
          .eq('user_id', user.id)
          .limit(1),
        supabase
          .from('care_plans')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'ativo'),
        supabase.from('habit_logs').select('*').eq('user_id', user.id),
        supabase.from('reminders').select('*').eq('user_id', user.id),
      ]);

      if (!quizRes.error && Array.isArray(quizRes.data)) {
        const activeQuiz = (quizRes.data as Questionnaire[]).find(
          (q) => q.active !== false && q.is_active !== false
        );
        if (activeQuiz && Array.isArray(activeQuiz.questions)) {
          setActiveQuestionnaire(activeQuiz);
        } else {
          setActiveQuestionnaire(null);
        }
      }

      setHasResponse(Boolean(respRes.data && respRes.data.length > 0));

      const plan =
        planRes.data && planRes.data.length > 0
          ? (planRes.data[0] as CarePlan)
          : null;
      setActivePlan(plan);

      if (plan) {
        const { data: itemsData } = await supabase
          .from('care_plan_items')
          .select('*')
          .eq('care_plan_id', plan.id);
        const sortedItems = Array.isArray(itemsData)
          ? [...(itemsData as CarePlanItem[])].sort(
              (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
            )
          : [];
        setPlanItems(sortedItems);
      } else {
        setPlanItems([]);
      }

      setHabitLogs(Array.isArray(logsRes.data) ? (logsRes.data as HabitLog[]) : []);

      const loadedReminders = Array.isArray(remRes.data)
        ? [...(remRes.data as CareReminder[])].sort((a, b) =>
            (a.time || '').localeCompare(b.time || '')
          )
        : [];
      setReminders(loadedReminders);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadModuleData();
  }, [loadModuleData]);

  // Schedule local PWA notifications while app is open when permission granted
  useEffect(() => {
    if (notifPermission !== 'granted' || reminders.length === 0) return;

    checkAndFireDueReminders(reminders);
    const intervalId = window.setInterval(() => {
      checkAndFireDueReminders(reminders);
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [notifPermission, reminders]);

  const handleGrantConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !consentChecked) return;

    setSavingConsent(true);
    try {
      const { error } = await supabase.from('consent_records').insert({
        user_id: user.id,
        consent_type: 'dados_saude',
        granted: true,
        version: 'v1',
      });

      if (error) {
        showToast('Não foi possível registrar seu consentimento. Tente novamente.', 'error');
        return;
      }

      showToast('Consentimento registrado com segurança!', 'success');
      await loadModuleData();
    } finally {
      setSavingConsent(false);
    }
  };

  const questions: QuestionnaireQuestion[] = useMemo(
    () => (Array.isArray(activeQuestionnaire?.questions) ? activeQuestionnaire.questions : []),
    [activeQuestionnaire]
  );

  const currentQuestion = questions[stepIdx];

  const isCurrentAnswerValid = (q: QuestionnaireQuestion | undefined): boolean => {
    if (!q) return false;
    const val = answers[q.id];
    if (q.required === false) return true;
    if (q.type === 'multi') {
      return Array.isArray(val) && val.length > 0;
    }
    if (q.type === 'number' || q.type === 'scale') {
      return typeof val === 'number' && !Number.isNaN(val);
    }
    return typeof val === 'string' && val.trim().length > 0;
  };

  const handleSingleSelect = (qId: string, optionVal: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: optionVal }));
  };

  const handleMultiToggle = (qId: string, optionVal: string) => {
    setAnswers((prev) => {
      const existing = Array.isArray(prev[qId]) ? (prev[qId] as string[]) : [];
      const next = existing.includes(optionVal)
        ? existing.filter((v) => v !== optionVal)
        : [...existing, optionVal];
      return { ...prev, [qId]: next };
    });
  };

  const handleSubmitQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !activeQuestionnaire) return;

    if (!isCurrentAnswerValid(currentQuestion)) {
      showToast('Responda esta etapa antes de concluir.', 'error');
      return;
    }

    setSubmittingQuiz(true);
    try {
      const { error } = await supabase.from('questionnaire_responses').insert({
        user_id: user.id,
        questionnaire_id: activeQuestionnaire.id,
        answers,
      });

      if (error) {
        showToast('Não foi possível enviar suas respostas. Tente novamente.', 'error');
        return;
      }

      setHasResponse(true);
      setJustSubmitted(true);
      showToast('Respostas enviadas com sucesso!', 'success');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleLogHabit = async (item: CarePlanItem) => {
    if (!supabase || !user) return;
    setLoggingItemId(item.id);
    try {
      const { data, error } = await supabase
        .from('habit_logs')
        .insert({
          user_id: user.id,
          care_plan_item_id: item.id,
          value: 1,
        })
        .select('*');

      if (error) {
        showToast('Não foi possível registrar a meta agora.', 'error');
        return;
      }

      if (Array.isArray(data) && data.length > 0) {
        setHabitLogs((prev) => [...prev, data[0] as HabitLog]);
      } else {
        setHabitLogs((prev) => [
          ...prev,
          {
            user_id: user.id,
            care_plan_item_id: item.id,
            value: 1,
            logged_at: new Date().toISOString(),
          },
        ]);
      }
      showToast(`${item.title} atualizado!`, 'success');
    } finally {
      setLoggingItemId(null);
    }
  };

  const handleEnableBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Seu navegador não suporta notificações locais.', 'info');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotifPermission(permission);
      if (permission === 'granted') {
        showToast('Notificações ativadas para seus lembretes!', 'success');
        checkAndFireDueReminders(reminders);
      } else {
        showToast('Permissão de notificação não concedida.', 'info');
      }
    } catch {
      showToast('Não foi possível solicitar permissão de notificação.', 'error');
    }
  };

  const openNewReminderForm = () => {
    setEditingReminderId(null);
    setRemTitle('');
    setRemTime('08:00');
    setRemDays(['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']);
    setShowReminderForm(true);
  };

  const openEditReminderForm = (rem: CareReminder) => {
    setEditingReminderId(rem.id);
    setRemTitle(rem.title);
    setRemTime((rem.time || '08:00').slice(0, 5));
    const parsedDays = normalizeReminderDays(rem.days);
    setRemDays(
      parsedDays.length > 0 ? parsedDays : ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']
    );
    setShowReminderForm(true);
  };

  const handleToggleDay = (dayKey: string) => {
    setRemDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    );
  };

  const handleSaveReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    if (!remTitle.trim() || !remTime) {
      showToast('Informe um título e horário para o lembrete.', 'error');
      return;
    }

    setSavingReminder(true);
    try {
      if (editingReminderId) {
        const { error } = await supabase
          .from('reminders')
          .update({
            title: remTitle.trim(),
            time: remTime,
            days: remDays,
          })
          .eq('id', editingReminderId)
          .eq('user_id', user.id);

        if (error) {
          showToast('Não foi possível atualizar o lembrete.', 'error');
          return;
        }
        showToast('Lembrete atualizado!', 'success');
      } else {
        const { error } = await supabase.from('reminders').insert({
          user_id: user.id,
          title: remTitle.trim(),
          time: remTime,
          days: remDays,
          active: true,
        });

        if (error) {
          showToast('Não foi possível criar o lembrete.', 'error');
          return;
        }
        showToast('Lembrete criado!', 'success');
      }

      setShowReminderForm(false);
      setEditingReminderId(null);
      await loadModuleData();
    } finally {
      setSavingReminder(false);
    }
  };

  const handleToggleReminderActive = async (rem: CareReminder) => {
    if (!supabase || !user) return;
    const nextActive = !rem.active;
    setReminders((prev) =>
      prev.map((r) => (r.id === rem.id ? { ...r, active: nextActive } : r))
    );

    const { error } = await supabase
      .from('reminders')
      .update({ active: nextActive })
      .eq('id', rem.id)
      .eq('user_id', user.id);

    if (error) {
      setReminders((prev) =>
        prev.map((r) => (r.id === rem.id ? { ...r, active: rem.active } : r))
      );
      showToast('Não foi possível alterar o lembrete.', 'error');
    }
  };

  const handleDeleteReminder = async (id: string) => {
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('reminders')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (!error) {
      setReminders((prev) => prev.filter((r) => r.id !== id));
      showToast('Lembrete excluído.', 'info');
    }
  };

  const dailyProgress = useMemo(
    () => computeDailyProgress(planItems, habitLogs),
    [planItems, habitLogs]
  );

  const weeklyChartData = useMemo(
    () => buildWeeklyChartData(planItems, habitLogs),
    [planItems, habitLogs]
  );

  const educationalFooter = (
    <div className="rounded-[18px] border border-[#C9A35A]/45 bg-[#FBF8F2] p-4 flex items-start gap-3">
      <AlertTriangle className="w-4 h-4 text-[#9A742B] shrink-0 mt-0.5" strokeWidth={1.8} />
      <p className="text-xs text-[#163A2B]/80 leading-relaxed">
        Conteúdo educativo. Em caso de sintomas ou dúvidas sobre tratamento, procure um profissional. Em urgência, ligue 192.
      </p>
    </div>
  );

  if (loading) {
    return (
      <AppShell title="Meu cuidado">
        <div className="px-4 pt-5 pb-8 space-y-5">
          <ListSkeleton rows={4} />
          {educationalFooter}
        </div>
      </AppShell>
    );
  }

  // 1. Primeiro acesso: tela de consentimento específico para dados de saúde
  if (!hasConsent) {
    return (
      <AppShell title="Meu cuidado">
        <div className="px-4 pt-5 pb-10 space-y-5">
          <section className="rounded-[24px] bg-[#F6EFE3] p-6 relative overflow-hidden shadow-[0_8px_24px_rgba(22,58,43,0.06)]">
            <BotanicalSprig className="w-32 h-32 text-[#163A2B]/7 -top-6 -right-6 absolute pointer-events-none" />

            <div className="relative z-10 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" strokeWidth={1.75} />
              </div>

              <div className="space-y-2">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#24533F] font-semibold">
                  Privacidade e dados de saúde
                </span>
                <h2 className="font-display text-3xl font-semibold text-[#163A2B] leading-tight">
                  Antes de começar seu cuidado
                </h2>
                <p className="text-sm text-[#163A2B]/80 leading-relaxed">
                  Para organizar suas metas diárias e sugestões educativas de bem-estar, precisamos do seu consentimento específico para tratar as informações de rotina e saúde que você compartilhar aqui.
                </p>
                <p className="text-xs text-[#163A2B]/70 leading-relaxed">
                  Este módulo possui caráter exclusivamente educativo e de acompanhamento de hábitos, não realizando diagnósticos nem prescrições clínicas.
                </p>
              </div>

              <form onSubmit={handleGrantConsent} className="space-y-4 pt-2">
                <label className="flex items-start gap-3 rounded-[16px] bg-[#FBF8F2] p-4 border border-[#163A2B]/12 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#163A2B] shrink-0"
                  />
                  <span className="text-xs text-[#163A2B]/85 leading-relaxed">
                    Autorizo o uso dos meus dados de saúde e rotina pela HAYYE para montar meu acompanhamento educativo personalizado (Termo de Consentimento v1).
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={!consentChecked || savingConsent}
                  className="w-full h-12 rounded-[18px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 transition-opacity"
                >
                  {savingConsent && <Loader2 className="w-4 h-4 animate-spin" />}
                  {savingConsent ? 'Registrando...' : 'Concordar e continuar'}
                </button>
              </form>
            </div>
          </section>

          {educationalFooter}
        </div>
      </AppShell>
    );
  }

  // 2. Questionário em etapas (quando consentido, sem plano ativo e ainda não respondido)
  const shouldShowQuestionnaire =
    !activePlan && !hasResponse && !justSubmitted && questions.length > 0;

  if (shouldShowQuestionnaire && currentQuestion) {
    const progressPct = Math.round(((stepIdx + 1) / questions.length) * 100);
    const isLastStep = stepIdx === questions.length - 1;
    const minScale = currentQuestion.min ?? 1;
    const maxScale = currentQuestion.max ?? 5;
    const scaleValues = Array.from(
      { length: Math.max(2, maxScale - minScale + 1) },
      (_, i) => minScale + i
    );

    return (
      <AppShell title="Meu cuidado">
        <div className="px-4 pt-5 pb-10 space-y-5">
          <div className="rounded-[24px] bg-[#F6EFE3] p-5 space-y-5 shadow-[0_8px_24px_rgba(22,58,43,0.06)]">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#24533F]">
                  {activeQuestionnaire?.title || 'Perfil de cuidado'}
                </span>
                <span className="text-[#163A2B]/70 tabular-nums">
                  Etapa {stepIdx + 1} de {questions.length}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E5D9C3] overflow-hidden">
                <div
                  className="h-full rounded-full gold-cta-gradient transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmitQuestionnaire} className="space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#163A2B] leading-snug">
                {currentQuestion.label}
              </h2>

              {currentQuestion.type === 'single' && (
                <div className="space-y-2.5">
                  {(currentQuestion.options || []).map((rawOpt) => {
                    const opt = normalizeOption(rawOpt);
                    const selected = answers[currentQuestion.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSingleSelect(currentQuestion.id, opt.value)}
                        className={`w-full text-left px-4 py-3.5 rounded-[16px] border text-sm font-medium flex items-center justify-between gap-3 transition-colors ${
                          selected
                            ? 'bg-[#163A2B] text-[#FBF8F2] border-[#163A2B]'
                            : 'bg-[#FBF8F2] text-[#163A2B] border-[#163A2B]/12 hover:border-[#24533F]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <Check className="w-4 h-4 text-[#C9A35A] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'multi' && (
                <div className="space-y-2.5">
                  {(currentQuestion.options || []).map((rawOpt) => {
                    const opt = normalizeOption(rawOpt);
                    const currentArr = Array.isArray(answers[currentQuestion.id])
                      ? (answers[currentQuestion.id] as string[])
                      : [];
                    const selected = currentArr.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleMultiToggle(currentQuestion.id, opt.value)}
                        className={`w-full text-left px-4 py-3.5 rounded-[16px] border text-sm font-medium flex items-center justify-between gap-3 transition-colors ${
                          selected
                            ? 'bg-[#163A2B] text-[#FBF8F2] border-[#163A2B]'
                            : 'bg-[#FBF8F2] text-[#163A2B] border-[#163A2B]/12 hover:border-[#24533F]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                            selected
                              ? 'bg-[#C9A35A] border-[#C9A35A] text-[#163A2B]'
                              : 'border-[#163A2B]/25'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'text' && (
                <textarea
                  rows={4}
                  value={typeof answers[currentQuestion.id] === 'string' ? (answers[currentQuestion.id] as string) : ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                  }
                  placeholder={currentQuestion.placeholder || 'Escreva sua resposta...'}
                  className="w-full p-3.5 rounded-[16px] bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                />
              )}

              {currentQuestion.type === 'number' && (
                <input
                  type="number"
                  inputMode="decimal"
                  value={
                    typeof answers[currentQuestion.id] === 'number'
                      ? (answers[currentQuestion.id] as number)
                      : ''
                  }
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Number(e.target.value);
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: val as AnswerValue,
                    }));
                  }}
                  placeholder={currentQuestion.placeholder || 'Digite um número'}
                  className="w-full h-12 px-4 rounded-[16px] bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:border-[#24533F]"
                />
              )}

              {currentQuestion.type === 'scale' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-5 gap-2">
                    {scaleValues.map((num) => {
                      const selected = answers[currentQuestion.id] === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [currentQuestion.id]: num }))
                          }
                          className={`h-12 rounded-[14px] text-sm font-bold border transition-colors ${
                            selected
                              ? 'bg-[#163A2B] text-[#C9A35A] border-[#163A2B]'
                              : 'bg-[#FBF8F2] text-[#163A2B] border-[#163A2B]/15 hover:border-[#24533F]'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[11px] text-[#163A2B]/60 px-1">
                    <span>Menor ({minScale})</span>
                    <span>Maior ({maxScale})</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                {stepIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setStepIdx((prev) => Math.max(0, prev - 1))}
                    className="h-12 px-4 rounded-[16px] bg-[#FBF8F2] border border-[#163A2B]/15 text-[#163A2B] text-sm font-medium flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Voltar
                  </button>
                )}

                {isLastStep ? (
                  <button
                    type="submit"
                    disabled={submittingQuiz || !isCurrentAnswerValid(currentQuestion)}
                    className="flex-1 h-12 rounded-[16px] gold-cta-gradient text-[#163A2B] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submittingQuiz && <Loader2 className="w-4 h-4 animate-spin" />}
                    {submittingQuiz ? 'Enviando...' : 'Concluir perfil'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isCurrentAnswerValid(currentQuestion)) {
                        showToast('Selecione ou informe uma resposta para avançar.', 'info');
                        return;
                      }
                      setStepIdx((prev) => Math.min(questions.length - 1, prev + 1));
                    }}
                    className="flex-1 h-12 rounded-[16px] bg-[#163A2B] text-[#FBF8F2] text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#24533F]"
                  >
                    Próxima
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </div>

          {educationalFooter}
        </div>
      </AppShell>
    );
  }

  // 3. Tela pós-envio do questionário (ou aguardando plano com convite HAYYE Care)
  if (justSubmitted || (!activePlan && hasResponse && !dismissedCareInvite)) {
    return (
      <AppShell title="Meu cuidado">
        <div className="px-4 pt-5 pb-10 space-y-5">
          <section className="rounded-[24px] bg-[#163A2B] text-[#FBF8F2] p-6 relative overflow-hidden shadow-[0_12px_30px_rgba(22,58,43,0.16)]">
            <BotanicalSprig className="w-32 h-32 text-[#C9A35A]/14 -top-6 -right-6 absolute pointer-events-none" />
            <div className="relative z-10 space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#24533F] border border-[#C9A35A]/50 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-[#C9A35A]" strokeWidth={1.8} />
              </div>
              <h2 className="font-display text-3xl font-semibold leading-tight">
                Seu perfil foi enviado. Nossa equipe vai preparar seu plano
              </h2>
              <p className="text-xs text-[#F6EFE3]/80 leading-relaxed">
                Assim que seu plano educativo estiver pronto, suas metas diárias aparecerão aqui automaticamente.
              </p>
            </div>
          </section>

          <section className="rounded-[24px] bg-[#F6EFE3] p-6 space-y-4 shadow-[0_6px_20px_rgba(22,58,43,0.06)]">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                <HeartHandshake className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-[#8F6A23]">
                  Convite opcional
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
                  Avaliação no HAYYE Care
                </h3>
                <p className="text-xs text-[#163A2B]/75 leading-relaxed">
                  Deseja aprofundar seu cuidado com acompanhamento integrado de um profissional? Conheça o programa HAYYE Care.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setJustSubmitted(false);
                  setDismissedCareInvite(true);
                }}
                className="h-11 rounded-[16px] border border-[#163A2B]/20 bg-[#FBF8F2] text-[#163A2B] text-xs font-semibold hover:bg-[#EFE4D1] transition-colors"
              >
                Agora não
              </button>
              <Link
                to="/hayye-care"
                className="h-11 rounded-[16px] gold-cta-gradient text-[#163A2B] text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Conhecer HAYYE Care
              </Link>
            </div>
          </section>

          {educationalFooter}
        </div>
      </AppShell>
    );
  }

  // 4. Painel principal de Meu cuidado: Plano personalizado, Minhas metas, Gráfico semanal e Lembretes
  return (
    <AppShell title="Meu cuidado">
      <div className="px-4 pt-4 pb-10 space-y-5">
        {activePlan ? (
          <section className="rounded-[24px] bg-[#163A2B] text-[#FBF8F2] p-5 relative overflow-hidden shadow-[0_12px_30px_rgba(22,58,43,0.16)]">
            <BotanicalSprig className="w-36 h-36 text-[#C9A35A]/12 -top-6 -right-8 absolute pointer-events-none" />
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#C9A35A] font-semibold">
                    Seu plano personalizado
                  </span>
                  <h2 className="font-display text-2xl font-semibold text-[#FBF8F2] mt-0.5">
                    {activePlan.title || 'Rotina integrativa ativa'}
                  </h2>
                </div>
                <div className="px-3 py-1.5 rounded-[12px] bg-[#24533F] border border-[#C9A35A]/40 text-right shrink-0">
                  <span className="text-lg font-bold text-[#C9A35A] tabular-nums leading-none">
                    {dailyProgress.percent}%
                  </span>
                  <p className="text-[10px] text-[#F6EFE3]/75 mt-0.5">hoje</p>
                </div>
              </div>

              {activePlan.notes && (
                <p className="text-xs text-[#F6EFE3]/85 leading-relaxed">{activePlan.notes}</p>
              )}

              <div className="space-y-1.5">
                <div className="w-full h-2.5 rounded-full bg-[#0E271D] overflow-hidden">
                  <div
                    className="h-full rounded-full gold-cta-gradient transition-all duration-500"
                    style={{ width: `${dailyProgress.percent}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#F6EFE3]/75 tabular-nums">
                  {dailyProgress.completedCount} de {dailyProgress.totalItems}{' '}
                  {dailyProgress.totalItems === 1 ? 'meta concluída hoje' : 'metas concluídas hoje'}
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-2 shadow-[0_6px_20px_rgba(22,58,43,0.06)]">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#24533F]">
              Seu plano personalizado
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              {hasResponse
                ? 'Seu perfil foi enviado. Nossa equipe vai preparar seu plano'
                : 'Aguardando criação do seu plano'}
            </h2>
            <p className="text-xs text-[#163A2B]/75 leading-relaxed">
              Enquanto seu plano é preparado, você já pode configurar seus lembretes diários logo abaixo.
            </p>
          </section>
        )}

        {/* Minhas metas */}
        {activePlan && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Minhas metas
            </h2>

            {planItems.length === 0 ? (
              <div className="rounded-[20px] bg-[#F6EFE3] p-5 text-xs text-[#163A2B]/70">
                Nenhum item cadastrado neste plano no momento.
              </div>
            ) : (
              <div className="space-y-3">
                {planItems.map((item) => {
                  const currentToday = dailyProgress.byItem[item.id] || 0;
                  const target = Math.max(1, Number(item.target) || 1);
                  const itemPct = Math.min(100, Math.round((currentToday / target) * 100));
                  const isDone = currentToday >= target;
                  const isLogging = loggingItemId === item.id;
                  const unitLabel = item.unit ? ` ${item.unit}` : '';

                  return (
                    <article
                      key={item.id}
                      className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3 shadow-[0_4px_16px_rgba(22,58,43,0.05)]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-[#FBF8F2] flex items-center justify-center shrink-0">
                            {renderItemIcon(item.icon)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm font-semibold text-[#163A2B] truncate">
                                {item.title}
                              </h3>
                              {item.frequency && (
                                <span className="px-2 py-0.5 rounded-[8px] bg-[#163A2B]/8 text-[10px] font-medium text-[#24533F]">
                                  {item.frequency}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#163A2B]/75 mt-0.5 tabular-nums">
                              <strong>{currentToday}</strong> de {target}
                              {unitLabel}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isLogging}
                          onClick={() => handleLogHabit(item)}
                          aria-label={`Registrar ${item.title}`}
                          className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 transition-colors ${
                            isDone
                              ? 'bg-[#24533F] text-[#FBF8F2]'
                              : 'gold-cta-gradient text-[#163A2B] shadow-sm hover:opacity-95'
                          }`}
                        >
                          {isLogging ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Plus className="w-5 h-5" strokeWidth={2.2} />
                          )}
                        </button>
                      </div>

                      <div className="w-full h-2 rounded-full bg-[#E6DAC3] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isDone
                              ? 'bg-[#24533F]'
                              : 'bg-gradient-to-r from-[#24533F] to-[#C9A35A]'
                          }`}
                          style={{ width: `${itemPct}%` }}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Histórico semanal (Recharts) */}
        <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.05)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Histórico semanal
            </h2>
            <span className="text-[11px] text-[#24533F] font-medium">Últimos 7 dias</span>
          </div>

          <div className="w-full h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#163A2B18" />
                <XAxis
                  dataKey="dayLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#163A2B', fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#163A2B88', fontSize: 10 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  cursor={{ fill: '#163A2B0A' }}
                  contentStyle={{
                    backgroundColor: '#FBF8F2',
                    borderColor: '#C9A35A',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#163A2B',
                  }}
                  formatter={(value: unknown) => [`${Number(value) || 0}%`, 'Conclusão']}
                />
                <Bar dataKey="percent" radius={[8, 8, 4, 4]} maxBarSize={28}>
                  {weeklyChartData.map((entry, idx) => (
                    <Cell
                      key={entry.dateKey}
                      fill={idx === weeklyChartData.length - 1 ? '#C9A35A' : '#163A2B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Lembretes */}
        <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-4 shadow-[0_6px_20px_rgba(22,58,43,0.05)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#24533F]" strokeWidth={1.8} />
              Lembretes
            </h2>

            <button
              type="button"
              onClick={openNewReminderForm}
              className="inline-flex items-center gap-1 px-3 h-8 rounded-[12px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold hover:bg-[#24533F]"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo lembrete
            </button>
          </div>

          {/* Permissão de notificação PWA */}
          {typeof window !== 'undefined' && 'Notification' in window && (
            <div className="rounded-[14px] bg-[#FBF8F2] p-3 flex items-center justify-between gap-3 border border-[#163A2B]/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <BellRing className="w-4 h-4 text-[#C9A35A] shrink-0" />
                <p className="text-[11px] text-[#163A2B]/80 leading-snug">
                  {notifPermission === 'granted'
                    ? 'Notificações locais ativadas neste aparelho.'
                    : notifPermission === 'denied'
                      ? 'Notificações bloqueadas nas configurações do navegador.'
                      : 'Ative as notificações para receber seus lembretes no celular.'}
                </p>
              </div>
              {notifPermission === 'default' && (
                <button
                  type="button"
                  onClick={handleEnableBrowserNotifications}
                  className="px-3 h-8 rounded-[10px] gold-cta-gradient text-[#163A2B] text-[11px] font-semibold shrink-0"
                >
                  Permitir
                </button>
              )}
            </div>
          )}

          {showReminderForm && (
            <form
              onSubmit={handleSaveReminder}
              className="rounded-[16px] bg-[#FBF8F2] p-4 border border-[#163A2B]/12 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#163A2B]">
                  {editingReminderId ? 'Editar lembrete' : 'Novo lembrete'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowReminderForm(false)}
                  aria-label="Fechar formulário"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#163A2B]/60 hover:bg-[#F6EFE3]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-[#163A2B]/75 mb-1">
                    Título
                  </label>
                  <input
                    type="text"
                    required
                    value={remTitle}
                    onChange={(e) => setRemTitle(e.target.value)}
                    placeholder="Ex.: Tomar água"
                    className="w-full h-10 px-3 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#163A2B]/75 mb-1">
                    Horário
                  </label>
                  <input
                    type="time"
                    required
                    value={remTime}
                    onChange={(e) => setRemTime(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-[#163A2B]/75 mb-1.5">
                  Dias da semana
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS_PT.map((day) => {
                    const selected = remDays.includes(day.key);
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => handleToggleDay(day.key)}
                        className={`px-2.5 h-8 rounded-[10px] text-[11px] font-semibold transition-colors ${
                          selected
                            ? 'bg-[#163A2B] text-[#FBF8F2]'
                            : 'bg-[#F6EFE3] text-[#163A2B]/70'
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingReminder}
                className="w-full h-10 rounded-[12px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#24533F] disabled:opacity-60"
              >
                {savingReminder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {editingReminderId ? 'Salvar alterações' : 'Criar lembrete'}
              </button>
            </form>
          )}

          {reminders.length === 0 ? (
            <p className="text-xs text-[#163A2B]/65">
              Nenhum lembrete criado ainda. Adicione horários para apoiar sua rotina diária.
            </p>
          ) : (
            <div className="space-y-2.5">
              {reminders.map((rem) => {
                const dayKeys = normalizeReminderDays(rem.days);
                const dayLabels = WEEKDAYS_PT.filter((w) => dayKeys.includes(w.key))
                  .map((w) => w.short)
                  .join(', ');

                return (
                  <div
                    key={rem.id}
                    className={`rounded-[16px] bg-[#FBF8F2] p-3.5 flex items-center justify-between gap-3 transition-opacity ${
                      rem.active ? '' : 'opacity-65'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#163A2B] tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#24533F]" />
                          {(rem.time || '').slice(0, 5)}
                        </span>
                        <p className="text-sm font-semibold text-[#163A2B] truncate">
                          {rem.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#163A2B]/60 truncate">
                        {dayLabels || 'Todos os dias'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditReminderForm(rem)}
                        aria-label={`Editar ${rem.title}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#163A2B]/60 hover:bg-[#F6EFE3]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteReminder(rem.id)}
                        aria-label={`Excluir ${rem.title}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#163A2B]/50 hover:text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={rem.active}
                        aria-label={rem.active ? 'Desativar lembrete' : 'Ativar lembrete'}
                        onClick={() => handleToggleReminderActive(rem)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                          rem.active ? 'bg-[#163A2B]' : 'bg-[#163A2B]/20'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-[#FBF8F2] shadow-xs transition-transform ${
                            rem.active ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {educationalFooter}
      </div>
    </AppShell>
  );
};
