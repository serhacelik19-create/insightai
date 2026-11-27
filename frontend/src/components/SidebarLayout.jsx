import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  SlidersHorizontal,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { formatCurrency } from '../utils/format';
import ChatBot from './ChatBot';

function SidebarLayout() {
  const { isAuthenticated, user, logout, updateProfileState } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatOpen, setChatOpen] = useState(false);

  const [financialRecords, setFinancialRecords] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [aiInsights, setAiInsights] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleLogout = useCallback(() => {
    logout();
    setFinancialRecords([]);
    setTopProducts([]);
    setAiInsights([]);
    setAnalyticsSummary(null);
  }, [logout]);

  const fetchData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const [profile, data, summaryData] = await Promise.all([
        api.getProfile(),
        api.getData(),
        api.getAnalyticsSummary(lang).catch(() => null),
      ]);

      const profileLang = profile.language === 'tr' ? 'tr' : 'en';
      updateProfileState({
        businessName: profile.business_name || 'My Business',
        businessType: profile.business_type || 'general',
        email: profile.email || '',
        currency: profile.currency || 'USD',
        cashBalance: Number(profile.cash_balance ?? 0),
        language: profileLang,
      });

      setFinancialRecords(data?.records || []);
      setTopProducts(data?.products || []);
      setAnalyticsSummary(summaryData);
    } catch (err) {
      console.warn('Failed to fetch workspace data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, lang, updateProfileState]);

  const triggerAnalysis = useCallback(
    async (force = false) => {
      if (!isAuthenticated) return;
      try {
        const result = await api.analyze(force, lang);
        setAiInsights(result.insights || []);
      } catch (err) {
        console.warn('Failed to retrieve financial analysis:', err);
      }
    },
    [isAuthenticated, lang]
  );

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated, fetchData]);

  useEffect(() => {
    if (isAuthenticated && financialRecords.length > 0) {
      triggerAnalysis(false);
    } else if (financialRecords.length === 0) {
      setAiInsights([]);
    }
  }, [financialRecords.length, isAuthenticated, triggerAnalysis]);

  const handleSwitchLanguage = async (nextLang) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    updateProfileState({ language: nextLang });
    if (isAuthenticated) {
      try {
        await api.updateProfile({
          business_name: user.businessName,
          business_type: user.businessType,
          language: nextLang,
        });
      } catch (err) {
        console.warn('Failed to persist language preference:', err);
      }
    }
  };

  const currency = user.currency || 'USD';
  const cashBalance = Number(user.cashBalance || 0);

  const outletContext = {
    businessName: user.businessName,
    businessType: user.businessType,
    email: user.email,
    currency,
    cashBalance,
    lang,
    financialRecords,
    topProducts,
    aiInsights,
    analyticsSummary,
    setChatOpen,
    triggerAnalysis,
    fetchData,
    isLoading,
  };

  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="dashboard-layout">
      {mobileNavOpen && <div className="modal-overlay show" onClick={closeMobileNav} />}

      <aside className={`sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-brand">
            <div className="logo-icon-box">I</div>
            <div className="logo-text-group">
              <span className="logo-text">InsightAI</span>
              <span className="logo-subtext">{user.businessName}</span>
            </div>
          </div>
          {mobileNavOpen && (
            <button
              type="button"
              className="close-chat-btn"
              onClick={closeMobileNav}
              aria-label={t('common.close')}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar-menu" aria-label={t('nav.workspace')}>
          <div className="sidebar-section-label">{t('nav.workspace')}</div>

          <NavLink
            to="/app/overview"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={17} />
            <span>{t('nav.overview')}</span>
          </NavLink>

          <NavLink
            to="/app/ledger"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <BookOpen size={17} />
            <span>{t('nav.ledger')}</span>
          </NavLink>

          <NavLink
            to="/app/simulator"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <SlidersHorizontal size={17} />
            <span>{t('nav.simulator')}</span>
          </NavLink>

          <NavLink
            to="/app/settings"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <Settings size={17} />
            <span>{t('nav.settings')}</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-baseline">
            <span className="sidebar-baseline-label">
              {t('nav.cashBaseline')} · {currency}
            </span>
            <span className="sidebar-baseline-value tabular-nums">
              {formatCurrency(cashBalance, currency)}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'flex-start' }}
            onClick={() => {
              closeMobileNav();
              setChatOpen(true);
            }}
          >
            <Sparkles size={15} className="text-accent" />
            <span>{t('nav.aiAdvisor')}</span>
          </button>

          <div className="sidebar-controls-row">
            <div className="lang-pill" role="group" aria-label={t('nav.language')}>
              <button
                type="button"
                className={`lang-pill-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => handleSwitchLanguage('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-pill-btn ${lang === 'tr' ? 'active' : ''}`}
                onClick={() => handleSwitchLanguage('tr')}
              >
                TR
              </button>
            </div>

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? t('nav.themeDark') : t('nav.themeLight')}
              title={theme === 'light' ? t('nav.themeDark') : t('nav.themeLight')}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
              title={t('nav.signOut')}
            >
              <LogOut size={15} />
              <span>{t('nav.signOut')}</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>
          <span className="logo-text">{user.businessName}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setChatOpen(true)}
          >
            <Sparkles size={14} className="text-accent" />
            <span>{t('nav.aiAdvisor')}</span>
          </button>
        </header>

        <main style={{ flex: 1 }}>
          <Outlet context={outletContext} />
        </main>
      </div>

      <ChatBot
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={chatMessages}
        setMessages={setChatMessages}
        financialRecords={financialRecords}
        currency={currency}
      />
    </div>
  );
}

export default SidebarLayout;
