const REF_STORAGE_KEY = 'hayye_referral_code';

export function captureReferralFromUrl(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const ref = params.get('ref')?.trim();
    if (ref && /^[A-Za-z0-9_-]{2,40}$/.test(ref)) {
      localStorage.setItem(REF_STORAGE_KEY, ref.toUpperCase());
      return ref.toUpperCase();
    }
  } catch {
    // ignore storage/URL errors
  }
  return getStoredReferral();
}

export function getStoredReferral(): string | null {
  try {
    return localStorage.getItem(REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStoredReferral(): void {
  try {
    localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // ignore
  }
}
