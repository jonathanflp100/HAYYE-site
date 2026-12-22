import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  Gem,
  GraduationCap,
  Lock,
  PlayCircle,
  User,
} from 'lucide-react';
import { formatBRL } from '../../lib/format';
import { resolveCourseCoverUrl, type PublicCourse } from '../../lib/publicCatalog';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { SafeImage } from './SafeImage';

interface CourseCardProps {
  course: PublicCourse;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course }) => {
  const { appLink } = useSiteSettings();
  const coverUrl = resolveCourseCoverUrl(course.cover_url);
  const courseAppPath = course.slug ? `/cursos/${course.slug}` : '/cursos';
  const hasTierGate = Boolean(course.min_tier_name && course.min_tier_name.trim());
  const isDiamondTier = (course.min_tier_name || '').toLowerCase().includes('diamante');
  const hasPaidPrice = !hasTierGate && course.price !== null && course.price > 0;
  const isFreeCourse = !hasTierGate && course.price === 0;

  const lessonLabel =
    course.lessons_total === 1 ? '1 aula' : `${course.lessons_total} aulas`;

  return (
    <article className="group rounded-3xl bg-white border border-[#163A2B]/10 overflow-hidden flex flex-col hover:border-[#C9A35A]/65 transition-colors shadow-[0_8px_24px_rgba(22,58,43,0.04)]">
      {/* Capa */}
      <div className="aspect-[16/10] w-full bg-[#163A2B]/90 overflow-hidden relative">
        <SafeImage
          src={coverUrl}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          fallback={
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#163A2B] to-[#24533F] text-[#C9A35A]">
              <GraduationCap className="w-10 h-10" />
              <span className="text-xs font-medium text-[#FBF8F2]/80">HAYYE Academy</span>
            </div>
          }
        />
      </div>

      {/* Conteúdo */}
      <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
        <div className="space-y-2.5">
          {/* Metadados limpos */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#24533F] font-medium">
            {course.category && <span>{course.category}</span>}
            {course.category && <span aria-hidden="true">·</span>}
            <span className="inline-flex items-center gap-1 text-[#163A2B]/70 font-normal">
              <PlayCircle className="w-3.5 h-3.5 text-[#24533F]" />
              {lessonLabel}
            </span>
          </div>

          <h3 className="font-display text-2xl font-semibold text-[#163A2B] leading-snug">
            {course.title}
          </h3>

          {course.subtitle && (
            <p className="text-sm text-[#163A2B]/75 line-clamp-2 leading-relaxed">
              {course.subtitle}
            </p>
          )}

          {course.instructor_name && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[#163A2B]/70 pt-0.5">
              <User className="w-3.5 h-3.5 text-[#C9A35A]" />
              <span>{course.instructor_name}</span>
            </p>
          )}
        </div>

        {/* Rodapé com selo (preço ou nível Rewards) e CTA */}
        <div className="pt-4 border-t border-[#163A2B]/8 space-y-3">
          {hasTierGate ? (
            <>
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border ${
                  isDiamondTier
                    ? 'bg-sky-50 border-sky-200 text-sky-900'
                    : 'bg-[#F6EFE3] border-[#C9A35A]/50 text-[#163A2B]'
                }`}
              >
                {isDiamondTier ? (
                  <Gem className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#B98E45] shrink-0" />
                )}
                <span>Libera no nível {course.min_tier_name}</span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <a
                  href={appLink(courseAppPath)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#163A2B] inline-flex items-center gap-1.5 hover:underline underline-offset-4"
                >
                  Ver no app
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <Link
                  to="/rewards"
                  className="text-xs font-medium text-[#24533F] inline-flex items-center gap-1 hover:underline underline-offset-4"
                >
                  Entender níveis
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </>
          ) : hasPaidPrice ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#163A2B]/60">Investimento</p>
                <p className="text-lg font-bold tabular-nums text-[#163A2B]">
                  {formatBRL(course.price)}
                </p>
              </div>
              <a
                href={appLink(courseAppPath)}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] font-semibold text-xs px-5 h-10 rounded-full inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
              >
                Comprar no app
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#F6EFE3] border border-[#163A2B]/15 text-[#163A2B]">
                {isFreeCourse ? 'Gratuito no app' : 'Disponível no app'}
              </span>
              <a
                href={appLink(courseAppPath)}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] font-semibold text-xs px-5 h-10 rounded-full inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
              >
                {isFreeCourse ? 'Acessar no app' : 'Ver no app'}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
