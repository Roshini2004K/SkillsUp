// Copy and configuration for Degree Validity, Contact / Advisor section,
// shared Navbar, and dark blue Footer.

import { CONTACT_INFO } from './contact';
import { PROGRAMS } from './programs';

export const BRAND = {
  name: 'SkillsPath University',
  shortName: 'SkillsPath',
  tagline: 'Online degrees and postgraduate diplomas built for working professionals.',
  copyright: '© 2026 SkillsPath University (Sample demonstration site). All rights reserved.',
};

export const NAVBAR_CONFIG = {
  links: [
    { label: 'Home', href: '/', route: '/' },
    { label: 'Courses', href: '/courses', route: '/courses', hasDropdown: true },
    { label: 'About', href: '/about', route: '/about' },
    { label: 'Contact', href: '/contact', route: '/contact' },
  ],
  loginLabel: 'Login',
  loginHref: '/login',
  ctaLabel: 'Apply Now',
  ctaHref: '/apply',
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
      description: 'Evaluated by credential agencies for international academic and career recognition (sample).',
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
      description: 'Awarded by the partner university with full online verification (sample).',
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
    'Speak with an admissions advisor about course fit, credit options, 0% financing, or enrollment steps.',
  highlights: [
    '15-minute personal guidance call',
    'Eligibility & financing overview',
    'No obligation · replies within 1 business day',
  ],
  whatsappAvailable: CONTACT_INFO.whatsappAvailable,
  whatsappLabel: CONTACT_INFO.whatsappLabel,
  whatsappHref: CONTACT_INFO.whatsappHref,
  whatsappFallbackNote: CONTACT_INFO.whatsappFallbackNote,
  formTitle: 'Enrollment & Callback Enquiry (Local Preview)',
  formSubtitle:
    'Complete 3 quick steps to validate and save an enquiry preview in your browser. Backend submission is not yet connected.',
  submitLabel: 'Save preview enquiry',
  submittingLabel: 'Saving locally…',
  retryLabel: 'Try again',
  successTitle: 'Enquiry saved locally (preview only)',
  successMessage:
    'No message was sent to a server yet. Your enquiry details were validated and saved in this browser only until the PHP backend API is connected.',
  resetLabel: 'Prepare another enquiry',
  countries: CONTACT_INFO.countries,
  callTimes: CONTACT_INFO.callTimes,
  programOptions: PROGRAMS.map((p) => p.title),
};

export const FOOTER_COLUMNS = [
  {
    heading: 'Courses & Partners',
    links: [
      { label: PROGRAMS[0].title, href: `/courses/${PROGRAMS[0].slug}` },
      { label: PROGRAMS[3].title, href: `/courses/${PROGRAMS[3].slug}` },
      { label: 'All Courses & Filters', href: '/courses' },
      { label: 'Universities & Partners', href: '/universities' },
    ],
  },
  {
    heading: 'Explore',
    links: [
      { label: 'Admissions & Eligibility', href: '/admissions' },
      { label: 'Fees & Scholarships', href: '/scholarships' },
      { label: 'Careers & Support', href: '/careers' },
      { label: 'Resources & Guides', href: '/resources' },
      { label: 'Verify Certificate', href: '/verify' },
    ],
  },
  {
    heading: 'Support & Legal',
    links: [
      { label: 'About SkillsPath', href: '/about' },
      { label: 'Contact & Advisors', href: '/contact' },
      { label: 'Student Stories & FAQ', href: '/stories' },
      { label: 'Terms & Conditions', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
];
