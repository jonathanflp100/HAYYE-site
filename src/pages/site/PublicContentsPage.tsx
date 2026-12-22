import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  ExternalLink,
  PlayCircle,
  Search,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { resolveContentCoverUrl, toYoutubeNoCookieEmbedUrl } from '../../lib/media';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';

interface PublicContentItem {
  id: string;
  title: string;
  cover_url: string | null;
  description: string | null;
  category: string | null;
  kind: 'video' | 'aula' | 'receita' | 'material' | string;
  youtube_url: string | null;
  body: string | null;
  duration_min: number | null;
  created_at: string;
}

const KIND_LABELS: Record<string, string> = {
  video: 'Vídeo',
  aula: 'Aula',
  receita: 'Receita',
  material: 'Material',
};

const FALLBACK_COVERS = [
  '/src/assets/images/content_gut_balance_1796416709320.jpg',
  '/src/assets/images/content_sleep_recovery_1796416709170.jpg',
  '/src/assets/images/content_mindful_nutrition_1796416709931.jpg',
];

export const PublicContentsPage: React.FC = () => {
  const { appLink } = useSiteSettings();
  const [items, setItems] = useState<PublicContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [query, setQuery] = useState('');
  const [activeContent, setActiveContent] = useState<PublicContentItem | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadContents() {
      setLoading(true);
      try {
        if (!supabase) {
          if (mounted) setItems([]);
          return;
        }
        const { data, error } = await supabase
          .from('contents')
          .select('id, title, cover_url, description, category, kind, youtube_url, body, duration_min, created_at')
          .eq('published', true)
          .order('created_at', { ascending: false });

        if (!mounted || error || !Array.isArray(data)) {
          if (mounted) setItems([]);
          return;
        }
        setItems(data as PublicContentItem[]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadContents();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!activeContent) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveContent(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeContent]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      if (it.category && it.category.trim()) set.add(it.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [items]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((it) => {
      const catOk = selectedCategory === 'todas' || it.category?.trim() === selectedCategory;
      const searchOk =
        !normalized ||
        it.title.toLowerCase().includes(normalized) ||
        (it.description || '').toLowerCase().includes(normalized) ||
        (it.category || '').toLowerCase().includes(normalized);
      return catOk && searchOk;
    });
  }, [items, selectedCategory, query]);

  const activeEmbedUrl = activeContent ? toYoutubeNoCookieEmbedUrl(activeContent.youtube_url) : null;

  return (
    <>
      <PageSeo
        title="Conteúdos · Aprenda saúde integrativa com a HAYYE"
        description="Vídeos, aulas, receitas funcionais e materiais educativos selecionados para sua rotina de bem-estar."
        path="/conteudos"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
              Aprenda com a HAYYE
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
              Conteúdos educativos, vídeos e receitas
            </h1>
            <p className="text-base text-[#163A2B]/80 leading-relaxed">
              Materiais práticos sobre sono, intestino, alimentação consciente e suplementação responsável — sem diagnósticos ou promessas irreais.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#163A2B]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar conteúdo..."
              className="w-full h-11 pl-10 pr-4 rounded-full bg-white border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/25"
            />
          </div>
        </div>

        {/* Categorias */}
        {!loading && categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('todas')}
              className={`px-4 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === 'todas'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'bg-white border border-[#163A2B]/15 text-[#163A2B] hover:border-[#163A2B]/40'
              }`}
            >
              Todas as categorias
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#163A2B] text-[#FBF8F2]'
                    : 'bg-white border border-[#163A2B]/15 text-[#163A2B] hover:border-[#163A2B]/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Grade de conteúdos */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-80 rounded-2xl bg-[#F6EFE3]/70 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#163A2B]/10 p-12 text-center space-y-3 max-w-2xl mx-auto">
            <BookOpen className="w-8 h-8 text-[#C9A35A] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Conteúdos em preparação
            </h2>
            <p className="text-sm text-[#163A2B]/70">
              {items.length === 0
                ? 'Os vídeos, aulas e receitas publicados pela equipe HAYYE aparecerão aqui em breve.'
                : 'Nenhum conteúdo corresponde aos filtros selecionados.'}
            </p>
          </div>
        ) : (
          <MotionReveal>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item, idx) => {
                const cover =
                  resolveContentCoverUrl(item.cover_url) ||
                  FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
                const hasVideo = Boolean(toYoutubeNoCookieEmbedUrl(item.youtube_url));

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveContent(item)}
                    className="group text-left rounded-3xl bg-white border border-[#163A2B]/10 overflow-hidden flex flex-col hover:border-[#C9A35A]/70 transition-colors cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] w-full bg-[#F6EFE3] overflow-hidden">
                      <img
                        src={cover}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget;
                          const fallback = FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
                          if (!target.src.endsWith(fallback)) {
                            target.src = fallback;
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      {hasVideo && (
                        <div className="absolute inset-0 bg-[#163A2B]/25 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-[#FBF8F2]/95 text-[#163A2B] flex items-center justify-center shadow-md">
                            <PlayCircle className="w-6 h-6" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#24533F] font-semibold">
                          <span>
                            {[KIND_LABELS[item.kind] || item.kind, item.category]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {item.duration_min ? (
                            <span className="inline-flex items-center gap-1 text-[#163A2B]/65 font-normal">
                              <Clock className="w-3.5 h-3.5" />
                              {item.duration_min} min
                            </span>
                          ) : null}
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-[#163A2B] leading-snug">
                          {item.title}
                        </h2>
                        {item.description && (
                          <p className="text-sm text-[#163A2B]/75 line-clamp-3 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <span className="text-xs font-semibold text-[#163A2B] group-hover:underline underline-offset-4">
                        {hasVideo ? 'Assistir e ler material →' : 'Ler receita / material →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </MotionReveal>
        )}

        {/* Modal de Leitura / Player YouTube */}
        {activeContent && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="content-dialog-title"
            className="fixed inset-0 z-50 bg-[#163A2B]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setActiveContent(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FBF8F2] text-[#163A2B] border border-[#C9A35A]/30 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 bg-[#FBF8F2]/95 backdrop-blur border-b border-[#163A2B]/10 px-6 py-4 flex items-center justify-between gap-4">
                <div className="text-xs font-semibold text-[#24533F]">
                  {[KIND_LABELS[activeContent.kind] || activeContent.kind, activeContent.category]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveContent(null)}
                  aria-label="Fechar conteúdo"
                  className="w-9 h-9 rounded-full border border-[#163A2B]/15 bg-white flex items-center justify-center text-[#163A2B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <h2
                  id="content-dialog-title"
                  className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]"
                >
                  {activeContent.title}
                </h2>

                {activeEmbedUrl && (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[#163A2B] border border-[#163A2B]/15">
                    <iframe
                      src={activeEmbedUrl}
                      title={activeContent.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  </div>
                )}

                {activeContent.description && (
                  <p className="text-base font-medium text-[#163A2B]/85 leading-relaxed">
                    {activeContent.description}
                  </p>
                )}

                {activeContent.body && (
                  <div className="space-y-4 pt-2 border-t border-[#163A2B]/10 text-sm sm:text-base text-[#163A2B]/85 leading-relaxed">
                    {activeContent.body
                      .split(/\n{2,}/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((paragraph, pIdx) => (
                        <p key={pIdx} className="whitespace-pre-line">
                          {paragraph}
                        </p>
                      ))}
                  </div>
                )}

                <div className="pt-4 border-t border-[#163A2B]/10 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[#163A2B]/65">
                    Conteúdo educativo — não substitui avaliação médica ou nutricional.
                  </span>
                  <a
                    href={appLink('/conteudos')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gold-cta-gradient text-[#163A2B] font-semibold text-xs sm:text-sm px-5 h-10 rounded-full inline-flex items-center gap-1.5"
                  >
                    Ver biblioteca completa no app
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
