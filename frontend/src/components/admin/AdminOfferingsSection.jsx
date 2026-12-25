import { useEffect, useRef, useState } from 'react';
import {
  createAdminOfferingApi,
  fetchAdminOfferingsApi,
  updateAdminOfferingApi,
} from '../../api/backendApi';
import { coursesService } from '../../services/domainServices';

const EMPTY_OFFERING = {
  universityId: '',
  courseSlug: '',
  intakeLabel: 'Spring 2027',
  studyMode: 'Online',
  currency: 'INR',
  feeAmount: '',
  applicationStartDate: '',
  applicationDeadline: '',
  intakeStartDate: '',
  isActive: true,
};

export function AdminOfferingsSection({ isSuperAdmin, onError, onNotice, onDataChanged }) {
  const [offerings, setOfferings] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [courses, setCourses] = useState([]);
  const [univFilter, setUnivFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(EMPTY_OFFERING);
  const formRef = useRef(null);

  const scrollToForm = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };

  const loadOfferings = async (uFilter = univFilter) => {
    setLoading(true);
    try {
      const res = await fetchAdminOfferingsApi({ universityId: uFilter });
      setOfferings(res?.offerings || []);
      setUniversities(res?.universities || []);
      setCourses(res?.courses || []);
    } catch (err) {
      onError(err?.message || 'Unable to load programme offerings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfferings();
  }, []);

  const handleOpenCreate = () => {
    setEditingId('');
    setForm({
      ...EMPTY_OFFERING,
      universityId: universities[0]?.id || '',
      courseSlug: courses[0]?.slug || '',
      feeAmount: courses[0]?.feeInr ? String(courses[0].feeInr) : '',
    });
    setShowForm((s) => !s);
  };

  const handleEdit = (off) => {
    setEditingId(off.id);
    setForm({
      universityId: off.universityId,
      courseSlug: off.courseSlug,
      intakeLabel: off.intakeLabel,
      studyMode: off.studyMode,
      currency: off.currency,
      feeAmount: String(off.feeAmount),
      applicationStartDate: off.applicationStartDate || '',
      applicationDeadline: off.applicationDeadline || '',
      intakeStartDate: off.intakeStartDate || '',
      isActive: Boolean(off.isActive),
    });
    setShowForm(true);
    scrollToForm();
  };

  const handleRenewIntake = (off) => {
    setEditingId('');
    setForm({
      universityId: off.universityId,
      courseSlug: off.courseSlug,
      intakeLabel: '',
      studyMode: off.studyMode,
      currency: off.currency,
      feeAmount: String(off.feeAmount),
      applicationStartDate: '',
      applicationDeadline: '',
      intakeStartDate: '',
      isActive: true,
    });
    setShowForm(true);
    scrollToForm();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onError('');
    onNotice('');
    try {
      if (editingId) {
        await updateAdminOfferingApi(editingId, {
          intakeLabel: form.intakeLabel,
          studyMode: form.studyMode,
          currency: form.currency,
          feeAmount: Number(form.feeAmount),
          applicationStartDate: form.applicationStartDate,
          applicationDeadline: form.applicationDeadline,
          intakeStartDate: form.intakeStartDate,
          isActive: form.isActive,
        });
        onNotice('Programme offering updated.');
      } else {
        await createAdminOfferingApi({
          ...form,
          feeAmount: Number(form.feeAmount),
        });
        onNotice('Programme offering created.');
      }
      setShowForm(false);
      setEditingId('');
      await loadOfferings();
      await coursesService.invalidatePublishedCache(true);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || 'Unable to save programme offering.');
    }
  };

  const handleToggleActive = async (off) => {
    onError('');
    onNotice('');
    try {
      await updateAdminOfferingApi(off.id, { isActive: !off.isActive });
      onNotice(`${off.offeringCode} is now ${!off.isActive ? 'active' : 'inactive'}.`);
      await loadOfferings();
      await coursesService.invalidatePublishedCache(true);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || 'Unable to update offering status.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <label htmlFor="offering-univ-filter" style={{ fontWeight: 700, fontSize: '13.5px' }}>
            Filter by University:
          </label>
          <select
            id="offering-univ-filter"
            value={univFilter}
            onChange={(e) => {
              const val = e.target.value;
              setUnivFilter(val);
              loadOfferings(val);
            }}
            style={{ padding: '8px 12px', borderRadius: '10px', border: '1.5px solid var(--sp-border)' }}
          >
            <option value="all">All Partner Universities</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        {isSuperAdmin ? (
          <button type="button" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" onClick={handleOpenCreate}>
            {showForm ? 'Close Form' : '+ Add Programme & Intake Offering'}
          </button>
        ) : (
          <span style={{ fontSize: '12.5px', color: 'var(--sp-muted)', fontWeight: 600 }}>
            Read-only view (Super Admin required to create or edit offerings)
          </span>
        )}
      </div>

      {showForm && isSuperAdmin && (
        <form ref={formRef} onSubmit={handleSubmit} className="sp-card-box" style={{ display: 'grid', gap: '14px' }}>
          <h2 className="sp-h3" style={{ margin: 0 }}>
            {editingId ? 'Edit Programme Offering & Intake' : 'Create University Programme Offering'}
          </h2>
          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="off-univ">Partner University *</label>
              <select
                id="off-univ"
                disabled={Boolean(editingId)}
                value={form.universityId}
                onChange={(e) => setForm((p) => ({ ...p, universityId: e.target.value }))}
              >
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sp-field">
              <label htmlFor="off-course">Programme *</label>
              <select
                id="off-course"
                disabled={Boolean(editingId)}
                value={form.courseSlug}
                onChange={(e) => setForm((p) => ({ ...p, courseSlug: e.target.value }))}
              >
                {courses.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.title} ({c.level})
                  </option>
                ))}
              </select>
            </div>
            <div className="sp-field">
              <label htmlFor="off-intake">Intake Label *</label>
              <input
                id="off-intake"
                required
                placeholder="e.g. Spring 2027"
                value={form.intakeLabel}
                onChange={(e) => setForm((p) => ({ ...p, intakeLabel: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="off-mode">Study Mode</label>
              <select
                id="off-mode"
                value={form.studyMode}
                onChange={(e) => setForm((p) => ({ ...p, studyMode: e.target.value }))}
              >
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Online & Hybrid">Online &amp; Hybrid</option>
              </select>
            </div>
            <div className="sp-field">
              <label htmlFor="off-currency">Currency</label>
              <select
                id="off-currency"
                value={form.currency}
                onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div className="sp-field">
              <label htmlFor="off-fee">Fee Amount *</label>
              <input
                id="off-fee"
                type="number"
                min="1"
                step="0.01"
                required
                value={form.feeAmount}
                onChange={(e) => setForm((p) => ({ ...p, feeAmount: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="off-start">Application Window Start</label>
              <input
                id="off-start"
                type="date"
                value={form.applicationStartDate}
                onChange={(e) => setForm((p) => ({ ...p, applicationStartDate: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="off-deadline">Application Deadline</label>
              <input
                id="off-deadline"
                type="date"
                value={form.applicationDeadline}
                onChange={(e) => setForm((p) => ({ ...p, applicationDeadline: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="off-intake-date">Intake Start Date</label>
              <input
                id="off-intake-date"
                type="date"
                value={form.intakeStartDate}
                onChange={(e) => setForm((p) => ({ ...p, intakeStartDate: e.target.value }))}
              />
            </div>
          </div>
          <label className="sp-consent-label">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            <span>Offering is Active</span>
          </label>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              {editingId ? 'Save Offering' : 'Create Offering'}
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => {
                setShowForm(false);
                setEditingId('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="sp-card-box sp-table-wrap">
        {loading ? (
          <p style={{ margin: 0 }}>Loading programme offerings...</p>
        ) : offerings.length === 0 ? (
          <p style={{ margin: 0 }}>No offerings found for the selected filter.</p>
        ) : (
          <table className="sp-table">
            <thead>
              <tr>
                <th>Offering Code</th>
                <th>University → Programme</th>
                <th>Intake &amp; Dates</th>
                <th>Fee</th>
                <th>Apps / Enrolled</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {offerings.map((off) => {
                const todayUtc = new Date().toISOString().slice(0, 10);
                const isExpired = Boolean(off.applicationDeadline && off.applicationDeadline < todayUtc);
                return (
                <tr key={off.id}>
                  <td style={{ fontWeight: 700 }}>{off.offeringCode}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{off.courseTitle}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      {off.universityName} · {off.programmeType} · {off.studyMode}
                    </small>
                  </td>
                  <td>
                    <div>{off.intakeLabel}</div>
                    <small style={{ color: isExpired ? 'var(--sp-err-ink, #b91c1c)' : 'var(--sp-muted)', fontWeight: isExpired ? 700 : 400 }}>
                      {off.applicationDeadline
                        ? `${isExpired ? 'Expired: ' : 'Deadline: '}${off.applicationDeadline}`
                        : 'No deadline set'}
                    </small>
                  </td>
                  <td>
                    {off.currency} {Number(off.feeAmount).toLocaleString()}
                  </td>
                  <td>
                    {off.applicationCount} / {off.enrolledCount}
                  </td>
                  <td>
                    <span className={`sp-status-pill sp-status-pill--${off.isActive ? (isExpired ? 'more_info_required' : 'approved') : 'rejected'}`}>
                      {off.isActive ? (isExpired ? 'Expired' : 'Active') : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    {isSuperAdmin ? (
                      <div className="sp-btn-row" style={{ marginTop: 0 }}>
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => handleEdit(off)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => handleRenewIntake(off)}
                        >
                          Renew Intake
                        </button>
                        <button
                          type="button"
                          className={`sp-p-btn sp-p-btn--sm ${off.isActive ? 'sp-p-btn--danger' : 'sp-p-btn--primary'}`}
                          onClick={() => handleToggleActive(off)}
                        >
                          {off.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    ) : (
                      <small style={{ color: 'var(--sp-muted)' }}>Read-only</small>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
