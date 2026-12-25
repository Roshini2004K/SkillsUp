import { FIELD_META, PROGRAMS } from '../data/programs';
import { getFee, getProgramDiscount } from '../data/fees.config';

export const PLATFORM_DB_KEY = 'skillspath_platform_db_v2';
export const PLATFORM_SYNC_EVENT = 'skillspath:platform-db-sync';

function makeSampleModulesForCourse(course) {
  const meta = FIELD_META[course.field] || FIELD_META.Management;
  const learn = meta.learn || [];
  return [
    {
      id: `${course.slug}-m1`,
      title: `Module 1: ${learn[0] || `Foundations of ${course.field}`}`,
      chapters: [
        {
          id: `${course.slug}-c1`,
          title: 'Orientation & Industry Landscape',
          duration: '24 mins',
          videoTitle: `Welcome to ${course.title}`,
          videoSummary:
            'Overview of academic milestones, weekly live sessions, and capstone deliverables.',
          materialTitle: 'Module 1 Study Guide (Outline)',
          materialSummary: `Core terminology, case brief templates, and reading plan for ${course.field}.`,
        },
        {
          id: `${course.slug}-c2`,
          title: 'Core Frameworks & Analytical Models',
          duration: '38 mins',
          videoTitle: 'Strategic Frameworks in Practice',
          videoSummary:
            'Step-by-step walkthrough of applied models used by partner university faculty.',
          materialTitle: 'Workshop Workbook & Checklist',
          materialSummary: 'Guided practice exercises aligned to weekly live workshops.',
        },
      ],
    },
    {
      id: `${course.slug}-m2`,
      title: `Module 2: ${learn[1] || `Applied ${course.field} Execution`}`,
      chapters: [
        {
          id: `${course.slug}-c3`,
          title: 'Decision Modelling & Real-World Case Lab',
          duration: '42 mins',
          videoTitle: 'Applied Case Study Walkthrough',
          videoSummary:
            'Analyzing multi-quarter metrics, operational bottlenecks, and executive trade-offs.',
          materialTitle: 'Case Brief & Dataset Summary',
          materialSummary: 'Structured case dossier for Assignment 1 preparation.',
        },
        {
          id: `${course.slug}-c4`,
          title: 'Capstone Proposal & Peer Review',
          duration: '31 mins',
          videoTitle: 'Structuring Your Capstone Pitch',
          videoSummary:
            'How mentors evaluate executive clarity, evidence rigor, and business impact.',
          materialTitle: 'Capstone Rubric & Presentation Deck Guide',
          materialSummary: 'Assessment criteria and formatting guidelines for final submission.',
        },
      ],
    },
  ];
}

function buildInitialCampusData() {
  const courses = {};
  for (const course of PROGRAMS) {
    courses[course.slug] = {
      modules: makeSampleModulesForCourse(course),
      assignments: [
        {
          id: `${course.slug}-asg-1`,
          title: `${course.field} Case Analysis Brief`,
          dueDate: '2026-12-22',
          maxMarks: 100,
          instructions: `Submit a concise 300-word strategic recommendation for the Module 1 ${course.field} scenario.`,
        },
      ],
      quizzes: [
        {
          id: `${course.slug}-quiz-1`,
          title: `${course.field} Foundations Checkpoint`,
          durationMins: 10,
          questions: [
            {
              id: 'q1',
              prompt: `Which practice is central to ${course.title}?`,
              options: [
                'Evidence-based execution paired with mentor feedback',
                'Skipping capstone assessments',
                'Memorizing definitions without case practice',
              ],
              correctIndex: 0,
            },
            {
              id: 'q2',
              prompt: 'What learning formats does SkillsPath support on hybrid tracks?',
              options: [
                'Print mail only',
                'Live online sessions paired with campus workshops',
                'Unstructured self-reading only',
              ],
              correctIndex: 1,
            },
            {
              id: 'q3',
              prompt: 'When is your completion certificate unlocked?',
              options: [
                'Before admission',
                'Immediately on lead enquiry',
                'After completing required modules, assignments, and assessments',
              ],
              correctIndex: 2,
            },
          ],
        },
      ],
      announcements: [
        {
          id: `${course.slug}-ann-1`,
          title: 'Welcome to the Winter Cohort',
          body: 'Live orientation and mentor office hours are now listed on your Learning Calendar.',
          author: 'Dr. Arjun Mehta',
          createdAt: '2026-12-01',
        },
      ],
      calendar: [
        {
          id: `${course.slug}-cal-1`,
          date: '2026-12-14',
          time: '19:00 IST',
          title: `Live Masterclass: ${course.field} Foundations`,
          mode: 'Live Online',
        },
        {
          id: `${course.slug}-cal-2`,
          date: '2026-12-21',
          time: '10:30 IST',
          title: course.hybrid ? 'Optional Weekend Campus Immersion' : 'Mentor Capstone Clinic',
          mode: course.hybrid ? 'Campus Hybrid' : 'Live Online',
        },
      ],
    };
  }
  return courses;
}

export function createSeedDatabase() {
  return {
    version: 2,
    sessionUserId: null,
    guestCountryCode: 'IN',
    users: [
      {
        id: 'stu-priya',
        role: 'student',
        fullName: 'Priya Sharma',
        email: 'priya.sharma@student.skillspath.edu',
        countryCode: 'IN',
        phone: '+91 98765 43210',
        city: 'Bengaluru',
        highestQualification: "Bachelor's in Commerce (B.Com)",
        institution: 'Christ University',
        graduationYear: '2021',
        percentageOrGpa: '78%',
        workExperienceYears: '4',
        createdAt: '2026-11-10T09:00:00.000Z',
      },
      {
        id: 'stu-oliver',
        role: 'student',
        fullName: 'Oliver Bennett',
        email: 'oliver.bennett@student.skillspath.edu',
        countryCode: 'GB',
        phone: '+44 7700 900123',
        city: 'Manchester',
        highestQualification: 'BSc Economics',
        institution: 'University of Leeds',
        graduationYear: '2020',
        percentageOrGpa: '3.6 GPA',
        workExperienceYears: '5',
        createdAt: '2026-11-15T11:30:00.000Z',
      },
    ],
    courses: PROGRAMS.map((p) => ({ ...p })),
    pricingOverrides: {},
    applications: [
      {
        id: 'app-1001',
        referenceId: 'SP-APP-261001',
        studentId: 'stu-priya',
        courseSlug: 'executive-mba-business-administration',
        courseTitle: 'Executive MBA in Business Administration',
        status: 'enrolled',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Tuition settled and cohort seat confirmed in Smart Campus.',
        submittedAt: '2026-11-12T10:15:00.000Z',
        updatedAt: '2026-11-15T12:10:05.000Z',
        personal: {
          fullName: 'Priya Sharma',
          dateOfBirth: '1998-05-18',
          nationality: 'India',
        },
        academic: {
          highestQualification: "Bachelor's in Commerce (B.Com)",
          institution: 'Christ University',
          graduationYear: '2021',
          score: '78%',
          experienceYears: '4',
        },
        contact: {
          email: 'priya.sharma@student.skillspath.edu',
          phone: '+91 98765 43210',
          addressLine: '42 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          postalCode: '560038',
          countryCode: 'IN',
        },
        documents: [
          {
            id: 'doc-1',
            type: 'Degree Certificate & Transcript',
            fileName: 'bcom-degree-certificate.pdf',
            fileSize: '420 KB',
            verifiedStatus: 'verified',
            previewText: 'Sample verified transcript summary for Priya Sharma (Christ University, 2021).',
          },
          {
            id: 'doc-2',
            type: 'Government Photo ID',
            fileName: 'national-id-sample.png',
            fileSize: '185 KB',
            verifiedStatus: 'verified',
            previewText: 'Sample identity document verified for admissions.',
          },
        ],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application submitted with verified degree transcripts.',
            actor: 'Applicant',
            timestamp: '2026-11-12T10:15:00.000Z',
          },
          {
            status: 'under_review',
            label: 'Under Review',
            note: 'Assigned to MBA Admissions Committee.',
            actor: 'Admissions Desk',
            timestamp: '2026-11-13T09:00:00.000Z',
          },
          {
            status: 'approved',
            label: 'Approved',
            note: 'Academic transcripts and work experience verified.',
            actor: 'Admissions Committee',
            timestamp: '2026-11-14T15:30:00.000Z',
          },
          {
            status: 'enrolled',
            label: 'Enrolled',
            note: 'Demo payment confirmed (DEMO-TXN-884201) · Enrollment ENR-2026-00412.',
            actor: 'Enrollment System',
            timestamp: '2026-11-15T12:10:05.000Z',
          },
        ],
      },
      {
        id: 'app-1002',
        referenceId: 'SP-APP-261002',
        studentId: 'stu-priya',
        courseSlug: 'pg-diploma-data-analytics',
        courseTitle: 'PG Diploma in Data Analytics',
        status: 'payment_pending',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Admission approved. Complete demo tuition payment to confirm enrollment.',
        submittedAt: '2026-12-01T11:00:00.000Z',
        updatedAt: '2026-12-02T14:20:00.000Z',
        personal: {
          fullName: 'Priya Sharma',
          dateOfBirth: '1998-05-18',
          nationality: 'India',
        },
        academic: {
          highestQualification: "Bachelor's in Commerce (B.Com)",
          institution: 'Christ University',
          graduationYear: '2021',
          score: '78%',
          experienceYears: '4',
        },
        contact: {
          email: 'priya.sharma@student.skillspath.edu',
          phone: '+91 98765 43210',
          addressLine: '42 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          postalCode: '560038',
          countryCode: 'IN',
        },
        documents: [
          {
            id: 'doc-3',
            type: 'Degree Certificate & Transcript',
            fileName: 'bcom-transcripts.pdf',
            fileSize: '390 KB',
            verifiedStatus: 'verified',
            previewText: 'Sample academic transcript for PG Diploma Data Analytics eligibility.',
          },
        ],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application received for PG Diploma in Data Analytics.',
            actor: 'Applicant',
            timestamp: '2026-12-01T11:00:00.000Z',
          },
          {
            status: 'approved',
            label: 'Approved',
            note: 'Eligibility confirmed by Analytics Admissions Board.',
            actor: 'Admissions Committee',
            timestamp: '2026-12-02T11:00:00.000Z',
          },
          {
            status: 'payment_pending',
            label: 'Payment Pending',
            note: 'Offer issued — awaiting programme fee confirmation.',
            actor: 'Admissions Desk',
            timestamp: '2026-12-02T14:20:00.000Z',
          },
        ],
      },
      {
        id: 'app-1004',
        referenceId: 'SP-APP-261004',
        studentId: 'stu-priya',
        courseSlug: 'mba-business-analytics-ai',
        courseTitle: 'MBA in Business Analytics & AI',
        status: 'approved',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Offer approved. Ready to proceed to tuition settlement.',
        submittedAt: '2026-12-02T09:10:00.000Z',
        updatedAt: '2026-12-03T16:00:00.000Z',
        personal: { fullName: 'Priya Sharma', dateOfBirth: '1998-05-18', nationality: 'India' },
        academic: {
          highestQualification: "Bachelor's in Commerce (B.Com)",
          institution: 'Christ University',
          graduationYear: '2021',
          score: '78%',
          experienceYears: '4',
        },
        contact: {
          email: 'priya.sharma@student.skillspath.edu',
          phone: '+91 98765 43210',
          addressLine: '42 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          postalCode: '560038',
          countryCode: 'IN',
        },
        documents: [
          {
            id: 'doc-4b',
            type: 'Degree Certificate & Transcript',
            fileName: 'analytics-eligibility-record.pdf',
            fileSize: '310 KB',
            verifiedStatus: 'verified',
            previewText: 'Sample verified academic summary.',
          },
        ],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application submitted.',
            actor: 'Applicant',
            timestamp: '2026-12-02T09:10:00.000Z',
          },
          {
            status: 'approved',
            label: 'Approved',
            note: 'Approved for MBA in Business Analytics & AI.',
            actor: 'Admissions Committee',
            timestamp: '2026-12-03T16:00:00.000Z',
          },
        ],
      },
      {
        id: 'app-1005',
        referenceId: 'SP-APP-261005',
        studentId: 'stu-priya',
        courseSlug: 'pg-diploma-digital-marketing',
        courseTitle: 'PG Diploma in Digital Marketing',
        status: 'submitted',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Application queued for initial document screening.',
        submittedAt: '2026-12-05T10:30:00.000Z',
        updatedAt: '2026-12-05T10:30:00.000Z',
        personal: { fullName: 'Priya Sharma', dateOfBirth: '1998-05-18', nationality: 'India' },
        academic: {
          highestQualification: "Bachelor's in Commerce (B.Com)",
          institution: 'Christ University',
          graduationYear: '2021',
          score: '78%',
          experienceYears: '4',
        },
        contact: {
          email: 'priya.sharma@student.skillspath.edu',
          phone: '+91 98765 43210',
          addressLine: '42 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          postalCode: '560038',
          countryCode: 'IN',
        },
        documents: [
          {
            id: 'doc-5b',
            type: 'Updated CV / Resume',
            fileName: 'priya-cv-sample.pdf',
            fileSize: '215 KB',
            verifiedStatus: 'pending',
            previewText: 'Sample curriculum vitae uploaded.',
          },
        ],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application submitted and queued for review.',
            actor: 'Applicant',
            timestamp: '2026-12-05T10:30:00.000Z',
          },
        ],
      },
      {
        id: 'app-1006',
        referenceId: 'SP-APP-261006',
        studentId: 'stu-priya',
        courseSlug: 'mba-marketing-brand-strategy',
        courseTitle: 'MBA in Marketing & Brand Strategy',
        status: 'draft',
        currentStep: 3,
        declarationAccepted: false,
        reviewNote: 'Saved draft at Step 3 (Academic Qualifications). Resume to complete submission.',
        submittedAt: '2026-12-06T08:00:00.000Z',
        updatedAt: '2026-12-06T08:00:00.000Z',
        personal: { fullName: 'Priya Sharma', dateOfBirth: '1998-05-18', nationality: 'India' },
        academic: {
          highestQualification: "Bachelor's in Commerce (B.Com)",
          institution: 'Christ University',
          graduationYear: '2021',
          score: '78%',
          experienceYears: '4',
        },
        contact: {
          email: 'priya.sharma@student.skillspath.edu',
          phone: '+91 98765 43210',
          addressLine: '42 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          postalCode: '560038',
          countryCode: 'IN',
        },
        documents: [],
        reviewHistory: [
          {
            status: 'draft',
            label: 'Draft Saved',
            note: 'Saved progress at Step 3 for save-and-continue.',
            actor: 'Applicant',
            timestamp: '2026-12-06T08:00:00.000Z',
          },
        ],
      },
      {
        id: 'app-1007',
        referenceId: 'SP-APP-261007',
        studentId: 'stu-priya',
        courseSlug: 'mba-human-resource-management',
        courseTitle: 'MBA in Human Resource Management',
        status: 'rejected',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Application not approved: prerequisite HR practicum documentation was missing.',
        submittedAt: '2026-11-20T09:00:00.000Z',
        updatedAt: '2026-11-24T17:15:00.000Z',
        personal: { fullName: 'Priya Sharma', dateOfBirth: '1998-05-18', nationality: 'India' },
        academic: {
          highestQualification: "Bachelor's in Commerce (B.Com)",
          institution: 'Christ University',
          graduationYear: '2021',
          score: '78%',
          experienceYears: '4',
        },
        contact: {
          email: 'priya.sharma@student.skillspath.edu',
          phone: '+91 98765 43210',
          addressLine: '42 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          postalCode: '560038',
          countryCode: 'IN',
        },
        documents: [],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application received.',
            actor: 'Applicant',
            timestamp: '2026-11-20T09:00:00.000Z',
          },
          {
            status: 'rejected',
            label: 'Rejected',
            note: 'Prerequisite HR practicum documentation missing for this cycle.',
            actor: 'Admissions Committee',
            timestamp: '2026-11-24T17:15:00.000Z',
          },
        ],
      },
      {
        id: 'app-1003',
        referenceId: 'SP-APP-261003',
        studentId: 'stu-oliver',
        courseSlug: 'mba-digital-finance-fintech',
        courseTitle: 'MBA in Digital Finance and Fintech',
        status: 'more_info_required',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Please upload a clearer copy of your final year transcript before approval.',
        submittedAt: '2026-12-03T09:40:00.000Z',
        updatedAt: '2026-12-04T10:15:00.000Z',
        personal: {
          fullName: 'Oliver Bennett',
          dateOfBirth: '1997-09-22',
          nationality: 'United Kingdom',
        },
        academic: {
          highestQualification: 'BSc Economics',
          institution: 'University of Leeds',
          graduationYear: '2020',
          score: '3.6 GPA',
          experienceYears: '5',
        },
        contact: {
          email: 'oliver.bennett@student.skillspath.edu',
          phone: '+44 7700 900123',
          addressLine: '14 Deansgate Square',
          city: 'Manchester',
          postalCode: 'M3 4LG',
          countryCode: 'GB',
        },
        documents: [
          {
            id: 'doc-4',
            type: 'Degree Certificate & Transcript',
            fileName: 'leeds-bsc-scan.jpg',
            fileSize: '210 KB',
            verifiedStatus: 'reupload_requested',
            previewText: 'Blurry scan flagged by Admissions reviewer — awaiting updated upload.',
          },
        ],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application submitted.',
            actor: 'Applicant',
            timestamp: '2026-12-03T09:40:00.000Z',
          },
          {
            status: 'more_info_required',
            label: 'More Information Required',
            note: 'Clearer transcript scan requested by UK Admissions Reviewer.',
            actor: 'Admissions Desk',
            timestamp: '2026-12-04T10:15:00.000Z',
          },
        ],
      },
      {
        id: 'app-1008',
        referenceId: 'SP-APP-261008',
        studentId: 'stu-oliver',
        courseSlug: 'pg-diploma-financial-management',
        courseTitle: 'PG Diploma in Financial Management',
        status: 'under_review',
        currentStep: 6,
        declarationAccepted: true,
        reviewNote: 'Currently being reviewed by the Finance Faculty panel.',
        submittedAt: '2026-12-05T14:00:00.000Z',
        updatedAt: '2026-12-06T09:30:00.000Z',
        personal: { fullName: 'Oliver Bennett', dateOfBirth: '1997-09-22', nationality: 'United Kingdom' },
        academic: {
          highestQualification: 'BSc Economics',
          institution: 'University of Leeds',
          graduationYear: '2020',
          score: '3.6 GPA',
          experienceYears: '5',
        },
        contact: {
          email: 'oliver.bennett@student.skillspath.edu',
          phone: '+44 7700 900123',
          addressLine: '14 Deansgate Square',
          city: 'Manchester',
          postalCode: 'M3 4LG',
          countryCode: 'GB',
        },
        documents: [
          {
            id: 'doc-oliver-fin',
            type: 'Degree Certificate & Transcript',
            fileName: 'leeds-bsc-transcript.pdf',
            fileSize: '410 KB',
            verifiedStatus: 'pending',
            previewText: 'Sample academic transcript for Financial Management.',
          },
        ],
        reviewHistory: [
          {
            status: 'submitted',
            label: 'Submitted',
            note: 'Application received.',
            actor: 'Applicant',
            timestamp: '2026-12-05T14:00:00.000Z',
          },
          {
            status: 'under_review',
            label: 'Under Review',
            note: 'Panel evaluation underway.',
            actor: 'Admissions Desk',
            timestamp: '2026-12-06T09:30:00.000Z',
          },
        ],
      },
    ],
    payments: [
      {
        id: 'pay-9001',
        transactionRef: 'DEMO-TXN-884201',
        studentId: 'stu-priya',
        applicationId: 'app-1001',
        courseSlug: 'executive-mba-business-administration',
        courseTitle: 'Executive MBA in Business Administration',
        countryCode: 'IN',
        currency: 'INR',
        baseFee: getFee(0, 'INR'),
        discount: getProgramDiscount(0, 'INR'),
        additionalCharges: 0,
        amountPaid: getFee(0, 'INR') - getProgramDiscount(0, 'INR'),
        method: 'Demo UPI / NetBanking',
        status: 'succeeded',
        paidAt: '2026-11-15T12:10:00.000Z',
      },
    ],
    enrollments: [
      {
        id: 'enr-5001',
        enrollmentNumber: 'ENR-2026-00412',
        studentId: 'stu-priya',
        applicationId: 'app-1001',
        paymentId: 'pay-9001',
        courseSlug: 'executive-mba-business-administration',
        courseTitle: 'Executive MBA in Business Administration',
        status: 'active',
        enrolledAt: '2026-11-15T12:10:05.000Z',
        campusAccessOverride: null,
      },
    ],
    campus: buildInitialCampusData(),
    studentProgress: {
      'stu-priya:executive-mba-business-administration': {
        completedChapterIds: ['executive-mba-business-administration-c1'],
        assignmentSubmissions: [
          {
            id: 'sub-1',
            assignmentId: 'executive-mba-business-administration-asg-1',
            studentId: 'stu-priya',
            studentName: 'Priya Sharma',
            courseSlug: 'executive-mba-business-administration',
            submittedAt: '2026-12-03T16:40:00.000Z',
            responseText:
              'Recommended phasing international market entry via two regional distribution hubs to contain working-capital risk.',
            fileName: 'priya-management-brief.txt',
            score: 88,
            feedback: 'Strong quantitative framing and clear risk mitigation.',
            status: 'graded',
          },
        ],
        quizAttempts: [],
      },
    },
    notifications: [
      {
        id: 'notif-1',
        recipientId: 'stu-priya',
        title: 'PG Diploma in Data Analytics Approved',
        message: 'Your admission has been approved. Complete your demo payment to unlock Smart Campus.',
        read: false,
        createdAt: '2026-12-02T14:20:00.000Z',
      },
      {
        id: 'notif-2',
        recipientId: 'stu-priya',
        title: 'Assignment 1 Graded (88/100)',
        message: 'Dr. Arjun Mehta graded your Management Case Analysis Brief.',
        read: false,
        createdAt: '2026-12-04T09:15:00.000Z',
      },
      {
        id: 'notif-3',
        recipientId: 'stu-oliver',
        title: 'Additional Document Requested',
        message: 'Admissions requested a clearer transcript scan for MBA in Digital Finance and Fintech.',
        read: false,
        createdAt: '2026-12-04T10:15:00.000Z',
      },
    ],
  };
}

export function readPlatformDb() {
  if (typeof window === 'undefined') return createSeedDatabase();
  try {
    const raw = window.localStorage.getItem(PLATFORM_DB_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(PLATFORM_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.users)) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(PLATFORM_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const existingCourses = Array.isArray(parsed.courses) ? parsed.courses : [];
    const existingSlugs = new Set(existingCourses.map((c) => c.slug));
    const missingCourses = PROGRAMS.filter((p) => !existingSlugs.has(p.slug)).map((p) => ({ ...p }));
    if (missingCourses.length > 0) {
      parsed.courses = [...existingCourses, ...missingCourses];
      window.localStorage.setItem(PLATFORM_DB_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function writePlatformDb(nextDb) {
  if (typeof window === 'undefined') return nextDb;
  try {
    window.localStorage.setItem(PLATFORM_DB_KEY, JSON.stringify(nextDb));
    window.dispatchEvent(new CustomEvent(PLATFORM_SYNC_EVENT));
  } catch {
    // Ignore storage quota exceptions cleanly
  }
  return nextDb;
}

export function updatePlatformDb(updater) {
  const current = readPlatformDb();
  const next = updater(structuredClone(current));
  return writePlatformDb(next);
}

export function resetPlatformDb() {
  const seeded = createSeedDatabase();
  return writePlatformDb(seeded);
}
