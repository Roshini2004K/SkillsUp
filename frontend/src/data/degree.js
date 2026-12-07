// Copy and configuration for Page 1 ("Aurora light" – DegreePage),
// AuroraClosingSections, shared Navbar, and Footer.
// Program options and contact info are derived from single sources of truth.

import { CONTACT_INFO } from './contact';
import { PROGRAMS } from './programs';

export const BRAND = {
  name: 'SkillsPath University',
  shortName: 'SkillsPath',
  tagline: 'UGC-entitled online degrees and postgraduate diplomas built for working professionals.',
  copyright: '© 2026 SkillsPath University (Sample demonstration site). All rights reserved.',
};

export const NAVBAR_CONFIG = {
  links: [
    { label: 'Explore Programs', href: '/program', hash: '#curriculum', route: '/program', hasDropdown: true },
    { label: 'Degree Validity', href: '/degree', hash: '#validity', route: '/degree' },
    { label: 'Admissions', href: '/#admissions', hash: '#admissions', route: '/' },
    { label: 'Fees', href: '/program#fees', hash: '#fees', route: '/program' },
    { label: 'Contact', href: '/degree#contact', hash: '#contact', route: '/degree' },
  ],
  loginLabel: 'Login',
  loginHref: '/degree#contact',
  ctaLabel: 'Apply Now',
  ctaHref: '/degree#contact',
};

export const DEGREE_VALIDITY = {
  pill: 'Degree Validity',
  title: 'A degree you can prove anywhere',
  subtitle: 'Employers and universities can verify every degree online.',
  features: [
    {
      id: 'wes',
      icon: 'globe',
      tone: 'violet-blue',
      title: 'Recognised abroad',
      description: 'Evaluated by WES for use in Canada and the USA (sample).',
    },
    {
      id: 'verify',
      icon: 'shield',
      tone: 'blue-cyan',
      title: 'Verify in seconds',
      description: 'Employers enter a verification ID on our website.',
    },
    {
      id: 'ugc',
      icon: 'building',
      tone: 'violet-pink',
      title: 'Same standing as campus degrees',
      description: "Awarded under the university's UGC entitlement (sample).",
    },
  ],
};

export const SAMPLE_CERTIFICATE = {
  verifiedLabel: 'Verified',
  university: 'SKILLSPATH UNIVERSITY',
  degreeTitle: 'Master of Business Administration',
  statement:
    'This is to certify that Sample Learner has completed all academic requirements of the program.',
  footerNote: 'Sample certificate · Verification ID SP-0000',
};

export const ADVISOR_SECTION = {
  pill: 'Talk to an Advisor',
  titleStart: "Ready to start? Let's plan your ",
  titleAccent: 'next step.',
  subtitle:
    'Speak with an admissions advisor about program fit, credit transfer, 0% financing, or international degree verification.',
  highlights: [
    '15-minute personal guidance call',
    'Eligibility & scholarship check',
    'No obligation · replies within 1 business day',
  ],
  whatsappLabel: CONTACT_INFO.whatsappLabel,
  whatsappHref: CONTACT_INFO.whatsappHref,
  formTitle: 'Request a call back',
  formSubtitle: 'Complete 3 quick steps to schedule your sample consultation.',
  submitLabel: 'Submit request',
  submittingLabel: 'Sending request…',
  retryLabel: 'Try again',
  successTitle: 'Callback request received',
  successMessage:
    'Thank you! An academic advisor will reach out during your preferred call window.',
  resetLabel: 'Submit another enquiry',
  countries: CONTACT_INFO.countries,
  callTimes: CONTACT_INFO.callTimes,
  programOptions: PROGRAMS.map((p) => p.title),
};

export const FOOTER_COLUMNS = [
  {
    heading: 'Programs',
    links: [
      { label: PROGRAMS[0].title, href: '/program#curriculum' },
      { label: PROGRAMS[3].title, href: '/program#fees' },
      { label: 'PG Diplomas', href: '/program#fees' },
      { label: 'Faculty & Mentors', href: '/program#faculty' },
    ],
  },
  {
    heading: 'Admissions',
    links: [
      { label: 'Degree Validity', href: '/degree#validity' },
      { label: 'How to Apply', href: '/#admissions' },
      { label: 'Fees & 0% EMI', href: '/program#fees' },
      { label: 'Alumni Stories', href: '/program#alumni' },
    ],
  },
  {
    heading: 'Contact',
    links: [
      { label: 'Talk to an Advisor', href: '/degree#contact' },
      { label: CONTACT_INFO.emailLabel, href: CONTACT_INFO.emailHref },
      { label: CONTACT_INFO.phoneLabel, href: CONTACT_INFO.phoneHref },
      { label: 'Verify a Degree (SP-0000)', href: '/degree#validity' },
    ],
  },
];
