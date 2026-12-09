// Content for /about ("About SkillsPath") built strictly from existing project details
// without inventing unverified institutional awards or accreditation claims.

import { PROGRAM_UNIVERSITIES, PROGRAMS } from './programs';

export const ABOUT_CONTENT = {
  eyebrow: 'About SkillsPath',
  title: 'Flexible higher education built around working lives',
  subtitle:
    'SkillsPath connects working professionals and graduates with structured online and hybrid MBA and postgraduate diploma programmes from partner universities.',
  overviewParagraphs: [
    'Advancing your career should not require stepping away from your job or relocating across cities. Every programme listed on SkillsPath combines live evening faculty instruction, on-demand recordings on LearnSpace, and applied capstone projects.',
    'From transparent 0% monthly EMI tuition plans to dedicated advisor guidance from registration through graduation, our platform keeps every academic step clear and accessible.',
  ],
  vision: {
    label: 'Our Vision',
    title: 'Make career-ready university education accessible anywhere',
    body: 'A world where motivated professionals can earn respected postgraduate degrees and diplomas alongside full-time work, supported by flexible digital classrooms and practical projects.',
  },
  mission: {
    label: 'Our Mission',
    title: 'Pair academic clarity with real-world application',
    body: 'Guide learners smoothly from discovery and admission to weekly study and capstone delivery, with honest fee structures and personal academic support.',
  },
  learningModel: {
    eyebrow: 'Our Learning Model',
    title: 'Four structured stages designed around 8–10 hours a week',
    subtitle:
      'Live evening sessions, recorded weekend access, group check-ins, and mentor office hours work together so study stays predictable around your schedule.',
  },
  partnerships: {
    eyebrow: 'Partner Universities',
    title: `${PROGRAM_UNIVERSITIES.length} partner institutions offering ${PROGRAMS.length} programmes`,
    subtitle:
      'Partner university details below reflect our current sample catalog. Explore courses offered by each institution.',
    institutions: PROGRAM_UNIVERSITIES.map((uni) => {
      const uniCourses = PROGRAMS.filter((p) => p.university === uni);
      return {
        name: uni,
        courseCount: uniCourses.length,
        fields: [...new Set(uniCourses.map((p) => p.field))],
        formats: uniCourses.some((p) => p.hybrid) ? 'Online & Hybrid' : 'Online',
      };
    }),
  },
  commitment: {
    eyebrow: 'Our Commitment to Learners',
    title: 'Clear guidance before, during, and after enrollment',
    points: [
      {
        title: 'Transparent fees & 0% EMI',
        description:
          'Total tuition and monthly instalment estimates are shown upfront with no hidden charges.',
      },
      {
        title: 'Dedicated advisor guidance',
        description:
          'Personal advisor consultations help you match eligibility, duration, and specialization to your goals.',
      },
      {
        title: 'Practical project focus',
        description:
          'Courses emphasise real company case problems, mentor feedback, and portfolio-ready presentations.',
      },
      {
        title: 'Flexible study schedules',
        description:
          'Evening and weekend live sessions backed by recordings allow consistent progress around full-time roles.',
      },
    ],
  },
};
