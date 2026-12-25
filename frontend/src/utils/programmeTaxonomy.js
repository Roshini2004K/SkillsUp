import { enrichCourseTaxonomy } from '../services/domainServices';

const LEVEL_ORDER = ['UG', 'PG', 'Diploma', 'Certificate', 'Doctoral', 'Integrated'];
const MODE_ORDER = ['Online', 'Regular', 'Distance', 'Hybrid'];

const DEFAULT_TRENDING_SLUGS = new Set([
  'msc-artificial-intelligence-machine-learning',
  'bsc-computer-science-cloud-systems',
  'certificate-strategic-project-leadership',
  'short-course-performance-marketing-analytics',
]);

export function isMbaOrDiplomaCourse(course) {
  if (!course) return false;
  const c = enrichCourseTaxonomy(course);
  if (c.programmeLevel === 'Diploma') return true;
  const text = `${c.programme || ''} ${c.level || ''} ${c.degree || ''} ${c.title || ''} ${c.slug || ''}`;
  return /\bmba\b|diploma/i.test(text);
}

export function getDefaultCoursePriority(course) {
  const c = enrichCourseTaxonomy(course);
  if (isMbaOrDiplomaCourse(c)) {
    return 4;
  }
  if (
    DEFAULT_TRENDING_SLUGS.has(c.slug) ||
    c.tag === 'Trending' ||
    c.tag === 'Most popular'
  ) {
    return 0;
  }
  if (c.programmeLevel === 'UG' || /\b(bachelor|bba|bsc|b\.sc|bcom|btech|ba)\b/i.test(c.programme || c.degree || '')) {
    return 1;
  }
  if (
    c.programmeLevel === 'Certificate' ||
    /\b(certificate|short course|bootcamp)\b/i.test(`${c.programme || ''} ${c.level || ''} ${c.degree || ''}`)
  ) {
    return 2;
  }
  return 3;
}

export const LEVEL_LABELS = {
  UG: 'UG (Undergraduate)',
  PG: 'PG (Postgraduate & PG Diploma)',
  Diploma: 'Diploma',
  Certificate: 'Certificate & Short Courses',
  Doctoral: 'Doctoral',
  Integrated: 'Integrated',
};

const FIELD_ALIAS_GROUPS = [
  ['Business & Management', 'Management'],
  ['Technology & Computer Science', 'Technology', 'Engineering'],
  ['AI & Data Science', 'Analytics & AI', 'Science'],
  ['Finance & Accounting', 'Finance', 'Commerce'],
  ['Marketing & Communication', 'Marketing'],
  ['Healthcare & Life Sciences', 'Healthcare', 'Medical'],
  ['Design & Creative Studies', 'Design'],
  ['Education & Teaching', 'Education', 'Arts'],
  ['Engineering & Technology', 'Engineering'],
  ['Law & Professional Studies', 'Law'],
];

export function matchesFieldOrAlias(course, targetField) {
  if (!targetField || targetField === 'All') return true;
  const c = enrichCourseTaxonomy(course);
  const needle = targetField.trim().toLowerCase();
  const candidates = [c.field, c.academicStream, c.specialization]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());

  if (candidates.includes(needle)) return true;

  for (const group of FIELD_ALIAS_GROUPS) {
    const lowerGroup = group.map((g) => g.toLowerCase());
    if (lowerGroup.includes(needle) && candidates.some((cand) => lowerGroup.includes(cand))) {
      return true;
    }
  }
  return false;
}

export function normalizeCourses(courses = []) {
  return courses.map(enrichCourseTaxonomy);
}

/**
 * Computes dependent filter options from the live catalogue based on current parent selections:
 * - Programme Level -> Academic Stream -> Programme -> Specialization
 * - Learning Mode is derived strictly from active offering modes.
 */
export function getDependentFilterOptions(courses, filters) {
  const list = normalizeCourses(courses);
  const {
    programmeLevel = 'All',
    academicStream = 'All',
    programme = 'All',
  } = filters || {};

  const rawLevels = new Set(list.map((c) => c.programmeLevel).filter(Boolean));
  const programmeLevels = [
    ...LEVEL_ORDER.filter((l) => rawLevels.has(l)),
    ...[...rawLevels].filter((l) => !LEVEL_ORDER.includes(l)).sort(),
  ];

  const byLevel = programmeLevel === 'All'
    ? list
    : list.filter((c) => c.programmeLevel === programmeLevel);

  const academicStreams = [...new Set(byLevel.map((c) => c.academicStream).filter(Boolean))].sort();

  const byStream = academicStream === 'All'
    ? byLevel
    : byLevel.filter((c) => c.academicStream === academicStream);

  const programmes = [...new Set(byStream.map((c) => c.programme).filter(Boolean))].sort();

  const byProgramme = programme === 'All'
    ? byStream
    : byStream.filter((c) => c.programme === programme);

  const specializations = [...new Set(byProgramme.map((c) => c.specialization).filter(Boolean))].sort();

  const rawModes = new Set(byProgramme.flatMap((c) => c.learningModes || []));
  const learningModes = MODE_ORDER.filter((m) => rawModes.has(m));

  const universities = [...new Set(list.map((c) => c.university).filter(Boolean))].sort();
  const durations = [...new Set(list.map((c) => Number(c.months)).filter((n) => n > 0))].sort(
    (a, b) => a - b
  );

  return {
    programmeLevels,
    academicStreams,
    programmes,
    specializations,
    learningModes,
    universities,
    durations,
  };
}

export function matchesTaxonomyFilters(course, filters) {
  const c = enrichCourseTaxonomy(course);
  const {
    programmeLevel = 'All',
    academicStream = 'All',
    programme = 'All',
    specialization = 'All',
    learningMode = 'All',
    university = 'All',
    duration = 'All',
    legacyDegree = 'All',
    legacyField = 'All',
  } = filters || {};

  if (programmeLevel !== 'All' && c.programmeLevel !== programmeLevel) return false;
  if (academicStream !== 'All' && c.academicStream !== academicStream) return false;
  if (programme !== 'All' && c.programme !== programme) return false;
  if (specialization !== 'All' && c.specialization !== specialization) return false;
  if (learningMode !== 'All' && !(c.learningModes || []).includes(learningMode)) return false;
  if (university !== 'All' && c.university !== university) return false;
  if (duration !== 'All' && String(c.months) !== String(duration)) return false;

  if (
    legacyDegree &&
    legacyDegree !== 'All' &&
    c.degree !== legacyDegree &&
    c.level !== legacyDegree &&
    c.programme !== legacyDegree &&
    c.programmeLevel !== legacyDegree
  ) {
    return false;
  }
  if (legacyField && legacyField !== 'All' && !matchesFieldOrAlias(c, legacyField)) {
    return false;
  }

  return true;
}

export function buildCoursesExploreUrl(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search && filters.search.trim()) params.set('q', filters.search.trim());
  if (filters.programmeLevel && filters.programmeLevel !== 'All') {
    params.set('programmeLevel', filters.programmeLevel);
  }
  if (filters.academicStream && filters.academicStream !== 'All') {
    params.set('stream', filters.academicStream);
  }
  if (filters.programme && filters.programme !== 'All') {
    params.set('programme', filters.programme);
  }
  if (filters.specialization && filters.specialization !== 'All') {
    params.set('specialization', filters.specialization);
  }
  if (filters.learningMode && filters.learningMode !== 'All') {
    params.set('mode', filters.learningMode);
  }
  if (filters.university && filters.university !== 'All') {
    params.set('university', filters.university);
  }
  if (filters.duration && filters.duration !== 'All') {
    params.set('duration', String(filters.duration));
  }
  const qs = params.toString();
  return qs ? `/courses?${qs}` : '/courses';
}
