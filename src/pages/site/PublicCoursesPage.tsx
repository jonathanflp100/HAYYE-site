import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  ExternalLink,
  GraduationCap,
  Search,
} from 'lucide-react';
import { fetchPublicCourses, type PublicCourse } from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { BotanicalSprig } from '../../components/BotanicalDecors';
import { CourseCard } from '../../components/site/CourseCard';
import { MotionReveal } from '../../components/site/MotionReveal';
import { PageSeo } from '../../components/site/PageSeo';

export const PublicCoursesPage: React.FC = () => {
  const { appLink } = useSiteSettings();
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      try {
        const data = await fetchPublicCourses();
        if (mounted) setCourses(data);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    courses.forEach((c) => {
      if (c.category && c.category.trim()) unique.add(c.category.trim());
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const catOk =
        selectedCategory === 'todas' || course.category?.trim() === selectedCategory;
      const searchOk =
        !q ||
        course.title.toLowerCase().includes(q) ||
        (course.subtitle || '').toLowerCase().includes(q) ||
        (course.instructor_name || '').toLowerCase().includes(q) ||
        (course.category || '').toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [courses, selectedCategory, query]);

  return (
    <>
      <PageSeo
        title="HAYYE Academy · Cursos de saúde integrativa"
        description="Conheça os cursos e formações da HAYYE Academy conduzidos pela Dra. Maryanne e convidados. Acesse pelo aplicativo HAYYE."
        path="/cursos"
      />

      {/* Hero Editorial */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F6EFE3] to-[#FBF8F2] border-b border-[#163A2B]/8">
        <BotanicalSprig className="w-72 h-72 text-[#163A2B]/7 absolute -top-10 -right-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 lg:py-18 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-[#24533F]">
                <GraduationCap className="w-4 h-4 text-[#C9A35A]" />
                HAYYE Academy
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B] leading-[1.08]">
                Cursos e formações em saúde integrativa
              </h1>
              <p className="text-base sm:text-lg text-[#163A2B]/80 leading-relaxed">
                Aprenda diretamente com a Dra. Maryanne e especialistas convidados. Ao se tornar aluno(a) de qualquer curso da Dra. Maryanne, você também libera acesso ao preço profissional no aplicativo.
              </p>
            </div>

            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-[#163A2B]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar curso ou professor..."
                className="w-full h-11 pl-10 pr-4 rounded-full bg-white border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/25"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-10">
        {/* Filtros de categoria */}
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

        {/* Grade de cursos */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-[420px] rounded-3xl bg-[#F6EFE3]/80 animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#163A2B]/10 p-12 text-center space-y-3 max-w-2xl mx-auto">
            <GraduationCap className="w-9 h-9 text-[#C9A35A] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              Cursos da Academy em breve
            </h2>
            <p className="text-sm text-[#163A2B]/70">
              {courses.length === 0
                ? 'Os cursos e formações publicados aparecerão aqui em breve.'
                : 'Nenhum curso corresponde aos filtros selecionados.'}
            </p>
          </div>
        ) : (
          <MotionReveal>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </MotionReveal>
        )}

        {/* Banner informativo para profissionais */}
        <div className="rounded-3xl bg-[#163A2B] text-[#FBF8F2] p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DFC281]">
              <Award className="w-4 h-4" />
              Benefício para alunos e profissionais
            </p>
            <h2 className="font-display text-3xl font-semibold">
              Acesso exclusivo pelo aplicativo HAYYE
            </h2>
            <p className="text-sm text-[#FBF8F2]/80 leading-relaxed">
              Alguns cursos liberam automaticamente conforme sua evolução nos níveis do HAYYE Rewards. Assista às aulas e acompanhe seu progresso direto no app.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/profissionais"
              className="border border-[#FBF8F2]/30 hover:border-[#C9A35A] text-[#FBF8F2] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              Para profissionais
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={appLink('/cursos')}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-cta-gradient text-[#163A2B] font-semibold text-sm px-6 h-11 rounded-full inline-flex items-center gap-2 whitespace-nowrap"
            >
              Abrir no app
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
};
