import { useEffect, useState } from 'react';
import {
  fetchAdminUserDetailApi,
  fetchAdminUsersApi,
  updateAdminUserStatusApi,
} from '../../api/backendApi';

export function AdminUsersSection({ isSuperAdmin, onError, onNotice }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadUsers = async (params = {}) => {
    setLoading(true);
    try {
      const res = await fetchAdminUsersApi({
        q: params.q ?? q,
        role: params.role ?? roleFilter,
        status: params.status ?? statusFilter,
      });
      setUsers(res?.users || []);
    } catch (err) {
      onError(err?.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openUserDetail = async (publicId) => {
    setSelectedUserId(publicId);
    setDetailLoading(true);
    try {
      const res = await fetchAdminUserDetailApi(publicId);
      setDetail(res);
    } catch (err) {
      onError(err?.message || 'Unable to load user profile details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (profile) => {
    const nextStatus = profile.status === 'active' ? 'suspended' : 'active';
    onError('');
    onNotice('');
    try {
      const res = await updateAdminUserStatusApi(profile.id, nextStatus);
      setDetail(res);
      onNotice(`User ${profile.email} is now ${nextStatus}.`);
      await loadUsers();
    } catch (err) {
      onError(err?.message || 'Unable to update user status.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <form
        className="sp-card-box"
        onSubmit={(e) => {
          e.preventDefault();
          loadUsers();
        }}
        style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}
      >
        <div className="sp-field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="admin-user-search">Search Users</label>
          <input
            id="admin-user-search"
            type="search"
            placeholder="Search by name, email, ID, or city..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="sp-field" style={{ minWidth: '150px' }}>
          <label htmlFor="admin-user-role">Role</label>
          <select
            id="admin-user-role"
            value={roleFilter}
            onChange={(e) => {
              const val = e.target.value;
              setRoleFilter(val);
              loadUsers({ role: val });
            }}
          >
            <option value="all">All roles</option>
            <option value="student">Candidates (Student)</option>
            <option value="institution_admin">Institution Admin</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="sp-field" style={{ minWidth: '160px' }}>
          <label htmlFor="admin-user-status">Account Status</label>
          <select
            id="admin-user-status"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              loadUsers({ status: val });
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
          Search
        </button>
      </form>

      <div className="sp-card-box sp-table-wrap">
        {loading ? (
          <p style={{ margin: 0 }}>Loading users...</p>
        ) : users.length === 0 ? (
          <p style={{ margin: 0 }}>No users match your search criteria.</p>
        ) : (
          <table className="sp-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role / Classification</th>
                <th>Status</th>
                <th>Applications</th>
                <th>Confirmed Enrolments</th>
                <th>Registered</th>
                <th>Profile</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{u.fullName}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      {u.email} · {u.id}
                    </small>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>
                      {u.isSuperAdmin ? 'Super Admin' : u.role}
                    </div>
                    <small style={{ color: 'var(--sp-muted)' }}>{u.classification}</small>
                  </td>
                  <td>
                    <span className={`sp-status-pill sp-status-pill--${u.status === 'active' ? 'approved' : u.status === 'suspended' ? 'rejected' : 'pending'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>{u.applicationCount}</td>
                  <td>{u.enrolmentCount}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => openUserDetail(u.id)}
                    >
                      {selectedUserId === u.id ? 'Viewing' : 'Inspect'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedUserId && (
        <section className="sp-card-box" aria-live="polite">
          {detailLoading || !detail?.profile ? (
            <p style={{ margin: 0 }}>Loading user profile...</p>
          ) : (
            <div style={{ display: 'grid', gap: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start' }}>
                <div>
                  <span className="sp-badge-pill">{detail.profile.classification}</span>
                  <h2 className="sp-h3" style={{ margin: '6px 0 4px' }}>
                    {detail.profile.fullName} ({detail.profile.email})
                  </h2>
                  <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                    ID: {detail.profile.id} · Registered: {new Date(detail.profile.createdAt).toLocaleString()}
                    {detail.profile.lastLoginAt ? ` · Last Login: ${new Date(detail.profile.lastLoginAt).toLocaleString()}` : ''}
                  </div>
                </div>
                <div className="sp-btn-row" style={{ marginTop: 0 }}>
                  {isSuperAdmin && detail.profile.role !== 'admin' && (
                    <button
                      type="button"
                      className={`sp-p-btn sp-p-btn--sm ${detail.profile.status === 'active' ? 'sp-p-btn--danger' : 'sp-p-btn--primary'}`}
                      onClick={() => handleToggleStatus(detail.profile)}
                    >
                      {detail.profile.status === 'active' ? 'Suspend Account' : 'Activate Account'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => {
                      setSelectedUserId('');
                      setDetail(null);
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="sp-grid-2">
                <div style={{ padding: '12px', border: '1px solid var(--sp-border)', borderRadius: '12px', fontSize: '13.5px' }}>
                  <strong>Contact &amp; Academic Profile</strong>
                  <div style={{ marginTop: '6px', display: 'grid', gap: '4px', color: 'var(--sp-muted)' }}>
                    <span>Country: {detail.profile.countryCode} · City: {detail.profile.city || '—'}</span>
                    <span>Phone: {detail.profile.phone || '—'}</span>
                    <span>Qualification: {detail.profile.highestQualification || '—'}</span>
                    <span>Institution: {detail.profile.institution || '—'}</span>
                    <span>Graduation Year: {detail.profile.graduationYear || '—'} · Score: {detail.profile.percentageOrGpa || '—'}</span>
                  </div>
                </div>
                <div style={{ padding: '12px', border: '1px solid var(--sp-border)', borderRadius: '12px', fontSize: '13.5px' }}>
                  <strong>Associated Universities &amp; Programmes ({detail.associations?.length || 0})</strong>
                  {(detail.associations || []).length === 0 ? (
                    <p style={{ margin: '6px 0 0', color: 'var(--sp-muted)' }}>No programme associations yet.</p>
                  ) : (
                    <ul style={{ margin: '6px 0 0', paddingLeft: '18px', color: 'var(--sp-muted)' }}>
                      {detail.associations.map((assoc, i) => (
                        <li key={`${assoc.courseSlug}-${i}`}>
                          <strong>{assoc.courseTitle}</strong> — {assoc.universityName || 'Partner University'}{' '}
                          {assoc.intakeLabel ? `(${assoc.intakeLabel})` : ''} [{assoc.applicationStatus}]
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div>
                <h3 className="sp-h3" style={{ fontSize: '15px', marginBottom: '8px' }}>
                  Submitted Applications ({detail.applications?.length || 0})
                </h3>
                {(detail.applications || []).length === 0 ? (
                  <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: 0 }}>No applications submitted.</p>
                ) : (
                  <div className="sp-table-wrap">
                    <table className="sp-table">
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>University &amp; Programme</th>
                          <th>Intake</th>
                          <th>Status</th>
                          <th>Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.applications.map((app) => (
                          <tr key={app.id}>
                            <td style={{ fontWeight: 700 }}>{app.referenceId}</td>
                            <td>
                              {app.courseTitle}
                              <br />
                              <small style={{ color: 'var(--sp-muted)' }}>{app.universityName || '—'}</small>
                            </td>
                            <td>{app.intakeLabel || '—'}</td>
                            <td>
                              <span className={`sp-status-pill sp-status-pill--${app.status}`}>
                                {app.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td>{new Date(app.updatedAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className={isSuperAdmin ? 'sp-grid-2' : undefined}>
                {isSuperAdmin && (
                  <div>
                    <h3 className="sp-h3" style={{ fontSize: '15px', marginBottom: '8px' }}>
                      Payment History ({detail.payments?.length || 0})
                    </h3>
                    {(detail.payments || []).length === 0 ? (
                      <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: 0 }}>No payments recorded.</p>
                    ) : (
                      <div style={{ display: 'grid', gap: '8px' }}>
                        {detail.payments.map((p) => (
                          <div key={p.id} style={{ padding: '10px', border: '1px solid var(--sp-border)', borderRadius: '10px', fontSize: '13px' }}>
                            <strong>{p.transactionRef}</strong> · {p.currency} {Number(p.amountPaid).toLocaleString()} ·{' '}
                            <span className={`sp-status-pill sp-status-pill--${p.status}`}>{p.status}</span>
                            <div style={{ color: 'var(--sp-muted)', marginTop: '4px' }}>{p.courseTitle}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="sp-h3" style={{ fontSize: '15px', marginBottom: '8px' }}>
                    Confirmed Enrolments ({detail.enrolments?.length || 0})
                  </h3>
                  {(detail.enrolments || []).length === 0 ? (
                    <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: 0 }}>No confirmed enrolments.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {detail.enrolments.map((enr) => (
                        <div key={enr.id} style={{ padding: '10px', border: '1px solid var(--sp-border)', borderRadius: '10px', fontSize: '13px' }}>
                          <strong>{enr.enrollmentNumber}</strong> · {enr.courseTitle}
                          <div style={{ color: 'var(--sp-muted)', marginTop: '4px' }}>
                            {enr.universityName || '—'} · Enrolled {new Date(enr.enrolledAt).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="sp-grid-2">
                <div>
                  <h3 className="sp-h3" style={{ fontSize: '15px', marginBottom: '8px' }}>
                    Saved Programmes ({detail.savedProgrammes?.length || 0})
                  </h3>
                  {(detail.savedProgrammes || []).length === 0 ? (
                    <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: 0 }}>None saved.</p>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: 'var(--sp-muted)' }}>
                      {detail.savedProgrammes.map((s) => (
                        <li key={s.slug}>
                          {s.title} ({s.universityName})
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="sp-h3" style={{ fontSize: '15px', marginBottom: '8px' }}>
                    Enquiries &amp; Administrative Activity ({(detail.enquiries?.length || 0) + (detail.activity?.length || 0)})
                  </h3>
                  {(detail.enquiries || []).length === 0 && (detail.activity || []).length === 0 ? (
                    <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: 0 }}>No enquiries or admin logs.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '6px', maxHeight: '180px', overflowY: 'auto', fontSize: '12.5px' }}>
                      {(detail.enquiries || []).map((enq) => (
                        <div key={enq.referenceId} style={{ padding: '6px 10px', border: '1px solid var(--sp-border)', borderRadius: '8px' }}>
                          <strong>{enq.kind}</strong> ({enq.referenceId}): {enq.subject} [{enq.status}]
                        </div>
                      ))}
                      {(detail.activity || []).map((act) => (
                        <div key={act.id} style={{ padding: '6px 10px', border: '1px solid var(--sp-border)', borderRadius: '8px' }}>
                          <strong>{act.eventType}</strong> · {new Date(act.createdAt).toLocaleString()}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
