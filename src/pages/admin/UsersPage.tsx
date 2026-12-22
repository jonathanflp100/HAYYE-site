import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Loader2, RefreshCw, Search, ShieldOff, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatBRL, formatDateBR, formatDateTimeBR } from '../../lib/format';
import type { CommissionEntry, Order, Profile, UserRole } from '../../types';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface AdminCommissionRow extends CommissionEntry {
  id?: string;
  user_id?: string;
  beneficiary_id?: string;
}

export const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('todos');
  const [profStatusFilter, setProfStatusFilter] = useState<string>('todos');
  const [accountStatusFilter, setAccountStatusFilter] = useState<string>('todos');

  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [directReferrer, setDirectReferrer] = useState<Profile | null>(null);
  const [directReferrals, setDirectReferrals] = useState<Profile[]>([]);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userCommissions, setUserCommissions] = useState<AdminCommissionRow[]>([]);
  const [savingUserAction, setSavingUserAction] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        toast.error(error.message || 'Não foi possível carregar os usuários.');
        return;
      }
      setUsers(Array.isArray(data) ? (data as Profile[]) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'todos' && u.role !== roleFilter) return false;
      if (
        profStatusFilter !== 'todos' &&
        (u.professional_status || 'nao_solicitado') !== profStatusFilter
      ) {
        return false;
      }
      const acct = (u.account_status || 'ativo').toLowerCase();
      if (accountStatusFilter !== 'todos' && acct !== accountStatusFilter) return false;

      if (q) {
        const hay = [u.full_name, u.email, u.referral_code, u.phone]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, profStatusFilter, accountStatusFilter]);

  const openUserDetail = async (userRow: Profile) => {
    setSelectedUser(userRow);
    setDetailLoading(true);
    setDirectReferrer(null);
    setDirectReferrals([]);
    setUserOrders([]);
    setUserCommissions([]);

    if (!supabase) {
      setDetailLoading(false);
      return;
    }

    try {
      // 1. Indicador direto (referred_by, somente 1 nível)
      let referrer: Profile | null = null;
      if (userRow.referred_by) {
        referrer =
          users.find(
            (p) =>
              p.id === userRow.referred_by ||
              p.referral_code === userRow.referred_by
          ) || null;
      }
      setDirectReferrer(referrer);

      // 2. Indicados diretos (somente 1 nível)
      const directList = users.filter(
        (p) =>
          p.referred_by === userRow.id ||
          (userRow.referral_code && p.referred_by === userRow.referral_code)
      );
      setDirectReferrals(directList);

      // 3. Pedidos e Comissões
      const [ordersRes, commByUserRes] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .eq('user_id', userRow.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('commissions')
          .select('*')
          .or(`user_id.eq.${userRow.id},beneficiary_id.eq.${userRow.id}`)
          .order('created_at', { ascending: false }),
      ]);

      if (!ordersRes.error && Array.isArray(ordersRes.data)) {
        setUserOrders(ordersRes.data as Order[]);
      }

      if (!commByUserRes.error && Array.isArray(commByUserRes.data)) {
        setUserCommissions(commByUserRes.data as AdminCommissionRow[]);
      } else {
        // Fallback caso a coluna seja apenas user_id ou beneficiary_id
        const { data: fallbackComm } = await supabase
          .from('commissions')
          .select('*')
          .eq('user_id', userRow.id)
          .order('created_at', { ascending: false });
        if (Array.isArray(fallbackComm)) {
          setUserCommissions(fallbackComm as AdminCommissionRow[]);
        }
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleAccountStatus = async (userRow: Profile) => {
    if (!supabase) return;
    const current = (userRow.account_status || 'ativo').toLowerCase();
    const nextStatus = current === 'suspenso' ? 'ativo' : 'suspenso';
    setSavingUserAction(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ account_status: nextStatus })
        .eq('id', userRow.id);
      if (error) {
        toast.error(error.message || 'Erro ao atualizar status da conta.');
        return;
      }
      toast.success(
        nextStatus === 'suspenso' ? 'Conta suspensa.' : 'Conta reativada.'
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userRow.id ? { ...u, account_status: nextStatus } : u
        )
      );
      setSelectedUser((prev) =>
        prev && prev.id === userRow.id
          ? { ...prev, account_status: nextStatus }
          : prev
      );
    } finally {
      setSavingUserAction(false);
    }
  };

  const handleChangeRole = async (userRow: Profile, newRole: UserRole) => {
    if (!supabase) return;
    setSavingUserAction(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userRow.id);
      if (error) {
        toast.error(error.message || 'Erro ao alterar papel do usuário.');
        return;
      }
      toast.success(`Papel atualizado para ${newRole}.`);
      setUsers((prev) =>
        prev.map((u) => (u.id === userRow.id ? { ...u, role: newRole } : u))
      );
      setSelectedUser((prev) =>
        prev && prev.id === userRow.id ? { ...prev, role: newRole } : prev
      );
    } finally {
      setSavingUserAction(false);
    }
  };

  const columns = useMemo<ColumnDef<Profile, unknown>[]>(
    () => [
      {
        accessorKey: 'full_name',
        header: 'Nome',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#163A2B]">{row.original.full_name || '—'}</p>
            <p className="text-[11px] text-[#163A2B]/60">{row.original.email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'role',
        header: 'Papel',
        cell: ({ row }) => <span className="capitalize">{row.original.role || 'avulso'}</span>,
      },
      {
        accessorKey: 'professional_status',
        header: 'Status profissional',
        cell: ({ row }) => {
          const st = row.original.professional_status || 'nao_solicitado';
          const tone =
            st === 'aprovado'
              ? 'success'
              : st === 'pendente'
              ? 'warning'
              : st === 'recusado'
              ? 'danger'
              : 'neutral';
          return <StatusText label={st.replace('_', ' ')} tone={tone} />;
        },
      },
      {
        accessorKey: 'account_status',
        header: 'Conta',
        cell: ({ row }) => {
          const st = (row.original.account_status || 'ativo').toLowerCase();
          return (
            <StatusText
              label={st === 'suspenso' ? 'Suspensa' : 'Ativa'}
              tone={st === 'suspenso' ? 'danger' : 'success'}
            />
          );
        },
      },
      {
        accessorKey: 'referral_code',
        header: 'Código',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.referral_code || '—'}</span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Cadastro',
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
            onClick={(e) => {
              e.stopPropagation();
              void openUserDetail(row.original);
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            Detalhes
          </Button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [users]
  );

  return (
    <div className="space-y-4">
      <DataTable
        data={filteredUsers}
        columns={columns}
        csvFilename="usuarios_hayye"
        loading={loading}
        onRowClick={(u) => void openUserDetail(u)}
        toolbarExtra={
          <>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#163A2B]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nome, e-mail ou código..."
                className="pl-8"
              />
            </div>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Papel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os papéis</SelectItem>
                <SelectItem value="profissional">Profissional</SelectItem>
                <SelectItem value="indicado">Indicado</SelectItem>
                <SelectItem value="avulso">Avulso</SelectItem>
              </SelectContent>
            </Select>

            <Select value={profStatusFilter} onValueChange={setProfStatusFilter}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="Status prof." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Profissional: todos</SelectItem>
                <SelectItem value="nao_solicitado">Não solicitado</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="aprovado">Aprovado</SelectItem>
                <SelectItem value="recusado">Recusado</SelectItem>
              </SelectContent>
            </Select>

            <Select value={accountStatusFilter} onValueChange={setAccountStatusFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Conta" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Conta: todas</SelectItem>
                <SelectItem value="ativo">Ativa</SelectItem>
                <SelectItem value="suspenso">Suspensa</SelectItem>
              </SelectContent>
            </Select>

            <Button type="button" variant="outline" size="sm" onClick={() => void loadUsers()}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </>
        }
      />

      {/* Modal Detalhes do Usuário */}
      <Dialog open={Boolean(selectedUser)} onOpenChange={(o) => !o && setSelectedUser(null)}>
        <DialogContent className="max-w-3xl">
          {selectedUser && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedUser.full_name || selectedUser.email}</DialogTitle>
                <DialogDescription>
                  {selectedUser.email} · Cadastro em {formatDateTimeBR(selectedUser.created_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                {/* Controles de conta e papel */}
                <div className="rounded-lg border border-[#163A2B]/10 bg-[#FBF8F2] p-4 flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <Label>Papel na plataforma</Label>
                    <Select
                      value={selectedUser.role}
                      disabled={savingUserAction}
                      onValueChange={(val) =>
                        void handleChangeRole(selectedUser, val as UserRole)
                      }
                    >
                      <SelectTrigger className="w-[180px] bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="avulso">Avulso</SelectItem>
                        <SelectItem value="indicado">Indicado</SelectItem>
                        <SelectItem value="profissional">Profissional</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    type="button"
                    variant={
                      (selectedUser.account_status || 'ativo').toLowerCase() === 'suspenso'
                        ? 'default'
                        : 'destructive'
                    }
                    disabled={savingUserAction}
                    onClick={() => void handleToggleAccountStatus(selectedUser)}
                  >
                    {(selectedUser.account_status || 'ativo').toLowerCase() === 'suspenso' ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Reativar conta
                      </>
                    ) : (
                      <>
                        <ShieldOff className="w-4 h-4" />
                        Suspender conta
                      </>
                    )}
                  </Button>
                </div>

                {/* Dados cadastrais + Indicador direto (1 nível) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-lg border border-[#163A2B]/10 p-3.5 space-y-1.5">
                    <p className="font-semibold text-[#163A2B] mb-2">Dados cadastrais</p>
                    <p>Telefone: {selectedUser.phone || '—'}</p>
                    <p>Cidade/País: {[selectedUser.city, selectedUser.country].filter(Boolean).join(', ') || '—'}</p>
                    <p>Código de indicação: <span className="font-mono">{selectedUser.referral_code || '—'}</span></p>
                    <p>Status profissional: {selectedUser.professional_status || 'nao_solicitado'}</p>
                  </div>

                  <div className="rounded-lg border border-[#163A2B]/10 p-3.5 space-y-1.5">
                    <p className="font-semibold text-[#163A2B] mb-2">Indicador direto (1º nível)</p>
                    {directReferrer ? (
                      <>
                        <p className="font-medium">{directReferrer.full_name}</p>
                        <p className="text-[#163A2B]/65">{directReferrer.email}</p>
                        <p className="font-mono text-[11px]">Código: {directReferrer.referral_code || '—'}</p>
                      </>
                    ) : (
                      <p className="text-[#163A2B]/60">
                        {selectedUser.referred_by
                          ? `Referência: ${selectedUser.referred_by}`
                          : 'Sem indicador direto.'}
                      </p>
                    )}
                  </div>
                </div>

                {detailLoading ? (
                  <div className="flex items-center gap-2 text-xs text-[#163A2B]/65 py-4">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Carregando vínculos, pedidos e comissões...
                  </div>
                ) : (
                  <div className="space-y-4 text-xs">
                    {/* Indicados diretos */}
                    <div>
                      <h4 className="font-semibold text-[#163A2B] mb-1.5">
                        Indicados diretos ({directReferrals.length})
                      </h4>
                      {directReferrals.length === 0 ? (
                        <p className="text-[#163A2B]/60">Nenhum indicado direto encontrado.</p>
                      ) : (
                        <div className="border border-[#163A2B]/10 rounded-lg divide-y divide-[#163A2B]/8 max-h-40 overflow-y-auto">
                          {directReferrals.map((r) => (
                            <div key={r.id} className="px-3 py-2 flex items-center justify-between">
                              <span>{r.full_name || r.email}</span>
                              <span className="text-[#163A2B]/60 tabular-nums">
                                {formatDateBR(r.created_at)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pedidos */}
                    <div>
                      <h4 className="font-semibold text-[#163A2B] mb-1.5">
                        Pedidos ({userOrders.length})
                      </h4>
                      {userOrders.length === 0 ? (
                        <p className="text-[#163A2B]/60">Nenhum pedido registrado.</p>
                      ) : (
                        <div className="border border-[#163A2B]/10 rounded-lg divide-y divide-[#163A2B]/8 max-h-40 overflow-y-auto">
                          {userOrders.map((o) => (
                            <div key={o.id} className="px-3 py-2 flex items-center justify-between gap-2">
                              <span className="font-mono">#{o.number || o.id.slice(0, 8)}</span>
                              <span className="capitalize">{o.status}</span>
                              <span className="font-semibold tabular-nums">{formatBRL(o.total)}</span>
                              <span className="text-[#163A2B]/60 tabular-nums">{formatDateBR(o.created_at)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Comissões */}
                    <div>
                      <h4 className="font-semibold text-[#163A2B] mb-1.5">
                        Comissões ({userCommissions.length})
                      </h4>
                      {userCommissions.length === 0 ? (
                        <p className="text-[#163A2B]/60">Nenhuma comissão registrada.</p>
                      ) : (
                        <div className="border border-[#163A2B]/10 rounded-lg divide-y divide-[#163A2B]/8 max-h-40 overflow-y-auto">
                          {userCommissions.map((c, idx) => (
                            <div key={c.id || idx} className="px-3 py-2 flex items-center justify-between gap-2">
                              <span className="capitalize">{c.status}</span>
                              <span className="tabular-nums">{c.percent}%</span>
                              <span className="font-semibold tabular-nums">{formatBRL(c.amount)}</span>
                              <span className="text-[#163A2B]/60 tabular-nums">{formatDateBR(c.created_at)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
