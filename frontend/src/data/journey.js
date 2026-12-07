// Content for <JourneySection />. Edit text, hours, or colours here.

export const JOURNEY_STEPS = [
  {
    title: 'Apply',
    description: 'Choose a program and complete the application.',
    color: '#1d4ed8',
    stroke: '#93c5fd',
  },
  {
    title: 'Learn',
    description: 'Access learning resources and academic sessions.',
    color: '#0f766e',
    stroke: '#5eead4',
  },
  {
    title: 'Practise',
    description: 'Develop knowledge through projects and assessments.',
    color: '#c2410c',
    stroke: '#fdba74',
  },
  {
    title: 'Progress',
    description: 'Track academic development and complete program requirements.',
    color: '#6d28d9',
    stroke: '#c4b5fd',
  },
];

// `hours` sizes each donut segment; `color` is shared by the segment, row swatch, and accent.
export const WEEKLY_ACTIVITIES = [
  {
    label: 'Live evening classes',
    detail: '2 sessions',
    hours: 3,
    color: '#2563eb',
    textColor: '#1d4ed8',
    bg: '#eff6ff',
  },
  {
    label: 'Weekend recordings',
    detail: 'any time',
    hours: 3,
    color: '#0d9488',
    textColor: '#0f766e',
    bg: '#f0fdfa',
  },
  {
    label: 'Group project check-in',
    detail: '1 session',
    hours: 1.5,
    color: '#ea580c',
    textColor: '#c2410c',
    bg: '#fff7ed',
  },
  {
    label: 'Mentor office hour',
    detail: '1 hour',
    hours: 1,
    color: '#7c3aed',
    textColor: '#6d28d9',
    bg: '#f5f3ff',
  },
];

// Text shown in the centre of the donut.
export const WEEKLY_TOTAL = { value: '8–10', label: 'hours a week' };
