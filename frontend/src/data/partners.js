// Fictional sample partner companies for the dual-row logo marquee.
// Replace with approved partner logos and written permissions before launch.

export const PARTNERS_HEADER = {
  eyebrow: 'Partners and recognition',
  title: 'Trusted by forward-looking employers and evaluators',
  subtitle:
    'Sample hiring partners, academic distinctions, and accreditation benchmarks illustrating how SkillsPath graduates are recognised.',
  marqueeLabel: 'Sample hiring & industry partners (fictional companies)',
};

export const PARTNER_COMPANIES = [
  {
    id: 'lumora',
    name: 'Lumora',
    sector: 'Cloud Systems · Sample',
    accent: '#4B3BFF',
    mark: 'lumora',
  },
  {
    id: 'kestrel-labs',
    name: 'Kestrel Labs',
    sector: 'Applied AI · Sample',
    accent: '#0E7490',
    mark: 'kestrel',
  },
  {
    id: 'arcline',
    name: 'Arcline',
    sector: 'Global Logistics · Sample',
    accent: '#2B7BF0',
    mark: 'arcline',
  },
  {
    id: 'vantora',
    name: 'Vantora',
    sector: 'Fintech · Sample',
    accent: '#B45309',
    mark: 'vantora',
  },
  {
    id: 'helixa',
    name: 'Helixa',
    sector: 'Life Sciences · Sample',
    accent: '#0F766E',
    mark: 'helixa',
  },
  {
    id: 'brightpath',
    name: 'Brightpath',
    sector: 'Advisory · Sample',
    accent: '#7C3AED',
    mark: 'brightpath',
  },
  {
    id: 'novaris',
    name: 'Novaris',
    sector: 'Clean Energy · Sample',
    accent: '#15803D',
    mark: 'novaris',
  },
  {
    id: 'quanta-bay',
    name: 'Quanta Bay',
    sector: 'Enterprise Data · Sample',
    accent: '#BE185D',
    mark: 'quantabay',
  },
];

// Row 2 uses a shifted order so opposing tracks feel organic and varied.
export const PARTNER_ROW_TWO = [
  PARTNER_COMPANIES[4],
  PARTNER_COMPANIES[5],
  PARTNER_COMPANIES[6],
  PARTNER_COMPANIES[7],
  PARTNER_COMPANIES[0],
  PARTNER_COMPANIES[1],
  PARTNER_COMPANIES[2],
  PARTNER_COMPANIES[3],
];
