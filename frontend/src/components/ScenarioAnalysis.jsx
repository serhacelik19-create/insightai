import React, { useState } from 'react';
import {
  Play,
  TrendingUp,
  TrendingDown,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Sliders,
  Users,
  Target,
  PackageX,
  DollarSign,
} from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency, formatPercent, getCurrencySymbol } from '../utils/format';

const SCENARIO_OPTIONS = [
  {
    id: 'expense_reduction',
    label: 'Expense Reduction',
    description: 'Model cutting a specific operating expense category by a target percentage.',
    icon: Sliders,
  },
  {
    id: 'revenue_increase',
    label: 'Revenue Growth',
    description: 'Simulate top-line sales growth across your business.',
    icon: TrendingUp,
  },
  {
    id: 'price_change',
    label: 'Price Change & Elasticity',
    description: 'Adjust pricing with configurable demand elasticity to test profit impact.',
    icon: DollarSign,
  },
  {
    id: 'product_removal',
    label: 'Product / SKU Removal',
    description: 'Evaluate removing an underperforming or low-margin product.',
    icon: PackageX,
  },
  {
    id: 'hire_personnel',
    label: 'Hire Personnel',
    description: 'Forecast payroll impact, break-even lift, and payback of hiring staff.',
    icon: Users,
  },
  {
    id: 'target_profit',
    label: 'Target Monthly Profit',
    description: 'Reverse-calculate required revenue or cost savings to hit a profit goal.',
    icon: Target,
  },
];

const EXPENSE_CATEGORY_OPTIONS = [
  { value: 'rent', label: 'Rent' },
  { value: 'personnel', label: 'Personnel' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'material', label: 'Materials & COGS' },
  { value: 'other', label: 'Other Categorized' },
  { value: 'all', label: 'All Operating Expenses' },
];

function ScenarioAnalysis({
  financialRecords = [],
  topProducts = [],
  currency = 'USD',
  onActionSaved,
}) {
  const [scenarioType, setScenarioType] = useState('expense_reduction');
  const [category, setCategory] = useState('material');
  const [percentValue, setPercentValue] = useState('10');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [demandElasticity, setDemandElasticity] = useState('0.3');
  const [hireSalary, setHireSalary] = useState('3000');
  const [hireHeadcount, setHireHeadcount] = useState('1');
  const [hireRole, setHireRole] = useState('Sales Associate');
  const [expectedLiftPct, setExpectedLiftPct] = useState('8');
  const [targetMonthlyProfit, setTargetMonthlyProfit] = useState('15000');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [savingAction, setSavingAction] = useState(false);
  const [actionSavedMsg, setActionSavedMsg] = useState('');

  const currencySymbol = getCurrencySymbol(currency);
  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;

  if (!hasData) {
    return (
      <div className="empty-state" style={{ padding: '2.5rem 1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
          Upload or enter at least one financial period to run What-If simulations.
        </p>
      </div>
    );
  }

  const buildParams = () => {
    const pct = Number(percentValue) || 0;
    switch (scenarioType) {
      case 'expense_reduction':
        return {
          category,
          percent: pct,
          reduction_percent: pct,
        };
      case 'revenue_increase':
        return {
          percent: pct,
          increase_percent: pct,
        };
      case 'price_change':
        return {
          percent: pct,
          price_change_percent: pct,
          product_name: selectedProduct || '',
          demand_elasticity: Number(demandElasticity) || 0,
        };
      case 'product_removal':
        return {
          product_name: selectedProduct,
        };
      case 'hire_personnel':
        return {
          monthly_salary: Number(hireSalary) || 0,
          headcount: Math.max(1, Number(hireHeadcount) || 1),
          role: hireRole.trim() || 'Staff',
          expected_revenue_lift_percent: Number(expectedLiftPct) || 0,
        };
      case 'target_profit':
        return {
          target_monthly_profit: Number(targetMonthlyProfit) || 0,
          target_profit: Number(targetMonthlyProfit) || 0,
        };
      default:
        return {};
    }
  };

  const normalizeScenarioResponse = (rawData) => {
    const curRev = Number(rawData?.current?.total_revenue ?? rawData?.current?.revenue ?? 0);
    const curExp = Number(rawData?.current?.total_expenses ?? rawData?.current?.expenses ?? 0);
    const curProf = Number(rawData?.current?.total_profit ?? rawData?.current?.profit ?? (curRev - curExp));
    const curMargin = Number(
      rawData?.current?.profit_margin ?? (curRev > 0 ? (curProf / curRev) * 100 : 0)
    );

    const projRev = Number(rawData?.projected?.total_revenue ?? rawData?.projected?.revenue ?? curRev);
    const projExp = Number(rawData?.projected?.total_expenses ?? rawData?.projected?.expenses ?? curExp);
    const projProf = Number(rawData?.projected?.total_profit ?? rawData?.projected?.profit ?? (projRev - projExp));
    const projMargin = Number(
      rawData?.projected?.profit_margin ?? (projRev > 0 ? (projProf / projRev) * 100 : 0)
    );

    const profitChange = Number(rawData?.impact?.profit_change ?? (projProf - curProf));
    const marginChange = Number(rawData?.impact?.margin_change ?? (projMargin - curMargin));
    const profitChangePct =
      rawData?.impact?.profit_change_percent !== undefined
        ? Number(rawData.impact.profit_change_percent)
        : curProf !== 0
          ? (profitChange / Math.abs(curProf)) * 100
          : 0;

    return {
      scenario_type: rawData?.scenario_type || scenarioType,
      current: {
        revenue: curRev,
        expenses: curExp,
        profit: curProf,
        profit_margin: curMargin,
      },
      projected: {
        revenue: projRev,
        expenses: projExp,
        profit: projProf,
        profit_margin: projMargin,
      },
      impact: {
        profit_change: profitChange,
        margin_change: marginChange,
        profit_change_percent: profitChangePct,
      },
      details: rawData?.details || null,
      ai_commentary: rawData?.ai_commentary || '',
      ai_powered: Boolean(rawData?.ai_powered),
    };
  };

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    if (scenarioType === 'product_removal' && !selectedProduct) {
      setError('Please select a product to simulate removal.');
      return;
    }

    setLoading(true);
    setError('');
    setActionSavedMsg('');
    setResult(null);

    try {
      const params = buildParams();
      const rawData = await api.runScenario(scenarioType, params);
      setResult(normalizeScenarioResponse(rawData));
    } catch (err) {
      setError(err.message || 'Failed to run scenario simulation.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToActions = async () => {
    if (!result) return;
    setSavingAction(true);
    setError('');
    setActionSavedMsg('');

    const scenarioMeta = SCENARIO_OPTIONS.find((s) => s.id === scenarioType);
    const title = `Strategy: ${scenarioMeta?.label || scenarioType}`;
    const impactSummary =
      result.ai_commentary ||
      `Projected profit impact of ${formatCurrency(result.impact.profit_change, currency, { signed: true })} (${formatPercent(result.impact.margin_change, 1, { signed: true })} margin).`;

    try {
      await api.createAction({
        title,
        impact: impactSummary.slice(0, 240),
        financial_impact_value: Math.max(0, Math.round(result.impact.profit_change * 100) / 100),
      });
      setActionSavedMsg('Strategy saved to your Action Board.');
      if (onActionSaved) onActionSaved();
    } catch (err) {
      setError(err.message || 'Could not save strategy to Action Board.');
    } finally {
      setSavingAction(false);
    }
  };

  const renderDetailEntries = (details) => {
    if (!details || typeof details !== 'object') return null;
    const entries = Object.entries(details).filter(
      ([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object'
    );
    if (entries.length === 0) return null;

    const formatDetailLabel = (key) =>
      key
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

    const formatDetailValue = (key, val) => {
      if (typeof val === 'boolean') return val ? 'Yes' : 'No';
      if (typeof val === 'number') {
        const lower = key.toLowerCase();
        if (lower.includes('percent') || lower.includes('pct') || lower.includes('margin') || lower.includes('elasticity')) {
          return lower.includes('elasticity') ? val.toFixed(2) : formatPercent(val);
        }
        if (lower.includes('month') || lower.includes('headcount') || lower.includes('units')) {
          return val.toLocaleString('en-US', { maximumFractionDigits: 1 });
        }
        if (
          lower.includes('revenue') ||
          lower.includes('expense') ||
          lower.includes('cost') ||
          lower.includes('profit') ||
          lower.includes('salary') ||
          lower.includes('saving') ||
          lower.includes('gap') ||
          lower.includes('amount')
        ) {
          return formatCurrency(val, currency);
        }
        return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
      }
      return String(val);
    };

    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '0.75rem',
          padding: '0.9rem 1rem',
          backgroundColor: 'var(--bg-main)',
          borderRadius: 'var(--border-radius-sm)',
          border: '1px solid var(--border-color)',
        }}
      >
        {entries.map(([key, val]) => (
          <div key={key}>
            <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {formatDetailLabel(key)}
            </div>
            <div className="tabular-nums" style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
              {formatDetailValue(key, val)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const activeOption = SCENARIO_OPTIONS.find((s) => s.id === scenarioType);

  return (
    <div className="scenario-analysis" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
      {/* Scenario Selector Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '0.75rem' }}>
        {SCENARIO_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = scenarioType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setScenarioType(opt.id);
                setResult(null);
                setError('');
                setActionSavedMsg('');
              }}
              style={{
                textAlign: 'left',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--border-radius-md)',
                border: isSelected ? '1.5px solid var(--color-accent)' : '1px solid var(--border-color)',
                backgroundColor: isSelected ? 'var(--color-accent-light)' : 'var(--bg-surface)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: isSelected ? 'var(--color-accent)' : 'var(--text-main)', fontWeight: 700, fontSize: '0.85rem' }}>
                <Icon size={15} />
                <span>{opt.label}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {opt.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Parameter Form */}
      <form
        onSubmit={handleRunAnalysis}
        className="card"
        style={{
          backgroundColor: 'var(--bg-main)',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)' }}>
              {activeOption?.label} Parameters
            </h3>
            <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {activeOption?.description}
            </p>
          </div>
        </div>

        <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          {scenarioType === 'expense_reduction' && (
            <>
              <div className="form-group">
                <label className="form-label">Expense Category</label>
                <select
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); setResult(null); }}
                  className="select-input form-input"
                >
                  {EXPENSE_CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Cost Reduction (%)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="0.5"
                  value={percentValue}
                  onChange={(e) => { setPercentValue(e.target.value); setResult(null); }}
                  className="text-input form-input tabular-nums"
                  required
                />
              </div>
            </>
          )}

          {scenarioType === 'revenue_increase' && (
            <div className="form-group">
              <label className="form-label">Revenue Growth (%)</label>
              <input
                type="number"
                min="-90"
                max="500"
                step="0.5"
                value={percentValue}
                onChange={(e) => { setPercentValue(e.target.value); setResult(null); }}
                className="text-input form-input tabular-nums"
                required
              />
            </div>
          )}

          {scenarioType === 'price_change' && (
            <>
              <div className="form-group">
                <label className="form-label">Target Product (Optional)</label>
                <select
                  value={selectedProduct}
                  onChange={(e) => { setSelectedProduct(e.target.value); setResult(null); }}
                  className="select-input form-input"
                >
                  <option value="">All Products / Overall Pricing</option>
                  {topProducts.map((p, idx) => (
                    <option key={p.id || idx} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Price Adjustment (%)</label>
                <input
                  type="number"
                  min="-80"
                  max="200"
                  step="0.5"
                  value={percentValue}
                  onChange={(e) => { setPercentValue(e.target.value); setResult(null); }}
                  className="text-input form-input tabular-nums"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Demand Elasticity (default 0.30)</label>
                <input
                  type="number"
                  min="0"
                  max="3"
                  step="0.05"
                  value={demandElasticity}
                  onChange={(e) => { setDemandElasticity(e.target.value); setResult(null); }}
                  className="text-input form-input tabular-nums"
                  required
                />
              </div>
            </>
          )}

          {scenarioType === 'product_removal' && (
            <div className="form-group">
              <label className="form-label">Product / Service to Remove</label>
              <select
                value={selectedProduct}
                onChange={(e) => { setSelectedProduct(e.target.value); setResult(null); }}
                className="select-input form-input"
                required
              >
                <option value="">-- Select Product --</option>
                {topProducts.map((p, idx) => (
                  <option key={p.id || idx} value={p.name}>
                    {p.name} ({formatCurrency(p.revenue, currency)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {scenarioType === 'hire_personnel' && (
            <>
              <div className="form-group">
                <label className="form-label">Role</label>
                <input
                  type="text"
                  placeholder="e.g. Sales Representative"
                  value={hireRole}
                  onChange={(e) => { setHireRole(e.target.value); setResult(null); }}
                  className="text-input form-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Salary per Hire ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={hireSalary}
                  onChange={(e) => { setHireSalary(e.target.value); setResult(null); }}
                  className="text-input form-input tabular-nums"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Headcount</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={hireHeadcount}
                  onChange={(e) => { setHireHeadcount(e.target.value); setResult(null); }}
                  className="text-input form-input tabular-nums"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Revenue Lift (%)</label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  step="0.5"
                  value={expectedLiftPct}
                  onChange={(e) => { setExpectedLiftPct(e.target.value); setResult(null); }}
                  className="text-input form-input tabular-nums"
                />
              </div>
            </>
          )}

          {scenarioType === 'target_profit' && (
            <div className="form-group">
              <label className="form-label">Target Monthly Net Profit ({currencySymbol})</label>
              <input
                type="number"
                min="0"
                step="100"
                value={targetMonthlyProfit}
                onChange={(e) => { setTargetMonthlyProfit(e.target.value); setResult(null); }}
                className="text-input form-input tabular-nums"
                required
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ height: '38px', width: '100%' }}>
              <Play size={15} /> {loading ? 'Simulating...' : 'Run Simulation'}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {actionSavedMsg && (
        <div className="alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={16} />
          <span>{actionSavedMsg}</span>
        </div>
      )}

      {/* Results View */}
      {result && (
        <div className="scenario-result" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Simulation Outcome
            </h3>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSaveToActions}
              disabled={savingAction}
            >
              <Plus size={14} /> {savingAction ? 'Saving...' : 'Save Strategy to Action Board'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
            {/* Current */}
            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--bg-main)' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Current Baseline
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Revenue</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(result.current.revenue, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Expenses</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(result.current.expenses, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Margin</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatPercent(result.current.profit_margin)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '0.45rem', marginTop: '0.2rem' }}>
                  <span style={{ fontWeight: 700 }}>Net Profit</span>
                  <span className="tabular-nums" style={{ fontWeight: 700, color: result.current.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {formatCurrency(result.current.profit, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Projected */}
            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--bg-main)', borderStyle: 'dashed', borderColor: 'var(--color-accent)' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.76rem', color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Projected Outcome
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Revenue</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(result.projected.revenue, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Expenses</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(result.projected.expenses, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Margin</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatPercent(result.projected.profit_margin)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--color-accent)', paddingTop: '0.45rem', marginTop: '0.2rem' }}>
                  <span style={{ fontWeight: 700 }}>Net Profit</span>
                  <span className="tabular-nums" style={{ fontWeight: 700, color: result.projected.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {formatCurrency(result.projected.profit, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Net Impact */}
            <div
              className="card"
              style={{
                padding: '1rem',
                backgroundColor: result.impact.profit_change >= 0 ? 'var(--color-success-light)' : 'var(--color-danger-light)',
                borderColor: result.impact.profit_change >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                gap: '0.35rem',
              }}
            >
              <h4
                style={{
                  margin: 0,
                  fontSize: '0.76rem',
                  color: result.impact.profit_change >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Net Profit Delta
              </h4>
              <div
                className="tabular-nums"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  color: result.impact.profit_change >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                }}
              >
                {result.impact.profit_change >= 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                <span>{formatCurrency(result.impact.profit_change, currency, { signed: true })}</span>
              </div>
              <div className="tabular-nums" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                Margin Delta: {formatPercent(result.impact.margin_change, 1, { signed: true })}
              </div>
            </div>
          </div>

          {renderDetailEntries(result.details)}

          {result.ai_commentary && (
            <div
              style={{
                backgroundColor: 'var(--color-accent-light)',
                border: '1px solid var(--color-accent)',
                borderRadius: 'var(--border-radius-md)',
                padding: '1rem 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <Sparkles size={14} /> Executive Interpretation
                </span>
                <span className="badge badge-primary" style={{ fontSize: '0.68rem' }}>
                  {result.ai_powered ? 'AI Advisor' : 'Deterministic Model'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
                {result.ai_commentary}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ScenarioAnalysis;
