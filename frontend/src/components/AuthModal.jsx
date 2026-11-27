import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function AuthModal({ isOpen, onClose, initialMode = 'login' }) {
  const { login, register } = useAuth();
  const [authMode, setAuthMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('general');
  const [currency, setCurrency] = useState('USD');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthMode(initialMode || 'login');
      setError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (authMode === 'register') {
        const cleanName = businessName.trim() || 'My Business';
        await register(email, password, cleanName, businessType, currency, 0);
        await login(email, password);
        onClose();
      } else {
        await login(email, password);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.');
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
            alignItems: 'center',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
              {authMode === 'login' ? 'Sign In to InsightAI' : 'Create Business Workspace'}
            </h3>
            <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
              {authMode === 'login'
                ? 'Access your financial ledger and analytics.'
                : 'Set up your isolated SME workspace in seconds.'}
            </p>
          </div>
          <button
            type="button"
            className="close-chat-btn"
            onClick={onClose}
            aria-label="Close modal"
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
                  Business Name
                </label>
                <input
                  id="auth-business-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g., Harbor Cafe or Acme Retail"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-industry">
                    Industry
                  </label>
                  <select
                    id="auth-industry"
                    className="select-input"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                  >
                    <option value="general">General Retail</option>
                    <option value="restaurant">Restaurant &amp; Cafe</option>
                    <option value="ecommerce">E-Commerce Store</option>
                    <option value="b2b">B2B / SaaS</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="auth-currency">
                    Reporting Currency
                  </label>
                  <select
                    id="auth-currency"
                    className="select-input"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="TRY">TRY (₺)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Work Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder="Minimum 6 characters"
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
              ? 'Please wait...'
              : authMode === 'login'
                ? 'Sign In'
                : 'Create Workspace'}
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
                New to InsightAI?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthMode('register');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-accent)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                  }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthMode('login');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-accent)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                  }}
                >
                  Sign in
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
