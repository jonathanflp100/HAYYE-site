import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Package, Search, ShieldAlert } from 'lucide-react';
import { getProductImageUrl, supabase } from '../../lib/supabase';
import { formatBRL } from '../../lib/format';
import {
  fetchPublicCatalog,
  type PublicCategory,
  type PublicProduct,
} from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { PageSeo } from '../../components/site/PageSeo';
import { SafeImage } from '../../components/site/SafeImage';

export const PublicProductsPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { appLink } = useSiteSettings();

  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState('todas');
  const [search, setSearch] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function loadCatalog() {
      setLoading(true);
      try {
        const [catalog, catRes] = await Promise.all([
          fetchPublicCatalog(),
          supabase
            ? supabase.from('categories').select('id, name, slug, sort_order').order('sort_order')
            : Promise.resolve({ data: [], error: null }),
        ]);

        if (!mounted) return;
        setProducts(catalog);
        setCategories(Array.isArray(catRes.data) ? (catRes.data as PublicCategory[]) : []);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadCatalog();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [slug]);

  const activeProduct = useMemo(() => {
    if (!slug) return null;
    return products.find((p) => p.slug === slug) || null;
  }, [products, slug]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCat !== 'todas') {
        const catMatches =
          p.category_id === selectedCat ||
          (p.category_name && p.category_name.toLowerCase() === selectedCat.toLowerCase());
        if (!catMatches) return false;
      }
      if (q) {
        const hay = [p.name, p.description, p.category_name].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCat, search]);

  // Página de detalhe de produto (/produtos/:slug)
  if (slug) {
    if (loading) {
      return (
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="aspect-square rounded-3xl bg-[#F6EFE3] animate-pulse" />
            <div className="space-y-4">
              <div className="h-8 w-2/3 bg-[#F6EFE3] rounded animate-pulse" />
              <div className="h-24 w-full bg-[#F6EFE3] rounded animate-pulse" />
            </div>
          </div>
        </div>
      );
    }

    if (!activeProduct) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
          <PageSeo
            title="Produto não encontrado · HAYYE"
            description="Conheça os suplementos da HAYYE."
            path={`/produtos/${slug}`}
          />
          <Package className="w-10 h-10 text-[#163A2B]/30 mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#163A2B]">
            Produto não encontrado
          </h1>
          <Link
            to="/produtos"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#24533F] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao catálogo
          </Link>
        </div>
      );
    }

    const gallery = (activeProduct.images || [])
      .map((img) => getProductImageUrl(img))
      .filter((u): u is string => Boolean(u));
    const mainPhoto = gallery[activeImageIdx] || gallery[0] || null;

    return (
      <>
        <PageSeo
          title={`${activeProduct.name} · Produtos HAYYE`}
          description={
            activeProduct.description ||
            `Conheça ${activeProduct.name} no catálogo de saúde integrativa da HAYYE.`
          }
          path={`/produtos/${activeProduct.slug}`}
          image={mainPhoto || undefined}
          structuredData={{
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: activeProduct.name,
            description: activeProduct.description || undefined,
            image: mainPhoto || undefined,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'BRL',
              price: activeProduct.public_price.toFixed(2),
            },
          }}
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-12 space-y-10">
          <Link
            to="/produtos"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#24533F] hover:text-[#163A2B]"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para produtos
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Galeria */}
            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-square rounded-3xl bg-[#F6EFE3] border border-[#163A2B]/10 overflow-hidden">
                <SafeImage
                  src={mainPhoto}
                  alt={activeProduct.name}
                  className="w-full h-full object-cover"
                  loading="eager"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-[#163A2B]/25">
                      <Package className="w-16 h-16" />
                    </div>
                  }
                />
              </div>

              {gallery.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {gallery.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                        idx === activeImageIdx ? 'border-[#163A2B]' : 'border-transparent opacity-70'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${activeProduct.name} ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Informações */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#24533F]">
                  {[activeProduct.category_name, activeProduct.badge]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
                  {activeProduct.name}
                </h1>
                <p className="text-2xl font-bold tabular-nums text-[#163A2B] pt-1">
                  {formatBRL(activeProduct.public_price)}
                </p>
              </div>

              {activeProduct.description && (
                <p className="text-base text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                  {activeProduct.description}
                </p>
              )}

              <div className="pt-2">
                <a
                  href={appLink(`/produto/${activeProduct.slug}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-8 h-12 rounded-full inline-flex items-center gap-2 shadow-sm"
                >
                  Comprar no app
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              {activeProduct.ingredients && (
                <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-5 space-y-1.5">
                  <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                    Composição
                  </h2>
                  <p className="text-sm text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                    {activeProduct.ingredients}
                  </p>
                </div>
              )}

              {activeProduct.usage_info && (
                <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-5 space-y-1.5">
                  <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                    Modo de uso
                  </h2>
                  <p className="text-sm text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                    {activeProduct.usage_info}
                  </p>
                </div>
              )}

              <div className="rounded-2xl bg-[#F6EFE3] border border-[#C9A35A]/40 p-4 flex items-start gap-2.5 text-xs text-[#163A2B]/85">
                <ShieldAlert className="w-4 h-4 text-[#24533F] shrink-0 mt-0.5" />
                <p>Este produto não substitui orientação profissional.</p>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageSeo
        title="Produtos · HAYYE Saúde Integrativa"
        description="Conheça o catálogo de suplementos e formulações da HAYYE com transparência e preço público."
        path="/produtos"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
            Vitrine de suplementos
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
            Produtos HAYYE
          </h1>
          <p className="text-base text-[#163A2B]/75">
            Explore as fórmulas disponíveis e conclua sua compra diretamente no aplicativo oficial da HAYYE.
          </p>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCat('todas')}
              className={`px-4 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                selectedCat === 'todas'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'bg-[#F6EFE3] text-[#163A2B] hover:bg-[#EDE2CF]'
              }`}
            >
              Todas
            </button>
            {categories.map((cat) => {
              const active = selectedCat === cat.id || selectedCat === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.name)}
                  className={`px-4 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#163A2B] text-[#FBF8F2]'
                      : 'bg-[#F6EFE3] text-[#163A2B] hover:bg-[#EDE2CF]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#163A2B]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-white border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/30"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-[#F6EFE3] animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-[#F6EFE3] p-12 text-center space-y-2">
            <Package className="w-10 h-10 text-[#163A2B]/30 mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Nenhum produto encontrado
            </h2>
            <p className="text-sm text-[#163A2B]/70">
              Tente outro termo de busca ou categoria.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((prod) => {
              const thumb = getProductImageUrl(prod.images?.[0]);
              return (
                <Link
                  key={prod.id}
                  to={`/produtos/${prod.slug}`}
                  className="group rounded-2xl bg-white border border-[#163A2B]/10 overflow-hidden flex flex-col hover:border-[#C9A35A]/60 transition-colors"
                >
                  <div className="aspect-[4/3] bg-[#F6EFE3] overflow-hidden">
                    <SafeImage
                      src={thumb}
                      alt={prod.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallback={
                        <div className="w-full h-full flex items-center justify-center text-[#163A2B]/25">
                          <Package className="w-10 h-10" />
                        </div>
                      }
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <div className="text-xs text-[#24533F] font-medium">
                        {[prod.category_name, prod.badge].filter(Boolean).join(' · ')}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                        {prod.name}
                      </h2>
                      {prod.description && (
                        <p className="text-xs text-[#163A2B]/70 line-clamp-2">
                          {prod.description}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-[#163A2B]/8 flex items-center justify-between">
                      <span className="text-base font-semibold tabular-nums text-[#163A2B]">
                        {formatBRL(prod.public_price)}
                      </span>
                      <span className="text-xs font-semibold text-[#24533F]">
                        Ver detalhes →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
