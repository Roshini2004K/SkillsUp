// Centralized FAQ data for SkillsPath.
// ADMISSIONS_FAQ powers HomePage & AdmissionsSection compact list.
// PUBLIC_FAQ_CATEGORIES & PUBLIC_FAQ_ITEMS power /faq across all 10 SkillsPath help-centre categories.

export const ADMISSIONS_FAQ = {
  heading: 'Have Questions? Find Your Answers',
  note: 'Clear answers about SkillsPath 100% online university programmes, academic fields, eligibility, applications, payments, and My Learning access.',
  items: [
    {
      question: 'What is SkillsPath?',
      answer:
        'SkillsPath is a paid, 100% online university programme discovery, admissions, and learning platform where learners can explore, compare, and apply for programmes offered by partner institutions across multiple academic disciplines and qualification levels.',
    },
    {
      question: 'Which universities offer programmes?',
      answer:
        'Programmes in the catalogue are offered by listed partner institutions across multiple academic fields. You can review the offering institution on each programme card and detail page.',
    },
    {
      question: 'What academic fields are available?',
      answer:
        'Published programmes span Business & Management, Technology & Computer Science, AI & Data Science, Finance & Accounting, Marketing & Communication, Design & Creative Studies, Engineering & Technology, Healthcare & Life Sciences, Education & Teaching, and Law & Professional Studies.',
    },
    {
      question: 'What qualifications can learners explore?',
      answer:
        "Depending on the published catalogue, learners can explore Undergraduate and Bachelor's degrees, Postgraduate and Master's degrees, Diplomas, Postgraduate Diplomas, Professional Certificates, and Short Courses.",
    },
    {
      question: 'How do programme fees work?',
      answer:
        'Each programme displays its published total tuition fee in supported regional currencies. Applicable payment is completed only after your admission application is reviewed and approved for payment.',
    },
    {
      question: 'How do learners apply?',
      answer:
        'Discover a programme, review its eligibility criteria, sign in to your SkillsPath account, complete the online application, upload required documents, and submit for review.',
    },
    {
      question: 'What happens after application submission?',
      answer:
        'Your application receives a reference ID and enters review. You can track verification status, admission decisions, and payment steps directly in your Student Portal.',
    },
    {
      question: 'When does My Learning access begin?',
      answer:
        'Access to My Learning is activated only after admission approval, successful payment verification, and confirmed enrolment.',
    },
  ],
};

export const PUBLIC_FAQ_CATEGORIES = [
  'All',
  'About SkillsPath',
  'Programmes & Academic Opportunities',
  'Universities & Institutions',
  'Eligibility & Qualification Requirements',
  'Applications & Documents',
  'Fees & Payments',
  'Admissions & Enrolment',
  'My Learning',
  'Account & Login',
  'Support & Technical Assistance',
];

export const PUBLIC_FAQ_ITEMS = [
  // 1. About SkillsPath
  {
    id: 'about-what-is-skillspath',
    category: 'About SkillsPath',
    question: 'What is SkillsPath?',
    answer:
      'SkillsPath is a paid, 100% online university programme discovery, admissions, and learning platform. It enables learners to explore published programmes across multiple academic disciplines and qualification levels, submit online applications and documents, complete applicable payments, and access My Learning after confirmed enrolment.',
    relatedLinks: [
      { label: 'Explore Programmes', href: '/program' },
      { label: 'Why SkillsPath', href: '/about' },
    ],
  },
  {
    id: 'about-delivery-mode',
    category: 'About SkillsPath',
    question: 'Are SkillsPath programmes 100% online, or is campus attendance required?',
    answer:
      'SkillsPath programmes are delivered 100% online. There is no requirement for physical campus attendance or offline residency.',
    relatedLinks: [
      { label: 'Learner Experience', href: '/stories' },
      { label: 'Browse Catalogue', href: '/courses' },
    ],
  },

  // 2. Programmes & Academic Opportunities
  {
    id: 'prog-qualification-levels',
    category: 'Programmes & Academic Opportunities',
    question: 'What qualification levels are available on SkillsPath?',
    answer:
      "SkillsPath supports Undergraduate programmes, Bachelor's degrees, Postgraduate programmes, Master's degrees (including MBA where published), Diplomas, Postgraduate Diplomas, Professional Certificates, and Short Courses where published.",
    relatedLinks: [
      { label: 'Qualification Pathways', href: '/program#pathways' },
      { label: 'All Programmes', href: '/courses' },
    ],
  },
  {
    id: 'prog-academic-disciplines',
    category: 'Programmes & Academic Opportunities',
    question: 'Which academic disciplines can I study?',
    answer:
      'Published offerings span Business & Management, Technology & Computer Science, AI & Data Science, Finance & Accounting, Marketing & Communication, Design & Creative Studies, Engineering & Technology, Healthcare & Life Sciences, Education & Teaching, Law & Professional Studies, and related areas.',
    relatedLinks: [
      { label: 'Academic Fields', href: '/program#academic-fields' },
      { label: 'Filter Catalogue', href: '/courses' },
    ],
  },
  {
    id: 'prog-curriculum-details',
    category: 'Programmes & Academic Opportunities',
    question: 'Where can I review the academic details of a specific programme?',
    answer:
      'Each programme has its own detail page listing its qualification level, academic field, offering institution, duration, eligibility criteria, and available academic overview. Visit the individual programme page from the catalogue to inspect all published details.',
    relatedLinks: [{ label: 'Browse Programmes', href: '/courses' }],
  },

  // 3. Universities & Institutions
  {
    id: 'univ-multiple-institutions',
    category: 'Universities & Institutions',
    question: 'Which universities and institutions offer programmes on SkillsPath?',
    answer:
      'SkillsPath hosts programmes from multiple offering institutions. Each programme listing clearly displays the offering institution responsible for academic delivery and qualification awarding.',
    relatedLinks: [
      { label: 'Universities & Partners', href: '/universities' },
      { label: 'Browse Programmes', href: '/courses' },
    ],
  },
  {
    id: 'univ-who-awards',
    category: 'Universities & Institutions',
    question: 'Who awards the degree, diploma, or certificate upon completion?',
    answer:
      'Qualifications are awarded by the respective partner institution offering the programme, subject to fulfilling all academic, assessment, and enrolment requirements.',
    relatedLinks: [
      { label: 'Degree Validity', href: '/degree' },
      { label: 'Certificate Verification', href: '/verify' },
    ],
  },

  // 4. Eligibility & Qualification Requirements
  {
    id: 'elig-requirements-vary',
    category: 'Eligibility & Qualification Requirements',
    question: 'What are the eligibility requirements for applying?',
    answer:
      "Eligibility criteria are programme-specific and depend on the qualification level and academic discipline. For example, Undergraduate and Bachelor's programmes typically require higher secondary completion (10+2 or equivalent), whereas Postgraduate, Master's, and PG Diploma programmes generally require a recognised Bachelor's degree. Certificates and Short Courses may have open or domain-specific prerequisites.",
    relatedLinks: [
      { label: 'Eligibility Guide', href: '/eligibility' },
      { label: 'Browse Programmes', href: '/courses' },
    ],
  },
  {
    id: 'elig-guaranteed-admission',
    category: 'Eligibility & Qualification Requirements',
    question: 'Is admission guaranteed if I meet the minimum eligibility criteria?',
    answer:
      'No. Meeting minimum eligibility criteria allows you to submit an application, but all applications undergo document and academic review before an admission decision is issued.',
    relatedLinks: [{ label: 'Admissions Guide', href: '/admissions' }],
  },

  // 5. Applications & Documents
  {
    id: 'app-how-to-apply',
    category: 'Applications & Documents',
    question: 'How do I apply for a programme online?',
    answer:
      'Select your chosen programme, review its eligibility criteria, sign in or register for a SkillsPath account, complete the online application form, upload the required supporting documents, and submit your application for review.',
    relatedLinks: [
      { label: 'Admissions Guide', href: '/admissions' },
      { label: 'Student Portal', href: '/student' },
    ],
  },
  {
    id: 'app-required-documents',
    category: 'Applications & Documents',
    question: 'What documents are required during the application process?',
    answer:
      'Required documents vary by programme and qualification level, typically including academic transcripts or mark sheets, prior qualification certificates, and valid government-issued identity proof. You can upload and manage documents directly in your application portal.',
    relatedLinks: [{ label: 'Student Applications', href: '/student/applications' }],
  },

  // 6. Fees & Payments
  {
    id: 'fees-how-calculated',
    category: 'Fees & Payments',
    question: 'How are programme tuition fees displayed and charged?',
    answer:
      'Each published programme displays its total tuition fee in supported regional currencies (such as INR, USD, GBP, EUR, and AED) using regional fee schedules. Where fee data is not yet published for a specific offering, it is marked clearly rather than estimated.',
    relatedLinks: [
      { label: 'Fees & Currency Schedule', href: '/fees' },
      { label: 'Tuition Comparison', href: '/program#tuition' },
    ],
  },
  {
    id: 'fees-payment-gateway',
    category: 'Fees & Payments',
    question: 'How are tuition payments processed and verified?',
    answer:
      'After your application is approved for payment, you can initiate payment through the Student Portal. Submitted payments are recorded as pending verification and undergo formal payment verification before enrolment is confirmed and a receipt is issued. Third-party automated gateway integrations are not claimed as live unless explicitly enabled.',
    relatedLinks: [
      { label: 'Student Payments', href: '/student/payments' },
      { label: 'Payment Receipts', href: '/student/receipts' },
    ],
  },
  {
    id: 'fees-emi-scholarships',
    category: 'Fees & Payments',
    question: 'Does SkillsPath guarantee scholarships or EMI financing?',
    answer:
      'No. SkillsPath does not promise scholarships, fee waivers, guaranteed admission, or third-party EMI financing. Tuition must be settled according to the published programme fee schedule and verified before enrolment.',
    relatedLinks: [{ label: 'Fees Overview', href: '/fees' }],
  },

  // 7. Admissions & Enrolment
  {
    id: 'adm-workflow-steps',
    category: 'Admissions & Enrolment',
    question: 'What are the exact stages from application to enrolment?',
    answer:
      'The SkillsPath workflow follows seven steps: 1) Discover programmes, 2) Review eligibility, 3) Apply online, 4) Submit required documents, 5) Complete applicable payment, 6) Payment verification and enrolment confirmation, and 7) Access My Learning.',
    relatedLinks: [
      { label: 'Admission Journey', href: '/program#admission-journey' },
      { label: 'Admissions Guide', href: '/admissions' },
    ],
  },
  {
    id: 'adm-tracking',
    category: 'Admissions & Enrolment',
    question: 'How can I track my application and enrolment status?',
    answer:
      'Once signed in, you can view real-time application status, document review updates, payment verification state, and confirmed enrolments inside your Student Portal.',
    relatedLinks: [
      { label: 'Application Tracking', href: '/student/applications' },
      { label: 'My Enrolments', href: '/student/enrollments' },
    ],
  },

  // 8. My Learning
  {
    id: 'ml-when-unlocked',
    category: 'My Learning',
    question: 'When is My Learning unlocked?',
    answer:
      'My Learning access is strictly conditional on successful payment verification and confirmed enrolment. Submitting an application or initiating a payment does not grant course access until verification and enrolment confirmation are complete.',
    relatedLinks: [
      { label: 'My Learning Courses', href: '/student/courses' },
      { label: 'My Enrolments', href: '/student/enrollments' },
    ],
  },
  {
    id: 'ml-what-is-included',
    category: 'My Learning',
    question: 'What can I access inside My Learning?',
    answer:
      'Once enrolled, you can access your programme modules, structured study materials, assignments, assessments, and academic progress tracking 100% online.',
    relatedLinks: [{ label: 'Learner Experience', href: '/stories' }],
  },

  // 9. Account & Login
  {
    id: 'acc-create-signin',
    category: 'Account & Login',
    question: 'Do I need an account to apply and track my application?',
    answer:
      'Yes. You can browse published programmes and fees without signing in, but you need a SkillsPath learner account to save programmes, submit an application, upload documents, make payments, and access My Learning.',
    relatedLinks: [
      { label: 'Sign In', href: '/login' },
      { label: 'Create Account', href: '/register' },
    ],
  },
  {
    id: 'acc-password-reset',
    category: 'Account & Login',
    question: 'What should I do if I forget my password?',
    answer:
      'Use the Forgot Password page to initiate account recovery for your registered email address, or contact SkillsPath support if you need assistance.',
    relatedLinks: [
      { label: 'Reset Password', href: '/forgot-password' },
      { label: 'Contact Support', href: '/contact' },
    ],
  },

  // 10. Support & Technical Assistance
  {
    id: 'sup-contact-team',
    category: 'Support & Technical Assistance',
    question: 'How can I reach the SkillsPath support team for help?',
    answer:
      'You can submit an enquiry through the Contact page for questions about programme eligibility, document uploads, payment verification status, or technical issues with your account.',
    relatedLinks: [{ label: 'Contact & Support', href: '/contact' }],
  },
  {
    id: 'sup-verify-credential',
    category: 'Support & Technical Assistance',
    question: 'How can employers or institutions verify a SkillsPath credential?',
    answer:
      'Use the Certificate Verification page to check Credential ID formatting and review current verification instructions.',
    relatedLinks: [{ label: 'Certificate Verification', href: '/verify' }],
  },
];
