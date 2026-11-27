import React, { useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  RefreshCw,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ManualDataEntry from '../components/ManualDataEntry';
import { api } from '../services/api';

const MAPPING_FIELDS = [
  { value: '', en: 'Ignore / Do Not Import', tr: 'Yoksay / İçe Aktarma' },
  { value: 'date', labelKey: 'ledger.dateLabel' },
  { value: 'revenue', labelKey: 'ledger.revenueLabel' },
  { value: 'expenses', labelKey: 'ledger.expensesLabel' },
  { value: 'rent_expense', labelKey: 'ledger.rentLabel' },
  { value: 'personnel_expense', labelKey: 'ledger.personnelLabel' },
  { value: 'marketing_expense', labelKey: 'ledger.marketingLabel' },
  { value: 'material_expense', labelKey: 'ledger.materialLabel' },
  { value: 'other_expense', labelKey: 'ledger.otherLabel' },
  { value: 'product', labelKey: 'ledger.productName' },
  { value: 'units', labelKey: 'ledger.unitsSold' },
  { value: 'cost_per_unit', labelKey: 'ledger.costPerUnit' },
];

export default function UploadCenter() {
  const { currency = 'USD', fetchData } = useOutletContext() || {};
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('ledger');
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [columnMapping, setColumnMapping] = useState({});
  const [importMode, setImportMode] = useState('merge');
  const [importLoading, setImportLoading] = useState(false);
  const [importSuccess, setImportSuccess] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);

  const resetUpload = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setColumnMapping({});
    setImportSuccess('');
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSelectFile = async (file) => {
    setSelectedFile(file);
    setPreviewLoading(true);
    setPreviewData(null);
    setImportSuccess('');
    setErrorMsg('');

    try {
      const preview = await api.previewUpload(file);
      setPreviewData(preview);
      const initialMap = {};
      const cols = Array.isArray(preview?.columns) ? preview.columns : [];
      const suggested = preview?.suggested_mapping || {};
      cols.forEach((col) => {
        if (suggested[col]) {
          initialMap[col] = suggested[col];
        } else {
          const entry = Object.entries(suggested).find(([, src]) => src === col);
          initialMap[col] = entry ? entry[0] : '';
        }
      });
      setColumnMapping(initialMap);
    } catch (err) {
      setErrorMsg(err.message || t('common.errorGeneric'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    setImportLoading(true);
    setErrorMsg('');
    setImportSuccess('');

    try {
      const res = await api.uploadFile(selectedFile, { columnMapping, importMode });
      setImportSuccess(
        res?.message || (lang === 'tr' ? 'Veriler başarıyla içe aktarıldı.' : 'Data imported successfully.')
      );
      if (fetchData) await fetchData();
    } catch (err) {
      setErrorMsg(err.message || t('common.errorGeneric'));
    } finally {
      setImportLoading(false);
    }
  };

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    setErrorMsg('');
    try {
      await api.loadDemoData();
      if (fetchData) await fetchData();
      setImportSuccess(lang === 'tr' ? 'Örnek veriler yüklendi.' : 'Sample data loaded.');
    } catch (err) {
      setErrorMsg(err.message || t('common.errorGeneric'));
    } finally {
      setDemoLoading(false);
    }
  };

  const unmatchedCols = previewData?.unmatched_columns || [];
  const sampleRows = Array.isArray(previewData?.sample_rows) ? previewData.sample_rows.slice(0, 5) : [];
  const columns = Array.isArray(previewData?.columns) ? previewData.columns : [];

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        className="page-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}
      >
        <div>
          <h1 className="page-title">{t('ledger.title')}</h1>
          <p className="page-subtitle">{t('ledger.subtitle')}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleLoadDemo} disabled={demoLoading}>
          <RefreshCw size={14} />
          {demoLoading ? t('common.loading') : t('ledger.loadDemo')}
        </button>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'ledger' ? 'active' : ''}`}
          onClick={() => setActiveTab('ledger')}
        >
          {t('ledger.tabRecords')}
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'import' ? 'active' : ''}`}
          onClick={() => setActiveTab('import')}
        >
          {t('ledger.tabImport')}
        </button>
      </div>

      {activeTab === 'ledger' ? (
        <ManualDataEntry currency={currency} onSaveSuccess={fetchData} />
      ) : (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {errorMsg && (
            <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {importSuccess && (
            <div
              className="alert alert-success"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={16} />
                <span>{importSuccess}</span>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/app/overview')}>
                {lang === 'tr' ? 'Genel Bakışa Git' : 'Go to Overview'}
              </button>
            </div>
          )}

          {!previewData ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (!previewLoading && e.dataTransfer.files?.length > 0) {
                  handleSelectFile(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => !previewLoading && fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${isDragging ? 'var(--accent, #1D4ED8)' : 'var(--border-color)'}`,
                borderRadius: '8px',
                padding: '3rem 1.5rem',
                textAlign: 'center',
                cursor: previewLoading ? 'wait' : 'pointer',
                backgroundColor: isDragging ? 'var(--bg-secondary)' : 'transparent',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => e.target.files?.[0] && handleSelectFile(e.target.files[0])}
                style={{ display: 'none' }}
              />
              <UploadCloud size={32} style={{ color: 'var(--accent, #1D4ED8)', marginBottom: '0.75rem' }} />
              <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                {previewLoading ? t('common.loading') : t('ledger.dropzoneText')}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {t('ledger.importSubtitle')}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <FileSpreadsheet size={18} style={{ color: 'var(--accent, #1D4ED8)' }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                      {selectedFile?.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {previewData.total_rows || sampleRows.length} {lang === 'tr' ? 'satır algılandı' : 'rows detected'}
                    </div>
                  </div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={resetUpload}>
                  <RotateCcw size={14} />
                  {lang === 'tr' ? 'Farklı dosya seç' : 'Choose another file'}
                </button>
              </div>

              {unmatchedCols.length > 0 && (
                <div className="alert alert-warning" style={{ fontSize: '0.82rem' }}>
                  <strong>{t('ledger.unmatchedColumns')}:</strong> {unmatchedCols.join(', ')}
                </div>
              )}

              <div>
                <h4 style={{ margin: '0 0 0.6rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  {t('ledger.columnMappingTitle')}
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                  {columns.map((col) => (
                    <div key={col} className="form-group">
                      <label className="form-label">{col}</label>
                      <select
                        className="select-input"
                        value={columnMapping[col] || ''}
                        onChange={(e) =>
                          setColumnMapping((prev) => ({ ...prev, [col]: e.target.value }))
                        }
                      >
                        {MAPPING_FIELDS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.labelKey ? t(opt.labelKey) : opt[lang] || opt.en}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {sampleRows.length > 0 && (
                <div className="table-wrap table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        {columns.map((col) => (
                          <th key={col}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sampleRows.map((row, idx) => (
                        <tr key={idx}>
                          {columns.map((col) => (
                            <td key={col}>{String(row[col] ?? '—')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px solid var(--border-color)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-main)' }}>
                    {t('ledger.importModeLabel')}:
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="importMode"
                      value="merge"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    {t('ledger.modeMerge')}
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="importMode"
                      value="replace"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    {t('ledger.modeReplace')}
                  </label>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleConfirmImport}
                  disabled={importLoading}
                >
                  {importLoading ? t('common.loading') : t('ledger.confirmImportBtn')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
