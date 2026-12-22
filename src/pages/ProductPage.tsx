import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Leaf,
} from 'lucide-react';
import { getProductImageUrl, supabase } from '../lib/supabase';
import { formatBRL } from '../lib/format';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import type { CatalogProduct } from '../types';
import { AppShell } from '../components/AppShell';
import { ImageWithFallback } from '../components/ImageWithFallback';

export const ProductPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [addedJustNow, setAddedJustNow] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!supabase || !slug) {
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
        const found = (data as CatalogProduct[]).find((item) => item.slug === slug) || null;
        setProduct(found);
        setSelectedImageIdx(0);
        setQty(1);
      } else {
        setProduct(null);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleAddToCart = () => {
    if (!product || product.stock <= 0) return;
    addItem(product.id, qty);
    setAddedJustNow(true);
    showToast(`${qty}x ${product.name} adicionado ao carrinho.`, 'success');
    window.setTimeout(() => setAddedJustNow(false), 2500);
  };

  if (loading) {
    return (
      <AppShell title="Suplemento" showBack>
        <div className="p-4 space-y-4 animate-pulse">
          <div className="aspect-square w-full rounded-[20px] bg-[#F6EFE3]" />
          <div className="h-7 w-2/3 rounded bg-[#F6EFE3]" />
          <div className="h-5 w-1/3 rounded bg-[#F6EFE3]" />
          <div className="h-24 w-full rounded-[20px] bg-[#F6EFE3]" />
        </div>
      </AppShell>
    );
  }

  if (!product) {
    return (
      <AppShell title="Produto não encontrado" showBack>
        <div className="px-6 py-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#F6EFE3] flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7 text-[#163A2B]/60" strokeWidth={1.6} />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#163A2B]">
            Produto indisponível
          </h1>
          <p className="text-sm text-[#163A2B]/70">
            Não localizamos este item no catálogo atual.
          </p>
          <button
            type="button"
            onClick={() => navigate('/loja')}
            className="px-6 h-11 rounded-[16px] bg-[#163A2B] text-[#FBF8F2] text-sm font-medium"
          >
            Voltar para a loja
          </button>
        </div>
      </AppShell>
    );
  }

  const images = (product.images || [])
    .map((img) => getProductImageUrl(img))
    .filter((url): url is string => Boolean(url));
  const activeImage = images[selectedImageIdx] || null;
  const outOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);

  return (
    <AppShell title={product.name} showBack>
      <div className="px-4 pt-4 pb-8 space-y-5">
        <div className="space-y-2.5">
          <div className="aspect-[4/3] w-full rounded-[20px] overflow-hidden bg-[#F6EFE3] relative shadow-[0_8px_24px_rgba(22,58,43,0.08)]">
            <ImageWithFallback
              src={activeImage}
              alt={product.name}
              fallbackLabel={product.name}
              className="w-full h-full object-cover"
            />
            {product.badge && (
              <span className="absolute top-3 left-3 px-3 py-1 rounded-[12px] bg-[#163A2B]/90 text-[#FBF8F2] text-xs font-medium">
                {product.badge}
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`Ver imagem ${idx + 1}`}
                  className={`w-16 h-16 rounded-[14px] overflow-hidden shrink-0 border-2 transition-all ${
                    idx === selectedImageIdx
                      ? 'border-[#C9A35A] scale-[1.02]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ImageWithFallback
                    src={imgUrl}
                    alt={`${product.name} miniatura ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            {product.category_name && (
              <span className="text-xs uppercase tracking-wider font-medium text-[#24533F]">
                {product.category_name}
              </span>
            )}
            <span
              className={`text-xs font-medium ${
                outOfStock ? 'text-rose-700' : 'text-[#24533F]'
              }`}
            >
              {outOfStock
                ? 'Sem estoque no momento'
                : `${product.stock} ${product.stock === 1 ? 'unidade' : 'unidades'} disponíveis`}
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold text-[#163A2B] leading-tight">
            {product.name}
          </h1>

          <div className="pt-1">
            {product.is_professional_price && (
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-sm text-[#163A2B]/50 line-through tabular-nums">
                  {formatBRL(product.public_price)}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[10px] bg-[#C9A35A]/20 text-[#8F6A23] text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3" />
                  Preço profissional
                </span>
              </div>
            )}
            <p className="text-2xl font-bold text-[#163A2B] tabular-nums">
              {formatBRL(product.effective_price)}
            </p>
          </div>
        </section>

        <section className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#163A2B]">Quantidade</span>
            <div className="flex items-center gap-2 bg-[#FBF8F2] rounded-[14px] p-1 border border-[#163A2B]/10">
              <button
                type="button"
                disabled={outOfStock || qty <= 1}
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                aria-label="Diminuir quantidade"
                className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                disabled={outOfStock || qty >= maxQty}
                onClick={() => setQty((prev) => Math.min(maxQty, prev + 1))}
                aria-label="Aumentar quantidade"
                className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className={`w-full h-12 rounded-[16px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
              outOfStock
                ? 'bg-[#163A2B]/15 text-[#163A2B]/45 cursor-not-allowed'
                : 'bg-[#163A2B] text-[#FBF8F2] hover:bg-[#24533F]'
            }`}
          >
            {addedJustNow ? (
              <>
                <Check className="w-4 h-4 text-[#C9A35A]" />
                Adicionado ao carrinho
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
                {outOfStock ? 'Produto esgotado' : 'Adicionar ao carrinho'}
              </>
            )}
          </button>

          {addedJustNow && (
            <Link
              to="/carrinho"
              className="block w-full text-center text-xs font-semibold text-[#24533F] underline underline-offset-2 pt-0.5"
            >
              Ver carrinho e finalizar
            </Link>
          )}
        </section>

        {product.description && (
          <section className="space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Sobre a fórmula
            </h2>
            <p className="text-sm text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </section>
        )}

        {product.ingredients && (
          <section className="rounded-[20px] bg-[#F6EFE3]/80 p-4 space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-[#163A2B]">
              Ingredientes
            </h2>
            <p className="text-xs text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
              {product.ingredients}
            </p>
          </section>
        )}

        {product.usage_info && (
          <section className="rounded-[20px] bg-[#F6EFE3]/80 p-4 space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-[#163A2B]">
              Sugestão de uso
            </h2>
            <p className="text-xs text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
              {product.usage_info}
            </p>
          </section>
        )}

        <div className="rounded-[18px] border border-[#C9A35A]/40 bg-[#FBF8F2] p-4 flex items-start gap-3">
          <Leaf className="w-4 h-4 text-[#24533F] shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-xs text-[#163A2B]/80 leading-relaxed">
            Este produto não substitui orientação profissional.
          </p>
        </div>
      </div>
    </AppShell>
  );
};
