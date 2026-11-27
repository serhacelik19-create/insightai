import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { formatCurrency, formatPercent } from '../utils/format';

const EXPENSE_CATEGORIES = [
  { name: 'Rent', key: 'rent_expense', summaryKey: 'rent', color: '#2563EB' },
  { name: 'Personnel', key: 'personnel_expense', summaryKey: 'personnel', color: '#059669' },
  { name: 'Marketing', key: 'marketing_expense', summaryKey: 'marketing', color: '#D97706' },
  { name: 'Materials & COGS', key: 'material_expense', summaryKey: 'material', color: '#DC2626' },
  { name: 'Other Categorized', key: 'other_expense', summaryKey: 'other', color: '#7C3AED' },
  { name: 'Uncategorized / General', key: 'uncategorized_expense', summaryKey: 'uncategorized', color: '#64748B' },
];

function ExpenseBreakdown({ financialRecords, expenseBreakdown, currency = 'USD' }) {
  const hasRecords = Array.isArray(financialRecords) && financialRecords.length > 0;
  const hasSummary = Boolean(expenseBreakdown && Number(expenseBreakdown.total_expenses) > 0);

  if (!hasRecords && !hasSummary) {
    return (
      <div className="empty-state" style={{ height: '200px', padding: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          No expense breakdown data found.
        </p>
      </div>
    );
  }

  let rawSlices = [];
  let reportedTotal = 0;

  if (hasSummary) {
    reportedTotal = Number(expenseBreakdown.total_expenses) || 0;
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
      name: cat.name,
      value:
        cat.summaryKey === 'uncategorized'
          ? uncategorizedVal
          : Number(expenseBreakdown[cat.summaryKey]) || 0,
      color: cat.color,
    }));
  } else {
    const latestRecord = financialRecords[financialRecords.length - 1];
    reportedTotal = Number(latestRecord.expenses) || 0;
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
      name: cat.name,
      value:
        cat.key === 'uncategorized_expense'
          ? uncategorizedVal
          : Number(latestRecord[cat.key]) || 0,
      color: cat.color,
    }));
  }

  const data = rawSlices.filter((item) => item.value > 0);
  const totalExpense = data.reduce((sum, item) => sum + item.value, 0);

  if (totalExpense === 0) {
    return (
      <div className="empty-state" style={{ height: '200px', padding: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          No expenses recorded for this period.
        </p>
      </div>
    );
  }

  const isMostlyUncategorized =
    data.length === 1 && data[0].name.startsWith('Uncategorized');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', width: '100%' }}>
      <div
        className="expense-breakdown"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.5rem',
          width: '100%',
        }}
      >
        <div style={{ width: '196px', height: '196px', position: 'relative', flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={88}
                paddingAngle={data.length > 1 ? 2 : 0}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [formatCurrency(value, currency), name]}
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-color)',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Total
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}
            >
              {formatCurrency(totalExpense, currency, { compact: totalExpense >= 100000 })}
            </div>
          </div>
        </div>

        <div className="expense-legend" style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {data.map((item) => {
            const percent = (item.value / totalExpense) * 100;
            return (
              <div
                key={item.name}
                className="expense-legend-item"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.84rem', gap: '0.75rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  <span
                    className="expense-legend-dot"
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: item.color,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.name}
                  </span>
                </div>
                <div className="expense-legend-value tabular-nums" style={{ fontWeight: 600, color: 'var(--text-main)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {formatCurrency(item.value, currency)}{' '}
                  <span style={{ fontWeight: 400, color: 'var(--text-muted)', marginLeft: '0.25rem' }}>
                    ({formatPercent(percent)})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isMostlyUncategorized && (
        <div className="alert alert-info" style={{ fontSize: '0.76rem', padding: '0.5rem 0.75rem' }}>
          Sub-expense categories were not split for these entries; total operating expenses are shown honestly under Uncategorized / General.
        </div>
      )}
    </div>
  );
}

export default ExpenseBreakdown;
