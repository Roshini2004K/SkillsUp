import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PortalLayout from '../../components/portal/PortalLayout';
import { usePlatform } from '../../context/PlatformContext';
import {
  fetchCampusProgressApi,
  fetchEnrollmentsApi,
  submitCampusAssignmentApi,
  submitCampusQuizApi,
  toggleCampusChapterApi,
} from '../../api/backendApi';
import { campusService, enrollmentsService } from '../../services/domainServices';

export const CAMPUS_NAV_ITEMS = [
  { to: '/campus', label: 'Smart Campus Home', end: true },
  { to: '/student', label: '← Student Portal', end: true },
  { to: '/student/enrollments', label: 'My Enrollments' },
  { to: '/student/applications', label: 'Applications' },
];

function downloadSampleMaterial(title, summary) {
  const blob = new Blob(
    [`SKILLSPATH SMART CAMPUS — STUDY MATERIAL\n\nTitle: ${title}\n\n${summary}\n`],
    { type: 'text/plain;charset=utf-8' }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ---------- 1. Smart Campus Dashboard & My Learning (ZERO payment/fee data) ---------- */
export function SmartCampusDashboardPage() {
  const { user, isApiSession, tick } = usePlatform();
  const [apiWorkspaces, setApiWorkspaces] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) return undefined;
    fetchEnrollmentsApi()
      .then(async (enrollments) => {
        const items = await Promise.all(
          enrollments.map(async (enr) => {
            const localWs = campusService.getCourseWorkspace(user.id, enr.courseSlug);
            const remote = await fetchCampusProgressApi(enr.courseSlug).catch(() => null);
            const progress = remote?.progress || localWs.progress;
            const unlocked = remote ? Boolean(remote.unlocked) : Boolean(enr.unlocked);
            const completedCount = progress.completedChapterIds?.length || 0;
            const percent = localWs.totalChapters
              ? Math.round((completedCount / localWs.totalChapters) * 100)
              : 0;
            return {
              enrollment: enr,
              workspace: {
                ...localWs,
                unlocked,
                progress,
                completedCount,
                percent,
              },
            };
          })
        );
        if (!cancelled) setApiWorkspaces(items.filter((i) => i.workspace.unlocked));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick]);

  const enrollments = enrollmentsService.listStudentEnrollments(user.id);
  const unlockedWorkspaces = isApiSession
    ? apiWorkspaces
    : enrollments
        .map((enr) => ({
          enrollment: enr,
          workspace: campusService.getCourseWorkspace(user.id, enr.courseSlug),
        }))
        .filter((item) => item.workspace.unlocked);

  return (
    <PortalLayout
      title="Smart Campus"
      subtitle="Access recorded lessons, study materials, assignments, quizzes, schedules, and certificates for your active courses."
      navItems={CAMPUS_NAV_ITEMS}
      showCurrency={false}
    >
      {unlockedWorkspaces.length === 0 ? (
        <section className="sp-card-box">
          <span className="sp-badge-pill">Classroom Access Locked</span>
          <h2 className="sp-h2">No unlocked courses yet</h2>
          <p style={{ color: 'var(--sp-muted)', lineHeight: 1.6 }}>
            Smart Campus learning access requires both an approved admission application and a
            completed course enrollment.
          </p>
          <div className="sp-btn-row">
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--primary">
              Check Application Status
            </Link>
            <Link to="/student/apply" className="sp-p-btn sp-p-btn--outline">
              Apply for a Programme
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="sp-grid-2" style={{ marginBottom: '26px' }}>
            {unlockedWorkspaces.map(({ enrollment, workspace }) => (
              <article key={enrollment.id} className="sp-card-box">
                <span className="sp-status-pill sp-status-pill--active">Enrolled · {enrollment.enrollmentNumber}</span>
                <h2 className="sp-h2" style={{ marginTop: '10px', fontSize: '22px' }}>
                  {workspace.course?.title}
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginBottom: '12px' }}>
                  {workspace.course?.university} · {workspace.completedCount} of {workspace.totalChapters}{' '}
                  chapters completed
                </p>
                <div className="sp-progress-bar">
                  <span style={{ width: `${workspace.percent}%` }} />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '6px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                  }}
                >
                  <span>Learning Progress</span>
                  <span>{workspace.percent}%</span>
                </div>
                <div className="sp-btn-row">
                  <Link
                    to={`/campus/course/${enrollment.courseSlug}`}
                    className="sp-p-btn sp-p-btn--primary"
                  >
                    Open Classroom →
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <section className="sp-card-box">
            <h2 className="sp-h3">Upcoming Learning Calendar</h2>
            <div className="sp-grid-2" style={{ marginTop: '12px' }}>
              {unlockedWorkspaces.flatMap(({ workspace }) =>
                (workspace.content?.calendar || []).map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '14px',
                      border: '1px solid var(--sp-border)',
                      background: 'var(--sp-bg)',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-accent)' }}>
                      {ev.date} · {ev.time} · {ev.mode}
                    </div>
                    <div style={{ fontWeight: 700, marginTop: '4px' }}>{ev.title}</div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </PortalLayout>
  );
}

/* ---------- 2. Course Classroom Workspace (Access-Gated, Zero Fees) ---------- */
export function CourseClassroomPage() {
  const { courseId } = useParams();
  const { user, isApiSession, tick, refresh } = usePlatform();
  const localWorkspace = campusService.getCourseWorkspace(user.id, courseId);
  const [apiState, setApiState] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) return undefined;
    fetchCampusProgressApi(courseId)
      .then((res) => {
        if (!cancelled) setApiState(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isApiSession, courseId, user.id, tick]);

  const workspace = (() => {
    if (!isApiSession) return localWorkspace;
    const progress = apiState?.progress || {
      completedChapterIds: [],
      assignmentSubmissions: [],
      quizAttempts: [],
    };
    const completedCount = progress.completedChapterIds.length;
    const percent = localWorkspace.totalChapters
      ? Math.round((completedCount / localWorkspace.totalChapters) * 100)
      : 0;
    return {
      ...localWorkspace,
      unlocked: Boolean(apiState?.unlocked),
      progress,
      completedCount,
      percent,
    };
  })();

  const [tab, setTab] = useState('modules');
  const [activeVideo, setActiveVideo] = useState(null);
  const [asgText, setAsgText] = useState('');
  const [asgFile, setAsgFile] = useState('');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  if (!workspace.course) {
    return (
      <PortalLayout title="Course Not Found" navItems={CAMPUS_NAV_ITEMS} showCurrency={false}>
        <div className="sp-card-box">
          <p>The requested Smart Campus course does not exist.</p>
          <Link to="/campus" className="sp-p-btn sp-p-btn--primary">
            Back to Smart Campus
          </Link>
        </div>
      </PortalLayout>
    );
  }

  if (!workspace.unlocked) {
    return (
      <PortalLayout
        title="Classroom Locked"
        subtitle={workspace.course.title}
        navItems={CAMPUS_NAV_ITEMS}
        showCurrency={false}
      >
        <section className="sp-card-box">
          <span className="sp-status-pill sp-status-pill--rejected">Access Restricted</span>
          <h2 className="sp-h2" style={{ marginTop: '10px' }}>
            Complete admission &amp; enrollment to unlock this classroom
          </h2>
          <p style={{ color: 'var(--sp-muted)', lineHeight: 1.6 }}>
            Only students with an approved admission application, confirmed payment status, and an
            active enrollment may view modules, lessons, and assessments for{' '}
            <strong>{workspace.course.title}</strong>.
          </p>
          <div className="sp-btn-row">
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--primary">
              Go to Applications
            </Link>
            <Link to="/campus" className="sp-p-btn sp-p-btn--outline">
              My Unlocked Courses
            </Link>
          </div>
        </section>
      </PortalLayout>
    );
  }

  const { course, content, progress, percent, totalChapters, completedCount } = workspace;

  const handleToggleChapter = async (chapterId) => {
    if (isApiSession) {
      await toggleCampusChapterApi(course.slug, chapterId);
    } else {
      campusService.toggleChapterComplete(user.id, course.slug, chapterId);
    }
    refresh();
  };

  const handleSubmitAssignment = async (event, assignmentId) => {
    event.preventDefault();
    if (!asgText.trim()) return;
    const fileName =
      asgFile.trim() || `${user.fullName.toLowerCase().replace(/\s+/g, '-')}-response.txt`;
    if (isApiSession) {
      await submitCampusAssignmentApi({
        courseSlug: course.slug,
        assignmentId,
        responseText: asgText.trim(),
        fileName,
      });
    } else {
      campusService.submitAssignment({
        studentId: user.id,
        studentName: user.fullName,
        courseSlug: course.slug,
        assignmentId,
        responseText: asgText.trim(),
        fileName,
      });
    }
    setAsgText('');
    setAsgFile('');
    refresh();
    setFeedbackBanner('Assignment submitted for faculty evaluation.');
  };

  const handleQuizSubmit = async (event, quizId) => {
    event.preventDefault();
    const quiz = content?.quizzes?.find((q) => q.id === quizId);
    if (!quiz) return;
    if (isApiSession) {
      let correct = 0;
      quiz.questions.forEach((q, idx) => {
        if (Number(quizAnswers[idx]) === q.correctIndex) correct += 1;
      });
      const scorePercent = Math.round((correct / quiz.questions.length) * 100);
      const res = await submitCampusQuizApi(course.slug, {
        quizId,
        quizTitle: quiz.title,
        correct,
        total: quiz.questions.length,
        scorePercent,
        passed: scorePercent >= 60,
      });
      setQuizResult(res?.attempt || null);
    } else {
      const attempt = campusService.submitQuizAttempt({
        studentId: user.id,
        courseSlug: course.slug,
        quizId,
        answers: quizAnswers,
      });
      setQuizResult(attempt);
    }
    refresh();
  };

  return (
    <PortalLayout
      title={course.title}
      subtitle={`${course.university} · Progress ${percent}% (${completedCount}/${totalChapters} chapters)`}
      navItems={CAMPUS_NAV_ITEMS}
      showCurrency={false}
    >
      <div className="sp-card-box" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', fontWeight: 700, marginBottom: '8px' }}>
          <span>Course Completion</span>
          <span>{percent}%</span>
        </div>
        <div className="sp-progress-bar">
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="sp-tabs">
        {[
          ['modules', 'Modules & Videos'],
          ['assignments', 'Assignments'],
          ['quizzes', 'Quizzes & Results'],
          ['announcements', 'Announcements & Calendar'],
          ['certificate', 'Certificate'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`sp-tab-btn${tab === id ? ' is-active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {feedbackBanner && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {feedbackBanner}
        </div>
      )}

      {tab === 'modules' && (
        <div style={{ display: 'grid', gap: '18px' }}>
          {activeVideo && (
            <section className="sp-card-box" style={{ background: '#100E26', color: '#FFFFFF' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="sp-badge-pill">Recorded Video Lesson · {activeVideo.duration}</span>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => setActiveVideo(null)}
                >
                  Close Player
                </button>
              </div>
              <h2 className="sp-h2" style={{ color: '#FFFFFF', marginTop: '8px' }}>
                {activeVideo.videoTitle}
              </h2>
              <p style={{ color: '#D5D2EE', fontSize: '14px' }}>{activeVideo.videoSummary}</p>
            </section>
          )}

          {(content?.modules || []).map((mod) => (
            <section key={mod.id} className="sp-card-box">
              <h2 className="sp-h3" style={{ marginBottom: '12px' }}>
                {mod.title}
              </h2>
              <div style={{ display: 'grid', gap: '10px' }}>
                {(mod.chapters || []).map((ch) => {
                  const done = progress.completedChapterIds.includes(ch.id);
                  return (
                    <div
                      key={ch.id}
                      style={{
                        padding: '14px',
                        borderRadius: '14px',
                        border: '1px solid var(--sp-border)',
                        background: done ? 'var(--sp-ok-bg)' : 'var(--sp-bg)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{ch.title}</div>
                        <div style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                          {ch.duration} · {ch.materialTitle}
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => setActiveVideo(ch)}
                        >
                          ▶ Watch Lesson
                        </button>
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() =>
                            downloadSampleMaterial(ch.materialTitle, ch.materialSummary)
                          }
                        >
                          Download Material
                        </button>
                        <button
                          type="button"
                          className={`sp-p-btn sp-p-btn--sm ${
                            done ? 'sp-p-btn--outline' : 'sp-p-btn--primary'
                          }`}
                          onClick={() => handleToggleChapter(ch.id)}
                        >
                          {done ? 'Completed ✓' : 'Mark Complete'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {tab === 'assignments' && (
        <div style={{ display: 'grid', gap: '18px' }}>
          {(content?.assignments || []).map((asg) => (
            <section key={asg.id} className="sp-card-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="sp-h3">{asg.title}</h2>
                <span className="sp-badge-pill">
                  Due {asg.dueDate} · {asg.maxMarks} marks
                </span>
              </div>
              <p style={{ color: 'var(--sp-muted)', fontSize: '14px', margin: '8px 0 16px' }}>
                {asg.instructions}
              </p>

              <form
                onSubmit={(e) => handleSubmitAssignment(e, asg.id)}
                style={{ display: 'grid', gap: '12px' }}
              >
                <div className="sp-field">
                  <label htmlFor={`asg-text-${asg.id}`}>Your Response</label>
                  <textarea
                    id={`asg-text-${asg.id}`}
                    rows={3}
                    placeholder="Write your assignment summary or solution..."
                    value={asgText}
                    onChange={(e) => setAsgText(e.target.value)}
                  />
                </div>
                <div className="sp-field">
                  <label htmlFor={`asg-file-${asg.id}`}>Attachment Name (Optional Demo)</label>
                  <input
                    id={`asg-file-${asg.id}`}
                    placeholder="e.g. case-analysis.pdf"
                    value={asgFile}
                    onChange={(e) => setAsgFile(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                    Submit Assignment
                  </button>
                </div>
              </form>
            </section>
          ))}

          <section className="sp-card-box">
            <h3 className="sp-h3">Your Submissions &amp; Grades</h3>
            {progress.assignmentSubmissions.length === 0 ? (
              <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>No submissions yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '10px', marginTop: '10px' }}>
                {progress.assignmentSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid var(--sp-border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{sub.fileName}</strong>
                      <span className={`sp-status-pill sp-status-pill--${sub.status}`}>
                        {sub.score !== null ? `Graded: ${sub.score}/100` : 'Submitted'}
                      </span>
                    </div>
                    <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: '6px' }}>
                      {sub.responseText}
                    </p>
                    {sub.feedback && (
                      <p style={{ fontSize: '13px', fontWeight: 600, marginTop: '6px' }}>
                        Faculty Feedback: {sub.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'quizzes' && (
        <div style={{ display: 'grid', gap: '18px' }}>
          {quizResult && (
            <div
              className={`sp-notice-banner ${
                quizResult.passed ? 'sp-notice-banner--ok' : 'sp-notice-banner--err'
              }`}
              role="status"
            >
              Quiz Score: <strong>{quizResult.scorePercent}%</strong> ({quizResult.correct}/
              {quizResult.total} correct) — {quizResult.passed ? 'Passed!' : 'Needs Review'}
            </div>
          )}

          {(content?.quizzes || []).map((quiz) => (
            <section key={quiz.id} className="sp-card-box">
              <h2 className="sp-h3">{quiz.title}</h2>
              <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginBottom: '16px' }}>
                Duration: {quiz.durationMins} mins · Passing threshold: 60%
              </p>

              <form
                onSubmit={(e) => handleQuizSubmit(e, quiz.id)}
                style={{ display: 'grid', gap: '16px' }}
              >
                {quiz.questions.map((q, qIdx) => (
                  <div key={q.id}>
                    <div style={{ fontWeight: 700, marginBottom: '8px' }}>
                      {qIdx + 1}. {q.prompt}
                    </div>
                    <div style={{ display: 'grid', gap: '6px' }}>
                      {q.options.map((opt, oIdx) => (
                        <label
                          key={opt}
                          style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
                        >
                          <input
                            type="radio"
                            name={`quiz-${quiz.id}-q-${qIdx}`}
                            style={{ width: 'auto' }}
                            checked={Number(quizAnswers[qIdx]) === oIdx}
                            onChange={() =>
                              setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                            }
                          />
                          <span style={{ fontSize: '14px' }}>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <div>
                  <button type="submit" className="sp-p-btn sp-p-btn--primary">
                    Submit Quiz &amp; View Score
                  </button>
                </div>
              </form>
            </section>
          ))}

          {progress.quizAttempts.length > 0 && (
            <section className="sp-card-box">
              <h3 className="sp-h3">Past Assessment Attempts</h3>
              {progress.quizAttempts.map((att) => (
                <div
                  key={att.id}
                  style={{
                    padding: '10px 0',
                    borderBottom: '1px solid var(--sp-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{att.quizTitle}</span>
                  <strong>
                    {att.scorePercent}% ({att.correct}/{att.total})
                  </strong>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {tab === 'announcements' && (
        <div className="sp-grid-2">
          <section className="sp-card-box">
            <h2 className="sp-h3">Course Announcements</h2>
            <div style={{ display: 'grid', gap: '12px', marginTop: '12px' }}>
              {(content?.announcements || []).map((ann) => (
                <article
                  key={ann.id}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    background: 'var(--sp-bg)',
                    border: '1px solid var(--sp-border)',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{ann.title}</div>
                  <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: '4px' }}>
                    {ann.body}
                  </p>
                  <div style={{ fontSize: '12px', color: 'var(--sp-muted)', marginTop: '6px' }}>
                    {ann.author} · {ann.createdAt}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="sp-card-box">
            <h2 className="sp-h3">Class Schedule</h2>
            <div style={{ display: 'grid', gap: '12px', marginTop: '12px' }}>
              {(content?.calendar || []).map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    border: '1px solid var(--sp-border)',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-accent)' }}>
                    {ev.date} · {ev.time}
                  </div>
                  <div style={{ fontWeight: 700, marginTop: '4px' }}>{ev.title}</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>{ev.mode}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'certificate' && (
        <section className="sp-card-box">
          <span className="sp-badge-pill">Completion Certificate</span>
          {percent >= 100 ? (
            <div>
              <h2 className="sp-h2">Certificate Unlocked</h2>
              <p style={{ color: 'var(--sp-muted)' }}>
                Awarded to <strong>{user.fullName}</strong> for completing all chapters of{' '}
                <strong>{course.title}</strong> ({course.university}).
              </p>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                style={{ marginTop: '14px' }}
                onClick={() =>
                  downloadSampleMaterial(
                    `${course.title}-Certificate`,
                    `Recipient: ${user.fullName}\nProgramme: ${course.title}\nUniversity: ${course.university}\nSample Verification ID: SP-CERT-${course.id}94`
                  )
                }
              >
                Download Sample Certificate
              </button>
            </div>
          ) : (
            <div>
              <h2 className="sp-h2">In Progress ({percent}% completed)</h2>
              <p style={{ color: 'var(--sp-muted)' }}>
                Mark all {totalChapters} course chapters complete under Modules &amp; Videos to
                unlock your downloadable completion certificate.
              </p>
            </div>
          )}
        </section>
      )}
    </PortalLayout>
  );
}
