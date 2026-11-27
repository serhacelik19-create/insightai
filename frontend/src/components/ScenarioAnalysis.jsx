import React, { useState } from 'react';
import { AlertCircle, Play, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { formatCurrency, formatPercent, getCurrencySymbol } from '../utils/format';

const EXPENSE_CATEGORIES = [
  { value: 'all', en: 'All Operating Expenses', tr: 'Tüm İşletme Giderleri' },
  { value: 'rent', labelKey: 'overview.categories.rent' },
  { value: 'personnel', labelKey: 'overview.categories.personnel' },
  { value: 'marketing', labelKey: 'overview.categories.marketing' },
  { value: 'material', labelKey: 'overview.categories.material' },
  { value: 'other', labelKey: 'overview.categories.other' },
  { value: 'fixed', en: 'Fixed Costs', tr: 'Sabit Giderler' },
];

export default function ScenarioAnalysis({ topProducts = [], currency = 'USD' }) {
  const { lang, t } = useLanguage();
  const symbol = getCurrencySymbol(currency);

  const [lever, setLever] = useState('price_change');

  const [priceChangePct, setPriceChangePct] = useState('10');
  const [demandElasticity, setDemandElasticity] = useState('0.3');
  const [productName, setProductName] = useState('');

  const [expenseCategory, setExpenseCategory] = useState('all');
  const [expenseMode, setExpenseMode] = useState('percent');
  const [expenseChangePct, setExpenseChangePct] = useState('-10');
  const [expenseMonthlyAmount, setExpenseMonthlyAmount] = useState('-1000');

  const [revenueChangePct, setRevenueChangePct] = useState('15');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const buildParams = () => {
    if (lever === 'price_change') {
      const params = {
        price_change_percent: Number(priceChangePct) || 0,
        demand_elasticity: Number(demandElasticity) || 0,
      };
      if (productName) params.product_name = productName;
      return params;
    }
    if (lever === 'expense_change') {
      const params = { category: expenseCategory };
      if (expenseMode === 'amount') {
        params.monthly_amount = Number(expenseMonthlyAmount) || 0;
      } else {
        params.change_percent = Number(expenseChangePct) || 0;
      }
      return params;
    }
    return {
      change_percent: Number(revenueChangePct) || 0,
    };
  };

  const handleRun = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.runScenario({
        scenarioType: lever,
        params: buildParams(),
        lang,
      });
      setResult(res);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  const current = result?.current;
  const projected = result?.projected;
  const impact = result?.impact;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${lever === 'price_change' ? 'active' : ''}`}
            onClick={() => {
              setLever('price_change');
              setResult(null);
            }}
          >
            {t('simulator.leverPrice')}
          </button>
          <button
            type="button"
            className={`tab-btn ${lever === 'expense_change' ? 'active' : ''}`}
            onClick={() => {
              setLever('expense_change');
              setResult(null);
            }}
          >
            {t('simulator.leverExpense')}
          </button>
          <button
            type="button"
            className={`tab-btn ${lever === 'revenue_change' ? 'active' : ''}`}
            onClick={() => {
              setLever('revenue_change');
              setResult(null);
            }}
          >
            {t('simulator.leverRevenue')}
          </button>
        </div>

        <form onSubmit={handleRun} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {lever === 'price_change' && (
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">{t('simulator.priceChangeLabel')}</label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  value={priceChangePct}
                  onChange={(e) => setPriceChangePct(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  {t('simulator.elasticityLabel')}: {demandElasticity}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.1"
                  value={demandElasticity}
                  onChange={(e) => setDemandElasticity(e.target.value)}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {lang === 'tr' ? '0 = talep sabit, 1 = orantılı düşüş' : '0 = inelastic, 1 = proportional drop'}
                </span>
              </div>
              {topProducts.length > 0 && (
                <div className="form-group">
                  <label className="form-label">{t('simulator.productScopeLabel')}</label>
                  <select
                    className="select-input"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                  >
                    <option value="">{t('simulator.allProducts')}</option>
                    {topProducts.map((p) => (
                      <option key={p.id || p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {lever === 'expense_change' && (
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">{t('simulator.expenseCategoryLabel')}</label>
                <select
                  className="select-input"
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.labelKey ? t(cat.labelKey) : cat[lang] || cat.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">
                  {lang === 'tr' ? 'Değişim Türü' : 'Adjustment Type'}
                </label>
                <select
                  className="select-input"
                  value={expenseMode}
                  onChange={(e) => setExpenseMode(e.target.value)}
                >
                  <option value="percent">{t('simulator.expenseModePercent')}</option>
                  <option value="amount">{t('simulator.expenseModeAmount')} ({symbol})</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">
                  {expenseMode === 'amount'
                    ? `${t('simulator.expenseMonthlyAmountLabel')} (${symbol})`
                    : t('simulator.expenseChangePctLabel')}
                </label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  value={expenseMode === 'amount' ? expenseMonthlyAmount : expenseChangePct}
                  onChange={(e) =>
                    expenseMode === 'amount'
                      ? setExpenseMonthlyAmount(e.target.value)
                      : setExpenseChangePct(e.target.value)
                  }
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {lang === 'tr' ? 'Azaltmak için negatif (-), eklemek için pozitif (+) değer girin.' : 'Use negative (-) to cut costs, positive (+) to add.'}
                </span>
              </div>
            </div>
          )}

          {lever === 'revenue_change' && (
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 320px)', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">{t('simulator.revenueChangeLabel')}</label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  value={revenueChangePct}
                  onChange={(e) => setRevenueChangePct(e.target.value)}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {lang === 'tr' ? 'Artış için pozitif (+), düşüş için negatif (-) değer girin.' : 'Use positive (+) for growth, negative (-) for decline.'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Play size={15} />
              {loading ? t('simulator.running') : t('simulator.runSimulation')}
            </button>
          </div>
        </form>
      </div>

      {result && current && projected && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 className="card-title">{t('simulator.aiCommentary')}</h3>

          <div className="table-wrap table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{lang === 'tr' ? 'Kalem' : 'Metric'}</th>
                  <th className="num">{t('simulator.currentBaseline')}</th>
                  <th className="num">{t('simulator.projectedOutcome')}</th>
                  <th className="num">{t('simulator.netImpact')}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 600 }}>{t('common.revenue')}</td>
                  <td className="num tabular-nums">{formatCurrency(current.total_revenue, currency)}</td>
                  <td className="num tabular-nums" style={{ fontWeight: 600 }}>
                    {formatCurrency(projected.total_revenue, currency)}
                  </td>
                  <td className="num tabular-nums">
                    {formatCurrency((projected.total_revenue || 0) - (current.total_revenue || 0), currency, { signed: true })}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>{t('common.expenses')}</td>
                  <td className="num tabular-nums">{formatCurrency(current.total_expenses, currency)}</td>
                  <td className="num tabular-nums" style={{ fontWeight: 600 }}>
                    {formatCurrency(projected.total_expenses, currency)}
                  </td>
                  <td className="num tabular-nums">
                    {formatCurrency((projected.total_expenses || 0) - (current.total_expenses || 0), currency, { signed: true })}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>{t('common.profit')}</td>
                  <td className="num tabular-nums">{formatCurrency(current.total_profit, currency)}</td>
                  <td className="num tabular-nums" style={{ fontWeight: 700 }}>
                    {formatCurrency(projected.total_profit, currency)}
                  </td>
                  <td
                    className="num tabular-nums"
                    style={{
                      fontWeight: 700,
                      color: (impact?.profit_change || 0) >= 0 ? 'var(--positive, #15803D)' : 'var(--negative, #B91C1C)',
                    }}
                  >
                    {formatCurrency(impact?.profit_change ?? 0, currency, { signed: true })}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>{t('common.margin')}</td>
                  <td className="num tabular-nums">{formatPercent(current.profit_margin)}</td>
                  <td className="num tabular-nums" style={{ fontWeight: 600 }}>
                    {formatPercent(projected.profit_margin)}
                  </td>
                  <td
                    className="num tabular-nums"
                    style={{
                      fontWeight: 600,
                      color: (impact?.margin_change || 0) >= 0 ? 'var(--positive, #15803D)' : 'var(--negative, #B91C1C)',
                    }}
                  >
                    {formatPercent(impact?.margin_change ?? 0, 1, { signed: true })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {result.ai_commentary && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.6rem',
                padding: '0.85rem 1rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                fontSize: '0.86rem',
                lineHeight: 1.5,
                color: 'var(--text-main)',
              }}
            >
              <Sparkles size={16} style={{ color: 'var(--accent, #1D4ED8)', flexShrink: 0, marginTop: '2px' }} />
              <span>{result.ai_commentary}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
