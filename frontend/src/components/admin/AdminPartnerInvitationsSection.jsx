import { useEffect, useMemo, useState } from 'react';
import { Eye, Mail, RefreshCw, ShieldAlert, ShieldOff, UserCheck, UserPlus } from 'lucide-react';
import {
  createAdminInstitutionAdminApi,
  fetchAdminInstitutionAdminsApi,
  fetchAdminUniversitiesApi,
  inviteAdminInstitutionAdminApi,
  resendAdminInstitutionInviteApi,
  updateAdminInstitutionAdminApi,
} from '../../api/backendApi';
import {
  AdminActionMenu,
  AdminDetailModal,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPagination,
  AdminSectionHeader,
  AdminStatusBadge,
} from './AdminShared';

const EMPTY_FORM = {
  universityId: '',
  fullName: '',
  email: '',
  password: '',
  title: 'Institution Administrator',
  phone: '',
  isPrimary: true,
};

function getInvitationDisplayStatus(item) {
  if (item.accountStatus === 'suspended' || item.status === 'suspended') {
    return { code: 'suspended', label: 'Suspended' };
  }
  if (item.accountStatus === 'active' || item.inviteStatus === 'accepted') {
    return { code: 'active', label: 'Account Active' };
  }
  if (item.emailDeliveryStatus === 'failed' || item.emailDeliveryStatus === 'not_configured') {
    return { code: 'rejected', label: 'Email Sending Failed' };
  }
  if (item.inviteStatus === 'expired') {
    return { code: 'expired', label: 'Invitation Expired' };
  }
  if (item.inviteStatus === 'accepted') {
    return { code: 'accepted', label: 'Invitation Accepted' };
  }
  return { code: 'pending', label: 'Invitation Pending' };
}

function getEmailDeliveryBadge(item) {
  if (!item.inviteId) {
    return { code: 'draft', label: 'Direct Account' };
  }
  switch (item.emailDeliveryStatus) {
    case 'sent':
      return { code: 'sent', label: 'SMTP Accepted' };
    case 'failed':
      return { code: 'failed', label: 'Email Failed' };
    case 'not_configured':
      return { code: 'not_configured', label: 'SMTP Not Configured' };
    default:
      return { code: 'unknown', label: 'Unknown' };
  }
}

export function AdminPartnerInvitationsSection({
  isSuperAdmin = false,
  onError,
  onNotice,
  onDataChanged,
  initialFilter = {},
}) {
  const [universities, setUniversities] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [smtpStatus, setSmtpStatus] = useState({ configured: false, valid: false });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [q, setQ] = useState(initialFilter.q || '');
  const [univFilter, setUnivFilter] = useState(initialFilter.universityId || 'all');
  const [statusFilter, setStatusFilter] = useState(initialFilter.status || 'all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [showForm, setShowForm] = useState(false);
  const [provisionMode, setProvisionMode] = useState('invite'); // 'invite' | 'create'
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [resendingId, setResendingId] = useState('');
  const [detailItem, setDetailItem] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [admRes, univRes] = await Promise.all([
        fetchAdminInstitutionAdminsApi({}),
        fetchAdminUniversitiesApi({}),
      ]);
      const admList = admRes?.institutionAdmins || [];
      const univList = univRes?.universities || admRes?.universities || [];
      setAdmins(admList);
      setUniversities(univList);
      if (admRes?.smtpStatus) setSmtpStatus(admRes.smtpStatus);
      setForm((prev) => ({
        ...prev,
        universityId: prev.universityId || univList[0]?.id || '',
      }));
    } catch (err) {
      const msg = err?.message || 'Unable to load partner invitations.';
      setLoadError(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return admins.filter((item) => {
      if (univFilter !== 'all' && item.universityId !== univFilter) return false;
      const disp = getInvitationDisplayStatus(item);
      if (statusFilter !== 'all') {
        if (statusFilter === 'pending' && disp.label !== 'Invitation Pending') return false;
        if (statusFilter === 'email_failed' && disp.label !== 'Email Sending Failed') return false;
        if (statusFilter === 'expired' && disp.label !== 'Invitation Expired') return false;
        if (statusFilter === 'active' && disp.label !== 'Account Active') return false;
        if (statusFilter === 'suspended' && disp.label !== 'Suspended') return false;
      }
      if (!term) return true;
      return (
        String(item.universityName || '').toLowerCase().includes(term) ||
        String(item.fullName || '').toLowerCase().includes(term) ||
        String(item.email || '').toLowerCase().includes(term)
      );
    });
  }, [admins, q, univFilter, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [q, univFilter, statusFilter]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (onError) onError('');
    if (onNotice) onNotice('');
    setSubmitting(true);
    try {
      if (provisionMode === 'invite') {
        const res = await inviteAdminInstitutionAdminApi(form);
        const targetEmail = res?.institutionAdmin?.email || form.email;
        if (res?.emailSent) {
          if (onNotice) onNotice(`Invitation created and activation email sent to ${targetEmail}.`);
        } else {
          const reason = res?.emailError || (!res?.smtpConfigured ? 'SMTP is not configured on the server.' : 'Check server logs.');
          if (onError) {
            onError(`Invitation record created (Pending), but email delivery failed for ${targetEmail}: ${reason}`);
          }
        }
      } else {
        const res = await createAdminInstitutionAdminApi(form);
        if (onNotice) {
          onNotice(
            `Institution Administrator ${res?.institutionAdmin?.fullName || form.fullName} created. 2FA enrollment is required on first sign-in.`
          );
        }
      }
      setShowForm(false);
      setForm({ ...EMPTY_FORM, universityId: universities[0]?.id || '' });
      await loadData();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to create institution administrator invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (item) => {
    if (onError) onError('');
    if (onNotice) onNotice('');
    setResendingId(item.id);
    try {
      const res = await resendAdminInstitutionInviteApi(item.id);
      if (res?.emailSent) {
        if (onNotice) onNotice(`Activation email re-sent to ${item.email}.`);
      } else {
        const reason = res?.emailError || (!res?.smtpConfigured ? 'SMTP is not configured on the server.' : 'Check server logs.');
        if (onError) onError(`Invitation refreshed, but email delivery failed for ${item.email}: ${reason}`);
      }
      await loadData();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to resend invitation.');
    } finally {
      setResendingId('');
    }
  };

  const handleToggleSuspend = async (item) => {
    const nextStatus = item.status === 'active' ? 'suspended' : 'active';
    const verb = nextStatus === 'suspended' ? 'suspend' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${verb} access for ${item.fullName} (${item.universityName})?`)) {
      return;
    }
    if (onError) onError('');
    if (onNotice) onNotice('');
    try {
      await updateAdminInstitutionAdminApi(item.id, { status: nextStatus });
      if (onNotice) onNotice(`${item.fullName} is now ${nextStatus}.`);
      await loadData();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to update administrator status.');
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="sp-card-box">
        <h2 className="sp-h3" style={{ marginTop: 0 }}>Super Admin Access Required</h2>
        <p style={{ margin: 0, color: 'var(--sp-muted)' }}>
          Partner Institution Administrator invitations and provisioning are restricted to Super Administrators.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <AdminSectionHeader
        title="Partner Invitations & Institution Admins"
        subtitle={`Invite Institution Administrators and track per-invitation delivery and activation. Server SMTP: ${smtpStatus.configured && smtpStatus.valid ? 'Configured (delivery tracked per email)' : smtpStatus.configured ? 'Configuration Invalid' : 'Not Configured'}.`}
        actions={
          <button
            type="button"
            className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
            onClick={() => setShowForm((s) => !s)}
          >
            <UserPlus size={15} />
            <span>{showForm ? 'Close Invitation Form' : '+ Invite Institution Admin'}</span>
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="sp-card-box" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <div>
              <h3 className="sp-h3" style={{ margin: 0 }}>Create Institution Admin Invitation</h3>
              <small style={{ color: 'var(--sp-muted)' }}>
                Step 1: Select the partner university · Step 2: Enter administrator name and official email · Step 3: Send activation invite
              </small>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className={`sp-p-btn sp-p-btn--sm ${provisionMode === 'invite' ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
                onClick={() => setProvisionMode('invite')}
              >
                <Mail size={14} />
                <span>Send Activation Email</span>
              </button>
              <button
                type="button"
                className={`sp-p-btn sp-p-btn--sm ${provisionMode === 'create' ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
                onClick={() => setProvisionMode('create')}
              >
                <span>Create with Password</span>
              </button>
            </div>
          </div>

          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="pi-univ">Partner University *</label>
              <select
                id="pi-univ"
                required
                value={form.universityId}
                onChange={(e) => setForm((p) => ({ ...p, universityId: e.target.value }))}
              >
                <option value="">Select university...</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.country || '—'} · {u.isActive ? 'Active' : 'Inactive'})
                  </option>
                ))}
              </select>
            </div>
            <div className="sp-field">
              <label htmlFor="pi-name">Administrator Name *</label>
              <input
                id="pi-name"
                required
                placeholder="e.g. Dr. Kavita Rao"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="pi-email">Official Administrator Email *</label>
              <input
                id="pi-email"
                type="email"
                required
                placeholder="registrar@university.edu"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            {provisionMode === 'create' && (
              <div className="sp-field">
                <label htmlFor="pi-pw">Initial Password (8+ chars, letter + number) *</label>
                <input
                  id="pi-pw"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>
            )}
            <div className="sp-field">
              <label htmlFor="pi-title">Designation / Title</label>
              <input
                id="pi-title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="sp-field">
              <label htmlFor="pi-phone">Contact Phone (Optional)</label>
              <input
                id="pi-phone"
                placeholder="+91..."
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={form.isPrimary}
              onChange={(e) => setForm((p) => ({ ...p, isPrimary: e.target.checked }))}
            />
            Primary administrator contact for this university
          </label>

          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="submit" disabled={submitting} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              {submitting
                ? 'Sending...'
                : provisionMode === 'invite'
                  ? 'Create & Send Invitation Email'
                  : 'Create Institution Admin'}
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <AdminFilterToolbar
        searchValue={q}
        onSearchChange={setQ}
        searchLabel="Search invitations"
        searchPlaceholder="Search by university, administrator name, or official email..."
        hasActiveFilters={Boolean(q || univFilter !== 'all' || statusFilter !== 'all')}
        onClearFilters={() => {
          setQ('');
          setUnivFilter('all');
          setStatusFilter('all');
        }}
        totalCount={admins.length}
        filteredCount={filtered.length}
      >
        <div className="sp-field">
          <label htmlFor="pi-filter-univ">University</label>
          <select id="pi-filter-univ" value={univFilter} onChange={(e) => setUnivFilter(e.target.value)}>
            <option value="all">All Universities</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="pi-filter-status">Invitation / Account Status</label>
          <select id="pi-filter-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="pending">Invitation Pending</option>
            <option value="email_failed">Email Sending Failed</option>
            <option value="expired">Invitation Expired</option>
            <option value="active">Account Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </AdminFilterToolbar>

      {loadError ? (
        <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', color: 'var(--sp-err-ink, #991b1b)' }}>
          <span>{loadError}</span>
          <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={loadData}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="sp-card-box" style={{ display: 'grid', gap: '10px' }} aria-label="Loading partner invitations">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="sp-univ-skeleton" style={{ width: `${90 - n * 6}%` }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No partner invitations found"
          description="Create a new Institution Administrator invitation above or clear your filters."
        />
      ) : (
        <>
          <div className="sp-card-box sp-admin-desktop-table" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="sp-table sp-univ-table" style={{ minWidth: 0 }}>
              <colgroup>
                <col style={{ width: '18%' }} />
                <col style={{ width: '17%' }} />
                <col style={{ width: '21%' }} />
                <col style={{ width: '14%' }} />
                <col style={{ width: '13%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '7%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>University</th>
                  <th>Administrator</th>
                  <th>Email</th>
                  <th>Invitation Status</th>
                  <th>Email Delivery</th>
                  <th>Invitation Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => {
                  const invBadge = getInvitationDisplayStatus(item);
                  const emailBadge = getEmailDeliveryBadge(item);
                  const canResend = item.accountStatus === 'pending' && item.status !== 'suspended';
                  const invDate = item.inviteCreatedAt || item.createdAt;
                  const menuItems = [
                    {
                      key: 'details',
                      label: 'View Details',
                      icon: <Eye size={14} />,
                      onClick: () => setDetailItem(item),
                    },
                    canResend && {
                      key: 'resend',
                      label: resendingId === item.id ? 'Sending...' : 'Resend Invitation',
                      icon: <RefreshCw size={14} />,
                      disabled: resendingId === item.id,
                      onClick: () => handleResend(item),
                    },
                    {
                      key: 'toggle-status',
                      label: item.status === 'active' ? 'Suspend Account' : 'Reactivate Account',
                      icon: item.status === 'active' ? <ShieldOff size={14} /> : <UserCheck size={14} />,
                      tone: item.status === 'active' ? 'danger' : 'default',
                      onClick: () => handleToggleSuspend(item),
                    },
                  ];
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="sp-cell-truncate" style={{ fontWeight: 700 }} title={item.universityName}>
                          {item.universityName}
                        </div>
                      </td>
                      <td>
                        <div className="sp-cell-truncate" style={{ fontWeight: 600 }} title={item.fullName}>
                          {item.fullName}
                        </div>
                        <small className="sp-cell-truncate" style={{ color: 'var(--sp-muted)' }}>
                          {item.title}{item.isPrimary ? ' · Primary' : ''}
                        </small>
                      </td>
                      <td>
                        <span className="sp-cell-truncate" title={item.email}>
                          {item.email}
                        </span>
                      </td>
                      <td>
                        <AdminStatusBadge tone={invBadge.code} label={invBadge.label} />
                      </td>
                      <td>
                        <AdminStatusBadge status={emailBadge.code} label={emailBadge.label} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                        {invDate ? new Date(invDate).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <AdminActionMenu
                          label={`Actions for ${item.fullName}`}
                          items={menuItems}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <AdminPagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} />
          </div>

          <div className="sp-admin-mobile-cards">
            {paged.map((item) => {
              const invBadge = getInvitationDisplayStatus(item);
              const emailBadge = getEmailDeliveryBadge(item);
              const canResend = item.accountStatus === 'pending' && item.status !== 'suspended';
              const invDate = item.inviteCreatedAt || item.createdAt;
              const menuItems = [
                {
                  key: 'details',
                  label: 'View Details',
                  icon: <Eye size={14} />,
                  onClick: () => setDetailItem(item),
                },
                canResend && {
                  key: 'resend',
                  label: resendingId === item.id ? 'Sending...' : 'Resend Invitation',
                  icon: <RefreshCw size={14} />,
                  disabled: resendingId === item.id,
                  onClick: () => handleResend(item),
                },
                {
                  key: 'toggle-status',
                  label: item.status === 'active' ? 'Suspend Account' : 'Reactivate Account',
                  icon: item.status === 'active' ? <ShieldOff size={14} /> : <UserCheck size={14} />,
                  tone: item.status === 'active' ? 'danger' : 'default',
                  onClick: () => handleToggleSuspend(item),
                },
              ];
              return (
                <div key={item.id} className="sp-card-box sp-admin-mobile-card">
                  <div className="sp-admin-mobile-card-head">
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '14.5px' }}>{item.universityName}</strong>
                      <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                        {item.fullName} · {item.title}
                      </span>
                    </div>
                    <AdminActionMenu label={`Actions for ${item.fullName}`} items={menuItems} />
                  </div>
                  <dl className="sp-admin-mobile-card-meta">
                    <div>
                      <dt>Email</dt>
                      <dd>{item.email}</dd>
                    </div>
                    <div>
                      <dt>Invitation Date</dt>
                      <dd>{invDate ? new Date(invDate).toLocaleDateString() : '—'}</dd>
                    </div>
                  </dl>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    <AdminStatusBadge tone={invBadge.code} label={invBadge.label} />
                    <AdminStatusBadge status={emailBadge.code} label={emailBadge.label} />
                  </div>
                </div>
              );
            })}
            <AdminPagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} />
          </div>
        </>
      )}

      {detailItem && (
        <AdminDetailModal
          title={`Invitation & Account Details — ${detailItem.fullName}`}
          subtitle={`${detailItem.universityName} · ${detailItem.title || 'Institution Administrator'}`}
          onClose={() => setDetailItem(null)}
          footer={
            <>
              {detailItem.accountStatus === 'pending' && detailItem.status !== 'suspended' && (
                <button
                  type="button"
                  disabled={resendingId === detailItem.id}
                  className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                  onClick={() => handleResend(detailItem)}
                >
                  <RefreshCw size={13} />
                  <span>{resendingId === detailItem.id ? 'Sending...' : 'Resend Invitation'}</span>
                </button>
              )}
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => setDetailItem(null)}
              >
                Close
              </button>
            </>
          }
        >
          <div className="sp-admin-detail-grid">
            <div className="sp-admin-detail-card">
              <strong>Administrator Profile</strong>
              <span style={{ fontSize: '13px' }}>Name: {detailItem.fullName}</span>
              <span style={{ fontSize: '13px', wordBreak: 'break-word' }}>Email: {detailItem.email}</span>
              <span style={{ fontSize: '13px' }}>Phone: {detailItem.phone || 'Not provided'}</span>
              <span style={{ fontSize: '13px' }}>Role: {detailItem.title}</span>
              <span style={{ fontSize: '13px' }}>2FA Status: {detailItem.totpEnabled ? 'Enrolled' : 'Enrolls on first login'}</span>
            </div>
            <div className="sp-admin-detail-card">
              <strong>Invitation &amp; Delivery Metadata</strong>
              <span style={{ fontSize: '13px' }}>University: {detailItem.universityName}</span>
              <span style={{ fontSize: '13px' }}>Invite ID: {detailItem.inviteId || 'Direct Creation'}</span>
              <span style={{ fontSize: '13px' }}>
                Created: {detailItem.inviteCreatedAt ? new Date(detailItem.inviteCreatedAt).toLocaleString() : new Date(detailItem.createdAt).toLocaleString()}
              </span>
              <span style={{ fontSize: '13px' }}>
                Expires: {detailItem.inviteExpiresAt ? new Date(detailItem.inviteExpiresAt).toLocaleString() : '—'}
              </span>
              <span style={{ fontSize: '13px' }}>
                Accepted: {detailItem.inviteAcceptedAt ? new Date(detailItem.inviteAcceptedAt).toLocaleString() : 'Not yet accepted'}
              </span>
              {detailItem.messageId && (
                <span style={{ fontSize: '12.5px', wordBreak: 'break-all' }}>
                  Message-ID: {detailItem.messageId}
                </span>
              )}
              {detailItem.queueId && (
                <span style={{ fontSize: '12.5px', wordBreak: 'break-all' }}>
                  SMTP Queue ID: {detailItem.queueId}
                </span>
              )}
              {detailItem.smtpResponse && (
                <span style={{ fontSize: '12.5px', wordBreak: 'break-all', color: 'var(--sp-muted)' }}>
                  SMTP Response: {detailItem.smtpResponse}
                </span>
              )}
              {detailItem.emailError && (
                <span style={{ fontSize: '13px', color: 'var(--sp-err-ink, #991b1b)' }}>
                  <ShieldAlert size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  Delivery Error: {detailItem.emailError}
                </span>
              )}
            </div>
          </div>
        </AdminDetailModal>
      )}
    </div>
  );
}
