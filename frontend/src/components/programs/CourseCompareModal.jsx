import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlatform } from '../../context/PlatformContext';
import { saveComparisonApi } from '../../api/backendApi';
import { FIELD_META } from '../../data/programs';
import { getFeeListNotice } from '../../data/fees.config';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import { coursesService } from '../../services/domainServices';
import { ArrowRightIcon, CloseIcon } from './Icons';

export default function CourseCompareModal({
  isOpen,
  courses,
  onClose,
  onRemove,
  onClearAll,
}) {
  const { countryCode, currencyCode, user, isApiSession } = usePlatform();
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [savingComp, setSavingComp] = useState(false);
  const [compNotice, setCompNotice] = useState('');
  const [compError, setCompError] = useState('');

  const canSaveToAccount = Boolean(isApiSession && user?.role === 'student' && courses.length >= 2);

  const handleSaveComparison = async () => {
    if (!canSaveToAccount || savingComp) return;
    setSavingComp(true);
    setCompNotice('');
    setCompError('');
    try {
      await saveComparisonApi(courses.map((c) => c.slug));
      setCompNotice('Comparison saved to your account (Saved Programmes → Saved Comparisons).');
    } catch (err) {
      setCompError(err?.message || 'Unable to save comparison.');
    } finally {
      setSavingComp(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || courses.length === 0) return null;

  const isDiff = (values) => highlightDiff && new Set(values).size > 1;

  return (
    <div
      className="sp-compare-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-compare-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sp-compare-modal">
        <div className="sp-compare-modal-head">
          <div>
            <h2 id="sp-compare-modal-title">Compare Courses ({courses.length}/3)</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--pg-muted)' }}>
              Compare up to three programmes side by side.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--pg-ink)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={highlightDiff}
                onChange={(e) => setHighlightDiff(e.target.checked)}
                style={{ accentColor: 'var(--pg-primary)' }}
              />
              <span>Highlight differences</span>
            </label>
            <button type="button" className="pg-reset-btn" onClick={onClearAll}>
              Clear all
            </button>
            {canSaveToAccount && (
              <button
                type="button"
                className="pg-btn pg-btn--primary"
                disabled={savingComp}
                onClick={handleSaveComparison}
              >
                {savingComp ? 'Saving...' : 'Save Comparison'}
              </button>
            )}
            <button
              type="button"
              className="pg-search-clear"
              onClick={onClose}
              aria-label="Close course comparison"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {(compNotice || compError) && (
          <div style={{ padding: '0 20px 8px' }}>
            {compError && <div style={{ color: '#b91c1c', fontSize: '13px', fontWeight: 600 }}>{compError}</div>}
            {compNotice && <div style={{ color: '#166534', fontSize: '13px', fontWeight: 600 }}>{compNotice}</div>}
          </div>
        )}

        <div className="sp-compare-table-wrap">
          <table className="sp-compare-table">
            <thead>
              <tr>
                <th scope="col">Specification</th>
                {courses.map((course) => (
                  <th key={course.id} scope="col">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span style={{ color: 'var(--pg-ink)', fontWeight: 700, fontSize: '15px' }}>
                        {course.title}
                      </span>
                      <button
                        type="button"
                        className="pg-reset-btn"
                        style={{ alignSelf: 'flex-start', padding: 0, fontSize: '12px' }}
                        onClick={() => onRemove(course.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr style={isDiff(courses.map((c) => c.university)) ? { background: 'var(--pg-soft)' } : undefined}>
                <th scope="row">University</th>
                {courses.map((course) => (
                  <td key={course.id}>{course.university}</td>
                ))}
              </tr>
              <tr style={isDiff(courses.map((c) => c.degree)) ? { background: 'var(--pg-soft)' } : undefined}>
                <th scope="row">Degree Type</th>
                {courses.map((course) => (
                  <td key={course.id}>{course.degree}</td>
                ))}
              </tr>
              <tr style={isDiff(courses.map((c) => c.field)) ? { background: 'var(--pg-soft)' } : undefined}>
                <th scope="row">Specialization</th>
                {courses.map((course) => (
                  <td key={course.id}>{course.field}</td>
                ))}
              </tr>
              <tr style={isDiff(courses.map((c) => c.months)) ? { background: 'var(--pg-soft)' } : undefined}>
                <th scope="row">Duration</th>
                {courses.map((course) => (
                  <td key={course.id}>{course.months} months</td>
                ))}
              </tr>
              <tr style={isDiff(courses.map((c) => c.hybrid)) ? { background: 'var(--pg-soft)' } : undefined}>
                <th scope="row">Learning Mode</th>
                {courses.map((course) => (
                  <td key={course.id}>
                    {course.hybrid ? 'Online & Hybrid' : '100% Online'}
                  </td>
                ))}
              </tr>
              <tr
                style={
                  isDiff(courses.map((c) => coursesService.getCoursePriceForCountry(c, countryCode).totalFee))
                    ? { background: 'var(--pg-soft)' }
                    : undefined
                }
              >
                <th scope="row">Total Fees</th>
                {courses.map((course) => {
                  const p = coursesService.getCoursePriceForCountry(course, countryCode);
                  return (
                    <td key={course.id} style={{ fontWeight: 700, color: 'var(--pg-primary)' }}>
                      {formatCurrencyAmount(p.totalFee, countryCode)}
                    </td>
                  );
                })}
              </tr>
              <tr
                style={
                  isDiff(courses.map((c) => coursesService.getCoursePriceForCountry(c, countryCode).monthlyEmi))
                    ? { background: 'var(--pg-soft)' }
                    : undefined
                }
              >
                <th scope="row">0% Monthly EMI</th>
                {courses.map((course) => {
                  const p = coursesService.getCoursePriceForCountry(course, countryCode);
                  return (
                    <td key={course.id}>
                      {formatCurrencyAmount(p.monthlyEmi, countryCode)}/mo
                    </td>
                  );
                })}
              </tr>
              <tr style={isDiff(courses.map((c) => c.field)) ? { background: 'var(--pg-soft)' } : undefined}>
                <th scope="row">Eligibility</th>
                {courses.map((course) => {
                  const meta = FIELD_META[course.field] || FIELD_META.Management;
                  return <td key={course.id}>{meta.eligibility}</td>;
                })}
              </tr>
              <tr>
                <th scope="row">Details</th>
                {courses.map((course) => (
                  <td key={course.id}>
                    <Link
                      to={`/courses/${course.slug}`}
                      className="pg-btn pg-btn--primary"
                      style={{ display: 'inline-flex', textDecoration: 'none' }}
                      onClick={onClose}
                    >
                      <span>View Details</span>
                      <ArrowRightIcon />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--pg-muted)' }}>
            {getFeeListNotice(currencyCode)}
          </p>
        </div>
      </div>
    </div>
  );
}
