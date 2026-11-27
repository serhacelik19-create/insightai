import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';

import LandingPage from './pages/LandingPage';
import ProfileSettings from './pages/ProfileSettings';
import AuthModal from './components/AuthModal';
import SidebarLayout from './components/SidebarLayout';

import './App.css';

const pageModules = import.meta.glob('./pages/*.jsx', { eager: true });
const Dashboard = pageModules['./pages/Dashboard.jsx']?.default;
const UploadCenter = pageModules['./pages/UploadCenter.jsx']?.default;
const ScenariosPage = pageModules['./pages/ScenariosPage.jsx']?.default;

function PageFallback({ title }) {
  const { t } = useLanguage();
  return (
    <div className="page-container">
      <div className="empty-state">
        <h2 className="card-title">{title}</h2>
        <p className="text-muted">{t('common.loading')}</p>
      </div>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, loading, user } = useAuth();
  const { setLang, t } = useLanguage();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  useEffect(() => {
    if (isAuthenticated && user?.language) {
      setLang(user.language);
    }
  }, [isAuthenticated, user?.language, setLang]);

  const handleOpenAuth = (mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          backgroundColor: 'var(--bg-main)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="logo-icon-box">I</div>
        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{t('common.loading')}</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <Routes>
          <Route path="/" element={<LandingPage handleOpenAuth={handleOpenAuth} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialMode={authModalMode}
        />
      </>
    );
  }

  return (
    <Routes>
      <Route path="/app" element={<SidebarLayout />}>
        <Route
          path="overview"
          element={Dashboard ? <Dashboard /> : <PageFallback title={t('nav.overview')} />}
        />
        <Route
          path="ledger"
          element={UploadCenter ? <UploadCenter /> : <PageFallback title={t('nav.ledger')} />}
        />
        <Route
          path="simulator"
          element={ScenariosPage ? <ScenariosPage /> : <PageFallback title={t('nav.simulator')} />}
        />
        <Route path="settings" element={<ProfileSettings />} />
        <Route path="dashboard" element={<Navigate to="/app/overview" replace />} />
        <Route index element={<Navigate to="/app/overview" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/overview" replace />} />
    </Routes>
  );
}

export default AppContent;
