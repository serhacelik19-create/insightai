import React, { useState } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Sliders, UploadCloud, RefreshCw, ListTodo, AlertCircle } from 'lucide-react';
import ScenarioAnalysis from '../components/ScenarioAnalysis';
import { api } from '../services/api';
import { formatCurrency, formatPercent } from '../utils/format';

export default function ScenariosPage() {
  const {
    currency = 'USD',
    cashBalance = 0,
    financialRecords = [],
    topProducts = [],
    analyticsSummary,
    fetchData,
  } = useOutletContext() || {};

  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;
  const avgProfit = analyticsSummary?.totals?.avg_monthly_profit ?? (
    hasData
      ? financialRecords.reduce((sum, r) => sum + ((Number(r.revenue) || 0) - (Number(r.expenses) || 0)), 0) /
        financialRecords.length
      : 0
  );
  const profitMarginPct = analyticsSummary?.totals?.profit_margin_pct ?? 0;
  const breakEvenRev = analyticsSummary?.break_even?.break_even_revenue;

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    setDemoError('');
    try {
      await api.loadDemoData();
      if (fetchData) await fetchData();
    } catch (err) {
      setDemoError(err.message || 'Could not load demo data.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sliders size={22} /> What-If Strategy Simulator
          </h1>
          <p className="page-subtitle">
            Test pricing, cost cuts, new hires, SKU removals, and profit targets against your real financial baseline.
          </p>
        </div>
        <div className="page-actions" style={{ display: 'flex', gap: '0.6rem' }}>
          <button type="button" className="btn btn-outline" onClick={() => navigate('/app/dashboard')}>
            <ListTodo size={15} /> View Action Board
          </button>
        </div>
      </div>

      {!hasData ? (
        <div className="card empty-state" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
          <Sliders size={36} style={{ color: 'var(--color-accent)', marginBottom: '0.75rem' }} />
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', color: 'var(--text-main)' }}>
            No Financial Baseline Available
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '460px', margin: '0 auto 1.5rem auto', lineHeight: 1.55 }}>
            Import your monthly records or load sample SME data first so scenarios calculate against actual revenue, expenses, and products.
          </p>
          {demoError && (
            <div className="alert alert-danger" style={{ maxWidth: '420px', margin: '0 auto 1rem auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={15} />
              <span>{demoError}</span>
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/app/upload')}>
              <UploadCloud size={15} /> Upload Financial Data
            </button>
            <button type="button" className="btn btn-outline" onClick={handleLoadDemo} disabled={demoLoading}>
              <RefreshCw size={15} /> {demoLoading ? 'Loading Demo...' : 'Load Demo Data'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Baseline Context Strip */}
          <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
            <div className="kpi-card card" style={{ padding: '1rem 1.15rem' }}>
              <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Avg Monthly Net Profit
              </div>
              <div className="kpi-value tabular-nums" style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.35rem', color: avgProfit >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {formatCurrency(avgProfit, currency)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Avg Margin: {formatPercent(profitMarginPct)}
              </div>
            </div>

            <div className="kpi-card card" style={{ padding: '1rem 1.15rem' }}>
              <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Cash Reserve
              </div>
              <div className="kpi-value tabular-nums" style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.35rem', color: 'var(--text-main)' }}>
                {formatCurrency(cashBalance, currency)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                {analyticsSummary?.cash_runway?.status === 'cash_flow_positive'
                  ? 'Cash Flow Positive'
                  : analyticsSummary?.cash_runway?.runway_months !== undefined && analyticsSummary?.cash_runway?.runway_months !== null
                    ? `${analyticsSummary.cash_runway.runway_months} months runway`
                    : 'Configured in Settings'}
              </div>
            </div>

            <div className="kpi-card card" style={{ padding: '1rem 1.15rem' }}>
              <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Monthly Break-Even Revenue
              </div>
              <div className="kpi-value tabular-nums" style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.35rem', color: 'var(--text-main)' }}>
                {breakEvenRev !== undefined && breakEvenRev !== null
                  ? formatCurrency(breakEvenRev, currency)
                  : 'N/A'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                {topProducts.length} active tracked products
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: '1.25rem' }}>
            <ScenarioAnalysis
              financialRecords={financialRecords}
              topProducts={topProducts}
              currency={currency}
              analyticsSummary={analyticsSummary}
            />
          </div>
        </>
      )}
    </div>
  );
}
