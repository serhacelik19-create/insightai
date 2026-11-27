import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { Star, AlertTriangle, HelpCircle } from 'lucide-react';
import { formatCurrency, formatPercent, formatCompactNumber } from '../utils/format';

function ProductMatrix({ topProducts, currency = 'USD' }) {
  const hasData = Array.isArray(topProducts) && topProducts.length > 0;

  if (!hasData) {
    return (
      <div className="empty-state" style={{ height: '220px', padding: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          No product performance data found.
        </p>
      </div>
    );
  }

  // Honest margin computation — never fabricate costs when cost_per_unit is null/0
  const processedProducts = topProducts
    .map((item) => {
      const revenue = Number(item.revenue) || 0;
      const units = Number(item.units) || 0;
      const rawCost = item.cost_per_unit;
      const hasCost =
        rawCost !== null &&
        rawCost !== undefined &&
        Number(rawCost) > 0 &&
        item.is_costed !== false;

      const unitCost = hasCost ? Number(rawCost) : null;
      const totalCost = hasCost ? unitCost * units : null;
      const marginRatio = hasCost && revenue > 0 ? (revenue - totalCost) / revenue : null;
      const marginPercent = marginRatio !== null ? marginRatio * 100 : null;

      return {
        ...item,
        revenue,
        units,
        hasCost,
        unitCost,
        marginRatio,
        marginPercent,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const chartData = processedProducts.slice(0, 10);
  const uncostedCount = processedProducts.filter((p) => !p.hasCost).length;

  return (
    <div className="product-matrix" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', width: '100%' }}>
      <div style={{ width: '100%', height: '195px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 24, left: 12, bottom: 5 }}
          >
            <XAxis
              type="number"
              stroke="var(--text-muted)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCompactNumber(v, currency)}
            />
            <YAxis
              dataKey="name"
              type="category"
              stroke="var(--text-muted)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={86}
            />
            <Tooltip
              formatter={(value) => [formatCurrency(value, currency), 'Revenue']}
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-color)',
                borderRadius: '6px',
                fontSize: '0.8rem',
              }}
            />
            <Bar dataKey="revenue" radius={[0, 4, 4, 0]} barSize={12}>
              {chartData.map((entry, index) => {
                let barColor = 'var(--color-accent)';
                if (!entry.hasCost) {
                  barColor = '#94A3B8';
                } else if (entry.marginRatio > 0.40) {
                  barColor = 'var(--color-success)';
                } else if (entry.marginRatio < 0.15) {
                  barColor = 'var(--color-danger)';
                }
                return <Cell key={`cell-${index}`} fill={barColor} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {uncostedCount > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            backgroundColor: 'var(--bg-secondary)',
            padding: '0.4rem 0.65rem',
            borderRadius: 'var(--border-radius-sm)',
            border: '1px solid var(--border-color)',
          }}
        >
          <HelpCircle size={13} style={{ flexShrink: 0 }} />
          <span>
            {uncostedCount} {uncostedCount === 1 ? 'item has' : 'items have'} no unit cost set. Add unit costs in Upload & Manual Entry to compute true margins.
          </span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '210px', overflowY: 'auto', paddingRight: '0.25rem' }}>
        {processedProducts.map((prod, index) => {
          const isStar = prod.hasCost && prod.marginRatio > 0.40;
          const isLowMargin = prod.hasCost && prod.marginRatio < 0.15;

          return (
            <div
              key={prod.id || `${prod.name}-${index}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.55rem 0.75rem',
                backgroundColor: 'var(--bg-main)',
                borderRadius: 'var(--border-radius-sm)',
                border: '1px solid var(--border-light)',
                borderLeft: isStar
                  ? '3px solid var(--color-success)'
                  : isLowMargin
                    ? '3px solid var(--color-danger)'
                    : '3px solid var(--border-color)',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    fontWeight: 600,
                    color: 'var(--text-main)',
                    fontSize: '0.85rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {prod.name}
                </span>
                {isStar && (
                  <span className="badge badge-success" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem', flexShrink: 0 }}>
                    <Star size={10} fill="currentColor" /> High Margin
                  </span>
                )}
                {isLowMargin && (
                  <span className="badge badge-danger" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem', flexShrink: 0 }}>
                    <AlertTriangle size={10} /> Low Margin
                  </span>
                )}
                {!prod.hasCost && (
                  <span className="badge badge-neutral" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem', flexShrink: 0 }}>
                    Cost not set
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.8rem', flexShrink: 0 }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.68rem', textTransform: 'uppercase' }}>Revenue</div>
                  <div className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                    {formatCurrency(prod.revenue, currency)}
                  </div>
                </div>
                <div style={{ textAlign: 'right', minWidth: '58px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.68rem', textTransform: 'uppercase' }}>Margin</div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontWeight: 600,
                      color: !prod.hasCost
                        ? 'var(--text-muted)'
                        : isStar
                          ? 'var(--color-success)'
                          : isLowMargin
                            ? 'var(--color-danger)'
                            : 'var(--text-main)',
                    }}
                  >
                    {prod.hasCost ? formatPercent(prod.marginPercent) : '—'}
                  </div>
                </div>
                <div style={{ textAlign: 'right', minWidth: '76px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.68rem', textTransform: 'uppercase' }}>Unit Cost</div>
                  <div className="tabular-nums" style={{ fontWeight: 600, color: prod.hasCost ? 'var(--text-main)' : 'var(--text-muted)' }}>
                    {prod.hasCost ? formatCurrency(prod.unitCost, currency, { decimals: 2 }) : 'Not set'}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ProductMatrix;
