import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency, formatNumber, formatPercent } from '../utils/format';

export default function ProductMatrix({ topProducts = [], currency = 'USD' }) {
  const { lang, t } = useLanguage();

  if (!Array.isArray(topProducts) || topProducts.length === 0) {
    return null;
  }

  const processed = [...topProducts]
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
      const marginPercent = hasCost && revenue > 0 ? ((revenue - totalCost) / revenue) * 100 : null;

      return {
        ...item,
        revenue,
        units,
        hasCost,
        unitCost,
        marginPercent,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="table-wrap table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>{t('ledger.productName')}</th>
            <th className="num">{t('ledger.unitsSold')}</th>
            <th className="num">{t('common.revenue')}</th>
            <th className="num">{t('common.margin')}</th>
          </tr>
        </thead>
        <tbody>
          {processed.map((prod, idx) => {
            let marginBadgeClass = 'badge badge-neutral';
            if (prod.hasCost && prod.marginPercent !== null) {
              if (prod.marginPercent >= 30) marginBadgeClass = 'badge badge-positive';
              else if (prod.marginPercent < 15) marginBadgeClass = 'badge badge-negative';
            }

            return (
              <tr key={prod.id || `${prod.name}-${idx}`}>
                <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{prod.name}</td>
                <td className="num tabular-nums">{formatNumber(prod.units, 0, lang)}</td>
                <td className="num tabular-nums" style={{ fontWeight: 600 }}>
                  {formatCurrency(prod.revenue, currency)}
                </td>
                <td className="num tabular-nums">
                  {prod.hasCost && prod.marginPercent !== null ? (
                    <span className={marginBadgeClass}>{formatPercent(prod.marginPercent)}</span>
                  ) : (
                    <span className="badge badge-neutral">
                      {lang === 'tr' ? 'Maliyet girilmedi' : 'Cost not set'}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
