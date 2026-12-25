import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, MoreVertical, RotateCcw, Search, X } from 'lucide-react';

export const STATUS_LABELS = {
  // Application statuses
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  more_info_required: 'Additional Info Required',
  approved: 'Approved',
  payment_pending: 'Approved (Payment Pending)',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  enrolled: 'Enrolled',
  // Recommendation
  none: 'No Recommendation',
  recommended: 'Recommended',
  not_recommended: 'Not Recommended',
  recommend_approve: 'Recommend Approve',
  recommend_more_info: 'Recommend More Info',
  recommend_reject: 'Recommend Reject',
  // Payment statuses
  not_initiated: 'Not Initiated',
  pending: 'Pending Verification',
  succeeded: 'Paid & Verified',
  failed: 'Failed',
  refunded: 'Refunded',
  // Enrolment statuses
  not_enrolled: 'Not Enrolled',
  active: 'Active',
  suspended: 'Suspended',
  revoked: 'Revoked',
  // University Data Type
  real: 'Real',
  sample: 'Sample',
  demo: 'Demo',
  // Partnership Statuses
  provisional: 'Pending',
  paused: 'Suspended',
  archived: 'Terminated',
  // University Verification Statuses
  not_submitted: 'Not Submitted',
  pending_review: 'Pending Review',
  verified: 'Verified',
  pending_verification: 'Pending Verification',
  documents_required: 'Documents Required',
  sample_demo: 'Sample / Demo',
  // Onboarding Statuses
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
  // Institution Admin Account Statuses
  not_provisioned: 'Not Provisioned',
  invitation_pending: 'Invitation Pending',
  // Programme Statuses
  submitted_for_review: 'Submitted for Review',
  published: 'Published',
  resubmitted: 'Resubmitted',
  // Invitation statuses
  accepted: 'Invitation Accepted',
  expired: 'Invitation Expired',
  // Email delivery
  sent: 'Email Sent',
  not_configured: 'SMTP Not Configured',
  unknown: 'Status Unknown',
};

export function formatStatusLabel(status, fallback = '—') {
  if (!status) return fallback;
  const key = String(status).toLowerCase();
  if (STATUS_LABELS[key]) return STATUS_LABELS[key];
  return key.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

export function AdminStatusBadge({ status, label, tone }) {
  const raw = String(status || '').toLowerCase();
  const resolvedTone =
    tone ||
    ({
      verified: 'approved',
      approved: 'approved',
      published: 'approved',
      completed: 'approved',
      enrolled: 'approved',
      succeeded: 'approved',
      active: 'approved',
      accepted: 'approved',
      sent: 'approved',
      recommended: 'approved',
      recommend_approve: 'approved',
      real: 'approved',
      submitted: 'submitted',
      submitted_for_review: 'submitted',
      resubmitted: 'submitted',
      in_progress: 'under_review',
      under_review: 'under_review',
      pending_review: 'pending',
      pending: 'pending',
      provisional: 'pending',
      invitation_pending: 'pending',
      pending_verification: 'pending',
      more_info_required: 'more_info_required',
      recommend_more_info: 'more_info_required',
      documents_required: 'more_info_required',
      payment_pending: 'payment_pending',
      reupload_requested: 'reupload_requested',
      not_configured: 'more_info_required',
      sample: 'more_info_required',
      demo: 'more_info_required',
      rejected: 'rejected',
      recommend_reject: 'rejected',
      failed: 'rejected',
      suspended: 'rejected',
      paused: 'rejected',
      archived: 'withdrawn',
      revoked: 'rejected',
      expired: 'rejected',
      not_recommended: 'rejected',
      sample_demo: 'draft',
      not_submitted: 'draft',
      not_started: 'draft',
      not_provisioned: 'draft',
      draft: 'draft',
      withdrawn: 'withdrawn',
      not_initiated: 'draft',
      not_enrolled: 'draft',
    }[raw] || 'draft');

  return (
    <span className={`sp-status-pill sp-status-pill--${resolvedTone}`}>
      {label || formatStatusLabel(raw)}
    </span>
  );
}

export function AdminFilterToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  searchLabel = 'Search',
  onSearchSubmit,
  onClearFilters,
  hasActiveFilters = false,
  totalCount = 0,
  filteredCount = 0,
  children,
  actions,
}) {
  return (
    <div className="sp-card-box sp-admin-toolbar">
      <div className="sp-admin-toolbar-top">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (onSearchSubmit) onSearchSubmit();
          }}
          className="sp-admin-search-form"
        >
          <div className="sp-admin-search-input-wrap">
            <Search size={15} className="sp-admin-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label={searchLabel}
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          {onSearchSubmit && (
            <button type="submit" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              Apply
            </button>
          )}
        </form>
        <div className="sp-admin-toolbar-actions">
          {hasActiveFilters && onClearFilters && (
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={onClearFilters}
            >
              <RotateCcw size={13} />
              <span>Clear Filters</span>
            </button>
          )}
          {actions}
        </div>
      </div>

      {children && <div className="sp-admin-filters-row">{children}</div>}

      <div className="sp-admin-result-bar">
        <span>
          Showing <strong>{filteredCount}</strong>
          {totalCount !== filteredCount ? ` of ${totalCount}` : ''} record{filteredCount === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}

export function AdminPagination({ page, pageSize, totalItems, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="sp-admin-pagination" role="navigation" aria-label="Pagination">
      <span className="sp-admin-pagination-info">
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="sp-admin-pagination-btns">
        <button
          type="button"
          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={14} />
          <span>Prev</span>
        </button>
        <span className="sp-admin-pagination-page">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export function AdminEmptyState({ title = 'No matching records', description = 'Try adjusting your search or filter criteria.' }) {
  return (
    <div className="sp-card-box sp-admin-empty-box">
      <strong style={{ fontSize: '15px', color: 'var(--sp-ink)' }}>{title}</strong>
      <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--sp-muted)' }}>{description}</p>
    </div>
  );
}

export function AdminSectionHeader({ title, subtitle, actions, badge }) {
  return (
    <div className="sp-admin-page-head">
      <div className="sp-admin-page-head-copy">
        <div className="sp-admin-page-head-title-row">
          <h2 className="sp-h2 sp-admin-page-title">{title}</h2>
          {badge}
        </div>
        {subtitle && <p className="sp-admin-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="sp-admin-page-head-actions">{actions}</div>}
    </div>
  );
}

export function AdminActionMenu({
  label = 'More actions',
  items = [],
  align = 'right',
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const visibleItems = items.filter(Boolean);

  useEffect(() => {
    if (!open) return undefined;

    const updatePosition = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const menuWidth = 220;
      const estHeight = Math.min(340, visibleItems.length * 40 + 16);
      let left = align === 'right' ? rect.right - menuWidth : rect.left;
      left = Math.max(12, Math.min(left, window.innerWidth - menuWidth - 12));
      let top = rect.bottom + 6;
      if (top + estHeight > window.innerHeight - 12 && rect.top - estHeight - 6 > 12) {
        top = rect.top - estHeight - 6;
      }
      setCoords({ top, left });
    };

    updatePosition();

    const handlePointerDown = (e) => {
      if (
        btnRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, align, visibleItems.length]);

  if (visibleItems.length === 0) return null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="sp-admin-kebab-btn"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <MoreVertical size={16} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            className="sp-admin-dropdown-menu"
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            {visibleItems.map((item) => (
              <button
                key={item.key || item.label}
                type="button"
                role="menuitem"
                disabled={Boolean(item.disabled)}
                title={item.disabledReason || item.title || ''}
                className={`sp-admin-dropdown-item${item.tone === 'danger' ? ' is-danger' : ''}`}
                onClick={() => {
                  if (item.disabled) return;
                  setOpen(false);
                  if (item.onClick) item.onClick();
                }}
              >
                {item.icon && <span className="sp-admin-dropdown-icon" aria-hidden="true">{item.icon}</span>}
                <span className="sp-admin-dropdown-copy">
                  <span className="sp-admin-dropdown-label">{item.label}</span>
                  {item.disabled && item.disabledReason && (
                    <span className="sp-admin-dropdown-reason">{item.disabledReason}</span>
                  )}
                </span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}

export function AdminDetailModal({ title, subtitle, onClose, children, footer }) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="sp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="sp-modal-card sp-admin-modal-card">
        <div className="sp-admin-modal-head">
          <div>
            <h3 className="sp-h3" style={{ margin: 0 }}>{title}</h3>
            {subtitle && (
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sp-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="sp-admin-kebab-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="sp-admin-modal-body">{children}</div>
        {footer && <div className="sp-admin-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
