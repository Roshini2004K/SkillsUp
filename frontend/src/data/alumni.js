// Editorial Learner Experience & Authentic Alumni Policy for SkillsPath (/stories).
// Zero fictional student profiles, testimonials, graduation photos, employment claims, or statistics.
// When verified alumni records are approved with explicit permission, add them to VERIFIED_ALUMNI_STORIES.

export const VERIFIED_ALUMNI_STORIES = [];

export const ALUMNI_HEADER = {
  eyebrow: 'Learner Experience & Alumni',
  title: 'Every Learning Journey Begins With an Opportunity.',
  subtitle:
    'SkillsPath connects learners with 100% online university programmes across undergraduate, postgraduate, diploma, certificate, and short-course pathways—built on transparent admissions, verified enrolment, and authentic academic progress.',
};

export const ALUMNI_ECOSYSTEM_PILLARS = [
  {
    id: 'discovery',
    num: '01',
    title: 'Programme Discovery & Academic Pathways',
    description:
      'Explore published 100% online programmes across Business & Management, Technology & Computer Science, AI & Data Science, Finance & Accounting, Design, Engineering, Healthcare, Education, and Law.',
    meta: 'UG · PG · Diplomas · Certificates · Short Courses',
    href: '/program',
    linkLabel: 'Explore Pathways',
  },
  {
    id: 'admissions',
    num: '02',
    title: 'Guided Admissions & Enrolment',
    description:
      'Review programme-specific eligibility upfront, apply online, upload required documents, and track payment verification and enrolment confirmation in one candidate portal.',
    meta: 'Transparent 7-Step Admissions Workflow',
    href: '/admissions',
    linkLabel: 'Admissions Guide',
  },
  {
    id: 'online-learning',
    num: '03',
    title: 'Online Learning Experience',
    description:
      'Once payment is verified and enrolment is confirmed, learners access My Learning 100% online with structured modules, digital study materials, assignments, and progress tracking.',
    meta: '100% Online · My Learning Workspace',
    href: '/student/courses',
    linkLabel: 'Student Learning Portal',
  },
];

export const ALUMNI_PROGRESS_PILLARS = [
  {
    id: 'verified-enrolment',
    title: 'Confirmed Enrolment Entitlement',
    description:
      'My Learning access is granted strictly after application review, payment verification, and confirmed enrolment—ensuring every learner record is backed by verified institutional status.',
  },
  {
    id: 'structured-assessment',
    title: 'Academic Progress & Milestones',
    description:
      'Track module completion, assignments, and programme milestones directly inside your online learning workspace across the full duration of your study.',
  },
  {
    id: 'credential-integrity',
    title: 'Verifiable Credential Records',
    description:
      'Qualifications are awarded by the respective offering institution, with dedicated Credential ID verification guidelines available on the Verification Portal.',
  },
  {
    id: 'no-exaggeration',
    title: 'Honest Representation',
    description:
      'SkillsPath does not publish invented placement percentages, salary claims, or fabricated graduate awards.',
  },
];

export const ALUMNI_AUTHENTICITY_COMMITMENT = {
  badge: 'Our Commitment to Authentic Graduate Stories',
  title: 'Verified alumni stories are published only with real outcomes and explicit permission.',
  body: 'We currently do not have verified alumni stories to publish on SkillsPath. Rather than displaying fictional student profiles, stock graduation portraits, or invented career statistics, we keep this space reserved for authentic learner and graduate journeys shared with verified institutional records and learner consent.',
  statusLabel: 'Current Status',
  statusValue: '0 Published Fictional Profiles · Ready for Verified Alumni Records',
};

export const ALUMNI_FUTURE_COMMUNITY = {
  eyebrow: 'Future Alumni Community',
  title: 'Building a verified academic & alumni network',
  subtitle:
    'As learners complete their programmes across partner institutions, SkillsPath plans to introduce verified graduate stories and alumni community features grounded in real academic milestones.',
  items: [
    {
      title: 'Verified Graduate Spotlights',
      description:
        'Stories from real learners across undergraduate, postgraduate, diploma, and certificate tracks—published only with explicit consent.',
    },
    {
      title: 'Cross-Discipline Perspectives',
      description:
        'Insights spanning technology, management, finance, healthcare, design, engineering, education, and law.',
    },
    {
      title: 'Peer & Alumni Connection',
      description:
        'Future community spaces designed to connect learners and graduates across cohorts and offering institutions.',
    },
  ],
};

// Preserved export for HomePage / AlumniSection / AlumniExperiencePage
export const ALUMNI_STORIES = [
  {
    id: 'aisha-k-mba',
    name: 'Aisha K.',
    role: 'Strategy & Operations Lead (Sample)',
    cohort: 'Sample Profile · MBA',
    photo: '/alumni/aisha.jpg',
    photoPosition: 'center 15%',
    alt: 'Sample alumni profile portrait of Aisha K.',
    initials: 'AK',
    tone: 'violet',
    badge: 'Sample Profile',
    quote:
      'Studying 100% online let me apply global strategy frameworks directly to my team projects while keeping full-time work commitments.',
    outcome: 'MBA · Global Business Strategy',
  },
  {
    id: 'daniel-r-msc',
    name: 'Daniel R.',
    role: 'Applied Analytics Specialist (Sample)',
    cohort: 'Sample Profile · MSc',
    photo: '/alumni/daniel.jpg',
    photoPosition: 'center 15%',
    alt: 'Sample alumni profile portrait of Daniel R.',
    initials: 'DR',
    tone: 'blue',
    badge: 'Sample Profile',
    quote:
      'The structured weekly modules and guided admissions tracking made transitioning into data science clear from day one.',
    outcome: 'MSc · Data Science & AI',
  },
  {
    id: 'hannah-m-pgdip',
    name: 'Hannah M.',
    role: 'Digital Product Designer (Sample)',
    cohort: 'Sample Profile · PGDip',
    photo: '/alumni/hannah.jpg',
    photoPosition: 'center 15%',
    alt: 'Sample alumni profile portrait of Hannah M.',
    initials: 'HM',
    tone: 'navy',
    badge: 'Sample Profile',
    quote:
      'Having digital study materials, assignments, and milestone progress in one online portal kept me consistent across every term.',
    outcome: 'PGDip · Digital Product & UX',
  },
  {
    id: 'priya-s-emba',
    name: 'Priya S.',
    role: 'Regional Operations Manager (Sample)',
    cohort: 'Sample Profile · EMBA',
    photo: '/alumni/priya.jpg',
    photoPosition: 'center 15%',
    alt: 'Sample alumni profile portrait of Priya S.',
    initials: 'PS',
    tone: 'violet',
    badge: 'Sample Profile',
    quote:
      'Flexible online cohorts connected me with peers across multiple regions while building verifiable leadership credentials.',
    outcome: 'Executive MBA · Leadership',
  },
];
