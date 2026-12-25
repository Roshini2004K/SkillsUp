// Primary and secondary navigation links for Header, Footer & SearchOverlay.
// Every link resolves to a real React Router page.

export const PRIMARY_NAV_LINKS = [
  { label: 'Courses', href: '/courses', matchPrefix: '/courses' },
  { label: 'Admissions', href: '/admissions', matchPrefix: '/admissions' },
  { label: 'Why SkillPath', href: '/about', matchPrefix: '/about' },
];

export const MORE_DROPDOWN_LINKS = [
  { label: 'Explore', href: '/program' },
  { label: 'Alumni Stories', href: '/stories' },
  { label: 'FAQs', href: '/faq' },
  { label: 'Contact', href: '/contact' },
  { label: 'Student Portal', href: '/student' },
];

export const EXPLORE_NAV_ITEMS = [
  {
    href: '/eligibility',
    title: 'Eligibility',
    subtitle: 'MBA & PG Diploma requirements',
    icon: 'shield',
  },
  {
    href: '/fees',
    title: 'Fee Information',
    subtitle: 'Country-based tuition & EMI plans',
    icon: 'briefcase',
  },
  {
    href: '/stories',
    title: 'Student Stories',
    subtitle: 'Alumni career transitions & outcomes',
    icon: 'book',
  },
  {
    href: '/faq',
    title: 'FAQs',
    subtitle: 'Answers on admissions & Smart Campus',
    icon: 'help',
  },
  {
    href: '/privacy',
    title: 'Privacy Policy',
    subtitle: 'Demo storage & data handling notice',
    icon: 'shield',
  },
  {
    href: '/terms',
    title: 'Terms & Conditions',
    subtitle: 'Programme policies & enrolment rules',
    icon: 'book',
  },
  {
    href: '/faculty-info',
    title: 'Faculty & Advisors',
    subtitle: 'Academic mentors & programme leads',
    icon: 'shield',
  },
  {
    href: '/degree',
    title: 'Degree Validity',
    subtitle: 'Accreditation & university recognition',
    icon: 'book',
  },
  {
    href: '/program',
    title: 'Program Overview',
    subtitle: 'Online & hybrid learning structure',
    icon: 'chart',
  },
  {
    href: '/universities',
    title: 'Universities & Partners',
    subtitle: 'Partner institutions & tracks',
    icon: 'book',
  },
  {
    href: '/scholarships',
    title: 'Scholarships & Aid',
    subtitle: 'Financial assistance & 0% EMI info',
    icon: 'briefcase',
  },
  {
    href: '/careers',
    title: 'Careers & Support',
    subtitle: 'Portfolio clinics & career pathways',
    icon: 'briefcase',
  },
  {
    href: '/resources',
    title: 'Resources & Guides',
    subtitle: 'Checklists, outlines & fee planner',
    icon: 'book',
  },
  {
    href: '/verify',
    title: 'Certificate Verification',
    subtitle: 'Credential ID lookup & status',
    icon: 'shield',
  },
];

// Preserved alias for any existing consumers
export const MORE_NAV_ITEMS = EXPLORE_NAV_ITEMS;

export const SEARCH_SECTIONS = [
  { label: 'Our Programs — browse & filter', href: '/courses' },
  { label: 'Admissions & application guide', href: '/admissions' },
  { label: 'Eligibility criteria', href: '/eligibility' },
  { label: 'Fee Information & calculator', href: '/fees' },
  { label: 'Student Stories & alumni', href: '/stories' },
  { label: 'Faculty & Advisors', href: '/faculty-info' },
  { label: 'FAQs', href: '/faq' },
  { label: 'About Us & learning model', href: '/about' },
  { label: 'Degree Validity & recognition', href: '/degree' },
  { label: 'Program Overview', href: '/program' },
  { label: 'Universities & Academic Partners', href: '/universities' },
  { label: 'Scholarships & Financial Aid', href: '/scholarships' },
  { label: 'Careers & Career Support', href: '/careers' },
  { label: 'Resources & Downloads', href: '/resources' },
  { label: 'Certificate Verification', href: '/verify' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Contact & talk to an advisor', href: '/contact' },
];

export const QUICK_SEARCHES = [
  'Executive MBA',
  'Data Analytics',
  'Digital Finance',
  'Digital Marketing',
];
