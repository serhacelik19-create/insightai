import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

function AuthModal({ isOpen, onClose, initialMode = 'login' }) {
  const { login, register } = useAuth();
  const { lang, setLang, t } = useLanguage();

  const [authMode, setAuthMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('general');
  const [currency, setCurrency] = useState('USD');
  const [preferredLang, setPreferredLang] = useState(lang);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthMode(initialMode || 'login');
      setPreferredLang(lang);
      setError('');
    }
  }, [isOpen, initialMode, lang]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (authMode === 'register') {
        const cleanName = businessName.trim() || 'My Business';
        await register(email, password, cleanName, businessType, currency, 0, preferredLang);
        setLang(preferredLang);
        await login(email, password);
        onClose();
      } else {
        await login(email, password);
        onClose();
      }
    } catch (err) {
      setError(err.message || t('auth.errorFallback'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay show" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
              {authMode === 'login' ? t('auth.signInTitle') : t('auth.registerTitle')}
            </h3>
            <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
              {authMode === 'login' ? t('auth.signInSubtitle') : t('auth.registerSubtitle')}
            </p>
          </div>
          <button
            type="button"
            className="close-chat-btn"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="settings-form">
          {authMode === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-business-name">
                  {t('auth.businessName')}
                </label>
                <input
                  id="auth-business-name"
                  type="text"
                  className="form-input"
                  placeholder={t('auth.businessPlaceholder')}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-industry">
                    {t('auth.industry')}
                  </label>
                  <select
                    id="auth-industry"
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
                  <label className="form-label" htmlFor="auth-currency">
                    {t('auth.currency')}
                  </label>
                  <select
                    id="auth-currency"
                    className="select-input"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="USD">{t('common.currencies.USD')}</option>
                    <option value="TRY">{t('common.currencies.TRY')}</option>
                    <option value="EUR">{t('common.currencies.EUR')}</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-language">
                  {t('auth.language')}
                </label>
                <select
                  id="auth-language"
                  className="select-input"
                  value={preferredLang}
                  onChange={(e) => setPreferredLang(e.target.value)}
                >
                  <option value="en">English (EN)</option>
                  <option value="tr">Türkçe (TR)</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              {t('auth.email')}
            </label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              {t('auth.password')}
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '0.25rem' }}
            disabled={loading}
          >
            {loading
              ? t('auth.pleaseWait')
              : authMode === 'login'
                ? t('auth.submitLogin')
                : t('auth.submitRegister')}
          </button>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
              marginTop: '0.25rem',
            }}
          >
            {authMode === 'login' ? (
              <>
                {t('auth.newToInsight')}{' '}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.1rem 0.35rem', color: 'var(--accent)' }}
                  onClick={() => {
                    setError('');
                    setAuthMode('register');
                  }}
                >
                  {t('auth.switchRegister')}
                </button>
              </>
            ) : (
              <>
                {t('auth.alreadyHaveAccount')}{' '}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.1rem 0.35rem', color: 'var(--accent)' }}
                  onClick={() => {
                    setError('');
                    setAuthMode('login');
                  }}
                >
                  {t('auth.switchLogin')}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default AuthModal;
