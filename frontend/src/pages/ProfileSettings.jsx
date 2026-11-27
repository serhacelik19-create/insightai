import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Building2, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getCurrencySymbol, formatCurrency } from '../utils/format';

function ProfileSettings() {
  const { user, updateProfileState } = useAuth();
  const outlet = useOutletContext() || {};
  const { fetchData } = outlet;

  const [businessName, setBusinessName] = useState(user?.businessName || '');
  const [businessType, setBusinessType] = useState(user?.businessType || 'general');
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [cashBalance, setCashBalance] = useState(String(user?.cashBalance ?? 0));

  const [userEmail, setUserEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileStatus, setProfileStatus] = useState(null);

  const [credLoading, setCredLoading] = useState(false);
  const [credStatus, setCredStatus] = useState(null);

  useEffect(() => {
    setBusinessName(user?.businessName || '');
    setBusinessType(user?.businessType || 'general');
    setCurrency(user?.currency || 'USD');
    setCashBalance(String(user?.cashBalance ?? 0));
    if (user?.email) {
      setUserEmail(user.email);
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileStatus(null);

    try {
      const numericCash = Number(cashBalance) || 0;
      await api.updateProfile({
        business_name: businessName.trim(),
        business_type: businessType,
        currency,
        cash_balance: numericCash,
      });

      updateProfileState({
        businessName: businessName.trim(),
        businessType,
        currency,
        cashBalance: numericCash,
      });

      if (typeof fetchData === 'function') {
        await fetchData();
      }

      setProfileStatus({
        type: 'success',
        text: 'Business profile, currency, and cash balance updated.',
      });
      setTimeout(() => setProfileStatus(null), 4000);
    } catch (err) {
      setProfileStatus({
        type: 'danger',
        text: err.message || 'Failed to update business settings.',
      });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveCredentials = async (e) => {
    e.preventDefault();
    setCredLoading(true);
    setCredStatus(null);

    try {
      await api.updateCredentials(userEmail.trim(), password);
      updateProfileState({ email: userEmail.trim() });
      setPassword('');
      setCredStatus({
        type: 'success',
        text: 'Account credentials updated successfully.',
      });
      setTimeout(() => setCredStatus(null), 4000);
    } catch (err) {
      setCredStatus({
        type: 'danger',
        text: err.message || 'Failed to update credentials.',
      });
    } finally {
      setCredLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '880px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Manage your business profile, reporting currency, cash baseline, and account security.
          </p>
        </div>
        <span className="badge badge-neutral tabular-nums">
          Active Baseline: {formatCurrency(Number(cashBalance) || 0, currency)}
        </span>
      </div>

      <section className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="kpi-icon primary">
              <Building2 size={16} />
            </div>
            <div>
              <h2 className="card-title">Business Profile &amp; Financial Baseline</h2>
              <p className="card-subtitle">
                Industry selection calibrates benchmarks and menu tools; cash balance drives runway calculations.
              </p>
            </div>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleSaveProfile}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="b_name">
                Business Name
              </label>
              <input
                type="text"
                id="b_name"
                className="form-input"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Harbor Cafe"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_type">
                Industry Sector
              </label>
              <select
                id="b_type"
                className="select-input"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
              >
                <option value="general">General Retail</option>
                <option value="restaurant">Restaurant &amp; Cafe</option>
                <option value="ecommerce">E-Commerce</option>
                <option value="b2b">B2B / SaaS</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_currency">
                Reporting Currency
              </label>
              <select
                id="b_currency"
                className="select-input"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="USD">USD ($) — US Dollar</option>
                <option value="TRY">TRY (₺) — Turkish Lira</option>
                <option value="EUR">EUR (€) — Euro</option>
              </select>
              <span className="form-hint">
                Formats all figures across dashboards, reports, and simulators.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_cash_balance">
                Current Cash Balance
              </label>
              <div className="input-with-prefix">
                <span className="input-prefix">{getCurrencySymbol(currency)}</span>
                <input
                  type="number"
                  id="b_cash_balance"
                  step="any"
                  min="0"
                  className="form-input tabular-nums"
                  value={cashBalance}
                  onChange={(e) => setCashBalance(e.target.value)}
                  placeholder="0"
                />
              </div>
              <span className="form-hint">
                Cash on hand used to compute monthly cash runway against net burn.
              </span>
            </div>
          </div>

          {profileStatus && (
            <div className={`alert ${profileStatus.type === 'success' ? 'alert-success' : 'alert-danger'}`}>
              {profileStatus.type === 'success' ? (
                <CheckCircle2 size={17} className="text-success" />
              ) : (
                <AlertCircle size={17} className="text-danger" />
              )}
              <span>{profileStatus.text}</span>
            </div>
          )}

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={profileLoading}
            >
              {profileLoading ? 'Saving Changes...' : 'Save Business Profile'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="kpi-icon accent">
              <KeyRound size={16} />
            </div>
            <div>
              <h2 className="card-title">Login Credentials</h2>
              <p className="card-subtitle">
                Update your sign-in email address or set a new password.
              </p>
            </div>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleSaveCredentials}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                className="form-input"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="name@company.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                New Password
              </label>
              <input
                type="password"
                id="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep current password"
                minLength={6}
              />
            </div>
          </div>

          {credStatus && (
            <div className={`alert ${credStatus.type === 'success' ? 'alert-success' : 'alert-danger'}`}>
              {credStatus.type === 'success' ? (
                <CheckCircle2 size={17} className="text-success" />
              ) : (
                <AlertCircle size={17} className="text-danger" />
              )}
              <span>{credStatus.text}</span>
            </div>
          )}

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={credLoading}
            >
              {credLoading ? 'Updating...' : 'Update Credentials'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ProfileSettings;
