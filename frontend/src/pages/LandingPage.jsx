import React, { useState } from 'react';
import { ArrowRight, Sun, Moon, ChevronDown, ChevronUp } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

function LandingPage({ handleOpenAuth }) {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [openFaq, setOpenFaq] = useState(null);

  const pillars = t('landing.pillars') || [];
  const faqs = t('landing.faqs') || [];

  return (
    <div style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', minHeight: '100vh' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-color)',
          padding: '0.9rem 1.75rem',
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div className="sidebar-brand">
            <div className="logo-icon-box">I</div>
            <div className="logo-text-group">
              <span className="logo-text">InsightAI</span>
              <span className="logo-subtext">SME Financial Co-Pilot</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div className="lang-pill" role="group" aria-label={t('nav.language')}>
              <button
                type="button"
                className={`lang-pill-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-pill-btn ${lang === 'tr' ? 'active' : ''}`}
                onClick={() => setLang('tr')}
              >
                TR
              </button>
            </div>

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? t('nav.themeDark') : t('nav.themeLight')}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => handleOpenAuth('login')}
            >
              {t('landing.ctaSignIn')}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleOpenAuth('register')}
            >
              <span>{t('landing.ctaStart')}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section
          style={{
            padding: '5rem 1.75rem 4.5rem',
            borderBottom: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
            <span className="badge badge-neutral" style={{ marginBottom: '1.25rem' }}>
              {t('landing.badge')}
            </span>

            <h1
              style={{
                fontSize: 'clamp(2.1rem, 4.4vw, 3.25rem)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                lineHeight: 1.12,
                marginBottom: '1.15rem',
              }}
            >
              {t('landing.heroTitle')}
            </h1>

            <p
              style={{
                fontSize: '1.05rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.65,
                maxWidth: 600,
                margin: '0 auto 2rem',
              }}
            >
              {t('landing.heroSubtitle')}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => handleOpenAuth('register')}
              >
                <span>{t('landing.ctaStart')}</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => handleOpenAuth('login')}
              >
                {t('landing.ctaSignIn')}
              </button>
            </div>
          </div>
        </section>

        <section style={{ padding: '4rem 1.75rem', maxWidth: 1080, margin: '0 auto' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {pillars.map((item, idx) => (
              <article key={idx} className="card">
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    marginBottom: '0.65rem',
                  }}
                >
                  {item.tag}
                </div>
                <h2 className="card-title" style={{ marginBottom: '0.45rem' }}>
                  {item.title}
                </h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section style={{ padding: '1rem 1.75rem 4.5rem', maxWidth: 760, margin: '0 auto' }}>
          <h2
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              marginBottom: '1.25rem',
            }}
          >
            {t('landing.faqTitle')}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="card" style={{ padding: '1rem 1.25rem' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-main)',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {isOpen && (
                    <p
                      style={{
                        marginTop: '0.65rem',
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.6,
                      }}
                    >
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--border-color)',
          padding: '1.5rem 1.75rem',
          textAlign: 'center',
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
        }}
      >
        {t('landing.footerNote')}
      </footer>
    </div>
  );
}

export default LandingPage;
