import React, { useState, useEffect } from 'react';
import { Info, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency } from '../utils/format';

function CashFlowGauge({ financialRecords, healthData: propHealthData, analyticsSummary, currency = 'USD' }) {
  const [internalHealthData, setInternalHealthData] = useState(null);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    if (propHealthData) return;

    let isMounted = true;
    api.getHealthScore()
      .then((data) => {
        if (isMounted) setInternalHealthData(data);
      })
      .catch((err) => {
        console.warn('Health score fetch failed, using record-derived calculation:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [propHealthData, financialRecords]);

  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;
  const activeData = propHealthData || internalHealthData;

  const latestMonth = hasData ? financialRecords[financialRecords.length - 1] : null;
  const prevMonth = hasData && financialRecords.length > 1 ? financialRecords[financialRecords.length - 2] : null;

  let localScore = 0;
  if (latestMonth) {
    const rev = Number(latestMonth.revenue) || 0;
    const exp = Number(latestMonth.expenses) || 0;
    const prof = latestMonth.profit !== undefined ? Number(latestMonth.profit) : (rev - exp);

    const marginRatio = rev > 0 ? (prof / rev) : 0;
    const marginScore = Math.min(100, Math.max(0, (marginRatio / 0.30) * 100));

    let revenueTrendScore = 50;
    if (prevMonth && Number(prevMonth.revenue) > 0) {
      const revChange = (rev - Number(prevMonth.revenue)) / Number(prevMonth.revenue);
      revenueTrendScore = Math.min(100, Math.max(0, 50 + revChange * 500));
    }

    let expenseControlScore = 50;
    if (prevMonth && Number(prevMonth.revenue) > 0 && Number(prevMonth.expenses) > 0) {
      const revChange = (rev - Number(prevMonth.revenue)) / Number(prevMonth.revenue);
      const expChange = (exp - Number(prevMonth.expenses)) / Number(prevMonth.expenses);
      const diff = revChange - expChange;
      expenseControlScore = Math.min(100, Math.max(0, 50 + diff * 200));
    }

    localScore = Math.round(marginScore * 0.4 + revenueTrendScore * 0.3 + expenseControlScore * 0.3);
  }

  if (!hasData && !activeData) {
    return (
      <div className="empty-state" style={{ height: '140px', padding: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          No cash flow data available yet.
        </p>
      </div>
    );
  }

  const rawScore =
    activeData?.cash_flow_score ??
    activeData?.cashFlowScore ??
    activeData?.overallScore ??
    localScore;

  const score = Math.min(100, Math.max(0, Math.round(Number(rawScore) || 0)));

  let strokeColor = 'var(--color-danger)';
  let statusText = 'Risk Alert';
  let badgeBg = 'var(--color-danger-light)';
  let StatusIcon = AlertTriangle;
  let commentText = 'Cash flow is tight. Immediate cost discipline or revenue acceleration is recommended.';

  if (score >= 40 && score < 70) {
    strokeColor = 'var(--color-warning)';
    statusText = 'Balanced';
    badgeBg = 'var(--color-warning-light)';
    StatusIcon = ShieldCheck;
    commentText = 'Operational liquidity is steady with moderate buffer for reinvestment.';
  } else if (score >= 70) {
    strokeColor = 'var(--color-success)';
    statusText = 'Optimal';
    badgeBg = 'var(--color-success-light)';
    StatusIcon = CheckCircle2;
    commentText = 'Healthy operating buffer and positive liquidity trajectory.';
  }

  if (activeData?.cash_flow_comment) {
    commentText = activeData.cash_flow_comment;
  }
  if (activeData?.cash_flow_status) {
    statusText = activeData.cash_flow_status;
  }

  const runway = analyticsSummary?.cash_runway;
  const radius = 54;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * score) / 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '0.75rem', padding: '0.25rem 0' }}>
      <div style={{ position: 'relative', width: '180px', height: '105px', display: 'flex', justifyContent: 'center' }}>
        <svg viewBox="0 0 140 85" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <line x1="16" y1="75" x2="16" y2="70" stroke="var(--border-color)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="70" y1="21" x2="70" y2="16" stroke="var(--border-color)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="124" y1="75" x2="124" y2="70" stroke="var(--border-color)" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M 16 75 A 54 54 0 0 1 124 75"
            fill="none"
            stroke="var(--border-color)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M 16 75 A 54 54 0 0 1 124 75"
            fill="none"
            stroke={strokeColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>

        <div
          style={{
            position: 'absolute',
            bottom: '2px',
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            className="tabular-nums"
            style={{
              fontSize: '2.1rem',
              fontWeight: 800,
              color: 'var(--text-main)',
              lineHeight: 1,
              letterSpacing: '-0.04em',
            }}
          >
            {score}
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              marginTop: '0.3rem',
              padding: '0.15rem 0.5rem',
              borderRadius: '9999px',
              backgroundColor: badgeBg,
              border: `1px solid ${strokeColor}40`,
              fontSize: '0.7rem',
              fontWeight: 600,
              color: strokeColor,
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
            }}
          >
            <StatusIcon size={11} strokeWidth={2.5} />
            {statusText}
          </div>
        </div>
      </div>

      <p
        style={{
          fontSize: '0.78rem',
          color: 'var(--text-secondary)',
          textAlign: 'center',
          margin: 0,
          lineHeight: 1.45,
          maxWidth: '300px',
        }}
      >
        {commentText}
      </p>

      {runway && (
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.45rem 0.65rem',
            borderRadius: 'var(--border-radius-sm)',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            fontSize: '0.75rem',
          }}
        >
          <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
            Reserve ({formatCurrency(runway.cash_balance ?? 0, currency)})
          </span>
          <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
            {runway.runway_months === null || runway.status === 'cash_flow_positive'
              ? 'Cash Flow Positive'
              : `${runway.runway_months} mo runway`}
          </span>
        </div>
      )}

      <div style={{ position: 'relative', marginTop: '0.1rem' }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowTooltip((prev) => !prev)}
          style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}
        >
          <Info size={12} strokeWidth={2} />
          <span>Metric Methodology</span>
        </button>

        {showTooltip && (
          <div
            style={{
              position: 'absolute',
              bottom: '120%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '270px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius-md)',
              padding: '0.85rem',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 30,
              fontSize: '0.73rem',
              color: 'var(--text-main)',
              textAlign: 'left',
              lineHeight: 1.45,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontWeight: 700,
                marginBottom: '0.5rem',
                paddingBottom: '0.35rem',
                borderBottom: '1px solid var(--border-color)',
              }}
            >
              <span style={{ textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: '0.7rem' }}>
                Cash Flow Index Formulation
              </span>
              <button
                type="button"
                onClick={() => setShowTooltip(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  padding: '0 0.2rem',
                }}
              >
                ×
              </button>
            </div>
            <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-secondary)' }}>
              Composite score derived from your recorded periods:
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', color: 'var(--text-secondary)' }}>
              <li>
                <strong style={{ color: 'var(--text-main)' }}>Operating Margin:</strong> Net profit vs 30% target baseline.
              </li>
              <li>
                <strong style={{ color: 'var(--text-main)' }}>Trend Velocity:</strong> Period-over-period revenue momentum.
              </li>
              <li>
                <strong style={{ color: 'var(--text-main)' }}>Cost Control:</strong> Revenue growth vs expense growth spread.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default CashFlowGauge;
