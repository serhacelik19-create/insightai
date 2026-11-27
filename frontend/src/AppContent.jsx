import React, { useState } from 'react';
import { Routes, Route, Navigate, useOutletContext } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import UploadCenter from './pages/UploadCenter';
import Reports from './pages/Reports';
import ProfileSettings from './pages/ProfileSettings';
import AuthModal from './components/AuthModal';
import PersonnelManager from './pages/PersonnelManager';
import MenuManager from './pages/MenuManager';
import SidebarLayout from './components/SidebarLayout';
import ScenarioAnalysis from './components/ScenarioAnalysis';

import './App.css';

const scenarioPageModules = import.meta.glob('./pages/ScenariosPage.jsx', { eager: true });
const ScenariosPage = scenarioPageModules['./pages/ScenariosPage.jsx']?.default || null;

function ScenariosRoute() {
  const context = useOutletContext() || {};
  if (ScenariosPage) {
    return <ScenariosPage />;
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">What-If Simulator</h1>
          <p className="page-subtitle">
            Model cost reductions, price adjustments, hiring plans, and profit targets before committing.
          </p>
        </div>
      </div>
      <div className="card">
        <ScenarioAnalysis
          financialRecords={context.financialRecords || []}
          topProducts={context.topProducts || []}
          currency={context.currency || 'USD'}
        />
      </div>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, loading } = useAuth();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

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
        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Loading workspace...</span>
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
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="upload" element={<UploadCenter />} />
        <Route path="scenarios" element={<ScenariosRoute />} />
        <Route path="menu" element={<MenuManager />} />
        <Route path="personnel" element={<PersonnelManager />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<ProfileSettings />} />
        <Route index element={<Navigate to="/app/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
    </Routes>
  );
}

export default AppContent;
