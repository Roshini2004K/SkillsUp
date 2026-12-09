// Sample alumni stories for Learnsphere University.
// Place approved portraits in /public/alumni/ (only with explicit permission)
// and set `photo` to '/alumni/priya.jpg', '/alumni/daniel.jpg', '/alumni/aisha.jpg'.
// When `photo` is empty or unavailable, <AlumniPhoto /> renders a neutral illustrated placeholder.

export const ALUMNI_HEADER = {
  eyebrow: 'Alumni stories',
  title: 'Graduates advancing across industries',
  subtitle:
    'Illustrative learner profiles showing how professionals balance evening study with career planning. All profiles, names and outcomes below are fictional sample previews.',
};

export const ALUMNI_STORIES = [
  {
    id: 'priya-sharma',
    name: 'Priya S. (Sample)',
    role: 'Operations Manager · UAE',
    cohort: 'Online MBA · Sample',
    photo: '/alumni/priya.jpg',
    alt: 'Portrait of Priya S., sample Online MBA alumnus',
    initials: 'PS',
    tone: 'violet',
    badge: 'Sample story · Unverified',
    quote:
      'The live evening classes fit cleanly around my shift schedule. I stepped into a regional operations role before my final term wrapped up.',
    outcome: 'Promoted to Operations Manager · Sample',
  },
  {
    id: 'daniel-mensah',
    name: 'Daniel M. (Sample)',
    role: 'Senior Business Analyst · Canada',
    cohort: 'MBA Analytics · Sample',
    photo: '/alumni/daniel.jpg',
    alt: 'Portrait of Daniel M., sample MBA Analytics alumnus',
    initials: 'DM',
    tone: 'blue',
    badge: 'Sample story · Unverified',
    quote:
      'My capstone project gave me an end-to-end analytics case study I could walk hiring panels through with complete confidence.',
    outcome: 'Transitioned into Analytics · Sample',
  },
  {
    id: 'aisha-hassan',
    name: 'Aisha H. (Sample)',
    role: 'Product Delivery Lead · UK',
    cohort: 'PG Diploma Management · Sample',
    photo: '/alumni/aisha.jpg',
    photoPosition: 'center top',
    alt: 'Portrait of Aisha H., sample PG Diploma alumnus',
    initials: 'AH',
    tone: 'navy',
    badge: 'Sample story · Unverified',
    quote:
      'Transparent tuition, 0% monthly instalments, and responsive academic advisors made enrolling the easiest career decision I have made.',
    outcome: 'Expanded to UK Team Lead · Sample',
  },
];
