import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { isSafeHttpUrl, supabase } from '../lib/supabase';
import { formatBRL, formatCep } from '../lib/format';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import type { Address, CatalogProduct, CreateOrderResult } from '../types';
import { AppShell } from '../components/AppShell';
import { ListSkeleton } from '../components/Skeletons';

const COUPON_STORAGE_KEY = 'hayye_cart_coupon';

interface NewAddressForm {
  label: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  saveToProfile: boolean;
}

const EMPTY_ADDRESS: NewAddressForm = {
  label: 'Casa',
  cep: '',
  street: '',
  number: '',
  complement: '',
  district: '',
  city: '',
  state: '',
  saveToProfile: true,
};

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { items, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initialCoupon =
    (location.state as { coupon?: string } | null)?.coupon ||
    (() => {
      try {
        return sessionStorage.getItem(COUPON_STORAGE_KEY) || '';
      } catch {
        return '';
      }
    })();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | 'new'>('new');
  const [newAddress, setNewAddress] = useState<NewAddressForm>(EMPTY_ADDRESS);
  const [lookingUpCep, setLookingUpCep] = useState(false);

  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [coupon, setCoupon] = useState(initialCoupon);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [orderCreated, setOrderCreated] = useState<CreateOrderResult | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [addrRes, catRes] = await Promise.all([
        supabase
          .from('addresses')
          .select('id, user_id, label, cep, street, number, complement, district, city, state, is_default')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false }),
        supabase.rpc('get_catalog', { p_category: null, p_search: null }),
      ]);

      if (!addrRes.error && Array.isArray(addrRes.data)) {
        const list = addrRes.data as Address[];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.is_default) || list[0];
          setSelectedAddressId(def.id);
        } else {
          setSelectedAddressId('new');
        }
      }

      if (!catRes.error && Array.isArray(catRes.data)) {
        setCatalog(catRes.data as CatalogProduct[]);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const estimatedSubtotal = useMemo(
    () =>
      cartLines.reduce(
        (acc, line) => acc + line.product.effective_price * line.item.qty,
        0
      ),
    [cartLines]
  );

  const handleCepChange = async (rawValue: string) => {
    const formatted = formatCep(rawValue);
    setNewAddress((prev) => ({ ...prev, cep: formatted }));

    const digits = rawValue.replace(/\D/g, '');
    if (digits.length === 8) {
      setLookingUpCep(true);
      try {
        const resp = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
        if (resp.ok) {
          const data = (await resp.json()) as {
            erro?: boolean;
            logradouro?: string;
            bairro?: string;
            localidade?: string;
            uf?: string;
          };
          if (!data.erro) {
            setNewAddress((prev) => ({
              ...prev,
              street: data.logradouro || prev.street,
              district: data.bairro || prev.district,
              city: data.localidade || prev.city,
              state: data.uf || prev.state,
            }));
          } else {
            showToast('CEP não encontrado. Preencha o endereço manualmente.', 'info');
          }
        }
      } catch {
        // silent fallback for manual entry
      } finally {
        setLookingUpCep(false);
      }
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || items.length === 0) return;

    let addressPayload: Record<string, unknown> | null = null;

    if (selectedAddressId === 'new') {
      const cepDigits = newAddress.cep.replace(/\D/g, '');
      if (
        cepDigits.length !== 8 ||
        !newAddress.street.trim() ||
        !newAddress.number.trim() ||
        !newAddress.district.trim() ||
        !newAddress.city.trim() ||
        !newAddress.state.trim()
      ) {
        showToast('Preencha todos os campos obrigatórios do endereço.', 'error');
        return;
      }

      addressPayload = {
        label: newAddress.label.trim() || 'Entrega',
        cep: formatCep(cepDigits),
        street: newAddress.street.trim(),
        number: newAddress.number.trim(),
        complement: newAddress.complement.trim() || null,
        district: newAddress.district.trim(),
        city: newAddress.city.trim(),
        state: newAddress.state.trim().toUpperCase().slice(0, 2),
      };
    } else {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (!found) {
        showToast('Selecione um endereço de entrega válido.', 'error');
        return;
      }
      addressPayload = {
        id: found.id,
        label: found.label,
        cep: found.cep,
        street: found.street,
        number: found.number,
        complement: found.complement,
        district: found.district,
        city: found.city,
        state: found.state,
      };
    }

    setSubmitting(true);
    try {
      if (selectedAddressId === 'new' && newAddress.saveToProfile) {
        await supabase.from('addresses').insert({
          user_id: user.id,
          label: addressPayload.label,
          cep: addressPayload.cep,
          street: addressPayload.street,
          number: addressPayload.number,
          complement: addressPayload.complement,
          district: addressPayload.district,
          city: addressPayload.city,
          state: addressPayload.state,
          is_default: addresses.length === 0,
        });
      }

      const { data, error } = await supabase.rpc('create_order', {
        p_items: items.map((i) => ({ product_id: i.product_id, qty: i.qty })),
        p_address: addressPayload,
        p_coupon: coupon.trim() || null,
      });

      if (error || !data) {
        showToast(
          error?.message || 'Não foi possível criar o pedido. Revise os itens e tente novamente.',
          'error'
        );
        return;
      }

      const resultRow = (Array.isArray(data) ? data[0] : data) as CreateOrderResult | undefined;
      if (!resultRow?.order_id) {
        showToast('Resposta inesperada ao registrar o pedido.', 'error');
        return;
      }

      clearCart();
      try {
        sessionStorage.removeItem(COUPON_STORAGE_KEY);
      } catch {
        // ignore
      }

      try {
        const fnRes = await supabase.functions.invoke('mp-checkout', {
          body: { order_id: resultRow.order_id },
        });

        const payload = fnRes.data as
          | { init_point?: string; checkout_url?: string; url?: string }
          | null
          | undefined;
        const paymentUrl =
          payload?.init_point || payload?.checkout_url || payload?.url || null;

        if (!fnRes.error && paymentUrl && isSafeHttpUrl(paymentUrl)) {
          window.location.assign(paymentUrl);
          return;
        }
      } catch {
        // Edge Function may not be deployed yet; fallback cleanly below
      }

      setOrderCreated(resultRow);
      showToast('Pedido recebido! Aguardando pagamento.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderCreated) {
    return (
      <AppShell title="Pedido recebido" hideBottomNav>
        <div className="px-6 py-12 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#F6EFE3] border border-[#C9A35A]/45 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-[#163A2B]" strokeWidth={1.65} />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-[#163A2B]">
              Pedido recebido! Aguardando pagamento
            </h1>
            <p className="text-sm text-[#163A2B]/75 max-w-[320px] mx-auto leading-relaxed">
              Seu pedido foi registrado com segurança em nossos servidores e já aparece no seu histórico.
            </p>
          </div>

          <div className="rounded-[20px] bg-[#F6EFE3] p-5 text-left space-y-2.5 max-w-[360px] mx-auto">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#163A2B]/65">Código do pedido</span>
              <span className="font-mono font-semibold text-[#163A2B]">
                #{orderCreated.order_id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm pt-2 border-t border-[#163A2B]/10">
              <span className="text-[#163A2B]/75">Valor confirmado</span>
              <span className="font-bold text-[#163A2B] tabular-nums">
                {formatBRL(orderCreated.total)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 max-w-[360px] mx-auto">
            <button
              type="button"
              onClick={() => navigate('/pedidos', { replace: true })}
              className="w-full h-12 rounded-[18px] bg-[#163A2B] text-[#FBF8F2] font-semibold text-sm hover:bg-[#24533F] transition-colors"
            >
              Acompanhar em Meus pedidos
            </button>
            <button
              type="button"
              onClick={() => navigate('/inicio', { replace: true })}
              className="w-full h-11 rounded-[18px] border border-[#163A2B]/20 text-[#163A2B] font-medium text-sm hover:bg-[#F6EFE3] transition-colors"
            >
              Voltar ao início
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Finalizar pedido" showBack>
      <div className="px-4 pt-4 pb-10 space-y-5">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : items.length === 0 ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-7 text-center space-y-3">
            <ShoppingBag className="w-8 h-8 text-[#163A2B]/40 mx-auto" strokeWidth={1.6} />
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Nenhum item no carrinho
            </h2>
            <p className="text-xs text-[#163A2B]/70">
              Adicione seus suplementos antes de concluir o pedido.
            </p>
            <Link
              to="/loja"
              className="inline-flex items-center justify-center px-5 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold"
            >
              Explorar loja
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="space-y-5">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#24533F]" />
                  Endereço de entrega
                </h2>
                {addresses.length > 0 && selectedAddressId !== 'new' && (
                  <button
                    type="button"
                    onClick={() => setSelectedAddressId('new')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#24533F]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Outro endereço
                  </button>
                )}
              </div>

              {addresses.length > 0 && (
                <div className="space-y-2.5">
                  {addresses.map((addr) => {
                    const selected = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`w-full text-left rounded-[18px] p-4 border transition-colors ${
                          selected
                            ? 'bg-[#F6EFE3] border-[#163A2B] shadow-sm'
                            : 'bg-[#FBF8F2] border-[#163A2B]/12 hover:bg-[#F6EFE3]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#163A2B]">
                            {addr.label}
                          </span>
                          {addr.is_default && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[8px] bg-[#163A2B]/10 text-[#163A2B]">
                              Padrão
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#163A2B]/75 mt-1 leading-relaxed">
                          {addr.street}, {addr.number}
                          {addr.complement ? ` — ${addr.complement}` : ''}
                        </p>
                        <p className="text-xs text-[#163A2B]/65">
                          {addr.district} · {addr.city}/{addr.state} · CEP {addr.cep}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedAddressId === 'new' && (
                <div className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#163A2B]">
                      Novo endereço
                    </span>
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedAddressId(addresses[0].id)}
                        className="text-xs text-[#24533F] underline"
                      >
                        Usar endereço salvo
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                        Identificação
                      </label>
                      <input
                        type="text"
                        value={newAddress.label}
                        onChange={(e) =>
                          setNewAddress((prev) => ({ ...prev, label: e.target.value }))
                        }
                        placeholder="Casa, Consultório..."
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                        CEP {lookingUpCep ? '(buscando...)' : ''}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={newAddress.cep}
                        onChange={(e) => handleCepChange(e.target.value)}
                        placeholder="00000-000"
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                      Rua / Avenida
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.street}
                      onChange={(e) =>
                        setNewAddress((prev) => ({ ...prev, street: e.target.value }))
                      }
                      placeholder="Nome da rua"
                      className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                        Número
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.number}
                        onChange={(e) =>
                          setNewAddress((prev) => ({ ...prev, number: e.target.value }))
                        }
                        placeholder="123"
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                        Complemento (opcional)
                      </label>
                      <input
                        type="text"
                        value={newAddress.complement}
                        onChange={(e) =>
                          setNewAddress((prev) => ({ ...prev, complement: e.target.value }))
                        }
                        placeholder="Apto, sala, bloco"
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                      Bairro
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.district}
                      onChange={(e) =>
                        setNewAddress((prev) => ({ ...prev, district: e.target.value }))
                      }
                      placeholder="Bairro"
                      className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                        Cidade
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.city}
                        onChange={(e) =>
                          setNewAddress((prev) => ({ ...prev, city: e.target.value }))
                        }
                        placeholder="Cidade"
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                        UF
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={2}
                        value={newAddress.state}
                        onChange={(e) =>
                          setNewAddress((prev) => ({
                            ...prev,
                            state: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="SP"
                        className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs uppercase text-[#163A2B]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newAddress.saveToProfile}
                      onChange={(e) =>
                        setNewAddress((prev) => ({
                          ...prev,
                          saveToProfile: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded accent-[#163A2B]"
                    />
                    <span className="text-xs text-[#163A2B]/80">
                      Salvar este endereço no meu perfil
                    </span>
                  </label>
                </div>
              )}
            </section>

            <section className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                  Resumo do pedido
                </h2>
                <Link to="/carrinho" className="text-xs font-medium text-[#24533F] underline">
                  Alterar itens
                </Link>
              </div>

              <div className="space-y-2 border-b border-[#163A2B]/10 pb-3">
                {cartLines.map(({ item, product }) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#163A2B]/85 truncate">
                      {item.qty}x {product.name}
                    </span>
                    <span className="font-semibold text-[#163A2B] tabular-nums shrink-0">
                      {formatBRL(product.effective_price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Tag className="w-3.5 h-3.5 text-[#24533F] shrink-0" />
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                  placeholder="Cupom (opcional)"
                  className="flex-1 h-9 px-3 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs uppercase tracking-wider text-[#163A2B] placeholder:normal-case placeholder:tracking-normal"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-medium text-[#163A2B]/80">
                  Subtotal estimado
                </span>
                <span className="text-lg font-bold text-[#163A2B] tabular-nums">
                  {formatBRL(estimatedSubtotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#163A2B]/65">
                O valor final com descontos e frete é confirmado pelo servidor no momento do registro do pedido.
              </p>
            </section>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-[20px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-transform active:scale-[0.99]"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Registrando pedido...' : 'Finalizar pedido'}
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
};
