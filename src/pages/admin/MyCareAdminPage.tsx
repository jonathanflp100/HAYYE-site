import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateTimeBR } from '../../lib/format';
import type {
  CarePlan,
  CarePlanItem,
  Profile,
  QuestionType,
  Questionnaire,
  QuestionnaireQuestion,
} from '../../types';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface QuestionnaireResponseRow {
  id: string;
  user_id: string;
  questionnaire_id: string;
  answers: Record<string, unknown>;
  created_at: string;
  user_name?: string;
  user_email?: string;
  questionnaire_title?: string;
}

interface AdminCarePlanRow extends CarePlan {
  user_name?: string;
  care_plan_items?: CarePlanItem[];
}

interface EditablePlanItem {
  id?: string;
  title: string;
  icon: string;
  target: string;
  unit: string;
  frequency: string;
}

export const MyCareAdminPage: React.FC = () => {
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [responses, setResponses] = useState<QuestionnaireResponseRow[]>([]);
  const [carePlans, setCarePlans] = useState<AdminCarePlanRow[]>([]);
  const [profiles, setProfiles] = useState<Pick<Profile, 'id' | 'full_name' | 'email'>[]>([]);
  const [loading, setLoading] = useState(true);

  // Questionnaire modal
  const [qModalOpen, setQModalOpen] = useState(false);
  const [qId, setQId] = useState<string | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qActive, setQActive] = useState(true);
  const [qQuestions, setQQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [savingQ, setSavingQ] = useState(false);

  // Response detail modal
  const [selectedResponse, setSelectedResponse] = useState<QuestionnaireResponseRow | null>(null);

  // Care plan modal
  const [planOpen, setPlanOpen] = useState(false);
  const [planId, setPlanId] = useState<string | null>(null);
  const [planUserId, setPlanUserId] = useState('');
  const [planTitle, setPlanTitle] = useState('Seu plano personalizado');
  const [planNotes, setPlanNotes] = useState('');
  const [planStatus, setPlanStatus] = useState('ativo');
  const [planItems, setPlanItems] = useState<EditablePlanItem[]>([]);
  const [savingPlan, setSavingPlan] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [qRes, respRes, planRes, itemRes, profRes] = await Promise.all([
        supabase.from('questionnaires').select('*'),
        supabase
          .from('questionnaire_responses')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('care_plans').select('*').order('created_at', { ascending: false }),
        supabase.from('care_plan_items').select('*').order('sort_order', { ascending: true }),
        supabase.from('profiles').select('id, full_name, email').order('full_name'),
      ]);

      const profList = Array.isArray(profRes.data)
        ? (profRes.data as Pick<Profile, 'id' | 'full_name' | 'email'>[])
        : [];
      setProfiles(profList);
      const profMap = new Map<string, Pick<Profile, 'id' | 'full_name' | 'email'>>();
      profList.forEach((p) => profMap.set(p.id, p));

      const qList = Array.isArray(qRes.data) ? (qRes.data as Questionnaire[]) : [];
      setQuestionnaires(qList);
      const qMap = new Map<string, string>();
      qList.forEach((q) => qMap.set(q.id, q.title || 'Questionário'));

      const respList = (Array.isArray(respRes.data) ? respRes.data : []).map((r) => {
        const item = r as QuestionnaireResponseRow;
        const prof = profMap.get(item.user_id);
        return {
          ...item,
          user_name: prof?.full_name || 'Usuário',
          user_email: prof?.email || '',
          questionnaire_title: qMap.get(item.questionnaire_id) || 'Questionário',
        };
      });
      setResponses(respList);

      const itemsByPlan = new Map<string, CarePlanItem[]>();
      if (Array.isArray(itemRes.data)) {
        (itemRes.data as CarePlanItem[]).forEach((it) => {
          const arr = itemsByPlan.get(it.care_plan_id) || [];
          arr.push(it);
          itemsByPlan.set(it.care_plan_id, arr);
        });
      }

      const planList = (Array.isArray(planRes.data) ? planRes.data : []).map((p) => {
        const plan = p as AdminCarePlanRow;
        return {
          ...plan,
          user_name: profMap.get(plan.user_id)?.full_name || 'Usuário',
          care_plan_items: itemsByPlan.get(plan.id) || [],
        };
      });
      setCarePlans(planList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openNewQuestionnaire = () => {
    setQId(null);
    setQTitle('Avaliação de hábitos');
    setQDesc('');
    setQActive(true);
    setQQuestions([
      {
        id: `q_${Date.now()}`,
        label: 'Como você avalia a qualidade do seu sono?',
        type: 'scale',
        min: 1,
        max: 5,
        required: true,
      },
    ]);
    setQModalOpen(true);
  };

  const openEditQuestionnaire = (q: Questionnaire) => {
    setQId(q.id);
    setQTitle(q.title || '');
    setQDesc(q.description || '');
    setQActive(q.active !== false && q.is_active !== false);
    setQQuestions(Array.isArray(q.questions) ? q.questions : []);
    setQModalOpen(true);
  };

  const handleSaveQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      title: qTitle.trim(),
      description: qDesc.trim() || null,
      active: qActive,
      questions: qQuestions,
    };
    setSavingQ(true);
    try {
      const { error } = qId
        ? await supabase.from('questionnaires').update(payload).eq('id', qId)
        : await supabase.from('questionnaires').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Questionário salvo!');
      setQModalOpen(false);
      await loadData();
    } finally {
      setSavingQ(false);
    }
  };

  const openCreatePlanForUser = (userId?: string) => {
    setPlanId(null);
    setPlanUserId(userId || profiles[0]?.id || '');
    setPlanTitle('Seu plano personalizado');
    setPlanNotes('');
    setPlanStatus('ativo');
    setPlanItems([
      {
        title: 'Beber água',
        icon: 'droplets',
        target: '8',
        unit: 'copos',
        frequency: 'Diário',
      },
    ]);
    setPlanOpen(true);
  };

  const openEditPlan = (plan: AdminCarePlanRow) => {
    setPlanId(plan.id);
    setPlanUserId(plan.user_id);
    setPlanTitle(plan.title || 'Seu plano personalizado');
    setPlanNotes(plan.notes || '');
    setPlanStatus(plan.status || 'ativo');
    setPlanItems(
      (plan.care_plan_items || []).map((i) => ({
        id: i.id,
        title: i.title,
        icon: i.icon || 'check',
        target: String(i.target),
        unit: i.unit || 'vezes',
        frequency: i.frequency || 'Diário',
      }))
    );
    setPlanOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !planUserId) return;
    setSavingPlan(true);
    try {
      let targetPlanId = planId;
      const planPayload = {
        user_id: planUserId,
        title: planTitle.trim() || 'Seu plano personalizado',
        notes: planNotes.trim() || null,
        status: planStatus,
      };

      if (planId) {
        const { error } = await supabase
          .from('care_plans')
          .update(planPayload)
          .eq('id', planId);
        if (error) {
          toast.error(error.message);
          return;
        }
        await supabase.from('care_plan_items').delete().eq('care_plan_id', planId);
      } else {
        const { data, error } = await supabase
          .from('care_plans')
          .insert(planPayload)
          .select('id')
          .single();
        if (error || !data) {
          toast.error(error?.message || 'Erro ao criar plano.');
          return;
        }
        targetPlanId = (data as { id: string }).id;
      }

      if (targetPlanId && planItems.length > 0) {
        const itemRows = planItems
          .filter((it) => it.title.trim())
          .map((it, idx) => ({
            care_plan_id: targetPlanId,
            title: it.title.trim(),
            icon: it.icon.trim() || 'check',
            target: Math.max(1, Number.parseFloat(it.target) || 1),
            unit: it.unit.trim() || null,
            frequency: it.frequency.trim() || 'Diário',
            sort_order: idx + 1,
          }));
        if (itemRows.length > 0) {
          const { error: itemErr } = await supabase.from('care_plan_items').insert(itemRows);
          if (itemErr) {
            toast.error(itemErr.message);
            return;
          }
        }
      }

      toast.success('Plano de cuidado salvo!');
      setPlanOpen(false);
      await loadData();
    } finally {
      setSavingPlan(false);
    }
  };

  const qColumns = useMemo<ColumnDef<Questionnaire, unknown>[]>(
    () => [
      { accessorKey: 'title', header: 'Título' },
      {
        id: 'count',
        header: 'Perguntas',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {Array.isArray(row.original.questions) ? row.original.questions.length : 0}
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: 'Ativo',
        cell: ({ row }) => {
          const isAct = row.original.active !== false && row.original.is_active !== false;
          return <StatusText label={isAct ? 'Ativo' : 'Inativo'} tone={isAct ? 'success' : 'neutral'} />;
        },
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openEditQuestionnaire(row.original)}
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar perguntas
          </Button>
        ),
      },
    ],
    []
  );

  const responseColumns = useMemo<ColumnDef<QuestionnaireResponseRow, unknown>[]>(
    () => [
      {
        accessorKey: 'user_name',
        header: 'Usuário',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.user_name}</p>
            <p className="text-[11px] text-[#163A2B]/60">{row.original.user_email}</p>
          </div>
        ),
      },
      { accessorKey: 'questionnaire_title', header: 'Questionário' },
      {
        accessorKey: 'created_at',
        header: 'Respondido em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.created_at)}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedResponse(row.original)}
            >
              <Eye className="w-3.5 h-3.5" />
              Ver respostas
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => openCreatePlanForUser(row.original.user_id)}
            >
              <Plus className="w-3.5 h-3.5" />
              Criar plano
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profiles]
  );

  const planColumns = useMemo<ColumnDef<AdminCarePlanRow, unknown>[]>(
    () => [
      { accessorKey: 'user_name', header: 'Usuário' },
      { accessorKey: 'title', header: 'Plano' },
      {
        id: 'items',
        header: 'Metas',
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.care_plan_items?.length || 0} itens</span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusText
            label={row.original.status}
            tone={row.original.status === 'ativo' ? 'success' : 'neutral'}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openEditPlan(row.original)}
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar plano
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <Tabs defaultValue="respostas" className="space-y-4">
      <TabsList>
        <TabsTrigger value="respostas">Respostas ({responses.length})</TabsTrigger>
        <TabsTrigger value="planos">Planos de cuidado ({carePlans.length})</TabsTrigger>
        <TabsTrigger value="questionarios">Questionários ({questionnaires.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="respostas">
        <DataTable
          data={responses}
          columns={responseColumns}
          csvFilename="respostas_questionarios"
          loading={loading}
        />
      </TabsContent>

      <TabsContent value="planos">
        <DataTable
          data={carePlans}
          columns={planColumns}
          csvFilename="planos_de_cuidado"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => openCreatePlanForUser()}
            >
              <Plus className="w-3.5 h-3.5" />
              Novo plano de cuidado
            </Button>
          }
        />
      </TabsContent>

      <TabsContent value="questionarios">
        <DataTable
          data={questionnaires}
          columns={qColumns}
          csvFilename="questionarios"
          loading={loading}
          toolbarExtra={
            <Button type="button" variant="gold" size="sm" onClick={openNewQuestionnaire}>
              <Plus className="w-3.5 h-3.5" />
              Novo questionário
            </Button>
          }
        />
      </TabsContent>

      {/* Modal Editor de Questionário (JSONB visual) */}
      <Dialog open={qModalOpen} onOpenChange={setQModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{qId ? 'Editar questionário' : 'Novo questionário'}</DialogTitle>
            <DialogDescription>
              Editor visual das perguntas armazenadas em jsonb.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveQuestionnaire} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Título *</Label>
                <Input required value={qTitle} onChange={(e) => setQTitle(e.target.value)} />
              </div>
              <div className="space-y-1 flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <Switch checked={qActive} onCheckedChange={setQActive} /> Questionário ativo
                </label>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Descrição</Label>
              <Input value={qDesc} onChange={(e) => setQDesc(e.target.value)} />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Perguntas ({qQuestions.length})</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setQQuestions((prev) => [
                      ...prev,
                      {
                        id: `q_${Date.now()}_${prev.length}`,
                        label: '',
                        type: 'single',
                        options: ['Sim', 'Não'],
                        required: true,
                      },
                    ])
                  }
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar pergunta
                </Button>
              </div>

              <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
                {qQuestions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="rounded-lg border border-[#163A2B]/15 bg-[#FBF8F2] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">Pergunta {idx + 1}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-700 h-7"
                        onClick={() =>
                          setQQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Input
                        className="sm:col-span-2 bg-white"
                        placeholder="Enunciado da pergunta"
                        value={q.label}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                          );
                        }}
                      />
                      <Select
                        value={q.type}
                        onValueChange={(v) =>
                          setQQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, type: v as QuestionType } : item
                            )
                          )
                        }
                      >
                        <SelectTrigger className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Escolha única</SelectItem>
                          <SelectItem value="multi">Múltipla escolha</SelectItem>
                          <SelectItem value="text">Texto</SelectItem>
                          <SelectItem value="number">Número</SelectItem>
                          <SelectItem value="scale">Escala</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {(q.type === 'single' || q.type === 'multi') && (
                      <Input
                        className="bg-white text-xs"
                        placeholder="Opções separadas por vírgula (ex.: Sim, Não, Às vezes)"
                        value={(q.options || [])
                          .map((o) => (typeof o === 'string' ? o : o.label))
                          .join(', ')}
                        onChange={(e) => {
                          const opts = e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          setQQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, options: opts } : item))
                          );
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setQModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingQ}>
                {savingQ && <Loader2 className="w-4 h-4 animate-spin" />} Salvar questionário
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ver Respostas */}
      <Dialog
        open={Boolean(selectedResponse)}
        onOpenChange={(o) => !o && setSelectedResponse(null)}
      >
        <DialogContent className="max-w-xl">
          {selectedResponse && (
            <>
              <DialogHeader>
                <DialogTitle>Respostas · {selectedResponse.user_name}</DialogTitle>
                <DialogDescription>
                  {selectedResponse.questionnaire_title} ·{' '}
                  {formatDateTimeBR(selectedResponse.created_at)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto text-xs">
                {Object.entries(selectedResponse.answers || {}).map(([key, val]) => (
                  <div key={key} className="rounded-lg border border-[#163A2B]/10 p-3">
                    <p className="font-semibold text-[#163A2B]/70">{key}</p>
                    <p className="text-sm text-[#163A2B] mt-0.5">
                      {Array.isArray(val) ? val.join(', ') : String(val ?? '—')}
                    </p>
                  </div>
                ))}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    const uid = selectedResponse.user_id;
                    setSelectedResponse(null);
                    openCreatePlanForUser(uid);
                  }}
                >
                  Criar plano de cuidado
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Plano de Cuidado */}
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{planId ? 'Editar plano de cuidado' : 'Novo plano de cuidado'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSavePlan} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Usuário *</Label>
                <Select value={planUserId} onValueChange={setPlanUserId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o usuário" />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.full_name || p.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={planStatus} onValueChange={setPlanStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="pausado">Pausado</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Título do plano *</Label>
              <Input required value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} />
            </div>

            <div className="space-y-1">
              <Label>Orientações educativas (sem diagnóstico/prescrição)</Label>
              <Textarea rows={2} value={planNotes} onChange={(e) => setPlanNotes(e.target.value)} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Metas diárias ({planItems.length})</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPlanItems((prev) => [
                      ...prev,
                      { title: '', icon: 'check', target: '1', unit: 'vez', frequency: 'Diário' },
                    ])
                  }
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar meta
                </Button>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {planItems.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <Input
                      className="col-span-4"
                      placeholder="Título (ex.: Beber água)"
                      value={it.title}
                      onChange={(e) =>
                        setPlanItems((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row))
                        )
                      }
                    />
                    <Input
                      className="col-span-2"
                      type="number"
                      placeholder="Meta"
                      value={it.target}
                      onChange={(e) =>
                        setPlanItems((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, target: e.target.value } : row))
                        )
                      }
                    />
                    <Input
                      className="col-span-2"
                      placeholder="Unidade"
                      value={it.unit}
                      onChange={(e) =>
                        setPlanItems((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, unit: e.target.value } : row))
                        )
                      }
                    />
                    <Input
                      className="col-span-3"
                      placeholder="Frequência"
                      value={it.frequency}
                      onChange={(e) =>
                        setPlanItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, frequency: e.target.value } : row
                          )
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="col-span-1 text-red-700"
                      onClick={() => setPlanItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPlanOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingPlan}>
                {savingPlan && <Loader2 className="w-4 h-4 animate-spin" />} Salvar plano
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
