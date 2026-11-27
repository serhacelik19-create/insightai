import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Building2, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { getCurrencySymbol, formatCurrency } from '../utils/format';

function ProfileSettings() {
  const { user, updateProfileState } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const outlet = useOutletContext() || {};
  const { fetchData } = outlet;

  const [businessName, setBusinessName] = useState(user?.businessName || '');
  const [businessType, setBusinessType] = useState(user?.businessType || 'general');
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [cashBalance, setCashBalance] = useState(String(user?.cashBalance ?? 0));
  const [language, setLanguage] = useState(user?.language || lang || 'en');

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
    setLanguage(user?.language || lang || 'en');
    if (user?.email) {
      setUserEmail(user.email);
    }
  }, [user, lang]);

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
        language,
      });

      setLang(language);
      updateProfileState({
        businessName: businessName.trim(),
        businessType,
        currency,
        cashBalance: numericCash,
        language,
      });

      if (typeof fetchData === 'function') {
        await fetchData();
      }

      setProfileStatus({
        type: 'success',
        text: t('settings.profileSaved'),
      });
      setTimeout(() => setProfileStatus(null), 4000);
    } catch (err) {
      setProfileStatus({
        type: 'danger',
        text: err.message || t('settings.profileError'),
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
        text: t('settings.credentialsSaved'),
      });
      setTimeout(() => setCredStatus(null), 4000);
    } catch (err) {
      setCredStatus({
        type: 'danger',
        text: err.message || t('settings.credentialsError'),
      });
    } finally {
      setCredLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '860px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('settings.title')}</h1>
          <p className="page-subtitle">{t('settings.subtitle')}</p>
        </div>
        <span className="badge badge-neutral tabular-nums">
          {t('settings.activeBaseline')}: {formatCurrency(Number(cashBalance) || 0, currency)}
        </span>
      </div>

      <section className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div className="kpi-icon primary">
              <Building2 size={16} />
            </div>
            <div>
              <h2 className="card-title">{t('settings.profileSectionTitle')}</h2>
              <p className="card-subtitle">{t('settings.profileSectionSubtitle')}</p>
            </div>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleSaveProfile}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="b_name">
                {t('settings.businessName')}
              </label>
              <input
                type="text"
                id="b_name"
                className="form-input"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_type">
                {t('settings.industry')}
              </label>
              <select
                id="b_type"
                className="select-input"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
              >
                <option value="general">{t('common.industries.general')}</option>
                <option value="restaurant">{t('common.industries.restaurant')}</option>
                <option value="ecommerce">{t('common.industries.ecommerce')}</option>
                <option value="b2b">{t('common.industries.b2b')}</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_currency">
                {t('settings.currency')}
              </label>
              <select
                id="b_currency"
                className="select-input"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="USD">{t('common.currencies.USD')}</option>
                <option value="TRY">{t('common.currencies.TRY')}</option>
                <option value="EUR">{t('common.currencies.EUR')}</option>
              </select>
              <span className="form-hint">{t('settings.currencyHint')}</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_cash_balance">
                {t('settings.cashBalance')}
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
                />
              </div>
              <span className="form-hint">{t('settings.cashHint')}</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="b_language">
                {t('settings.language')}
              </label>
              <select
                id="b_language"
                className="select-input"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English (EN)</option>
                <option value="tr">Türkçe (TR)</option>
              </select>
              <span className="form-hint">{t('settings.languageHint')}</span>
            </div>
          </div>

          {profileStatus && (
            <div className={`alert alert-${profileStatus.type}`}>
              {profileStatus.type === 'success' ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertCircle size={16} />
              )}
              <span>{profileStatus.text}</span>
            </div>
          )}

          <div>
            <button type="submit" className="btn btn-primary" disabled={profileLoading}>
              {profileLoading ? t('settings.saving') : t('settings.saveProfile')}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div className="kpi-icon">
              <KeyRound size={16} />
            </div>
            <div>
              <h2 className="card-title">{t('settings.credentialsTitle')}</h2>
              <p className="card-subtitle">{t('settings.credentialsSubtitle')}</p>
            </div>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleSaveCredentials}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="u_email">
                {t('settings.email')}
              </label>
              <input
                type="email"
                id="u_email"
                className="form-input"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u_pass">
                {t('settings.newPassword')}
              </label>
              <input
                type="password"
                id="u_pass"
                className="form-input"
                placeholder={t('settings.passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
              />
            </div>
          </div>

          {credStatus && (
            <div className={`alert alert-${credStatus.type}`}>
              {credStatus.type === 'success' ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertCircle size={16} />
              )}
              <span>{credStatus.text}</span>
            </div>
          )}

          <div>
            <button type="submit" className="btn btn-secondary" disabled={credLoading}>
              {credLoading ? t('settings.saving') : t('settings.saveCredentials')}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ProfileSettings;
