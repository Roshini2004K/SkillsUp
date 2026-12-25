import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createAdminCourseApi,
  createInstitutionCourseApi,
  deleteAdminCourseApi,
  deleteInstitutionCourseApi,
  fetchAdminCoursesApi,
  fetchInstitutionCoursesApi,
  reviewAdminCourseApi,
  setAdminCourseStatusApi,
  setInstitutionCourseStatusApi,
  submitInstitutionCourseApi,
  updateAdminCourseApi,
  updateInstitutionCourseApi,
} from '../../api/backendApi';
import { coursesService } from '../../services/domainServices';

const KNOWN_QUALIFICATION_LEVELS = [
  "Bachelor's Degree",
  "Master's Degree",
  'MBA',
  'PG Diploma',
  'Diploma',
  'Professional Certificate',
  'Short Course',
];

const KNOWN_ACADEMIC_FIELDS = [
  'Technology & IT',
  'AI & Data Science',
  'Business & Management',
  'Finance & Commerce',
  'Science & Engineering',
  'Healthcare & Life Sciences',
  'Design & Creative Studies',
  'Professional Development',
  'Arts & Humanities',
  'Education',
  'Law',
  'Media',
  'Energy',
];

const EMPTY_FORM = {
  title: '',
  universityId: '',
  level: '',
  customLevel: '',
  field: '',
  customField: '',
  specialization: '',
  durationMonths: '12',
  feeInr: '',
  hybrid: false,
  tag: '',
  shortDescription: '',
  status: 'draft',
};

export function AdminProgrammesSection({
  mode = 'admin', // 'admin' | 'institution'
  initialStatusFilter = 'all',
  canEdit = true,
  onError,
  onNotice,
  onDataChanged,
}) {
  const isInstitution = mode === 'institution';

  const [courses, setCourses] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [taxonomy, setTaxonomy] = useState({
    qualificationLevels: [],
    fields: [],
  });
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    published: 0,
    draft: 0,
    submitted_for_review: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
    resubmitted: 0,
    archived: 0,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [levelFilter, setLevelFilter] = useState('all');
  const [fieldFilter, setFieldFilter] = useState('all');
  const [univFilter, setUnivFilter] = useState('all');
  const [page, setPage] = useState(1);
  const formRef = useRef(null);
  const viewRef = useRef(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setPage(1);
  }, [initialStatusFilter]);

  const scrollToRef = (ref) => {
    window.setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [viewingCourse, setViewingCourse] = useState(null);
  const [rejectingCourse, setRejectingCourse] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const loadProgrammes = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      try {
        const params = {
          q: overrides.q ?? search,
          status: overrides.status ?? statusFilter,
          level: overrides.level ?? levelFilter,
          field: overrides.field ?? fieldFilter,
          universityId: overrides.universityId ?? univFilter,
          page: overrides.page ?? page,
          limit: 12,
        };
        const res = isInstitution
          ? await fetchInstitutionCoursesApi(params)
          : await fetchAdminCoursesApi(params);

        setCourses(res?.courses || []);
        setTotal(res?.total ?? 0);
        setPage(res?.page ?? 1);
        setTotalPages(res?.totalPages ?? 1);
        setTaxonomy(res?.taxonomy || { qualificationLevels: [], fields: [] });
        setStatusCounts(
          res?.statusCounts || { all: 0, published: 0, draft: 0, archived: 0 }
        );
        if (!isInstitution && Array.isArray(res?.universities)) {
          setUniversities(res.universities);
        }
      } catch (err) {
        onError(err?.message || 'Unable to load programmes from database.');
      } finally {
        setLoading(false);
      }
    },
    [isInstitution, search, statusFilter, levelFilter, fieldFilter, univFilter, page, onError]
  );

  useEffect(() => {
    loadProgrammes();
  }, [loadProgrammes]);

  const dynamicLevelOptions = Array.from(
    new Set([...(taxonomy?.qualificationLevels || []), ...KNOWN_QUALIFICATION_LEVELS])
  );
  const dynamicFieldOptions = Array.from(
    new Set([...(taxonomy?.fields || []), ...KNOWN_ACADEMIC_FIELDS])
  ).sort();

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setViewingCourse(null);
    setForm({
      ...EMPTY_FORM,
      universityId: universities[0]?.id || '',
      level: taxonomy?.qualificationLevels?.[0] || KNOWN_QUALIFICATION_LEVELS[0],
      field: taxonomy?.fields?.[0] || KNOWN_ACADEMIC_FIELDS[0],
    });
    setShowForm((s) => !s);
  };

  const handleOpenEdit = (course) => {
    setEditingCourse(course);
    setViewingCourse(null);
    const levelVal = course.degree || course.level || '';
    const fieldVal = course.field || '';
    setForm({
      title: course.title || '',
      universityId: course.universityId || '',
      level: dynamicLevelOptions.includes(levelVal) ? levelVal : '__custom__',
      customLevel: dynamicLevelOptions.includes(levelVal) ? '' : levelVal,
      field: dynamicFieldOptions.includes(fieldVal) ? fieldVal : '__custom__',
      customField: dynamicFieldOptions.includes(fieldVal) ? '' : fieldVal,
      specialization: course.specialization || '',
      durationMonths: String(course.months || 12),
      feeInr: String(course.feeInr || ''),
      hybrid: Boolean(course.hybrid),
      tag: course.tag || '',
      shortDescription: course.tagline || '',
      status: course.status || 'draft',
    });
    setShowForm(true);
    scrollToRef(formRef);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onError('');
    onNotice('');
    const resolvedLevel = form.level === '__custom__' ? form.customLevel.trim() : form.level.trim();
    const resolvedField = form.field === '__custom__' ? form.customField.trim() : form.field.trim();
    if (!resolvedLevel) {
      onError('Please select or enter a qualification level.');
      return;
    }
    if (!resolvedField) {
      onError('Please select or enter an academic field.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      level: resolvedLevel,
      field: resolvedField,
      specialization: form.specialization.trim(),
      durationMonths: Number(form.durationMonths),
      feeInr: Number(form.feeInr),
      hybrid: Boolean(form.hybrid),
      tag: form.tag.trim(),
      shortDescription: form.shortDescription.trim(),
      status: form.status,
      ...(isInstitution ? {} : { universityId: form.universityId }),
    };

    try {
      if (editingCourse) {
        if (isInstitution) {
          await updateInstitutionCourseApi(editingCourse.id, payload);
        } else {
          await updateAdminCourseApi(editingCourse.id, payload);
        }
        onNotice(`Programme "${payload.title}" updated in database.`);
      } else {
        if (isInstitution) {
          await createInstitutionCourseApi(payload);
        } else {
          await createAdminCourseApi(payload);
        }
        onNotice(`Programme "${payload.title}" created in database.`);
      }
      setShowForm(false);
      setEditingCourse(null);
      await loadProgrammes({ page: 1 });
      await coursesService.invalidatePublishedCache(true);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || 'Unable to save programme.');
    }
  };

  const handleStatusChange = async (course, action) => {
    onError('');
    onNotice('');
    setBusyId(course.id);
    try {
      if (isInstitution) {
        await setInstitutionCourseStatusApi(course.id, action);
      } else {
        await setAdminCourseStatusApi(course.id, action);
      }
      const label = action === 'publish' ? 'published' : action === 'archive' ? 'archived' : 'unpublished (draft)';
      onNotice(`"${course.title}" is now ${label}.`);
      await loadProgrammes();
      await coursesService.invalidatePublishedCache(true);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || `Unable to ${action} programme.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitForReview = async (course) => {
    onError('');
    onNotice('');
    setBusyId(course.id);
    try {
      const action = course.status === 'rejected' ? 'resubmit' : 'submit_for_review';
      await submitInstitutionCourseApi(course.id, action);
      onNotice(`"${course.title}" submitted for Super Admin review.`);
      await loadProgrammes();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || 'Unable to submit programme for review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSuperAdminReview = async (course, decision, remarks = '') => {
    onError('');
    onNotice('');
    if (decision === 'rejected' && remarks.trim().length < 3) {
      onError('Please enter a clear rejection or correction reason (minimum 3 characters).');
      return;
    }
    setBusyId(course.id);
    try {
      await reviewAdminCourseApi(course.id, decision, remarks.trim());
      onNotice(`"${course.title}" marked as ${decision.replace(/_/g, ' ')}.`);
      setRejectingCourse(null);
      setRejectReason('');
      await loadProgrammes();
      await coursesService.invalidatePublishedCache(true);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || 'Unable to submit programme review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete "${course.title}" permanently from the database?`)) {
      return;
    }
    onError('');
    onNotice('');
    setBusyId(course.id);
    try {
      if (isInstitution) {
        await deleteInstitutionCourseApi(course.id);
      } else {
        await deleteAdminCourseApi(course.id);
      }
      onNotice(`Programme "${course.title}" deleted.`);
      if (viewingCourse?.id === course.id) setViewingCourse(null);
      await loadProgrammes();
      await coursesService.invalidatePublishedCache(true);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      onError(err?.message || 'Unable to delete programme.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      {/* Status Summary & Create Trigger */}
      <div
        className="sp-card-box"
        style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            ['all', `All (${statusCounts.all ?? 0})`],
            ...(initialStatusFilter === 'submissions' ? [['submissions', 'All Submissions']] : []),
            ['draft', `Draft (${statusCounts.draft ?? 0})`],
            ['submitted_for_review', `Submitted (${statusCounts.submitted_for_review ?? 0})`],
            ['under_review', `Under Review (${statusCounts.under_review ?? 0})`],
            ['resubmitted', `Resubmitted (${statusCounts.resubmitted ?? 0})`],
            ['approved', `Approved (${statusCounts.approved ?? 0})`],
            ['published', `Published (${statusCounts.published ?? 0})`],
            ['rejected', `Rejected (${statusCounts.rejected ?? 0})`],
            ['archived', `Archived (${statusCounts.archived ?? 0})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`sp-p-btn sp-p-btn--sm ${statusFilter === key ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {canEdit ? (
          <button type="button" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" onClick={handleOpenCreate}>
            {showForm ? 'Close Form' : '+ Create Programme'}
          </button>
        ) : (
          <span style={{ fontSize: '12.5px', color: 'var(--sp-muted)', fontWeight: 600 }}>
            Read-only view (Super Admin required to modify programmes)
          </span>
        )}
      </div>

      {/* Filters Bar */}
      <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
        <div className="sp-grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
          <div className="sp-field" style={{ margin: 0 }}>
            <label htmlFor="prog-search">Search Programmes</label>
            <input
              id="prog-search"
              type="search"
              placeholder="Title, slug, specialization..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="sp-field" style={{ margin: 0 }}>
            <label htmlFor="prog-level-filter">Qualification Level</label>
            <select
              id="prog-level-filter"
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Qualification Levels</option>
              {(taxonomy?.qualificationLevels || []).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="sp-field" style={{ margin: 0 }}>
            <label htmlFor="prog-field-filter">Academic Field</label>
            <select
              id="prog-field-filter"
              value={fieldFilter}
              onChange={(e) => {
                setFieldFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Academic Fields</option>
              {(taxonomy?.fields || []).map((fld) => (
                <option key={fld} value={fld}>
                  {fld}
                </option>
              ))}
            </select>
          </div>

          {!isInstitution && (
            <div className="sp-field" style={{ margin: 0 }}>
              <label htmlFor="prog-univ-filter">Institution</label>
              <select
                id="prog-univ-filter"
                value={univFilter}
                onChange={(e) => {
                  setUnivFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Institutions</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Form */}
      {showForm && canEdit && (
        <form ref={formRef} onSubmit={handleSubmit} className="sp-card-box" style={{ display: 'grid', gap: '14px' }}>
          <h2 className="sp-h3" style={{ margin: 0 }}>
            {editingCourse ? `Edit Programme: ${editingCourse.title}` : 'Create New Programme'}
          </h2>
          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="prog-title">Programme Title *</label>
              <input
                id="prog-title"
                required
                placeholder="e.g. Bachelor of Computer Applications (BCA)"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            {!isInstitution && (
              <div className="sp-field">
                <label htmlFor="prog-univ">Partner Institution *</label>
                <select
                  id="prog-univ"
                  required
                  value={form.universityId}
                  onChange={(e) => setForm((p) => ({ ...p, universityId: e.target.value }))}
                >
                  <option value="">Select institution...</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="sp-field">
              <label htmlFor="prog-level">Qualification Level *</label>
              <select
                id="prog-level"
                value={form.level}
                onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
              >
                {dynamicLevelOptions.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
                <option value="__custom__">Other (specify)...</option>
              </select>
              {form.level === '__custom__' && (
                <input
                  style={{ marginTop: '6px' }}
                  placeholder="Enter qualification level"
                  value={form.customLevel}
                  onChange={(e) => setForm((p) => ({ ...p, customLevel: e.target.value }))}
                  required
                />
              )}
            </div>

            <div className="sp-field">
              <label htmlFor="prog-field">Academic Field *</label>
              <select
                id="prog-field"
                value={form.field}
                onChange={(e) => setForm((p) => ({ ...p, field: e.target.value }))}
              >
                {dynamicFieldOptions.map((fld) => (
                  <option key={fld} value={fld}>
                    {fld}
                  </option>
                ))}
                <option value="__custom__">Other (specify)...</option>
              </select>
              {form.field === '__custom__' && (
                <input
                  style={{ marginTop: '6px' }}
                  placeholder="Enter academic field"
                  value={form.customField}
                  onChange={(e) => setForm((p) => ({ ...p, customField: e.target.value }))}
                  required
                />
              )}
            </div>

            <div className="sp-field">
              <label htmlFor="prog-spec">Specialization</label>
              <input
                id="prog-spec"
                placeholder="e.g. Cloud & AI Systems"
                value={form.specialization}
                onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
              />
            </div>

            <div className="sp-field">
              <label htmlFor="prog-months">Duration (Months) *</label>
              <input
                id="prog-months"
                type="number"
                min="1"
                max="120"
                required
                value={form.durationMonths}
                onChange={(e) => setForm((p) => ({ ...p, durationMonths: e.target.value }))}
              />
            </div>

            <div className="sp-field">
              <label htmlFor="prog-fee">Base Tuition Fee (INR) *</label>
              <input
                id="prog-fee"
                type="number"
                min="1"
                step="0.01"
                required
                value={form.feeInr}
                onChange={(e) => setForm((p) => ({ ...p, feeInr: e.target.value }))}
              />
            </div>

            <div className="sp-field">
              <label htmlFor="prog-status">Publication Status</label>
              <select
                id="prog-status"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="draft">Draft (Hidden from Public)</option>
                <option value="published">Published (Visible Publicly)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="sp-field">
              <label htmlFor="prog-tag">Badge Tag (Optional)</label>
              <input
                id="prog-tag"
                placeholder="e.g. Trending, Career Track"
                value={form.tag}
                onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}
              />
            </div>
          </div>

          <div className="sp-field">
            <label htmlFor="prog-desc">Short Description *</label>
            <textarea
              id="prog-desc"
              rows={3}
              required
              placeholder="Concise programme overview..."
              value={form.shortDescription}
              onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
            />
          </div>

          <label className="sp-consent-label">
            <input
              type="checkbox"
              checked={form.hybrid}
              onChange={(e) => setForm((p) => ({ ...p, hybrid: e.target.checked }))}
            />
            <span>Hybrid Delivery Available</span>
          </label>

          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              {editingCourse ? 'Update Programme' : 'Create Programme'}
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => {
                setShowForm(false);
                setEditingCourse(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* View Details Drawer/Box */}
      {viewingCourse && (
        <div ref={viewRef} className="sp-card-box" style={{ display: 'grid', gap: '10px', border: '1.5px solid var(--sp-brand, #2563eb)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="sp-h3" style={{ margin: 0 }}>{viewingCourse.title}</h3>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setViewingCourse(null)}
            >
              Close
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: '13px' }}>
            <div><strong>Slug:</strong> <code>{viewingCourse.slug}</code></div>
            <div><strong>Qualification:</strong> {viewingCourse.degree || viewingCourse.level}</div>
            <div><strong>Academic Field:</strong> {viewingCourse.field}</div>
            <div><strong>Institution:</strong> {viewingCourse.university}</div>
            <div><strong>Duration:</strong> {viewingCourse.months} months</div>
            <div><strong>INR Fee:</strong> ₹{Number(viewingCourse.feeInr || 0).toLocaleString()}</div>
            <div><strong>Status:</strong> {viewingCourse.status}</div>
            <div><strong>Offerings / Apps / Enrolled:</strong> {viewingCourse.offeringCount} / {viewingCourse.applicationCount} / {viewingCourse.enrolledCount}</div>
          </div>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sp-muted)' }}>{viewingCourse.tagline}</p>
          {viewingCourse.reviewRemarks && (
            <div className="sp-alert sp-alert--info" style={{ margin: 0 }}>
              <strong>Super Admin Review Remarks:</strong> {viewingCourse.reviewRemarks}
            </div>
          )}
        </div>
      )}

      {/* Super Admin Rejection Reason Box */}
      {!isInstitution && rejectingCourse && (
        <div className="sp-card-box" style={{ display: 'grid', gap: '10px', border: '1.5px solid #dc2626' }}>
          <h3 className="sp-h3" style={{ margin: 0 }}>
            Reject / Request Corrections: {rejectingCourse.title}
          </h3>
          <div className="sp-field" style={{ margin: 0 }}>
            <label htmlFor="prog-reject-reason">Mandatory Reason / Correction Instructions *</label>
            <textarea
              id="prog-reject-reason"
              rows={3}
              placeholder="Explain what needs to be corrected before resubmission..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
              disabled={busyId === rejectingCourse.id}
              onClick={() => handleSuperAdminReview(rejectingCourse, 'rejected', rejectReason)}
            >
              Confirm Rejection
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => {
                setRejectingCourse(null);
                setRejectReason('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Programmes Table */}
      <div className="sp-card-box sp-table-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <strong style={{ fontSize: '14px' }}>
            Showing {courses.length} of {total} database programme{total === 1 ? '' : 's'}
          </strong>
          {totalPages > 1 && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <span style={{ fontSize: '13px' }}>Page {page} of {totalPages}</span>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <p style={{ margin: 0 }}>Loading programmes from database...</p>
        ) : courses.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No programmes found matching the selected filters.</p>
        ) : (
          <table className="sp-table">
            <thead>
              <tr>
                <th>Programme</th>
                <th>Qualification &amp; Field</th>
                <th>Institution</th>
                <th>Duration &amp; Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => {
                const isBusy = busyId === c.id;
                const missingCourseFields = [
                  !c.title && 'Title',
                  !c.level && 'Level',
                  !c.field && 'Field',
                  !(Number(c.months) > 0) && 'Duration',
                  !(Number(c.feeInr) > 0) && 'Fee',
                  !c.tagline && 'Summary',
                  !c.university && 'Institution',
                ].filter(Boolean);
                return (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{c.title}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>
                        {c.slug} · {c.offeringCount ?? 0} offering(s)
                      </small>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                        <span className={`sp-status-pill sp-status-pill--${c.isSampleRecord ? 'draft' : 'approved'}`}>
                          {c.isSampleRecord ? 'Sample / Demo' : 'Verified'}
                        </span>
                        <small style={{ color: missingCourseFields.length > 0 ? 'var(--sp-warn-ink, #92400e)' : 'var(--sp-ok-ink, #166534)', fontWeight: 600 }}>
                          {missingCourseFields.length > 0 ? `Missing: ${missingCourseFields.join(', ')}` : 'Data 7/7'}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.degree || c.level}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>{c.field}</small>
                    </td>
                    <td>{c.university}</td>
                    <td>
                      <div>{c.months} months</div>
                      <small style={{ color: 'var(--sp-muted)' }}>₹{Number(c.feeInr || 0).toLocaleString()}</small>
                    </td>
                    <td>
                      <span
                        className={`sp-status-pill sp-status-pill--${
                          c.status === 'published' || c.status === 'approved'
                            ? 'approved'
                            : c.status === 'rejected'
                              ? 'rejected'
                              : 'more_info_required'
                        }`}
                      >
                        {String(c.status || '').replace(/_/g, ' ')}
                      </span>
                      {c.reviewRemarks && (
                        <div style={{ fontSize: '11.5px', color: 'var(--sp-muted)', marginTop: '4px', maxWidth: '200px' }}>
                          {c.reviewRemarks}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="sp-btn-row">
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => {
                            setViewingCourse(c);
                            scrollToRef(viewRef);
                          }}
                        >
                          View
                        </button>
                        {canEdit && isInstitution && (
                          <>
                            {(c.status === 'draft' || c.status === 'rejected') && (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                disabled={isBusy}
                                onClick={() => handleOpenEdit(c)}
                              >
                                Edit
                              </button>
                            )}
                            {c.status === 'draft' && (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                disabled={isBusy}
                                onClick={() => handleSubmitForReview(c)}
                              >
                                Submit for Review
                              </button>
                            )}
                            {c.status === 'rejected' && (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                disabled={isBusy}
                                onClick={() => handleSubmitForReview(c)}
                              >
                                Resubmit
                              </button>
                            )}
                            {c.status === 'draft' && (
                              <>
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                  disabled={isBusy}
                                  onClick={() => handleStatusChange(c, 'archive')}
                                >
                                  Archive
                                </button>
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                                  disabled={isBusy}
                                  onClick={() => handleDelete(c)}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </>
                        )}
                        {canEdit && !isInstitution && (
                          <>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              disabled={isBusy}
                              onClick={() => handleOpenEdit(c)}
                            >
                              Edit
                            </button>
                            {['submitted_for_review', 'resubmitted', 'under_review', 'approved'].includes(c.status) ? (
                              <>
                                {c.status !== 'under_review' && c.status !== 'approved' && (
                                  <button
                                    type="button"
                                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                    disabled={isBusy}
                                    onClick={() => handleSuperAdminReview(c, 'under_review')}
                                  >
                                    Under Review
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                  disabled={isBusy}
                                  onClick={() => handleSuperAdminReview(c, 'published', 'Approved and published by Super Admin.')}
                                >
                                  Approve &amp; Publish
                                </button>
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectingCourse(c);
                                    setRejectReason(c.reviewRemarks || '');
                                  }}
                                >
                                  Reject
                                </button>
                              </>
                            ) : c.status !== 'published' ? (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(c, 'publish')}
                              >
                                Publish
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(c, 'unpublish')}
                              >
                                Unpublish
                              </button>
                            )}
                            {c.status !== 'archived' && (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(c, 'archive')}
                              >
                                Archive
                              </button>
                            )}
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                              disabled={isBusy}
                              onClick={() => handleDelete(c)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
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
