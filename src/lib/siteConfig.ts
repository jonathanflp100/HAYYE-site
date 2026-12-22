import { isSafeHttpUrl } from './supabase';
import { getStoredReferral } from './referral';

export interface SiteSettingsValues {
  site_hero_title: string;
  site_hero_subtitle: string;
  site_about: string;
  site_doctor_bio: string;
  app_url: string;
  support_whatsapp: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsValues = {
  site_hero_title: 'Saúde integrativa com ciência, pureza e cuidado contínuo.',
  site_hero_subtitle:
    'Suplementação selecionada, conteúdos educativos da Dra. Maryanne e acompanhamento diário de hábitos em um só aplicativo.',
  site_about:
    'A HAYYE une formulações limpas, educação contínua em saúde integrativa e acompanhamento prático de rotina. Nosso propósito é apoiar escolhas conscientes todos os dias, conectando clientes e profissionais de saúde com transparência e rigor.',
  site_doctor_bio:
    'Médica dedicada à saúde integrativa, longevidade e medicina do estilo de vida. Coordena a curadoria científica, os materiais educativos e a metodologia de cuidado contínuo da plataforma HAYYE.',
  app_url:
    (import.meta.env.VITE_APP_URL as string | undefined)?.trim() ||
    'https://app.hayye.com.br',
  support_whatsapp: '',
};

export function extractSettingString(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim();
  if (raw && typeof raw === 'object' && 'value' in raw) {
    const inner = (raw as { value?: unknown }).value;
    if (typeof inner === 'string') return inner.trim();
  }
  return '';
}

export function buildAppUrl(
  subpath = '/',
  configuredAppUrl?: string,
  refOverride?: string | null
): string {
  const envUrl = (import.meta.env.VITE_APP_URL as string | undefined)?.trim() || '';
  const candidate =
    (configuredAppUrl && isSafeHttpUrl(configuredAppUrl) ? configuredAppUrl : '') ||
    (envUrl && isSafeHttpUrl(envUrl) ? envUrl : '') ||
    DEFAULT_SITE_SETTINGS.app_url;

  try {
    const cleanSubpath = subpath.startsWith('/') ? subpath : `/${subpath}`;
    const url = new URL(cleanSubpath, candidate);
    const activeRef = (refOverride || getStoredReferral() || '').trim();
    if (activeRef && /^[A-Za-z0-9_-]{2,40}$/.test(activeRef)) {
      url.searchParams.set('ref', activeRef.toUpperCase());
    }
    return url.toString();
  } catch {
    const activeRef = (refOverride || getStoredReferral() || '').trim();
    const base = candidate.replace(/\/+$/, '');
    const pathPart = subpath.startsWith('/') ? subpath : `/${subpath}`;
    if (activeRef && /^[A-Za-z0-9_-]{2,40}$/.test(activeRef)) {
      const sep = pathPart.includes('?') ? '&' : '?';
      return `${base}${pathPart}${sep}ref=${encodeURIComponent(activeRef.toUpperCase())}`;
    }
    return `${base}${pathPart}`;
  }
}

export function buildWhatsappSupportHref(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  return `https://wa.me/${digits}`;
}
