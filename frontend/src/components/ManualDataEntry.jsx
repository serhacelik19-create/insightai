import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Edit2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatPeriod,
  getCurrencySymbol,
} from '../utils/format';

const EMPTY_FIN = {
  date: '',
  revenue: '',
  expenses: '',
  rent_expense: '',
  personnel_expense: '',
  marketing_expense: '',
  material_expense: '',
  other_expense: '',
};

const EMPTY_PROD = {
  name: '',
  revenue: '',
  units: '',
  cost_per_unit: '',
};

export default function ManualDataEntry({ onSaveSuccess, currency: propCurrency }) {
  const outlet = useOutletContext() || {};
  const currency = propCurrency || outlet.currency || 'USD';
  const symbol = getCurrencySymbol(currency);
  const { lang, t } = useLanguage();

  const [section, setSection] = useState('records');
  const [records, setRecords] = useState([]);
  const [products, setProducts] = useState([]);
  const [showSubExpenses, setShowSubExpenses] = useState(false);

  const [newFin, setNewFin] = useState(EMPTY_FIN);
  const [editingFinId, setEditingFinId] = useState(null);
  const [editFinForm, setEditFinForm] = useState(EMPTY_FIN);

  const [newProd, setNewProd] = useState(EMPTY_PROD);
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdForm, setEditProdForm] = useState(EMPTY_PROD);

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const loadData = useCallback(async () => {
    try {
      const data = await api.getData();
      setRecords(Array.isArray(data?.records) ? data.records : []);
      setProducts(Array.isArray(data?.products) ? data.products : []);
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const syncAll = async () => {
    await loadData();
    if (onSaveSuccess) await onSaveSuccess();
  };

  const buildFinPayload = (form) => ({
    date: form.date.trim(),
    revenue: Number(form.revenue) || 0,
    expenses: Number(form.expenses) || 0,
    rent_expense: form.rent_expense !== '' ? Number(form.rent_expense) : 0,
    personnel_expense: form.personnel_expense !== '' ? Number(form.personnel_expense) : 0,
    marketing_expense: form.marketing_expense !== '' ? Number(form.marketing_expense) : 0,
    material_expense: form.material_expense !== '' ? Number(form.material_expense) : 0,
    other_expense: form.other_expense !== '' ? Number(form.other_expense) : 0,
  });

  const buildProdPayload = (form) => ({
    name: form.name.trim(),
    revenue: Number(form.revenue) || 0,
    units: Number(form.units) || 0,
    cost_per_unit:
      form.cost_per_unit !== '' && form.cost_per_unit !== null
        ? Number(form.cost_per_unit)
        : null,
  });

  const handleAddFin = async (e) => {
    e.preventDefault();
    if (!newFin.date || newFin.revenue === '' || newFin.expenses === '') return;
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await api.createFinancialRecord(buildFinPayload(newFin));
      setNewFin(EMPTY_FIN);
      setStatus({ type: 'success', message: lang === 'tr' ? 'Dönem kaydı eklendi.' : 'Monthly record saved.' });
      await syncAll();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    } finally {
      setSaving(false);
    }
  };

  const startEditFin = (rec) => {
    setEditingFinId(rec.id);
    setEditFinForm({
      date: rec.date || '',
      revenue: String(rec.revenue ?? ''),
      expenses: String(rec.expenses ?? ''),
      rent_expense: rec.rent_expense ? String(rec.rent_expense) : '',
      personnel_expense: rec.personnel_expense ? String(rec.personnel_expense) : '',
      marketing_expense: rec.marketing_expense ? String(rec.marketing_expense) : '',
      material_expense: rec.material_expense ? String(rec.material_expense) : '',
      other_expense: rec.other_expense ? String(rec.other_expense) : '',
    });
  };

  const handleSaveEditFin = async (id) => {
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await api.updateFinancialRecord(id, buildFinPayload(editFinForm));
      setEditingFinId(null);
      setStatus({ type: 'success', message: lang === 'tr' ? 'Kayıt güncellendi.' : 'Record updated.' });
      await syncAll();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFin = async (id) => {
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await api.deleteFinancialRecord(id);
      setStatus({ type: 'success', message: lang === 'tr' ? 'Kayıt silindi.' : 'Record deleted.' });
      await syncAll();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    } finally {
      setSaving(false);
    }
  };

  const handleAddProd = async (e) => {
    e.preventDefault();
    if (!newProd.name.trim() || newProd.revenue === '' || newProd.units === '') return;
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await api.createProduct(buildProdPayload(newProd));
      setNewProd(EMPTY_PROD);
      setStatus({ type: 'success', message: lang === 'tr' ? 'Ürün eklendi.' : 'Product saved.' });
      await syncAll();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    } finally {
      setSaving(false);
    }
  };

  const startEditProd = (prod) => {
    setEditingProdId(prod.id);
    setEditProdForm({
      name: prod.name || '',
      revenue: String(prod.revenue ?? ''),
      units: String(prod.units ?? ''),
      cost_per_unit:
        prod.cost_per_unit !== null && prod.cost_per_unit !== undefined
          ? String(prod.cost_per_unit)
          : '',
    });
  };

  const handleSaveEditProd = async (id) => {
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await api.updateProduct(id, buildProdPayload(editProdForm));
      setEditingProdId(null);
      setStatus({ type: 'success', message: lang === 'tr' ? 'Ürün güncellendi.' : 'Product updated.' });
      await syncAll();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProd = async (id) => {
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await api.deleteProduct(id);
      setStatus({ type: 'success', message: lang === 'tr' ? 'Ürün silindi.' : 'Product deleted.' });
      await syncAll();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || t('common.errorGeneric') });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    if (typeof api.exportCsv === 'function') {
      await api.exportCsv();
    } else if (api.exportCsvUrl) {
      window.open(api.exportCsvUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${section === 'records' ? 'active' : ''}`}
            onClick={() => setSection('records')}
          >
            {t('ledger.tabRecords')} ({records.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${section === 'products' ? 'active' : ''}`}
            onClick={() => setSection('products')}
          >
            {t('ledger.tabProducts')} ({products.length})
          </button>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
          <Download size={14} />
          {t('ledger.exportCsv')}
        </button>
      </div>

      {status.message && (
        <div
          className={`alert ${status.type === 'error' ? 'alert-danger' : 'alert-success'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          {status.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{status.message}</span>
        </div>
      )}

      {section === 'records' ? (
        <>
          <form onSubmit={handleAddFin} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 className="card-title">{t('ledger.addRecord')}</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowSubExpenses((prev) => !prev)}
              >
                {showSubExpenses
                  ? lang === 'tr' ? 'Alt giderleri gizle' : 'Hide sub-expenses'
                  : lang === 'tr' ? 'Alt giderleri göster (isteğe bağlı)' : 'Split sub-expenses (optional)'}
              </button>
            </div>

            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">{t('ledger.dateLabel')}</label>
                <input
                  type="month"
                  className="form-input"
                  value={newFin.date}
                  onChange={(e) => setNewFin({ ...newFin, date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('ledger.revenueLabel')} ({symbol})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={newFin.revenue}
                  onChange={(e) => setNewFin({ ...newFin, revenue: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('ledger.expensesLabel')} ({symbol})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={newFin.expenses}
                  onChange={(e) => setNewFin({ ...newFin, expenses: e.target.value })}
                  required
                />
              </div>
            </div>

            {showSubExpenses && (
              <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '0.75rem', paddingTop: '0.25rem' }}>
                <div className="form-group">
                  <label className="form-label">{t('ledger.rentLabel')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    placeholder="0"
                    value={newFin.rent_expense}
                    onChange={(e) => setNewFin({ ...newFin, rent_expense: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('ledger.personnelLabel')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    placeholder="0"
                    value={newFin.personnel_expense}
                    onChange={(e) => setNewFin({ ...newFin, personnel_expense: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('ledger.marketingLabel')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    placeholder="0"
                    value={newFin.marketing_expense}
                    onChange={(e) => setNewFin({ ...newFin, marketing_expense: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('ledger.materialLabel')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    placeholder="0"
                    value={newFin.material_expense}
                    onChange={(e) => setNewFin({ ...newFin, material_expense: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('ledger.otherLabel')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    placeholder="0"
                    value={newFin.other_expense}
                    onChange={(e) => setNewFin({ ...newFin, other_expense: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {t('ledger.addRecord')}
              </button>
            </div>
          </form>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('common.period')}</th>
                    <th className="num">{t('common.revenue')}</th>
                    <th className="num">{t('common.expenses')}</th>
                    <th className="num">{t('common.profit')}</th>
                    <th className="num">{t('ledger.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                        {t('ledger.noRecords')}
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => {
                      const isEditing = editingFinId === rec.id;
                      const profit = (Number(rec.revenue) || 0) - (Number(rec.expenses) || 0);
                      return (
                        <tr key={rec.id}>
                          <td>
                            {isEditing ? (
                              <input
                                type="month"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', minWidth: '130px' }}
                                value={editFinForm.date}
                                onChange={(e) => setEditFinForm({ ...editFinForm, date: e.target.value })}
                              />
                            ) : (
                              <span style={{ fontWeight: 600 }}>{formatPeriod(rec.date, 'short', lang)}</span>
                            )}
                          </td>
                          <td className="num tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                step="any"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', width: '110px', textAlign: 'right' }}
                                value={editFinForm.revenue}
                                onChange={(e) => setEditFinForm({ ...editFinForm, revenue: e.target.value })}
                              />
                            ) : (
                              formatCurrency(rec.revenue, currency)
                            )}
                          </td>
                          <td className="num tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                step="any"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', width: '110px', textAlign: 'right' }}
                                value={editFinForm.expenses}
                                onChange={(e) => setEditFinForm({ ...editFinForm, expenses: e.target.value })}
                              />
                            ) : (
                              formatCurrency(rec.expenses, currency)
                            )}
                          </td>
                          <td
                            className="num tabular-nums"
                            style={{
                              fontWeight: 600,
                              color: profit >= 0 ? 'var(--positive, #15803D)' : 'var(--negative, #B91C1C)',
                            }}
                          >
                            {formatCurrency(profit, currency)}
                          </td>
                          <td className="num">
                            {isEditing ? (
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleSaveEditFin(rec.id)}
                                  disabled={saving}
                                  title={t('common.save')}
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => setEditingFinId(null)}
                                  title={t('common.cancel')}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => startEditFin(rec)}
                                  title={t('common.edit')}
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => handleDeleteFin(rec.id)}
                                  disabled={saving}
                                  title={t('common.delete')}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={handleAddProd} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 className="card-title">{t('ledger.addProduct')}</h3>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">{t('ledger.productName')}</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={lang === 'tr' ? 'örn., Espresso' : 'e.g., Espresso'}
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('common.revenue')} ({symbol})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={newProd.revenue}
                  onChange={(e) => setNewProd({ ...newProd, revenue: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('ledger.unitsSold')}</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={newProd.units}
                  onChange={(e) => setNewProd({ ...newProd, units: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('ledger.costPerUnit')} ({symbol})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  className="form-input"
                  placeholder={lang === 'tr' ? 'İsteğe bağlı' : 'Optional'}
                  value={newProd.cost_per_unit}
                  onChange={(e) => setNewProd({ ...newProd, cost_per_unit: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Plus size={15} />
                {t('ledger.addProduct')}
              </button>
            </div>
          </form>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('ledger.productName')}</th>
                    <th className="num">{t('ledger.unitsSold')}</th>
                    <th className="num">{t('common.revenue')}</th>
                    <th className="num">{t('ledger.costPerUnit')}</th>
                    <th className="num">{t('common.margin')}</th>
                    <th className="num">{t('ledger.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                        {t('ledger.noProducts')}
                      </td>
                    </tr>
                  ) : (
                    products.map((prod) => {
                      const isEditing = editingProdId === prod.id;
                      const rev = Number(prod.revenue) || 0;
                      const units = Number(prod.units) || 0;
                      const hasCost =
                        prod.cost_per_unit !== null &&
                        prod.cost_per_unit !== undefined &&
                        Number(prod.cost_per_unit) > 0 &&
                        prod.is_costed !== false;
                      const marginPct =
                        hasCost && rev > 0
                          ? ((rev - Number(prod.cost_per_unit) * units) / rev) * 100
                          : null;

                      return (
                        <tr key={prod.id}>
                          <td>
                            {isEditing ? (
                              <input
                                type="text"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', minWidth: '130px' }}
                                value={editProdForm.name}
                                onChange={(e) => setEditProdForm({ ...editProdForm, name: e.target.value })}
                              />
                            ) : (
                              <span style={{ fontWeight: 600 }}>{prod.name}</span>
                            )}
                          </td>
                          <td className="num tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', width: '80px', textAlign: 'right' }}
                                value={editProdForm.units}
                                onChange={(e) => setEditProdForm({ ...editProdForm, units: e.target.value })}
                              />
                            ) : (
                              formatNumber(units, 0, lang)
                            )}
                          </td>
                          <td className="num tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                step="any"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', width: '100px', textAlign: 'right' }}
                                value={editProdForm.revenue}
                                onChange={(e) => setEditProdForm({ ...editProdForm, revenue: e.target.value })}
                              />
                            ) : (
                              formatCurrency(rev, currency)
                            )}
                          </td>
                          <td className="num tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                step="any"
                                className="form-input"
                                style={{ padding: '0.25rem 0.45rem', width: '90px', textAlign: 'right' }}
                                value={editProdForm.cost_per_unit}
                                onChange={(e) => setEditProdForm({ ...editProdForm, cost_per_unit: e.target.value })}
                              />
                            ) : hasCost ? (
                              formatCurrency(prod.cost_per_unit, currency, { decimals: 2 })
                            ) : (
                              <span className="badge badge-neutral">
                                {lang === 'tr' ? 'Maliyet girilmedi' : 'Cost not set'}
                              </span>
                            )}
                          </td>
                          <td className="num tabular-nums">
                            {marginPct !== null ? formatPercent(marginPct) : '—'}
                          </td>
                          <td className="num">
                            {isEditing ? (
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleSaveEditProd(prod.id)}
                                  disabled={saving}
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => setEditingProdId(null)}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => startEditProd(prod)}
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => handleDeleteProd(prod.id)}
                                  disabled={saving}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
