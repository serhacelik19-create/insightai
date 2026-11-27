import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ArrowRight, ArrowLeft, CheckCircle2, Circle, Clock, Trash2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency, getCurrencySymbol } from '../utils/format';

const COLUMNS = [
  { id: 'TODO', title: 'To Do', icon: Circle, color: 'var(--color-primary)' },
  { id: 'IN_PROGRESS', title: 'In Progress', icon: Clock, color: 'var(--color-warning)' },
  { id: 'DONE', title: 'Completed', icon: CheckCircle2, color: 'var(--color-success)' },
];

function ActionTracker({ currency = 'USD', onActionsChanged }) {
  const [actions, setActions] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [newImpact, setNewImpact] = useState('');
  const [newFinancialValue, setNewFinancialValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const currencySymbol = getCurrencySymbol(currency);

  const fetchActions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getActions();
      setActions(Array.isArray(data) ? data : (data?.actions || []));
    } catch (err) {
      setError(err.message || 'Unable to load actions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActions();
  }, [fetchActions]);

  const handleAddAction = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await api.createAction({
        title: newTitle.trim(),
        impact: newImpact.trim() || 'Operational improvement',
        financial_impact_value: Number(newFinancialValue) || 0.0,
      });
      setNewTitle('');
      setNewImpact('');
      setNewFinancialValue('');
      await fetchActions();
      if (onActionsChanged) onActionsChanged();
    } catch (err) {
      setError(err.message || 'Failed to create action.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (actionId, newStatus) => {
    setError('');
    const targetAction = actions.find((act) => act.id === actionId);
    const prevActions = actions;
    setActions((prev) =>
      prev.map((act) => (act.id === actionId ? { ...act, status: newStatus } : act))
    );
    try {
      await api.updateAction(actionId, {
        status: newStatus,
        financial_impact_value: Number(targetAction?.financial_impact_value || 0),
      });
      if (onActionsChanged) onActionsChanged();
    } catch (err) {
      setActions(prevActions);
      setError(err.message || 'Failed to update action status.');
    }
  };

  const handleDeleteAction = async (actionId) => {
    setError('');
    const prevActions = actions;
    setActions((prev) => prev.filter((act) => act.id !== actionId));
    try {
      await api.deleteAction(actionId);
      if (onActionsChanged) onActionsChanged();
    } catch (err) {
      setActions(prevActions);
      setError(err.message || 'Failed to delete action.');
    }
  };

  const handleDragStart = (e, id) => {
    e.dataTransfer.setData('actionId', String(id));
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    const rawId = e.dataTransfer.getData('actionId');
    const actionId = Number(rawId);
    if (actionId) {
      handleStatusChange(actionId, status);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const completedSavings = actions
    .filter((act) => act.status === 'DONE')
    .reduce((sum, act) => sum + (Number(act.financial_impact_value) || 0), 0);

  return (
    <div className="action-tracker" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      {error && (
        <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleAddAction}
        style={{
          display: 'flex',
          gap: '0.75rem',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          backgroundColor: 'var(--bg-main)',
          padding: '1rem',
          borderRadius: 'var(--border-radius-md)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div className="form-group" style={{ flex: '2 1 210px' }}>
          <label className="form-label">Action Title</label>
          <input
            type="text"
            placeholder="e.g. Renegotiate supplier pricing"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="form-input text-input"
            required
          />
        </div>
        <div className="form-group" style={{ flex: '1.5 1 170px' }}>
          <label className="form-label">Expected Impact / Notes</label>
          <input
            type="text"
            placeholder="e.g. Reduce COGS by 4%"
            value={newImpact}
            onChange={(e) => setNewImpact(e.target.value)}
            className="form-input text-input"
          />
        </div>
        <div className="form-group" style={{ flex: '1 1 150px' }}>
          <label className="form-label">Est. Monthly Impact ({currencySymbol})</label>
          <input
            type="number"
            placeholder="0"
            value={newFinancialValue}
            onChange={(e) => setNewFinancialValue(e.target.value)}
            className="form-input text-input tabular-nums"
            min="0"
            step="0.01"
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={submitting} style={{ height: '38px' }}>
          <Plus size={16} /> {submitting ? 'Adding...' : 'Add Action'}
        </button>
      </form>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '1rem 1.25rem',
          borderRadius: 'var(--border-radius-md)',
          border: '1px solid var(--color-success)',
          backgroundColor: 'var(--color-success-light)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              padding: '0.45rem',
              borderRadius: '50%',
              backgroundColor: 'var(--color-success)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-main)', fontWeight: 700 }}>
              Completed Action Impact
            </h4>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Cumulative estimated value from executed initiatives.
            </p>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 500 }}>
            Realized / Tracked Savings
          </span>
          <span className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--color-success)' }}>
            {formatCurrency(completedSavings, currency)}
          </span>
        </div>
      </div>

      {loading && actions.length === 0 ? (
        <div className="skeleton" style={{ height: '220px', width: '100%' }} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {COLUMNS.map((col) => {
            const colActions = actions.filter((act) => (act.status || 'TODO') === col.id);
            const ColIcon = col.icon;

            return (
              <div
                key={col.id}
                className="action-column"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col.id)}
                style={{
                  backgroundColor: 'var(--bg-main)',
                  borderRadius: 'var(--border-radius-md)',
                  padding: '0.9rem',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  minHeight: '260px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--border-color)',
                    paddingBottom: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ColIcon size={15} style={{ color: col.color }} />
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)' }}>
                      {col.title}
                    </span>
                  </div>
                  <span className="badge badge-neutral tabular-nums">{colActions.length}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', flex: 1 }}>
                  {colActions.length === 0 ? (
                    <div
                      style={{
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        fontSize: '0.78rem',
                        padding: '2rem 0.5rem',
                        border: '1px dashed var(--border-color)',
                        borderRadius: 'var(--border-radius-sm)',
                      }}
                    >
                      Drag and drop cards here
                    </div>
                  ) : (
                    colActions.map((act) => (
                      <div
                        key={act.id}
                        className="action-item"
                        draggable
                        onDragStart={(e) => handleDragStart(e, act.id)}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--border-radius-sm)',
                          padding: '0.75rem',
                          cursor: 'grab',
                          boxShadow: 'var(--shadow-sm)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.35rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                          <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-main)', lineHeight: 1.35 }}>
                            {act.title}
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteAction(act.id)}
                            title="Delete action"
                            style={{ padding: '0.2rem', color: 'var(--text-muted)', flexShrink: 0 }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {act.impact && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                            {act.impact}
                          </div>
                        )}

                        {Number(act.financial_impact_value || 0) > 0 && (
                          <div className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-success)' }}>
                            Est. Impact: {formatCurrency(act.financial_impact_value, currency)}
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.25rem', justifyContent: 'flex-end' }}>
                          {col.id !== 'TODO' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleStatusChange(act.id, col.id === 'DONE' ? 'IN_PROGRESS' : 'TODO')}
                              style={{ padding: '0.2rem 0.45rem', fontSize: '0.7rem' }}
                              title="Move back"
                            >
                              <ArrowLeft size={11} />
                            </button>
                          )}
                          {col.id !== 'DONE' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleStatusChange(act.id, col.id === 'TODO' ? 'IN_PROGRESS' : 'DONE')}
                              style={{ padding: '0.2rem 0.45rem', fontSize: '0.7rem' }}
                              title="Move forward"
                            >
                              <ArrowRight size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ActionTracker;
