import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://ooojecwymqbwctomndxi.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_6AyIfEozqrY23UQZ7vkR1w_P5h0NrfY';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_ANON_KEY;

export const missingSupabaseVars: string[] = [
  ...(supabaseUrl ? [] : ['VITE_SUPABASE_URL']),
  ...(supabaseAnonKey ? [] : ['VITE_SUPABASE_ANON_KEY']),
];

export const isSupabaseConfigured = missingSupabaseVars.length === 0;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getProductImageUrl(imagePath?: string | null): string | null {
  if (!imagePath) return null;
  const trimmed = imagePath.trim();
  if (!trimmed) return null;

  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }

  if (!supabase) return null;

  const cleanPath = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('product-images').getPublicUrl(cleanPath);
  return data?.publicUrl || null;
}
