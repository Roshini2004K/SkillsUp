// Trending courses derived directly from the canonical PROGRAMS catalog
// so titles, durations, total fees, and monthly EMI always match everywhere.

import { getFee, getMonthlyEmi } from './fees.config';
import { PROGRAMS } from './programs';
import { formatCurrencyAmount } from '../services/countryCurrencyService';

const TRENDING_OVERRIDES = [
  {
    programId: 0,
    rank: '01',
    seatsLeft: 12,
    totalSeats: 60,
    startDate: '15 Jan 2027',
    rating: 4.8,
    learners: '2,400+',
    skills: ['Leadership', 'Strategy'],
    tint: 'violet',
    tintBg: '#efeafe',
    accent: '#5b3df5',
    banner: '/images/trending/exec-mba.webp',
    bannerAlt: 'Executives collaborating on business strategy for the Executive MBA programme',
    icon: 'briefcase',
  },
  {
    programId: 1,
    rank: '02',
    seatsLeft: 8,
    totalSeats: 50,
    startDate: '22 Jan 2027',
    rating: 4.7,
    learners: '1,850+',
    skills: ['Fintech', 'Risk'],
    tint: 'teal',
    tintBg: '#e1f5ee',
    accent: '#0f6e56',
    banner: '/images/trending/fintech.webp',
    bannerAlt: 'Digital banking and fintech analytics charts for the Digital Finance MBA',
    icon: 'coins',
  },
  {
    programId: 2,
    rank: '03',
    seatsLeft: 18,
    totalSeats: 80,
    startDate: '05 Feb 2027',
    rating: 4.6,
    learners: '3,100+',
    skills: ['Python', 'SQL'],
    tint: 'blue',
    tintBg: '#e6f1fb',
    accent: '#185fa5',
    banner: '/images/trending/data-analytics.webp',
    bannerAlt: 'Data visualisations and SQL dashboards for the PG Diploma in Data Analytics',
    icon: 'chart',
  },
  {
    programId: 3,
    rank: '04',
    seatsLeft: 6,
    totalSeats: 40,
    startDate: '12 Feb 2027',
    rating: 4.9,
    learners: '980+',
    skills: ['Machine learning', 'AI'],
    tint: 'coral',
    tintBg: '#faece7',
    accent: '#993c1d',
    banner: '/images/trending/ai-analytics.webp',
    bannerAlt: 'Artificial intelligence and machine learning models for the Business Analytics and AI MBA',
    icon: 'cpu',
  },
  {
    programId: 4,
    rank: '05',
    seatsLeft: 21,
    totalSeats: 60,
    startDate: '01 Mar 2027',
    rating: 4.6,
    learners: '1,420+',
    skills: ['Branding', 'Digital'],
    tint: 'pink',
    tintBg: '#fbeaf0',
    accent: '#993556',
    banner: '/images/trending/marketing.webp',
    bannerAlt: 'Creative brand strategy and digital campaign planning for the Marketing MBA',
    icon: 'megaphone',
  },
];

export const TRENDING_COURSES = TRENDING_OVERRIDES.map((item) => {
  const program = PROGRAMS.find((p) => p.id === item.programId) || PROGRAMS[0];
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
