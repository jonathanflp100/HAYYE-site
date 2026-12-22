import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import {
  CheckCircle2,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import {
  COMMISSION_STATUS_META,
  formatBRL,
  formatDateBR,
  formatDateTimeBR,
} from '../../lib/format';
import type { Category, CommissionStatus, Profile } from '../../types';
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
import { MoneyConfirmDialog } from '../../components/admin/MoneyConfirmDialog';
import { StatusText } from '../../components/admin/StatusText';

interface CommissionRuleRow {
  id: string;
  scope: 'global' | 'category' | 'product';
  category_id: string | null;
  product_id: string | null;
  percent: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  created_at?: string;
}

interface CommissionRow {
  id: string;
  user_id?: string;
  beneficiary_id?: string;
  order_id?: string | null;
  amount: number;
  percent: number;
  base_amount: number;
  status: CommissionStatus | string;
  available_at: string | null;
  created_at: string;
  beneficiary_name?: string;
  beneficiary_email?: string;
}

interface PayoutRow {
  id: string;
  user_id?: string;
  amount: number;
  pix_key_type?: string | null;
  pix_key?: string | null;
  status: 'solicitado' | 'pago' | 'recusado' | string;
  note?: string | null;
  created_at?: string;
  paid_at?: string | null;
  beneficiary_name?: string;
}

interface SimpleProduct {
  id: string;
  name: string;
}

export const CommissionsPage: React.FC = () => {
  const [rules, setRules] = useState<CommissionRuleRow[]>([]);
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [profiles, setProfiles] = useState<Pick<Profile, 'id' | 'full_name' | 'email'>[]>([]);
  const [loading, setLoading] = useState(true);

  // Rule modal state
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleScope, setRuleScope] = useState<'global' | 'category' | 'product'>('global');
  const [ruleCatId, setRuleCatId] = useState('');
  const [ruleProdId, setRuleProdId] = useState('');
  const [rulePercent, setRulePercent] = useState('10');
  const [ruleStartsAt, setRuleStartsAt] = useState('');
  const [ruleEndsAt, setRuleEndsAt] = useState('');
  const [ruleActive, setRuleActive] = useState(true);
  const [savingRule, setSavingRule] = useState(false);

  // Commission filters & adjustment
  const [commStatusFilter, setCommStatusFilter] = useState('todos');
  const [commBeneficiaryFilter, setCommBeneficiaryFilter] = useState('todos');
  const [commFrom, setCommFrom] = useState('');
  const [commTo, setCommTo] = useState('');

  const [releaseConfirmOpen, setReleaseConfirmOpen] = useState(false);
  const [releasing, setReleasing] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState<CommissionRow | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustConfirmOpen, setAdjustConfirmOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);

  // Payout confirmation
  const [payoutActionTarget, setPayoutActionTarget] = useState<{
    payout: PayoutRow;
    nextStatus: 'pago' | 'recusado';
  } | null>(null);
  const [payoutNote, setPayoutNote] = useState('');
  const [markingPayout, setMarkingPayout] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [rulesRes, commRes, payRes, catRes, prodRes, profRes] = await Promise.all([
        supabase.from('commission_rules').select('*').order('created_at', { ascending: false }),
        supabase.from('commissions').select('*').order('created_at', { ascending: false }),
        supabase.from('commission_payouts').select('*').order('created_at', { ascending: false }),
        supabase.from('categories').select('id, name, slug, sort_order').order('sort_order'),
        supabase.from('products').select('id, name').order('name'),
        supabase.from('profiles').select('id, full_name, email'),
      ]);

      const profList = Array.isArray(profRes.data)
        ? (profRes.data as Pick<Profile, 'id' | 'full_name' | 'email'>[])
        : [];
      setProfiles(profList);

      const profMap = new Map<string, Pick<Profile, 'id' | 'full_name' | 'email'>>();
      profList.forEach((p) => profMap.set(p.id, p));

      setRules(Array.isArray(rulesRes.data) ? (rulesRes.data as CommissionRuleRow[]) : []);
      setCategories(Array.isArray(catRes.data) ? (catRes.data as Category[]) : []);
      setProducts(Array.isArray(prodRes.data) ? (prodRes.data as SimpleProduct[]) : []);

      const commRows = (Array.isArray(commRes.data) ? commRes.data : []).map((row) => {
        const c = row as CommissionRow;
        const ownerId = c.beneficiary_id || c.user_id || '';
        const owner = ownerId ? profMap.get(ownerId) : undefined;
        return {
          ...c,
          beneficiary_name: owner?.full_name || 'Usuário',
          beneficiary_email: owner?.email || '',
        };
      });
      setCommissions(commRows);

      const payoutRows = (Array.isArray(payRes.data) ? payRes.data : []).map((row) => {
        const p = row as PayoutRow;
        const owner = p.user_id ? profMap.get(p.user_id) : undefined;
        return {
          ...p,
          beneficiary_name: owner?.full_name || 'Usuário',
        };
      });
      setPayouts(payoutRows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const catNameMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const prodNameMap = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.id, p.name));
    return m;
  }, [products]);

  const openNewRule = () => {
    setEditingRuleId(null);
    setRuleScope('global');
    setRuleCatId(categories[0]?.id || '');
    setRuleProdId(products[0]?.id || '');
    setRulePercent('10');
    setRuleStartsAt('');
    setRuleEndsAt('');
    setRuleActive(true);
    setRuleModalOpen(true);
  };

  const openEditRule = (r: CommissionRuleRow) => {
    setEditingRuleId(r.id);
    setRuleScope(r.scope);
    setRuleCatId(r.category_id || '');
    setRuleProdId(r.product_id || '');
    setRulePercent(String(r.percent));
    setRuleStartsAt(r.starts_at ? r.starts_at.slice(0, 10) : '');
    setRuleEndsAt(r.ends_at ? r.ends_at.slice(0, 10) : '');
    setRuleActive(r.active);
    setRuleModalOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      scope: ruleScope,
      category_id: ruleScope === 'category' ? ruleCatId || null : null,
      product_id: ruleScope === 'product' ? ruleProdId || null : null,
      percent: Math.max(0, Number.parseFloat(rulePercent) || 0),
      starts_at: ruleStartsAt || null,
      ends_at: ruleEndsAt || null,
      active: ruleActive,
    };

    setSavingRule(true);
    try {
      const { error } = editingRuleId
        ? await supabase.from('commission_rules').update(payload).eq('id', editingRuleId)
        : await supabase.from('commission_rules').insert(payload);

      if (error) {
        toast.error(error.message || 'Erro ao salvar regra.');
        return;
      }
      toast.success(editingRuleId ? 'Regra atualizada!' : 'Regra criada!');
      setRuleModalOpen(false);
      await loadData();
    } finally {
      setSavingRule(false);
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('commission_rules').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Erro ao excluir regra.');
      return;
    }
    toast.success('Regra removida.');
    await loadData();
  };

  const filteredCommissions = useMemo(() => {
    return commissions.filter((c) => {
      if (commStatusFilter !== 'todos' && c.status !== commStatusFilter) return false;
      const ownerId = c.beneficiary_id || c.user_id || '';
      if (commBeneficiaryFilter !== 'todos' && ownerId !== commBeneficiaryFilter) return false;
      const day = c.created_at ? c.created_at.slice(0, 10) : '';
      if (commFrom && day && day < commFrom) return false;
      if (commTo && day && day > commTo) return false;
      return true;
    });
  }, [commissions, commStatusFilter, commBeneficiaryFilter, commFrom, commTo]);

  const handleReleaseCommissions = async () => {
    if (!supabase) return;
    setReleasing(true);
    try {
      const { error } = await supabase.rpc('admin_release_commissions');
      if (error) {
        toast.error(error.message || 'Erro ao liberar comissões vencidas.');
        return;
      }
      toast.success('Comissões vencidas liberadas com sucesso!');
      setReleaseConfirmOpen(false);
      await loadData();
    } finally {
      setReleasing(false);
    }
  };

  const handleOpenAdjust = (c: CommissionRow) => {
    setAdjustTarget(c);
    setAdjustAmount(String(c.amount));
    setAdjustReason('');
  };

  const handleConfirmAdjust = async () => {
    if (!supabase || !adjustTarget) return;
    setAdjusting(true);
    try {
      const amountNum = Number.parseFloat(adjustAmount);
      const { error } = await supabase.rpc('admin_adjust_commission', {
        p_id: adjustTarget.id,
        p_amount: amountNum,
        p_reason: adjustReason.trim(),
      });
      if (error) {
        toast.error(error.message || 'Não foi possível ajustar a comissão.');
        return;
      }
      toast.success('Comissão ajustada!');
      setAdjustConfirmOpen(false);
      setAdjustTarget(null);
      await loadData();
    } finally {
      setAdjusting(false);
    }
  };

  const handleConfirmPayoutAction = async () => {
    if (!supabase || !payoutActionTarget) return;
    setMarkingPayout(true);
    try {
      const { error } = await supabase.rpc('admin_mark_payout', {
        p_id: payoutActionTarget.payout.id,
        p_status: payoutActionTarget.nextStatus,
        p_note: payoutNote.trim() || null,
      });
      if (error) {
        toast.error(error.message || 'Erro ao atualizar saque.');
        return;
      }
      toast.success(
        payoutActionTarget.nextStatus === 'pago'
          ? 'Saque marcado como pago!'
          : 'Saque recusado.'
      );
      setPayoutActionTarget(null);
      setPayoutNote('');
      await loadData();
    } finally {
      setMarkingPayout(false);
    }
  };

  const ruleColumns = useMemo<ColumnDef<CommissionRuleRow, unknown>[]>(
    () => [
      {
        accessorKey: 'scope',
        header: 'Escopo',
        cell: ({ row }) => {
          const s = row.original.scope;
          const label = s === 'product' ? 'Produto' : s === 'category' ? 'Categoria' : 'Global';
          return <span className="font-medium">{label}</span>;
        },
      },
      {
        id: 'target',
        header: 'Alvo',
        cell: ({ row }) => {
          if (row.original.scope === 'product') {
            return (row.original.product_id && prodNameMap.get(row.original.product_id)) || '—';
          }
          if (row.original.scope === 'category') {
            return (row.original.category_id && catNameMap.get(row.original.category_id)) || '—';
          }
          return 'Toda a loja';
        },
      },
      {
        accessorKey: 'percent',
        header: 'Percentual',
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">{row.original.percent}%</span>
        ),
      },
      {
        accessorKey: 'starts_at',
        header: 'Vigência',
        cell: ({ row }) => (
          <span className="tabular-nums text-xs">
            {row.original.starts_at ? formatDateBR(row.original.starts_at) : 'Início livre'} →{' '}
            {row.original.ends_at ? formatDateBR(row.original.ends_at) : 'Sem fim'}
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: 'Ativa',
        cell: ({ row }) => (
          <StatusText
            label={row.original.active ? 'Ativa' : 'Inativa'}
            tone={row.original.active ? 'success' : 'neutral'}
          />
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
              onClick={() => openEditRule(row.original)}
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleDeleteRule(row.original.id)}
              className="text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catNameMap, prodNameMap]
  );

  const commissionColumns = useMemo<ColumnDef<CommissionRow, unknown>[]>(
    () => [
      {
        accessorKey: 'beneficiary_name',
        header: 'Beneficiário',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.beneficiary_name}</p>
            <p className="text-[11px] text-[#163A2B]/60">{row.original.beneficiary_email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'base_amount',
        header: 'Base (R$)',
        cell: ({ row }) => <span className="tabular-nums">{formatBRL(row.original.base_amount)}</span>,
      },
      {
        accessorKey: 'percent',
        header: '%',
        cell: ({ row }) => <span className="tabular-nums">{row.original.percent}%</span>,
      },
      {
        accessorKey: 'amount',
        header: 'Comissão',
        cell: ({ row }) => (
          <span className="tabular-nums font-semibold">{formatBRL(row.original.amount)}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.status as CommissionStatus;
          const meta = COMMISSION_STATUS_META[st];
          const tone =
            st === 'disponivel' || st === 'paga'
              ? 'success'
              : st === 'estornada'
              ? 'danger'
              : st === 'pendente'
              ? 'warning'
              : 'neutral';
          return <StatusText label={meta?.label || st} tone={tone} />;
        },
      },
      {
        accessorKey: 'available_at',
        header: 'Disponível em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateBR(row.original.available_at)}</span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Criada em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateBR(row.original.created_at)}</span>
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
            onClick={() => handleOpenAdjust(row.original)}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Ajustar
          </Button>
        ),
      },
    ],
    []
  );

  const payoutColumns = useMemo<ColumnDef<PayoutRow, unknown>[]>(
    () => [
      {
        accessorKey: 'beneficiary_name',
        header: 'Beneficiário',
      },
      {
        accessorKey: 'amount',
        header: 'Valor',
        cell: ({ row }) => (
          <span className="tabular-nums font-semibold">{formatBRL(row.original.amount)}</span>
        ),
      },
      {
        accessorKey: 'pix_key',
        header: 'Chave Pix',
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.pix_key_type ? `[${row.original.pix_key_type}] ` : ''}
            {row.original.pix_key || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.status;
          const tone =
            st === 'pago' ? 'success' : st === 'solicitado' ? 'warning' : 'danger';
          return <StatusText label={st} tone={tone} />;
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Solicitado em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.created_at)}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'solicitado' ? (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setPayoutNote('');
                  setPayoutActionTarget({ payout: row.original, nextStatus: 'pago' });
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Marcar como pago
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  setPayoutNote('');
                  setPayoutActionTarget({ payout: row.original, nextStatus: 'recusado' });
                }}
              >
                <XCircle className="w-3.5 h-3.5" />
                Recusar
              </Button>
            </div>
          ) : (
            <span className="text-xs text-[#163A2B]/55">Concluído</span>
          ),
      },
    ],
    []
  );

  return (
    <Tabs defaultValue="regras" className="space-y-4">
      <TabsList>
        <TabsTrigger value="regras">Regras ({rules.length})</TabsTrigger>
        <TabsTrigger value="lancamentos">Lançamentos ({commissions.length})</TabsTrigger>
        <TabsTrigger value="saques">Saques ({payouts.length})</TabsTrigger>
      </TabsList>

      {/* Tab Regras */}
      <TabsContent value="regras" className="space-y-4">
        <div className="rounded-xl border border-[#C9A35A]/35 bg-[#F6EFE3] p-4 flex items-start gap-3 text-xs text-[#163A2B]">
          <Info className="w-4 h-4 text-[#C9A35A] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Regra de prioridade e modelo direto:</strong> a comissão segue a ordem{' '}
            <strong>produto &gt; categoria &gt; global</strong>. Apenas o indicador direto (1º nível) recebe comissão sobre pedidos elegíveis.
          </p>
        </div>

        <DataTable
          data={rules}
          columns={ruleColumns}
          csvFilename="regras_comissao"
          loading={loading}
          toolbarExtra={
            <Button type="button" variant="gold" size="sm" onClick={openNewRule}>
              <Plus className="w-3.5 h-3.5" />
              Nova regra
            </Button>
          }
        />
      </TabsContent>

      {/* Tab Lançamentos */}
      <TabsContent value="lancamentos" className="space-y-4">
        <DataTable
          data={filteredCommissions}
          columns={commissionColumns}
          csvFilename="lancamentos_comissoes"
          loading={loading}
          toolbarExtra={
            <>
              <Select value={commStatusFilter} onValueChange={setCommStatusFilter}>
                <SelectTrigger className="w-[155px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os status</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="aprovada">Aprovada</SelectItem>
                  <SelectItem value="disponivel">Disponível</SelectItem>
                  <SelectItem value="paga">Paga</SelectItem>
                  <SelectItem value="estornada">Estornada</SelectItem>
                </SelectContent>
              </Select>

              <Select value={commBeneficiaryFilter} onValueChange={setCommBeneficiaryFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Beneficiário" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos beneficiários</SelectItem>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name || p.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                type="date"
                value={commFrom}
                onChange={(e) => setCommFrom(e.target.value)}
                className="w-[145px]"
              />
              <Input
                type="date"
                value={commTo}
                onChange={(e) => setCommTo(e.target.value)}
                className="w-[145px]"
              />

              <Button
                type="button"
                variant="gold"
                size="sm"
                onClick={() => setReleaseConfirmOpen(true)}
              >
                <Unlock className="w-3.5 h-3.5" />
                Liberar comissões vencidas
              </Button>
            </>
          }
        />
      </TabsContent>

      {/* Tab Saques */}
      <TabsContent value="saques">
        <DataTable
          data={payouts}
          columns={payoutColumns}
          csvFilename="saques_comissoes"
          loading={loading}
          toolbarExtra={
            <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          }
        />
      </TabsContent>

      {/* Modal Regra */}
      <Dialog open={ruleModalOpen} onOpenChange={setRuleModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRuleId ? 'Editar regra' : 'Nova regra de comissão'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveRule} className="space-y-4">
            <div className="space-y-1">
              <Label>Escopo</Label>
              <Select
                value={ruleScope}
                onValueChange={(v) => setRuleScope(v as 'global' | 'category' | 'product')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">Global</SelectItem>
                  <SelectItem value="category">Categoria</SelectItem>
                  <SelectItem value="product">Produto</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {ruleScope === 'category' && (
              <div className="space-y-1">
                <Label>Categoria</Label>
                <Select value={ruleCatId} onValueChange={setRuleCatId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {ruleScope === 'product' && (
              <div className="space-y-1">
                <Label>Produto</Label>
                <Select value={ruleProdId} onValueChange={setRuleProdId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o produto" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="rule-pct">Percentual (%) *</Label>
                <Input
                  id="rule-pct"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={rulePercent}
                  onChange={(e) => setRulePercent(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rule-start">Início</Label>
                <Input
                  id="rule-start"
                  type="date"
                  value={ruleStartsAt}
                  onChange={(e) => setRuleStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rule-end">Fim</Label>
                <Input
                  id="rule-end"
                  type="date"
                  value={ruleEndsAt}
                  onChange={(e) => setRuleEndsAt(e.target.value)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={ruleActive} onCheckedChange={setRuleActive} />
              Regra ativa
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRuleModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingRule}>
                {savingRule && <Loader2 className="w-4 h-4 animate-spin" />}
                Salvar regra
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ajuste Manual */}
      <Dialog open={Boolean(adjustTarget)} onOpenChange={(o) => !o && setAdjustTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ajuste manual de comissão</DialogTitle>
            <DialogDescription>
              Beneficiário: {adjustTarget?.beneficiary_name} · Valor atual:{' '}
              {formatBRL(adjustTarget?.amount)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="adj-val">Novo valor (R$) *</Label>
              <Input
                id="adj-val"
                type="number"
                step="0.01"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="adj-reason">Motivo obrigatório *</Label>
              <Textarea
                id="adj-reason"
                rows={3}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="Descreva o motivo do ajuste para auditoria..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!adjustReason.trim()) {
                  toast.error('O motivo do ajuste é obrigatório.');
                  return;
                }
                if (Number.isNaN(Number.parseFloat(adjustAmount))) {
                  toast.error('Informe um valor válido.');
                  return;
                }
                setAdjustConfirmOpen(true);
              }}
            >
              Continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmações financeiras */}
      <MoneyConfirmDialog
        open={releaseConfirmOpen}
        onOpenChange={setReleaseConfirmOpen}
        title="Liberar comissões vencidas"
        description="Esta ação executará admin_release_commissions() no banco, tornando disponíveis para saque todas as comissões cujo prazo de liberação já venceu."
        confirmLabel="Liberar agora"
        loading={releasing}
        onConfirm={handleReleaseCommissions}
      />

      <MoneyConfirmDialog
        open={adjustConfirmOpen}
        onOpenChange={setAdjustConfirmOpen}
        title="Confirmar ajuste de comissão"
        description={`Alterar o valor da comissão de ${adjustTarget?.beneficiary_name} para ${formatBRL(
          Number.parseFloat(adjustAmount) || 0
        )} com o motivo: "${adjustReason.trim()}". Deseja confirmar?`}
        confirmLabel="Confirmar ajuste"
        loading={adjusting}
        onConfirm={handleConfirmAdjust}
      />

      {/* Modal + Confirmação de Saque */}
      <Dialog
        open={Boolean(payoutActionTarget)}
        onOpenChange={(o) => !o && setPayoutActionTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {payoutActionTarget?.nextStatus === 'pago'
                ? 'Confirmar pagamento de saque'
                : 'Recusar solicitação de saque'}
            </DialogTitle>
            <DialogDescription>
              {payoutActionTarget?.payout.beneficiary_name} · Valor:{' '}
              <strong>{formatBRL(payoutActionTarget?.payout.amount)}</strong> · Pix:{' '}
              {payoutActionTarget?.payout.pix_key}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="payout-note">Observação / Comprovante (opcional)</Label>
            <Textarea
              id="payout-note"
              rows={3}
              value={payoutNote}
              onChange={(e) => setPayoutNote(e.target.value)}
              placeholder="ID da transferência Pix ou motivo da recusa..."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={markingPayout}
              onClick={() => setPayoutActionTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant={payoutActionTarget?.nextStatus === 'recusado' ? 'destructive' : 'default'}
              disabled={markingPayout}
              onClick={() => void handleConfirmPayoutAction()}
            >
              {markingPayout && <Loader2 className="w-4 h-4 animate-spin" />}
              {payoutActionTarget?.nextStatus === 'pago'
                ? 'Confirmar pagamento'
                : 'Confirmar recusa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
