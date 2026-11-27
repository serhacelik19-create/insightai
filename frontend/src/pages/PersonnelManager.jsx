import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Users,
  Clock,
  DollarSign,
  UserCheck,
  AlertCircle,
  Loader2,
  ShieldAlert,
  Calculator,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency, formatPeriod, getCurrencySymbol } from '../utils/format';

const ROLES = [
  'Manager',
  'Chef',
  'Waiter',
  'Courier',
  'Dishwasher',
  'Cashier',
  'Barista',
  'Sales Associate',
  'Operations',
  'Other',
];

const EMPTY_FORM = {
  name: '',
  surname: '',
  role: 'Waiter',
  monthly_salary: '',
  overtime_rate: '',
  overtime_hours: '',
};

const formatHours = (value) => {
  const num = Number(value || 0);
  return num % 1 === 0 ? `${num}` : num.toFixed(1);
};

const getOvertimeRisk = (salary, overtimeExpense, hours) => {
  const baseSalary = Number(salary || 0);
  const expense = Number(overtimeExpense || 0);
  const hrs = Number(hours || 0);

  if (hrs <= 0 || expense <= 0) {
    return {
      level: 'none',
      label: 'On Budget',
      description: '0h Overtime',
      ratio: '0',
      badgeClass: 'badge-neutral',
      rowBorder: 'transparent',
    };
  }

  const ratio = baseSalary > 0 ? (expense / baseSalary) * 100 : 100;
  if (hrs >= 15 || ratio >= 20) {
    return {
      level: 'critical',
      label: 'High Risk',
      description: `+${ratio.toFixed(0)}% payroll burden`,
      ratio: ratio.toFixed(0),
      badgeClass: 'badge-danger',
      rowBorder: 'var(--color-danger)',
    };
  }

  return {
    level: 'moderate',
    label: 'OT Watch',
    description: `+${ratio.toFixed(0)}% base liability`,
    ratio: ratio.toFixed(0),
    badgeClass: 'badge-warning',
    rowBorder: 'var(--color-warning)',
  };
};

function PersonnelManager() {
  const { currency = 'USD', financialRecords = [], fetchData, triggerAnalysis } = useOutletContext() || {};
  const currencySymbol = getCurrencySymbol(currency);

  const [personnelList, setPersonnelList] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const defaultSyncDate =
    financialRecords.length > 0
      ? financialRecords[financialRecords.length - 1].date
      : new Date().toISOString().slice(0, 7);
  const [syncDate, setSyncDate] = useState(defaultSyncDate);

  const loadPersonnel = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, summaryRes] = await Promise.allSettled([
        api.getPersonnel(),
        api.getPersonnelSummary(),
      ]);

      if (listRes.status === 'fulfilled') {
        const data = listRes.value;
        setPersonnelList(
          Array.isArray(data) ? data : (data?.personnel || data?.data || [])
        );
      } else {
        throw listRes.reason;
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        setSummary(summaryRes.value);
      }
    } catch (err) {
      setError(err.message || 'Error loading personnel data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPersonnel();
  }, [loadPersonnel]);

  const notifyGlobalRefresh = async () => {
    await loadPersonnel();
    if (fetchData) await fetchData();
    if (triggerAnalysis) triggerAnalysis(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.surname.trim() || form.monthly_salary === '') {
      setError('Please fill in First Name, Last Name, and Monthly Base Salary.');
      return;
    }

    setSubmitLoading(true);
    setError('');
    setSuccess('');

    const payload = {
      name: form.name.trim(),
      surname: form.surname.trim(),
      role: form.role,
      monthly_salary: Number(form.monthly_salary),
      overtime_rate: Number(form.overtime_rate || 0),
      overtime_hours: Number(form.overtime_hours || 0),
    };

    try {
      if (editingId) {
        await api.updatePersonnel(editingId, payload);
        setSuccess(`Updated ${payload.name} ${payload.surname}.`);
        setEditingId(null);
      } else {
        await api.createPersonnel(payload);
        setSuccess(`Added ${payload.name} ${payload.surname} to payroll.`);
      }
      setForm(EMPTY_FORM);
      await notifyGlobalRefresh();
      setTimeout(() => setSuccess(''), 3500);
    } catch (err) {
      setError(err.message || 'Error saving personnel record.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (person) => {
    setEditingId(person.id);
    setForm({
      name: person.name || '',
      surname: person.surname || '',
      role: person.role || 'Other',
      monthly_salary: String(person.monthly_salary ?? ''),
      overtime_rate: person.overtime_rate ? String(person.overtime_rate) : '',
      overtime_hours: person.overtime_hours ? String(person.overtime_hours) : '',
    });
    setError('');
    setSuccess('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this employee from the payroll ledger?')) return;

    setError('');
    setSuccess('');
    try {
      await api.deletePersonnel(id);
      if (editingId === id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      setSuccess('Personnel record deleted.');
      await notifyGlobalRefresh();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Error deleting personnel record.');
    }
  };

  const handleSyncPayroll = async () => {
    if (!syncDate) {
      setError('Select a target period (YYYY-MM) to sync payroll.');
      return;
    }
    setSyncLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.syncPersonnelToMonth(syncDate);
      setSuccess(`Synced monthly payroll to ${formatPeriod(syncDate, 'short')} financial record.`);
      if (fetchData) await fetchData();
      if (triggerAnalysis) triggerAnalysis(true);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to sync payroll to the selected period.');
    } finally {
      setSyncLoading(false);
    }
  };

  const getOvertimeExpense = (p) =>
    p.overtime_expense !== undefined && p.overtime_expense !== null
      ? Number(p.overtime_expense)
      : Number(p.overtime_rate || 0) * Number(p.overtime_hours || 0);

  const headcount = summary?.headcount ?? personnelList.length;
  const totalMonthlySalary =
    summary?.total_base_salary ??
    personnelList.reduce((sum, p) => sum + Number(p.monthly_salary || 0), 0);
  const totalOvertimeCost =
    summary?.total_overtime_expense ??
    personnelList.reduce((sum, p) => sum + getOvertimeExpense(p), 0);
  const totalMonthlyPayroll =
    summary?.total_monthly_payroll ?? (totalMonthlySalary + totalOvertimeCost);

  const totalOvertimeHours = personnelList.reduce((sum, p) => sum + Number(p.overtime_hours || 0), 0);
  const highRiskCount = personnelList.filter((p) => {
    const exp = getOvertimeExpense(p);
    const salary = Number(p.monthly_salary || 0);
    const hrs = Number(p.overtime_hours || 0);
    const ratio = salary > 0 ? (exp / salary) * 100 : 0;
    return hrs >= 15 || ratio >= 20;
  }).length;

  const formBaseSalary = Number(form.monthly_salary || 0);
  const formOvertimeExpense = Number(form.overtime_rate || 0) * Number(form.overtime_hours || 0);
  const formTotalCost = formBaseSalary + formOvertimeExpense;

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      {/* Header + Explicit Sync Monthly Payroll to Period Control */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Payroll &amp; Staff Ledger</h1>
          <p className="page-subtitle">
            Manage salaries, monitor overtime risk, and explicitly sync monthly payroll into your financial periods.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            flexWrap: 'wrap',
            padding: '0.6rem 0.85rem',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--border-radius-md)',
          }}
        >
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Sync Payroll Period:
          </span>
          <input
            type="month"
            value={syncDate}
            onChange={(e) => setSyncDate(e.target.value)}
            className="form-input text-input tabular-nums"
            style={{ width: 'auto', padding: '0.35rem 0.6rem', height: '34px' }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSyncPayroll}
            disabled={syncLoading || personnelList.length === 0}
          >
            <RefreshCw size={13} />
            {syncLoading ? 'Syncing...' : 'Sync Monthly Payroll to Period'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
        <div className="kpi-card card" style={{ padding: '1.15rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Total Headcount
            </span>
            <Users size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {headcount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Active staff registered
          </div>
        </div>

        <div className="kpi-card card" style={{ padding: '1.15rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Base Monthly Salary
            </span>
            <DollarSign size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {formatCurrency(totalMonthlySalary, currency)}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Fixed contractual base
          </div>
        </div>

        <div className="kpi-card card" style={{ padding: '1.15rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Overtime Expense
            </span>
            <Clock size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {formatCurrency(totalOvertimeCost, currency)}
          </div>
          <div className="tabular-nums" style={{ fontSize: '0.78rem', color: totalOvertimeCost > 0 ? 'var(--color-warning)' : 'var(--text-secondary)', marginTop: '0.2rem' }}>
            {formatHours(totalOvertimeHours)}h logged
          </div>
        </div>

        <div className="kpi-card card" style={{ padding: '1.15rem' }}>
          <div className="kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Total Monthly Payroll
            </span>
            <Calculator size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="kpi-value tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {formatCurrency(totalMonthlyPayroll, currency)}
          </div>
          <div style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
            {highRiskCount > 0 ? (
              <span style={{ color: 'var(--color-danger)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldAlert size={13} /> {highRiskCount} high-risk overtime
              </span>
            ) : (
              <span style={{ color: 'var(--text-secondary)' }}>Base salary + overtime</span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={15} /> <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <UserCheck size={15} /> <span>{success}</span>
        </div>
      )}

      {/* Main Grid: Registration/Edit Form + Audit Table */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 360px) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
            <h3 className="card-title" style={{ margin: 0 }}>
              {editingId ? 'Edit Employee' : 'Add Employee'}
            </h3>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleCancelEdit}>
                <X size={14} /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  name="name"
                  className="form-input text-input"
                  placeholder="e.g. Alex"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  name="surname"
                  className="form-input text-input"
                  placeholder="e.g. Morgan"
                  value={form.surname}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Role *</label>
              <select name="role" className="select-input form-input" value={form.role} onChange={handleChange}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Monthly Base Salary ({currencySymbol}) *</label>
              <input
                type="number"
                name="monthly_salary"
                className="form-input text-input tabular-nums"
                placeholder="3500"
                min="0"
                step="0.01"
                value={form.monthly_salary}
                onChange={handleChange}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div className="form-group">
                <label className="form-label">Overtime Rate ({currencySymbol}/hr)</label>
                <input
                  type="number"
                  name="overtime_rate"
                  className="form-input text-input tabular-nums"
                  placeholder="25"
                  min="0"
                  step="0.01"
                  value={form.overtime_rate}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Overtime Hours</label>
                <input
                  type="number"
                  name="overtime_hours"
                  className="form-input text-input tabular-nums"
                  placeholder="0"
                  min="0"
                  step="0.5"
                  value={form.overtime_hours}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div
              style={{
                padding: '0.75rem',
                borderRadius: 'var(--border-radius-sm)',
                backgroundColor: 'var(--bg-main)',
                border: '1px solid var(--border-color)',
                fontSize: '0.8rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.3rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Base Salary</span>
                <span className="tabular-nums">{formatCurrency(formBaseSalary, currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Overtime ({formatHours(form.overtime_hours)}h)</span>
                <span className="tabular-nums">{formatCurrency(formOvertimeExpense, currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '0.3rem', fontWeight: 700 }}>
                <span>Est. Monthly Cost</span>
                <span className="tabular-nums">{formatCurrency(formTotalCost, currency)}</span>
              </div>
            </div>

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
                  <Plus size={15} /> Add to Payroll
                </>
              )}
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: '1.25rem', minHeight: '420px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>Payroll &amp; Overtime Audit Table</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Monthly base compensation, overtime liability, and risk flags.
              </p>
            </div>
            <span className="badge badge-neutral tabular-nums">{personnelList.length} Staff</span>
          </div>

          {loading ? (
            <div className="skeleton" style={{ height: '240px', width: '100%' }} />
          ) : personnelList.length === 0 ? (
            <div className="empty-state" style={{ padding: '3rem 1rem' }}>
              <Users size={32} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }} />
              <h4 style={{ margin: '0 0 0.35rem 0' }}>No Personnel Recorded</h4>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '360px' }}>
                Add employees on the left to calculate monthly payroll exposure and sync labor costs to your financial ledger.
              </p>
            </div>
          ) : (
            <div className="table-wrapper" style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role</th>
                    <th style={{ textAlign: 'right' }}>Base Salary</th>
                    <th style={{ textAlign: 'right' }}>OT Rate</th>
                    <th style={{ textAlign: 'right' }}>OT Hours</th>
                    <th style={{ textAlign: 'right' }}>OT Expense</th>
                    <th style={{ textAlign: 'right' }}>Total Cost</th>
                    <th style={{ textAlign: 'center' }}>Overtime Risk</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {personnelList.map((person) => {
                    const overtimeExpense = getOvertimeExpense(person);
                    const totalCost = Number(person.monthly_salary || 0) + overtimeExpense;
                    const risk = getOvertimeRisk(person.monthly_salary, overtimeExpense, person.overtime_hours);

                    return (
                      <tr key={person.id} style={{ borderLeft: `3px solid ${risk.rowBorder}` }}>
                        <td style={{ fontWeight: 600 }}>{person.name} {person.surname}</td>
                        <td><span className="badge badge-neutral">{person.role}</span></td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(person.monthly_salary, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                          {formatCurrency(person.overtime_rate, currency)}/h
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatHours(person.overtime_hours)}h</td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>
                          {overtimeExpense > 0 ? formatCurrency(overtimeExpense, currency) : '—'}
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 700 }}>
                          {formatCurrency(totalCost, currency)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`badge ${risk.badgeClass}`} title={risk.description}>
                            {risk.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleEdit(person)}
                              title="Edit employee"
                              style={{ padding: '0.3rem 0.45rem' }}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(person.id)}
                              title="Delete employee"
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

export default PersonnelManager;
