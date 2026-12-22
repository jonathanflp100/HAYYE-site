import { isSafeHttpUrl, supabase } from './supabase';

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysAgoInputValue(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toDateInputValue(d);
}

export function buildWhatsappHref(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  return `https://wa.me/${digits}`;
}

export function resolvePublicStorageUrl(
  bucket: string,
  pathOrUrl?: string | null
): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from(bucket).getPublicUrl(clean);
  return data?.publicUrl && isSafeHttpUrl(data.publicUrl) ? data.publicUrl : null;
}

export async function createSignedStorageUrl(
  bucket: string,
  pathOrUrl?: string | null,
  expiresInSeconds = 300
): Promise<string | null> {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!supabase) return null;
  const clean = trimmed.replace(/^\/+/, '');
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(clean, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return isSafeHttpUrl(data.signedUrl) ? data.signedUrl : null;
}

export async function uploadFileToBucket(
  bucket: string,
  file: File,
  folder = ''
): Promise<{ path: string; publicUrl: string | null } | { error: string }> {
  if (!supabase) return { error: 'Supabase não configurado.' };
  const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, '_');
  const prefix = folder ? `${folder.replace(/^\/+|\/+$/g, '')}/` : '';
  const path = `${prefix}${Date.now()}_${safeName}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) {
    return { error: error.message || 'Falha no upload do arquivo.' };
  }
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return {
    path,
    publicUrl: data?.publicUrl || null,
  };
}
