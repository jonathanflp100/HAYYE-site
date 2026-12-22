import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileUp,
  Flag,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateBR } from '../lib/format';
import {
  extractMediaPaths,
  formatAuthorDisplay,
  getSignedTestimonialUrls,
} from '../lib/media';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type {
  CatalogProduct,
  MyTestimonial,
  TestimonialDisplayMode,
  TestimonialPublic,
} from '../types';
import { AppShell } from '../components/AppShell';
import { BotanicalSprig } from '../components/BotanicalDecors';
import { ListSkeleton } from '../components/Skeletons';

const REPORT_REASONS = [
  'Informação enganosa ou promessa irreal',
  'Conteúdo inadequado',
  'Sugestão de diagnóstico ou prescrição',
  'Outro motivo',
];

const STORY_CATEGORIES = [
  'Energia e disposição',
  'Sono e descanso',
  'Equilíbrio digestivo',
  'Imunidade',
  'Rotina integrativa',
  'Outro',
];

const STORY_STATUS_META: Record<string, { label: string; className: string }> = {
  pendente: {
    label: 'Em análise',
    className: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  aprovado: {
    label: 'Aprovado',
    className: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
  reprovado: {
    label: 'Reprovado',
    className: 'bg-rose-50 text-rose-800 border border-rose-200',
  },
  ajuste_solicitado: {
    label: 'Ajuste solicitado',
    className: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  'ajuste solicitado': {
    label: 'Ajuste solicitado',
    className: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  retirado: {
    label: 'Retirado',
    className: 'bg-stone-100 text-stone-700 border border-stone-300',
  },
  retirada_solicitada: {
    label: 'Retirada solicitada',
    className: 'bg-stone-100 text-stone-700 border border-stone-300',
  },
};

function isVideoMedia(url: string, mediaType?: string | null): boolean {
  if ((mediaType || '').toLowerCase() === 'video') return true;
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
}

export const StoriesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'galeria' | 'minhas'>('galeria');
  const [stories, setStories] = useState<TestimonialPublic[]>([]);
  const [myStories, setMyStories] = useState<MyTestimonial[]>([]);
  const [signedUrlsById, setSignedUrlsById] = useState<Record<string, string[]>>({});
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [productFilter, setProductFilter] = useState<string>('Todos');

  // Share form modal state
  const [showShareModal, setShowShareModal] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [productId, setProductId] = useState('');
  const [category, setCategory] = useState(STORY_CATEGORIES[0]);
  const [period, setPeriod] = useState('');
  const [displayMode, setDisplayMode] = useState<TestimonialDisplayMode>('nome');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [consentApp, setConsentApp] = useState(false);
  const [consentAds, setConsentAds] = useState(false);
  const [submittingStory, setSubmittingStory] = useState(false);

  // Report modal state
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetail, setReportDetail] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  // Removal request state
  const [removingId, setRemovingId] = useState<string | null>(null);

  const resolveAllMedia = useCallback(
    async (publicList: TestimonialPublic[], mineList: MyTestimonial[]) => {
      const nextMap: Record<string, string[]> = {};
      const allEntries = [
        ...publicList.map((s) => ({
          id: s.id,
          paths: extractMediaPaths(s.media_paths, s.media_path),
        })),
        ...mineList.map((s) => ({
          id: s.id,
          paths: extractMediaPaths(s.media_paths, s.media_path),
        })),
      ];

      await Promise.all(
        allEntries.map(async (entry) => {
          if (entry.paths.length > 0 && !nextMap[entry.id]) {
            nextMap[entry.id] = await getSignedTestimonialUrls(entry.paths);
          }
        })
      );

      setSignedUrlsById(nextMap);
    },
    []
  );

  const loadStoriesData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const [publicRes, mineRes, catalogRes] = await Promise.all([
        supabase
          .from('testimonials_public')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('testimonials')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.rpc('get_catalog', { p_category: null, p_search: null }),
      ]);

      if (publicRes.error && mineRes.error) {
        setErrorMsg('Não foi possível carregar as histórias agora.');
      }

      const publicList = Array.isArray(publicRes.data)
        ? (publicRes.data as TestimonialPublic[])
        : [];
      const mineList = Array.isArray(mineRes.data)
        ? (mineRes.data as MyTestimonial[])
        : [];

      setStories(publicList);
      setMyStories(mineList);
      if (!catalogRes.error && Array.isArray(catalogRes.data)) {
        setProducts(catalogRes.data as CatalogProduct[]);
      }

      await resolveAllMedia(publicList, mineList);
    } catch {
      setErrorMsg('Falha de conexão ao carregar Histórias HAYYE.');
    } finally {
      setLoading(false);
    }
  }, [user, resolveAllMedia]);

  useEffect(() => {
    loadStoriesData();
  }, [loadStoriesData]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    stories.forEach((s) => {
      if (s.category?.trim()) set.add(s.category.trim());
    });
    return ['Todas', ...Array.from(set)];
  }, [stories]);

  const productFilterOptions = useMemo(() => {
    const set = new Set<string>();
    stories.forEach((s) => {
      if (s.product_name?.trim()) set.add(s.product_name.trim());
    });
    return ['Todos', ...Array.from(set)];
  }, [stories]);

  const featuredStories = useMemo(
    () => stories.filter((s) => Boolean(s.is_featured)),
    [stories]
  );

  const filteredStories = useMemo(
    () =>
      stories.filter((s) => {
        if (categoryFilter !== 'Todas' && s.category?.trim() !== categoryFilter) {
          return false;
        }
        if (productFilter !== 'Todos' && s.product_name?.trim() !== productFilter) {
          return false;
        }
        return true;
      }),
    [stories, categoryFilter, productFilter]
  );

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;

    if (!consentApp) {
      showToast('O consentimento de exibição no aplicativo é obrigatório.', 'error');
      return;
    }

    if (!title.trim() || !body.trim()) {
      showToast('Preencha o título e o seu relato.', 'error');
      return;
    }

    setSubmittingStory(true);
    try {
      let uploadedPaths: string[] = [];
      let detectedMediaType: 'image' | 'video' | null = null;

      if (mediaFile) {
        const safeName = mediaFile.name.replace(/[^A-Za-z0-9._-]/g, '_');
        const storagePath = `${user.id}/${Date.now()}_${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from('testimonials')
          .upload(storagePath, mediaFile, { upsert: false });

        if (uploadError) {
          showToast('Não foi possível enviar sua mídia. Tente outro arquivo.', 'error');
          return;
        }

        uploadedPaths = [storagePath];
        detectedMediaType = mediaFile.type.startsWith('video/') ? 'video' : 'image';
      }

      const selectedProd = products.find((p) => p.id === productId);

      const { error } = await supabase.from('testimonials').insert({
        user_id: user.id,
        title: title.trim(),
        body: body.trim(),
        product_id: productId || null,
        product_name: selectedProd?.name || null,
        category: category.trim(),
        period: period.trim() || null,
        display_mode: displayMode,
        media_paths: uploadedPaths.length > 0 ? uploadedPaths : null,
        media_type: detectedMediaType,
        consent_app: true,
        consent_ads: consentAds,
        status: 'pendente',
      });

      if (error) {
        showToast(error.message || 'Não foi possível enviar sua história.', 'error');
        return;
      }

      showToast('História enviada para análise! Obrigado por compartilhar.', 'success');
      setTitle('');
      setBody('');
      setProductId('');
      setPeriod('');
      setMediaFile(null);
      setConsentApp(false);
      setConsentAds(false);
      setShowShareModal(false);
      setActiveTab('minhas');
      await loadStoriesData();
    } finally {
      setSubmittingStory(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !reportingId) return;

    const finalReason = reportDetail.trim()
      ? `${reportReason}: ${reportDetail.trim()}`
      : reportReason;

    setSubmittingReport(true);
    try {
      const { error } = await supabase.from('testimonial_reports').insert({
        testimonial_id: reportingId,
        reason: finalReason,
      });

      if (error) {
        showToast('Não foi possível registrar a denúncia agora.', 'error');
        return;
      }

      showToast('Denúncia registrada. Nossa equipe irá revisar.', 'success');
      setReportingId(null);
      setReportDetail('');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleRequestRemoval = async (storyId: string) => {
    if (!supabase) return;
    setRemovingId(storyId);
    try {
      const { error } = await supabase.rpc('request_testimonial_removal', {
        p_id: storyId,
      });

      if (error) {
        showToast(error.message || 'Não foi possível solicitar a retirada.', 'error');
        return;
      }

      showToast('Solicitação de retirada enviada.', 'success');
      await loadStoriesData();
    } finally {
      setRemovingId(null);
    }
  };

  const renderMediaBlock = (storyId: string, mediaType?: string | null) => {
    const urls = signedUrlsById[storyId] || [];
    if (urls.length === 0) return null;
    const firstUrl = urls[0];

    if (isVideoMedia(firstUrl, mediaType)) {
      return (
        <div className="rounded-[16px] overflow-hidden bg-black/90 aspect-video">
          <video
            src={firstUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-contain"
          />
        </div>
      );
    }

    return (
      <div className="rounded-[16px] overflow-hidden bg-[#EFE4D1] aspect-[4/3]">
        <img
          src={firstUrl}
          alt="Mídia da história"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  };

  return (
    <AppShell title="Histórias HAYYE" showBack>
      <div className="px-4 pt-4 pb-10 space-y-4">
        {/* Aviso fixo em toda a galeria */}
        <div className="rounded-[16px] border border-[#C9A35A]/45 bg-[#F6EFE3]/85 px-4 py-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#9A742B] shrink-0 mt-0.5" strokeWidth={1.8} />
          <p className="text-xs text-[#163A2B]/85 leading-relaxed">
            Experiências individuais. Resultados variam e não substituem avaliação profissional.
          </p>
        </div>

        {/* CTA Compartilhar meu resultado + Abas Galeria / Minhas histórias */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="inline-flex rounded-[14px] bg-[#F6EFE3] p-1 border border-[#163A2B]/10">
            <button
              type="button"
              onClick={() => setActiveTab('galeria')}
              className={`px-3.5 h-8 rounded-[10px] text-xs font-semibold transition-colors ${
                activeTab === 'galeria'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'text-[#163A2B]/70'
              }`}
            >
              Galeria
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('minhas')}
              className={`px-3.5 h-8 rounded-[10px] text-xs font-semibold transition-colors ${
                activeTab === 'minhas'
                  ? 'bg-[#163A2B] text-[#FBF8F2]'
                  : 'text-[#163A2B]/70'
              }`}
            >
              Minhas histórias
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="px-3.5 h-10 rounded-[14px] gold-cta-gradient text-[#163A2B] text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs shrink-0"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Compartilhar meu resultado
          </button>
        </div>

        {loading ? (
          <ListSkeleton rows={3} />
        ) : errorMsg ? (
          <div className="rounded-[20px] bg-[#F6EFE3] p-6 text-center space-y-3">
            <p className="text-sm text-[#163A2B]/80">{errorMsg}</p>
            <button
              type="button"
              onClick={loadStoriesData}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : activeTab === 'galeria' ? (
          <div className="space-y-5">
            {/* Destaques em carrossel */}
            {featuredStories.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#C9A35A]" />
                  <h2 className="font-display text-xl font-semibold text-[#163A2B]">
                    Histórias em destaque
                  </h2>
                </div>

                <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
                  {featuredStories.map((story) => {
                    const author = formatAuthorDisplay(
                      story.display_name,
                      story.display_mode
                    );
                    const urls = signedUrlsById[story.id] || [];
                    const firstUrl = urls[0];

                    return (
                      <article
                        key={`feat-${story.id}`}
                        className="w-[270px] shrink-0 rounded-[20px] bg-[#163A2B] text-[#FBF8F2] p-4 space-y-3 relative overflow-hidden shadow-[0_8px_24px_rgba(22,58,43,0.16)]"
                      >
                        <BotanicalSprig className="w-24 h-24 text-[#C9A35A]/12 -bottom-4 -right-4 absolute pointer-events-none" />
                        {firstUrl && !isVideoMedia(firstUrl, story.media_type) && (
                          <div className="aspect-[16/10] w-full rounded-[14px] overflow-hidden bg-[#24533F]">
                            <img
                              src={firstUrl}
                              alt={story.title || 'História em destaque'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="space-y-1.5 relative z-10">
                          {story.product_name && (
                            <span className="inline-block px-2 py-0.5 rounded-[8px] bg-[#24533F] text-[#C9A35A] text-[10px] font-semibold">
                              {story.product_name}
                            </span>
                          )}
                          {story.title && (
                            <h3 className="font-display text-lg font-semibold leading-snug line-clamp-1">
                              {story.title}
                            </h3>
                          )}
                          <p className="text-xs text-[#F6EFE3]/85 line-clamp-3 leading-relaxed">
                            “{story.body}”
                          </p>
                          <p className="text-[11px] font-medium text-[#C9A35A] pt-1">
                            — {author}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Filtros por categoria e produto */}
            <section className="rounded-[20px] bg-[#F6EFE3] p-3.5 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#163A2B]/60 mb-1">
                  Categoria
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#163A2B]/60 mb-1">
                  Produto
                </label>
                <select
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                >
                  {productFilterOptions.map((prod) => (
                    <option key={prod} value={prod}>
                      {prod}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Lista da galeria */}
            {filteredStories.length === 0 ? (
              <div className="rounded-[20px] bg-[#F6EFE3] p-8 text-center space-y-2">
                <Sparkles className="w-7 h-7 text-[#163A2B]/35 mx-auto" />
                <h3 className="font-display text-xl font-semibold text-[#163A2B]">
                  Nenhuma história encontrada
                </h3>
                <p className="text-xs text-[#163A2B]/65">
                  Seja o primeiro a compartilhar sua experiência ou ajuste os filtros acima.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredStories.map((story) => {
                  const author = formatAuthorDisplay(
                    story.display_name,
                    story.display_mode
                  );

                  return (
                    <article
                      key={story.id}
                      className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.06)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#163A2B] truncate">
                              {author}
                            </p>
                            <p className="text-[11px] text-[#163A2B]/60">
                              {formatDateBR(story.created_at)}
                              {story.period ? ` · ${story.period}` : ''}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setReportingId(story.id);
                            setReportReason(REPORT_REASONS[0]);
                            setReportDetail('');
                          }}
                          aria-label="Denunciar história"
                          className="inline-flex items-center gap-1 px-2.5 h-7 rounded-[10px] text-[11px] text-[#163A2B]/60 hover:text-rose-700 hover:bg-rose-50 transition-colors shrink-0"
                        >
                          <Flag className="w-3 h-3" />
                          Denunciar
                        </button>
                      </div>

                      {renderMediaBlock(story.id, story.media_type)}

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {story.category && (
                            <span className="px-2 py-0.5 rounded-[8px] bg-[#FBF8F2] text-[#24533F] text-[10px] font-semibold">
                              {story.category}
                            </span>
                          )}
                          {story.product_name && (
                            <span className="px-2 py-0.5 rounded-[8px] bg-[#163A2B]/10 text-[#163A2B] text-[10px] font-semibold">
                              {story.product_name}
                            </span>
                          )}
                        </div>

                        {story.title && (
                          <h3 className="font-display text-xl font-semibold text-[#163A2B] leading-snug">
                            {story.title}
                          </h3>
                        )}
                        <p className="text-sm text-[#163A2B]/85 leading-relaxed whitespace-pre-line">
                          {story.body}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Aba Minhas histórias */
          <div className="space-y-3.5">
            {myStories.length === 0 ? (
              <div className="rounded-[20px] bg-[#F6EFE3] p-8 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-[#163A2B]/35 mx-auto" />
                <h3 className="font-display text-xl font-semibold text-[#163A2B]">
                  Você ainda não enviou nenhuma história
                </h3>
                <p className="text-xs text-[#163A2B]/70">
                  Compartilhe sua experiência com a comunidade HAYYE quando quiser.
                </p>
                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  className="px-5 h-10 rounded-[14px] gold-cta-gradient text-[#163A2B] text-xs font-semibold"
                >
                  Compartilhar meu resultado
                </button>
              </div>
            ) : (
              myStories.map((story) => {
                const statusKey = (story.status || 'pendente').toLowerCase();
                const statusMeta = STORY_STATUS_META[statusKey] || {
                  label: story.status,
                  className: 'bg-[#FBF8F2] text-[#163A2B] border border-[#163A2B]/15',
                };
                const canRequestRemoval =
                  statusKey !== 'retirado' && statusKey !== 'retirada_solicitada';

                return (
                  <article
                    key={story.id}
                    className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.06)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[10px] text-[11px] font-semibold ${statusMeta.className}`}
                      >
                        {statusKey === 'aprovado' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : statusKey === 'reprovado' ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {statusMeta.label}
                      </span>
                      <span className="text-[11px] text-[#163A2B]/60 tabular-nums">
                        {formatDateBR(story.created_at)}
                      </span>
                    </div>

                    {renderMediaBlock(story.id, story.media_type)}

                    <div className="space-y-1">
                      {story.title && (
                        <h3 className="font-display text-xl font-semibold text-[#163A2B]">
                          {story.title}
                        </h3>
                      )}
                      <p className="text-xs text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                        {story.body}
                      </p>
                    </div>

                    {story.moderation_note && (
                      <div className="rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 p-3 text-xs text-[#163A2B]/80">
                        <span className="font-semibold text-[#163A2B]">Observação da moderação: </span>
                        {story.moderation_note}
                      </div>
                    )}

                    {canRequestRemoval && (
                      <button
                        type="button"
                        disabled={removingId === story.id}
                        onClick={() => handleRequestRemoval(story.id)}
                        className="w-full h-9 rounded-[12px] border border-rose-300 bg-rose-50/70 text-rose-800 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-100 disabled:opacity-60"
                      >
                        {removingId === story.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        Solicitar retirada
                      </button>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Modal Compartilhar meu resultado */}
      {showShareModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compartilhar meu resultado"
          className="fixed inset-0 z-50 bg-[#163A2B]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-[480px] max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[#FBF8F2] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                Compartilhar meu resultado
              </h2>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                aria-label="Fechar formulário"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#163A2B]/65 hover:bg-[#F6EFE3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitStory} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Mais disposição na minha manhã"
                  className="w-full h-10 px-3.5 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                  Seu relato
                </label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Conte como tem sido a sua experiência..."
                  className="w-full p-3 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                    Produto (opcional)
                  </label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  >
                    <option value="">Nenhum específico</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  >
                    {STORY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                    Período de uso
                  </label>
                  <input
                    type="text"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    placeholder="Ex.: 60 dias"
                    className="w-full h-10 px-3 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                    Como quer aparecer
                  </label>
                  <select
                    value={displayMode}
                    onChange={(e) => setDisplayMode(e.target.value as TestimonialDisplayMode)}
                    className="w-full h-10 px-2.5 rounded-[12px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  >
                    <option value="nome">Meu nome</option>
                    <option value="iniciais">Minhas iniciais</option>
                    <option value="anonimo">Anônimo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                  Foto ou vídeo (opcional)
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[12px] bg-[#F6EFE3]/70 border border-dashed border-[#163A2B]/25 cursor-pointer">
                  <FileUp className="w-4 h-4 text-[#24533F] shrink-0" />
                  <span className="text-xs text-[#163A2B]/75 truncate">
                    {mediaFile ? mediaFile.name : 'Escolher imagem ou vídeo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Dois consentimentos separados */}
              <div className="rounded-[16px] bg-[#F6EFE3] p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentApp}
                    onChange={(e) => setConsentApp(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#163A2B] shrink-0"
                  />
                  <span className="text-xs text-[#163A2B]/85 leading-relaxed">
                    <strong>Obrigatório:</strong> Autorizo a exibição do meu relato e mídia na galeria do aplicativo HAYYE.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentAds}
                    onChange={(e) => setConsentAds(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#163A2B] shrink-0"
                  />
                  <span className="text-xs text-[#163A2B]/75 leading-relaxed">
                    <strong>Opcional:</strong> Autorizo também o uso do meu relato em divulgações e publicidade externa da HAYYE.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submittingStory || !consentApp}
                className="w-full h-12 rounded-[18px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingStory && <Loader2 className="w-4 h-4 animate-spin" />}
                {submittingStory ? 'Enviando...' : 'Enviar história para análise'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Denunciar */}
      {reportingId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Denunciar história"
          className="fixed inset-0 z-50 bg-[#163A2B]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-[440px] rounded-t-[24px] sm:rounded-[24px] bg-[#FBF8F2] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#163A2B] flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-700" />
                Denunciar história
              </h2>
              <button
                type="button"
                onClick={() => setReportingId(null)}
                aria-label="Fechar"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#163A2B]/65 hover:bg-[#F6EFE3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5">
                  Motivo
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] bg-[#F6EFE3] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1">
                  Detalhes adicionais (opcional)
                </label>
                <textarea
                  rows={3}
                  value={reportDetail}
                  onChange={(e) => setReportDetail(e.target.value)}
                  placeholder="Descreva brevemente o problema observado..."
                  className="w-full p-3 rounded-[12px] bg-[#F6EFE3] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReport}
                className="w-full h-11 rounded-[16px] bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submittingReport && <Loader2 className="w-4 h-4 animate-spin" />}
                Enviar denúncia
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
};
