import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ExternalLink,
  HeartPulse,
  Package,
  Share2,
  Smartphone,
  Users,
} from 'lucide-react';
import { getProductImageUrl, supabase } from '../../lib/supabase';
import { formatBRL } from '../../lib/format';
import { extractMediaPaths, getSignedTestimonialUrls } from '../../lib/media';
import {
  fetchPublicCatalog,
  fetchPublicCourses,
  fetchPublicRewards,
  resolveRewardAssetUrl,
  type PublicCourse,
  type PublicProduct,
  type PublicRewardTier,
  type SiteTestimonial,
} from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { BotanicalSprig } from '../../components/BotanicalDecors';
import { CourseCard } from '../../components/site/CourseCard';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';
import { PhoneAppMockup } from '../../components/site/PhoneAppMockup';
import { SafeImage } from '../../components/site/SafeImage';

export const PublicHomePage: React.FC = () => {
  const { settings, appLink } = useSiteSettings();
  const [featuredProducts, setFeaturedProducts] = useState<PublicProduct[]>([]);
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [rewardTiers, setRewardTiers] = useState<PublicRewardTier[]>([]);
  const [featuredStories, setFeaturedStories] = useState<SiteTestimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadHome() {
      setLoading(true);
      try {
        const [catalog, coursesList, rewards, storiesRes] = await Promise.all([
          fetchPublicCatalog(),
          fetchPublicCourses(),
          fetchPublicRewards(),
          supabase
            ? supabase
                .from('testimonials_site')
                .select('title, body, product_name, display_name, media_paths, media_type, is_featured')
                .eq('is_featured', true)
                .limit(3)
            : Promise.resolve({ data: [], error: null }),
        ]);

        if (!mounted) return;
        const featuredOnly = catalog.filter((p) => p.is_featured);
        setFeaturedProducts((featuredOnly.length > 0 ? featuredOnly : catalog).slice(0, 4));
        setCourses(coursesList.slice(0, 3));
        setRewardTiers(rewards);

        let rawStories = Array.isArray(storiesRes.data)
          ? (storiesRes.data as SiteTestimonial[])
          : [];
        if (rawStories.length === 0 && supabase) {
          const fallbackRes = await supabase
            .from('testimonials_site')
            .select('title, body, product_name, display_name, media_paths, media_type, is_featured')
            .limit(3);
          if (mounted && Array.isArray(fallbackRes.data)) {
            rawStories = fallbackRes.data as SiteTestimonial[];
          }
        }
        const withUrls = await Promise.all(
          rawStories.slice(0, 3).map(async (st) => {
            const paths = extractMediaPaths(st.media_paths);
            const resolved = paths.length > 0 ? await getSignedTestimonialUrls(paths) : [];
            return { ...st, resolved_media: resolved };
          })
        );
        if (mounted) setFeaturedStories(withUrls);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadHome();
    return () => {
      mounted = false;
    };
  }, []);

  const previewRewards = rewardTiers.flatMap((t) =>
    t.rewards.map((r) => ({ ...r, tierName: t.tier_name }))
  ).slice(0, 3);

  return (
    <>
      <PageSeo
        title="HAYYE — Saúde integrativa, suplementos, conteúdo e cuidado contínuo"
        description="Suplementação pura, acompanhamento diário de hábitos, conteúdos educativos da Dra. Maryanne e indicações diretas transparentes."
        path="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'HAYYE',
          description:
            'Marca de saúde integrativa com suplementos selecionados, conteúdos educativos e acompanhamento diário.',
          url: typeof window !== 'undefined' ? window.location.origin : '',
        }}
      />

      {/* 1. Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F6EFE3] to-[#FBF8F2] border-b border-[#163A2B]/8">
        <BotanicalSprig className="w-72 h-72 text-[#163A2B]/6 absolute -top-10 -right-10 pointer-events-none" />
        <BotanicalSprig className="w-56 h-56 text-[#C9A35A]/15 absolute bottom-4 -left-12 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#24533F]">
              Saúde integrativa · Cuidado diário
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.08] text-[#163A2B]">
              {settings.site_hero_title}
            </h1>
            <p className="text-base sm:text-lg text-[#163A2B]/80 leading-relaxed max-w-2xl">
              {settings.site_hero_subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={appLink('/')}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 shadow-md transition-transform active:scale-[0.99]"
              >
                Baixar o app
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                to="/produtos"
                className="border border-[#163A2B]/25 bg-white/80 hover:bg-white text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center gap-2 transition-colors"
              >
                Conhecer produtos
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <PhoneAppMockup />
          </div>
        </div>
      </section>

      {/* 2. Faixa dos 4 pilares */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <MotionReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Package,
                title: 'Produtos',
                desc: 'Suplementos com matérias-primas selecionadas e transparência na formulação.',
                to: '/produtos',
              },
              {
                icon: HeartPulse,
                title: 'Acompanhamento',
                desc: 'Questionário de perfil, plano educativo e registro diário de hábitos no app.',
                to: '/sobre',
              },
              {
                icon: BookOpen,
                title: 'Conteúdos',
                desc: 'Vídeos, aulas e receitas curadas para apoiar escolhas conscientes.',
                to: '/conteudos',
              },
              {
                icon: Users,
                title: 'Comunidade',
                desc: 'Relatos reais verificados e indicações diretas com total clareza.',
                to: '/historias',
              },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <Link
                  key={p.title}
                  to={p.to}
                  className="group rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-3 hover:border-[#C9A35A]/60 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F6EFE3] text-[#163A2B] flex items-center justify-center group-hover:bg-[#163A2B] group-hover:text-[#C9A35A] transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
                    {p.title}
                  </h2>
                  <p className="text-sm text-[#163A2B]/75 leading-relaxed">{p.desc}</p>
                </Link>
              );
            })}
          </div>
        </MotionReveal>
      </section>

      {/* 3. Produtos em destaque */}
      <section className="bg-[#F6EFE3]/70 border-y border-[#163A2B]/8 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#24533F]">
                Catálogo HAYYE
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
                Fórmulas em destaque
              </h2>
            </div>
            <Link
              to="/produtos"
              className="text-sm font-semibold text-[#163A2B] inline-flex items-center gap-1.5 hover:underline underline-offset-4"
            >
              Ver catálogo completo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-80 rounded-2xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-10 text-center text-sm text-[#163A2B]/65">
              Os produtos da coleção aparecerão aqui em breve.
            </div>
          ) : (
            <MotionReveal>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredProducts.map((prod) => {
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
                          <h3 className="font-display text-xl font-semibold text-[#163A2B] leading-snug">
                            {prod.name}
                          </h3>
                        </div>
                        <div className="pt-2 border-t border-[#163A2B]/8 flex items-center justify-between">
                          <span className="text-base font-semibold tabular-nums text-[#163A2B]">
                            {formatBRL(prod.public_price)}
                          </span>
                          <span className="text-xs font-medium text-[#24533F] group-hover:underline">
                            Detalhes →
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </MotionReveal>
          )}
        </div>
      </section>

      {/* 4. Bloco Dra. Maryanne */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-20">
        <MotionReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/5] rounded-3xl overflow-hidden bg-[#F6EFE3] border border-[#C9A35A]/30">
                <img
                  src="/src/assets/images/dra_maryanne_portrait_1796417871243.jpg"
                  alt="Dra. Maryanne — Direção científica da HAYYE"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#24533F]">
                Curadoria e metodologia
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
                Dra. Maryanne e equipe multidisciplinar
              </h2>
              <p className="text-base text-[#163A2B]/80 leading-relaxed whitespace-pre-line">
                {settings.site_doctor_bio}
              </p>
              <p className="text-sm text-[#163A2B]/70 leading-relaxed whitespace-pre-line">
                {settings.site_about}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/sobre"
                  className="border border-[#163A2B] text-[#163A2B] hover:bg-[#163A2B] hover:text-[#FBF8F2] text-sm font-semibold px-6 h-11 rounded-full inline-flex items-center gap-2 transition-colors"
                >
                  Conhecer Dra. Maryanne e equipe
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </MotionReveal>
      </section>

      {/* 4b. Vitrine HAYYE Academy (Cursos) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-20 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#24533F]">
              HAYYE Academy
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
              Cursos e formações
            </h2>
            <p className="text-sm text-[#163A2B]/75">
              Estude com a Dra. Maryanne e especialistas convidados diretamente pelo aplicativo.
            </p>
          </div>
          <Link
            to="/cursos"
            className="text-sm font-semibold text-[#163A2B] inline-flex items-center gap-1.5 hover:underline underline-offset-4"
          >
            Ver todos os cursos
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-[380px] rounded-3xl bg-[#F6EFE3] animate-pulse" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl bg-[#F6EFE3]/70 border border-[#163A2B]/10 p-10 text-center text-sm text-[#163A2B]/70">
            Novos cursos da HAYYE Academy aparecerão aqui em breve.
          </div>
        ) : (
          <MotionReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </MotionReveal>
        )}
      </section>

      {/* 5. Prévia HAYYE Rewards */}
      <section className="bg-[#163A2B] text-[#FBF8F2] py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C9A35A]">
                Para profissionais aprovados
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                HAYYE Rewards
              </h2>
              <p className="text-sm sm:text-base text-[#FBF8F2]/80">
                Reconhecimento estruturado nos níveis Bronze, Prata, Ouro e Diamante conforme a campanha vigente.
              </p>
            </div>
            <Link
              to="/rewards"
              className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2"
            >
              Explorar programa Rewards
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-52 rounded-2xl bg-[#24533F]/60 animate-pulse" />
              ))}
            </div>
          ) : previewRewards.length === 0 ? (
            <div className="rounded-2xl border border-[#FBF8F2]/15 bg-[#24533F]/40 p-10 text-center space-y-2">
              <Award className="w-8 h-8 text-[#C9A35A] mx-auto" />
              <p className="text-sm text-[#FBF8F2]/80">
                Prêmios da campanha em breve. Confira a escada de níveis na página Rewards.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {previewRewards.map((item, idx) => {
                const img = resolveRewardAssetUrl(item.image_url);
                return (
                  <div
                    key={`${item.name}-${idx}`}
                    className="rounded-2xl bg-[#24533F]/70 border border-[#C9A35A]/25 overflow-hidden flex flex-col"
                  >
                    {img && (
                      <div className="aspect-[16/10] bg-[#163A2B] overflow-hidden">
                        <SafeImage
                          src={img}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          fallback={
                            <div className="w-full h-full flex items-center justify-center">
                              <Award className="w-8 h-8 text-[#C9A35A]/70" />
                            </div>
                          }
                        />
                      </div>
                    )}
                    <div className="p-5 space-y-1.5">
                      <span className="text-xs text-[#C9A35A] font-medium">
                        Nível {item.tierName}
                      </span>
                      <h3 className="font-display text-xl font-semibold">{item.name}</h3>
                      {item.description && (
                        <p className="text-xs text-[#FBF8F2]/75 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 6. 3 Histórias em destaque */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-18 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#24533F]">
              Comunidade HAYYE
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
              Histórias reais
            </h2>
          </div>
          <Link
            to="/historias"
            className="text-sm font-semibold text-[#163A2B] inline-flex items-center gap-1.5 hover:underline underline-offset-4"
          >
            Ver todas as histórias
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl bg-[#F6EFE3] animate-pulse" />
            ))}
          </div>
        ) : featuredStories.length === 0 ? (
          <div className="rounded-2xl bg-[#F6EFE3] p-8 text-center text-sm text-[#163A2B]/70">
            Histórias em destaque da comunidade aparecerão aqui em breve.
          </div>
        ) : (
          <MotionReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredStories.map((st, idx) => (
                <article
                  key={`${st.title || 'story'}-${idx}`}
                  className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    {st.resolved_media?.[0] && st.media_type !== 'video' && (
                      <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#F6EFE3]">
                        <SafeImage
                          src={st.resolved_media[0]}
                          alt={st.title || 'História HAYYE'}
                          className="w-full h-full object-cover"
                          fallback={<div className="w-full h-full bg-[#F6EFE3]" />}
                        />
                      </div>
                    )}
                    {st.title && (
                      <h3 className="font-display text-xl font-semibold text-[#163A2B]">
                        {st.title}
                      </h3>
                    )}
                    <p className="text-sm text-[#163A2B]/80 leading-relaxed line-clamp-4">
                      “{st.body}”
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#163A2B]/8 text-xs text-[#163A2B]/65">
                    <span>{st.display_name || 'Comunidade HAYYE'}</span>
                    {st.product_name && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{st.product_name}</span>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </MotionReveal>
        )}
      </section>

      {/* 7. Como instalar o app */}
      <section className="bg-[#F6EFE3] border-y border-[#163A2B]/8 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#24533F]">
              Aplicativo instalável (PWA)
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
              Como instalar o app HAYYE no celular
            </h2>
            <p className="text-sm text-[#163A2B]/75">
              Sem precisar da loja de aplicativos: acesse pelo navegador e adicione direto à sua tela inicial.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-[#163A2B]">
                <Smartphone className="w-5 h-5 text-[#24533F]" />
                <h3 className="font-display text-2xl font-semibold">Android</h3>
              </div>
              <ol className="text-sm text-[#163A2B]/80 space-y-2 list-decimal list-inside leading-relaxed">
                <li>Abra o endereço do app no Google Chrome ou Edge.</li>
                <li>Toque no banner <strong>Instalar app</strong> ou no menu (⋮) no canto superior.</li>
                <li>Selecione <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
              </ol>
            </div>

            <div className="rounded-2xl bg-white border border-[#163A2B]/10 p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-[#163A2B]">
                <Share2 className="w-5 h-5 text-[#C9A35A]" />
                <h3 className="font-display text-2xl font-semibold">iPhone (iOS)</h3>
              </div>
              <ol className="text-sm text-[#163A2B]/80 space-y-2 list-decimal list-inside leading-relaxed">
                <li>Abra o endereço do app no navegador Safari.</li>
                <li>Toque no ícone <strong>Compartilhar</strong> na barra inferior.</li>
                <li>Escolha <strong>Adicionar à Tela de Início</strong> e confirme.</li>
              </ol>
            </div>
          </div>

          <div className="text-center pt-2">
            <a
              href={appLink('/')}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-8 h-12 rounded-full inline-flex items-center gap-2 shadow-sm"
            >
              Abrir o app agora
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* 8. CTA Final */}
      <section className="max-w-5xl mx-auto px-4 sm:px-8 pt-18 text-center space-y-5">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#163A2B]">
          Pronto para iniciar seu cuidado com a HAYYE?
        </h2>
        <p className="text-base text-[#163A2B]/75 max-w-2xl mx-auto">
          Acesse o aplicativo para conhecer fórmulas, montar sua rotina em Meu cuidado e acompanhar conteúdos exclusivos.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <a
            href={appLink('/cadastro')}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-8 h-12 rounded-full inline-flex items-center gap-2 shadow-sm"
          >
            Criar conta no app
            <ExternalLink className="w-4 h-4" />
          </a>
          <Link
            to="/contato"
            className="border border-[#163A2B]/25 bg-white text-[#163A2B] font-semibold text-sm px-7 h-12 rounded-full inline-flex items-center"
          >
            Falar com a equipe
          </Link>
        </div>
      </section>
    </>
  );
};
