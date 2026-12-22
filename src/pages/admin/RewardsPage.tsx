import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, Loader2, PackageCheck, Pencil, Plus, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatBRL, formatDateBR } from '../../lib/format';
import { uploadFileToBucket } from '../../lib/adminHelpers';
import type { AchievementItem, Profile, RewardRedemption } from '../../types';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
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

interface RewardTierRow {
  id: string;
  name: string;
  sort_order: number;
  min_purchases: number;
  min_new_buyers: number;
  min_repurchase_clients: number;
  icon: string | null;
}

interface RewardCampaignRow {
  id: string;
  name: string;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
}

interface RewardRow {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  min_tier_id: string | null;
  stock: number;
  active: boolean;
}

interface AdminRedemptionRow extends RewardRedemption {
  user_id?: string;
  user_name?: string;
}

export const RewardsPage: React.FC = () => {
  const [tiers, setTiers] = useState<RewardTierRow[]>([]);
  const [campaigns, setCampaigns] = useState<RewardCampaignRow[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [rewards, setRewards] = useState<RewardRow[]>([]);
  const [redemptions, setRedemptions] = useState<AdminRedemptionRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Tier modal
  const [tierOpen, setTierOpen] = useState(false);
  const [tierId, setTierId] = useState<string | null>(null);
  const [tierName, setTierName] = useState('');
  const [tierSort, setTierSort] = useState('1');
  const [tierMinPurchases, setTierMinPurchases] = useState('0');
  const [tierMinBuyers, setTierMinBuyers] = useState('0');
  const [tierMinRepurchase, setTierMinRepurchase] = useState('0');
  const [tierIcon, setTierIcon] = useState('');

  // Campaign modal
  const [campOpen, setCampOpen] = useState(false);
  const [campId, setCampId] = useState<string | null>(null);
  const [campName, setCampName] = useState('');
  const [campStart, setCampStart] = useState('');
  const [campEnd, setCampEnd] = useState('');
  const [campActive, setCampActive] = useState(true);

  // Achievement modal
  const [achOpen, setAchOpen] = useState(false);
  const [achId, setAchId] = useState<string | null>(null);
  const [achCode, setAchCode] = useState('');
  const [achName, setAchName] = useState('');
  const [achDesc, setAchDesc] = useState('');
  const [achIcon, setAchIcon] = useState('');

  // Reward modal
  const [rewOpen, setRewOpen] = useState(false);
  const [rewId, setRewId] = useState<string | null>(null);
  const [rewName, setRewName] = useState('');
  const [rewDesc, setRewDesc] = useState('');
  const [rewImg, setRewImg] = useState('');
  const [rewTierId, setRewTierId] = useState('');
  const [rewStock, setRewStock] = useState('10');
  const [rewActive, setRewActive] = useState(true);

  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [tRes, cRes, aRes, rRes, redRes, profRes] = await Promise.all([
        supabase.from('reward_tiers').select('*').order('sort_order', { ascending: true }),
        supabase.from('reward_campaigns').select('*').order('starts_at', { ascending: false }),
        supabase.from('achievements').select('*'),
        supabase.from('rewards').select('*').order('name'),
        supabase.from('reward_redemptions').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name'),
      ]);

      const profMap = new Map<string, string>();
      if (Array.isArray(profRes.data)) {
        profRes.data.forEach((p) => {
          const item = p as Pick<Profile, 'id' | 'full_name'>;
          profMap.set(item.id, item.full_name);
        });
      }

      const rewList = Array.isArray(rRes.data) ? (rRes.data as RewardRow[]) : [];
      const rewMap = new Map<string, string>();
      rewList.forEach((r) => rewMap.set(r.id, r.name));

      setTiers(Array.isArray(tRes.data) ? (tRes.data as RewardTierRow[]) : []);
      setCampaigns(Array.isArray(cRes.data) ? (cRes.data as RewardCampaignRow[]) : []);
      setAchievements(Array.isArray(aRes.data) ? (aRes.data as AchievementItem[]) : []);
      setRewards(rewList);
      setRedemptions(
        (Array.isArray(redRes.data) ? redRes.data : []).map((row) => {
          const item = row as AdminRedemptionRow;
          return {
            ...item,
            reward_name: item.reward_name || rewMap.get(item.reward_id) || 'Prêmio',
            user_name: (item.user_id && profMap.get(item.user_id)) || 'Profissional',
          };
        })
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const tierMap = useMemo(() => {
    const m = new Map<string, string>();
    tiers.forEach((t) => m.set(t.id, t.name));
    return m;
  }, [tiers]);

  const saveTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      name: tierName.trim(),
      sort_order: Number.parseInt(tierSort, 10) || 1,
      min_purchases: Number.parseFloat(tierMinPurchases) || 0,
      min_new_buyers: Number.parseInt(tierMinBuyers, 10) || 0,
      min_repurchase_clients: Number.parseInt(tierMinRepurchase, 10) || 0,
      icon: tierIcon.trim() || null,
    };
    setSaving(true);
    try {
      const { error } = tierId
        ? await supabase.from('reward_tiers').update(payload).eq('id', tierId)
        : await supabase.from('reward_tiers').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Nível salvo!');
      setTierOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const saveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      name: campName.trim(),
      starts_at: campStart || null,
      ends_at: campEnd || null,
      active: campActive,
    };
    setSaving(true);
    try {
      const { error } = campId
        ? await supabase.from('reward_campaigns').update(payload).eq('id', campId)
        : await supabase.from('reward_campaigns').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Campanha salva!');
      setCampOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const saveAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      code: achCode.trim() || null,
      name: achName.trim(),
      description: achDesc.trim() || null,
      icon: achIcon.trim() || null,
    };
    setSaving(true);
    try {
      const { error } = achId
        ? await supabase.from('achievements').update(payload).eq('id', achId)
        : await supabase.from('achievements').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Conquista salva!');
      setAchOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const saveReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      name: rewName.trim(),
      description: rewDesc.trim() || null,
      image_url: rewImg.trim() || null,
      min_tier_id: rewTierId || null,
      stock: Math.max(0, Number.parseInt(rewStock, 10) || 0),
      active: rewActive,
    };
    setSaving(true);
    try {
      const { error } = rewId
        ? await supabase.from('rewards').update(payload).eq('id', rewId)
        : await supabase.from('rewards').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Prêmio salvo!');
      setRewOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const deleteRow = async (table: string, id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Registro excluído.');
    await loadData();
  };

  const updateRedemptionStatus = async (id: string, status: string) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('reward_redemptions')
      .update({ status })
      .eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Resgate atualizado para "${status}".`);
    await loadData();
  };

  const tierColumns = useMemo<ColumnDef<RewardTierRow, unknown>[]>(
    () => [
      { accessorKey: 'sort_order', header: 'Ordem' },
      { accessorKey: 'name', header: 'Nível' },
      {
        accessorKey: 'min_purchases',
        header: 'Cota compras',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatBRL(row.original.min_purchases)}</span>
        ),
      },
      {
        accessorKey: 'min_new_buyers',
        header: 'Novos compradores',
        cell: ({ row }) => <span className="tabular-nums">{row.original.min_new_buyers}</span>,
      },
      {
        accessorKey: 'min_repurchase_clients',
        header: 'Recompras',
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.min_repurchase_clients}</span>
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
              onClick={() => {
                setTierId(row.original.id);
                setTierName(row.original.name);
                setTierSort(String(row.original.sort_order));
                setTierMinPurchases(String(row.original.min_purchases));
                setTierMinBuyers(String(row.original.min_new_buyers));
                setTierMinRepurchase(String(row.original.min_repurchase_clients));
                setTierIcon(row.original.icon || '');
                setTierOpen(true);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void deleteRow('reward_tiers', row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const campaignColumns = useMemo<ColumnDef<RewardCampaignRow, unknown>[]>(
    () => [
      { accessorKey: 'name', header: 'Campanha' },
      {
        accessorKey: 'starts_at',
        header: 'Início',
        cell: ({ row }) => <span className="tabular-nums">{formatDateBR(row.original.starts_at)}</span>,
      },
      {
        accessorKey: 'ends_at',
        header: 'Fim',
        cell: ({ row }) => <span className="tabular-nums">{formatDateBR(row.original.ends_at)}</span>,
      },
      {
        accessorKey: 'active',
        header: 'Status',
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
              onClick={() => {
                setCampId(row.original.id);
                setCampName(row.original.name);
                setCampStart(row.original.starts_at ? row.original.starts_at.slice(0, 10) : '');
                setCampEnd(row.original.ends_at ? row.original.ends_at.slice(0, 10) : '');
                setCampActive(row.original.active);
                setCampOpen(true);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void deleteRow('reward_campaigns', row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const achievementColumns = useMemo<ColumnDef<AchievementItem, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Código' },
      {
        accessorKey: 'name',
        header: 'Conquista',
        cell: ({ row }) => row.original.name || row.original.title || '—',
      },
      { accessorKey: 'description', header: 'Descrição' },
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
              onClick={() => {
                setAchId(row.original.id);
                setAchCode(row.original.code || '');
                setAchName(row.original.name || row.original.title || '');
                setAchDesc(row.original.description || '');
                setAchIcon(row.original.icon || '');
                setAchOpen(true);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void deleteRow('achievements', row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const rewardColumns = useMemo<ColumnDef<RewardRow, unknown>[]>(
    () => [
      { accessorKey: 'name', header: 'Prêmio' },
      {
        accessorKey: 'min_tier_id',
        header: 'Nível mínimo',
        cell: ({ row }) =>
          (row.original.min_tier_id && tierMap.get(row.original.min_tier_id)) || '—',
      },
      {
        accessorKey: 'stock',
        header: 'Estoque',
        cell: ({ row }) => <span className="tabular-nums">{row.original.stock}</span>,
      },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusText
            label={row.original.active ? 'Ativo' : 'Inativo'}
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
              onClick={() => {
                setRewId(row.original.id);
                setRewName(row.original.name);
                setRewDesc(row.original.description || '');
                setRewImg(row.original.image_url || '');
                setRewTierId(row.original.min_tier_id || '');
                setRewStock(String(row.original.stock));
                setRewActive(row.original.active !== false);
                setRewOpen(true);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void deleteRow('rewards', row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tierMap]
  );

  const redemptionColumns = useMemo<ColumnDef<AdminRedemptionRow, unknown>[]>(
    () => [
      { accessorKey: 'user_name', header: 'Profissional' },
      { accessorKey: 'reward_name', header: 'Prêmio' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.status;
          const tone =
            st === 'entregue'
              ? 'success'
              : st === 'enviado' || st === 'aprovado'
              ? 'neutral'
              : 'warning';
          return <StatusText label={st} tone={tone} />;
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Solicitado em',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatDateBR(row.original.created_at || row.original.redeemed_at)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Fluxo de entrega',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void updateRedemptionStatus(row.original.id, 'aprovado')}
            >
              <Check className="w-3.5 h-3.5" />
              Aprovar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void updateRedemptionStatus(row.original.id, 'enviado')}
            >
              <Truck className="w-3.5 h-3.5" />
              Enviar
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => void updateRedemptionStatus(row.original.id, 'entregue')}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              Entregar
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <Tabs defaultValue="redemptions" className="space-y-4">
      <TabsList>
        <TabsTrigger value="redemptions">Resgates ({redemptions.length})</TabsTrigger>
        <TabsTrigger value="rewards">Prêmios ({rewards.length})</TabsTrigger>
        <TabsTrigger value="tiers">Níveis ({tiers.length})</TabsTrigger>
        <TabsTrigger value="campaigns">Campanhas ({campaigns.length})</TabsTrigger>
        <TabsTrigger value="achievements">Conquistas ({achievements.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="redemptions">
        <DataTable
          data={redemptions}
          columns={redemptionColumns}
          csvFilename="resgates_rewards"
          loading={loading}
        />
      </TabsContent>

      <TabsContent value="rewards">
        <DataTable
          data={rewards}
          columns={rewardColumns}
          csvFilename="premios_rewards"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => {
                setRewId(null);
                setRewName('');
                setRewDesc('');
                setRewImg('');
                setRewTierId(tiers[0]?.id || '');
                setRewStock('10');
                setRewActive(true);
                setRewOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Novo prêmio
            </Button>
          }
        />
      </TabsContent>

      <TabsContent value="tiers">
        <DataTable
          data={tiers}
          columns={tierColumns}
          csvFilename="niveis_rewards"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => {
                setTierId(null);
                setTierName('');
                setTierSort(String(tiers.length + 1));
                setTierMinPurchases('0');
                setTierMinBuyers('0');
                setTierMinRepurchase('0');
                setTierIcon('');
                setTierOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Novo nível
            </Button>
          }
        />
      </TabsContent>

      <TabsContent value="campaigns">
        <DataTable
          data={campaigns}
          columns={campaignColumns}
          csvFilename="campanhas_rewards"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => {
                setCampId(null);
                setCampName('');
                setCampStart('');
                setCampEnd('');
                setCampActive(true);
                setCampOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Nova campanha
            </Button>
          }
        />
      </TabsContent>

      <TabsContent value="achievements">
        <DataTable
          data={achievements}
          columns={achievementColumns}
          csvFilename="conquistas_rewards"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => {
                setAchId(null);
                setAchCode('');
                setAchName('');
                setAchDesc('');
                setAchIcon('');
                setAchOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Nova conquista
            </Button>
          }
        />
      </TabsContent>

      {/* Modais */}
      <Dialog open={tierOpen} onOpenChange={setTierOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{tierId ? 'Editar nível' : 'Novo nível'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveTier} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Nome *</Label>
                <Input required value={tierName} onChange={(e) => setTierName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Ordem *</Label>
                <Input type="number" required value={tierSort} onChange={(e) => setTierSort(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Cota compras (R$)</Label>
                <Input type="number" value={tierMinPurchases} onChange={(e) => setTierMinPurchases(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Novos comp.</Label>
                <Input type="number" value={tierMinBuyers} onChange={(e) => setTierMinBuyers(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Recompras</Label>
                <Input type="number" value={tierMinRepurchase} onChange={(e) => setTierMinRepurchase(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Ícone</Label>
              <Input value={tierIcon} onChange={(e) => setTierIcon(e.target.value)} placeholder="trophy, diamond..." />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={campOpen} onOpenChange={setCampOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{campId ? 'Editar campanha' : 'Nova campanha'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveCampaign} className="space-y-3">
            <div className="space-y-1">
              <Label>Nome *</Label>
              <Input required value={campName} onChange={(e) => setCampName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Início</Label>
                <Input type="date" value={campStart} onChange={(e) => setCampStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Fim</Label>
                <Input type="date" value={campEnd} onChange={(e) => setCampEnd(e.target.value)} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <Switch checked={campActive} onCheckedChange={setCampActive} /> Campanha ativa
            </label>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={achOpen} onOpenChange={setAchOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{achId ? 'Editar conquista' : 'Nova conquista'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveAchievement} className="space-y-3">
            <div className="space-y-1">
              <Label>Código</Label>
              <Input value={achCode} onChange={(e) => setAchCode(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Nome *</Label>
              <Input required value={achName} onChange={(e) => setAchName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Descrição</Label>
              <Textarea rows={2} value={achDesc} onChange={(e) => setAchDesc(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Ícone</Label>
              <Input value={achIcon} onChange={(e) => setAchIcon(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={rewOpen} onOpenChange={setRewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{rewId ? 'Editar prêmio' : 'Novo prêmio'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveReward} className="space-y-3">
            <div className="space-y-1">
              <Label>Nome *</Label>
              <Input required value={rewName} onChange={(e) => setRewName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Descrição</Label>
              <Textarea rows={2} value={rewDesc} onChange={(e) => setRewDesc(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Nível mínimo</Label>
                <Select value={rewTierId} onValueChange={setRewTierId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {tiers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Estoque *</Label>
                <Input type="number" min="0" required value={rewStock} onChange={(e) => setRewStock(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Imagem (URL ou upload em rewards)</Label>
              <div className="flex gap-2">
                <Input value={rewImg} onChange={(e) => setRewImg(e.target.value)} />
                <label className="px-3 h-9 inline-flex items-center rounded-lg border border-[#163A2B]/20 text-xs cursor-pointer">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const res = await uploadFileToBucket('rewards', f);
                      if ('error' in res) toast.error(res.error);
                      else setRewImg(res.path);
                    }}
                  />
                </label>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <Switch checked={rewActive} onCheckedChange={setRewActive} /> Prêmio ativo
            </label>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
