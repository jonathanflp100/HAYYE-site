import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { getProductImageUrl, supabase } from '../lib/supabase';
import { formatBRL } from '../lib/format';
import { useCart } from '../hooks/useCart';
import type { CatalogProduct } from '../types';
import { AppShell } from '../components/AppShell';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ListSkeleton } from '../components/Skeletons';

const COUPON_STORAGE_KEY = 'hayye_cart_coupon';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, updateQty, removeItem } = useCart();

  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [coupon, setCoupon] = useState(() => {
    try {
      return sessionStorage.getItem(COUPON_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const loadProducts = useCallback(async () => {
    if (!supabase || items.length === 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_catalog', {
        p_category: null,
        p_search: null,
      });

      if (!error && Array.isArray(data)) {
        setCatalog(data as CatalogProduct[]);
      }
    } finally {
      setLoading(false);
    }
  }, [items.length]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleCouponChange = (value: string) => {
    const upper = value.toUpperCase();
    setCoupon(upper);
    try {
      if (upper.trim()) {
        sessionStorage.setItem(COUPON_STORAGE_KEY, upper.trim());
      } else {
        sessionStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const productMap = useMemo(() => {
    const map = new Map<string, CatalogProduct>();
    catalog.forEach((p) => map.set(p.id, p));
    return map;
  }, [catalog]);

  const cartLines = useMemo(
    () =>
      items
        .map((item) => ({
          item,
          product: productMap.get(item.product_id),
        }))
        .filter((entry): entry is { item: { product_id: string; qty: number }; product: CatalogProduct } =>
          Boolean(entry.product)
        ),
    [items, productMap]
  );

  const visualSubtotal = useMemo(
    () =>
      cartLines.reduce(
        (acc, line) => acc + line.product.effective_price * line.item.qty,
        0
      ),
    [cartLines]
  );

  return (
    <AppShell title="Carrinho" showBack>
      <div className="px-4 pt-4 pb-8 space-y-5">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : items.length === 0 || cartLines.length === 0 ? (
          <div className="rounded-[24px] bg-[#F6EFE3] p-8 text-center space-y-3 mt-4">
            <div className="w-14 h-14 rounded-full bg-[#163A2B]/8 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-7 h-7 text-[#163A2B]/60" strokeWidth={1.6} />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Seu carrinho está vazio
            </h2>
            <p className="text-xs text-[#163A2B]/70 max-w-[260px] mx-auto leading-relaxed">
              Explore os suplementos HAYYE para iniciar ou manter seu cuidado diário.
            </p>
            <Link
              to="/loja"
              className="mt-2 inline-flex items-center justify-center gap-2 px-6 h-11 rounded-[16px] bg-[#163A2B] text-[#FBF8F2] text-sm font-medium hover:bg-[#24533F] transition-colors"
            >
              Ir para a loja
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {cartLines.map(({ item, product }) => {
                const imgUrl = getProductImageUrl(product.images?.[0]);
                return (
                  <div
                    key={item.product_id}
                    className="rounded-[20px] bg-[#F6EFE3] p-3.5 flex gap-3.5 items-center shadow-[0_4px_16px_rgba(22,58,43,0.05)]"
                  >
                    <Link
                      to={`/produto/${product.slug}`}
                      className="w-20 h-20 rounded-[14px] overflow-hidden bg-[#EFE4D1] shrink-0"
                    >
                      <ImageWithFallback
                        src={imgUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/produto/${product.slug}`}
                          className="font-display text-lg font-semibold text-[#163A2B] leading-snug line-clamp-2"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.product_id)}
                          aria-label={`Remover ${product.name}`}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#163A2B]/50 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-0.5 flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#163A2B] tabular-nums">
                          {formatBRL(product.effective_price)}
                        </span>
                        {product.is_professional_price && (
                          <span className="text-[10px] font-semibold text-[#8F6A23]">
                            Preço profissional
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 bg-[#FBF8F2] rounded-[12px] p-1 border border-[#163A2B]/10">
                          <button
                            type="button"
                            onClick={() => updateQty(item.product_id, item.qty - 1)}
                            aria-label="Diminuir quantidade"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            disabled={item.qty >= Math.max(1, product.stock)}
                            onClick={() => updateQty(item.product_id, item.qty + 1)}
                            aria-label="Aumentar quantidade"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-xs font-semibold text-[#163A2B]/80 tabular-nums">
                          {formatBRL(product.effective_price * item.qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-2.5">
              <label
                htmlFor="cart-coupon"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#163A2B]"
              >
                <Tag className="w-3.5 h-3.5 text-[#24533F]" />
                Cupom promocional (opcional)
              </label>
              <input
                id="cart-coupon"
                type="text"
                value={coupon}
                onChange={(e) => handleCouponChange(e.target.value)}
                placeholder="Digite seu código de cupom"
                className="w-full h-11 px-4 rounded-[14px] bg-[#FBF8F2] border border-[#163A2B]/12 text-sm uppercase tracking-wider text-[#163A2B] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
              />
              <p className="text-[11px] text-[#163A2B]/65">
                O cupom é validado no servidor ao finalizar o pedido.
              </p>
            </div>

            <div className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#163A2B]/75">Subtotal estimado</span>
                <span className="text-lg font-bold text-[#163A2B] tabular-nums">
                  {formatBRL(visualSubtotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#163A2B]/65 leading-relaxed">
                Frete, descontos de cupom e valor final são calculados com segurança pelo servidor na próxima etapa.
              </p>

              <button
                type="button"
                onClick={() => navigate('/checkout', { state: { coupon: coupon.trim() } })}
                className="w-full h-12 rounded-[18px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.99]"
              >
                Continuar para entrega e pagamento
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
};
