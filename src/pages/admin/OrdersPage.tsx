import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Loader2, RefreshCw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import {
  formatBRL,
  formatDateBR,
  formatDateTimeBR,
  ORDER_STATUS_META,
} from '../../lib/format';
import type { Order, OrderStatus, Profile } from '../../types';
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
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { MoneyConfirmDialog } from '../../components/admin/MoneyConfirmDialog';
import { StatusText } from '../../components/admin/StatusText';

interface AdminOrderRow extends Order {
  customer_name?: string;
  customer_email?: string;
  payment_method?: string | null;
  payment_status?: string | null;
}

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'pagamento_pendente',
  'pago',
  'em_separacao',
  'enviado',
  'entregue',
  'cancelado',
  'devolvido',
];

const MONEY_SENSITIVE_STATUSES: OrderStatus[] = ['pago', 'cancelado', 'devolvido'];

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(null);
  const [trackingCode, setTrackingCode] = useState('');
  const [savingTracking, setSavingTracking] = useState(false);

  const [nextStatus, setNextStatus] = useState<OrderStatus>('pago');
  const [statusNote, setStatusNote] = useState('');
  const [changingStatus, setChangingStatus] = useState(false);
  const [confirmMoneyOpen, setConfirmMoneyOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ordersRes, profsRes] = await Promise.all([
        supabase
          .from('orders')
          .select(
            `
            *,
            order_items (*),
            order_status_history (*)
          `
          )
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, email'),
      ]);

      if (ordersRes.error) {
        toast.error(ordersRes.error.message || 'Erro ao carregar pedidos.');
        return;
      }

      const profMap = new Map<string, Pick<Profile, 'id' | 'full_name' | 'email'>>();
      if (Array.isArray(profsRes.data)) {
        profsRes.data.forEach((p) => {
          const item = p as Pick<Profile, 'id' | 'full_name' | 'email'>;
          profMap.set(item.id, item);
        });
      }

      const list = (Array.isArray(ordersRes.data) ? ordersRes.data : []).map((o) => {
        const order = o as AdminOrderRow;
        const prof = profMap.get(order.user_id);
        return {
          ...order,
          customer_name: prof?.full_name || 'Cliente',
          customer_email: prof?.email || '',
        };
      });

      setOrders(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'todos' && o.status !== statusFilter) return false;
      const day = o.created_at ? o.created_at.slice(0, 10) : '';
      if (fromDate && day && day < fromDate) return false;
      if (toDate && day && day > toDate) return false;
      return true;
    });
  }, [orders, statusFilter, fromDate, toDate]);

  const openOrderDetail = (order: AdminOrderRow) => {
    setSelectedOrder(order);
    setTrackingCode(order.tracking_code || '');
    setNextStatus(order.status);
    setStatusNote('');
  };

  const handleSaveTracking = async () => {
    if (!supabase || !selectedOrder) return;
    setSavingTracking(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ tracking_code: trackingCode.trim() || null })
        .eq('id', selectedOrder.id);

      if (error) {
        toast.error(error.message || 'Erro ao salvar código de rastreio.');
        return;
      }

      toast.success('Código de rastreio atualizado!');
      setSelectedOrder((prev) =>
        prev ? { ...prev, tracking_code: trackingCode.trim() || null } : prev
      );
      await loadOrders();
    } finally {
      setSavingTracking(false);
    }
  };

  const executeStatusChange = async () => {
    if (!supabase || !selectedOrder) return;
    setChangingStatus(true);
    try {
      const { error } = await supabase.rpc('admin_set_order_status', {
        p_order_id: selectedOrder.id,
        p_status: nextStatus,
        p_note: statusNote.trim() || null,
      });

      if (error) {
        toast.error(error.message || 'Não foi possível alterar o status do pedido.');
        return;
      }

      toast.success('Status do pedido atualizado via RPC!');
      setConfirmMoneyOpen(false);
      setStatusNote('');
      setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      await loadOrders();
    } finally {
      setChangingStatus(false);
    }
  };

  const handleTriggerStatusChange = () => {
    if (!selectedOrder) return;
    if (nextStatus === selectedOrder.status) {
      toast.info('Selecione um status diferente do atual.');
      return;
    }
    if (MONEY_SENSITIVE_STATUSES.includes(nextStatus)) {
      setConfirmMoneyOpen(true);
      return;
    }
    void executeStatusChange();
  };

  const columns = useMemo<ColumnDef<AdminOrderRow, unknown>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'Pedido',
        cell: ({ row }) => (
          <span className="font-mono font-semibold">
            #{row.original.number || row.original.id.slice(0, 8)}
          </span>
        ),
      },
      {
        accessorKey: 'customer_name',
        header: 'Cliente',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#163A2B]">{row.original.customer_name}</p>
            <p className="text-[11px] text-[#163A2B]/60">{row.original.customer_email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const meta = ORDER_STATUS_META[row.original.status];
          const tone =
            row.original.status === 'pago' || row.original.status === 'entregue'
              ? 'success'
              : row.original.status === 'cancelado' || row.original.status === 'devolvido'
              ? 'danger'
              : row.original.status === 'pagamento_pendente'
              ? 'warning'
              : 'neutral';
          return <StatusText label={meta?.label || row.original.status} tone={tone} />;
        },
      },
      {
        accessorKey: 'total',
        header: 'Total',
        cell: ({ row }) => (
          <span className="tabular-nums font-semibold">{formatBRL(row.original.total)}</span>
        ),
      },
      {
        accessorKey: 'tracking_code',
        header: 'Rastreio',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.tracking_code || '—'}</span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Data',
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
              openOrderDetail(row.original);
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            Gerenciar
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <DataTable
        data={filteredOrders}
        columns={columns}
        csvFilename="pedidos_hayye"
        loading={loading}
        onRowClick={openOrderDetail}
        toolbarExtra={
          <>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[190px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                {ALL_ORDER_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {ORDER_STATUS_META[st]?.label || st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-[150px]"
              aria-label="Data inicial"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-[150px]"
              aria-label="Data final"
            />

            <Button type="button" variant="outline" size="sm" onClick={() => void loadOrders()}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </>
        }
      />

      <Dialog open={Boolean(selectedOrder)} onOpenChange={(o) => !o && setSelectedOrder(null)}>
        <DialogContent className="max-w-3xl">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle>
                  Pedido #{selectedOrder.number || selectedOrder.id.slice(0, 8)}
                </DialogTitle>
                <DialogDescription>
                  {selectedOrder.customer_name} ({selectedOrder.customer_email}) ·{' '}
                  {formatDateTimeBR(selectedOrder.created_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 text-xs">
                {/* Alteração de status via RPC */}
                <div className="rounded-lg border border-[#163A2B]/15 bg-[#FBF8F2] p-4 space-y-3">
                  <p className="font-semibold text-[#163A2B]">
                    Alterar status (via RPC admin_set_order_status)
                  </p>
                  <p className="text-[11px] text-[#163A2B]/65">
                    Ao marcar como <strong>Pago</strong>, o banco gera a comissão automaticamente.
                    Ao marcar como <strong>Cancelado</strong> ou <strong>Devolvido</strong>, o banco estorna.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Novo status</Label>
                      <Select
                        value={nextStatus}
                        onValueChange={(v) => setNextStatus(v as OrderStatus)}
                      >
                        <SelectTrigger className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_ORDER_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {ORDER_STATUS_META[st]?.label || st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="order-status-note">Observação (opcional)</Label>
                      <Textarea
                        id="order-status-note"
                        rows={1}
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="Motivo ou referência..."
                        className="min-h-[36px] bg-white"
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleTriggerStatusChange}
                    disabled={changingStatus}
                  >
                    {changingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Aplicar status
                  </Button>
                </div>

                {/* Código de rastreio */}
                <div className="rounded-lg border border-[#163A2B]/10 p-4 flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <Label htmlFor="order-tracking">Código de rastreio</Label>
                    <Input
                      id="order-tracking"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="Ex.: BR123456789XX"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={savingTracking}
                    onClick={() => void handleSaveTracking()}
                  >
                    {savingTracking ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    Salvar rastreio
                  </Button>
                </div>

                {/* Itens do pedido */}
                <div className="rounded-lg border border-[#163A2B]/10 p-4 space-y-2">
                  <p className="font-semibold text-[#163A2B]">Itens do pedido</p>
                  {selectedOrder.order_items && selectedOrder.order_items.length > 0 ? (
                    <div className="divide-y divide-[#163A2B]/8">
                      {selectedOrder.order_items.map((item, idx) => (
                        <div key={item.id || idx} className="py-2 flex items-center justify-between">
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            <p className="text-[#163A2B]/60 tabular-nums">
                              {item.qty} × {formatBRL(item.unit_price)}
                            </p>
                          </div>
                          <span className="font-semibold tabular-nums">
                            {formatBRL(item.line_total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#163A2B]/60">Nenhum item detalhado retornado.</p>
                  )}

                  <div className="pt-2 border-t border-[#163A2B]/10 flex flex-wrap justify-between gap-2 tabular-nums">
                    <span>Subtotal: {formatBRL(selectedOrder.subtotal)}</span>
                    <span>Desconto: {formatBRL(selectedOrder.discount)}</span>
                    <span>Frete: {formatBRL(selectedOrder.shipping)}</span>
                    <span className="font-bold text-sm">Total: {formatBRL(selectedOrder.total)}</span>
                  </div>
                </div>

                {/* Endereço e Pagamento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#163A2B]/10 p-4 space-y-1">
                    <p className="font-semibold text-[#163A2B] mb-1">Endereço de entrega</p>
                    {selectedOrder.address ? (
                      <>
                        <p>
                          {selectedOrder.address.street}, {selectedOrder.address.number}{' '}
                          {selectedOrder.address.complement}
                        </p>
                        <p>
                          {selectedOrder.address.district} · {selectedOrder.address.city}/
                          {selectedOrder.address.state}
                        </p>
                        <p className="font-mono">CEP: {selectedOrder.address.cep}</p>
                      </>
                    ) : (
                      <p className="text-[#163A2B]/60">Endereço não informado.</p>
                    )}
                  </div>

                  <div className="rounded-lg border border-[#163A2B]/10 p-4 space-y-1">
                    <p className="font-semibold text-[#163A2B] mb-1">Pagamento & Tabela</p>
                    <p>Tabela de preço: {selectedOrder.price_tier || 'público'}</p>
                    <p>Método: {selectedOrder.payment_method || 'Mercado Pago / Checkout'}</p>
                    <p>Status pagamento: {selectedOrder.payment_status || selectedOrder.status}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <MoneyConfirmDialog
        open={confirmMoneyOpen}
        onOpenChange={setConfirmMoneyOpen}
        title="Confirmar alteração financeira de pedido"
        description={`Alterar o pedido #${
          selectedOrder?.number || selectedOrder?.id.slice(0, 8)
        } para "${ORDER_STATUS_META[nextStatus]?.label || nextStatus}" irá ${
          nextStatus === 'pago'
            ? 'gerar automaticamente as comissões aplicáveis no banco.'
            : 'estornar as comissões vinculadas a este pedido.'
        } Deseja continuar?`}
        destructive={nextStatus !== 'pago'}
        loading={changingStatus}
        onConfirm={executeStatusChange}
      />
    </div>
  );
};
