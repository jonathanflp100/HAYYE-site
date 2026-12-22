import { isSafeHttpUrl, supabase } from './supabase';

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  ingredients?: string | null;
  usage_info?: string | null;
  images: string[] | null;
  badge: string | null;
  category_id?: string | null;
  category_name: string | null;
  public_price: number;
  is_featured?: boolean;
  is_new?: boolean;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  sort_order?: number;
}

export interface PublicRewardItem {
  name: string;
  description?: string | null;
  image_url?: string | null;
  kind?: string | null;
  delivery_mode?: string | null;
  highlight?: boolean;
}

export interface PublicCampaign {
  name: string;
  description?: string | null;
  banner_url?: string | null;
  period_start?: string | null;
  period_end?: string | null;
}

export interface PublicCourse {
  id: string;
  title: string;
  slug: string | null;
  subtitle: string | null;
  cover_url: string | null;
  instructor_name: string | null;
  category: string | null;
  min_tier_name: string | null;
  price: number | null;
  lessons_total: number;
}

export interface PublicRewardTier {
  tier_id?: string;
  tier_name: string;
  tier_order: number;
  tier_icon?: string | null;
  min_purchases: number;
  min_new_buyers: number;
  min_repurchase_clients: number;
  rewards: PublicRewardItem[];
}

export interface SiteTestimonial {
  id?: string;
  title?: string | null;
  body: string;
  product_name?: string | null;
  display_name?: string | null;
  media_paths?: string[] | null;
  media_type?: string | null;
  is_featured?: boolean;
  resolved_media?: string[];
}

export function resolveRewardAssetUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed) || trimmed.startsWith('/')) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('rewards').getPublicUrl(clean);
  return data?.publicUrl && isSafeHttpUrl(data.publicUrl) ? data.publicUrl : null;
}

export function resolveCareProPhotoUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed) || trimmed.startsWith('/')) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('care-professionals').getPublicUrl(clean);
  return data?.publicUrl && isSafeHttpUrl(data.publicUrl) ? data.publicUrl : null;
}

export async function fetchPublicCatalog(): Promise<PublicProduct[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_catalog');
  if (error || !Array.isArray(data)) return [];
  return data.map((row) => {
    const p = row as Record<string, unknown>;
    return {
      id: String(p.id || ''),
      name: String(p.name || ''),
      slug: String(p.slug || ''),
      description: typeof p.description === 'string' ? p.description : null,
      ingredients: typeof p.ingredients === 'string' ? p.ingredients : null,
      usage_info: typeof p.usage_info === 'string' ? p.usage_info : null,
      images: Array.isArray(p.images) ? (p.images as string[]) : null,
      badge: typeof p.badge === 'string' ? p.badge : null,
      category_id: typeof p.category_id === 'string' ? p.category_id : null,
      category_name: typeof p.category_name === 'string' ? p.category_name : null,
      public_price: Number(p.public_price) || 0,
      is_featured: Boolean(p.is_featured),
      is_new: Boolean(p.is_new),
    };
  });
}

export function resolveCampaignBannerUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed) || trimmed.startsWith('/')) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('rewards').getPublicUrl(clean);
  return data?.publicUrl && isSafeHttpUrl(data.publicUrl) ? data.publicUrl : null;
}

export async function fetchPublicCampaign(): Promise<PublicCampaign | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('public_campaign');
  if (error || !data) return null;

  const raw = Array.isArray(data) ? data[0] : data;
  if (!raw || typeof raw !== 'object') return null;

  const c = raw as Record<string, unknown>;
  const name =
    typeof c.name === 'string' && c.name.trim()
      ? c.name.trim()
      : typeof c.title === 'string' && c.title.trim()
      ? c.title.trim()
      : '';
  const description = typeof c.description === 'string' && c.description.trim() ? c.description.trim() : null;
  const bannerRaw =
    typeof c.banner_url === 'string'
      ? c.banner_url
      : typeof c.banner === 'string'
      ? c.banner
      : typeof c.image_url === 'string'
      ? c.image_url
      : null;
  const periodStart =
    typeof c.period_start === 'string'
      ? c.period_start
      : typeof c.starts_at === 'string'
      ? c.starts_at
      : typeof c.start_date === 'string'
      ? c.start_date
      : null;
  const periodEnd =
    typeof c.period_end === 'string'
      ? c.period_end
      : typeof c.ends_at === 'string'
      ? c.ends_at
      : typeof c.end_date === 'string'
      ? c.end_date
      : null;

  if (!name && !description && !bannerRaw) return null;

  return {
    name,
    description,
    banner_url: bannerRaw,
    period_start: periodStart,
    period_end: periodEnd,
  };
}

export function resolveCourseCoverUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed) || trimmed.startsWith('/')) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('content-covers').getPublicUrl(clean);
  return data?.publicUrl && isSafeHttpUrl(data.publicUrl) ? data.publicUrl : null;
}

export async function fetchPublicCourses(): Promise<PublicCourse[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('public_courses');
  if (error || !Array.isArray(data)) return [];
  return data.map((row) => {
    const c = row as Record<string, unknown>;
    const rawPrice = c.price;
    const price =
      rawPrice === null || rawPrice === undefined || rawPrice === ''
        ? null
        : Number.isNaN(Number(rawPrice))
        ? null
        : Number(rawPrice);

    return {
      id: String(c.id || ''),
      title: String(c.title || ''),
      slug: typeof c.slug === 'string' && c.slug.trim() ? c.slug.trim() : null,
      subtitle: typeof c.subtitle === 'string' && c.subtitle.trim() ? c.subtitle.trim() : null,
      cover_url: typeof c.cover_url === 'string' && c.cover_url.trim() ? c.cover_url.trim() : null,
      instructor_name:
        typeof c.instructor_name === 'string' && c.instructor_name.trim()
          ? c.instructor_name.trim()
          : null,
      category: typeof c.category === 'string' && c.category.trim() ? c.category.trim() : null,
      min_tier_name:
        typeof c.min_tier_name === 'string' && c.min_tier_name.trim()
          ? c.min_tier_name.trim()
          : null,
      price,
      lessons_total: Number(c.lessons_total) || 0,
    };
  });
}

export async function fetchPublicRewards(): Promise<PublicRewardTier[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('public_rewards');
  if (error || !Array.isArray(data)) return [];
  return data
    .map((row) => {
      const r = row as Record<string, unknown>;
      const rawRewards = Array.isArray(r.rewards) ? r.rewards : [];
      return {
        tier_id: typeof r.tier_id === 'string' ? r.tier_id : undefined,
        tier_name: String(r.tier_name || ''),
        tier_order: Number(r.tier_order) || 0,
        tier_icon: typeof r.tier_icon === 'string' ? r.tier_icon : null,
        min_purchases: Number(r.min_purchases) || 0,
        min_new_buyers: Number(r.min_new_buyers) || 0,
        min_repurchase_clients: Number(r.min_repurchase_clients) || 0,
        rewards: rawRewards.map((item) => {
          const it = item as Record<string, unknown>;
          return {
            name: String(it.name || ''),
            description: typeof it.description === 'string' ? it.description : null,
            image_url: typeof it.image_url === 'string' ? it.image_url : null,
            kind: typeof it.kind === 'string' ? it.kind : null,
            delivery_mode: typeof it.delivery_mode === 'string' ? it.delivery_mode : null,
            highlight: Boolean(it.highlight),
          };
        }),
      };
    })
    .sort((a, b) => a.tier_order - b.tier_order);
}
