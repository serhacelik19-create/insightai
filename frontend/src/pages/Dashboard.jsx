import React, { useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  MessageSquare,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import {
  formatCompactNumber,
  formatCurrency,
  formatPercent,
  formatPeriod,
} from '../utils/format';
import ExpenseBreakdown from '../components/ExpenseBreakdown';
import ProductMatrix from '../components/ProductMatrix';

function ChartTooltip({ active, payload, label, currency, lang, t }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload || {};
  const isProjection = Boolean(row.is_projection);
  const rev = isProjection ? row.projected_revenue : row.revenue;
  const exp = isProjection ? row.projected_expenses : row.expenses;
  const profit = (Number(rev) || 0) - (Number(exp) || 0);

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        padding: '0.6rem 0.85rem',
        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
        fontSize: '0.8rem',
      }}
    >
      <div
        style={{
          fontWeight: 700,
          color: 'var(--text-main)',
          marginBottom: '0.35rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <span>{formatPeriod(label, 'short', lang)}</span>
        {isProjection && <span className="badge badge-neutral">{t('overview.forecastLabel')}</span>}
      </div>
      <div className="tabular-nums" style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', color: 'var(--accent, #1D4ED8)' }}>
          <span>{t('common.revenue')}</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(rev ?? 0, currency)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', color: 'var(--negative, #B91C1C)' }}>
          <span>{t('common.expenses')}</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(exp ?? 0, currency)}</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '1rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '0.25rem',
            marginTop: '0.15rem',
            fontWeight: 700,
            color: profit >= 0 ? 'var(--positive, #15803D)' : 'var(--negative, #B91C1C)',
          }}
        >
          <span>{t('common.profit')}</span>
          <span>{formatCurrency(profit, currency)}</span>
        </div>
      </div>
    </div>
  );
}

function TakeawayIcon({ severity }) {
  if (severity === 'critical' || severity === 'warning') {
    return (
      <AlertTriangle
        size={16}
        style={{
          color: severity === 'critical' ? 'var(--negative, #B91C1C)' : '#D97706',
          flexShrink: 0,
          marginTop: '2px',
        }}
      />
    );
  }
  if (severity === 'success') {
    return (
      <CheckCircle2
        size={16}
        style={{ color: 'var(--positive, #15803D)', flexShrink: 0, marginTop: '2px' }}
      />
    );
  }
  return (
    <Info
      size={16}
      style={{ color: 'var(--accent, #1D4ED8)', flexShrink: 0, marginTop: '2px' }}
    />
  );
}

export default function Dashboard() {
  const {
    businessName,
    currency = 'USD',
    cashBalance = 0,
    financialRecords = [],
    topProducts = [],
    analyticsSummary,
    setChatOpen,
    fetchData,
    isLoading,
  } = useOutletContext() || {};

  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [showForecast, setShowForecast] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    setDemoError('');
    try {
      await api.loadDemoData();
      if (fetchData) await fetchData();
    } catch (err) {
      setDemoError(err.message || t('common.errorGeneric'));
    } finally {
      setDemoLoading(false);
    }
  };

  const handleExportCsv = async () => {
    if (typeof api.exportCsv === 'function') {
      await api.exportCsv();
    } else if (api.exportCsvUrl) {
      window.open(api.exportCsvUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const latestRecord = hasData ? financialRecords[financialRecords.length - 1] : null;
  const priorRecord = hasData && financialRecords.length > 1 ? financialRecords[financialRecords.length - 2] : null;

  const latestPeriodDate = analyticsSummary?.latest_period?.date || latestRecord?.date || '';
  const latestRevenue =
    analyticsSummary?.latest_period?.revenue ?? (Number(latestRecord?.revenue) || 0);
  const latestExpenses =
    analyticsSummary?.latest_period?.expenses ?? (Number(latestRecord?.expenses) || 0);
  const latestProfit =
    analyticsSummary?.latest_period?.profit ?? latestRevenue - latestExpenses;
  const latestMarginPct =
    analyticsSummary?.latest_period?.profit_margin_pct ??
    (latestRevenue > 0 ? (latestProfit / latestRevenue) * 100 : 0);

  const revenueDeltaPct = useMemo(() => {
    if (!priorRecord) return null;
    const prevRev = Number(priorRecord.revenue) || 0;
    if (prevRev <= 0) return null;
    return ((latestRevenue - prevRev) / prevRev) * 100;
  }, [priorRecord, latestRevenue]);

  const runway = analyticsSummary?.cash_runway;
  let runwayText = t('overview.runwayNoCash');
  let runwayPositive = false;
  if (runway?.status === 'cash_flow_positive') {
    runwayText = t('overview.runwayProfitable');
    runwayPositive = true;
  } else if (runway?.runway_months !== null && runway?.runway_months !== undefined) {
    runwayText = `${t('overview.runwayMonths', { months: Number(runway.runway_months).toFixed(1) })} ${lang === 'tr' ? 'nakit ömrü' : 'runway'}`;
  }

  const forecastPeriods = useMemo(
    () => (Array.isArray(analyticsSummary?.forecast?.periods) ? analyticsSummary.forecast.periods : []),
    [analyticsSummary]
  );
  const hasForecast = forecastPeriods.length > 0;

  const chartData = useMemo(() => {
    const baseTrend =
      Array.isArray(analyticsSummary?.cash_flow_trend) && analyticsSummary.cash_flow_trend.length > 0
        ? analyticsSummary.cash_flow_trend
        : financialRecords;

    const actuals = baseTrend.map((r) => ({
      date: r.date,
      revenue: Number(r.revenue) || 0,
      expenses: Number(r.expenses) || 0,
      is_projection: false,
    }));

    if (!showForecast || !hasForecast) {
      return actuals;
    }

    const lastActual = actuals[actuals.length - 1];
    const bridged = actuals.map((item, idx) =>
      idx === actuals.length - 1
        ? { ...item, projected_revenue: item.revenue, projected_expenses: item.expenses }
        : item
    );

    const projected = forecastPeriods.map((p) => ({
      date: p.date,
      projected_revenue: Number(p.projected_revenue) || 0,
      projected_expenses: Number(p.projected_expenses) || 0,
      is_projection: true,
    }));

    return lastActual ? [...bridged, ...projected] : projected;
  }, [analyticsSummary, financialRecords, showForecast, hasForecast, forecastPeriods]);

  const takeaways = Array.isArray(analyticsSummary?.takeaways)
    ? analyticsSummary.takeaways.slice(0, 4)
    : [];

  if (!hasData && !isLoading) {
    return (
      <div className="page-container">
        <div
          className="card empty-state"
          style={{ maxWidth: '560px', margin: '3rem auto', padding: '3rem 2rem', textAlign: 'center' }}
        >
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.35rem', color: 'var(--text-main)' }}>
            {t('overview.emptyTitle')}
          </h2>
          <p
            style={{
              margin: '0 auto 1.75rem',
              color: 'var(--text-secondary)',
              fontSize: '0.92rem',
              lineHeight: 1.55,
              maxWidth: '420px',
            }}
          >
            {t('overview.emptyDesc')}
          </p>

          {demoError && (
            <div
              className="alert alert-danger"
              style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              <AlertCircle size={16} />
              <span>{demoError}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={handleLoadDemo} disabled={demoLoading}>
              <RefreshCw size={15} />
              {demoLoading ? t('common.loading') : t('overview.loadDemoBtn')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/app/ledger')}>
              <UploadCloud size={15} />
              {t('overview.goToLedgerBtn')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div
        className="page-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}
      >
        <div>
          <h1 className="page-title">{businessName || t('overview.title')}</h1>
          <p className="page-subtitle">
            {latestPeriodDate
              ? `${lang === 'tr' ? 'Son dönem' : 'Latest period'}: ${formatPeriod(latestPeriodDate, 'long', lang)}`
              : t('overview.subtitle')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
            <Download size={15} />
            {t('common.exportCsv')}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setChatOpen && setChatOpen(true)}>
            <MessageSquare size={15} />
            {t('nav.aiAdvisor')}
          </button>
        </div>
      </div>

      {/* Row 1: Exactly 3 equal-width KPI cards */}
      <div
        className="kpi-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '1rem',
        }}
      >
        <div className="card kpi-card">
          <div className="kpi-label">{t('common.revenue')}</div>
          <div className="kpi-value tabular-nums">{formatCurrency(latestRevenue, currency)}</div>
          <div
            style={{
              fontSize: '0.8rem',
              marginTop: '0.35rem',
              color:
                revenueDeltaPct === null
                  ? 'var(--text-secondary)'
                  : revenueDeltaPct >= 0
                    ? 'var(--positive, #15803D)'
                    : 'var(--negative, #B91C1C)',
              fontWeight: 500,
            }}
          >
            {revenueDeltaPct !== null
              ? `${formatPercent(revenueDeltaPct, 1, { signed: true })} ${lang === 'tr' ? 'önceki döneme göre' : 'vs prior period'}`
              : formatPeriod(latestPeriodDate, 'short', lang)}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">{t('overview.kpiNetProfit')}</div>
          <div
            className="kpi-value tabular-nums"
            style={{ color: latestProfit >= 0 ? 'var(--positive, #15803D)' : 'var(--negative, #B91C1C)' }}
          >
            {formatCurrency(latestProfit, currency)}
          </div>
          <div style={{ fontSize: '0.8rem', marginTop: '0.35rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {t('common.margin')}: {formatPercent(latestMarginPct)}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">{t('nav.cashBaseline')}</div>
          <div className="kpi-value tabular-nums">{formatCurrency(cashBalance, currency)}</div>
          <div
            style={{
              fontSize: '0.8rem',
              marginTop: '0.35rem',
              color: runwayPositive ? 'var(--positive, #15803D)' : 'var(--text-secondary)',
              fontWeight: 500,
            }}
          >
            {runwayText}
          </div>
        </div>
      </div>

      {/* Row 2: 1 Clean Chart + Clean Expense Breakdown */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1rem',
          alignItems: 'stretch',
        }}
      >
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            className="card-header"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}
          >
            <div>
              <h2 className="card-title">{t('overview.cashFlowTitle')}</h2>
              <p className="card-subtitle">{t('overview.cashFlowSubtitle')}</p>
            </div>
            {hasForecast && (
              <button
                type="button"
                className={`btn btn-sm ${showForecast ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setShowForecast((prev) => !prev)}
              >
                {lang === 'tr' ? '3 Aylık Öngörü' : 'Show 3-Month Forecast'}
              </button>
            )}
          </div>

          <div style={{ width: '100%', height: '260px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => formatPeriod(v, 'short', lang)}
                  stroke="var(--text-secondary)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactNumber(v, currency)}
                  stroke="var(--text-secondary)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                />
                <Tooltip content={<ChartTooltip currency={currency} lang={lang} t={t} />} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name={t('common.revenue')}
                  stroke="var(--accent, #1D4ED8)"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  name={t('common.expenses')}
                  stroke="var(--negative, #B91C1C)"
                  strokeWidth={2}
                  dot={{ r: 2.5 }}
                />
                {showForecast && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="projected_revenue"
                      name={`${t('common.revenue')} (${t('overview.forecastLabel')})`}
                      stroke="var(--accent, #1D4ED8)"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 2.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="projected_expenses"
                      name={`${t('common.expenses')} (${t('overview.forecastLabel')})`}
                      stroke="var(--negative, #B91C1C)"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 2.5 }}
                    />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card-header">
            <h2 className="card-title">{t('overview.expenseMixTitle')}</h2>
            <p className="card-subtitle">{t('overview.expenseMixSubtitle')}</p>
          </div>
          <ExpenseBreakdown
            financialRecords={financialRecords}
            expenseBreakdown={analyticsSummary?.expense_breakdown}
            currency={currency}
          />
        </div>
      </div>

      {/* Row 3: Key Takeaways + Optional Products */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: topProducts.length > 0 ? 'repeat(auto-fit, minmax(320px, 1fr))' : '1fr',
          gap: '1rem',
        }}
      >
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="card-header">
            <h2 className="card-title">{t('overview.takeawaysTitle')}</h2>
          </div>

          {takeaways.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              {t('common.noData')}
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {takeaways.map((item, idx) => {
                const title = lang === 'tr' ? item.title_tr || item.title : item.title_en || item.title;
                const detail = lang === 'tr' ? item.detail_tr || item.detail : item.detail_en || item.detail;
                return (
                  <li
                    key={item.key || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.6rem',
                      paddingBottom: idx < takeaways.length - 1 ? '0.75rem' : 0,
                      borderBottom: idx < takeaways.length - 1 ? '1px solid var(--border-color)' : 'none',
                    }}
                  >
                    <TakeawayIcon severity={item.severity} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>
                        {title}
                      </span>
                      {detail && (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                          {detail}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {topProducts.length > 0 && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="card-header">
              <h2 className="card-title">{t('ledger.tabProducts')}</h2>
            </div>
            <ProductMatrix topProducts={topProducts} currency={currency} />
          </div>
        )}
      </div>
    </div>
  );
}
