// Primary and secondary navigation links for Header & SearchOverlay.
// Every anchor target corresponds to a real section ID in the DOM.

export const PRIMARY_NAV_LINKS = [
  { label: 'Admissions', href: '#admissions', sectionId: 'admissions' },
  { label: 'Fees', href: '#fees', sectionId: 'fees' },
  { label: 'Contact', href: '#apply', sectionId: 'apply' },
];

export const MORE_NAV_ITEMS = [
  {
    href: '#learning',
    sectionId: 'learning',
    title: 'Learning experience',
    subtitle: 'How classes and support work',
    icon: 'book',
  },
  {
    href: '#alumni',
    sectionId: 'alumni',
    title: 'Careers and alumni',
    subtitle: 'Outcomes and success stories',
    icon: 'briefcase',
  },
  {
    href: '#about',
    sectionId: 'about',
    title: 'About and accreditation',
    subtitle: 'Degree validity and recognition',
    icon: 'shield',
  },
  {
    href: '#faq',
    sectionId: 'faq',
    title: 'FAQ',
    subtitle: 'Answers to common questions',
    icon: 'help',
  },
];

export const SEARCH_SECTIONS = [
  { label: 'Admissions and how to apply', href: '#admissions' },
  { label: 'Fees and EMI calculator', href: '#fees' },
  { label: 'Scholarships and financing', href: '#fees' },
  { label: 'Degree validity and accreditation', href: '#about' },
  { label: 'Curriculum and how learning works', href: '#learning' },
  { label: 'Careers and alumni outcomes', href: '#alumni' },
  { label: 'Frequently asked questions', href: '#faq' },
  { label: 'Talk to an advisor', href: '#apply' },
];

export const QUICK_SEARCHES = [
  'Executive MBA',
  'Data Analytics',
  'Fees and EMI',
  'Admissions',
];
