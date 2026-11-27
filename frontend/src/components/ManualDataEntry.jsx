import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Trash2, Edit2, Check, X, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency, formatPeriod, getCurrencySymbol } from '../utils/format';

const EMPTY_FINANCIAL = {
  date: '',
  revenue: '',
  expenses: '',
  rent_expense: '',
  personnel_expense: '',
  marketing_expense: '',
  material_expense: '',
  other_expense: '',
};

const EMPTY_PRODUCT = {
  name: '',
  revenue: '',
  units: '',
  cost_per_unit: '',
};

function ManualDataEntry({ onSaveSuccess, currency: propCurrency }) {
  const outlet = useOutletContext() || {};
  const currency = propCurrency || outlet.currency || 'USD';
  const currencySymbol = getCurrencySymbol(currency);

  const [activeTab, setActiveTab] = useState('financial');
  const [financials, setFinancials] = useState([]);
  const [products, setProducts] = useState([]);

  const [newFin, setNewFin] = useState(EMPTY_FINANCIAL);
  const [editingFinId, setEditingFinId] = useState(null);
  const [editFinForm, setEditFinForm] = useState(EMPTY_FINANCIAL);

  const [newProd, setNewProd] = useState(EMPTY_PRODUCT);
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdForm, setEditProdForm] = useState(EMPTY_PRODUCT);

  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      const data = await api.getData();
      setFinancials(Array.isArray(data?.records) ? data.records : []);
      setProducts(Array.isArray(data?.products) ? data.products : []);
    } catch (err) {
      console.warn('Failed to fetch records:', err);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const notifyParent = async () => {
    await loadRecords();
    if (onSaveSuccess) await onSaveSuccess();
  };

  const buildFinPayload = (formObj) => ({
    date: formObj.date.trim(),
    revenue: Number(formObj.revenue),
    expenses: Number(formObj.expenses),
    rent_expense: formObj.rent_expense !== '' ? Number(formObj.rent_expense) : 0,
    personnel_expense: formObj.personnel_expense !== '' ? Number(formObj.personnel_expense) : 0,
    marketing_expense: formObj.marketing_expense !== '' ? Number(formObj.marketing_expense) : 0,
    material_expense: formObj.material_expense !== '' ? Number(formObj.material_expense) : 0,
    other_expense: formObj.other_expense !== '' ? Number(formObj.other_expense) : 0,
  });

  const buildProdPayload = (formObj) => ({
    name: formObj.name.trim(),
    revenue: Number(formObj.revenue),
    units: Number(formObj.units),
    cost_per_unit: formObj.cost_per_unit !== '' && formObj.cost_per_unit !== null
      ? Number(formObj.cost_per_unit)
      : null,
  });

  const handleAddFinancial = async (e) => {
    e.preventDefault();
    if (!newFin.date || newFin.revenue === '' || newFin.expenses === '') return;

    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await api.createFinancialRecord(buildFinPayload(newFin));
      setStatus({ type: 'success', message: 'Financial period saved successfully.' });
      setNewFin(EMPTY_FINANCIAL);
      await notifyParent();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to save financial period.' });
    } finally {
      setLoading(false);
    }
  };

  const startEditFinancial = (fin) => {
    setEditingFinId(fin.id);
    setEditFinForm({
      date: fin.date || '',
      revenue: String(fin.revenue ?? ''),
      expenses: String(fin.expenses ?? ''),
      rent_expense: fin.rent_expense ? String(fin.rent_expense) : '',
      personnel_expense: fin.personnel_expense ? String(fin.personnel_expense) : '',
      marketing_expense: fin.marketing_expense ? String(fin.marketing_expense) : '',
      material_expense: fin.material_expense ? String(fin.material_expense) : '',
      other_expense: fin.other_expense ? String(fin.other_expense) : '',
    });
    setStatus({ type: '', message: '' });
  };

  const handleUpdateFinancial = async (e) => {
    e.preventDefault();
    if (!editingFinId) return;

    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await api.updateFinancialRecord(editingFinId, buildFinPayload(editFinForm));
      setStatus({ type: 'success', message: 'Financial period updated.' });
      setEditingFinId(null);
      await notifyParent();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to update financial period.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFinancial = async (id) => {
    if (!id) return;
    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await api.deleteFinancialRecord(id);
      setStatus({ type: 'success', message: 'Financial period deleted.' });
      if (editingFinId === id) setEditingFinId(null);
      await notifyParent();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to delete financial period.' });
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProd.name || newProd.revenue === '' || newProd.units === '') return;

    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await api.createProduct(buildProdPayload(newProd));
      setStatus({ type: 'success', message: 'Product/service added successfully.' });
      setNewProd(EMPTY_PRODUCT);
      await notifyParent();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to add product/service.' });
    } finally {
      setLoading(false);
    }
  };

  const startEditProduct = (prod) => {
    setEditingProdId(prod.id);
    setEditProdForm({
      name: prod.name || '',
      revenue: String(prod.revenue ?? ''),
      units: String(prod.units ?? ''),
      cost_per_unit: prod.cost_per_unit !== null && prod.cost_per_unit !== undefined && Number(prod.cost_per_unit) > 0
        ? String(prod.cost_per_unit)
        : '',
    });
    setStatus({ type: '', message: '' });
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProdId) return;

    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await api.updateProduct(editingProdId, buildProdPayload(editProdForm));
      setStatus({ type: 'success', message: 'Product/service updated.' });
      setEditingProdId(null);
      await notifyParent();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to update product/service.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!id) return;
    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await api.deleteProduct(id);
      setStatus({ type: 'success', message: 'Product/service deleted.' });
      if (editingProdId === id) setEditingProdId(null);
      await notifyParent();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to delete product/service.' });
    } finally {
      setLoading(false);
    }
  };

  const getUncategorizedAmount = (fin) => {
    if (fin.uncategorized_expense !== undefined && fin.uncategorized_expense !== null) {
      return Number(fin.uncategorized_expense) || 0;
    }
    const named =
      (Number(fin.rent_expense) || 0) +
      (Number(fin.personnel_expense) || 0) +
      (Number(fin.marketing_expense) || 0) +
      (Number(fin.material_expense) || 0) +
      (Number(fin.other_expense) || 0);
    return Math.max(0, (Number(fin.expenses) || 0) - named);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      <div className="tab-bar" style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'financial' ? 'active' : ''}`}
          onClick={() => { setActiveTab('financial'); setStatus({ type: '', message: '' }); }}
          style={{
            padding: '0.65rem 1.1rem',
            border: 'none',
            background: 'none',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
            borderBottom: activeTab === 'financial' ? '2.5px solid var(--color-accent)' : '2.5px solid transparent',
            color: activeTab === 'financial' ? 'var(--color-accent)' : 'var(--text-secondary)',
          }}
        >
          Monthly Financials ({financials.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'product' ? 'active' : ''}`}
          onClick={() => { setActiveTab('product'); setStatus({ type: '', message: '' }); }}
          style={{
            padding: '0.65rem 1.1rem',
            border: 'none',
            background: 'none',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
            borderBottom: activeTab === 'product' ? '2.5px solid var(--color-accent)' : '2.5px solid transparent',
            color: activeTab === 'product' ? 'var(--color-accent)' : 'var(--text-secondary)',
          }}
        >
          Products &amp; Services ({products.length})
        </button>
      </div>

      {status.message && (
        <div
          className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-danger'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          {status.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{status.message}</span>
        </div>
      )}

      {activeTab === 'financial' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form
            onSubmit={handleAddFinancial}
            className="form-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
              gap: '0.9rem',
              backgroundColor: 'var(--bg-main)',
              padding: '1.15rem',
              borderRadius: 'var(--border-radius-md)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div className="form-group">
              <label className="form-label">Period (YYYY-MM) *</label>
              <input
                type="month"
                value={newFin.date}
                onChange={(e) => setNewFin({ ...newFin, date: e.target.value })}
                required
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Net Revenue ({currencySymbol}) *</label>
              <input
                type="number"
                placeholder="0"
                min="0"
                step="0.01"
                value={newFin.revenue}
                onChange={(e) => setNewFin({ ...newFin, revenue: e.target.value })}
                required
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Total Expenses ({currencySymbol}) *</label>
              <input
                type="number"
                placeholder="0"
                min="0"
                step="0.01"
                value={newFin.expenses}
                onChange={(e) => setNewFin({ ...newFin, expenses: e.target.value })}
                required
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Rent (Optional)</label>
              <input
                type="number"
                placeholder="Unallocated"
                min="0"
                step="0.01"
                value={newFin.rent_expense}
                onChange={(e) => setNewFin({ ...newFin, rent_expense: e.target.value })}
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Personnel (Optional)</label>
              <input
                type="number"
                placeholder="Unallocated"
                min="0"
                step="0.01"
                value={newFin.personnel_expense}
                onChange={(e) => setNewFin({ ...newFin, personnel_expense: e.target.value })}
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Marketing (Optional)</label>
              <input
                type="number"
                placeholder="Unallocated"
                min="0"
                step="0.01"
                value={newFin.marketing_expense}
                onChange={(e) => setNewFin({ ...newFin, marketing_expense: e.target.value })}
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Materials / COGS (Optional)</label>
              <input
                type="number"
                placeholder="Unallocated"
                min="0"
                step="0.01"
                value={newFin.material_expense}
                onChange={(e) => setNewFin({ ...newFin, material_expense: e.target.value })}
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Other (Optional)</label>
              <input
                type="number"
                placeholder="Unallocated"
                min="0"
                step="0.01"
                value={newFin.other_expense}
                onChange={(e) => setNewFin({ ...newFin, other_expense: e.target.value })}
                className="form-input text-input tabular-nums"
              />
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Leave optional sub-expenses blank if you only track total expenses; remaining costs stay marked as Uncategorized.
              </span>
              <button type="submit" disabled={loading} className="btn btn-primary">
                <Plus size={15} /> {loading ? 'Saving...' : 'Add Period'}
              </button>
            </div>
          </form>

          {editingFinId && (
            <form
              onSubmit={handleUpdateFinancial}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '0.8rem',
                backgroundColor: 'var(--color-accent-light)',
                padding: '1rem',
                borderRadius: 'var(--border-radius-md)',
                border: '1px solid var(--color-accent)',
              }}
            >
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
                  Editing Period: {formatPeriod(editFinForm.date, 'short')}
                </strong>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingFinId(null)}>
                  <X size={14} /> Cancel
                </button>
              </div>
              <div className="form-group">
                <label className="form-label">Period</label>
                <input
                  type="month"
                  value={editFinForm.date}
                  onChange={(e) => setEditFinForm({ ...editFinForm, date: e.target.value })}
                  required
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Revenue ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.revenue}
                  onChange={(e) => setEditFinForm({ ...editFinForm, revenue: e.target.value })}
                  required
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expenses ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.expenses}
                  onChange={(e) => setEditFinForm({ ...editFinForm, expenses: e.target.value })}
                  required
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rent</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.rent_expense}
                  onChange={(e) => setEditFinForm({ ...editFinForm, rent_expense: e.target.value })}
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Personnel</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.personnel_expense}
                  onChange={(e) => setEditFinForm({ ...editFinForm, personnel_expense: e.target.value })}
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Marketing</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.marketing_expense}
                  onChange={(e) => setEditFinForm({ ...editFinForm, marketing_expense: e.target.value })}
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Materials</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.material_expense}
                  onChange={(e) => setEditFinForm({ ...editFinForm, material_expense: e.target.value })}
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Other</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editFinForm.other_expense}
                  onChange={(e) => setEditFinForm({ ...editFinForm, other_expense: e.target.value })}
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="submit" disabled={loading} className="btn btn-primary btn-sm">
                  <Check size={14} /> Save Changes
                </button>
              </div>
            </form>
          )}

          <div className="table-wrapper">
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Period</th>
                  <th style={{ textAlign: 'right' }}>Revenue</th>
                  <th style={{ textAlign: 'right' }}>Expenses</th>
                  <th style={{ textAlign: 'right' }}>Net Profit</th>
                  <th>Expense Breakdown</th>
                  <th style={{ textAlign: 'center', width: '95px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {financials.map((fin, idx) => {
                  const profit = fin.profit !== undefined ? Number(fin.profit) : (Number(fin.revenue) - Number(fin.expenses));
                  const uncat = getUncategorizedAmount(fin);
                  return (
                    <tr key={fin.id || idx}>
                      <td style={{ fontWeight: 600 }}>{formatPeriod(fin.date, 'short')}</td>
                      <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(fin.revenue, currency)}</td>
                      <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(fin.expenses, currency)}</td>
                      <td
                        className="tabular-nums"
                        style={{
                          textAlign: 'right',
                          color: profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                          fontWeight: 600,
                        }}
                      >
                        {formatCurrency(profit, currency)}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {[
                          Number(fin.rent_expense) > 0 && `Rent ${formatCurrency(fin.rent_expense, currency)}`,
                          Number(fin.personnel_expense) > 0 && `Staff ${formatCurrency(fin.personnel_expense, currency)}`,
                          Number(fin.marketing_expense) > 0 && `Mktg ${formatCurrency(fin.marketing_expense, currency)}`,
                          Number(fin.material_expense) > 0 && `Mat ${formatCurrency(fin.material_expense, currency)}`,
                          Number(fin.other_expense) > 0 && `Other ${formatCurrency(fin.other_expense, currency)}`,
                          uncat > 0 && `Uncategorized ${formatCurrency(uncat, currency)}`,
                        ]
                          .filter(Boolean)
                          .join(' • ') || '—'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => startEditFinancial(fin)}
                            title="Edit period"
                            style={{ padding: '0.3rem 0.45rem' }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={loading}
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteFinancial(fin.id)}
                            title="Delete period"
                            style={{ padding: '0.3rem 0.45rem' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {financials.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                      No financial periods recorded yet. Add one above to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form
            onSubmit={handleAddProduct}
            className="form-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
              gap: '0.9rem',
              backgroundColor: 'var(--bg-main)',
              padding: '1.15rem',
              borderRadius: 'var(--border-radius-md)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div className="form-group">
              <label className="form-label">Product / Service Name *</label>
              <input
                type="text"
                placeholder="e.g. Specialty Espresso"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                required
                className="form-input text-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Units Sold *</label>
              <input
                type="number"
                placeholder="0"
                min="0"
                step="1"
                value={newProd.units}
                onChange={(e) => setNewProd({ ...newProd, units: e.target.value })}
                required
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Total Revenue ({currencySymbol}) *</label>
              <input
                type="number"
                placeholder="0"
                min="0"
                step="0.01"
                value={newProd.revenue}
                onChange={(e) => setNewProd({ ...newProd, revenue: e.target.value })}
                required
                className="form-input text-input tabular-nums"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Unit Cost ({currencySymbol}, Optional)</label>
              <input
                type="number"
                placeholder="Leave blank if unknown"
                min="0"
                step="0.01"
                value={newProd.cost_per_unit}
                onChange={(e) => setNewProd({ ...newProd, cost_per_unit: e.target.value })}
                className="form-input text-input tabular-nums"
              />
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={loading} className="btn btn-primary">
                <Plus size={15} /> {loading ? 'Saving...' : 'Add Product / Service'}
              </button>
            </div>
          </form>

          {editingProdId && (
            <form
              onSubmit={handleUpdateProduct}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '0.8rem',
                backgroundColor: 'var(--color-accent-light)',
                padding: '1rem',
                borderRadius: 'var(--border-radius-md)',
                border: '1px solid var(--color-accent)',
              }}
            >
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
                  Editing Product: {editProdForm.name}
                </strong>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingProdId(null)}>
                  <X size={14} /> Cancel
                </button>
              </div>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  value={editProdForm.name}
                  onChange={(e) => setEditProdForm({ ...editProdForm, name: e.target.value })}
                  required
                  className="form-input text-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Units</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editProdForm.units}
                  onChange={(e) => setEditProdForm({ ...editProdForm, units: e.target.value })}
                  required
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Revenue ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editProdForm.revenue}
                  onChange={(e) => setEditProdForm({ ...editProdForm, revenue: e.target.value })}
                  required
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Unit Cost ({currencySymbol})</label>
                <input
                  type="number"
                  placeholder="Optional"
                  min="0"
                  step="0.01"
                  value={editProdForm.cost_per_unit}
                  onChange={(e) => setEditProdForm({ ...editProdForm, cost_per_unit: e.target.value })}
                  className="form-input text-input tabular-nums"
                />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={loading} className="btn btn-primary btn-sm">
                  <Check size={14} /> Save Changes
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {products.map((prod, idx) => {
              const hasCost = prod.cost_per_unit !== null && prod.cost_per_unit !== undefined && Number(prod.cost_per_unit) > 0 && prod.is_costed !== false;
              return (
                <div
                  key={prod.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    padding: '0.85rem 1rem',
                    backgroundColor: 'var(--bg-main)',
                    borderRadius: 'var(--border-radius-md)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div>
                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.94rem', fontWeight: 600 }}>{prod.name}</h4>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }} className="tabular-nums">
                      Volume: <strong>{prod.units} units</strong> • Unit Cost:{' '}
                      <strong>
                        {hasCost ? formatCurrency(prod.cost_per_unit, currency, { decimals: 2 }) : 'Cost not set'}
                      </strong>
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Revenue</div>
                      <div className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        {formatCurrency(prod.revenue, currency)}
                      </div>
                    </div>
                    <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => startEditProduct(prod)}
                        title="Edit product"
                        style={{ padding: '0.3rem 0.45rem' }}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteProduct(prod.id)}
                        title="Delete product"
                        style={{ padding: '0.3rem 0.45rem' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {products.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)' }}>
                No products or services recorded yet. Add one above to track product margins.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ManualDataEntry;
