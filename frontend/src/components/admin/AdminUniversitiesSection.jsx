import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  bulkAdminUniversitiesApi,
  createAdminUniversityApi,
  deleteAdminUniversityApi,
  fetchAdminUniversitiesApi,
  updateAdminUniversityApi,
} from '../../api/backendApi';
import { AdminActionMenu, AdminEmptyState, AdminStatusBadge } from './AdminShared';

const EMPTY_FORM = {
  name: '',
  officialEmail: '',
  officialPhone: '',
  websiteUrl: '',
  address: '',
  country: 'India',
  institutionType: '',
  partnershipStatus: 'active',
  isActive: true,
};

const DEFAULT_FILTERS = {
  q: '',
  country: 'all',
  partnershipStatus: 'all',
  verificationStatus: 'all',
  onboardingStatus: 'all',
  adminAccountStatus: 'all',
  dataType: 'all',
  programmeActivity: 'all',
  status: 'all',
  sort: 'name_asc',
};

export function AdminUniversitiesSection({
  isSuperAdmin,
  onError,
  onNotice,
  onDataChanged,
  initialFilter = {},
}) {
  const navigate = useNavigate();
  const [universities, setUniversities] = useState([]);
  const [countries, setCountries] = useState([]);
  const [summary, setSummary] = useState({
    totalUniversities: 0,
    activePartnerships: 0,
    pendingVerification: 0,
    pendingOnboarding: 0,
    activeInstitutionAdmins: 0,
    universitiesWithPublishedProgrammes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [draftFilters, setDraftFilters] = useState({
    ...DEFAULT_FILTERS,
    ...initialFilter,
  });
  const [appliedFilters, setAppliedFilters] = useState({
    ...DEFAULT_FILTERS,
    ...initialFilter,
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingUniversity, setSavingUniversity] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const formRef = useRef(null);

  const scrollToForm = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };

  const loadUniversities = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchAdminUniversitiesApi({
        ...appliedFilters,
        page,
        limit: pageSize,
      });
      setUniversities(res?.universities || []);
      setTotal(res?.total ?? (res?.universities?.length || 0));
      setTotalPages(res?.totalPages ?? 1);
      if (res?.summary) setSummary(res.summary);
      if (Array.isArray(res?.countries)) setCountries(res.countries);
    } catch (err) {
      const msg = err?.message || 'Unable to load partner universities.';
      setLoadError(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page, pageSize, onError]);

  useEffect(() => {
    loadUniversities();
  }, [loadUniversities]);

  useEffect(() => {
    setSelectedIds([]);
  }, [universities]);

  const applyFilterPatch = (patch) => {
    const next = { ...draftFilters, ...patch };
    setDraftFilters(next);
    setAppliedFilters(next);
    setPage(1);
  };

  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const handleResetFilters = () => {
    setDraftFilters({ ...DEFAULT_FILTERS });
    setAppliedFilters({ ...DEFAULT_FILTERS });
    setPage(1);
  };

  const hasActiveFilters = Object.keys(DEFAULT_FILTERS).some(
    (k) => appliedFilters[k] !== DEFAULT_FILTERS[k]
  );

  const handleSummaryCardClick = (cardKey) => {
    if (cardKey === 'total') {
      handleResetFilters();
      return;
    }
    const base = { ...DEFAULT_FILTERS };
    if (cardKey === 'activePartnerships') {
      base.partnershipStatus = 'active';
    } else if (cardKey === 'pendingVerification') {
      base.verificationStatus = 'pending_review';
    } else if (cardKey === 'pendingOnboarding') {
      base.onboardingStatus = 'pending';
    } else if (cardKey === 'activeAdmins') {
      base.adminAccountStatus = 'active';
    } else if (cardKey === 'publishedProgrammes') {
      base.programmeActivity = 'has_published';
    }
    setDraftFilters(base);
    setAppliedFilters(base);
    setPage(1);
  };

  const goToProfile = (universityId, tab = '') => {
    const query = tab ? `?tab=${encodeURIComponent(tab)}` : '';
    navigate(`/admin/universities/${encodeURIComponent(universityId)}${query}`);
  };

  const buildOverflowActions = (u) => {
    if (!isSuperAdmin) return [];
    return [
      {
        key: 'edit',
        label: 'Edit University',
        icon: <Edit3 size={14} />,
        onClick: () => handleEdit(null, u),
      },
      {
        key: 'toggle',
        label: u.isActive ? 'Deactivate University' : 'Activate University',
        icon: <Power size={14} />,
        onClick: () => handleToggleActive(null, u),
      },
      {
        key: 'admins',
        label: 'Manage Administrators',
        icon: <Users size={14} />,
        onClick: () => goToProfile(u.id, 'admins'),
      },
      {
        key: 'verification',
        label: 'Review Verification',
        icon: <FileCheck2 size={14} />,
        onClick: () => goToProfile(u.id, 'verification'),
      },
      {
        key: 'delete',
        label: 'Delete Permanently',
        icon: <Trash2 size={14} />,
        tone: 'danger',
        onClick: () => handleDelete(null, u),
      },
    ];
  };

  const handleEdit = (e, u) => {
    if (e) e.stopPropagation();
    setEditingId(u.id);
    setForm({
      name: u.name || '',
      officialEmail: u.officialEmail || '',
      officialPhone: u.officialPhone || '',
      websiteUrl: u.websiteUrl || '',
      address: u.address || '',
      country: u.country || '',
      institutionType: u.institutionType || '',
      partnershipStatus: u.partnershipStatus || 'active',
      isActive: Boolean(u.isActive),
    });
    setShowForm(true);
    scrollToForm();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (onError) onError('');
    if (onNotice) onNotice('');
    if (String(form.name || '').trim().length < 2) {
      if (onError) onError('University name must be at least 2 characters.');
      return;
    }
    setSavingUniversity(true);
    try {
      if (editingId) {
        await updateAdminUniversityApi(editingId, form);
        if (onNotice) onNotice('Partner university updated.');
      } else {
        await createAdminUniversityApi(form);
        if (onNotice) onNotice('Partner university created.');
      }
      setShowForm(false);
      setEditingId('');
      setForm(EMPTY_FORM);
      await loadUniversities();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to save university.');
    } finally {
      setSavingUniversity(false);
    }
  };

  const handleToggleActive = async (e, u) => {
    if (e) e.stopPropagation();
    const verb = u.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${verb} "${u.name}"?`)) {
      return;
    }
    if (onError) onError('');
    if (onNotice) onNotice('');
    try {
      await updateAdminUniversityApi(u.id, { isActive: !u.isActive });
      if (onNotice) onNotice(`${u.name} is now ${!u.isActive ? 'active' : 'inactive'}.`);
      await loadUniversities();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to update university status.');
    }
  };

  const handleDelete = async (e, u) => {
    if (e) e.stopPropagation();
    if (
      !window.confirm(
        `Permanently remove "${u.name}"?\n\nThis will permanently delete the institution partner, its institution administrator account(s), programmes, offerings, documents, and all linked data. This action cannot be undone.`
      )
    ) {
      return;
    }
    if (onError) onError('');
    if (onNotice) onNotice('');
    try {
      await deleteAdminUniversityApi(u.id);
      if (editingId === u.id) {
        setShowForm(false);
        setEditingId('');
      }
      if (onNotice) onNotice(`${u.name} deleted.`);
      await loadUniversities();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to delete university.');
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allPageSelected = universities.length > 0 && universities.every((u) => selectedIds.includes(u.id));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(universities.map((u) => u.id));
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    const labelMap = {
      bulk_activate: `activate ${selectedIds.length} selected university(ies)`,
      bulk_deactivate: `deactivate ${selectedIds.length} selected university(ies)`,
      bulk_delete: `permanently delete ${selectedIds.length} selected university(ies), including their institution administrator accounts and all linked data (this cannot be undone)`,
    };
    if (!window.confirm(`Are you sure you want to ${labelMap[action]}?`)) {
      return;
    }
    if (onError) onError('');
    if (onNotice) onNotice('');
    setBulkBusy(true);
    try {
      const res = await bulkAdminUniversitiesApi(action, selectedIds);
      if (onNotice) onNotice(res?.message || 'Bulk action completed.');
      setSelectedIds([]);
      await loadUniversities();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Bulk university action failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Name',
      'Country',
      'Official Email',
      'Official Phone',
      'Website',
      'Partnership Status',
      'Active',
      'Verification Status',
      'Onboarding Status',
      'Admin Accounts',
      'Published Programmes',
      'Total Programmes',
    ];
    const escapeCell = (val) => {
      const s = String(val ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = universities.map((u) =>
      [
        u.id,
        u.name,
        u.country || '',
        u.officialEmail || '',
        u.officialPhone || '',
        u.websiteUrl || '',
        u.partnershipStatus || '',
        u.isActive ? 'Active' : 'Inactive',
        u.verificationStatus || '',
        u.onboardingStatus || '',
        u.totalAdminCount ?? 0,
        u.publishedCourseCount ?? 0,
        u.courseCount ?? 0,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `universities-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      key: 'total',
      label: 'Total Universities',
      value: summary.totalUniversities ?? 0,
      active: !hasActiveFilters,
    },
    {
      key: 'activePartnerships',
      label: 'Active Partnerships',
      value: summary.activePartnerships ?? 0,
      active: appliedFilters.partnershipStatus === 'active',
    },
    {
      key: 'pendingVerification',
      label: 'Pending Verification',
      value: summary.pendingVerification ?? 0,
      active: appliedFilters.verificationStatus === 'pending_review',
    },
    {
      key: 'pendingOnboarding',
      label: 'Pending Onboarding',
      value: summary.pendingOnboarding ?? 0,
      active: appliedFilters.onboardingStatus === 'pending',
    },
    {
      key: 'activeAdmins',
      label: 'Active Institution Admin Accounts',
      value: summary.activeInstitutionAdmins ?? 0,
      active: appliedFilters.adminAccountStatus === 'active',
    },
    {
      key: 'publishedProgrammes',
      label: 'Universities with Published Programmes',
      value: summary.universitiesWithPublishedProgrammes ?? 0,
      active: appliedFilters.programmeActivity === 'has_published',
    },
  ];

  const renderAdminSummary = (u) => {
    const active = u.adminCount ?? 0;
    const pending = u.pendingAdminCount ?? 0;
    const suspended = u.suspendedAdminCount ?? 0;
    const totalAdmins = u.totalAdminCount ?? active + pending + suspended;
    return (
      <div style={{ display: 'grid', gap: '4px', justifyItems: 'start' }}>
        <AdminStatusBadge status={u.adminAccountStatus || 'not_provisioned'} />
        <small style={{ color: 'var(--sp-muted)', fontSize: '11.5px' }}>
          {totalAdmins === 0
            ? '0 accounts'
            : `${active} active · ${pending} pending · ${suspended} suspended`}
        </small>
      </div>
    );
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      {/* Page Heading */}
      <div className="sp-univ-header">
        <div>
          <h2 className="sp-h2" style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={22} aria-hidden="true" />
            <span>University Management</span>
          </h2>
          <p style={{ margin: 0, color: 'var(--sp-muted)', fontSize: '14px' }}>
            Manage university partners, administrator accounts, onboarding, verification and programme activity.
          </p>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
            onClick={() => {
              setEditingId('');
              setForm(EMPTY_FORM);
              setShowForm((s) => !s);
            }}
          >
            <Plus size={15} />
            <span>{showForm ? 'Close Form' : 'Add Partner University'}</span>
          </button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="sp-univ-kpi-grid" role="region" aria-label="University summary metrics">
        {summaryCards.map((card) => (
          <button
            key={card.key}
            type="button"
            className={`sp-univ-kpi-card${card.active ? ' is-active' : ''}`}
            onClick={() => handleSummaryCardClick(card.key)}
          >
            <span className="sp-univ-kpi-label">{card.label}</span>
            <span className="sp-univ-kpi-value">{card.value}</span>
            <span className="sp-univ-kpi-hint">Filter view →</span>
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <form onSubmit={handleApplyFilters} className="sp-card-box sp-admin-toolbar">
        <div className="sp-admin-toolbar-top">
          <div className="sp-admin-search-form" style={{ flex: '1 1 360px' }}>
            <div className="sp-admin-search-input-wrap">
              <Search size={15} className="sp-admin-search-icon" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search universities"
                placeholder="Search by university name, official email, ID, or institution admin..."
                value={draftFilters.q}
                onChange={(e) => setDraftFilters((p) => ({ ...p, q: e.target.value }))}
              />
            </div>
            <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              Apply Filters
            </button>
          </div>

          <div className="sp-admin-toolbar-actions">
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              disabled={universities.length === 0}
              onClick={handleExportCsv}
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={handleResetFilters}
            >
              <RotateCcw size={13} />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        <div className="sp-admin-filters-row">
          <div className="sp-field">
            <label htmlFor="univ-filter-country">Country</label>
            <select
              id="univ-filter-country"
              value={draftFilters.country}
              onChange={(e) => applyFilterPatch({ country: e.target.value })}
            >
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-partnership">Partnership Status</label>
            <select
              id="univ-filter-partnership"
              value={draftFilters.partnershipStatus}
              onChange={(e) => applyFilterPatch({ partnershipStatus: e.target.value })}
            >
              <option value="all">All Partnership Statuses</option>
              <option value="active">Active</option>
              <option value="provisional">Pending (Provisional)</option>
              <option value="paused">Suspended (Paused)</option>
              <option value="archived">Terminated (Archived)</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-verification">Verification Status</label>
            <select
              id="univ-filter-verification"
              value={draftFilters.verificationStatus}
              onChange={(e) => applyFilterPatch({ verificationStatus: e.target.value })}
            >
              <option value="all">All Verification Statuses</option>
              <option value="not_submitted">Not Submitted</option>
              <option value="pending_review">Pending Review</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-onboarding">Onboarding Status</label>
            <select
              id="univ-filter-onboarding"
              value={draftFilters.onboardingStatus}
              onChange={(e) => applyFilterPatch({ onboardingStatus: e.target.value })}
            >
              <option value="all">All Onboarding Statuses</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="pending">Pending (Not Completed)</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-admin-status">Institution Admin Status</label>
            <select
              id="univ-filter-admin-status"
              value={draftFilters.adminAccountStatus}
              onChange={(e) => applyFilterPatch({ adminAccountStatus: e.target.value })}
            >
              <option value="all">All Admin Statuses</option>
              <option value="not_provisioned">Not Provisioned</option>
              <option value="invitation_pending">Invitation Pending</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-datatype">University Data Type</label>
            <select
              id="univ-filter-datatype"
              value={draftFilters.dataType}
              onChange={(e) => applyFilterPatch({ dataType: e.target.value })}
            >
              <option value="all">All Data Types</option>
              <option value="real">Real</option>
              <option value="sample">Sample</option>
              <option value="demo">Demo</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-programme-activity">Programme Activity</label>
            <select
              id="univ-filter-programme-activity"
              value={draftFilters.programmeActivity}
              onChange={(e) => applyFilterPatch({ programmeActivity: e.target.value })}
            >
              <option value="all">All Programme Activity</option>
              <option value="has_published">Has Published Programmes</option>
              <option value="has_pending_review">Has Programmes Pending Review</option>
              <option value="has_any">Has Any Programmes</option>
              <option value="no_programmes">No Programmes Yet</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-active">Account Active Flag</label>
            <select
              id="univ-filter-active"
              value={draftFilters.status}
              onChange={(e) => applyFilterPatch({ status: e.target.value })}
            >
              <option value="all">All</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className="sp-field">
            <label htmlFor="univ-filter-sort">Sort By</label>
            <select
              id="univ-filter-sort"
              value={draftFilters.sort}
              onChange={(e) => applyFilterPatch({ sort: e.target.value })}
            >
              <option value="name_asc">University Name (A → Z)</option>
              <option value="name_desc">University Name (Z → A)</option>
              <option value="created_desc">Newest First</option>
              <option value="created_asc">Oldest First</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>

        <div className="sp-admin-result-bar" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <span>
            <strong>{total}</strong> matching {total === 1 ? 'university' : 'universities'} · Page{' '}
            <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="univ-page-size" style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>
              Rows per page
            </label>
            <select
              id="univ-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              style={{ width: 'auto', padding: '4px 8px', fontSize: '12.5px' }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </form>

      {/* Add / Edit University Form */}
      {showForm && isSuperAdmin && (
        <form ref={formRef} onSubmit={handleSubmit} className="sp-card-box" style={{ display: 'grid', gap: '14px' }}>
          <h3 className="sp-h3" style={{ margin: 0 }}>
            {editingId ? 'Edit Partner University' : 'Add Partner University'}
          </h3>
          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="univ-name">University Name *</label>
              <input
                id="univ-name"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="univ-email">Official University Email</label>
              <input
                id="univ-email"
                type="email"
                value={form.officialEmail}
                onChange={(e) => setForm((p) => ({ ...p, officialEmail: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="univ-phone">Official Phone</label>
              <input
                id="univ-phone"
                value={form.officialPhone}
                onChange={(e) => setForm((p) => ({ ...p, officialPhone: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="univ-website">Website URL</label>
              <input
                id="univ-website"
                placeholder="https://..."
                value={form.websiteUrl}
                onChange={(e) => setForm((p) => ({ ...p, websiteUrl: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="univ-country">Country</label>
              <input
                id="univ-country"
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="univ-address">Campus / Official Address</label>
              <input
                id="univ-address"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="univ-type">Institution Type</label>
              <select
                id="univ-type"
                value={form.institutionType}
                onChange={(e) => setForm((p) => ({ ...p, institutionType: e.target.value }))}
              >
                <option value="">Select type...</option>
                <option value="university">University</option>
                <option value="college">College</option>
                <option value="specialist_institute">Specialist Institute</option>
                <option value="edtech_partner">EdTech Partner</option>
              </select>
            </div>
            <div className="sp-field">
              <label htmlFor="univ-partnership">Partnership Status</label>
              <select
                id="univ-partnership"
                value={form.partnershipStatus}
                onChange={(e) => setForm((p) => ({ ...p, partnershipStatus: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="provisional">Pending (Provisional)</option>
                <option value="paused">Suspended (Paused)</option>
                <option value="archived">Terminated (Archived)</option>
              </select>
            </div>
          </div>
          <label className="sp-consent-label">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            <span>University is Active</span>
          </label>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="submit" disabled={savingUniversity} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              {savingUniversity ? 'Saving...' : editingId ? 'Save Changes' : 'Create University'}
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

      {/* Error / Loading / Empty / Table */}
      {loadError ? (
        <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', color: 'var(--sp-err-ink, #991b1b)' }}>
          <span>{loadError}</span>
          <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={loadUniversities}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }} aria-label="Loading universities">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="sp-univ-skeleton" style={{ width: `${92 - n * 4}%` }} />
          ))}
        </div>
      ) : universities.length === 0 ? (
        <AdminEmptyState
          title="No universities match your filters"
          description="Try adjusting your search query or resetting the active filters."
          action={
            hasActiveFilters ? (
              <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={handleResetFilters}>
                Reset Filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          {/* Bulk Actions Bar */}
          {isSuperAdmin && selectedIds.length > 0 && (
            <div
              className="sp-card-box"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '10px 16px',
              }}
            >
              <span style={{ fontSize: '13.5px', fontWeight: 600 }}>
                {selectedIds.length} {selectedIds.length === 1 ? 'university' : 'universities'} selected
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction('bulk_activate')}
                >
                  <CheckCircle2 size={13} />
                  <span>Activate Selected</span>
                </button>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction('bulk_deactivate')}
                >
                  <XCircle size={13} />
                  <span>Deactivate Selected</span>
                </button>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction('bulk_delete')}
                >
                  <Trash2 size={13} />
                  <span>Delete Selected</span>
                </button>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  disabled={bulkBusy}
                  onClick={() => setSelectedIds([])}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Desktop Table */}
          <div className="sp-card-box sp-univ-table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="sp-table sp-univ-table" style={{ minWidth: 0 }}>
              <colgroup>
                {isSuperAdmin && <col style={{ width: '4%' }} />}
                <col style={{ width: isSuperAdmin ? '19%' : '21%' }} />
                <col style={{ width: '11%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: isSuperAdmin ? '17%' : '15%' }} />
              </colgroup>
              <thead>
                <tr>
                  {isSuperAdmin && (
                    <th style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        aria-label="Select all universities on this page"
                        checked={allPageSelected}
                        onChange={toggleSelectAllPage}
                      />
                    </th>
                  )}
                  <th>University Name</th>
                  <th>Country</th>
                  <th>Partnership Status</th>
                  <th>Verification Status</th>
                  <th>Institution Admin Status</th>
                  <th>Published Programmes</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {universities.map((u) => (
                  <tr
                    key={u.id}
                    className="sp-univ-row-clickable"
                    onClick={() => goToProfile(u.id)}
                  >
                    {isSuperAdmin && (
                      <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${u.name}`}
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleSelectOne(u.id)}
                        />
                      </td>
                    )}
                    <td>
                      <div style={{ display: 'grid', gap: '4px' }}>
                        <button
                          type="button"
                          className="sp-univ-name-btn"
                          title={u.name}
                          onClick={(e) => {
                            e.stopPropagation();
                            goToProfile(u.id);
                          }}
                        >
                          {u.name}
                        </button>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <AdminStatusBadge status={u.dataType || 'real'} />
                          <AdminStatusBadge
                            status={u.isActive ? 'active' : 'withdrawn'}
                            label={u.isActive ? 'Active' : 'Inactive'}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="sp-univ-ellipsis" title={u.country || 'Not Provided'}>
                        {u.country || <span style={{ color: 'var(--sp-muted)' }}>Not Provided</span>}
                      </div>
                    </td>
                    <td>
                      <AdminStatusBadge status={u.partnershipStatus} />
                    </td>
                    <td>
                      <AdminStatusBadge status={u.verificationStatus || 'not_submitted'} />
                    </td>
                    <td>{renderAdminSummary(u)}</td>
                    <td>
                      <strong style={{ fontSize: '14px' }}>{u.publishedCourseCount ?? 0}</strong>
                      <div style={{ fontSize: '11.5px', color: 'var(--sp-muted)' }}>
                        of {u.courseCount ?? 0} total
                      </div>
                    </td>
                    <td onClick={(e) => e.stopPropagation()} style={{ textAlign: 'right' }}>
                      <div className="sp-admin-row-actions">
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                          title="View Profile"
                          onClick={(e) => {
                            e.stopPropagation();
                            goToProfile(u.id);
                          }}
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>
                        {isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              title="Edit University"
                              aria-label={`Edit ${u.name}`}
                              onClick={(e) => handleEdit(e, u)}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              title={u.isActive ? 'Deactivate University' : 'Activate University'}
                              aria-label={u.isActive ? `Deactivate ${u.name}` : `Activate ${u.name}`}
                              onClick={(e) => handleToggleActive(e, u)}
                            >
                              <Power size={13} />
                            </button>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                              title="Permanently Remove Institution"
                              aria-label={`Delete ${u.name}`}
                              onClick={(e) => handleDelete(e, u)}
                            >
                              <Trash2 size={13} />
                            </button>
                            <AdminActionMenu
                              label={`More actions for ${u.name}`}
                              items={buildOverflowActions(u)}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Responsive Cards */}
          <div className="sp-univ-mobile-list">
            {universities.map((u) => (
              <div
                key={u.id}
                className="sp-card-box sp-univ-row-clickable"
                style={{ display: 'grid', gap: '10px' }}
                onClick={() => goToProfile(u.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    {isSuperAdmin && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${u.name}`}
                        checked={selectedIds.includes(u.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleSelectOne(u.id)}
                        style={{ marginTop: '4px' }}
                      />
                    )}
                    <div>
                      <button
                        type="button"
                        className="sp-univ-name-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          goToProfile(u.id);
                        }}
                      >
                        {u.name}
                      </button>
                      <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                        {u.country || 'Not Provided'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <AdminStatusBadge status={u.dataType || 'real'} />
                    <AdminStatusBadge
                      status={u.isActive ? 'active' : 'withdrawn'}
                      label={u.isActive ? 'Active' : 'Inactive'}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <AdminStatusBadge status={u.partnershipStatus} />
                  <AdminStatusBadge status={u.verificationStatus || 'not_submitted'} />
                  <AdminStatusBadge status={u.adminAccountStatus || 'not_provisioned'} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                  <span>Published Programmes: <strong>{u.publishedCourseCount ?? 0}</strong> ({u.courseCount ?? 0} total)</span>
                </div>

                <div className="sp-admin-row-actions" style={{ justifyContent: 'space-between' }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      goToProfile(u.id);
                    }}
                  >
                    <Eye size={13} />
                    <span>View Profile</span>
                  </button>
                  {isSuperAdmin && (
                    <AdminActionMenu
                      label={`Actions for ${u.name}`}
                      items={buildOverflowActions(u)}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="sp-card-box sp-admin-pagination" style={{ padding: '12px 16px' }}>
            <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total matching)
            </span>
            <div className="sp-admin-pagination-btns">
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} />
                <span>Previous</span>
              </button>
              <span className="sp-admin-pagination-page">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
