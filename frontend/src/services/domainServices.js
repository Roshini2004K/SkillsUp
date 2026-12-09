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

  login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const db = readPlatformDb();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || user.password !== password) {
      throw new Error('Invalid email or password.');
    }
    updatePlatformDb((draft) => {
      draft.sessionUserId = user.id;
      return draft;
    });
    return user;
  },

  registerStudent({ fullName, email, password, countryCode = 'IN', phone = '' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const db = readPlatformDb();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const newStudent = {
      id: uid('stu'),
      role: 'student',
      fullName: fullName.trim(),
      email: cleanEmail,
      password,
      countryCode: getCountryConfig(countryCode).code,
      phone: phone.trim(),
      city: '',
      highestQualification: '',
      institution: '',
      graduationYear: '',
      percentageOrGpa: '',
      workExperienceYears: '',
      createdAt: new Date().toISOString(),
    };
    updatePlatformDb((draft) => {
      draft.users.push(newStudent);
      draft.sessionUserId = newStudent.id;
      draft.notifications.unshift({
        id: uid('notif'),
        recipientId: newStudent.id,
        title: 'Welcome to SkillsPath',
        message: 'Complete your student profile and submit an admission application when ready.',
        read: false,
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return newStudent;
  },

  logout() {
    updatePlatformDb((draft) => {
      draft.sessionUserId = null;
      return draft;
    });
  },

  requestPasswordResetDemo(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const db = readPlatformDb();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      throw new Error('No account matches that email address.');
    }
    return {
      ok: true,
      email: user.email,
      demoCode: 'DEMO-4829',
    };
  },

  resetPasswordDemo(email, newPassword) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    let updated = false;
    updatePlatformDb((draft) => {
      const user = draft.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (user) {
        user.password = newPassword;
        updated = true;
      }
      return draft;
    });
    if (!updated) {
      throw new Error('Account not found.');
    }
    return true;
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
export const coursesService = {
  listCourses() {
    const db = readPlatformDb();
    return db.courses;
  },

  getCourseBySlugOrId(param) {
    const courses = this.listCourses();
    if (!param) return null;
    const raw = String(param).trim().toLowerCase();
    return (
      courses.find((c) => c.slug.toLowerCase() === raw || String(c.id) === raw) || null
    );
  },

  getCoursePriceForCountry(course, countryCode) {
    const db = readPlatformDb();
    return resolveCoursePricing(course, countryCode, db.pricingOverrides);
  },
};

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

  reviewApplication(applicationId, status, reviewNote) {
    let updated = null;
    const now = new Date().toISOString();
    updatePlatformDb((draft) => {
      const app = draft.applications.find((a) => a.id === applicationId);
      if (!app) throw new Error('Application not found.');
      app.status = status;
      app.reviewNote = reviewNote || app.reviewNote;
      app.updatedAt = now;

      const statusLabels = {
        approved: 'Approved — proceed to demo tuition payment',
        payment_pending: 'Payment Pending — complete fee settlement',
        rejected: 'Application not approved',
        more_info_required: 'More information / clearer documents required',
        under_review: 'Application moved to Under Review',
      };
      app.reviewHistory = [
        ...(app.reviewHistory || []),
        {
          status,
          label: status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          note: reviewNote || statusLabels[status] || 'Application status updated.',
          actor: 'University Admissions (Demo)',
          timestamp: now,
        },
      ];
      draft.notifications.unshift({
        id: uid('notif'),
        recipientId: app.studentId,
        title: `${app.courseTitle}: ${status.replace(/_/g, ' ').toUpperCase()}`,
        message: reviewNote || statusLabels[status] || 'Application status updated.',
        read: false,
        createdAt: now,
      });
      updated = { ...app };
      return draft;
    });
    return updated;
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

  processDemoPayment({ applicationId, method, simulate = 'success' }) {
    const db = readPlatformDb();
    const app = db.applications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application record not found.');
    if (!['approved', 'payment_pending'].includes(app.status)) {
      throw new Error('Demo payment is available only after admission approval.');
    }

    const student = db.users.find((u) => u.id === app.studentId);
    const course = db.courses.find((c) => c.slug === app.courseSlug);
    const pricing = resolveCoursePricing(course, student?.countryCode || 'IN', db.pricingOverrides);

    if (simulate === 'failure') {
      const failedRecord = {
        id: uid('pay'),
        transactionRef: `DEMO-FAIL-${String(Math.floor(100000 + Math.random() * 899999))}`,
        studentId: app.studentId,
        applicationId: app.id,
        courseSlug: course.slug,
        courseTitle: course.title,
        countryCode: pricing.countryCode,
        currency: pricing.currency,
        baseFee: pricing.totalFee,
        discount: pricing.discount,
        additionalCharges: pricing.registrationCharge,
        amountPaid: pricing.netPayable,
        method,
        status: 'failed',
        paidAt: new Date().toISOString(),
      };
      updatePlatformDb((draft) => {
        draft.payments.unshift(failedRecord);
        return draft;
      });
      return { ok: false, payment: failedRecord, enrollment: null };
    }

    const paymentRecord = {
      id: uid('pay'),
      transactionRef: `DEMO-TXN-${String(Math.floor(100000 + Math.random() * 899999))}`,
      studentId: app.studentId,
      applicationId: app.id,
      courseSlug: course.slug,
      courseTitle: course.title,
      countryCode: pricing.countryCode,
      currency: pricing.currency,
      baseFee: pricing.totalFee,
      discount: pricing.discount,
      additionalCharges: pricing.registrationCharge,
      amountPaid: pricing.netPayable,
      method,
      status: 'succeeded',
      paidAt: new Date().toISOString(),
    };

    const enrollmentRecord = {
      id: uid('enr'),
      enrollmentNumber: `ENR-2026-${String(Math.floor(10000 + Math.random() * 89999))}`,
      studentId: app.studentId,
      applicationId: app.id,
      paymentId: paymentRecord.id,
      courseSlug: course.slug,
      courseTitle: course.title,
      status: 'active',
      enrolledAt: new Date().toISOString(),
      campusAccessOverride: null,
    };

    const now = new Date().toISOString();
    updatePlatformDb((draft) => {
      draft.payments.unshift(paymentRecord);
      const targetApp = draft.applications.find((a) => a.id === app.id);
      if (targetApp) {
        targetApp.status = 'enrolled';
        targetApp.reviewNote = `Tuition settled (${paymentRecord.transactionRef}) · Enrollment ${enrollmentRecord.enrollmentNumber} confirmed.`;
        targetApp.updatedAt = now;
        targetApp.reviewHistory = [
          ...(targetApp.reviewHistory || []),
          {
            status: 'enrolled',
            label: 'Enrolled',
            note: targetApp.reviewNote,
            actor: 'Enrollment System',
            timestamp: now,
          },
        ];
      }
      if (
        !draft.enrollments.some(
          (e) => e.studentId === app.studentId && e.courseSlug === course.slug && e.status === 'active'
        )
      ) {
        draft.enrollments.unshift(enrollmentRecord);
      }
      draft.notifications.unshift({
        id: uid('notif'),
        recipientId: app.studentId,
        title: `Enrollment Confirmed: ${course.title}`,
        message: `Enrollment ${enrollmentRecord.enrollmentNumber} is active. Smart Campus classroom is now unlocked.`,
        read: false,
        createdAt: now,
      });
      return draft;
    });

    return { ok: true, payment: paymentRecord, enrollment: enrollmentRecord };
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
