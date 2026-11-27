import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  AlertTriangle,
  Lock,
  CheckCircle,
  Loader2,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency, formatPercent, getCurrencySymbol } from '../utils/format';

const CATEGORIES = ['Main Course', 'Appetizer', 'Beverage', 'Dessert'];

const EMPTY_MENU_FORM = {
  item_name: '',
  category: 'Main Course',
  sale_price: '',
  portion_cost: '',
};

function getFoodCostMetrics(portionCost, salePrice) {
  const pCost = Number(portionCost) || 0;
  const sPrice = Number(salePrice) || 0;
  if (sPrice <= 0) {
    return { percent: 0, grossMargin: 0, grossMarginPercent: 0, level: 'neutral', label: 'Invalid Price' };
  }
  const percent = (pCost / sPrice) * 100;
  const grossMargin = sPrice - pCost;
  const grossMarginPercent = (grossMargin / sPrice) * 100;

  if (percent > 35) {
    return { percent, grossMargin, grossMarginPercent, level: 'danger', label: 'Risk' };
  }
  if (percent >= 30) {
    return { percent, grossMargin, grossMarginPercent, level: 'warning', label: 'Watch' };
  }
  return { percent, grossMargin, grossMarginPercent, level: 'success', label: 'Optimal' };
}

function MenuManager() {
  const { businessType, currency = 'USD', fetchData, triggerAnalysis } = useOutletContext() || {};
  const currencySymbol = getCurrencySymbol(currency);

  const [menuList, setMenuList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState(EMPTY_MENU_FORM);
  const [editingId, setEditingId] = useState(null);

  const fetchMenu = useCallback(async () => {
    if (businessType !== 'restaurant') return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getMenu();
      setMenuList(Array.isArray(data) ? data : (data?.menu || data?.data || []));
    } catch (err) {
      setError(err.message || 'Error loading menu items.');
    } finally {
      setLoading(false);
    }
  }, [businessType]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  const notifyParent = async () => {
    await fetchMenu();
    if (fetchData) await fetchData();
    if (triggerAnalysis) triggerAnalysis(true);
  };

  const ledgerStats = useMemo(() => {
    const count = menuList.length;
    if (count === 0) {
      return { count: 0, avgFoodCost: 0, avgMarginPercent: 0, riskyCount: 0 };
    }
    let sumFoodCost = 0;
    let riskyCount = 0;
    menuList.forEach((item) => {
      const s = Number(item.sale_price) || 0;
      const c = Number(item.portion_cost) || 0;
      const fc = s > 0 ? (c / s) * 100 : 0;
      sumFoodCost += fc;
      if (fc > 35) riskyCount += 1;
    });
    const avgFoodCost = sumFoodCost / count;
    return {
      count,
      avgFoodCost,
      avgMarginPercent: 100 - avgFoodCost,
      riskyCount,
    };
  }, [menuList]);

  const filteredMenuList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuList.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        (item.item_name && item.item_name.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [menuList, selectedCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts = { All: menuList.length };
    CATEGORIES.forEach((cat) => {
      counts[cat] = menuList.filter((item) => item.category === cat).length;
    });
    return counts;
  }, [menuList]);

  if (businessType !== 'restaurant') {
    return (
      <div className="page-container">
        <div className="card empty-state" style={{ maxWidth: '580px', margin: '3rem auto', textAlign: 'center', padding: '3rem 2rem' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto' }}>
            <Lock size={26} />
          </div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.6rem' }}>
            Menu &amp; Recipe Margin Ledger Locked
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
            This module is active for <strong>Restaurant &amp; Cafe</strong> businesses. Switch your business type in Settings to unlock menu engineering.
          </p>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.item_name.trim() || form.sale_price === '' || form.portion_cost === '') {
      setError('Please enter dish name, sale price, and portion cost.');
      return;
    }

    setSubmitLoading(true);
    setError('');
    setSuccess('');

    const payload = {
      item_name: form.item_name.trim(),
      category: form.category,
      sale_price: Number(form.sale_price),
      portion_cost: Number(form.portion_cost),
    };

    try {
      if (editingId) {
        await api.updateMenu(editingId, payload);
        setSuccess(`Updated "${payload.item_name}".`);
        setEditingId(null);
      } else {
        await api.createMenu(payload);
        setSuccess(`Added "${payload.item_name}" to menu ledger.`);
      }
      setForm(EMPTY_MENU_FORM);
      await notifyParent();
      setTimeout(() => setSuccess(''), 3500);
    } catch (err) {
      setError(err.message || 'Error saving menu item.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      item_name: item.item_name || '',
      category: item.category || 'Main Course',
      sale_price: String(item.sale_price ?? ''),
      portion_cost: String(item.portion_cost ?? ''),
    });
    setError('');
    setSuccess('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_MENU_FORM);
    setError('');
  };

  const handleDelete = async (id, itemName) => {
    if (!window.confirm(`Remove "${itemName || 'this item'}" from the menu ledger?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.deleteMenu(id);
      if (editingId === id) {
        setEditingId(null);
        setForm(EMPTY_MENU_FORM);
      }
      setSuccess('Menu item removed.');
      await notifyParent();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Error deleting menu item.');
    }
  };

  const previewSalePrice = Number(form.sale_price) || 0;
  const previewPortionCost = Number(form.portion_cost) || 0;
  const previewMetrics = getFoodCostMetrics(previewPortionCost, previewSalePrice);

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      <div className="page-header">
        <h1 className="page-title">Menu &amp; Recipe Margin Ledger</h1>
        <p className="page-subtitle">
          Track dish pricing, portion food cost ratios, and gross contribution per plate.
        </p>
      </div>

      {/* KPI Summary Bar */}
      <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="kpi-card card" style={{ padding: '1.1rem' }}>
          <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Portfolio Volume
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem' }}>
            {ledgerStats.count}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Active recipes</div>
        </div>

        <div className="kpi-card card" style={{ padding: '1.1rem' }}>
          <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Avg Food Cost %
          </div>
          <div
            className="kpi-value tabular-nums"
            style={{
              fontSize: '1.5rem',
              fontWeight: 800,
              marginTop: '0.35rem',
              color: ledgerStats.avgFoodCost > 35 ? 'var(--color-danger)' : ledgerStats.avgFoodCost >= 30 ? 'var(--color-warning)' : 'var(--color-success)',
            }}
          >
            {formatPercent(ledgerStats.avgFoodCost)}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Target &le; 30%</div>
        </div>

        <div className="kpi-card card" style={{ padding: '1.1rem' }}>
          <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Avg Gross Margin
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem', color: 'var(--color-accent)' }}>
            {formatPercent(ledgerStats.avgMarginPercent)}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Portfolio yield</div>
        </div>

        <div className="kpi-card card" style={{ padding: '1.1rem' }}>
          <div className="kpi-header" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Risk Watchlist
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem', color: ledgerStats.riskyCount > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
            {ledgerStats.riskyCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {ledgerStats.riskyCount === 0 ? 'All dishes within threshold' : 'Dishes > 35% food cost'}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 360px) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>
                {editingId ? 'Edit Menu Item' : 'Record Menu Item'}
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>
                Dish pricing &amp; portion cost
              </p>
            </div>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleCancelEdit}>
                <X size={14} /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Dish / Recipe Name *</label>
              <input
                type="text"
                name="item_name"
                className="text-input form-input"
                placeholder="e.g. Ribeye Steak 300g"
                value={form.item_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category *</label>
              <select name="category" className="select-input form-input" value={form.category} onChange={handleChange}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Sale Price ({currencySymbol}) *</label>
                <input
                  type="number"
                  name="sale_price"
                  className="text-input form-input tabular-nums"
                  placeholder="28.50"
                  min="0.01"
                  step="0.01"
                  value={form.sale_price}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Portion Cost ({currencySymbol}) *</label>
                <input
                  type="number"
                  name="portion_cost"
                  className="text-input form-input tabular-nums"
                  placeholder="7.20"
                  min="0"
                  step="0.01"
                  value={form.portion_cost}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {previewSalePrice > 0 && (
              <div
                style={{
                  backgroundColor: 'var(--bg-main)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius-sm)',
                  padding: '0.75rem',
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Food Cost %</span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontWeight: 700,
                      color:
                        previewMetrics.level === 'danger'
                          ? 'var(--color-danger)'
                          : previewMetrics.level === 'warning'
                            ? 'var(--color-warning)'
                            : 'var(--color-success)',
                    }}
                  >
                    {formatPercent(previewMetrics.percent)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Gross Profit / Portion</span>
                  <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                    {formatCurrency(previewMetrics.grossMargin, currency, { decimals: 2 })} ({formatPercent(previewMetrics.grossMarginPercent)})
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <AlertTriangle size={15} /> <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <CheckCircle size={15} /> <span>{success}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitLoading}>
              {submitLoading ? (
                <>
                  <Loader2 size={15} /> Saving...
                </>
              ) : editingId ? (
                <>
                  <Check size={15} /> Save Changes
                </>
              ) : (
                <>
                  <Plus size={15} /> Add to Menu Ledger
                </>
              )}
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: '1.25rem', minHeight: '420px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>Menu Cost &amp; Margin Table</h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Unit economics and food cost alerts across your menu
              </span>
            </div>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={14} style={{ position: 'absolute', left: '0.65rem', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Filter recipes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-input text-input"
                style={{ paddingLeft: '1.9rem', width: '210px' }}
              />
            </div>
          </div>

          <div className="tab-bar" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`btn btn-sm ${selectedCategory === cat ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat} <span className="tabular-nums" style={{ opacity: 0.8 }}>({categoryCounts[cat] || 0})</span>
              </button>
            ))}
          </div>

          {loading ? (
            <div className="skeleton" style={{ height: '240px', width: '100%' }} />
          ) : filteredMenuList.length === 0 ? (
            <div className="empty-state" style={{ padding: '3rem 1rem' }}>
              <UtensilsCrossed size={28} style={{ color: 'var(--text-muted)', marginBottom: '0.6rem' }} />
              <h4 style={{ margin: '0 0 0.25rem 0' }}>
                {menuList.length === 0 ? 'No Menu Items Recorded' : 'No Matching Recipes'}
              </h4>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>
                {menuList.length === 0
                  ? 'Add menu items on the left to track food cost and dish profitability.'
                  : 'Adjust your category or search query.'}
              </p>
            </div>
          ) : (
            <div className="table-wrapper" style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Item &amp; Category</th>
                    <th style={{ textAlign: 'right' }}>Sale Price</th>
                    <th style={{ textAlign: 'right' }}>Portion Cost</th>
                    <th style={{ textAlign: 'right' }}>Gross Margin</th>
                    <th style={{ textAlign: 'right' }}>Food Cost %</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMenuList.map((item) => {
                    const m = getFoodCostMetrics(item.portion_cost, item.sale_price);
                    const badgeClass =
                      m.level === 'danger'
                        ? 'badge-danger'
                        : m.level === 'warning'
                          ? 'badge-warning'
                          : 'badge-success';

                    return (
                      <tr key={item.id}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.item_name}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.category}</div>
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>
                          {formatCurrency(item.sale_price, currency, { decimals: 2 })}
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                          {formatCurrency(item.portion_cost, currency, { decimals: 2 })}
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 600 }}>
                            {formatCurrency(m.grossMargin, currency, { decimals: 2 })}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {formatPercent(m.grossMarginPercent)}
                          </div>
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>
                          <span className={`badge ${badgeClass}`}>
                            {formatPercent(m.percent)} • {m.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleEdit(item)}
                              title={`Edit ${item.item_name}`}
                              style={{ padding: '0.3rem 0.45rem' }}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(item.id, item.item_name)}
                              title={`Delete ${item.item_name}`}
                              style={{ padding: '0.3rem 0.45rem' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MenuManager;
