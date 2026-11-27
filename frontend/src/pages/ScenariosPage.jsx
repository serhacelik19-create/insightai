import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AlertCircle, RefreshCw, Sliders, UploadCloud } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ScenarioAnalysis from '../components/ScenarioAnalysis';
import { api } from '../services/api';

export default function ScenariosPage() {
  const {
    currency = 'USD',
    financialRecords = [],
    topProducts = [],
    fetchData,
  } = useOutletContext() || {};

  const { t } = useLanguage();
  const navigate = useNavigate();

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

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sliders size={20} />
          {t('simulator.title')}
        </h1>
        <p className="page-subtitle">{t('simulator.subtitle')}</p>
      </div>

      {!hasData ? (
        <div
          className="card empty-state"
          style={{ maxWidth: '540px', margin: '2rem auto', padding: '2.75rem 1.75rem', textAlign: 'center' }}
        >
          <p style={{ margin: '0 auto 1.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
            {t('simulator.noDataWarning')}
          </p>
          {demoError && (
            <div
              className="alert alert-danger"
              style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              <AlertCircle size={15} />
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
      ) : (
        <ScenarioAnalysis topProducts={topProducts} currency={currency} />
      )}
    </div>
  );
}
