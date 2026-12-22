import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag, Sparkles, X, RefreshCw } from 'lucide-react';
import { getProductImageUrl, supabase } from '../lib/supabase';
import { formatBRL } from '../lib/format';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import type { CatalogProduct, Category } from '../types';
import { AppShell } from '../components/AppShell';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ProductGridSkeleton } from '../components/Skeletons';

export const ShopPage: React.FC = () => {
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase
      .from('categories')
      .select('id, name, slug, sort_order')
      .order('sort_order', { ascending: true })
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          setCategories(data as Category[]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const loadCatalog = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc('get_catalog', {
        p_category: selectedCategory,
        p_search: debouncedSearch || null,
      });

      if (error) {
        setErrorMsg('Não foi possível carregar os suplementos agora.');
        setProducts([]);
      } else {
        setProducts(Array.isArray(data) ? (data as CatalogProduct[]) : []);
      }
    } catch {
      setErrorMsg('Falha de conexão ao carregar o catálogo.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, debouncedSearch]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleBuy = (product: CatalogProduct) => {
    if (product.stock <= 0) return;
    addItem(product.id, 1);
    showToast(`${product.name} adicionado ao carrinho.`, 'success');
  };

  return (
    <AppShell title="Loja">
      <div className="px-4 pt-4 pb-8 space-y-4">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#163A2B]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar suplementos ou ingredientes..."
            aria-label="Buscar suplementos"
            className="w-full h-11 pl-10 pr-9 rounded-[16px] bg-[#F6EFE3] border border-[#163A2B]/10 text-sm text-[#163A2B] placeholder:text-[#163A2B]/45 focus:outline-none focus:border-[#24533F]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Limpar busca"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#163A2B]/60 hover:bg-[#163A2B]/10 absolute right-2 top-1/2 -translate-y-1/2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1"
          role="tablist"
          aria-label="Categorias de produtos"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === null}
            onClick={() => setSelectedCategory(null)}
            className={`px-4 h-9 rounded-[14px] text-xs font-medium shrink-0 transition-colors ${
              selectedCategory === null
                ? 'bg-[#163A2B] text-[#FBF8F2]'
                : 'bg-[#F6EFE3] text-[#163A2B]/80 hover:bg-[#EFE4D1]'
            }`}
          >
            Todos
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(active ? null : cat.id)}
                className={`px-4 h-9 rounded-[14px] text-xs font-medium shrink-0 transition-colors ${
                  active
                    ? 'bg-[#163A2B] text-[#FBF8F2]'
                    : 'bg-[#F6EFE3] text-[#163A2B]/80 hover:bg-[#EFE4D1]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadCatalog}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-8 text-center space-y-2">
            <ShoppingBag className="w-8 h-8 text-[#163A2B]/35 mx-auto" strokeWidth={1.5} />
            <h2 className="font-display text-xl font-semibold text-[#163A2B]">
              Nenhum suplemento encontrado
            </h2>
            <p className="text-xs text-[#163A2B]/65">
              Tente outro termo de busca ou explore todas as categorias.
            </p>
            {(selectedCategory || searchInput) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null);
                  setSearchInput('');
                }}
                className="mt-2 px-4 h-9 rounded-[12px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
              >
                Ver todo o catálogo
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5">
            {products.map((product) => {
              const imageUrl = getProductImageUrl(product.images?.[0]);
              const outOfStock = product.stock <= 0;

              return (
                <article
                  key={product.id}
                  className="rounded-[20px] bg-[#F6EFE3] overflow-hidden shadow-[0_6px_20px_rgba(22,58,43,0.06)] flex flex-col"
                >
                  <Link
                    to={`/produto/${product.slug}`}
                    className="block relative aspect-[4/3] w-full overflow-hidden bg-[#EFE4D1]"
                  >
                    <ImageWithFallback
                      src={imageUrl}
                      alt={product.name}
                      fallbackLabel={product.name}
                      className="w-full h-full object-cover"
                    />
                    {product.badge && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-[10px] bg-[#163A2B]/90 text-[#FBF8F2] text-[10px] font-medium tracking-wide">
                        {product.badge}
                      </span>
                    )}
                  </Link>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      {product.category_name && (
                        <p className="text-[10px] uppercase tracking-wider text-[#24533F] font-medium truncate">
                          {product.category_name}
                        </p>
                      )}
                      <Link to={`/produto/${product.slug}`}>
                        <h2 className="font-display text-lg font-semibold text-[#163A2B] leading-snug line-clamp-2 mt-0.5">
                          {product.name}
                        </h2>
                      </Link>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        {product.is_professional_price && (
                          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                            <span className="text-[11px] text-[#163A2B]/50 line-through tabular-nums">
                              {formatBRL(product.public_price)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9A742B]">
                              <Sparkles className="w-2.5 h-2.5" />
                              Preço profissional
                            </span>
                          </div>
                        )}
                        <p className="text-base font-bold text-[#163A2B] tabular-nums">
                          {formatBRL(product.effective_price)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleBuy(product)}
                        className={`w-full h-10 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                          outOfStock
                            ? 'bg-[#163A2B]/12 text-[#163A2B]/45 cursor-not-allowed'
                            : 'bg-[#163A2B] text-[#FBF8F2] hover:bg-[#24533F]'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {outOfStock ? 'Indisponível' : 'Comprar'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
