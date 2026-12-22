import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowRight,
  Coins,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatBRL, formatDateBR } from '../../lib/format';
import { daysAgoInputValue, toDateInputValue } from '../../lib/adminHelpers';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Skeleton } from '../../components/ui/skeleton';
import { DataTable } from '../../components/admin/DataTable';

interface SalesByDayPoint {
  day: string;
  revenue: number;
}

interface TopProductRow {
  name: string;
  qty: number;
}

interface DashboardPayload {
  users_total: number;
  new_users: number;
  orders_paid: number;
  revenue: number;
  avg_ticket: number;
  commissions_pending: number;
  commissions_available: number;
  pending_professionals: number;
  pending_testimonials: number;
  low_stock: number | Array<{ id?: string; name?: string; stock?: number }>;
  sales_by_day: SalesByDayPoint[];
  top_products: TopProductRow[];
}

const DEFAULT_DATA: DashboardPayload = {
  users_total: 0,
  new_users: 0,
  orders_paid: 0,
  revenue: 0,
  avg_ticket: 0,
  commissions_pending: 0,
  commissions_available: 0,
  pending_professionals: 0,
  pending_testimonials: 0,
  low_stock: 0,
  sales_by_day: [],
  top_products: [],
};

export const DashboardPage: React.FC = () => {
  const [fromDate, setFromDate] = useState(() => daysAgoInputValue(30));
  const [toDate, setToDate] = useState(() => toDateInputValue(new Date()));
  const [data, setData] = useState<DashboardPayload>(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: rpcData, error } = await supabase.rpc('admin_dashboard', {
        p_from: fromDate,
        p_to: toDate,
      });

      if (error) {
        toast.error(error.message || 'Não foi possível carregar o dashboard.');
        return;
      }

      const raw = (Array.isArray(rpcData) ? rpcData[0] : rpcData) as Partial<DashboardPayload> | null;
      if (raw) {
        setData({
          users_total: Number(raw.users_total) || 0,
          new_users: Number(raw.new_users) || 0,
          orders_paid: Number(raw.orders_paid) || 0,
          revenue: Number(raw.revenue) || 0,
          avg_ticket: Number(raw.avg_ticket) || 0,
          commissions_pending: Number(raw.commissions_pending) || 0,
          commissions_available: Number(raw.commissions_available) || 0,
          pending_professionals: Number(raw.pending_professionals) || 0,
          pending_testimonials: Number(raw.pending_testimonials) || 0,
          low_stock: Array.isArray(raw.low_stock)
            ? raw.low_stock
            : Number(raw.low_stock) || 0,
          sales_by_day: Array.isArray(raw.sales_by_day)
            ? raw.sales_by_day.map((p) => ({
                day: String(p.day || ''),
                revenue: Number(p.revenue) || 0,
              }))
            : [],
          top_products: Array.isArray(raw.top_products)
            ? raw.top_products.map((t) => ({
                name: String(t.name || 'Produto'),
                qty: Number(t.qty) || 0,
              }))
            : [],
        });
      }
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const lowStockCount = Array.isArray(data.low_stock)
    ? data.low_stock.length
    : Number(data.low_stock) || 0;

  const topProductsColumns = useMemo<ColumnDef<TopProductRow, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Produto',
        cell: ({ row }) => (
          <span className="font-medium text-[#163A2B]">{row.original.name}</span>
        ),
      },
      {
        accessorKey: 'qty',
        header: 'Quantidade vendida',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums font-semibold">
            {row.original.qty}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Filtro de período */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="dash-from">Data inicial</Label>
              <Input
                id="dash-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-[160px]"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-to">Data final</Label>
              <Input
                id="dash-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-[160px]"
              />
            </div>
            <Button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loading}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
          <p className="text-xs text-[#163A2B]/65">
            Período analisado: {formatDateBR(fromDate)} a {formatDateBR(toDate)}
          </p>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-sans font-medium text-[#163A2B]/65 flex items-center justify-between">
                  Faturamento no período
                  <TrendingUp className="w-4 h-4 text-[#C9A35A]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums text-[#163A2B]">
                  {formatBRL(data.revenue)}
                </div>
                <p className="text-xs text-[#163A2B]/60 mt-1 tabular-nums">
                  Ticket médio: {formatBRL(data.avg_ticket)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-sans font-medium text-[#163A2B]/65 flex items-center justify-between">
                  Pedidos pagos
                  <ShoppingBag className="w-4 h-4 text-[#24533F]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums text-[#163A2B]">
                  {data.orders_paid}
                </div>
                <Link
                  to="/pedidos"
                  className="inline-flex items-center gap-1 text-xs text-[#24533F] hover:underline mt-1"
                >
                  Ver pedidos <ArrowRight className="w-3 h-3" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-sans font-medium text-[#163A2B]/65 flex items-center justify-between">
                  Usuários cadastrados
                  <Users className="w-4 h-4 text-[#24533F]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums text-[#163A2B]">
                  {data.users_total}
                </div>
                <p className="text-xs text-[#163A2B]/60 mt-1 tabular-nums">
                  +{data.new_users} novos no período
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-sans font-medium text-[#163A2B]/65 flex items-center justify-between">
                  Comissões (Pendente / Disponível)
                  <Coins className="w-4 h-4 text-[#C9A35A]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold tabular-nums text-[#163A2B]">
                  {formatBRL(data.commissions_available)}
                  <span className="text-xs font-normal text-[#163A2B]/60"> disponíveis</span>
                </div>
                <p className="text-xs text-[#163A2B]/60 mt-1 tabular-nums">
                  Pendentes: {formatBRL(data.commissions_pending)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Operational alerts row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#163A2B]/65">Profissionais pendentes</p>
                  <p className="text-xl font-bold tabular-nums">{data.pending_professionals}</p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/profissionais">Analisar</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#163A2B]/65">Histórias aguardando moderação</p>
                  <p className="text-xl font-bold tabular-nums">{data.pending_testimonials}</p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/historias">Moderar</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle
                    className={`w-4 h-4 ${
                      lowStockCount > 0 ? 'text-amber-600' : 'text-[#163A2B]/35'
                    }`}
                  />
                  <div>
                    <p className="text-xs text-[#163A2B]/65">Produtos com estoque baixo</p>
                    <p className="text-xl font-bold tabular-nums">{lowStockCount}</p>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/produtos">
                    <Package className="w-3.5 h-3.5" />
                    Estoque
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Gráfico de vendas por dia + Tabela Top Produtos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Vendas por dia (R$)</CardTitle>
          </CardHeader>
          <CardContent className="h-[320px]">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : data.sales_by_day.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#163A2B]/60">
                Sem vendas registradas no período selecionado.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.sales_by_day} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD0" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: '#163A2B' }}
                    tickFormatter={(v) => formatDateBR(String(v)).slice(0, 5)}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#163A2B' }}
                    tickFormatter={(v) => `R$ ${v}`}
                    width={72}
                  />
                  <Tooltip
                    formatter={(val) => [formatBRL(Number(val)), 'Faturamento']}
                    labelFormatter={(lbl) => `Dia ${formatDateBR(String(lbl))}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#163A2B"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#C9A35A', stroke: '#163A2B' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Produtos mais vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={data.top_products}
              columns={topProductsColumns}
              csvFilename={`top_produtos_${fromDate}_${toDate}`}
              loading={loading}
              initialPageSize={10}
              emptyTitle="Sem itens vendidos"
              emptyDescription="Os produtos com pedidos pagos aparecerão aqui."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
