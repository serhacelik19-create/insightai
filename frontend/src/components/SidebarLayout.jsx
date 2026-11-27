import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  UploadCloud,
  SlidersHorizontal,
  Users,
  Utensils,
  BarChart3,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { formatCurrency } from '../utils/format';
import ChatBot from './ChatBot';
import OnboardingWizard from './OnboardingWizard';

const BUSINESS_TYPE_LABELS = {
  restaurant: 'Restaurant & Cafe',
  ecommerce: 'E-Commerce',
  b2b: 'B2B / SaaS',
  general: 'General Retail',
};

function SidebarLayout() {
  const { isAuthenticated, user, logout, updateProfileState } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [onboardingComplete, setOnboardingComplete] = useState(
    localStorage.getItem('onboarding_complete') === 'true'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [chatMessages, setChatMessages] = useState([
    {
      role: 'ai',
      content:
        'Hello! I am InsightAI, your SME financial co-pilot. Ask me about cash runway, profit margins, expenses, or product performance.',
    },
  ]);
  const [chatOpen, setChatOpen] = useState(false);

  const [financialRecords, setFinancialRecords] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [menu, setMenu] = useState([]);
  const [aiInsights, setAiInsights] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleLogout = useCallback(() => {
    logout();
    setOnboardingComplete(false);
    setFinancialRecords([]);
    setTopProducts([]);
    setPersonnel([]);
    setMenu([]);
    setAiInsights([]);
    setAnalyticsSummary(null);
  }, [logout]);

  const fetchData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const [profile, data, pData, mData, summaryData] = await Promise.all([
        api.getProfile(),
        api.getData(),
        api.getPersonnel().catch(() => []),
        api.getMenu().catch(() => []),
        api.getAnalyticsSummary().catch(() => null),
      ]);

      updateProfileState({
        businessName: profile.business_name || 'My Business',
        businessType: profile.business_type || 'general',
        email: profile.email || '',
        currency: profile.currency || 'USD',
        cashBalance: Number(profile.cash_balance ?? 0),
      });

      const records = data?.records || [];
      setFinancialRecords(records);
      setTopProducts(data?.products || []);
      setPersonnel(Array.isArray(pData) ? pData : []);
      setMenu(Array.isArray(mData) ? mData : []);
      setAnalyticsSummary(summaryData);

      if (records.length > 0 && localStorage.getItem('onboarding_complete') !== 'true') {
        localStorage.setItem('onboarding_complete', 'true');
        setOnboardingComplete(true);
      }
    } catch (err) {
      console.warn('Failed to fetch workspace data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, updateProfileState]);

  const triggerAnalysis = useCallback(
    async (force = false) => {
      if (!isAuthenticated) return;
      try {
        const result = await api.analyze(force);
        setAiInsights(result.insights || []);
      } catch (err) {
        console.warn('Failed to retrieve financial analysis:', err);
      }
    },
    [isAuthenticated]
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

  const currency = user.currency || 'USD';
  const cashBalance = Number(user.cashBalance || 0);
  const overtimeWorkers = personnel.filter((p) => Number(p.overtime_hours) > 0);

  const outletContext = {
    businessName: user.businessName,
    businessType: user.businessType,
    email: user.email,
    currency,
    cashBalance,
    financialRecords,
    topProducts,
    aiInsights,
    analyticsSummary,
    personnel,
    menu,
    setChatOpen,
    triggerAnalysis,
    fetchData,
    isLoading,
  };

  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="dashboard-layout">
      {isAuthenticated && !onboardingComplete && (
        <OnboardingWizard
          businessName={user.businessName}
          businessType={user.businessType}
          currency={currency}
          cashBalance={cashBalance}
          onDataLoaded={fetchData}
          onComplete={() => {
            setOnboardingComplete(true);
            localStorage.setItem('onboarding_complete', 'true');
          }}
        />
      )}

      {mobileNavOpen && (
        <div className="modal-overlay show" onClick={closeMobileNav} />
      )}

      <aside className={`sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-brand">
            <div className="logo-icon-box">I</div>
            <div className="logo-text-group">
              <span className="logo-text">InsightAI</span>
              <span className="logo-subtext">Financial Co-Pilot</span>
            </div>
          </div>
          <button
            type="button"
            className="close-chat-btn"
            onClick={closeMobileNav}
            style={{ display: mobileNavOpen ? 'inline-flex' : 'none' }}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-menu" aria-label="Workspace navigation">
          <div className="sidebar-section-label">Workspace</div>

          <NavLink
            to="/app/dashboard"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={17} />
            <span>Overview</span>
          </NavLink>

          <NavLink
            to="/app/upload"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <UploadCloud size={17} />
            <span>Data &amp; Import</span>
          </NavLink>

          <NavLink
            to="/app/scenarios"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <SlidersHorizontal size={17} />
            <span>What-If Simulator</span>
          </NavLink>

          <div className="sidebar-section-label">Operations</div>

          <NavLink
            to="/app/personnel"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <Users size={17} />
            <span>Payroll &amp; Staff</span>
            {overtimeWorkers.length > 0 && (
              <span className="sidebar-badge danger-badge" title="Overtime logged">
                {overtimeWorkers.length}
              </span>
            )}
          </NavLink>

          {user.businessType === 'restaurant' && (
            <NavLink
              to="/app/menu"
              onClick={closeMobileNav}
              className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
            >
              <Utensils size={17} />
              <span>Menu &amp; Margin</span>
            </NavLink>
          )}

          <NavLink
            to="/app/reports"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <BarChart3 size={17} />
            <span>Reports &amp; Export</span>
          </NavLink>

          <div className="sidebar-section-label">Account</div>

          <NavLink
            to="/app/settings"
            onClick={closeMobileNav}
            className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
          >
            <Settings size={17} />
            <span>Settings</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <NavLink
            to="/app/settings"
            onClick={closeMobileNav}
            className="sidebar-cash-card"
            title="Update cash balance and currency in Settings"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Wallet size={14} className="text-muted" />
              <span className="sidebar-cash-label">Cash Balance</span>
            </div>
            <span className="sidebar-cash-value">
              {formatCurrency(cashBalance, currency)}
            </span>
          </NavLink>

          {overtimeWorkers.length > 0 && (
            <div className="sidebar-alert">
              <div className="alert-header">
                <AlertTriangle size={13} />
                <span>Overtime Alert</span>
              </div>
              <div className="alert-body">
                {overtimeWorkers.slice(0, 3).map((p, idx) => (
                  <div key={p.id || idx} className="alert-row">
                    <span>
                      {p.name} {p.surname ? `${p.surname[0]}.` : ''}
                    </span>
                    <span className="bold-text tabular-nums">{p.overtime_hours} hrs</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="sidebar-user-info">
            <div className="user-info-inner">
              <div className="user-avatar">
                {(user.businessName || 'M').charAt(0).toUpperCase()}
              </div>
              <div className="user-meta">
                <span className="user-name">{user.businessName}</span>
                <span className="user-role">
                  {BUSINESS_TYPE_LABELS[user.businessType] || 'General Retail'} &middot; {currency}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>

          <button type="button" className="logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header className="mobile-topbar">
          <div className="sidebar-brand">
            <div className="logo-icon-box">I</div>
            <span className="logo-text">InsightAI</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={16} />
              <span>Menu</span>
            </button>
          </div>
        </header>

        <main className="main-content-area">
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
