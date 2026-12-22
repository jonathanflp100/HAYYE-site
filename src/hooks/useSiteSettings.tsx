import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { isSafeHttpUrl, supabase } from '../lib/supabase';
import { captureReferralFromUrl, getStoredReferral } from '../lib/referral';
import {
  buildAppUrl,
  DEFAULT_SITE_SETTINGS,
  extractSettingString,
  type SiteSettingsValues,
} from '../lib/siteConfig';

interface SiteSettingsContextValue {
  settings: SiteSettingsValues;
  loading: boolean;
  refCode: string | null;
  appLink: (subpath?: string) => string;
  captureRefFromSearch: (search: string) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(undefined);

export const SiteSettingsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [settings, setSettings] = useState<SiteSettingsValues>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [refCode, setRefCode] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return captureReferralFromUrl(window.location.search);
    }
    return getStoredReferral();
  });

  const captureRefFromSearch = useCallback((search: string) => {
    const captured = captureReferralFromUrl(search);
    if (captured) {
      setRefCode(captured);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const keys = [
      'site_hero_title',
      'site_hero_subtitle',
      'site_about',
      'site_doctor_bio',
      'app_url',
      'support_whatsapp',
    ];

    supabase
      .from('app_settings')
      .select('key, value')
      .in('key', keys)
      .then(({ data, error }) => {
        if (!mounted) return;
        if (!error && Array.isArray(data)) {
          const next = { ...DEFAULT_SITE_SETTINGS };
          data.forEach((row) => {
            const r = row as { key: string; value: unknown };
            const str = extractSettingString(r.value);
            if (!str) return;
            if (r.key === 'site_hero_title') next.site_hero_title = str;
            if (r.key === 'site_hero_subtitle') next.site_hero_subtitle = str;
            if (r.key === 'site_about') next.site_about = str;
            if (r.key === 'site_doctor_bio') next.site_doctor_bio = str;
            if (r.key === 'app_url' && isSafeHttpUrl(str)) next.app_url = str;
            if (r.key === 'support_whatsapp') next.support_whatsapp = str;
          });
          setSettings(next);
        }
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const appLink = useCallback(
    (subpath = '/') => buildAppUrl(subpath, settings.app_url, refCode),
    [settings.app_url, refCode]
  );

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        loading,
        refCode,
        appLink,
        captureRefFromSearch,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
};

export function useSiteSettings(): SiteSettingsContextValue {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    throw new Error('useSiteSettings deve ser usado dentro de SiteSettingsProvider.');
  }
  return ctx;
}
