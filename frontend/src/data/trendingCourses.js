// Trending courses derived directly from the canonical PROGRAMS catalog
// so titles, durations, total fees, and monthly EMI always match everywhere.

import { getFee, getMonthlyEmi } from './fees.config';
import { PROGRAMS } from './programs';
import { formatCurrencyAmount } from '../services/countryCurrencyService';

const TRENDING_OVERRIDES = [
  {
    slug: 'msc-artificial-intelligence-machine-learning',
    rank: '01',
    seatsLeft: 9,
    totalSeats: 45,
    startDate: '20 Feb 2027',
    rating: 4.9,
    learners: '1,120+',
    skills: ['Deep Learning', 'NLP'],
    tint: 'violet',
    tintBg: '#efeafe',
    accent: '#5b3df5',
    banner: '/images/trending/ai-analytics.webp',
    bannerAlt: 'Applied artificial intelligence and machine learning models',
    icon: 'cpu',
  },
  {
    slug: 'bsc-computer-science-cloud-systems',
    rank: '02',
    seatsLeft: 15,
    totalSeats: 70,
    startDate: '15 Feb 2027',
    rating: 4.8,
    learners: '1,640+',
    skills: ['Algorithms', 'Cloud'],
    tint: 'teal',
    tintBg: '#e1f5ee',
    accent: '#0f6e56',
    banner: '/images/trending/data-analytics.webp',
    bannerAlt: 'Cloud systems and computer science engineering workspace',
    icon: 'cpu',
  },
  {
    slug: 'certificate-strategic-project-leadership',
    rank: '03',
    seatsLeft: 14,
    totalSeats: 50,
    startDate: '01 Mar 2027',
    rating: 4.7,
    learners: '950+',
    skills: ['Agile', 'Delivery'],
    tint: 'coral',
    tintBg: '#faece7',
    accent: '#993c1d',
    banner: '/images/trending/exec-mba.webp',
    bannerAlt: 'Strategic project leadership collaboration',
    icon: 'briefcase',
  },
  {
    slug: 'short-course-performance-marketing-analytics',
    rank: '04',
    seatsLeft: 11,
    totalSeats: 40,
    startDate: '10 Mar 2027',
    rating: 4.7,
    learners: '780+',
    skills: ['Growth', 'Attribution'],
    tint: 'pink',
    tintBg: '#fbeaf0',
    accent: '#993556',
    banner: '/images/trending/marketing.webp',
    bannerAlt: 'Performance marketing and growth analytics sprint',
    icon: 'megaphone',
  },
];

export const TRENDING_COURSES = TRENDING_OVERRIDES.map((item) => {
  const program =
    PROGRAMS.find((p) => (item.slug && p.slug === item.slug) || p.id === item.programId) || null;
  if (!program) {
    return {
      ...item,
      slug: item.slug,
      university: '',
      degree: '',
      hybrid: false,
      title: item.slug,
      meta: '',
      fee: 0,
      months: 12,
      price: '',
      emi: '',
      href: `/courses/${item.slug}`,
    };
  }
  const fee = getFee(program.id, 'INR');
  const monthly = getMonthlyEmi(program.id, 'INR');
  return {
    ...item,
    slug: program.slug,
    university: program.university,
    degree: program.degree,
    hybrid: program.hybrid,
    title: program.title,
    meta: `${program.degree} · ${program.months} months`,
    fee,
    months: program.months,
    price: formatCurrencyAmount(fee, 'INR'),
    emi: `${formatCurrencyAmount(monthly, 'INR')}/mo`,
    href: `/courses/${program.slug}`,
  };
});
