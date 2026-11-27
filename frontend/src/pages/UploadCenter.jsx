import React, { useRef, useState } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  RefreshCw,
  FileSpreadsheet,
  RotateCcw,
} from 'lucide-react';
import ManualDataEntry from '../components/ManualDataEntry';
import { api } from '../services/api';

const MAPPING_FIELD_OPTIONS = [
  { value: '', label: 'Ignore / Do Not Import' },
  { value: 'date', label: 'Period / Date (YYYY-MM)' },
  { value: 'revenue', label: 'Net Revenue / Income' },
  { value: 'expenses', label: 'Total Expenses' },
  { value: 'rent_expense', label: 'Rent Expense' },
  { value: 'personnel_expense', label: 'Personnel Expense' },
  { value: 'marketing_expense', label: 'Marketing Expense' },
  { value: 'material_expense', label: 'Material / COGS Expense' },
  { value: 'other_expense', label: 'Other Expense' },
  { value: 'product', label: 'Product / Service Name' },
  { value: 'units', label: 'Units Sold' },
  { value: 'cost_per_unit', label: 'Unit Cost' },
];

function UploadCenter() {
  const { currency = 'USD', fetchData } = useOutletContext() || {};
  const navigate = useNavigate();

  const [activeUploadTab, setActiveUploadTab] = useState('file');
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  // Step 1: Preview & Mapping state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [columnMapping, setColumnMapping] = useState({});
  const [importMode, setImportMode] = useState('merge');

  // Step 2: Final Import state
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Demo Data state
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoSuccess, setDemoSuccess] = useState('');

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!previewLoading && !importLoading && e.dataTransfer.files?.length > 0) {
      handleSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleSelectFile(file);
  };

  const handleSelectFile = async (file) => {
    setSelectedFile(file);
    setPreviewLoading(true);
    setPreviewData(null);
    setImportResult(null);
    setErrorMsg('');
    setDemoSuccess('');

    try {
      const preview = await api.previewUpload(file);
      setPreviewData(preview);
      // Initialize interactive column mapping from suggested_mapping
      const initialMap = {};
      const cols = Array.isArray(preview?.columns) ? preview.columns : [];
      const suggested = preview?.suggested_mapping || {};
      cols.forEach((col) => {
        if (suggested[col]) {
          initialMap[col] = suggested[col];
        } else {
          // Also check if suggested_mapping is { targetField: sourceCol }
          const matchedEntry = Object.entries(suggested).find(([, src]) => src === col);
          initialMap[col] = matchedEntry ? matchedEntry[0] : '';
        }
      });
      setColumnMapping(initialMap);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to preview this file. Verify it is a valid CSV or Excel (.xlsx/.xls) file.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleMappingChange = (columnName, targetField) => {
    setColumnMapping((prev) => ({
      ...prev,
      [columnName]: targetField,
    }));
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    setImportLoading(true);
    setErrorMsg('');

    // Build clean mapping excluding skipped columns
    const cleanMapping = {};
    Object.entries(columnMapping).forEach(([col, target]) => {
      if (target) cleanMapping[col] = target;
    });

    try {
      const result = await api.uploadFile(selectedFile, {
        columnMapping: cleanMapping,
        importMode,
      });
      setImportResult(result);
      if (fetchData) await fetchData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to import financial data.');
    } finally {
      setImportLoading(false);
    }
  };

  const handleResetUpload = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setColumnMapping({});
    setImportResult(null);
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    setErrorMsg('');
    setDemoSuccess('');
    try {
      await api.loadDemoData();
      if (fetchData) await fetchData();
      setDemoSuccess('Sample SME dataset loaded. You can inspect it in the Dashboard or Manual Entry tab.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load demo dataset.');
    } finally {
      setDemoLoading(false);
    }
  };

  const previewColumns = Array.isArray(previewData?.columns) ? previewData.columns : [];
  const sampleRows = Array.isArray(previewData?.sample_rows) ? previewData.sample_rows : [];
  const unmatchedCols = new Set(previewData?.unmatched_columns || []);

  return (
    <div className="page-container" style={{ maxWidth: '980px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Data &amp; Import Center</h1>
          <p className="page-subtitle">
            Import CSV or Excel spreadsheets with interactive column mapping, or manage records manually.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-outline" onClick={handleLoadDemo} disabled={demoLoading}>
            <RefreshCw size={15} /> {demoLoading ? 'Loading Demo...' : 'Load Demo Data'}
          </button>
        </div>
      </div>

      {demoSuccess && (
        <div className="alert alert-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle size={16} /> {demoSuccess}
          </span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/app/dashboard')}>
            Go to Dashboard <ArrowRight size={14} />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="tab-bar" style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem', gap: '1rem' }}>
          <button
            type="button"
            className={`tab-btn ${activeUploadTab === 'file' ? 'active' : ''}`}
            onClick={() => setActiveUploadTab('file')}
            style={{
              padding: '0.7rem 1.25rem',
              border: 'none',
              background: 'none',
              borderBottom: activeUploadTab === 'file' ? '2.5px solid var(--color-accent)' : '2.5px solid transparent',
              color: activeUploadTab === 'file' ? 'var(--color-accent)' : 'var(--text-secondary)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.94rem',
            }}
          >
            Spreadsheet Import (CSV / Excel)
          </button>
          <button
            type="button"
            className={`tab-btn ${activeUploadTab === 'manual' ? 'active' : ''}`}
            onClick={() => setActiveUploadTab('manual')}
            style={{
              padding: '0.7rem 1.25rem',
              border: 'none',
              background: 'none',
              borderBottom: activeUploadTab === 'manual' ? '2.5px solid var(--color-accent)' : '2.5px solid transparent',
              color: activeUploadTab === 'manual' ? 'var(--color-accent)' : 'var(--text-secondary)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.94rem',
            }}
          >
            Manual Entry &amp; Editor
          </button>
        </div>

        {activeUploadTab === 'file' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Step Indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.82rem' }}>
              <span className={`badge ${!previewData && !importResult ? 'badge-primary' : 'badge-success'}`}>
                1. Upload &amp; Detect Columns
              </span>
              <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
              <span className={`badge ${previewData && !importResult ? 'badge-primary' : importResult ? 'badge-success' : 'badge-neutral'}`}>
                2. Map Columns &amp; Import Mode
              </span>
              <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
              <span className={`badge ${importResult ? 'badge-success' : 'badge-neutral'}`}>
                3. Confirm &amp; Analyze
              </span>
            </div>

            {/* Step 1: Dropzone */}
            {!previewData && !importResult && (
              <>
                <div
                  className={`file-upload-card ${isDragging ? 'dragging' : ''}`}
                  onClick={() => !previewLoading && fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  style={{
                    cursor: previewLoading ? 'not-allowed' : 'pointer',
                    border: isDragging ? '2px dashed var(--color-accent)' : '2px dashed var(--border-color)',
                    backgroundColor: isDragging ? 'var(--color-accent-light)' : 'var(--bg-main)',
                    borderRadius: 'var(--border-radius-md)',
                    padding: '2.5rem 1.5rem',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ color: 'var(--color-accent)', marginBottom: '0.75rem' }}>
                    <UploadCloud size={36} />
                  </div>
                  <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.05rem' }}>
                    {previewLoading ? 'Inspecting spreadsheet columns...' : 'Select or drop a CSV / Excel file'}
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                    Supports <strong>.csv</strong>, <strong>.xlsx</strong>, and <strong>.xls</strong>. You will preview and confirm column mappings before importing.
                  </p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="file-input"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileInputChange}
                    disabled={previewLoading}
                    style={{ display: 'none' }}
                  />
                </div>

                {/* Template Guide */}
                <div style={{ backgroundColor: 'var(--bg-main)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                  <div style={{ padding: '0.9rem 1.25rem', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                      Supported File Structures
                    </h4>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', padding: '1.15rem 1.25rem' }}>
                    <div>
                      <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '0.5rem' }}>
                        Monthly Financials
                      </span>
                      <ul style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', paddingLeft: '1.2rem', margin: 0, lineHeight: 1.75 }}>
                        <li><strong>date</strong> (e.g. 2025-01, Jan 2025)</li>
                        <li><strong>revenue</strong> &amp; <strong>expenses</strong></li>
                        <li>Optional: rent, personnel, marketing, material, other</li>
                      </ul>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '0.5rem' }}>
                        Product &amp; Service Sales
                      </span>
                      <ul style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', paddingLeft: '1.2rem', margin: 0, lineHeight: 1.75 }}>
                        <li><strong>product</strong> (e.g. Espresso, Pro Plan)</li>
                        <li><strong>units</strong> &amp; <strong>revenue</strong></li>
                        <li>Optional: <strong>cost_per_unit</strong></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Interactive Preview, Mapping & Import Mode */}
            {previewData && !importResult && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.85rem 1rem', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <FileSpreadsheet size={20} style={{ color: 'var(--color-accent)' }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{selectedFile?.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        Detected type: <strong>{previewData.detected_type || 'financial'}</strong> •{' '}
                        <span className="tabular-nums">{previewData.total_rows || sampleRows.length}</span> rows •{' '}
                        <span className="tabular-nums">{previewColumns.length}</span> columns
                      </div>
                    </div>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleResetUpload}>
                    <RotateCcw size={13} /> Choose Different File
                  </button>
                </div>

                {unmatchedCols.size > 0 && (
                  <div className="alert alert-warning" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                    <span>
                      {unmatchedCols.size} {unmatchedCols.size === 1 ? 'column was' : 'columns were'} not auto-matched ({Array.from(unmatchedCols).join(', ')}). Map them below or leave as Ignore.
                    </span>
                  </div>
                )}

                {/* Column Mapping Controls */}
                <div>
                  <h4 style={{ margin: '0 0 0.65rem 0', fontSize: '0.92rem', fontWeight: 700 }}>
                    Column Mapping
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.75rem' }}>
                    {previewColumns.map((col) => {
                      const isUnmatched = unmatchedCols.has(col) && !columnMapping[col];
                      return (
                        <div
                          key={col}
                          style={{
                            padding: '0.75rem',
                            borderRadius: 'var(--border-radius-sm)',
                            backgroundColor: 'var(--bg-main)',
                            border: isUnmatched ? '1px solid var(--color-warning)' : '1px solid var(--border-color)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.35rem',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>{col}</span>
                            {isUnmatched && <span className="badge badge-warning" style={{ fontSize: '0.66rem' }}>Unmatched</span>}
                          </div>
                          <select
                            className="select-input form-input"
                            value={columnMapping[col] || ''}
                            onChange={(e) => handleMappingChange(col, e.target.value)}
                          >
                            {MAPPING_FIELD_OPTIONS.map((opt) => (
                              <option key={opt.value || 'skip'} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Sample Rows Preview Table */}
                {sampleRows.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 0.65rem 0', fontSize: '0.92rem', fontWeight: 700 }}>
                      Sample Data Preview (first {sampleRows.length} rows)
                    </h4>
                    <div className="table-wrapper" style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', overflowX: 'auto' }}>
                      <table className="data-table" style={{ width: '100%' }}>
                        <thead>
                          <tr>
                            {previewColumns.map((col) => (
                              <th key={col}>
                                <div>{col}</div>
                                <div style={{ fontSize: '0.68rem', fontWeight: 500, color: 'var(--color-accent)', textTransform: 'none' }}>
                                  {columnMapping[col] ? `→ ${columnMapping[col]}` : 'Skipped'}
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sampleRows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {previewColumns.map((col) => (
                                <td key={col} className="tabular-nums" style={{ fontSize: '0.82rem' }}>
                                  {Array.isArray(row)
                                    ? String(row[previewColumns.indexOf(col)] ?? '—')
                                    : String(row?.[col] ?? '—')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Import Mode Selector */}
                <div style={{ padding: '1rem', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ margin: '0 0 0.65rem 0', fontSize: '0.9rem', fontWeight: 700 }}>Import Mode</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.75rem' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.6rem',
                        padding: '0.75rem',
                        borderRadius: 'var(--border-radius-sm)',
                        border: importMode === 'merge' ? '1.5px solid var(--color-accent)' : '1px solid var(--border-color)',
                        backgroundColor: importMode === 'merge' ? 'var(--color-accent-light)' : 'var(--bg-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="merge"
                        checked={importMode === 'merge'}
                        onChange={() => setImportMode('merge')}
                        style={{ marginTop: '0.2rem' }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Merge / Upsert (Recommended)</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          Updates matching periods (YYYY-MM) or products and preserves older records.
                        </div>
                      </div>
                    </label>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.6rem',
                        padding: '0.75rem',
                        borderRadius: 'var(--border-radius-sm)',
                        border: importMode === 'replace' ? '1.5px solid var(--color-danger)' : '1px solid var(--border-color)',
                        backgroundColor: importMode === 'replace' ? 'var(--color-danger-light)' : 'var(--bg-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="replace"
                        checked={importMode === 'replace'}
                        onChange={() => setImportMode('replace')}
                        style={{ marginTop: '0.2rem' }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Replace Existing Data</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          Clears existing imported dataset of this type and replaces it with this file.
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-outline" onClick={handleResetUpload} disabled={importLoading}>
                    Cancel
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleConfirmImport} disabled={importLoading}>
                    <CheckCircle size={15} /> {importLoading ? 'Importing...' : 'Confirm & Import Data'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Import Summary */}
            {importResult && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <CheckCircle size={18} />
                  <span>
                    {importResult.message || `${selectedFile?.name} imported successfully (${importResult.import_mode || importMode} mode).`}
                  </span>
                </div>

                <div style={{ padding: '1.25rem', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Sparkles size={17} style={{ color: 'var(--color-accent)' }} /> Import Quality Report
                  </h4>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                    <span className="badge badge-primary" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
                      Quality Score: {importResult.quality_score || 'A'}
                    </span>
                    <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }} className="tabular-nums">
                      <strong>{importResult.records_count ?? 0}</strong> financial periods •{' '}
                      <strong>{importResult.products_count ?? 0}</strong> products processed
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)' }}>
                      <h5 style={{ color: 'var(--color-success)', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <CheckCircle size={15} /> Strengths
                      </h5>
                      <ul style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', paddingLeft: '1.2rem', margin: 0, lineHeight: 1.6 }}>
                        {(importResult.strong_points || ['Canonical date parsing applied', 'No negative anomalies']).map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>

                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)' }}>
                      <h5 style={{ color: 'var(--color-warning)', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <AlertTriangle size={15} /> Observations
                      </h5>
                      <ul style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', paddingLeft: '1.2rem', margin: 0, lineHeight: 1.6 }}>
                        {(importResult.missing_points?.length ? importResult.missing_points : ['No structural gaps flagged']).map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline" onClick={handleResetUpload}>
                    Import Another File
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => navigate('/app/dashboard')}>
                    Go to Dashboard <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <ManualDataEntry
            currency={currency}
            onSaveSuccess={async () => {
              if (fetchData) await fetchData();
            }}
          />
        )}
      </div>
    </div>
  );
}

export default UploadCenter;
