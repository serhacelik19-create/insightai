import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  SlidersHorizontal,
  Users,
  Utensils,
  Wallet,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  CheckCircle2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const CAPABILITIES = [
  {
    icon: Wallet,
    tag: 'CASH & RUNWAY',
    title: 'Cash Runway & Break-Even Radar',
    desc: 'Track monthly net cash flow, fixed vs. variable cost ratios, break-even revenue targets, and 3-month projections from your real records.',
  },
  {
    icon: FileSpreadsheet,
    tag: 'GUIDED IMPORT',
    title: 'CSV & Excel Column Mapping',
    desc: 'Preview spreadsheet headers before importing, map mismatched columns interactively, and choose whether to merge or replace existing periods.',
  },
  {
    icon: SlidersHorizontal,
    tag: 'SIMULATOR',
    title: 'Deterministic What-If Scenarios',
    desc: 'Model price adjustments with demand elasticity, hiring impact, expense reductions, product removals, or exact revenue needed for a target profit.',
  },
  {
    icon: Users,
    tag: 'PAYROLL',
    title: 'Staff Payroll & Overtime Tracking',
    desc: 'Monitor base salaries, overtime hours, and total monthly payroll commitments—and sync payroll cleanly to a chosen period.',
  },
  {
    icon: Utensils,
    tag: 'HOSPITALITY',
    title: 'Menu Engineering & Plate Margins',
    desc: 'Dedicated restaurant workspace to compare menu item prices against ingredient costs and spot high-cost items eating into gross profit.',
  },
  {
    icon: BarChart3,
    tag: 'REPORTING',
    title: 'Sector Benchmarks & Exports',
    desc: 'Compare your margins and expense ratios against industry baselines for retail, hospitality, e-commerce, or B2B, and export to PDF or Excel.',
  },
];

const FAQS = [
  {
    question: 'What data do I need to get started?',
    answer:
      'You can start in seconds by loading the built-in demo dataset, or upload any CSV/Excel sheet with monthly revenue and expense columns. You can also enter individual monthly records and products manually.',
  },
  {
    question: 'Does InsightAI invent missing cost breakdowns?',
    answer:
      'No. If your spreadsheet only includes total expenses without rent, payroll, marketing, or material splits, InsightAI records the uncategorized remainder honestly instead of fabricating percentages.',
  },
  {
    question: 'Which currencies are supported?',
    answer:
      'You can configure USD ($), TRY (₺), or EUR (€) in Settings or during sign-up, along with your current cash balance for runway calculations.',
  },
  {
    question: 'Do the What-If Simulator and reports work without an external AI key?',
    answer:
      'Yes. All cash runway, break-even, benchmark, forecast, and scenario math runs deterministically on your own numbers. Optional AI commentary enriches summaries when configured.',
  },
];

function LandingPage({ handleOpenAuth }) {
  const { theme, toggleTheme } = useTheme();
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', minHeight: '100vh' }}>
      {/* Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-color)',
          padding: '0.95rem 2rem',
        }}
      >
        <div
          style={{
            maxWidth: 1180,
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => handleOpenAuth('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleOpenAuth('register')}
            >
              <span>Get Started</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section
        style={{
          padding: '4.5rem 2rem 4rem',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
            <div
              className="badge badge-neutral"
              style={{ marginBottom: '1.25rem', padding: '0.35rem 0.85rem' }}
            >
              Financial clarity for independent SMEs &amp; hospitality operators
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.2rem, 4.8vw, 3.5rem)',
                fontWeight: 800,
                letterSpacing: '-0.035em',
                lineHeight: 1.1,
                marginBottom: '1.25rem',
              }}
            >
              Know your runway, margins, and break-even point before month-end.
            </h1>

            <p
              style={{
                fontSize: '1.08rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.65,
                maxWidth: 640,
                margin: '0 auto 2rem',
              }}
            >
              Turn monthly spreadsheets, payroll rosters, and product costs into an honest
              financial workspace—built for retail, restaurants, e-commerce, and B2B teams.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '0.75rem',
              }}
            >
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => handleOpenAuth('register')}
              >
                <span>Create Free Workspace</span>
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg"
                onClick={() => handleOpenAuth('login')}
              >
                Sign In to Existing Ledger
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '1.5rem',
                marginTop: '2rem',
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={14} className="text-success" />
                Supports USD, TRY &amp; EUR
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={14} className="text-success" />
                Includes Sample Demo Dataset
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={14} className="text-success" />
                CSV / Excel Column Mapping
              </span>
            </div>
          </div>

          {/* Honest Workspace Preview */}
          <div
            className="card"
            style={{
              marginTop: '3.25rem',
              padding: 0,
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderBottom: '1px solid var(--border-color)',
                padding: '0.75rem 1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.78rem',
              }}
            >
              <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                Sample Workspace Preview &middot; Harbor Bistro
              </span>
              <span className="badge badge-neutral">Illustrative Numbers</span>
            </div>

            <div
              style={{
                padding: '1.5rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '1rem',
              }}
            >
              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Cash Runway</span>
                  <span className="badge badge-success">Healthy</span>
                </div>
                <div className="kpi-value">8.4 mo</div>
                <div className="kpi-meta">
                  <span>Cash: $42,000</span>
                  <span>Avg burn: $5,000/mo</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Monthly Break-Even</span>
                  <span className="badge badge-primary">118% Covered</span>
                </div>
                <div className="kpi-value">$38,400</div>
                <div className="kpi-meta">
                  <span>Latest rev: $45,200</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Net Profit Margin</span>
                  <span className="kpi-trend up">+2.1%</span>
                </div>
                <div className="kpi-value">15.1%</div>
                <div className="kpi-meta">
                  <span>Sector avg: 12.0%</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Monthly Payroll</span>
                  <span className="badge badge-warning">6 hrs OT</span>
                </div>
                <div className="kpi-value">$14,850</div>
                <div className="kpi-meta">
                  <span>7 active staff</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section style={{ padding: '4.5rem 2rem', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ maxWidth: 640, marginBottom: '2.75rem' }}>
            <div className="badge badge-primary" style={{ marginBottom: '0.75rem' }}>
              Core Workspace Modules
            </div>
            <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)', marginBottom: '0.6rem' }}>
              Built around real small-business decisions
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem' }}>
              Every figure traces back to your uploaded sheets, payroll entries, or product costs—no
              inflated metrics or synthetic guesswork.
            </p>
          </div>

          <div className="grid-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.title} className="card card-interactive">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '1rem',
                    }}
                  >
                    <div className="kpi-icon accent" style={{ width: 34, height: 34 }}>
                      <Icon size={17} />
                    </div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.07em',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {cap.tag}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: '0.45rem' }}>{cap.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {cap.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        style={{
          padding: '4.5rem 2rem',
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div style={{ maxWidth: 780, margin: '0 auto' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1.75rem', textAlign: 'center' }}>
            Frequently Asked Questions
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className="card"
                  style={{ padding: 0, overflow: 'hidden' }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '1.1rem 1.25rem',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-main)',
                      fontWeight: 600,
                      fontSize: '0.95rem',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp size={17} className="text-muted" />
                    ) : (
                      <ChevronDown size={17} className="text-muted" />
                    )}
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: '0 1.25rem 1.1rem',
                        fontSize: '0.9rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.6,
                        borderTop: '1px solid var(--border-light)',
                        paddingTop: '0.85rem',
                      }}
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '2.5rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          InsightAI &mdash; SME Financial Co-Pilot
        </div>
        <div style={{ fontSize: '0.78rem', marginTop: '0.35rem' }}>
          Multi-tenant isolated ledger &middot; Deterministic cash &amp; margin analytics
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
