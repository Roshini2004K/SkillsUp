import slide1 from '../assets/hero/slide-1.png';

export const ADMISSION_HERO = {
  badge: 'ADMISSIONS | YOUR JOURNEY STARTS HERE',
  title: 'Find the Right Programme. Build Your Future.',
  subtitle:
    'Explore undergraduate, postgraduate, diploma and professional programmes offered through our partner institutions. Compare programme details, review admission requirements and apply through the SkillsPath platform.',
  supportingText: 'Explore available programmes and begin your application when you are ready.',
  primaryCta: 'Explore Programmes',
  secondaryCta: 'Apply for Admission',
  image: slide1,
  fallbackImage: slide1,
  imageAlt: 'Applicant preparing for online higher-education admission',
};

export const PROGRAMME_CATEGORIES = [
  {
    id: 'MBA',
    categoryTag: 'Category: Business & Management',
    modeTag: 'Learning Mode: 100% Online',
    title: 'Business & Management',
    description:
      'Develop leadership, management and business decision-making capabilities for a changing professional world.',
    ctaLabel: 'Explore Business Programmes',
    ctaVariant: 'primary',
    image: '/images/trending/exec-mba.webp',
    fallbackImage: '/images/trending/exec-mba.webp',
    imageAlt: 'MBA learners discussing business management concepts',
  },
  {
    id: 'Diploma',
    categoryTag: 'Category: Technology & AI',
    modeTag: 'Learning Mode: 100% Online',
    title: 'Technology & AI Programmes',
    description:
      'Build knowledge in computing, software development, artificial intelligence, data science and digital innovation.',
    ctaLabel: 'Explore Technology Programmes',
    ctaVariant: 'outline',
    image: '/images/trending/data-analytics.webp',
    fallbackImage: '/images/trending/data-analytics.webp',
    imageAlt: 'Learner studying in a structured hybrid diploma programme',
  },
];

export const ADMISSION_STAGES = [
  {
    n: '01',
    phase: 'Step 01',
    icon: 'explore',
    title: 'Programme Selection',
    desc: 'Explore available programmes, compare active university offerings and choose the intake that suits your goals.',
    spotlightDesc: 'Explore available programmes, compare active university offerings and choose the intake that suits your goals.',
    image: '/images/trending/exec-mba.webp',
    imageAlt: 'Prospective learner browsing published programmes',
  },
  {
    n: '02',
    phase: 'Step 02',
    icon: 'edit_document',
    title: 'Application Submission',
    desc: 'Create your learner account, complete your application and save your progress whenever needed.',
    image: '/images/auth-student-illustration.png',
    imageAlt: 'Applicant completing online admission application',
  },
  {
    n: '03',
    phase: 'Step 03',
    icon: 'verified_user',
    title: 'Document & Eligibility Verification',
    desc: 'Upload the required documents. Your academic profile and supporting documents are reviewed for eligibility and completeness.',
    image: '/images/trending/data-analytics.webp',
    imageAlt: 'Academic documents and transcripts under verification',
  },
  {
    n: '04',
    phase: 'Step 04',
    icon: 'fact_check',
    title: 'Institution Recommendation',
    desc: 'The assigned partner institution reviews your application and submits its admission recommendation.',
    image: '/images/about-hero-bg.jpg',
    imageAlt: 'Partner institution team reviewing admission application',
  },
  {
    n: '05',
    phase: 'Step 05',
    icon: 'how_to_reg',
    title: 'Final Admission Approval',
    desc: "SkillsPath Super Admin reviews the institution's recommendation and communicates the final admission decision.",
    image: '/images/trending/ai-analytics.webp',
    imageAlt: 'SkillsPath Super Admin issuing final admission approval',
  },
  {
    n: '06',
    phase: 'Step 06',
    icon: 'payments',
    title: 'Payment Verification & Enrolment',
    desc: 'Follow the payment instructions provided after approval. Once payment is successfully verified, your enrolment is confirmed and your programme becomes available in My Learning.',
    image: '/images/trending/fintech.webp',
    imageAlt: 'Payment verification and confirmed learner enrolment',
  },
];

export const ELIGIBILITY_ITEMS = [
  {
    icon: 'school',
    title: 'Previous Academic Qualification (Sample / Demo)',
    desc: 'Relevant prior educational qualification as defined for the chosen programme.',
  },
  {
    icon: 'description',
    title: 'Certificates & Marksheets (Sample / Demo)',
    desc: 'Relevant academic certificates and marksheets for verification.',
  },
  {
    icon: 'fact_check',
    title: 'Programme-Specific Criteria (Sample / Demo)',
    desc: 'Additional programme-specific requirements, where applicable.',
  },
];

export const DOCUMENTS_CHECKLIST = [
  { icon: 'badge', label: 'Government-issued identity proof', mandatory: true, wide: false },
  { icon: 'portrait', label: 'Recent passport-size photograph', mandatory: true, wide: false },
  { icon: 'workspace_premium', label: 'Previous academic certificates', mandatory: true, wide: false },
  { icon: 'receipt_long', label: 'Academic marksheets or transcripts', mandatory: true, wide: false },
  {
    icon: 'folder_open',
    label: 'Work experience or additional supporting documents',
    mandatory: false,
    wide: true,
  },
];

export const ADMISSION_COUNTRIES = [
  { code: 'IN', label: 'India (+91)', dialCode: '+91' },
  { code: 'US', label: 'United States (+1)', dialCode: '+1' },
  { code: 'GB', label: 'United Kingdom (+44)', dialCode: '+44' },
  { code: 'AE', label: 'United Arab Emirates (+971)', dialCode: '+971' },
  { code: 'SG', label: 'Singapore (+65)', dialCode: '+65' },
];

export const ADMISSION_FAQS = [
  {
    q: 'How do I apply through SkillsPath?',
    a: 'Explore the published programmes, select one with an active partner university offering and click Apply Now. Sign in or create an account, complete your application and submit the required documents.',
  },
  {
    q: 'Does selecting a programme mean I have been admitted?',
    a: 'No. Programme selection and application submission do not guarantee admission. Your application must pass institution review and receive final SkillsPath Super Admin approval.',
  },
  {
    q: 'Can I save my application and continue later?',
    a: 'Yes. You can save an application draft and return to complete it through your Learner Portal.',
  },
  {
    q: 'Which documents are required?',
    a: 'Document requirements depend on the selected programme and institution. The application page displays the applicable document categories.',
  },
  {
    q: 'How is my eligibility checked?',
    a: 'Your academic qualifications, supporting documents and applicable programme requirements are reviewed during the admission process.',
  },
  {
    q: 'Who reviews my application?',
    a: 'The assigned partner Institution Admin reviews your application and submits a recommendation. SkillsPath Super Admin makes the final admission decision.',
  },
  {
    q: 'When do I need to pay?',
    a: 'Payment instructions are provided after final admission approval. Payment verification must be completed before enrolment is confirmed.',
  },
  {
    q: 'Can I pay online using a card or payment gateway?',
    a: 'Live payment gateway checkout is not currently available. Follow the settlement instructions provided for your approved application.',
  },
  {
    q: 'When will my programme appear in My Learning?',
    a: 'Your programme becomes available in My Learning after successful payment verification and confirmed enrolment.',
  },
  {
    q: 'How can I track my application?',
    a: 'Sign in to your Learner Portal and open My Applications to view your application status and progress.',
  },
  {
    q: 'What if my selected programme has no active intake?',
    a: 'You can review its published details, but you cannot submit a full application until an active, approved partner offering becomes available. You may submit an enquiry to request further information.',
  },
  {
    q: 'How can I contact SkillsPath?',
    a: 'Use the Quick Admission Enquiry form or the Contact Page for assistance.',
  },
];

export const ADMISSIONS_FOOTER_BRAND = {
  name: 'SkillsPath',
  tagline: 'SkillsPath – Explore academic and professional learning opportunities through our partner institutions.',
  copyright: '© 2026 SkillsPath. All rights reserved.',
};

export const ADMISSIONS_FOOTER_COLUMNS = [
  {
    heading: 'Courses & Programmes',
    links: [
      { label: 'Undergraduate Programmes', href: '/courses?programmeLevel=UG' },
      { label: 'Postgraduate Programmes', href: '/courses?programmeLevel=PG' },
      { label: 'Diploma Programmes', href: '/courses?programmeLevel=Diploma' },
      { label: 'Professional Certificates', href: '/courses?programmeLevel=Certificate' },
      { label: 'All Programmes', href: '/courses' },
    ],
  },
  {
    heading: 'Admissions',
    links: [
      { label: 'Admission Process', href: '#how-admission-works' },
      { label: 'Eligibility', href: '/eligibility' },
      { label: 'Fees', href: '/fees' },
      { label: 'Application Tracking', href: '#tracking-and-support' },
      { label: 'Frequently Asked Questions', href: '#faq-section' },
    ],
  },
  {
    heading: 'Explore SkillsPath',
    links: [
      { label: 'About SkillsPath', href: '/about' },
      { label: 'Partner Institutions', href: '/universities' },
      { label: 'Contact & Support', href: '/contact' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Terms & Conditions', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
];
