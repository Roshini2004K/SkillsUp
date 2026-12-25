import { useEffect, useState } from 'react';
import { fetchCoursesCatalog } from '../api/backendApi';
import { getCountryConfig } from './countryCurrencyService';
import { resolveCoursePricing } from './coursePricingService';
import { readPlatformDb, updatePlatformDb } from './platformStore';

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ==================== AUTHENTICATION SERVICE ==================== */
export const authService = {
  getCurrentUser() {
    const db = readPlatformDb();
    if (!db.sessionUserId) return null;
    return db.users.find((u) => u.id === db.sessionUserId) || null;
  },

  login() {
    throw new Error('Local demo login is disabled. Please sign in through the SkillsPath backend.');
  },

  registerStudent() {
    throw new Error('Local demo registration is disabled. Please register through the SkillsPath backend.');
  },

  logout() {
    updatePlatformDb((draft) => {
      draft.sessionUserId = null;
      return draft;
    });
  },

  requestPasswordResetDemo() {
    throw new Error('Password recovery requires an active SkillsPath backend connection.');
  },

  resetPasswordDemo() {
    throw new Error('Password recovery requires an active SkillsPath backend connection.');
  },
};

/* ==================== STUDENT SERVICE ==================== */
export const studentService = {
  getProfile(studentId) {
    const db = readPlatformDb();
    return db.users.find((u) => u.id === studentId) || null;
  },

  updateProfile(studentId, patch) {
    let saved = null;
    updatePlatformDb((draft) => {
      const user = draft.users.find((u) => u.id === studentId);
      if (!user) throw new Error('Student profile not found.');
      Object.assign(user, {
        fullName: patch.fullName ?? user.fullName,
        phone: patch.phone ?? user.phone,
        city: patch.city ?? user.city,
        countryCode: patch.countryCode ? getCountryConfig(patch.countryCode).code : user.countryCode,
        highestQualification: patch.highestQualification ?? user.highestQualification,
        institution: patch.institution ?? user.institution,
        graduationYear: patch.graduationYear ?? user.graduationYear,
        percentageOrGpa: patch.percentageOrGpa ?? user.percentageOrGpa,
        workExperienceYears: patch.workExperienceYears ?? user.workExperienceYears,
      });
      saved = { ...user };
      return draft;
    });
    return saved;
  },

  computeProfileCompletion(student) {
    if (!student) return { percent: 0, missing: [] };
    const checks = [
      ['Full Name', Boolean(student.fullName?.trim())],
      ['Country', Boolean(student.countryCode?.trim())],
      ['Phone Number', Boolean(student.phone?.trim())],
      ['City', Boolean(student.city?.trim())],
      ['Highest Qualification', Boolean(student.highestQualification?.trim())],
      ['Institution Name', Boolean(student.institution?.trim())],
      ['Graduation Year', Boolean(student.graduationYear?.trim())],
      ['Score / GPA', Boolean(student.percentageOrGpa?.trim())],
    ];
    const doneCount = checks.filter(([, ok]) => ok).length;
    return {
      percent: Math.round((doneCount / checks.length) * 100),
      missing: checks.filter(([, ok]) => !ok).map(([label]) => label),
    };
  },
};

/* ==================== COURSES SERVICE ==================== */
let publishedCatalogCache = null;
let publishedTaxonomyCache = null;
let publishedCatalogPromise = null;
let publishedCatalogError = '';
const catalogListeners = new Set();
const COURSES_SYNC_KEY = 'skillspath:courses-updated';

function notifyCatalogListeners(courses) {
  catalogListeners.forEach((listener) => {
    try {
      listener(courses);
    } catch {
      // Ignore subscriber errors
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === COURSES_SYNC_KEY) {
      publishedCatalogCache = null;
      publishedTaxonomyCache = null;
      coursesService.loadPublishedCourses(true).catch(() => {});
    }
  });
}

const PROGRAMME_LEVEL_ORDER = ['UG', 'PG', 'Diploma', 'Certificate', 'Doctoral', 'Integrated'];
const LEARNING_MODE_ORDER = ['Online', 'Regular', 'Distance', 'Hybrid'];

const LOCAL_TAXONOMY_FALLBACK = {
  'executive-mba-business-administration': ['PG', 'Management', 'MBA', 'Business Administration'],
  'mba-digital-finance-fintech': ['PG', 'Commerce', 'MBA', 'Digital Finance & Fintech'],
  'pg-diploma-data-analytics': ['PG', 'Science', 'PG Diploma', 'Data Analytics'],
  'mba-business-analytics-ai': ['PG', 'Management', 'MBA', 'Business Analytics & AI'],
  'mba-marketing-brand-strategy': ['PG', 'Management', 'MBA', 'Marketing & Brand Strategy'],
  'mba-human-resource-management': ['PG', 'Management', 'MBA', 'Human Resource Management'],
  'pg-diploma-financial-management': ['PG', 'Commerce', 'PG Diploma', 'Financial Management'],
  'pg-diploma-digital-marketing': ['PG', 'Management', 'PG Diploma', 'Digital Marketing'],
  'mba-information-technology-management': ['PG', 'Engineering', 'MBA', 'Information Technology Management'],
  'pg-diploma-cloud-devops': ['PG', 'Engineering', 'PG Diploma', 'Cloud & DevOps'],
  'bba-global-business-operations': ['UG', 'Management', 'BBA', 'Global Business Operations'],
  'certificate-strategic-project-leadership': ['Certificate', 'Management', 'Certificate', 'Strategic Project Leadership'],
  'bsc-computer-science-cloud-systems': ['UG', 'Science', 'BSc', 'Computer Science & Cloud Systems'],
  'short-course-full-stack-web-engineering': ['Certificate', 'Engineering', 'Short Course', 'Full-Stack Web Engineering'],
  'msc-artificial-intelligence-machine-learning': ['PG', 'Science', 'MSc', 'Artificial Intelligence & Machine Learning'],
  'certificate-applied-generative-ai': ['Certificate', 'Science', 'Certificate', 'Applied Generative AI'],
  'bcom-corporate-accounting-auditing': ['UG', 'Commerce', 'BCom', 'Corporate Accounting & Auditing'],
  'pg-diploma-investment-risk-analysis': ['PG', 'Commerce', 'PG Diploma', 'Investment & Risk Analysis'],
  'ba-digital-media-strategic-communication': ['UG', 'Arts', 'BA', 'Digital Media & Strategic Communication'],
  'short-course-performance-marketing-analytics': ['Certificate', 'Management', 'Short Course', 'Performance Marketing & Growth Analytics'],
  'diploma-ux-ui-product-design': ['Diploma', 'Design', 'Diploma', 'UX/UI & Digital Product Design'],
  'certificate-visual-brand-motion-design': ['Certificate', 'Design', 'Certificate', 'Visual Brand & Motion Design'],
  'btech-industrial-automation-iot': ['UG', 'Engineering', 'BTech', 'Industrial Automation & IoT'],
  'msc-renewable-energy-systems-engineering': ['PG', 'Engineering', 'MSc', 'Renewable Energy Systems Engineering'],
  'bsc-healthcare-management-informatics': ['UG', 'Medical', 'BSc', 'Healthcare Management & Clinical Informatics'],
  'pg-diploma-public-health-epidemiology': ['PG', 'Medical', 'PG Diploma', 'Public Health & Epidemiology'],
  'med-digital-pedagogy-curriculum-design': ['PG', 'Arts', 'MEd', 'Digital Pedagogy & Curriculum Design'],
  'certificate-instructional-design-edtech': ['Certificate', 'Arts', 'Certificate', 'Instructional Design & EdTech'],
  'llm-corporate-technology-governance': ['PG', 'Law', 'LLM', 'Corporate & Technology Law'],
  'diploma-compliance-regulatory-affairs': ['Diploma', 'Law', 'Diploma', 'Corporate Compliance & Regulatory Affairs'],
  'bdes-interaction-digital-product-design': ['UG', 'Design', 'BDes', 'Interaction & Digital Product Design'],
  'mdes-human-centred-experience-design': ['PG', 'Design', 'MDes', 'Human-Centred Experience Design'],
  'llb-business-regulatory-law': ['UG', 'Law', 'LLB', 'Business & Regulatory Law'],
  'certificate-data-privacy-cyber-law': ['Certificate', 'Law', 'Certificate', 'Data Privacy & Cyber Law'],
  'bed-educational-technology-learning-design': ['UG', 'Arts', 'BEd', 'Learning Design & EdTech'],
  'certificate-clinical-data-health-analytics': ['Certificate', 'Medical', 'Certificate', 'Clinical Data & Health Analytics'],
  'certificate-financial-modelling-corporate-treasury': ['Certificate', 'Commerce', 'Certificate', 'Financial Modelling & Treasury'],
};

export function enrichCourseTaxonomy(course) {
  if (!course) return course;
  const fallback = LOCAL_TAXONOMY_FALLBACK[course.slug];
  const programmeLevel = course.programmeLevel || (fallback ? fallback[0] : '') || (
    /bachelor/i.test(course.level || '') ? 'UG'
      : /master|mba|pg diploma/i.test(course.level || '') ? 'PG'
        : /diploma/i.test(course.level || '') ? 'Diploma'
          : /certificate|short/i.test(course.level || '') ? 'Certificate'
            : ''
  );
  const academicStream = course.academicStream || (fallback ? fallback[1] : '') || course.field || '';
  const programme = course.programme || (fallback ? fallback[2] : '') || course.degree || course.level || '';
  const specialization = course.specialization || (fallback ? fallback[3] : '') || course.field || '';
  const learningModes = Array.isArray(course.learningModes) && course.learningModes.length > 0
    ? course.learningModes
    : (course.hybrid ? ['Online', 'Hybrid'] : ['Online']);

  return {
    ...course,
    programmeLevel,
    academicStream,
    programme,
    specialization,
    learningModes,
  };
}

function mergePublishedCourses(apiCourses, localCourses) {
  const bySlug = new Map((localCourses || []).map((c) => [c.slug, c]));
  return (apiCourses || []).map((remote) => {
    const local = bySlug.get(remote.slug) || {};
    return enrichCourseTaxonomy({
      ...local,
      ...remote,
      id: remote.id,
      dbId: remote.id,
      fee: Number(remote.feeInr ?? local.fee ?? 0),
      months: Number(remote.months ?? local.months ?? 12),
      degree: remote.degree || remote.level || local.degree,
      isSampleRecord: Boolean(remote.isSampleRecord),
    });
  });
}

export const coursesService = {
  listCourses() {
    if (Array.isArray(publishedCatalogCache)) {
      return publishedCatalogCache;
    }
    return [];
  },

  invalidatePublishedCache(broadcast = true) {
    publishedCatalogCache = null;
    publishedTaxonomyCache = null;
    publishedCatalogError = '';
    if (broadcast && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(COURSES_SYNC_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }
    }
    return this.loadPublishedCourses(true);
  },

  async loadPublishedCourses(force = false) {
    if (!force && Array.isArray(publishedCatalogCache)) {
      return publishedCatalogCache;
    }
    if (!force && publishedCatalogPromise) {
      return publishedCatalogPromise;
    }

    publishedCatalogPromise = fetchCoursesCatalog()
      .then((res) => {
        if (res?.ok && Array.isArray(res.courses)) {
          const db = readPlatformDb();
          publishedCatalogCache = mergePublishedCourses(res.courses, db.courses);
          publishedTaxonomyCache = res.taxonomy || null;
          publishedCatalogError = '';
          notifyCatalogListeners(publishedCatalogCache);
          return publishedCatalogCache;
        }
        publishedCatalogError = res?.message || 'Unable to load programmes from database.';
        return Array.isArray(publishedCatalogCache) ? publishedCatalogCache : [];
      })
      .catch((err) => {
        publishedCatalogError = err?.message || 'Unable to load programmes from database.';
        return Array.isArray(publishedCatalogCache) ? publishedCatalogCache : [];
      })
      .finally(() => {
        publishedCatalogPromise = null;
      });

    return publishedCatalogPromise;
  },

  subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    catalogListeners.add(listener);
    return () => {
      catalogListeners.delete(listener);
    };
  },

  getFilterMetadata(sourceCourses = null) {
    const list = (Array.isArray(sourceCourses) ? sourceCourses : this.listCourses()).map(
      enrichCourseTaxonomy
    );
    const fields = [...new Set(list.map((c) => c.field).filter(Boolean))];
    const qualifications = [...new Set(list.map((c) => c.degree || c.level).filter(Boolean))];
    const levels = [...new Set(list.map((c) => c.level).filter(Boolean))];
    const universities = [...new Set(list.map((c) => c.university).filter(Boolean))].sort();
    const durations = [...new Set(list.map((c) => Number(c.months)).filter((n) => n > 0))].sort(
      (a, b) => a - b
    );
    const hasHybrid = list.some((c) => Boolean(c.hybrid) || (c.learningModes || []).includes('Hybrid'));

    const rawLevels = new Set(list.map((c) => c.programmeLevel).filter(Boolean));
    const programmeLevels = [
      ...PROGRAMME_LEVEL_ORDER.filter((lvl) => rawLevels.has(lvl)),
      ...[...rawLevels].filter((lvl) => !PROGRAMME_LEVEL_ORDER.includes(lvl)).sort(),
    ];
    const academicStreams = [...new Set(list.map((c) => c.academicStream).filter(Boolean))].sort();
    const programmes = [...new Set(list.map((c) => c.programme).filter(Boolean))].sort();
    const specializations = [...new Set(list.map((c) => c.specialization).filter(Boolean))].sort();
    const rawModes = new Set(list.flatMap((c) => c.learningModes || []));
    const learningModes = LEARNING_MODE_ORDER.filter((m) => rawModes.has(m));

    return {
      fields,
      qualifications,
      levels,
      universities,
      durations,
      hasHybrid,
      programmeLevels,
      academicStreams,
      programmes,
      specializations,
      learningModes,
    };
  },

  getCourseBySlugOrId(param) {
    const courses = this.listCourses();
    if (!param) return null;
    const raw = String(param).trim().toLowerCase();
    return (
      courses.find(
        (c) =>
          String(c.slug || '').toLowerCase() === raw ||
          String(c.id) === raw ||
          (c.dbId !== undefined && String(c.dbId) === raw)
      ) || null
    );
  },

  getCoursePriceForCountry(course, countryCode) {
    const db = readPlatformDb();
    return resolveCoursePricing(course, countryCode, db.pricingOverrides);
  },
};

export function usePublishedCourses() {
  const [courses, setCourses] = useState(() => coursesService.listCourses());
  const [loading, setLoading] = useState(() => !Array.isArray(publishedCatalogCache));
  const [error, setError] = useState(() => publishedCatalogError);

  useEffect(() => {
    let active = true;
    const unsubscribe = coursesService.subscribe((next) => {
      if (active) {
        setCourses(next);
        setLoading(false);
        setError('');
      }
    });

    fetchCoursesCatalog()
      .then((res) => {
        if (!active) return;
        if (res?.ok && Array.isArray(res.courses)) {
          const db = readPlatformDb();
          publishedCatalogCache = mergePublishedCourses(res.courses, db.courses);
          publishedTaxonomyCache = res.taxonomy || null;
          publishedCatalogError = '';
          notifyCatalogListeners(publishedCatalogCache);
          setCourses(publishedCatalogCache);
          setError('');
        } else {
          const msg = res?.message || 'Unable to load programmes from database.';
          publishedCatalogError = msg;
          setError(msg);
        }
      })
      .catch((err) => {
        if (active) {
          const msg = err?.message || 'Unable to load programmes from database.';
          publishedCatalogError = msg;
          setError(msg);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return {
    courses,
    taxonomy: publishedTaxonomyCache,
    metadata: coursesService.getFilterMetadata(courses),
    loading,
    error,
    refresh: () => coursesService.invalidatePublishedCache(false),
  };
}

/* ==================== ADMISSIONS & DOCUMENTS SERVICE ==================== */
export const admissionsService = {
  listStudentApplications(studentId) {
    const db = readPlatformDb();
    return db.applications
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  },

  getApplicationById(applicationId) {
    const db = readPlatformDb();
    return db.applications.find((a) => a.id === applicationId) || null;
  },

  getDraftForStudent(studentId, draftId) {
    if (!draftId) return null;
    const db = readPlatformDb();
    return (
      db.applications.find(
        (a) => a.id === draftId && a.studentId === studentId && a.status === 'draft'
      ) || null
    );
  },

  saveDraftApplication({
    draftId,
    studentId,
    courseSlug,
    currentStep = 1,
    personal,
    academic,
    contact,
    documents,
    declarationAccepted = false,
  }) {
    const db = readPlatformDb();
    const course = db.courses.find((c) => c.slug === courseSlug) || db.courses[0];
    if (!course) throw new Error('Selected programme not found.');
    const now = new Date().toISOString();
    let savedRecord = null;

    updatePlatformDb((draft) => {
      const existing = draftId
        ? draft.applications.find(
            (a) => a.id === draftId && a.studentId === studentId && a.status === 'draft'
          )
        : null;

      if (existing) {
        Object.assign(existing, {
          courseSlug: course.slug,
          courseTitle: course.title,
          currentStep,
          declarationAccepted: Boolean(declarationAccepted),
          personal,
          academic,
          contact,
          documents: documents || [],
          updatedAt: now,
          reviewNote: `Draft saved at Step ${currentStep}. Resume to finish submission.`,
        });
        savedRecord = { ...existing };
      } else {
        savedRecord = {
          id: uid('app'),
          referenceId: `SP-APP-${String(Math.floor(100000 + Math.random() * 899999))}`,
          studentId,
          courseSlug: course.slug,
          courseTitle: course.title,
          status: 'draft',
          currentStep,
          declarationAccepted: Boolean(declarationAccepted),
          reviewNote: `Draft saved at Step ${currentStep}. Resume to finish submission.`,
          submittedAt: now,
          updatedAt: now,
          personal,
          academic,
          contact,
          documents: documents || [],
          reviewHistory: [
            {
              status: 'draft',
              label: 'Draft Saved',
              note: `Saved application progress at Step ${currentStep}.`,
              actor: 'Applicant',
              timestamp: now,
            },
          ],
        };
        draft.applications.unshift(savedRecord);
      }
      return draft;
    });

    return savedRecord;
  },

  submitApplication({
    draftId,
    studentId,
    courseSlug,
    personal,
    academic,
    contact,
    documents,
    declarationAccepted = true,
  }) {
    if (!declarationAccepted) {
      throw new Error('Please confirm the applicant declaration before submitting.');
    }
    const db = readPlatformDb();
    const course = db.courses.find((c) => c.slug === courseSlug);
    if (!course) throw new Error('Selected programme not found.');

    const existingActive = db.applications.find(
      (a) =>
        a.id !== draftId &&
        a.studentId === studentId &&
        a.courseSlug === courseSlug &&
        ['submitted', 'under_review', 'approved', 'payment_pending', 'more_info_required', 'enrolled'].includes(
          a.status
        )
    );
    if (existingActive) {
      throw new Error(
        `You already have an active application (${existingActive.referenceId}) for this programme.`
      );
    }

    const now = new Date().toISOString();
    let appRecord = null;

    updatePlatformDb((draft) => {
      const existingDraft = draftId
        ? draft.applications.find(
            (a) => a.id === draftId && a.studentId === studentId && a.status === 'draft'
          )
        : null;

      if (existingDraft) {
        Object.assign(existingDraft, {
          courseSlug: course.slug,
          courseTitle: course.title,
          status: 'submitted',
          currentStep: 6,
          declarationAccepted: true,
          reviewNote: 'Application submitted. Pending admissions document review.',
          submittedAt: now,
          updatedAt: now,
          personal,
          academic,
          contact,
          documents: documents || [],
          reviewHistory: [
            ...(existingDraft.reviewHistory || []),
            {
              status: 'submitted',
              label: 'Submitted',
              note: 'Application finalized and submitted with declaration.',
              actor: 'Applicant',
              timestamp: now,
            },
          ],
        });
        appRecord = { ...existingDraft };
      } else {
        appRecord = {
          id: uid('app'),
          referenceId: `SP-APP-${String(Math.floor(100000 + Math.random() * 899999))}`,
          studentId,
          courseSlug: course.slug,
          courseTitle: course.title,
          status: 'submitted',
          currentStep: 6,
          declarationAccepted: true,
          reviewNote: 'Application received. Pending admissions committee document review.',
          submittedAt: now,
          updatedAt: now,
          personal,
          academic,
          contact,
          documents: documents || [],
          reviewHistory: [
            {
              status: 'submitted',
              label: 'Submitted',
              note: 'Application submitted with supporting qualification documents.',
              actor: 'Applicant',
              timestamp: now,
            },
          ],
        };
        draft.applications.unshift(appRecord);
      }

      // Sync student profile country, address & academic details conveniently
      const user = draft.users.find((u) => u.id === studentId);
      if (user) {
        user.countryCode = getCountryConfig(contact.countryCode || user.countryCode).code;
        user.phone = contact.phone || user.phone;
        user.city = contact.city || user.city;
        user.highestQualification = academic.highestQualification || user.highestQualification;
        user.institution = academic.institution || user.institution;
        user.graduationYear = academic.graduationYear || user.graduationYear;
        user.percentageOrGpa = academic.score || user.percentageOrGpa;
      }
      draft.notifications.unshift({
        id: uid('notif'),
        recipientId: studentId,
        title: `Application Submitted: ${course.title}`,
        message: `Reference ${appRecord.referenceId} is now in review queue.`,
        read: false,
        createdAt: now,
      });
      return draft;
    });

    return appRecord;
  },

  resubmitDocuments(applicationId, newDocuments, studentNote = '') {
    let updated = null;
    const now = new Date().toISOString();
    updatePlatformDb((draft) => {
      const app = draft.applications.find((a) => a.id === applicationId);
      if (!app) throw new Error('Application not found.');
      app.documents = newDocuments;
      app.status = 'under_review';
      app.reviewNote = studentNote
        ? `Updated documents uploaded (${studentNote}). Back under review.`
        : 'Updated documents uploaded by applicant. Back under review.';
      app.updatedAt = now;
      app.reviewHistory = [
        ...(app.reviewHistory || []),
        {
          status: 'under_review',
          label: 'Under Review',
          note: app.reviewNote,
          actor: 'Applicant',
          timestamp: now,
        },
      ];
      updated = { ...app };
      return draft;
    });
    return updated;
  },

  reviewApplication() {
    throw new Error('Client-side application review is disabled. Admissions decisions must be recorded on the backend.');
  },

  verifyDocument(applicationId, docId, verifiedStatus) {
    updatePlatformDb((draft) => {
      const app = draft.applications.find((a) => a.id === applicationId);
      const doc = app?.documents?.find((d) => d.id === docId);
      if (doc) doc.verifiedStatus = verifiedStatus;
      return draft;
    });
  },
};

export const documentsService = {
  buildSampleDocument(type, file) {
    const fileName = file?.name || `${type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-sample.pdf`;
    const sizeKb = file?.size ? `${Math.max(12, Math.round(file.size / 1024))} KB` : '240 KB';
    return {
      id: uid('doc'),
      type,
      fileName,
      fileSize: sizeKb,
      verifiedStatus: 'pending',
      previewText: `Sample uploaded ${type} (${fileName}, ${sizeKb}) prepared for admissions verification preview.`,
    };
  },
};

/* ==================== PAYMENTS & ENROLLMENTS SERVICE ==================== */
export const paymentsService = {
  listStudentPayments(studentId) {
    const db = readPlatformDb();
    return db.payments
      .filter((p) => p.studentId === studentId)
      .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt));
  },

  getPaymentForApplication(applicationId) {
    const db = readPlatformDb();
    return (
      db.payments.find((p) => p.applicationId === applicationId && p.status === 'succeeded') ||
      null
    );
  },

  getSummaryForApplication(applicationId) {
    const db = readPlatformDb();
    const app = db.applications.find((a) => a.id === applicationId);
    if (!app) return null;
    const student = db.users.find((u) => u.id === app.studentId);
    const course = db.courses.find((c) => c.slug === app.courseSlug);
    if (!student || !course) return null;
    const pricing = resolveCoursePricing(course, student.countryCode, db.pricingOverrides);
    const completedPayment =
      db.payments.find((p) => p.applicationId === applicationId && p.status === 'succeeded') || null;
    const enrollment =
      db.enrollments.find((e) => e.applicationId === applicationId && e.status === 'active') || null;

    return {
      application: app,
      student,
      course,
      pricing,
      completedPayment,
      enrollment,
    };
  },

  processDemoPayment() {
    throw new Error('Client-side demo payment execution is disabled. Payments must be initiated and verified on the backend.');
  },
};

export const enrollmentsService = {
  listStudentEnrollments(studentId) {
    const db = readPlatformDb();
    return db.enrollments.filter((e) => e.studentId === studentId);
  },

  isCourseUnlockedForStudent(studentId, courseSlug) {
    const db = readPlatformDb();
    const enrollment = db.enrollments.find(
      (e) => e.studentId === studentId && e.courseSlug === courseSlug
    );
    if (!enrollment) return false;
    if (enrollment.campusAccessOverride === false) return false;
    if (enrollment.campusAccessOverride === true) return true;

    const app = db.applications.find((a) => a.id === enrollment.applicationId);
    const pay = db.payments.find((p) => p.id === enrollment.paymentId);
    return (
      enrollment.status === 'active' &&
      ['approved', 'enrolled'].includes(app?.status) &&
      pay?.status === 'succeeded'
    );
  },
};

/* ==================== SMART CAMPUS SERVICE ==================== */
export const campusService = {
  getCourseWorkspace(studentId, courseSlug) {
    const db = readPlatformDb();
    const course = db.courses.find((c) => c.slug === courseSlug);
    const unlocked = enrollmentsService.isCourseUnlockedForStudent(studentId, courseSlug);
    const content = db.campus[courseSlug] || null;
    const progressKey = `${studentId}:${courseSlug}`;
    const progress = db.studentProgress[progressKey] || {
      completedChapterIds: [],
      assignmentSubmissions: [],
      quizAttempts: [],
    };
    const totalChapters =
      content?.modules?.reduce((sum, m) => sum + (m.chapters?.length || 0), 0) || 0;
    const completedCount = progress.completedChapterIds.length;
    const percent = totalChapters ? Math.round((completedCount / totalChapters) * 100) : 0;

    return {
      course,
      unlocked,
      content,
      progress,
      percent,
      totalChapters,
      completedCount,
    };
  },

  toggleChapterComplete(studentId, courseSlug, chapterId) {
    updatePlatformDb((draft) => {
      const key = `${studentId}:${courseSlug}`;
      if (!draft.studentProgress[key]) {
        draft.studentProgress[key] = {
          completedChapterIds: [],
          assignmentSubmissions: [],
          quizAttempts: [],
        };
      }
      const list = draft.studentProgress[key].completedChapterIds;
      const idx = list.indexOf(chapterId);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(chapterId);
      return draft;
    });
  },

  submitAssignment({ studentId, studentName, courseSlug, assignmentId, responseText, fileName }) {
    updatePlatformDb((draft) => {
      const key = `${studentId}:${courseSlug}`;
      if (!draft.studentProgress[key]) {
        draft.studentProgress[key] = {
          completedChapterIds: [],
          assignmentSubmissions: [],
          quizAttempts: [],
        };
      }
      draft.studentProgress[key].assignmentSubmissions.unshift({
        id: uid('sub'),
        assignmentId,
        studentId,
        studentName,
        courseSlug,
        submittedAt: new Date().toISOString(),
        responseText,
        fileName: fileName || 'submission.txt',
        score: null,
        feedback: '',
        status: 'submitted',
      });
      return draft;
    });
  },

  submitQuizAttempt({ studentId, courseSlug, quizId, answers }) {
    const db = readPlatformDb();
    const quiz = db.campus[courseSlug]?.quizzes?.find((q) => q.id === quizId);
    if (!quiz) throw new Error('Quiz not found.');

    let correct = 0;
    quiz.questions.forEach((q, idx) => {
      if (Number(answers[idx]) === q.correctIndex) correct += 1;
    });
    const scorePercent = Math.round((correct / quiz.questions.length) * 100);

    const attempt = {
      id: uid('qatt'),
      quizId,
      quizTitle: quiz.title,
      correct,
      total: quiz.questions.length,
      scorePercent,
      passed: scorePercent >= 60,
      submittedAt: new Date().toISOString(),
    };

    updatePlatformDb((draft) => {
      const key = `${studentId}:${courseSlug}`;
      if (!draft.studentProgress[key]) {
        draft.studentProgress[key] = {
          completedChapterIds: [],
          assignmentSubmissions: [],
          quizAttempts: [],
        };
      }
      draft.studentProgress[key].quizAttempts.unshift(attempt);
      return draft;
    });

    return attempt;
  },
};

/* ==================== NOTIFICATIONS SERVICE ==================== */
export const notificationsService = {
  listForUser(userId) {
    const db = readPlatformDb();
    return db.notifications.filter((n) => n.recipientId === userId);
  },

  markRead(notifId) {
    updatePlatformDb((draft) => {
      const n = draft.notifications.find((item) => item.id === notifId);
      if (n) n.read = true;
      return draft;
    });
  },
};
