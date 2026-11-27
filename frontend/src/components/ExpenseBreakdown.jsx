import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency, formatPercent } from '../utils/format';

const EXPENSE_CATEGORIES = [
  { key: 'rent_expense', summaryKey: 'rent', labelKey: 'overview.categories.rent', color: '#1D4ED8' },
  { key: 'personnel_expense', summaryKey: 'personnel', labelKey: 'overview.categories.personnel', color: '#15803D' },
  { key: 'marketing_expense', summaryKey: 'marketing', labelKey: 'overview.categories.marketing', color: '#D97706' },
  { key: 'material_expense', summaryKey: 'material', labelKey: 'overview.categories.material', color: '#B91C1C' },
  { key: 'other_expense', summaryKey: 'other', labelKey: 'overview.categories.other', color: '#6D28D9' },
  { key: 'uncategorized_expense', summaryKey: 'uncategorized', labelKey: 'overview.categories.uncategorized', color: '#64748B' },
];

export default function ExpenseBreakdown({ financialRecords, expenseBreakdown, currency = 'USD' }) {
  const { lang, t } = useLanguage();

  const hasRecords = Array.isArray(financialRecords) && financialRecords.length > 0;
  const hasSummary = Boolean(expenseBreakdown && Number(expenseBreakdown.total_expenses) > 0);

  if (!hasRecords && !hasSummary) {
    return (
      <div className="empty-state" style={{ padding: '2rem 1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          {t('common.noData')}
        </p>
      </div>
    );
  }

  let rawSlices = [];
  if (hasSummary) {
    const reportedTotal = Number(expenseBreakdown.total_expenses) || 0;
    const namedSum =
      (Number(expenseBreakdown.rent) || 0) +
      (Number(expenseBreakdown.personnel) || 0) +
      (Number(expenseBreakdown.marketing) || 0) +
      (Number(expenseBreakdown.material) || 0) +
      (Number(expenseBreakdown.other) || 0);
    const uncategorizedVal =
      expenseBreakdown.uncategorized !== undefined
        ? Number(expenseBreakdown.uncategorized) || 0
        : Math.max(0, reportedTotal - namedSum);

    rawSlices = EXPENSE_CATEGORIES.map((cat) => ({
      key: cat.summaryKey,
      name: t(cat.labelKey),
      value:
        cat.summaryKey === 'uncategorized'
          ? uncategorizedVal
          : Number(expenseBreakdown[cat.summaryKey]) || 0,
      color: cat.color,
    }));
  } else {
    const latestRecord = financialRecords[financialRecords.length - 1];
    const reportedTotal = Number(latestRecord.expenses) || 0;
    const namedSum =
      (Number(latestRecord.rent_expense) || 0) +
      (Number(latestRecord.personnel_expense) || 0) +
      (Number(latestRecord.marketing_expense) || 0) +
      (Number(latestRecord.material_expense) || 0) +
      (Number(latestRecord.other_expense) || 0);
    const uncategorizedVal =
      latestRecord.uncategorized_expense !== undefined
        ? Number(latestRecord.uncategorized_expense) || 0
        : Math.max(0, reportedTotal - namedSum);

    rawSlices = EXPENSE_CATEGORIES.map((cat) => ({
      key: cat.summaryKey,
      name: t(cat.labelKey),
      value:
        cat.key === 'uncategorized_expense'
          ? uncategorizedVal
          : Number(latestRecord[cat.key]) || 0,
      color: cat.color,
    }));
  }

  const data = rawSlices
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  const totalExpense = data.reduce((sum, item) => sum + item.value, 0);

  if (totalExpense <= 0) {
    return (
      <div className="empty-state" style={{ padding: '2rem 1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          {t('common.noData')}
        </p>
      </div>
    );
  }

  const uncategorizedItem = data.find((d) => d.key === 'uncategorized');
  const uncategorizedPct = uncategorizedItem
    ? Math.round((uncategorizedItem.value / totalExpense) * 100)
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.5rem',
        }}
      >
        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {t('common.expenses')}
        </span>
        <span className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
          {formatCurrency(totalExpense, currency)}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {data.map((item) => {
          const pct = (item.value / totalExpense) * 100;
          return (
            <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '0.84rem', gap: '0.5rem' }}>
                <span style={{ color: 'var(--text-main)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
                <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                  {formatCurrency(item.value, currency)}{' '}
                  <span style={{ fontWeight: 400, color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                    ({formatPercent(pct)})
                  </span>
                </span>
              </div>
              <div style={{ height: '6px', width: '100%', backgroundColor: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, Math.max(2, pct))}%`,
                    backgroundColor: item.color,
                    borderRadius: '999px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {uncategorizedPct > 0 && (
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {t('overview.uncategorizedNote', { pct: uncategorizedPct })}
          {data.length === 1 &&
            (lang === 'tr'
              ? ' Sentetik gider dağılımı üretilmedi.'
              : ' No synthetic expense splits were fabricated.')}
        </p>
      )}
    </div>
  );
}
