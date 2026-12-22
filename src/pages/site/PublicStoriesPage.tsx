import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Info, Quote, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { extractMediaPaths, getSignedTestimonialUrls } from '../../lib/media';
import type { SiteTestimonial } from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';
import { SafeImage } from '../../components/site/SafeImage';

export const PublicStoriesPage: React.FC = () => {
  const { appLink } = useSiteSettings();
  const [stories, setStories] = useState<SiteTestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<string>('todos');

  useEffect(() => {
    let mounted = true;

    async function loadStories() {
      setLoading(true);
      try {
        if (!supabase) {
          if (mounted) setStories([]);
          return;
        }
        const { data, error } = await supabase
          .from('testimonials_site')
          .select('title, body, product_name, display_name, media_paths, media_type, is_featured');

        if (!mounted || error || !Array.isArray(data)) {
          if (mounted) setStories([]);
          return;
        }

        const raw = data as SiteTestimonial[];
        const resolvedList = await Promise.all(
          raw.map(async (item) => {
            const paths = extractMediaPaths(item.media_paths);
            const resolved = paths.length > 0 ? await getSignedTestimonialUrls(paths) : [];
            return { ...item, resolved_media: resolved };
          })
        );
        if (mounted) setStories(resolvedList);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadStories();
    return () => {
      mounted = false;
    };
  }, []);

  const productOptions = useMemo(() => {
    const unique = new Set<string>();
    stories.forEach((st) => {
      if (st.product_name && st.product_name.trim()) {
        unique.add(st.product_name.trim());
      }
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [stories]);

  const filteredStories = useMemo(() => {
    if (selectedProduct === 'todos') return stories;
    return stories.filter((st) => st.product_name?.trim() === selectedProduct);
  }, [stories, selectedProduct]);

  return (
    <>
      <PageSeo
        title="Histórias HAYYE · Relatos reais da comunidade"
        description="Leia experiências reais compartilhadas por clientes da HAYYE com autorização de exibição. Resultados individuais variam."
        path="/historias"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-10">
        {/* Cabeçalho */}
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
            Comunidade HAYYE
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
            Histórias reais de cuidado contínuo
          </h1>
          <p className="text-base text-[#163A2B]/80 leading-relaxed">
            Relatos aprovados e autorizados por participantes da nossa comunidade sobre rotina, hábitos e o uso das fórmulas no dia a dia.
          </p>
        </div>

        {/* Aviso obrigatório */}
        <div className="rounded-2xl bg-[#F6EFE3] border border-[#C9A35A]/40 px-5 py-4 flex items-start gap-3 text-sm text-[#163A2B]/85">
          <Info className="w-5 h-5 text-[#24533F] shrink-0 mt-0.5" />
          <p>
            Experiências individuais. Resultados variam e não substituem avaliação profissional.
          </p>
        </div>

        {/* Filtro por produto */}
        {!loading && productOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedProduct('todos')}
              className={`px-4 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                selectedProduct === 'todos'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'bg-white border border-[#163A2B]/15 text-[#163A2B] hover:border-[#163A2B]/40'
              }`}
            >
              Todos os produtos
            </button>
            {productOptions.map((prod) => (
              <button
                key={prod}
                type="button"
                onClick={() => setSelectedProduct(prod)}
                className={`px-4 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selectedProduct === prod
                    ? 'bg-[#163A2B] text-[#FBF8F2]'
                    : 'bg-white border border-[#163A2B]/15 text-[#163A2B] hover:border-[#163A2B]/40'
                }`}
              >
                {prod}
              </button>
            ))}
          </div>
        )}

        {/* Galeria */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-72 rounded-2xl bg-[#F6EFE3]/70 animate-pulse" />
            ))}
          </div>
        ) : filteredStories.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#163A2B]/10 p-12 text-center space-y-3 max-w-2xl mx-auto">
            <Quote className="w-8 h-8 text-[#C9A35A] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Histórias da comunidade em breve
            </h2>
            <p className="text-sm text-[#163A2B]/70">
              {selectedProduct === 'todos'
                ? 'Novos relatos autorizados aparecerão nesta galeria assim que forem publicados.'
                : 'Nenhum relato encontrado para o produto selecionado.'}
            </p>
          </div>
        ) : (
          <MotionReveal>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStories.map((story, idx) => {
                const mediaUrl = story.resolved_media?.[0];
                const isVideo = story.media_type === 'video';

                return (
                  <article
                    key={`${story.title || 'story'}-${idx}`}
                    className="rounded-3xl bg-white border border-[#163A2B]/10 overflow-hidden flex flex-col justify-between shadow-[0_8px_24px_rgba(22,58,43,0.04)]"
                  >
                    <div>
                      {mediaUrl && !isVideo && (
                        <div className="aspect-[16/10] bg-[#F6EFE3] overflow-hidden">
                          <SafeImage
                            src={mediaUrl}
                            alt={story.title || 'Relato HAYYE'}
                            className="w-full h-full object-cover"
                            fallback={
                              <div className="w-full h-full flex items-center justify-center text-[#C9A35A]/60">
                                <Quote className="w-8 h-8" />
                              </div>
                            }
                          />
                        </div>
                      )}
                      {mediaUrl && isVideo && (
                        <div className="aspect-[16/10] bg-[#163A2B] overflow-hidden">
                          <video
                            src={mediaUrl}
                            controls
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-6 space-y-3">
                        {story.is_featured && (
                          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6422]">
                            <Sparkles className="w-3.5 h-3.5 text-[#C9A35A]" />
                            Destaque da comunidade
                          </p>
                        )}
                        {story.title && (
                          <h2 className="font-display text-2xl font-semibold text-[#163A2B] leading-snug">
                            {story.title}
                          </h2>
                        )}
                        <p className="text-sm text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                          “{story.body}”
                        </p>
                      </div>
                    </div>

                    <div className="px-6 py-4 border-t border-[#163A2B]/8 bg-[#FBF8F2]/60 flex items-center justify-between gap-2 text-xs text-[#163A2B]/70">
                      <span className="font-semibold text-[#163A2B]">
                        {story.display_name || 'Comunidade HAYYE'}
                      </span>
                      {story.product_name && (
                        <span className="text-[#24533F] font-medium truncate">
                          {story.product_name}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </MotionReveal>
        )}

        {/* CTA App */}
        <div className="rounded-3xl bg-[#163A2B] text-[#FBF8F2] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-3xl font-semibold">
              Quer compartilhar sua experiência também?
            </h2>
            <p className="text-sm text-[#FBF8F2]/80">
              No aplicativo HAYYE você envia seu relato e escolhe exatamente como deseja aparecer e onde autoriza a exibição.
            </p>
          </div>
          <a
            href={appLink('/historias')}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shrink-0"
          >
            Compartilhar no app
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </>
  );
};
