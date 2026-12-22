import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { SiteSettingsProvider, useSiteSettings } from './hooks/useSiteSettings';
import { Toaster } from './components/ui/sonner';
import { SiteLayout } from './components/site/SiteLayout';
import { PublicHomePage } from './pages/site/PublicHomePage';
import { PublicProductsPage } from './pages/site/PublicProductsPage';
import { PublicReferralPage } from './pages/site/PublicReferralPage';
import { PublicRewardsPage } from './pages/site/PublicRewardsPage';
import { PublicProfessionalsPage } from './pages/site/PublicProfessionalsPage';
import { PublicStoriesPage } from './pages/site/PublicStoriesPage';
import { PublicContentsPage } from './pages/site/PublicContentsPage';
import { PublicCoursesPage } from './pages/site/PublicCoursesPage';
import { PublicAboutTeamPage } from './pages/site/PublicAboutTeamPage';
import { PublicContactPage } from './pages/site/PublicContactPage';
import { PublicPrivacyPage, PublicTermsPage } from './pages/site/PublicLegalPages';

const RouteObserver: React.FC = () => {
  const location = useLocation();
  const { captureRefFromSearch } = useSiteSettings();

  useEffect(() => {
    captureRefFromSearch(location.search);
  }, [location.search, captureRefFromSearch]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return null;
};

export default function App() {
  return (
    <HelmetProvider>
      <SiteSettingsProvider>
        <BrowserRouter>
          <RouteObserver />
          <SiteLayout>
            <Routes>
              <Route path="/" element={<PublicHomePage />} />
              <Route path="/produtos" element={<PublicProductsPage />} />
              <Route path="/produtos/:slug" element={<PublicProductsPage />} />
              <Route path="/indique" element={<PublicReferralPage />} />
              <Route path="/rewards" element={<PublicRewardsPage />} />
              <Route path="/profissionais" element={<PublicProfessionalsPage />} />
              <Route path="/historias" element={<PublicStoriesPage />} />
              <Route path="/conteudos" element={<PublicContentsPage />} />
              <Route path="/cursos" element={<PublicCoursesPage />} />
              <Route path="/sobre" element={<PublicAboutTeamPage />} />
              <Route path="/contato" element={<PublicContactPage />} />
              <Route path="/termos" element={<PublicTermsPage />} />
              <Route path="/privacidade" element={<PublicPrivacyPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SiteLayout>
        </BrowserRouter>
        <Toaster />
      </SiteSettingsProvider>
    </HelmetProvider>
  );
}
