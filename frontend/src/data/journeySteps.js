// Data for <JourneySteps /> ("Your Journey Starts Here" – Ascending steps).
// Edit step titles, descriptions, icon keys, or heights here.
// Built-in icon keys: 'compass' | 'document' | 'laptop' | 'cap'

export const JOURNEY_STEPS_HEADER = {
  eyebrow: 'YOUR JOURNEY STARTS HERE',
  heading: 'From Your First Step to Your Next Big Achievement',
  description:
    'Your educational journey should fit your ambitions and lifestyle. Explore university programmes, learn flexibly, gain practical experience and move closer to your career goals.',
  goalLabel: 'Your goal',
};

export const JOURNEY_STEPS_DATA = [
  {
    number: '01',
    title: 'Discover Your Programme',
    description:
      'Explore programmes offered by recognised universities and institutions. Compare qualifications, specialisations and learning formats to find the right programme for your ambitions.',
    icon: 'compass',
    minHeight: 310,
    tone: 'step-1',
    colorVar: 'var(--c1)',
  },
  {
    number: '02',
    title: 'Enrol & Get Started',
    description:
      'Complete your application, submit the required documents and secure your admission. Get access to your learning portal and academic resources.',
    icon: 'document',
    minHeight: 360,
    tone: 'step-2',
    colorVar: 'var(--c2)',
  },
  {
    number: '03',
    title: 'Learn & Experience',
    description:
      'Attend live online classes, access recorded lectures and participate in academic sessions. Learn through assignments, projects and interactive activities.',
    icon: 'laptop',
    minHeight: 410,
    tone: 'step-3',
    colorVar: 'var(--c3)',
  },
  {
    number: '04',
    title: 'Achieve & Advance',
    description:
      'Complete your academic requirements, track your progress and earn your university qualification. Build the knowledge and confidence to take your career forward.',
    icon: 'cap',
    minHeight: 460,
    tone: 'step-4',
    colorVar: 'var(--c4)',
  },
];
