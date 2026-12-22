import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChefHat,
  Clock,
  FileText,
  PlayCircle,
  RefreshCw,
  Search,
  Video,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateBR } from '../lib/format';
import { resolveContentCoverUrl, toYoutubeNoCookieEmbedUrl } from '../lib/media';
import type { ContentItem } from '../types';
import { AppShell } from '../components/AppShell';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ListSkeleton } from '../components/Skeletons';

const KIND_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  video: { label: 'Vídeo', icon: <Video className="w-3 h-3" /> },
  aula: { label: 'Aula', icon: <PlayCircle className="w-3 h-3" /> },
  receita: { label: 'Receita', icon: <ChefHat className="w-3 h-3" /> },
  material: { label: 'Material', icon: <FileText className="w-3 h-3" /> },
};

export const ContentsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchInput, setSearchInput] = useState('');

  const loadContents = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('contents')
        .select(
          'id, title, cover_url, description, category, kind, duration_min, youtube_url, body, published, created_at'
        )
        .eq('published', true)
        .order('created_at', { ascending: false });

      if (error) {
        setErrorMsg('Não foi possível carregar os conteúdos agora.');
        setContents([]);
      } else {
        setContents(Array.isArray(data) ? (data as ContentItem[]) : []);
      }
    } catch {
      setErrorMsg('Falha de conexão ao buscar conteúdos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContents();
  }, [loadContents]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    contents.forEach((item) => {
      const cat = item.category?.trim();
      if (cat) set.add(cat);
    });
    return ['Todos', ...Array.from(set)];
  }, [contents]);

  const filteredContents = useMemo(() => {
    const query = searchInput.trim().toLowerCase();
    return contents.filter((item) => {
      if (selectedCategory !== 'Todos' && item.category?.trim() !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      const haystack = `${item.title || ''} ${item.description || ''} ${item.category || ''}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [contents, selectedCategory, searchInput]);

  const selectedItem = useMemo(
    () => (id ? contents.find((item) => item.id === id) || null : null),
    [contents, id]
  );

  // Detail view when route is /conteudos/:id
  if (id) {
    if (loading) {
      return (
        <AppShell title="Conteúdo" showBack>
          <div className="px-4 pt-4">
            <ListSkeleton rows={3} />
          </div>
        </AppShell>
      );
    }

    if (!selectedItem) {
      return (
        <AppShell title="Conteúdo não encontrado" showBack>
          <div className="px-6 py-16 text-center space-y-4">
            <BookOpen className="w-9 h-9 text-[#163A2B]/40 mx-auto" strokeWidth={1.5} />
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Conteúdo indisponível
            </h2>
            <p className="text-xs text-[#163A2B]/70">
              Este material não foi encontrado ou foi arquivado.
            </p>
            <button
              type="button"
              onClick={() => navigate('/conteudos')}
              className="px-5 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold"
            >
              Ver todos os conteúdos
            </button>
          </div>
        </AppShell>
      );
    }

    const embedUrl = toYoutubeNoCookieEmbedUrl(selectedItem.youtube_url);
    const coverUrl = resolveContentCoverUrl(selectedItem.cover_url);
    const kindMeta = KIND_LABELS[(selectedItem.kind || '').toLowerCase()] || KIND_LABELS.material;
    const paragraphs = (selectedItem.body || '')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    return (
      <AppShell title={selectedItem.title} showBack>
        <div className="px-4 pt-4 pb-10 space-y-5">
          <button
            type="button"
            onClick={() => navigate('/conteudos')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24533F] hover:text-[#163A2B]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Aprenda com a HAYYE
          </button>

          {embedUrl ? (
            <div className="aspect-video w-full rounded-[20px] overflow-hidden bg-[#163A2B] shadow-[0_10px_28px_rgba(22,58,43,0.14)]">
              <iframe
                src={embedUrl}
                title={selectedItem.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div className="aspect-[16/10] w-full rounded-[20px] overflow-hidden bg-[#F6EFE3] shadow-[0_8px_24px_rgba(22,58,43,0.08)]">
              <ImageWithFallback
                src={coverUrl}
                alt={selectedItem.title}
                fallbackLabel={selectedItem.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[10px] bg-[#163A2B] text-[#FBF8F2] text-[11px] font-medium">
                {kindMeta.icon}
                {kindMeta.label}
              </span>
              {selectedItem.category && (
                <span className="px-2.5 py-0.5 rounded-[10px] bg-[#F6EFE3] text-[#24533F] text-[11px] font-semibold">
                  {selectedItem.category}
                </span>
              )}
              {selectedItem.duration_min ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#163A2B]/70 tabular-nums">
                  <Clock className="w-3 h-3" />
                  {selectedItem.duration_min} min
                </span>
              ) : null}
            </div>

            <h1 className="font-display text-3xl font-semibold text-[#163A2B] leading-tight">
              {selectedItem.title}
            </h1>

            <p className="text-[11px] text-[#163A2B]/55">
              Publicado em {formatDateBR(selectedItem.created_at)}
            </p>
          </div>

          {selectedItem.description && (
            <p className="text-sm text-[#163A2B]/85 leading-relaxed font-medium bg-[#F6EFE3] rounded-[18px] p-4">
              {selectedItem.description}
            </p>
          )}

          {paragraphs.length > 0 && (
            <div className="rounded-[20px] bg-[#F6EFE3]/70 p-5 space-y-3.5 text-sm text-[#163A2B]/85 leading-relaxed">
              {paragraphs.map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          )}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Aprenda com a HAYYE" showBack>
      <div className="px-4 pt-4 pb-10 space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#24533F] font-semibold">
            Conteúdos educativos
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#163A2B] mt-0.5">
            Aulas, receitas e guias práticos
          </h2>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#163A2B]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar aulas, receitas ou temas..."
            aria-label="Buscar conteúdos"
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
          aria-label="Categorias de conteúdo"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 h-9 rounded-[14px] text-xs font-medium shrink-0 transition-colors ${
                  active
                    ? 'bg-[#163A2B] text-[#FBF8F2]'
                    : 'bg-[#F6EFE3] text-[#163A2B]/80 hover:bg-[#EFE4D1]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading ? (
          <ListSkeleton rows={3} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadContents}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : filteredContents.length === 0 ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-8 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-[#163A2B]/35 mx-auto" strokeWidth={1.5} />
            <h3 className="font-display text-xl font-semibold text-[#163A2B]">
              Nenhum conteúdo encontrado
            </h3>
            <p className="text-xs text-[#163A2B]/65">
              Tente outro termo de busca ou selecione outra categoria.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredContents.map((item) => {
              const coverUrl = resolveContentCoverUrl(item.cover_url);
              const kindMeta =
                KIND_LABELS[(item.kind || '').toLowerCase()] || KIND_LABELS.material;

              return (
                <Link
                  key={item.id}
                  to={`/conteudos/${item.id}`}
                  className="block rounded-[20px] bg-[#F6EFE3] overflow-hidden shadow-[0_6px_20px_rgba(22,58,43,0.06)] group"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden relative bg-[#EFE4D1]">
                    <ImageWithFallback
                      src={coverUrl}
                      alt={item.title}
                      fallbackLabel={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] bg-[#163A2B]/90 text-[#FBF8F2] text-[11px] font-medium">
                      {kindMeta.icon}
                      {kindMeta.label}
                    </span>
                    {item.duration_min ? (
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] bg-[#FBF8F2]/95 text-[#163A2B] text-[11px] font-semibold tabular-nums">
                        <Clock className="w-3 h-3 text-[#24533F]" />
                        {item.duration_min} min
                      </span>
                    ) : null}
                  </div>

                  <div className="p-4 space-y-1.5">
                    {item.category && (
                      <p className="text-[11px] uppercase tracking-wider font-semibold text-[#24533F]">
                        {item.category}
                      </p>
                    )}
                    <h3 className="font-display text-xl font-semibold text-[#163A2B] leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-xs text-[#163A2B]/70 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
