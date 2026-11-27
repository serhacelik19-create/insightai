import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  UploadCloud,
  Database,
  ArrowRight,
  ArrowLeft,
  X,
  Check,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getCurrencySymbol } from '../utils/format';

function OnboardingWizard({
  isOpen = true,
  onClose,
  onComplete,
  onDataLoaded,
  businessName = 'My Business',
  businessType = 'general',
  currency: initialCurrency = 'USD',
  cashBalance: initialCashBalance = 0,
}) {
  const navigate = useNavigate();
  const { updateProfileState } = useAuth();

  const [currentStep, setCurrentStep] = useState(0);
  const [currency, setCurrency] = useState(initialCurrency || 'USD');
  const [cashBalance, setCashBalance] = useState(String(initialCashBalance ?? 0));
  const [savingProfile, setSavingProfile] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const finishWizard = () => {
    if (onComplete) onComplete();
    if (onClose) onClose();
  };

  const handleSaveBaselineAndNext = async () => {
    setError('');
    setSavingProfile(true);
    try {
      const numericCash = Number(cashBalance) || 0;
      await api.updateProfile({
        business_name: businessName,
        business_type: businessType,
        currency,
        cash_balance: numericCash,
      });
      updateProfileState({
        currency,
        cashBalance: numericCash,
      });
      setCurrentStep(1);
    } catch (err) {
      setError(err.message || 'Could not save baseline settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLoadDemo = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await api.loadDemoData();
      if (onDataLoaded) {
        await onDataLoaded();
      }
      setCurrentStep(2);
    } catch (err) {
      setError(err.message || 'Failed to load demo data.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleGoToUpload = () => {
    finishWizard();
    navigate('/app/upload');
  };

  const steps = ['Cash Baseline', 'Import Data', 'Ready'];
  const progressPercentage = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-card">
        <button
          type="button"
          onClick={finishWizard}
          className="close-chat-btn"
          style={{ position: 'absolute', top: '1rem', right: '1rem' }}
          title="Skip onboarding"
          aria-label="Skip onboarding"
        >
          <X size={18} />
        </button>

        <div className="onboarding-progress">
          <div
            style={{
              height: '100%',
              width: `${progressPercentage}%`,
              backgroundColor: 'var(--color-accent)',
              borderRadius: '9999px',
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        <div
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--text-muted)',
            marginBottom: '0.4rem',
          }}
        >
          Step {currentStep + 1} of {steps.length} &middot; {steps[currentStep]}
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
            <span>{error}</span>
          </div>
        )}

        {currentStep === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div className="kpi-icon accent" style={{ width: 40, height: 40 }}>
                <Wallet size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  Set Your Currency &amp; Cash Baseline
                </h3>
                <p className="text-secondary" style={{ fontSize: '0.86rem' }}>
                  Used to calculate cash runway and format figures across {businessName}.
                </p>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="onboard-currency">
                  Reporting Currency
                </label>
                <select
                  id="onboard-currency"
                  className="select-input"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="USD">USD ($)</option>
                  <option value="TRY">TRY (₺)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="onboard-cash">
                  Current Cash Balance
                </label>
                <div className="input-with-prefix">
                  <span className="input-prefix">{getCurrencySymbol(currency)}</span>
                  <input
                    id="onboard-cash"
                    type="number"
                    min="0"
                    step="any"
                    className="form-input tabular-nums"
                    placeholder="25000"
                    value={cashBalance}
                    onChange={(e) => setCashBalance(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '0.5rem',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost"
                onClick={finishWizard}
              >
                Skip for now
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSaveBaselineAndNext}
                disabled={savingProfile}
              >
                <span>{savingProfile ? 'Saving...' : 'Save & Continue'}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {currentStep === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                Load Your Financial Records
              </h3>
              <p className="text-secondary" style={{ fontSize: '0.86rem', marginTop: '0.25rem' }}>
                Start immediately with realistic sample data or import your own CSV / Excel spreadsheet.
              </p>
            </div>

            <div className="grid-2">
              <button
                type="button"
                onClick={handleLoadDemo}
                disabled={demoLoading}
                className="card card-interactive"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div className="kpi-icon accent">
                  <Database size={16} />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                  {demoLoading ? 'Loading Demo Data...' : 'Load Demo Data'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Populate sample monthly P&amp;L, products, and staff records to explore every tool right away.
                </div>
              </button>

              <button
                type="button"
                onClick={handleGoToUpload}
                className="card card-interactive"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div className="kpi-icon success">
                  <UploadCloud size={16} />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                  Upload CSV / Excel
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Preview headers, map columns interactively, or enter monthly numbers manually.
                </div>
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '0.25rem',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setCurrentStep(0)}
              >
                <ArrowLeft size={15} />
                <span>Back</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setCurrentStep(2)}
              >
                <span>Continue without data</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div className="kpi-icon success" style={{ width: 40, height: 40 }}>
                <Check size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  Workspace Ready
                </h3>
                <p className="text-secondary" style={{ fontSize: '0.86rem' }}>
                  Your ledger, simulator, and reporting tools are configured.
                </p>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--border-radius-md)',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={14} className="text-accent" />
                <span>
                  <strong style={{ color: 'var(--text-main)' }}>Overview:</strong> Track cash runway, break-even revenue, and 3-month projections.
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={14} className="text-accent" />
                <span>
                  <strong style={{ color: 'var(--text-main)' }}>What-If Simulator:</strong> Test price changes, hiring, and cost cuts before acting.
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={14} className="text-accent" />
                <span>
                  <strong style={{ color: 'var(--text-main)' }}>Reports &amp; Export:</strong> Filter periods and export PDF or Excel summaries.
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={finishWizard}
              >
                <span>Open Overview</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default OnboardingWizard;
