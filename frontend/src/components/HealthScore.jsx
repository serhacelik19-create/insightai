import React, { useState, useEffect } from 'react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, Tooltip } from 'recharts';
import { ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

function HealthScore({ financialRecords, topProducts, healthData: propHealthData }) {
  const [internalHealthData, setInternalHealthData] = useState(null);

  useEffect(() => {
    if (propHealthData) return;

    let isMounted = true;
    api.getHealthScore()
      .then((data) => {
        if (isMounted) setInternalHealthData(data);
      })
      .catch((err) => {
        console.warn('Health score fetch failed, using record-derived metrics:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [propHealthData, financialRecords, topProducts]);

  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;
  const activeData = propHealthData || internalHealthData;

  if (!hasData && !activeData) {
    return (
      <div className="empty-state" style={{ height: '170px', padding: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          No health score data available yet.
        </p>
      </div>
    );
  }

  // Honest local derivation from actual records when backend breakdown isn't present
  const latestMonth = hasData ? financialRecords[financialRecords.length - 1] : null;
  const prevMonth = hasData && financialRecords.length > 1 ? financialRecords[financialRecords.length - 2] : null;

  let localProfitability = 0;
  let localGrowth = 50;
  let localCostControl = 50;
  let localDiversity = 25;
  let localStability = 50;

  if (latestMonth) {
    const rev = Number(latestMonth.revenue) || 0;
    const exp = Number(latestMonth.expenses) || 0;
    const prof = latestMonth.profit !== undefined ? Number(latestMonth.profit) : (rev - exp);

    const marginRatio = rev > 0 ? (prof / rev) : 0;
    localProfitability = Math.round(Math.min(100, Math.max(0, (marginRatio / 0.30) * 100)));

    if (prevMonth && Number(prevMonth.revenue) > 0) {
      const revChange = (rev - Number(prevMonth.revenue)) / Number(prevMonth.revenue);
      localGrowth = Math.round(Math.min(100, Math.max(0, 50 + revChange * 250)));
    }

    const expenseRatio = rev > 0 ? (exp / rev) : 1;
    localCostControl = Math.round(Math.min(100, Math.max(0, 100 - (expenseRatio - 0.5) * 200)));

    const prodCount = Array.isArray(topProducts) ? topProducts.length : 0;
    localDiversity = prodCount >= 4 ? 100 : prodCount === 3 ? 85 : prodCount === 2 ? 65 : prodCount === 1 ? 40 : 20;

    const profitableCount = financialRecords.filter((r) => {
      const rRev = Number(r.revenue) || 0;
      const rExp = Number(r.expenses) || 0;
      const rProf = r.profit !== undefined ? Number(r.profit) : (rRev - rExp);
      return rProf >= 0;
    }).length;
    localStability = Math.round((profitableCount / financialRecords.length) * 100);
  }

  const getMetric = (subjEng, defaultVal) => {
    if (activeData?.radar_metrics && Array.isArray(activeData.radar_metrics)) {
      const found = activeData.radar_metrics.find(
        (m) => m.subject?.toLowerCase() === subjEng.toLowerCase()
      );
      if (found && found.A !== undefined) return Math.round(Number(found.A));
    }
    const key = subjEng.toLowerCase().replace(/\s+/g, '');
    if (activeData?.[key] !== undefined) return Math.round(Number(activeData[key]));
    const keyCamel = subjEng.charAt(0).toLowerCase() + subjEng.slice(1).replace(/\s+/g, '');
    if (activeData?.[keyCamel] !== undefined) return Math.round(Number(activeData[keyCamel]));
    return defaultVal;
  };

  const profitability = getMetric('Profitability', localProfitability);
  const growth = getMetric('Growth', localGrowth);
  const costControl = getMetric('Cost Control', localCostControl);
  const productDiversity = getMetric('Product Diversity', localDiversity);
  const stability = getMetric('Stability', localStability);

  const localOverall = Math.round(
    (profitability + growth + costControl + productDiversity + stability) / 5
  );

  const overallScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        Number(
          activeData?.cash_flow_score ??
          activeData?.overallScore ??
          activeData?.overall_score ??
          localOverall
        ) || 0
      )
    )
  );

  const data = [
    { subject: 'Profitability', A: profitability, fullMark: 100 },
    { subject: 'Growth', A: growth, fullMark: 100 },
    { subject: 'Cost Control', A: costControl, fullMark: 100 },
    { subject: 'Diversity', A: productDiversity, fullMark: 100 },
    { subject: 'Stability', A: stability, fullMark: 100 },
  ];

  let statusText = 'Strong';
  let descText = 'Financial structure is balanced with solid conditions for sustainable growth.';
  let scoreColor = 'var(--color-success)';
  let badgeClass = 'badge-success';
  let StatusIcon = CheckCircle2;

  if (overallScore >= 50 && overallScore < 75) {
    statusText = 'Balanced';
    descText = 'Operational baseline is steady. Margins and unit costs have room for optimization.';
    scoreColor = 'var(--color-warning)';
    badgeClass = 'badge-warning';
    StatusIcon = ShieldCheck;
  } else if (overallScore < 50) {
    statusText = 'At Risk';
    descText = 'Pressure detected in core cost and margin metrics. Immediate cost review advised.';
    scoreColor = 'var(--color-danger)';
    badgeClass = 'badge-danger';
    StatusIcon = AlertTriangle;
  }

  if (activeData?.cash_flow_status) {
    statusText = activeData.cash_flow_status;
  }
  if (activeData?.cash_flow_comment) {
    descText = activeData.cash_flow_comment;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '0.5rem' }}>
      <div style={{ width: '100%', height: '165px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" radius="68%" data={data}>
            <PolarGrid stroke="var(--border-color)" strokeDasharray="2 3" strokeWidth={1} />
            <PolarAngleAxis
              dataKey="subject"
              stroke="var(--text-muted)"
              tickLine={false}
              tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 500 }}
            />
            <Tooltip
              formatter={(val) => [`${val}/100`, 'Score']}
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-color)',
                borderRadius: '6px',
                fontSize: '0.78rem',
              }}
            />
            <Radar
              name="Health Score"
              dataKey="A"
              stroke="var(--color-accent)"
              strokeWidth={1.75}
              fill="var(--color-accent)"
              fillOpacity={0.16}
              dot={{ r: 2.5, fill: 'var(--color-accent)', strokeWidth: 0 }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ textAlign: 'center', marginTop: '0.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <span
            className="tabular-nums"
            style={{
              fontSize: '1.6rem',
              fontWeight: 800,
              color: 'var(--text-main)',
              letterSpacing: '-0.03em',
            }}
          >
            {overallScore}
          </span>
          <span className="tabular-nums" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            / 100
          </span>
          <span
            className={`badge ${badgeClass}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              color: scoreColor,
              textTransform: 'uppercase',
              fontSize: '0.68rem',
            }}
          >
            <StatusIcon size={11} strokeWidth={2.5} />
            {statusText}
          </span>
        </div>

        <p
          style={{
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
            margin: '0.4rem 0 0 0',
            lineHeight: 1.45,
            maxWidth: '290px',
          }}
        >
          {descText}
        </p>
      </div>
    </div>
  );
}

export default HealthScore;
