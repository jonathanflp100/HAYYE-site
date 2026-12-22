import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Package,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  formatBRL,
  formatDateBR,
  formatDateTimeBR,
  ORDER_STATUS_META,
} from '../lib/format';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type { Order, OrderStatus } from '../types';
import { AppShell } from '../components/AppShell';
import { ListSkeleton } from '../components/Skeletons';

export const OrdersPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(
          `
          id,
          number,
          user_id,
          status,
          subtotal,
          discount,
          shipping,
          total,
          price_tier,
          address,
          tracking_code,
          created_at,
          order_items (
            id,
            order_id,
            product_name,
            qty,
            unit_price,
            line_total
          ),
          order_status_history (
            id,
            order_id,
            from_status,
            to_status,
            changed_at
          )
        `
        )
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        setErrorMsg('Não foi possível carregar seus pedidos.');
        setOrders([]);
      } else {
        const list = Array.isArray(data) ? (data as Order[]) : [];
        setOrders(list);
        if (list.length > 0 && !expandedId) {
          setExpandedId(list[0].id);
        }
      }
    } catch {
      setErrorMsg('Falha de conexão ao buscar seus pedidos.');
    } finally {
      setLoading(false);
    }
  }, [user, expandedId]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCopyTracking = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Código de rastreio copiado!', 'success');
    } catch {
      showToast('Não foi possível copiar o código.', 'error');
    }
  };

  return (
    <AppShell title="Meus pedidos" showBack>
      <div className="px-4 pt-4 pb-8 space-y-4">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-[24px] bg-[#F6EFE3] p-8 text-center space-y-3 mt-4">
            <div className="w-14 h-14 rounded-full bg-[#163A2B]/8 flex items-center justify-center mx-auto">
              <ClipboardList className="w-7 h-7 text-[#163A2B]/60" strokeWidth={1.6} />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Nenhum pedido ainda
            </h2>
            <p className="text-xs text-[#163A2B]/70 max-w-[260px] mx-auto leading-relaxed">
              Quando você realizar sua primeira compra na HAYYE, todo o histórico e rastreio aparecerão aqui.
            </p>
            <Link
              to="/loja"
              className="mt-2 inline-flex items-center justify-center px-6 h-11 rounded-[16px] bg-[#163A2B] text-[#FBF8F2] text-sm font-medium"
            >
              Explorar suplementos
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {orders.map((order) => {
              const isExpanded = expandedId === order.id;
              const statusMeta =
                ORDER_STATUS_META[order.status as OrderStatus] ||
                ORDER_STATUS_META.pagamento_pendente;
              const displayNumber = order.number
                ? `#${order.number}`
                : `#${order.id.slice(0, 8).toUpperCase()}`;
              const history = [...(order.order_status_history || [])].sort(
                (a, b) =>
                  new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime()
              );

              return (
                <article
                  key={order.id}
                  className="rounded-[20px] bg-[#F6EFE3] overflow-hidden shadow-[0_6px_20px_rgba(22,58,43,0.06)]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    aria-expanded={isExpanded}
                    className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-[#EFE4D1]/60 transition-colors"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-[#163A2B]">
                          Pedido {displayNumber}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[10px] text-[11px] font-medium ${statusMeta.bgClass} ${statusMeta.textClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                          {statusMeta.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#163A2B]/70">
                        <span>{formatDateBR(order.created_at)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#163A2B] tabular-nums">
                          {formatBRL(order.total)}
                        </span>
                      </div>
                    </div>

                    <div className="w-8 h-8 rounded-full bg-[#FBF8F2] flex items-center justify-center text-[#163A2B] shrink-0">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-[#163A2B]/10 space-y-4">
                      {order.tracking_code && (
                        <div className="rounded-[14px] bg-[#FBF8F2] p-3 flex items-center justify-between gap-3 border border-[#C9A35A]/30">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Truck className="w-4 h-4 text-[#24533F] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-wider text-[#163A2B]/60 font-medium">
                                Código de rastreio
                              </p>
                              <p className="text-xs font-mono font-semibold text-[#163A2B] truncate">
                                {order.tracking_code}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyTracking(order.tracking_code || '')}
                            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-[10px] bg-[#163A2B] text-[#FBF8F2] text-[11px] font-medium shrink-0"
                          >
                            <Copy className="w-3 h-3" />
                            Copiar
                          </button>
                        </div>
                      )}

                      {order.order_items && order.order_items.length > 0 && (
                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-[#163A2B] flex items-center gap-1.5">
                            <Package className="w-3.5 h-3.5 text-[#24533F]" />
                            Itens do pedido
                          </h3>
                          <div className="rounded-[14px] bg-[#FBF8F2] p-3 space-y-2">
                            {order.order_items.map((item, idx) => (
                              <div
                                key={item.id || `${item.product_name}-${idx}`}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="text-[#163A2B]/85">
                                  {item.qty}x {item.product_name}
                                </span>
                                <span className="font-semibold text-[#163A2B] tabular-nums shrink-0">
                                  {formatBRL(item.line_total)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="rounded-[14px] bg-[#FBF8F2] p-3 space-y-1.5 text-xs">
                        <div className="flex justify-between text-[#163A2B]/70">
                          <span>Subtotal</span>
                          <span className="tabular-nums">{formatBRL(order.subtotal)}</span>
                        </div>
                        {order.discount > 0 && (
                          <div className="flex justify-between text-[#24533F]">
                            <span>Desconto</span>
                            <span className="tabular-nums">-{formatBRL(order.discount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-[#163A2B]/70">
                          <span>Frete</span>
                          <span className="tabular-nums">
                            {order.shipping > 0 ? formatBRL(order.shipping) : 'Grátis / A calcular'}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-sm text-[#163A2B] pt-1.5 border-t border-[#163A2B]/10">
                          <span>Total</span>
                          <span className="tabular-nums">{formatBRL(order.total)}</span>
                        </div>
                      </div>

                      {order.address && (
                        <div className="text-xs text-[#163A2B]/70 leading-relaxed">
                          <span className="font-semibold text-[#163A2B]">Entrega: </span>
                          {order.address.street}, {order.address.number}
                          {order.address.complement ? ` — ${order.address.complement}` : ''} ·{' '}
                          {order.address.district}, {order.address.city}/{order.address.state} · CEP{' '}
                          {order.address.cep}
                        </div>
                      )}

                      {history.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <h3 className="text-xs font-semibold text-[#163A2B]">
                            Linha do tempo
                          </h3>
                          <ol className="space-y-2.5 pl-2 border-l-2 border-[#C9A35A]/50 ml-1">
                            {history.map((entry, idx) => {
                              const meta =
                                ORDER_STATUS_META[entry.to_status as OrderStatus] ||
                                ORDER_STATUS_META.pagamento_pendente;
                              return (
                                <li key={entry.id || `${entry.changed_at}-${idx}`} className="pl-3 relative">
                                  <span className="w-2.5 h-2.5 rounded-full bg-[#C9A35A] border-2 border-[#F6EFE3] absolute -left-[7px] top-1" />
                                  <p className="text-xs font-semibold text-[#163A2B]">
                                    {meta.label}
                                  </p>
                                  <p className="text-[11px] text-[#163A2B]/60">
                                    {formatDateTimeBR(entry.changed_at)}
                                  </p>
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
