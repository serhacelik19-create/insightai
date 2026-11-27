import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useDeferredRender } from '../hooks/useDeferredRender';
import {
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle,
  Info,
  Activity,
  BarChart3,
  FileSpreadsheet,
  RefreshCw,
  MessageSquare,
  ListTodo,
  Sliders,
  UploadCloud,
  Scale,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

import { api } from '../services/api';
import { formatCurrency, formatPercent, formatCompactNumber, formatPeriod } from '../utils/format';
import ExpenseBreakdown from '../components/ExpenseBreakdown';
import ProductMatrix from '../components/ProductMatrix';
import ActionTracker from '../components/ActionTracker';
import CashFlowGauge from '../components/CashFlowGauge';
import HealthScore from '../components/HealthScore';

function DashboardTooltip({ active, payload, label, currency }) {
  if (!active || !payload || !payload.length) return null;

  const row = payload[0]?.payload || {};
  const isProjected = Boolean(row.is_projection);
  const rev = isProjected ? row.projected_revenue : row.revenue;
  const exp = isProjected ? row.projected_expenses : row.expenses;
  const profit = (Number(rev) || 0) - (Number(exp) || 0);
  const margin = Number(rev) > 0 ? (profit / Number(rev)) * 100 : 0;

  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--border-radius-sm)',
        padding: '0.65rem 0.9rem',
        boxShadow: 'var(--shadow-md)',
        fontSize: '0.78rem',
      }}
    >
      <div
        style={{
          fontWeight: 700,
          marginBottom: '0.35rem',
          color: 'var(--text-main)',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <span>{formatPeriod(label, 'short')}</span>
        {isProjected && (
          <span className="badge badge-primary" style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem' }}>
            Forecast
          </span>
        )}
      </div>
      <div className="tabular-nums" style={{ display: 'flex', flexDirection: 'column', gap: '0.22rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1.25rem', color: 'var(--color-accent)' }}>
          <span>Revenue:</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(rev ?? 0, currency)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1.25rem', color: 'var(--color-danger)' }}>
          <span>Expenses:</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(exp ?? 0, currency)}</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '1.25rem',
            color: profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
            fontWeight: 700,
            borderTop: '1px solid var(--border-color)',
            paddingTop: '0.3rem',
            marginTop: '0.15rem',
          }}
        >
          <span>Net Margin:</span>
          <span>{formatPercent(margin)}</span>
        </div>
      </div>
    </div>
  );
}

function BenchmarkCard({ benchmarkComparison }) {
  if (!benchmarkComparison) return null;

  const { industry_name, benchmarks, actuals, comparisons } = benchmarkComparison;
  const rows = [];

  if (Array.isArray(comparisons)) {
    comparisons.forEach((item) => {
      rows.push({
        label: item.label || item.metric || 'Metric',
        actual: item.actual,
        benchmark: item.benchmark,
        status: item.status || 'neutral',
        unit: item.unit || '%',
      });
    });
  } else if (comparisons && typeof comparisons === 'object') {
    Object.entries(comparisons).forEach(([key, item]) => {
      if (item && typeof item === 'object') {
        rows.push({
          label: item.label || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          actual: item.actual ?? actuals?.[key],
          benchmark: item.benchmark ?? benchmarks?.[key],
          status: item.status || 'neutral',
          unit: item.unit || '%',
        });
      }
    });
  } else if (benchmarks && actuals) {
    Object.keys(benchmarks).forEach((key) => {
      if (typeof benchmarks[key] === 'number' && actuals[key] !== undefined) {
        rows.push({
          label: key.replace(/^avg_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          actual: actuals[key],
          benchmark: benchmarks[key],
          status: 'neutral',
          unit: '%',
        });
      }
    });
  }

  if (rows.length === 0) return null;

  return (
    <div className="card" style={{ gridColumn: 'span 12', padding: '1.25rem' }}>
      <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h3 className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Scale size={17} /> Sector Benchmark Comparison
          </h3>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Your operating ratios compared against industry medians.
          </p>
        </div>
        <span className="badge badge-primary">{industry_name || 'Industry Median'}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
        {rows.map((row, idx) => {
          const actualVal = Number(row.actual);
          const benchVal = Number(row.benchmark);
          const hasNums = !Number.isNaN(actualVal) && !Number.isNaN(benchVal);
          const diff = hasNums ? actualVal - benchVal : 0;

          let badgeClass = 'badge-neutral';
          let statusLabel = 'Aligned';
          if (row.status === 'better' || row.status === 'outperforming' || row.status === 'good') {
            badgeClass = 'badge-success';
            statusLabel = 'Outperforming';
          } else if (row.status === 'worse' || row.status === 'warning' || row.status === 'below') {
            badgeClass = 'badge-warning';
            statusLabel = 'Needs Focus';
          } else if (row.status === 'critical') {
            badgeClass = 'badge-danger';
            statusLabel = 'Critical';
          }

          return (
            <div
              key={`${row.label}-${idx}`}
              style={{
                padding: '0.9rem 1rem',
                backgroundColor: 'var(--bg-main)',
                borderRadius: 'var(--border-radius-sm)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {row.label}
                </span>
                <span className={`badge ${badgeClass}`} style={{ fontSize: '0.66rem' }}>
                  {statusLabel}
                </span>
              </div>
              <div className="tabular-nums" style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {hasNums ? formatPercent(actualVal) : String(row.actual ?? '—')}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  vs {hasNums ? formatPercent(benchVal) : String(row.benchmark ?? '—')} industry
                </span>
              </div>
              {hasNums && (
                <div className="tabular-nums" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                  Variance: {formatPercent(diff, 1, { signed: true })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Dashboard() {
  const {
    businessName = 'My Business',
    businessType = 'general',
    currency = 'USD',
    cashBalance = 0,
    financialRecords = [],
    topProducts = [],
    aiInsights = [],
    analyticsSummary: ctxSummary,
    setChatOpen,
    triggerAnalysis,
    fetchData,
    isLoading = false,
  } = useOutletContext() || {};

  const navigate = useNavigate();
  const isChartsReady = useDeferredRender(40);
  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;

  const [summary, setSummary] = useState(ctxSummary || null);
  const [healthData, setHealthData] = useState(null);
  const [actionRefreshKey, setActionRefreshKey] = useState(0);
  const [actionFeedback, setActionFeedback] = useState({ type: '', text: '' });
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (ctxSummary) {
      setSummary(ctxSummary);
    }
  }, [ctxSummary]);

  const loadIntelligence = useCallback(async () => {
    if (!hasData) return;
    try {
      const [sumRes, healthRes] = await Promise.allSettled([
        api.getAnalyticsSummary(),
        api.getHealthScore(),
      ]);
      if (sumRes.status === 'fulfilled' && sumRes.value) {
        setSummary(sumRes.value);
      }
      if (healthRes.status === 'fulfilled' && healthRes.value) {
        setHealthData(healthRes.value);
      }
    } catch (err) {
      console.warn('Dashboard intelligence fetch warning:', err);
    }
  }, [hasData]);

  useEffect(() => {
    loadIntelligence();
  }, [loadIntelligence, financialRecords.length, cashBalance, currency]);

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    setActionFeedback({ type: '', text: '' });
    try {
      await api.loadDemoData();
      if (fetchData) await fetchData();
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message || 'Failed to load demo data.' });
    } finally {
      setDemoLoading(false);
    }
  };

  const handleAddToActions = async (title, description, value = 0) => {
    setActionFeedback({ type: '', text: '' });
    try {
      await api.createAction({
        title,
        impact: description || '',
        financial_impact_value: Number(value) || 0,
      });
      setActionFeedback({ type: 'success', text: `"${title}" added to Action Board.` });
      setActionRefreshKey((prev) => prev + 1);
      setTimeout(() => setActionFeedback({ type: '', text: '' }), 3500);
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message || 'Failed to add action.' });
    }
  };

  if (isLoading && !hasData) {
    return (
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="skeleton" style={{ height: '42px', width: '320px' }} />
        <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: '120px' }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: '320px' }} />
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="page-container">
        <div className="card empty-state" style={{ padding: '4rem 1.5rem', textAlign: 'center', maxWidth: '620px', margin: '2rem auto' }}>
          <BarChart3 size={44} style={{ color: 'var(--color-accent)', marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
            No Financial Data Recorded Yet
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '440px', margin: '0 auto 1.5rem auto', lineHeight: 1.6 }}>
            Import a CSV/Excel statement, enter your monthly figures manually, or load a sample SME dataset to explore the decision cockpit.
          </p>
          {actionFeedback.text && (
            <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
              {actionFeedback.text}
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/app/upload')}>
              <UploadCloud size={16} /> Import Financial Data
            </button>
            <button type="button" className="btn btn-outline" onClick={handleLoadDemo} disabled={demoLoading}>
              <RefreshCw size={16} /> {demoLoading ? 'Loading Demo...' : 'Load Demo Data'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const effectiveCurrency = summary?.currency || currency;
  const effectiveCashBalance = summary?.cash_balance ?? cashBalance ?? 0;

  const latestRecord = summary?.latest_period || financialRecords[financialRecords.length - 1];
  const prevRecord = financialRecords.length > 1 ? financialRecords[financialRecords.length - 2] : null;

  const latestRev = Number(latestRecord?.revenue) || 0;
  const latestExp = Number(latestRecord?.expenses) || 0;
  const latestProfit =
    latestRecord?.profit !== undefined ? Number(latestRecord.profit) : latestRev - latestExp;
  const latestMarginPct = latestRev > 0 ? (latestProfit / latestRev) * 100 : 0;

  const prevRev = prevRecord ? Number(prevRecord.revenue) || 0 : null;
  const revChangePct = prevRev && prevRev > 0 ? ((latestRev - prevRev) / prevRev) * 100 : null;

  // Cash Runway
  const runway = summary?.cash_runway;
  const isCashPositive =
    runway?.status === 'cash_flow_positive' ||
    (runway && runway.runway_months === null && Number(runway.avg_monthly_net_burn) <= 0);
  const runwayText = !runway
    ? 'Configure cash balance in Settings'
    : isCashPositive
      ? 'Cash Flow Positive'
      : runway.runway_months !== null && runway.runway_months !== undefined
        ? `${runway.runway_months} months runway`
        : runway.message || 'Cash flow status calculated';

  // Break-Even
  const breakEven = summary?.break_even;
  const breakEvenRev = breakEven?.break_even_revenue;
  const breakEvenCoveragePct =
    breakEven?.coverage_ratio !== undefined && breakEven?.coverage_ratio !== null
      ? Number(breakEven.coverage_ratio) * 100
      : breakEvenRev > 0
        ? (latestRev / breakEvenRev) * 100
        : null;

  // Combined Actual + 3-Month Forecast Chart Series
  const actualSeries = (summary?.cash_flow_trend?.length ? summary.cash_flow_trend : financialRecords).map(
    (pt) => ({
      date: pt.date,
      revenue: Number(pt.revenue) || 0,
      expenses: Number(pt.expenses) || 0,
      is_projection: false,
    })
  );

  const forecastPeriods = summary?.forecast?.periods || [];
  let chartData = [...actualSeries];
  if (forecastPeriods.length > 0 && actualSeries.length > 0) {
    const lastActual = actualSeries[actualSeries.length - 1];
    chartData[chartData.length - 1] = {
      ...lastActual,
      projected_revenue: lastActual.revenue,
      projected_expenses: lastActual.expenses,
    };
    forecastPeriods.forEach((fp) => {
      chartData.push({
        date: fp.date,
        projected_revenue: Number(fp.projected_revenue) || 0,
        projected_expenses: Number(fp.projected_expenses) || 0,
        projected_profit: Number(fp.projected_profit) || 0,
        is_projection: true,
      });
    });
  }

  // Operational Signal Message
  const cashFlowScore = Math.round(
    Number(healthData?.cash_flow_score ?? healthData?.cashFlowScore ?? 0)
  );
  const cashFlowStatus = healthData?.cash_flow_status || (cashFlowScore >= 70 ? 'Optimal' : cashFlowScore >= 40 ? 'Balanced' : 'Attention');

  let signalMessage = `Active period ${formatPeriod(latestRecord?.date, 'short')} • Net margin ${formatPercent(latestMarginPct)}`;
  if (healthData) {
    signalMessage = `Cash Flow Index: ${cashFlowScore}/100 (${cashFlowStatus}) • Latest net margin ${formatPercent(latestMarginPct)}`;
  }
  let isSignalRisky = false;

  if (Array.isArray(aiInsights) && aiInsights.length > 0) {
    const topWarning = aiInsights.find((i) => i.type === 'warning');
    if (topWarning) {
      signalMessage = `Priority Risk: ${topWarning.title} — ${topWarning.description}`;
      isSignalRisky = true;
    } else {
      signalMessage = `Key Opportunity: ${aiInsights[0].title} — ${aiInsights[0].description}`;
    }
  } else if (Array.isArray(summary?.anomalies) && summary.anomalies.length > 0) {
    const firstAnomaly = summary.anomalies[0];
    signalMessage = `Anomaly Detected: ${typeof firstAnomaly === 'string' ? firstAnomaly : firstAnomaly.message || firstAnomaly.title}`;
    isSignalRisky = true;
  }

  const sectorTitle =
    businessType === 'b2b'
      ? 'B2B & SaaS Financial Cockpit'
      : businessType === 'restaurant'
        ? 'Restaurant & Hospitality Financial Cockpit'
        : businessType === 'ecommerce'
          ? 'E-Commerce Financial Cockpit'
          : 'SME Financial Decision Cockpit';

  return (
    <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '1.15rem' }}>
      {/* 1. Operational Pulse Bar */}
      <div
        style={{
          gridColumn: 'span 12',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.6rem 1.1rem',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--border-radius-md)',
          boxShadow: 'var(--shadow-sm)',
          fontSize: '0.78rem',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0, overflow: 'hidden' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
            <span
              style={{
                display: 'inline-block',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: isSignalRisky ? 'var(--color-danger)' : 'var(--color-success)',
              }}
            />
            <span
              className="tabular-nums"
              style={{
                fontWeight: 700,
                fontSize: '0.72rem',
                letterSpacing: '0.07em',
                color: 'var(--text-main)',
                textTransform: 'uppercase',
              }}
            >
              Operational Pulse
            </span>
          </span>
          <span style={{ color: 'var(--border-color)' }}>|</span>
          <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500 }}>
            {signalMessage}
          </span>
        </div>

        <span className="badge badge-neutral" style={{ flexShrink: 0, fontSize: '0.68rem', textTransform: 'uppercase' }}>
          <Activity size={11} style={{ color: isSignalRisky ? 'var(--color-danger)' : 'var(--color-success)' }} />
          {financialRecords.length} {financialRecords.length === 1 ? 'Period' : 'Periods'}
        </span>
      </div>

      {/* 2. Page Header */}
      <div
        className="page-header"
        style={{
          gridColumn: 'span 12',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{sectorTitle}</h1>
          <p className="page-subtitle" style={{ margin: '0.2rem 0 0 0' }}>
            {businessName} • Latest period: {formatPeriod(latestRecord?.date, 'long')} • Reporting currency: {effectiveCurrency}
          </p>
        </div>
        <div className="page-actions" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => triggerAnalysis && triggerAnalysis(true)}>
            <RefreshCw size={14} /> Refresh Analysis
          </button>
          <button type="button" className="btn btn-outline" onClick={() => navigate('/app/scenarios')}>
            <Sliders size={14} /> What-If Simulator
          </button>
          <button type="button" className="btn btn-outline" onClick={() => navigate('/app/reports')}>
            <FileSpreadsheet size={14} /> Reports
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setChatOpen && setChatOpen(true)}>
            <MessageSquare size={14} /> AI Assistant
          </button>
        </div>
      </div>

      {/* 3. Primary KPI Strip */}
      <div
        className="kpi-grid"
        style={{
          gridColumn: 'span 12',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '1rem',
        }}
      >
        {/* KPI 1: Latest Period Net Revenue */}
        <div className="kpi-card card" style={{ padding: '1.15rem 1.25rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
              Latest Period Revenue
            </span>
            <span className="badge badge-neutral">{formatPeriod(latestRecord?.date, 'short')}</span>
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '0.45rem', color: 'var(--text-main)' }}>
            {formatCurrency(latestRev, effectiveCurrency)}
          </div>
          <div className="kpi-trend tabular-nums" style={{ marginTop: '0.35rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            {revChangePct !== null ? (
              <span style={{ color: revChangePct >= 0 ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.15rem' }}>
                {revChangePct >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {formatPercent(revChangePct, 1, { signed: true })} vs prior period
              </span>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>Expenses: {formatCurrency(latestExp, effectiveCurrency)}</span>
            )}
          </div>
        </div>

        {/* KPI 2: Net Profit & Margin */}
        <div className="kpi-card card" style={{ padding: '1.15rem 1.25rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
              Net Profit &amp; Margin
            </span>
            <span className={`badge ${latestProfit >= 0 ? 'badge-success' : 'badge-danger'} tabular-nums`}>
              {formatPercent(latestMarginPct)}
            </span>
          </div>
          <div
            className="kpi-value tabular-nums"
            style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              marginTop: '0.45rem',
              color: latestProfit >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
            }}
          >
            {formatCurrency(latestProfit, effectiveCurrency)}
          </div>
          <div className="kpi-trend tabular-nums" style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Avg Margin: {formatPercent(summary?.totals?.profit_margin_pct ?? latestMarginPct)}
          </div>
        </div>

        {/* KPI 3: Cash Balance & Cash Runway */}
        <div className="kpi-card card" style={{ padding: '1.15rem 1.25rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
              Cash Balance &amp; Runway
            </span>
            <Wallet size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '0.45rem', color: 'var(--text-main)' }}>
            {formatCurrency(effectiveCashBalance, effectiveCurrency)}
          </div>
          <div className="kpi-trend tabular-nums" style={{ marginTop: '0.35rem', fontSize: '0.78rem', fontWeight: 600, color: isCashPositive ? 'var(--color-success)' : 'var(--text-secondary)' }}>
            {runwayText}
          </div>
        </div>

        {/* KPI 4: Monthly Break-Even & Coverage */}
        <div className="kpi-card card" style={{ padding: '1.15rem 1.25rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
              Monthly Break-Even
            </span>
            {breakEvenCoveragePct !== null && (
              <span className={`badge ${breakEvenCoveragePct >= 100 ? 'badge-success' : 'badge-warning'} tabular-nums`}>
                {formatPercent(breakEvenCoveragePct, 0)} coverage
              </span>
            )}
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '0.45rem', color: 'var(--text-main)' }}>
            {breakEvenRev !== undefined && breakEvenRev !== null
              ? formatCurrency(breakEvenRev, effectiveCurrency)
              : '—'}
          </div>
          <div className="kpi-trend" style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {breakEven?.note || (breakEvenCoveragePct !== null
              ? (breakEvenCoveragePct >= 100 ? 'Revenue exceeds break-even point' : 'Below break-even threshold')
              : 'Add expense categories for break-even precision')}
          </div>
        </div>
      </div>

      {/* 4. Revenue, Expenses & 3-Month Forecast Chart (8 col) + Gauges (4 col) */}
      <div
        className="card chart-area"
        style={{
          gridColumn: 'span 8',
          minHeight: '370px',
          padding: '1.25rem 1.4rem',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.1rem', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 className="card-title" style={{ margin: 0 }}>
                Cash Flow Trend &amp; 3-Month Forecast
              </h3>
              {forecastPeriods.length > 0 && (
                <span className="badge badge-primary" style={{ fontSize: '0.68rem' }}>
                  3-Month Projection
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
              Solid lines show actual recorded periods; dashed lines show projected revenue and expenses.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.76rem', fontWeight: 600, flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)' }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--color-accent)' }} /> Revenue
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)' }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--color-danger)' }} /> Expenses
            </span>
            {forecastPeriods.length > 0 && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)' }}>
                <span style={{ width: 14, borderTop: '2px dashed var(--color-accent)' }} /> Forecast
              </span>
            )}
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isChartsReady ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashExpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-danger)" stopOpacity={0.08} />
                    <stop offset="95%" stopColor="var(--color-danger)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="var(--border-color)" />
                <XAxis
                  dataKey="date"
                  stroke="var(--text-muted)"
                  tickLine={false}
                  axisLine={false}
                  dy={8}
                  fontSize={11}
                  tickFormatter={(val) => formatPeriod(val, 'short')}
                />
                <YAxis
                  stroke="var(--text-muted)"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => formatCompactNumber(value, effectiveCurrency)}
                  fontSize={11}
                />
                <Tooltip content={<DashboardTooltip currency={effectiveCurrency} />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--color-accent)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#dashRevGrad)"
                  dot={{ r: 2.5, fill: 'var(--color-accent)' }}
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="var(--color-danger)"
                  strokeWidth={1.75}
                  fillOpacity={1}
                  fill="url(#dashExpGrad)"
                  dot={{ r: 2, fill: 'var(--color-danger)' }}
                  connectNulls={false}
                />
                {forecastPeriods.length > 0 && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="projected_revenue"
                      stroke="var(--color-accent)"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3, fill: 'var(--bg-surface)', stroke: 'var(--color-accent)', strokeWidth: 2 }}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="projected_expenses"
                      stroke="var(--color-danger)"
                      strokeWidth={1.75}
                      strokeDasharray="5 5"
                      dot={{ r: 3, fill: 'var(--bg-surface)', stroke: 'var(--color-danger)', strokeWidth: 2 }}
                      connectNulls={false}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="skeleton" style={{ width: '100%', height: '240px' }} />
          )}
        </div>
      </div>

      {/* Right Precision Gauges Panel */}
      <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="card" style={{ flex: 1, padding: '1.15rem 1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <h3 style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', margin: 0 }}>
              Cash Flow Health
            </h3>
            <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>INDEX</span>
          </div>
          <CashFlowGauge
            financialRecords={financialRecords}
            healthData={healthData}
            analyticsSummary={summary}
            currency={effectiveCurrency}
          />
        </div>

        <div className="card" style={{ flex: 1, padding: '1.15rem 1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <h3 style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', margin: 0 }}>
              Business Health Radar
            </h3>
            <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>5-AXIS</span>
          </div>
          <HealthScore
            financialRecords={financialRecords}
            topProducts={topProducts}
            healthData={healthData}
          />
        </div>
      </div>

      {/* 5. Sector Benchmark Comparison */}
      <BenchmarkCard benchmarkComparison={summary?.benchmark_comparison} />

      {/* 6. Expense Breakdown + Product Margin Matrix */}
      <div className="card" style={{ gridColumn: 'span 6', padding: '1.25rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>Expense Breakdown</h3>
        <ExpenseBreakdown
          financialRecords={financialRecords}
          expenseBreakdown={summary?.expense_breakdown}
          currency={effectiveCurrency}
        />
      </div>
      <div className="card" style={{ gridColumn: 'span 6', padding: '1.25rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>Product &amp; Service Margin Matrix</h3>
        <ProductMatrix topProducts={topProducts} currency={effectiveCurrency} />
      </div>

      {/* 7. AI Decision Queue */}
      {Array.isArray(aiInsights) && aiInsights.length > 0 && (
        <div style={{ gridColumn: 'span 12', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>
              <AlertTriangle size={14} style={{ color: 'var(--color-accent)' }} />
              <span>AI Decision Queue ({aiInsights.length})</span>
            </div>
            {actionFeedback.text && (
              <span className={`badge ${actionFeedback.type === 'success' ? 'badge-success' : 'badge-danger'}`}>
                {actionFeedback.text}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.85rem' }}>
            {aiInsights.map((act, index) => {
              const isWarning = act.type === 'warning';
              const isSuccess = act.type === 'success';
              const accentColor = isWarning
                ? 'var(--color-danger)'
                : isSuccess
                  ? 'var(--color-success)'
                  : 'var(--color-accent)';
              const badgeClass = isWarning
                ? 'badge-danger'
                : isSuccess
                  ? 'badge-success'
                  : 'badge-primary';
              const IconComponent = isWarning ? (
                <AlertTriangle size={13} />
              ) : isSuccess ? (
                <CheckCircle size={13} />
              ) : (
                <Info size={13} />
              );

              return (
                <div
                  key={index}
                  className="card"
                  style={{
                    borderLeft: `3px solid ${accentColor}`,
                    padding: '0.95rem 1.05rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.3rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', fontWeight: 700, color: accentColor, textTransform: 'uppercase' }}>
                        {IconComponent} {isWarning ? 'Risk Signal' : isSuccess ? 'Opportunity' : 'Insight'}
                      </span>
                      {act.impact && (
                        <span className={`badge ${badgeClass} tabular-nums`} style={{ fontSize: '0.68rem' }}>
                          Impact: {act.impact}
                        </span>
                      )}
                    </div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', margin: '0.2rem 0' }}>
                      {act.title}
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                      {act.description}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.2rem' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setChatOpen && setChatOpen(true)}
                    >
                      Discuss with AI
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleAddToActions(act.title, act.description, act.financial_impact_value)}
                    >
                      + Add to Actions
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. Action Tracker Board */}
      <div className="card" style={{ gridColumn: 'span 12', padding: '1.25rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ListTodo size={18} /> Action Board &amp; Execution Tracker
        </h3>
        <ActionTracker key={actionRefreshKey} currency={effectiveCurrency} />
      </div>
    </div>
  );
}

export default Dashboard;
