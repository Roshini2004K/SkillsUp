import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  assessReadinessApi,
  deleteComparisonApi,
  fetchComparisonsApi,
  fetchDiscoveryApi,
  fetchFeePlannerApi,
  saveComparisonApi,
  saveDiscoveryPreferencesApi,
  setSavedCourseStageApi,
} from '../../api/backendApi';
import { usePlatform } from '../../context/PlatformContext';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';

const STAGE_LABELS = {
  interested: 'Interested',
  comparing: 'Comparing',
  ready_to_apply: 'Ready to Apply',
};

export function CandidateDiscoveryTools({ defaultTool = 'discovery' }) {
  const { isApiSession, user, countryCode, refresh } = usePlatform();
  const [tool, setTool] = useState(defaultTool); // 'discovery' | 'compare' | 'readiness' | 'fee_planner'

  // Discovery state
  const [discLoading, setDiscLoading] = useState(true);
  const [discSaving, setDiscSaving] = useState(false);
  const [discErr, setDiscErr] = useState('');
  const [discNotice, setDiscNotice] = useState('');
  const [prefs, setPrefs] = useState({
    preferredLevels: [],
    preferredFields: [],
    preferredStudyMode: 'any',
    maxDurationMonths: '',
    highestQualification: '',
    experienceYears: '',
    careerGoal: '',
  });
  const [recommendations, setRecommendations] = useState([]);

  // Comparison state
  const [compSlugs, setCompSlugs] = useState([]);
  const [compTitle, setCompTitle] = useState('');
  const [matrix, setMatrix] = useState([]);
  const [savedComparisons, setSavedComparisons] = useState([]);
  const [compLoading, setCompLoading] = useState(false);
  const [compErr, setCompErr] = useState('');
  const [compNotice, setCompNotice] = useState('');
  const [highlightDiff, setHighlightDiff] = useState(true);

  // Readiness state
  const [rdyForm, setRdyForm] = useState({
    courseSlug: '',
    qualificationLevel: 'bachelors',
    hasTranscripts: true,
    hasPhotoId: true,
    experienceYears: '2',
  });
  const [rdyResult, setRdyResult] = useState(null);
  const [rdyLoading, setRdyLoading] = useState(false);
  const [rdyErr, setRdyErr] = useState('');

  // Fee Planner state
  const [feeCourseSlug, setFeeCourseSlug] = useState('');
  const [feePlan, setFeePlan] = useState(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [feeErr, setFeeErr] = useState('');

  const loadDiscovery = async () => {
    setDiscLoading(true);
    setDiscErr('');
    try {
      const data = await fetchDiscoveryApi();
      const p = data?.preferences || {};
      setPrefs({
        preferredLevels: p.preferredLevels || [],
        preferredFields: p.preferredFields || [],
        preferredStudyMode: p.preferredStudyMode || 'any',
        maxDurationMonths: p.maxDurationMonths ? String(p.maxDurationMonths) : '',
        highestQualification: p.highestQualification || '',
        experienceYears: p.experienceYears !== null && p.experienceYears !== undefined ? String(p.experienceYears) : '',
        careerGoal: p.careerGoal || '',
      });
      const recs = data?.recommendations || [];
      setRecommendations(recs);
      if (recs.length > 0) {
        const firstSlug = recs[0].course.slug;
        setRdyForm((prev) => (prev.courseSlug ? prev : { ...prev, courseSlug: firstSlug }));
        setFeeCourseSlug((prev) => prev || firstSlug);
        setCompSlugs((prev) => (prev.length > 0 ? prev : recs.slice(0, 2).map((r) => r.course.slug)));
      }
    } catch (err) {
      setDiscErr(err?.message || 'Unable to load programme discovery.');
    } finally {
      setDiscLoading(false);
    }
  };

  const loadComparisons = async (slugsToLoad = compSlugs) => {
    setCompLoading(true);
    setCompErr('');
    try {
      const data = await fetchComparisonsApi(slugsToLoad, countryCode);
      setMatrix(data?.matrix || []);
      setSavedComparisons(data?.savedComparisons || []);
    } catch (err) {
      setCompErr(err?.message || 'Unable to load programme comparisons.');
    } finally {
      setCompLoading(false);
    }
  };

  const loadFeePlanner = async (slug = feeCourseSlug) => {
    if (!slug) return;
    setFeeLoading(true);
    setFeeErr('');
    try {
      const data = await fetchFeePlannerApi(slug, countryCode);
      setFeePlan(data);
    } catch (err) {
      setFeeErr(err?.message || 'Unable to load transparent fee planner.');
    } finally {
      setFeeLoading(false);
    }
  };

  useEffect(() => {
    loadDiscovery();
  }, [user?.id]);

  useEffect(() => {
    if (tool === 'compare') {
      loadComparisons(compSlugs);
    } else if (tool === 'fee_planner' && feeCourseSlug) {
      loadFeePlanner(feeCourseSlug);
    }
  }, [tool, countryCode]);

  const coursesList = useMemo(() => recommendations.map((r) => r.course), [recommendations]);

  const toggleLevelPref = (lvl) => {
    setPrefs((p) => ({
      ...p,
      preferredLevels: p.preferredLevels.includes(lvl)
        ? p.preferredLevels.filter((x) => x !== lvl)
        : [...p.preferredLevels, lvl],
    }));
  };

  const toggleFieldPref = (fld) => {
    setPrefs((p) => ({
      ...p,
      preferredFields: p.preferredFields.includes(fld)
        ? p.preferredFields.filter((x) => x !== fld)
        : [...p.preferredFields, fld],
    }));
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    if (!isApiSession) {
      setDiscErr('Please sign in to save discovery preferences to your account.');
      return;
    }
    setDiscSaving(true);
    setDiscErr('');
    setDiscNotice('');
    try {
      const res = await saveDiscoveryPreferencesApi({
        ...prefs,
        maxDurationMonths: prefs.maxDurationMonths ? Number(prefs.maxDurationMonths) : null,
        experienceYears: prefs.experienceYears !== '' ? Number(prefs.experienceYears) : null,
      });
      setRecommendations(res?.recommendations || []);
      setDiscNotice('Preferences saved and programme recommendations updated.');
    } catch (err) {
      setDiscErr(err?.message || 'Unable to save discovery preferences.');
    } finally {
      setDiscSaving(false);
    }
  };

  const handleShortlistStage = async (courseSlug, stage) => {
    setDiscErr('');
    setDiscNotice('');
    try {
      await setSavedCourseStageApi(courseSlug, stage);
      setRecommendations((prev) =>
        prev.map((r) => (r.course.slug === courseSlug ? { ...r, shortlistStage: stage } : r))
      );
      if (refresh) refresh();
      setDiscNotice(`Shortlist updated: marked as "${STAGE_LABELS[stage]}".`);
    } catch (err) {
      setDiscErr(err?.message || 'Unable to update shortlist.');
    }
  };

  const handleSaveComparison = async (e) => {
    e.preventDefault();
    setCompErr('');
    setCompNotice('');
    try {
      await saveComparisonApi(compSlugs, compTitle);
      setCompTitle('');
      setCompNotice('Comparison saved to your account.');
      await loadComparisons(compSlugs);
    } catch (err) {
      setCompErr(err?.message || 'Unable to save comparison.');
    }
  };

  const handleDeleteComparison = async (id) => {
    setCompErr('');
    setCompNotice('');
    try {
      await deleteComparisonApi(id);
      setCompNotice('Saved comparison removed.');
      await loadComparisons(compSlugs);
    } catch (err) {
      setCompErr(err?.message || 'Unable to remove saved comparison.');
    }
  };

  const handleAssessReadiness = async (e) => {
    e.preventDefault();
    setRdyLoading(true);
    setRdyErr('');
    try {
      const result = await assessReadinessApi(rdyForm);
      setRdyResult(result);
    } catch (err) {
      setRdyErr(err?.message || 'Unable to complete readiness assessment.');
    } finally {
      setRdyLoading(false);
    }
  };

  const isDiffRow = (vals) => highlightDiff && new Set(vals.map((v) => String(v ?? ''))).size > 1;

  return (
    <section className="sp-card-box" style={{ marginTop: '24px', display: 'grid', gap: '18px' }}>
      <div>
        <span className="sp-badge-pill">Programme Intelligence Workspace</span>
        <h2 className="sp-h2" style={{ margin: '6px 0 4px' }}>
          Discovery, Comparison, Readiness &amp; Fee Planner
        </h2>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--sp-muted)' }}>
          Explore verified programmes tailored to your goals, compare offerings side by side, check admission readiness, and review transparent fee schedules.
        </p>
      </div>

      <div className="sp-tabs" role="tablist" aria-label="Programme intelligence tools">
        {[
          { id: 'discovery', label: 'Personalised Discovery' },
          { id: 'compare', label: 'Programme Comparison' },
          { id: 'readiness', label: 'Admission Readiness Checker' },
          { id: 'fee_planner', label: 'Transparent Fee Planner' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tool === t.id}
            className={`sp-tab-btn${tool === t.id ? ' is-active' : ''}`}
            onClick={() => setTool(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tool === 'discovery' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          {discErr && <div className="sp-notice-banner sp-notice-banner--err" role="alert">{discErr}</div>}
          {discNotice && <div className="sp-notice-banner sp-notice-banner--ok" role="status">{discNotice}</div>}

          <form onSubmit={handleSavePrefs} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '12px' }}>
            <strong style={{ fontSize: '14px' }}>Your Education &amp; Career Preferences</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '13.5px' }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: '4px' }}>Programme Levels</div>
                {['MBA', 'Diploma'].map((lvl) => (
                  <label key={lvl} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginRight: '12px' }}>
                    <input
                      type="checkbox"
                      checked={prefs.preferredLevels.includes(lvl)}
                      onChange={() => toggleLevelPref(lvl)}
                    />
                    {lvl}
                  </label>
                ))}
              </div>
              <div>
                <div style={{ fontWeight: 600, marginBottom: '4px' }}>Career Interests</div>
                {['Analytics & AI', 'Finance', 'Marketing', 'Management', 'Technology'].map((fld) => (
                  <label key={fld} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginRight: '12px' }}>
                    <input
                      type="checkbox"
                      checked={prefs.preferredFields.includes(fld)}
                      onChange={() => toggleFieldPref(fld)}
                    />
                    {fld}
                  </label>
                ))}
              </div>
            </div>

            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="disc-mode">Study Mode</label>
                <select
                  id="disc-mode"
                  value={prefs.preferredStudyMode}
                  onChange={(e) => setPrefs((p) => ({ ...p, preferredStudyMode: e.target.value }))}
                >
                  <option value="any">Any Delivery Mode</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Online &amp; Hybrid</option>
                </select>
              </div>
              <div className="sp-field">
                <label htmlFor="disc-dur">Max Duration (Months)</label>
                <select
                  id="disc-dur"
                  value={prefs.maxDurationMonths}
                  onChange={(e) => setPrefs((p) => ({ ...p, maxDurationMonths: e.target.value }))}
                >
                  <option value="">Any Duration</option>
                  <option value="12">Up to 12 Months</option>
                  <option value="24">Up to 24 Months</option>
                </select>
              </div>
            </div>

            <div>
              <button type="submit" disabled={discSaving} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                {discSaving ? 'Updating Recommendations...' : 'Save Preferences & Recommend'}
              </button>
            </div>
          </form>

          {discLoading ? (
            <p style={{ margin: 0 }}>Loading verified programme recommendations...</p>
          ) : recommendations.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No published programmes match right now.</p>
          ) : (
            <div className="sp-grid-2">
              {recommendations.map((rec) => (
                <article key={rec.course.slug} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="sp-badge-pill" style={{ marginBottom: 0 }}>
                      {rec.course.level} · {rec.course.field}
                    </span>
                    <span className="sp-status-pill sp-status-pill--approved">
                      Match Score: {rec.matchScore}
                    </span>
                  </div>
                  <h3 className="sp-h3" style={{ margin: 0 }}>{rec.course.title}</h3>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    {rec.course.university} · {rec.course.months} months
                  </small>
                  <div style={{ fontSize: '12.5px' }}>
                    <strong>Why recommended:</strong> {rec.reasons.join(' ')}
                  </div>
                  {rec.matchingPreferences.length > 0 && (
                    <div style={{ fontSize: '12px', color: 'var(--sp-ok-ink, #166534)' }}>
                      Matches: {rec.matchingPreferences.join(' · ')}
                    </div>
                  )}
                  <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                    <strong>Eligibility &amp; Intake:</strong> {rec.eligibilityConsiderations.join(' ')}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {Object.entries(STAGE_LABELS).map(([stKey, stLabel]) => (
                      <button
                        key={stKey}
                        type="button"
                        className={`sp-p-btn sp-p-btn--sm ${rec.shortlistStage === stKey ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
                        onClick={() => handleShortlistStage(rec.course.slug, stKey)}
                      >
                        {stLabel}
                      </button>
                    ))}
                    <Link to={`/courses/${rec.course.slug}`} className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
                      Details
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tool === 'compare' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          {compErr && <div className="sp-notice-banner sp-notice-banner--err" role="alert">{compErr}</div>}
          {compNotice && <div className="sp-notice-banner sp-notice-banner--ok" role="status">{compNotice}</div>}

          <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <strong style={{ fontSize: '13.5px' }}>Select 2–3 Programmes to Compare ({compSlugs.length}/3)</strong>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                <input
                  type="checkbox"
                  checked={highlightDiff}
                  onChange={(e) => setHighlightDiff(e.target.checked)}
                />
                Highlight differences
              </label>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {coursesList.map((c) => {
                const selected = compSlugs.includes(c.slug);
                return (
                  <button
                    key={c.slug}
                    type="button"
                    className={`sp-p-btn sp-p-btn--sm ${selected ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
                    onClick={() => {
                      const next = selected
                        ? compSlugs.filter((s) => s !== c.slug)
                        : compSlugs.length < 3
                        ? [...compSlugs, c.slug]
                        : compSlugs;
                      setCompSlugs(next);
                      loadComparisons(next);
                    }}
                  >
                    {c.title}
                  </button>
                );
              })}
            </div>

            {isApiSession && compSlugs.length >= 2 && (
              <form onSubmit={handleSaveComparison} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end', marginTop: '4px' }}>
                <div className="sp-field" style={{ flex: '1 1 240px' }}>
                  <label htmlFor="cmp-save-title">Comparison Label (Optional)</label>
                  <input
                    id="cmp-save-title"
                    value={compTitle}
                    onChange={(e) => setCompTitle(e.target.value)}
                    placeholder="e.g. Analytics MBA vs PG Diploma"
                  />
                </div>
                <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                  Save Comparison
                </button>
              </form>
            )}
          </div>

          {compLoading ? (
            <p style={{ margin: 0 }}>Loading verified comparison matrix...</p>
          ) : matrix.length < 2 ? (
            <p style={{ margin: 0, color: 'var(--sp-muted)' }}>Select at least two programmes above to compare side by side.</p>
          ) : (
            <div className="sp-table-wrap">
              <table className="sp-table">
                <thead>
                  <tr>
                    <th>Attribute</th>
                    {matrix.map((m) => (
                      <th key={m.slug}>{m.title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['University', (m) => m.university],
                    ['Programme', (m) => m.programmeName],
                    ['Duration', (m) => `${m.durationMonths} months`],
                    ['Study Mode', (m) => m.studyMode],
                    ['Verified Net Fee', (m) => m.verifiedFee ? `${m.verifiedFee.currency} ${Number(m.verifiedFee.totalPayable).toLocaleString()}` : 'Not configured'],
                    ['Intake', (m) => `${m.intakeLabel}${m.applicationDeadline ? ` (Deadline: ${m.applicationDeadline})` : ''}`],
                    ['Eligibility', (m) => m.eligibility],
                  ].map(([label, getter]) => {
                    const vals = matrix.map((m) => getter(m));
                    const diff = isDiffRow(vals);
                    return (
                      <tr key={label} style={diff ? { background: 'var(--sp-chip)' } : undefined}>
                        <th>{label}</th>
                        {matrix.map((m, idx) => (
                          <td key={`${label}-${m.slug}`}>{vals[idx]}</td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr>
                    <th>Actions</th>
                    {matrix.map((m) => (
                      <td key={`act-${m.slug}`}>
                        <div className="sp-btn-row" style={{ marginTop: 0 }}>
                          <Link to={`/courses/${m.slug}`} className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">Details</Link>
                          <Link to={`/apply?course=${m.slug}`} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">Apply</Link>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {savedComparisons.length > 0 && (
            <div style={{ display: 'grid', gap: '8px' }}>
              <strong style={{ fontSize: '13.5px' }}>Saved Comparisons ({savedComparisons.length})</strong>
              {savedComparisons.map((sc) => (
                <div
                  key={sc.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--sp-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong>{sc.title}</strong>
                    <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                      {sc.courseSlugs.join(' · ')}
                    </div>
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => {
                        setCompSlugs(sc.courseSlugs);
                        loadComparisons(sc.courseSlugs);
                      }}
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                      onClick={() => handleDeleteComparison(sc.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tool === 'readiness' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          {rdyErr && <div className="sp-notice-banner sp-notice-banner--err" role="alert">{rdyErr}</div>}

          <form onSubmit={handleAssessReadiness} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '12px' }}>
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="rdy-course">Target Programme *</label>
                <select
                  id="rdy-course"
                  required
                  value={rdyForm.courseSlug}
                  onChange={(e) => setRdyForm((p) => ({ ...p, courseSlug: e.target.value }))}
                >
                  {coursesList.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.title}</option>
                  ))}
                </select>
              </div>
              <div className="sp-field">
                <label htmlFor="rdy-qual">Highest Educational Qualification *</label>
                <select
                  id="rdy-qual"
                  required
                  value={rdyForm.qualificationLevel}
                  onChange={(e) => setRdyForm((p) => ({ ...p, qualificationLevel: e.target.value }))}
                >
                  <option value="bachelors">Recognised Bachelor&apos;s Degree</option>
                  <option value="masters">Master&apos;s Degree or Higher</option>
                  <option value="diploma_equiv">Undergraduate Diploma / Equivalent Pathway</option>
                  <option value="high_school">Secondary / High School Only</option>
                </select>
              </div>
              <div className="sp-field">
                <label htmlFor="rdy-exp">Work Experience (Years)</label>
                <input
                  id="rdy-exp"
                  type="number"
                  min={0}
                  max={60}
                  value={rdyForm.experienceYears}
                  onChange={(e) => setRdyForm((p) => ({ ...p, experienceYears: e.target.value }))}
                />
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '13.5px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="checkbox"
                  checked={rdyForm.hasPhotoId}
                  onChange={(e) => setRdyForm((p) => ({ ...p, hasPhotoId: e.target.checked }))}
                />
                Government Photo ID available
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="checkbox"
                  checked={rdyForm.hasTranscripts}
                  onChange={(e) => setRdyForm((p) => ({ ...p, hasTranscripts: e.target.checked }))}
                />
                Degree Certificate &amp; Transcripts available
              </label>
            </div>
            <div>
              <button type="submit" disabled={rdyLoading} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                {rdyLoading ? 'Checking Readiness...' : 'Check Admission Readiness'}
              </button>
            </div>
          </form>

          {rdyResult && (
            <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <strong style={{ fontSize: '15px' }}>{rdyResult.courseTitle}</strong>
                <span className={`sp-status-pill sp-status-pill--${rdyResult.readinessStatus === 'ready' ? 'approved' : rdyResult.readinessStatus === 'conditional' ? 'more_info_required' : 'rejected'}`}>
                  Readiness: {rdyResult.readinessStatus}
                </span>
              </div>
              {rdyResult.requirementsSatisfied?.length > 0 && (
                <div style={{ fontSize: '13px', color: 'var(--sp-ok-ink, #166534)' }}>
                  <strong>Requirements Satisfied:</strong>
                  <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                    {rdyResult.requirementsSatisfied.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {rdyResult.requirementsNotSatisfied?.length > 0 && (
                <div style={{ fontSize: '13px', color: 'var(--sp-err-ink, #b91c1c)' }}>
                  <strong>Requirements Not Satisfied:</strong>
                  <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                    {rdyResult.requirementsNotSatisfied.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {rdyResult.missingInformation?.length > 0 && (
                <div style={{ fontSize: '13px', color: 'var(--sp-warn-ink, #92400e)' }}>
                  <strong>Missing Information / Prerequisites:</strong>
                  <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                    {rdyResult.missingInformation.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              <div style={{ fontSize: '13px' }}>
                <strong>Documents Required:</strong>{' '}
                {(rdyResult.documentsRequired || []).map((d) => `${d.label} (${d.required ? 'Required' : 'Optional'} · ${d.ready ? 'Ready' : 'Needed'})`).join(' | ')}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                {(rdyResult.explanations || []).join(' ')}
              </div>
              <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                Recommended Next Action: {rdyResult.recommendedNextAction}
              </div>
            </div>
          )}
        </div>
      )}

      {tool === 'fee_planner' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          {feeErr && <div className="sp-notice-banner sp-notice-banner--err" role="alert">{feeErr}</div>}

          <div className="sp-field" style={{ maxWidth: '420px' }}>
            <label htmlFor="fee-planner-course">Select Programme for Verified Fee Plan</label>
            <select
              id="fee-planner-course"
              value={feeCourseSlug}
              onChange={(e) => {
                setFeeCourseSlug(e.target.value);
                loadFeePlanner(e.target.value);
              }}
            >
              {coursesList.map((c) => (
                <option key={c.slug} value={c.slug}>{c.title}</option>
              ))}
            </select>
          </div>

          {feeLoading ? (
            <p style={{ margin: 0 }}>Loading authoritative fee schedule...</p>
          ) : feePlan ? (
            <div style={{ display: 'grid', gap: '12px' }}>
              {(feePlan.missingInfoNotices || []).length > 0 && (
                <div className="sp-notice-banner sp-notice-banner--err" role="note">
                  {feePlan.missingInfoNotices.join(' ')}
                </div>
              )}

              {feePlan.pricing && (
                <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '8px', fontSize: '14px' }}>
                  <strong style={{ fontSize: '15px' }}>Verified Tuition Breakdown ({feePlan.pricing.currency})</strong>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tuition Fee</span>
                    <strong>{formatCurrencyAmount(feePlan.pricing.baseFee, countryCode)}</strong>
                  </div>
                  {feePlan.pricing.discount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sp-ok-ink, #166534)' }}>
                      <span>Configured Scholarship / Discount</span>
                      <strong>-{formatCurrencyAmount(feePlan.pricing.discount, countryCode)}</strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Additional Charges</span>
                    <strong>{formatCurrencyAmount(feePlan.pricing.additionalCharges, countryCode)}</strong>
                  </div>
                  <hr style={{ border: 0, borderTop: '1px dashed var(--sp-border)', margin: '4px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px' }}>
                    <strong>Total Payable Amount</strong>
                    <strong style={{ color: 'var(--sp-accent)' }}>
                      {formatCurrencyAmount(feePlan.pricing.amountPaid, countryCode)}
                    </strong>
                  </div>
                </div>
              )}

              {(feePlan.paymentSchedule || []).length > 0 && (
                <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '6px', fontSize: '13px' }}>
                  <strong>Payment Schedule</strong>
                  {feePlan.paymentSchedule.map((s) => (
                    <div key={s.step}>
                      Step {s.step}: <strong>{s.label}</strong> — {s.currency} {Number(s.amount).toLocaleString()} ({s.dueCondition}
                      {s.dueDate ? ` · Due: ${s.dueDate}` : ' · Due date assigned upon admission approval'})
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
