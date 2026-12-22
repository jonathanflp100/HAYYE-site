import { isSafeHttpUrl, supabase } from './supabase';
import type { TestimonialDisplayMode } from '../types';

export function toYoutubeNoCookieEmbedUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId: string | null = null;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      }
    }

    if (videoId && /^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveContentCoverUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from('contents').getPublicUrl(clean);
  return data?.publicUrl || null;
}

export function extractMediaPaths(
  mediaPaths?: string[] | null,
  singlePath?: string | null
): string[] {
  const list: string[] = [];
  if (Array.isArray(mediaPaths)) {
    mediaPaths.forEach((p) => {
      if (typeof p === 'string' && p.trim()) list.push(p.trim());
    });
  }
  if (typeof singlePath === 'string' && singlePath.trim() && !list.includes(singlePath.trim())) {
    list.push(singlePath.trim());
  }
  return list;
}

export async function getSignedTestimonialUrls(paths: string[]): Promise<string[]> {
  if (!paths.length) return [];

  const resolved: string[] = [];
  for (const rawPath of paths) {
    if (isSafeHttpUrl(rawPath)) {
      resolved.push(rawPath);
      continue;
    }
    if (!supabase) continue;
    const cleanPath = rawPath.replace(/^\/+/, '');
    const { data, error } = await supabase.storage
      .from('testimonials')
      .createSignedUrl(cleanPath, 3600);
    if (!error && data?.signedUrl && isSafeHttpUrl(data.signedUrl)) {
      resolved.push(data.signedUrl);
    }
  }
  return resolved;
}

export function formatAuthorDisplay(
  displayName?: string | null,
  displayMode?: TestimonialDisplayMode | string | null
): string {
  const mode = (displayMode || '').toLowerCase();
  if (mode === 'anonimo') return 'Anônimo';
  const clean = (displayName || '').trim();
  if (!clean) return mode === 'iniciais' ? 'H.' : 'Comunidade HAYYE';
  if (mode === 'iniciais') {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return `${parts[0][0].toUpperCase()}.`;
    return parts.map((p) => `${p[0].toUpperCase()}.`).join(' ');
  }
  return clean;
}
