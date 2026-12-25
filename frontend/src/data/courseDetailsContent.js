import { FIELD_META, PROGRAMS, getSemesterCurriculum } from './programs';

/**
 * Canonical rich course details dataset for all 10 SkillsUp MBA & PG Diploma tracks.
 * Every course has bespoke overview, whyStudy, keyObjectives, curriculum subjects,
 * learning outcomes, skills developed, careers, programme metadata, and FAQs.
 * Unverified academic attributes (credits, contact hours, statutory approvals, faculty profiles)
 * are explicitly labelled awaiting academic confirmation.
 */

const COMMON_STEPS = [
  { step: 'Step 01', title: 'Apply Online', desc: 'Submit programme selection and background details.' },
  { step: 'Step 02', title: 'Document Review', desc: 'Academic transcripts and eligibility check.' },
  { step: 'Step 03', title: 'Fee & Financing', desc: 'Complete tuition payment after admission approval.' },
  { step: 'Step 04', title: 'Onboarding', desc: 'Access LearnSpace classes and orientation.' },
];

const MARKETING_MBA_CONTENT = {
  heroLead:
    'A 24-month programme from Meridian Institute of Management that joins management fundamentals with specialist practice in brand positioning, performance marketing and analytics.',
  nextIntake: 'January 2027 (Sample, to be confirmed)',
  semesterSummary: '24 months, 4 semesters',
  discover: {
    eyebrow: 'Discover the Program',
    title: 'Where brand thinking meets business discipline',
    lead: 'The MBA in Marketing and Brand Strategy treats marketing as a management discipline, not only a creative one. Over four semesters it begins with economics, customer insight and acquisition systems, moves into analytics and leadership, and closes with electives, mentor review and a capstone launch project.',
    purpose:
      'Academic purpose. The programme is built to help learners position a brand with clarity, plan growth with measurable goals, and justify marketing decisions with evidence that senior leaders will trust.',
    whyStudy:
      'Modern marketing teams are accountable for revenue attribution, pricing discipline and cross-market coherence—this track pairs creative brand strategy with quantitative economics.',
    keyObjectives: [
      'Formulate positioning architecture grounded in structured customer evidence',
      'Balance paid, owned and organic acquisition channels against CAC and retention metrics',
      'Present and defend multi-channel growth investments before executive panels',
    ],
    suits: [
      'Brand builders',
      'Growth marketers',
      'Agency professionals',
      'Early- to mid-career marketers',
      'Sales professionals',
      'Entrepreneurs',
    ],
    note: 'Sample content. Programme text is illustrative until confirmed by the institute.',
    imageHint: 'Collaborative strategy workshop or learners analysing brand campaigns',
  },
  advantages: [
    { icon: 'video', title: 'Live and recorded learning', desc: 'Attend scheduled live online classes, then return to recorded lectures on LearnSpace whenever your work calendar allows.' },
    { icon: 'campus', title: 'Optional campus touchpoints', desc: 'An in-person campus orientation and weekend workshops are available, giving face-to-face time without making campus attendance the only route.' },
    { icon: 'chart', title: 'Campaign teardown workshops', desc: 'Work through campaigns from D2C, B2B and global brands to see how strategy decisions show up in results.' },
    { icon: 'book', title: 'Practitioner playbooks', desc: 'Study performance marketing, attribution and CRM automation playbooks you can adapt to your own workplace.' },
    { icon: 'mentor', title: 'A pitch reviewed by CMO mentors', desc: 'Prepare a hands-on brand strategy pitch and receive review from CMO mentors before you present it.' },
    { icon: 'loop', title: 'A project that closes the loop', desc: 'Move from proposal, to capstone, to a faculty and practitioner panel, then to portfolio and interview clinics.' },
  ],
  outcomes: [
    { text: 'Evaluate marketing and pricing decisions using economic and quantitative reasoning.', sem: 'Semesters 1–2' },
    { text: 'Plan and optimise a multi-channel acquisition mix against measurable goals.', sem: 'Semester 1' },
    { text: 'Turn customer research into a clear positioning statement and brand architecture.', sem: 'Semester 1' },
    { text: 'Interpret attribution data and design retention lifecycles that go beyond the first purchase.', sem: 'Semester 2' },
    { text: 'Lead cross-functional communication and present recommendations to executives.', sem: 'Semesters 2–3' },
    { text: 'Deliver an integrated brand and growth launch plan and defend it before a panel.', sem: 'Semesters 3–4' },
  ],
  outcomesNote: 'Indicative outcomes mapped to the sample curriculum. The institute should confirm final learning outcomes.',
  outcomesImageHint: 'Executive presentation or brand roadmap whiteboard review',
  skillsDeveloped: ['Brand Architecture', 'Paid Acquisition & SEO/SEM', 'Attribution Modelling', 'Lifecycle CRM', 'Pricing Economics', 'Executive Storytelling'],
  programmeInfo: {
    duration: '24 months across 4 semesters',
    eligibility: "Bachelor's degree in any discipline (awaiting partner cut-off percentage confirmation); suited for early- to mid-career marketers, founders and sales professionals.",
    learningMode: 'Online live classes & recordings with optional campus orientation/workshops (Hybrid)',
    assessmentMethod: 'Coursework, case briefings, pre-capstone proposal & live panel defence (final weightage awaiting confirmation)',
    certificationInfo: "Master's degree (MBA) framework by Meridian Institute of Management (statutory accreditation awaiting confirmation)",
  },
  roadmap: [
    {
      sem: 'Semester 1',
      title: 'Core Foundations',
      subjects: [
        { code: '1.1', title: 'Managerial Economics & Business Decision Analysis', explores: 'Applies economic reasoning such as demand, pricing, costs and market structure to everyday management choices, and introduces structured ways of weighing options under uncertainty.', learn: 'Frame a business decision, identify the economic forces behind it, and compare alternatives against clear criteria.', matters: 'Gives marketers a financial footing for pricing, budget and investment conversations with leadership.' },
        { code: '1.2', title: 'Performance Marketing, SEO/SEM & Paid Acquisition Systems', explores: 'Examines how search, paid media and owned channels work together as one acquisition system, from audience targeting and bidding logic to landing pages and funnel measurement.', learn: 'Plan a channel mix, set measurable acquisition goals and read campaign results to decide where to invest next.', matters: 'Builds the hands-on judgement needed to manage digital budgets and to explain results to stakeholders.' },
        { code: '1.3', title: 'Consumer Insights, Brand Architecture & Positioning Strategy', explores: 'Connects research on customer needs and behaviour with how a brand is structured, named and positioned against alternatives.', learn: 'Turn customer evidence into a positioning statement and a coherent brand architecture.', matters: 'Provides the strategic base for later campaigns, so messaging stays consistent across products and channels.' },
      ],
    },
    {
      sem: 'Semester 2',
      title: 'Functional Specialization',
      subjects: [
        { code: '2.1', title: 'Marketing Analytics, Attribution & Retention Lifecycle Design', explores: 'Looks at how marketing impact is measured across touchpoints and how retention journeys are designed after the first purchase.', learn: 'Interpret attribution views, recognise their limits and design lifecycle programmes that keep customers engaged.', matters: 'Helps teams move from counting clicks to understanding which activities create value over time.' },
        { code: '2.2', title: 'Data-Driven Decision Making & Applied Quantitative Lab', explores: 'A practice-oriented lab that applies quantitative methods to business questions, testing assumptions with data instead of instinct.', learn: 'Select a suitable method, analyse a dataset and communicate the finding and its uncertainty clearly.', matters: 'Strengthens evidence-based habits used in reporting, forecasting and experimentation.' },
        { code: '2.3', title: 'Organisational Leadership & Team Communication', explores: 'Explores how managers lead teams, align stakeholders and communicate decisions in cross-functional settings.', learn: 'Plan and deliver clear communication, give constructive feedback and align people around a shared goal.', matters: 'Prepares learners for the step from individual contributor to team or function lead.' },
      ],
    },
    {
      sem: 'Semester 3',
      title: 'Advanced Electives & Practice',
      subjects: [
        { code: '3.1', title: 'Marketing Studio & Executive Case Seminars', explores: 'Seminar-style sessions in which learners analyse business cases and present recommendations in the manner of an executive briefing.', learn: 'Diagnose a case, build a recommendation and defend it under questioning.', matters: 'Develops the structured thinking and presentation skills expected in senior discussions.' },
        { code: '3.2', title: 'Global Markets, Operations & Risk Governance', explores: 'Introduces how organisations operate across markets, manage delivery and cost, and govern risk.', learn: 'Assess the operational and risk implications of entering or scaling in a new market.', matters: 'Adds the cross-functional awareness that keeps marketing plans realistic and compliant.' },
        { code: '3.3', title: 'Industry Mentor Review & Pre-Capstone Proposal', explores: 'Learners shape a capstone proposal and receive review from industry mentors before the final project begins.', learn: 'Define a focused problem, set success measures and refine a plan using expert feedback.', matters: 'Turns early ideas into a project plan that is ready to execute.' },
      ],
    },
    {
      sem: 'Semester 4',
      title: 'Applied Capstone Project',
      subjects: [
        { code: '4.1', title: 'Integrated Omnichannel Brand & Growth Launch Capstone', explores: 'The culminating project in which learners plan a brand and growth launch that coordinates channels, messaging and measurement.', learn: 'Integrate strategy, channels and analytics into one launch plan and justify each choice.', matters: 'Produces a substantial piece of work that demonstrates applied capability.' },
        { code: '4.2', title: 'Live Faculty & Practitioner Panel Presentation', explores: 'Learners present their capstone work to a panel of faculty and practitioners and respond to questions.', learn: 'Present a strategy concisely and handle critical questions with evidence.', matters: 'Practises the high-stakes presentation setting common in leadership and client work.' },
        { code: '4.3', title: 'Career Portfolio & Interview Readiness Clinics', explores: 'Guided clinics that help learners organise programme work into a portfolio and prepare for interviews.', learn: 'Present your projects clearly and rehearse concise answers about your experience.', matters: 'Helps learners communicate what they can do to employers or internal decision-makers.' },
      ],
    },
  ],
  roadmapInfoBox:
    'Subject descriptions are written to explain the topic area in plain language. Credits, contact hours, assessment weightage and the final syllabus are not in the supplied information and must come from the institute.',
  expertise: [
    {
      icon: 'compass',
      title: 'Brand and Positioning',
      desc: 'For learners drawn to how brands are defined, structured and pitched.',
      subjects: [
        { name: 'Consumer Insights, Brand Architecture & Positioning', sem: 'Sem 1' },
        { name: 'Marketing Studio & Executive Case Seminars', sem: 'Sem 3' },
        { name: 'Integrated Omnichannel Brand & Growth Launch Capstone', sem: 'Sem 4' },
      ],
    },
    {
      icon: 'trending',
      title: 'Growth and Performance',
      desc: 'For learners who want to plan, measure and improve acquisition and retention.',
      subjects: [
        { name: 'Performance Marketing, SEO/SEM & Paid Acquisition', sem: 'Sem 1' },
        { name: 'Marketing Analytics, Attribution & Retention', sem: 'Sem 2' },
        { name: 'Data-Driven Decision Making & Quantitative Lab', sem: 'Sem 2' },
      ],
    },
    {
      icon: 'users',
      title: 'Leadership and Global Practice',
      desc: 'For learners preparing to lead teams and work across functions and markets.',
      subjects: [
        { name: 'Organisational Leadership & Team Communication', sem: 'Sem 2' },
        { name: 'Global Markets, Operations & Risk Governance', sem: 'Sem 3' },
        { name: 'Managerial Economics & Business Decision Analysis', sem: 'Sem 1' },
      ],
    },
  ],
  expertiseInfoBox: 'All three areas belong to one curriculum; students complete core foundations before capstone electives.',
  practice: {
    items: [
      { title: 'Applied Quantitative Lab & Case Seminars', desc: 'Structured datasets, channel teardown sessions and executive case critiques.', status: 'In programme outline', confirmed: true },
      { title: 'Omnichannel Launch Capstone & Panel Defence', desc: 'End-to-end launch strategy reviewed by faculty and industry practitioners.', status: 'In programme outline', confirmed: true },
      { title: 'Optional Weekend Campus Workshops', desc: 'Face-to-face orientation and interactive studio clinics on campus.', status: 'In programme outline', confirmed: true },
      { title: 'Tool Stack & Analytics Software Licensing', desc: 'Exact BI, attribution and automation software access details.', status: 'To be confirmed', confirmed: false },
      { title: 'Capstone Partner Briefs & Assessment Weightage', desc: 'Final rubric split across exams, coursework and live defence.', status: 'To be confirmed', confirmed: false },
    ],
    imageHint: 'Hands-on analytics dashboard & campaign workshop session',
  },
  mentors: [
    { role: 'Programme academic lead', status: 'Profile pending' },
    { role: 'Marketing and brand faculty', status: 'Profile pending' },
    { role: 'CMO mentor and industry practitioner', status: 'Profile pending' },
  ],
  mentorsNote: 'The outline refers to faculty, practitioners and CMO mentors. Their names and credentials were not supplied, so profiles are left open rather than invented.',
  mentorsInfoBox: 'Add each profile with a photograph, designation, academic qualifications, years of relevant experience and areas of expertise, verified by the institute.',
  careers: [
    { role: 'Brand Strategy Manager', desc: 'Lead brand architecture, positioning research and multi-market campaign narratives.', skills: ['Consumer Insights', 'Positioning', 'Brand Strategy', 'Executive Storytelling'] },
    { role: 'Growth Marketing Lead', desc: 'Direct full-funnel experimentation, paid/organic acquisition budgets and retention loops.', skills: ['Paid Acquisition', 'SEO/SEM', 'Lifecycle Design', 'Attribution Analytics'] },
    { role: 'Digital Acquisition Specialist', desc: 'Build, optimise and scale measurable search, social and conversion systems.', skills: ['Channel Planning', 'Landing Page Funnels', 'Quantitative Testing', 'Budget Allocation'] },
    { role: 'Product Marketing Manager', desc: 'Connect pricing economics, go-to-market launches and customer evidence across teams.', skills: ['Pricing Economics', 'Omnichannel Launch', 'Cross-Functional Alignment', 'Case Briefing'] },
  ],
  careersNote: 'No salary bands, placement rates or hiring partners were supplied in the outline, so none are claimed here.',
  enrolment: {
    eligibility: "Bachelor's degree in any discipline (cut-off percentage awaiting confirmation from Meridian Institute of Management). Ideal for early- to mid-career marketers, sales professionals and entrepreneurs.",
    documents: 'Academic transcripts, degree certificate, government-issued photo ID and updated CV/statement of purpose (final list to be confirmed).',
    intake: 'Next cohort scheduled for January 2027 (Sample · dates and application deadline to be confirmed by Meridian Institute of Management).',
    steps: COMMON_STEPS,
    note: 'Sample admission sequence. Final seat availability, fee schedule and verification rules are confirmed upon application.',
  },
  experience: {
    imageHint: 'LearnSpace online classroom & weekend hybrid cohort gathering',
    rows: [
      { icon: 'play', title: 'Live weekend & evening classes + recordings', desc: 'Interactive sessions hosted on LearnSpace with downloadable lecture notes and recordings for revision.' },
      { icon: 'map', title: 'Hybrid campus orientation & weekend clinics', desc: 'Attend optional on-campus workshops or complete the full programme remotely without pausing your role.' },
      { icon: 'compass', title: 'Guided mentor checkpoints', desc: 'Structured pre-capstone proposals, pitch feedback and portfolio readiness clinics before final submission.' },
      { icon: 'shield', title: 'Transparent academic policies (To be confirmed)', desc: 'Final examination schedules, credit framework and attendance policies are published prior to cohort start.' },
    ],
  },
  faqs: [
    { question: 'What qualification do learners receive on completing this MBA?', answer: "Upon meeting academic and capstone requirements set by Meridian Institute of Management, learners receive a Master's degree (MBA) in Marketing and Brand Strategy. Final degree-granting statutory accreditation details should be confirmed directly with the institute." },
    { question: 'Do I have to visit the campus in person?', answer: 'No compulsory campus residency is required to complete core coursework. Optional in-person orientation and weekend clinics are offered under the hybrid track for learners who wish to attend.' },
    { question: 'How is the 24-month curriculum structured?', answer: 'The programme spans four semesters and twelve subjects—starting with managerial economics and brand foundations in Semester 1, moving through analytics and leadership, and culminating in an omnichannel capstone launch defence in Semester 4.' },
    { question: 'Are prior coding or advanced analytics skills needed?', answer: 'No coding background is required. Semester 2 introduces applied quantitative methods and marketing attribution step by step for business decision-making.' },
    { question: 'Are faculty names, credits and contact hours finalised?', answer: 'Not in this sample outline. Mentor profiles, exact credit distribution, live hours per week and assessment weightage remain awaiting academic confirmation.' },
    { question: 'Are job placement guarantees or salary packages included?', answer: 'No placement rate or salary figure is claimed. Instead, Semester 4 includes structured Career Portfolio & Interview Readiness Clinics.' },
  ],
};

function getQualificationEligibility(program) {
  if (program?.eligibilityOverview) {
    return `${program.eligibilityOverview} (Sample — subject to institution confirmation)`;
  }
  const deg = `${program?.degree || ''} ${program?.level || ''}`.toLowerCase();
  if (deg.includes('bachelor')) {
    return 'Completion of Higher Secondary Education (10+2 or equivalent) from a recognised board (Sample — subject to institution confirmation).';
  }
  if (deg.includes('master') || deg.includes('mba') || deg.includes('pg diploma')) {
    return "Recognised Bachelor's degree in a relevant discipline (Sample — subject to institution confirmation).";
  }
  if (deg.includes('diploma')) {
    return 'Higher Secondary (10+2) or recognised diploma/undergraduate qualification depending on track (Sample — subject to institution confirmation).';
  }
  return 'Open to graduates, learners, and working professionals meeting foundational entry criteria (Sample — subject to institution confirmation).';
}

function getRequiredDocumentsForProgram(program) {
  const deg = `${program?.degree || ''} ${program?.level || ''}`.toLowerCase();
  if (deg.includes('bachelor')) {
    return 'Higher secondary (10+2) mark sheets and certificate, government-issued photo ID, and recent photograph (Sample checklist — awaiting institution confirmation).';
  }
  if (deg.includes('certificate') || deg.includes('short') || deg.includes('bootcamp')) {
    return 'Relevant academic qualification record, government-issued photo ID, and brief applicant profile (Sample checklist — awaiting institution confirmation).';
  }
  return 'Academic transcripts, degree/diploma certificate, government-issued photo ID, and applicant profile (Sample checklist — awaiting institution confirmation).';
}

function createCourseEntry(programOrSlug, config) {
  const program =
    typeof programOrSlug === 'object' && programOrSlug !== null
      ? programOrSlug
      : PROGRAMS.find((p) => p.slug === programOrSlug) || PROGRAMS[0];
  const meta = FIELD_META[program.field] || FIELD_META.Management;
  const totalSems = config.roadmap.length;
  const isModular =
    program.months < 12 ||
    `${program.degree || ''} ${program.level || ''}`.toLowerCase().includes('certificate') ||
    `${program.degree || ''} ${program.level || ''}`.toLowerCase().includes('bootcamp');
  const structureUnit = isModular ? 'modules' : 'semesters';
  const resolvedEligibility = config.eligibility || getQualificationEligibility(program);
  const intakeText = program.nextIntake?.label
    ? `${program.nextIntake.label} (Sample)`
    : `${config.intakeMonth || 'Upcoming Intake'} (Sample, awaiting confirmation)`;

  return {
    heroLead: config.heroLead,
    nextIntake: intakeText,
    semesterSummary: `${program.months} months, ${totalSems} ${structureUnit}`,
    discover: {
      eyebrow: 'Discover the Program',
      title: config.discoverTitle,
      lead: config.discoverLead,
      purpose: config.purpose,
      whyStudy: config.whyStudy,
      keyObjectives: config.keyObjectives,
      suits: config.suits,
      note: 'Sample outline content. Exact course specifications await confirmation by ' + program.university + '.',
      imageHint: config.discoverImageHint,
    },
    advantages: config.advantages,
    outcomes: config.outcomes,
    outcomesNote: 'Indicative outcomes mapped to this programme outline. Final learning outcomes await partner university confirmation.',
    outcomesImageHint: config.outcomesImageHint,
    skillsDeveloped: config.skillsDeveloped,
    programmeInfo: {
      duration: `${program.months} months (${totalSems} ${structureUnit})`,
      eligibility: resolvedEligibility,
      learningMode: '100% Online structured modules, study materials & recorded resources',
      assessmentMethod: config.assessmentMethod,
      certificationInfo: `${program.degree || program.level} issued by ${program.university} (Sample — statutory recognition awaiting confirmation)`,
    },
    roadmap: config.roadmap,
    roadmapInfoBox:
      'Credits, weekly study hours, examination split and final syllabus weighting are sample placeholders awaiting academic confirmation by ' + program.university + '.',
    expertise: config.expertise,
    expertiseInfoBox: config.expertiseInfoBox,
    practice: config.practice,
    mentors: [
      { role: `${program.title} academic lead`, status: 'Profile pending' },
      { role: `${program.field} faculty instructor`, status: 'Profile pending' },
      { role: `${program.field} subject reviewer`, status: 'Profile pending' },
    ],
    mentorsNote:
      'Official faculty names, photographs, and academic credentials are awaiting confirmation by the partner institution rather than invented.',
    mentorsInfoBox:
      'Add verified faculty profiles (qualifications, institutional role and domain expertise) once supplied by ' + program.university + '.',
    careers: config.careers,
    careersNote: 'Career pathways are illustrative possibilities only. No placement percentages, salary bands or hiring guarantees are claimed.',
    enrolment: {
      eligibility: resolvedEligibility,
      documents: getRequiredDocumentsForProgram(program),
      intake: `Next planned intake: ${intakeText}`,
      steps: COMMON_STEPS,
      note: 'Sample admission sequence. Final deadlines, fee terms and document rules are confirmed upon application.',
    },
    experience: {
      imageHint: `SkillsPath online study environment for ${program.title}`,
      rows: [
        { icon: 'play', title: '100% Online recorded & structured study', desc: 'Organised modules, digital readings, and recorded walkthroughs designed for flexible self-paced progression.' },
        {
          icon: 'map',
          title: 'Study remotely from anywhere',
          desc: 'Complete all coursework, assignments, and assessments online without mandatory campus visits.',
        },
        { icon: 'compass', title: 'Structured project milestones', desc: 'Applied exercises, case analyses, and capstone deliverables keep skill development structured.' },
        { icon: 'shield', title: 'Academic policies (Awaiting confirmation)', desc: `Official syllabus weightage, credit structure, and examination guidelines will be confirmed by ${program.university}.` },
      ],
    },
    faqs: config.faqs || [
      { question: `What qualification does ${program.title} award?`, answer: `${program.degree || program.level} awarded upon completing requirements set by ${program.university} (Sample — statutory recognition awaiting confirmation).` },
      { question: 'Is campus attendance mandatory?', answer: 'Delivered 100% online with no mandatory campus visits required.' },
      { question: 'Are credits and assessment weightage finalised?', answer: 'Exact credits, contact hours and exam weightage are sample placeholders awaiting academic confirmation.' },
      { question: 'Are job guarantees included?', answer: 'No job placement or salary guarantee is claimed; career pathways listed are illustrative possibilities only.' },
    ],
  };
}

const SPECIFIC_COURSE_CONTENT = {
  'mba-marketing-brand-strategy': MARKETING_MBA_CONTENT,

  'executive-mba-business-administration': createCourseEntry('executive-mba-business-administration', {
    heroLead: 'A 24-month Executive MBA from Northbridge University built for managers, team leads and aspiring directors stepping into enterprise-wide strategy, financial stewardship and cross-functional governance.',
    discoverTitle: 'General management built for boardroom decision-making',
    discoverLead: 'The Executive MBA in Business Administration moves experienced professionals beyond functional silos. Over four semesters you build fluency in corporate finance, competitive strategy, operations systems and organisational change, finishing with an executive consulting capstone.',
    purpose: 'Develop holistic executive judgement connecting strategy, capital allocation, operations and people leadership.',
    whyStudy: 'Transitioning from functional manager to general manager requires reading balance sheets, governing enterprise operations and aligning diverse business units under uncertainty.',
    keyObjectives: [
      'Evaluate corporate investments, capital structure and P&L trade-offs',
      'Design resilient supply chains, operations governance and competitive moats',
      'Lead large cross-functional change initiatives and defend boardroom strategies',
    ],
    suits: ['Mid-career managers', 'Department heads', 'Operations leads', 'Technical leads moving to management', 'Founders & business owners', 'Consultants'],
    discoverImageHint: 'Executive boardroom strategy workshop & peer leadership discussion',
    advantages: [
      { icon: 'video', title: 'Executive-friendly schedule', desc: 'Weekend & evening live classes with LearnSpace recordings tailored around demanding leadership calendars.' },
      { icon: 'campus', title: 'Optional executive residencies', desc: 'Connect face to face during optional Northbridge campus orientation and boardroom simulation weekends.' },
      { icon: 'chart', title: 'Financial & P&L case sprints', desc: 'Analyse audited financial statements and capital allocation dilemmas across manufacturing, tech and services.' },
      { icon: 'book', title: 'Strategy governance playbooks', desc: 'Master Porter frameworks, corporate restructuring, M&A logic and risk governance models.' },
      { icon: 'mentor', title: 'Capstone consulting panel', desc: 'Present a live corporate consulting engagement before faculty and senior industry reviewers.' },
      { icon: 'loop', title: 'Executive career clinics', desc: 'Refine board narratives, general management portfolios and senior leadership interviews.' },
    ],
    outcomes: [
      { text: 'Interpret corporate financial statements, unit economics and valuation multiples.', sem: 'Semester 1' },
      { text: 'Formulate competitive business-unit and corporate-level strategy under market disruption.', sem: 'Semesters 1–2' },
      { text: 'Optimise operations throughput, quality systems and vendor supply networks.', sem: 'Semester 2' },
      { text: 'Align talent architecture, incentives and change governance across business functions.', sem: 'Semester 2–3' },
      { text: 'Evaluate cross-border expansion, regulatory risk and ESG governance.', sem: 'Semester 3' },
      { text: 'Execute and defend an enterprise consulting capstone before a senior panel.', sem: 'Semester 4' },
    ],
    outcomesImageHint: 'Corporate strategy & financial decision presentation',
    skillsDeveloped: ['Corporate Strategy', 'Financial Accounting & Valuation', 'Capital Allocation', 'Operations & Supply Chain', 'Board Governance', 'Change Leadership'],
    eligibility: "Bachelor's degree in any discipline with minimum 50% aggregate (indicative; working professionals with 2+ years experience preferred for executive tracks — awaiting confirmation by Northbridge University).",
    assessmentMethod: 'Executive case memos, financial simulations, peer simulations & consulting capstone panel (weightage awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Executive Management Foundations',
        subjects: [
          { code: '1.1', title: 'Financial Accounting, Costing & Corporate Reporting', explores: 'How income statements, balance sheets and cash flows capture enterprise health and unit profitability.', learn: 'Diagnose working capital cycles, margin drivers and capital efficiency from financial disclosures.', matters: 'Builds fluency for executive P&L ownership.' },
          { code: '1.2', title: 'Managerial Economics & Industry Structure', explores: 'Microeconomic pricing elasticity, game theory and macroeconomic policy impacts on enterprise demand.', learn: 'Evaluate competitive dynamics and pricing power across cyclical markets.', matters: 'Grounds strategic growth moves in sound economic reasoning.' },
          { code: '1.3', title: 'Organisational Behaviour & Executive Leadership', explores: 'Power, incentive structures, executive decision bias and cross-team alignment.', learn: 'Lead multi-disciplinary teams through ambiguity and structured conflict resolution.', matters: 'Core capability for stepping into director and VP roles.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Enterprise Operations & Financial Strategy',
        subjects: [
          { code: '2.1', title: 'Corporate Finance, Valuation & Capital Allocation', explores: 'Time value of money, WACC, DCF valuation, M&A rationale and dividend policy.', learn: 'Assess capital projects and acquisitions against shareholder value benchmarks.', matters: 'Equips general managers to evaluate multi-year investment proposals.' },
          { code: '2.2', title: 'Operations Strategy & Global Supply Systems', explores: 'Capacity planning, lean process bottlenecks, procurement resilience and quality management.', learn: 'Identify operational bottlenecks and balance service levels with inventory cost.', matters: 'Connects strategic promises directly to operational execution.' },
          { code: '2.3', title: 'Data-Driven Executive Analytics Lab', explores: 'Quantitative forecasting, decision trees and KPI instrumentation for general managers.', learn: 'Separate signal from noise in executive dashboards and operational reviews.', matters: 'Improves forecasting accuracy across business units.' },
        ],
      },
      {
        sem: 'Semester 3',
        title: 'Strategic Governance & Global Practice',
        subjects: [
          { code: '3.1', title: 'Competitive Strategy & Corporate Diversification', explores: 'Industry consolidation, platform moats, vertical integration and portfolio transformation.', learn: 'Craft 3-year strategic roadmaps and defend resource trade-offs.', matters: 'Prepares learners for enterprise strategy leadership.' },
          { code: '3.2', title: 'Corporate Governance, Ethics & Enterprise Risk', explores: 'Board fiduciary duties, compliance architecture and operational crisis response.', learn: 'Design risk mitigation registers and governance controls for scaling businesses.', matters: 'Protects long-term enterprise trust and regulatory standing.' },
          { code: '3.3', title: 'Pre-Capstone Strategy Diagnostic & Proposal', explores: 'Scoping an organisational bottleneck into a rigorous consulting brief.', learn: 'Define hypotheses, data requirements and success KPIs with advisor feedback.', matters: 'Establishes the blueprint for Semester 4.' },
        ],
      },
      {
        sem: 'Semester 4',
        title: 'Executive Consulting Capstone',
        subjects: [
          { code: '4.1', title: 'Enterprise Strategy Consulting Capstone', explores: 'End-to-end financial, operational and strategic turnaround or growth plan.', learn: 'Synthesise cross-functional levers into an executable boardroom plan.', matters: 'Delivers flagship evidence of general management readiness.' },
          { code: '4.2', title: 'Boardroom Simulation & Panel Defence', explores: 'Oral defence of strategy recommendations under live questioning.', learn: 'Respond succinctly to CFO, COO and board-level scrutiny.', matters: 'Mirrors executive committee reviews.' },
          { code: '4.3', title: 'Executive Leadership Portfolio & Transition Clinic', explores: 'Structuring achievements and consulting deliverables for senior roles.', learn: 'Articulate P&L and transformation impact concisely.', matters: 'Supports internal promotions and senior role transitions.' },
        ],
      },
    ],
    expertise: [
      { icon: 'compass', title: 'Corporate & Competitive Strategy', desc: 'Industry analysis, business model transformation and multi-market expansion.', subjects: [{ name: 'Managerial Economics & Industry Structure', sem: 'Sem 1' }, { name: 'Competitive Strategy & Corporate Diversification', sem: 'Sem 3' }, { name: 'Enterprise Strategy Consulting Capstone', sem: 'Sem 4' }] },
      { icon: 'trending', title: 'Finance & Enterprise Operations', desc: 'Connecting capital efficiency with operational execution.', subjects: [{ name: 'Financial Accounting & Corporate Reporting', sem: 'Sem 1' }, { name: 'Corporate Finance, Valuation & Capital Allocation', sem: 'Sem 2' }, { name: 'Operations Strategy & Global Supply Systems', sem: 'Sem 2' }] },
      { icon: 'users', title: 'Governance & Executive Leadership', desc: 'Leading teams, boards and organisational transformation.', subjects: [{ name: 'Organisational Behaviour & Executive Leadership', sem: 'Sem 1' }, { name: 'Corporate Governance, Ethics & Enterprise Risk', sem: 'Sem 3' }, { name: 'Boardroom Simulation & Panel Defence', sem: 'Sem 4' }] },
    ],
    expertiseInfoBox: 'Executive MBA candidates complete all four semesters sequentially before capstone defence.',
    practice: {
      items: [
        { title: 'Boardroom Case Sprints', desc: 'Cross-functional P&L and strategy trade-off exercises across industries.', status: 'In programme outline', confirmed: true },
        { title: 'Enterprise Consulting Capstone', desc: 'Guided consulting thesis defended before practitioner panel.', status: 'In programme outline', confirmed: true },
        { title: 'Optional Northbridge Campus Workshops', desc: 'Weekend leadership orientation & simulation clinics.', status: 'In programme outline', confirmed: true },
        { title: 'Credits, Simulation Licenses & Grading Split', desc: 'Exact credit hours and assessment weights awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Executive P&L analysis & collaborative boardroom workshop',
    },
    careers: [
      { role: 'Business Operations Manager', desc: 'Direct cross-team delivery, operational KPIs and regional P&L performance.', skills: ['Operations Strategy', 'Financial Reporting', 'KPI Governance', 'Resource Planning'] },
      { role: 'Strategy Consultant', desc: 'Advise leadership on market entry, pricing transformation and competitive positioning.', skills: ['Corporate Strategy', 'Economics', 'Valuation', 'Board Presentations'] },
      { role: 'General Manager', desc: 'Own full business unit performance spanning sales, delivery, finance and talent.', skills: ['P&L Stewardship', 'Cross-Functional Alignment', 'Risk Control', 'Change Leadership'] },
      { role: 'Corporate Program Lead', desc: 'Govern enterprise modernisation, post-merger integration and executive initiatives.', skills: ['Stakeholder Governance', 'Portfolio Analytics', 'Operations Execution', 'Compliance'] },
    ],
  }),

  'mba-digital-finance-fintech': createCourseEntry('mba-digital-finance-fintech', {
    heroLead: 'A 24-month MBA from Crestwood School of Business blending core corporate valuation and banking foundations with digital payments architecture, fintech product design and quantitative risk.',
    discoverTitle: 'Corporate finance meets modern fintech architecture',
    discoverLead: 'Traditional corporate finance is rapidly merging with APIs, instant payment rails and automated risk engines. This 24-month track pairs classical valuation and treasury management with digital lending, RegTech and blockchain systems.',
    purpose: 'Equip finance and product professionals to evaluate financial assets and architect compliant digital finance solutions.',
    whyStudy: 'Fintech firms, neo-banks and corporate treasury teams seek leaders who understand both DCF valuation/regulatory capital and modern payment infrastructure.',
    keyObjectives: [
      'Build integrated 3-statement financial models and corporate valuations',
      'Analyse digital payment rails, open banking APIs and credit underwriting flows',
      'Apply quantitative risk governance, treasury hedging and compliance frameworks',
    ],
    suits: ['Finance analysts', 'Banking & wealth associates', 'Fintech product managers', 'Treasury specialists', 'Audit & risk professionals', 'Fintech founders'],
    discoverImageHint: 'Financial modelling & fintech payments architecture lab',
    advantages: [
      { icon: 'video', title: 'Live & recorded finance classes', desc: 'Attend evening sessions on LearnSpace with downloadable spreadsheet models and recorded walkthroughs.' },
      { icon: 'campus', title: 'Optional Crestwood workshops', desc: 'Join weekend fintech product labs and treasury seminars on campus when available.' },
      { icon: 'chart', title: 'Valuation & risk modelling labs', desc: 'Build dynamic financial models, sensitivity tables and credit-scoring scenarios.' },
      { icon: 'book', title: 'Payments & RegTech case studies', desc: 'Trace real card networks, real-time rails, KYC/AML automation and lending unit economics.' },
      { icon: 'mentor', title: 'Practitioner portfolio critiques', desc: 'Receive structured feedback on investment memos and fintech product proposals.' },
      { icon: 'loop', title: 'Fintech product or valuation capstone', desc: 'Complete an applied corporate finance or digital finance launch capstone in Semester 4.' },
    ],
    outcomes: [
      { text: 'Construct audited financial statement models and DCF/multiples valuations.', sem: 'Semester 1' },
      { text: 'Compare global payment rails, clearing architecture and digital banking economics.', sem: 'Semesters 1–2' },
      { text: 'Design credit scoring, fraud monitoring and treasury risk frameworks.', sem: 'Semester 2' },
      { text: 'Evaluate crypto-assets, tokenised settlement and RegTech compliance risks.', sem: 'Semester 3' },
      { text: 'Direct corporate capital structure, working capital and fundraising decisions.', sem: 'Semesters 2–3' },
      { text: 'Deliver an investment thesis or fintech venture plan before a practitioner panel.', sem: 'Semester 4' },
    ],
    outcomesImageHint: 'Corporate valuation & digital banking architecture walkthrough',
    skillsDeveloped: ['Corporate Valuation (DCF)', '3-Statement Modelling', 'Digital Payment Rails', 'Credit & Treasury Risk', 'Fintech Compliance / RegTech', 'Financial Analytics'],
    eligibility: "Bachelor's degree in commerce, business, economics, engineering or any discipline with foundational quantitative comfort (final criteria awaiting confirmation by Crestwood School of Business).",
    assessmentMethod: 'Spreadsheet modelling assignments, risk case exams & capstone defence (final split awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Corporate Finance & Banking Core',
        subjects: [
          { code: '1.1', title: 'Corporate Financial Accounting & Statement Analysis', explores: 'Ratio diagnostics, accrual vs cash flow quality and bank balance sheet mechanics.', learn: 'Audit financial performance across banks, NBFCs and corporate borrowers.', matters: 'Foundation for credit analysis and corporate valuation.' },
          { code: '1.2', title: 'Managerial Economics & Monetary Markets', explores: 'Interest rate dynamics, central bank liquidity, yield curves and credit cycles.', learn: 'Anticipate how rate shifts affect cost of capital and fintech funding.', matters: 'Essential macro context for pricing loans and managing treasury.' },
          { code: '1.3', title: 'Corporate Valuation & Capital Markets', explores: 'DCF modelling, cost of capital, equity/debt issuance and M&A deal structuring.', learn: 'Build dynamic valuation models with scenario sensitivities.', matters: 'Core skillset for investment analysis and CFO advisory teams.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Fintech Systems & Quantitative Risk',
        subjects: [
          { code: '2.1', title: 'Digital Banking, Payments & Open Finance Rails', explores: 'Card schemes, UPI/instant settlement rails, API banking, BaaS and wallet economics.', learn: 'Map interchange unit economics and design scalable digital payment flows.', matters: 'Bridges financial strategy and fintech product architecture.' },
          { code: '2.2', title: 'Quantitative Risk, Derivatives & Treasury', explores: 'FX/interest hedging, VaR metrics, liquidity buffers and portfolio risk management.', learn: 'Structure treasury policies and measure downside credit/market exposure.', matters: 'Protects balance sheet resilience across volatile markets.' },
          { code: '2.3', title: 'Python & Applied Financial Data Analytics Lab', explores: 'Automating ratio pipelines, time-series risk checks and cohort credit analysis.', learn: 'Query financial datasets and test credit underwriting assumptions.', matters: 'Equips finance leaders with modern data-driven analytical fluency.' },
        ],
      },
      {
        sem: 'Semester 3',
        title: 'RegTech, Lending & Strategy',
        subjects: [
          { code: '3.1', title: 'Digital Lending, Credit Scoring & Fraud Risk', explores: 'Alternative credit underwriting, BNPL economics, collections and AML controls.', learn: 'Design sustainable lending unit economics with delinquency stress testing.', matters: 'Vital for digital credit and consumer finance teams.' },
          { code: '3.2', title: 'Blockchain Architecture, CBDCs & RegTech Governance', explores: 'Distributed ledgers, smart-contract controls, KYC automation and regulatory sandboxes.', learn: 'Assess compliance risks and technical viability of financial innovations.', matters: 'Keeps product roadmaps aligned with central-bank expectations.' },
          { code: '3.3', title: 'Pre-Capstone Investment or Fintech Thesis Proposal', explores: 'Framing an institutional investment memo or fintech launch proposal.', learn: 'Define financial assumptions, regulatory boundaries and success metrics.', matters: 'Sets rigorous scope for final capstone work.' },
        ],
      },
      {
        sem: 'Semester 4',
        title: 'Financial Modelling & Fintech Capstone',
        subjects: [
          { code: '4.1', title: 'Applied Valuation or Fintech Venture Capstone', explores: 'Building a comprehensive financial model + product/compliance dossier.', learn: 'Deliver institutional-grade valuation and unit-economics models.', matters: 'Serves as flagship work sample for finance and fintech roles.' },
          { code: '4.2', title: 'Investment Committee & Panel Defence', explores: 'Live critique of financial assumptions, capital needs and risk mitigation.', learn: 'Defend valuation assumptions concisely under technical questioning.', matters: 'Simulates investment committee and regulator reviews.' },
          { code: '4.3', title: 'Finance Career Portfolio & Interview Readiness', explores: 'Structuring stock pitches, models and fintech product briefs for interviews.', learn: 'Present complex quantitative models clearly to non-technical stakeholders.', matters: 'Sharpens clarity in finance & product interviews.' },
        ],
      },
    ],
    expertise: [
      { icon: 'trending', title: 'Corporate Valuation & Treasury', desc: 'DCF modelling, capital allocation and hedging instruments.', subjects: [{ name: 'Corporate Valuation & Capital Markets', sem: 'Sem 1' }, { name: 'Quantitative Risk, Derivatives & Treasury', sem: 'Sem 2' }, { name: 'Applied Valuation or Fintech Venture Capstone', sem: 'Sem 4' }] },
      { icon: 'compass', title: 'Fintech & Payments Product', desc: 'Instant rails, open banking APIs and lending unit economics.', subjects: [{ name: 'Digital Banking, Payments & Open Finance Rails', sem: 'Sem 2' }, { name: 'Digital Lending, Credit Scoring & Fraud Risk', sem: 'Sem 3' }, { name: 'Blockchain Architecture & RegTech', sem: 'Sem 3' }] },
      { icon: 'users', title: 'Risk & Financial Analytics', desc: 'Quantitative risk testing, fraud prevention and governance.', subjects: [{ name: 'Corporate Financial Accounting & Statement Analysis', sem: 'Sem 1' }, { name: 'Python & Financial Data Analytics Lab', sem: 'Sem 2' }, { name: 'Investment Committee & Panel Defence', sem: 'Sem 4' }] },
    ],
    expertiseInfoBox: 'All coursework integrates spreadsheet financial discipline with contemporary fintech governance.',
    practice: {
      items: [
        { title: '3-Statement & DCF Modelling Labs', desc: 'Hands-on valuation workbooks built across corporate sectors.', status: 'In programme outline', confirmed: true },
        { title: 'Payments & Lending Unit-Economics Cases', desc: 'Real fee-split, float and delinquency stress models.', status: 'In programme outline', confirmed: true },
        { title: 'Optional Hybrid Workshops at Crestwood', desc: 'Weekend fintech clinics and peer valuation reviews.', status: 'In programme outline', confirmed: true },
        { title: 'Financial Terminal & Dataset Licenses', desc: 'External market data terminal access awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Financial modelling terminal & fintech risk dashboard',
    },
    careers: [
      { role: 'Financial Analyst', desc: 'Build corporate forecasts, M&A valuations and capital budgeting memos.', skills: ['Financial Modelling', 'DCF Valuation', 'Accounting Diagnostics', 'Ratio Analysis'] },
      { role: 'Fintech Product Manager', desc: 'Launch digital payments, lending or embedded finance workflows safely.', skills: ['Payment Rails', 'Open Finance APIs', 'Unit Economics', 'RegTech Compliance'] },
      { role: 'Corporate Treasury Lead', desc: 'Manage corporate liquidity, FX exposure, hedging and debt covenants.', skills: ['Treasury Operations', 'Derivatives', 'Liquidity Forecasting', 'Capital Structure'] },
      { role: 'Investment & Risk Associate', desc: 'Assess credit underwriting portfolios, counterparty risk and asset returns.', skills: ['Credit Risk', 'Quantitative Python Lab', 'Regulatory Governance', 'Thesis Defence'] },
    ],
  }),

  'pg-diploma-data-analytics': createCourseEntry('pg-diploma-data-analytics', {
    heroLead: 'A focused 12-month Postgraduate Diploma from Aldenbrook University that turns raw business datasets into SQL pipelines, executive BI dashboards and predictive insights.',
    discoverTitle: 'From raw data to decision-ready analytics in twelve months',
    discoverLead: 'Designed for graduates and working professionals who want practical command of analytics workflows without pausing work for two years. Over two concentrated semesters, master Python data wrangling, relational SQL, statistical testing, dashboard design and applied forecasting.',
    purpose: 'Build verifiable technical proficiency in preparing datasets, validating hypotheses and communicating executive insights visually.',
    whyStudy: 'Organisations generate more operational data than teams can interpret—analysts who pair clean SQL/Python workflows with clear business framing remain critical across sectors.',
    keyObjectives: [
      'Clean, join and transform multi-table enterprise datasets using Python and SQL',
      'Apply descriptive statistics, A/B hypothesis testing and regression forecasting',
      'Design self-service BI dashboards and present actionable insights clearly',
    ],
    suits: ['Aspiring data analysts', 'Operations & MIS executives', 'Finance & marketing coordinators', 'Software engineers shifting to data', 'Recent graduates building technical portfolios'],
    discoverImageHint: 'SQL query design, Python notebook & BI dashboard workspace',
    advantages: [
      { icon: 'video', title: 'Live coding & weekend clinics', desc: 'Follow guided LearnSpace coding sessions alongside recorded step-by-step walkthroughs.' },
      { icon: 'book', title: '100% Online flexibility', desc: 'Complete all lectures, query labs and capstone reviews remotely across 12 predictable months.' },
      { icon: 'chart', title: 'Hands-on SQL & Python labs', desc: 'Work through realistic e-commerce, operations and retention datasets with clean rubrics.' },
      { icon: 'mentor', title: 'Dataset & dashboard critiques', desc: 'Receive structured feedback on query performance, chart clarity and statistical validity.' },
      { icon: 'campus', title: 'Step-by-step coding onboarding', desc: 'Includes foundational Python & SQL primers so non-programmers ramp up confidently.' },
      { icon: 'loop', title: 'Recruiter-ready analytics capstone', desc: 'Graduate with a documented SQL + BI + forecasting portfolio project.' },
    ],
    outcomes: [
      { text: 'Write complex SQL joins, window functions and aggregations over relational schemas.', sem: 'Semester 1' },
      { text: 'Clean messy CSV/JSON datasets and automate exploratory analysis with Python.', sem: 'Semester 1' },
      { text: 'Run A/B experiment readouts, confidence intervals and hypothesis tests correctly.', sem: 'Semester 1' },
      { text: 'Build interactive executive KPI dashboards focused on decision clarity.', sem: 'Semester 2' },
      { text: 'Fit and interpret linear/logistic regression and time-series demand forecasts.', sem: 'Semester 2' },
      { text: 'Deliver an end-to-end business analytics capstone with documented code and slides.', sem: 'Semester 2' },
    ],
    outcomesImageHint: 'Interactive BI dashboard & statistical test comparison',
    skillsDeveloped: ['SQL & Window Functions', 'Python (Pandas / NumPy)', 'Data Cleaning & ETL Basics', 'A/B Testing & Statistics', 'BI Dashboard Storytelling', 'Regression Forecasting'],
    eligibility: "Bachelor's degree in any discipline. Prior programming is helpful but not mandatory; introductory Python and SQL primers are included (final rules awaiting confirmation by Aldenbrook University).",
    assessmentMethod: 'Weekly coding assignments, SQL/BI lab evaluations & analytics capstone presentation (rubric awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Foundations of Data, SQL & Statistics',
        subjects: [
          { code: '1.1', title: 'Relational Databases & Applied SQL Querying', explores: 'Normalised schemas, joins, CTEs, window functions and cohort retention queries.', learn: 'Extract, filter and aggregate multi-million-row transactional schemas accurately.', matters: 'SQL remains the universal daily language across business analytics teams.' },
          { code: '1.2', title: 'Python Programming & Data Wrangling Lab', explores: 'Python data structures, Pandas dataframes, missing-value handling and automated EDA.', learn: 'Write reproducible cleaning scripts that transform raw exports into analysis-ready tables.', matters: 'Replaces error-prone manual spreadsheet manipulation.' },
          { code: '1.3', title: 'Applied Statistics, Probability & Hypothesis Testing', explores: 'Distributions, sampling bias, p-values, confidence intervals and A/B test sizing.', learn: 'Design experiments and verify whether metric lifts are statistically sound.', matters: 'Prevents teams from making decisions on random short-term noise.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Visualisation, Forecasting & Analytics Capstone',
        subjects: [
          { code: '2.1', title: 'Executive BI Dashboards & Visual Storytelling', explores: 'Metric trees, KPI definitions, perceptual chart design and self-service drilldowns.', learn: 'Build dashboards that answer executive questions without clutter.', matters: 'Turns technical SQL outputs into decisions stakeholders actually act on.' },
          { code: '2.2', title: 'Predictive Analytics, Regression & Forecasting', explores: 'Linear/logistic regression, feature selection, error metrics and seasonal time-series forecasts.', learn: 'Forecast revenue/churn drivers and communicate model error bounds.', matters: 'Bridges backward-looking reporting with forward-looking planning.' },
          { code: '2.3', title: 'End-to-End Business Analytics Capstone', explores: 'Framing an industry business problem, cleaning raw tables, modelling trends and presenting takeaways.', learn: 'Deliver a portfolio-grade repository, dashboard and executive summary.', matters: 'Demonstrates full-cycle analytical competence on Day 1.' },
        ],
      },
    ],
    expertise: [
      { icon: 'compass', title: 'Data Engineering & Querying', desc: 'Relational modelling, SQL pipelines and Python data preparation.', subjects: [{ name: 'Relational Databases & Applied SQL Querying', sem: 'Sem 1' }, { name: 'Python Programming & Data Wrangling Lab', sem: 'Sem 1' }] },
      { icon: 'trending', title: 'Statistics & Forecasting', desc: 'Experiment design, causal pitfalls and predictive regression.', subjects: [{ name: 'Applied Statistics & Hypothesis Testing', sem: 'Sem 1' }, { name: 'Predictive Analytics & Forecasting', sem: 'Sem 2' }] },
      { icon: 'users', title: 'Decision Storytelling', desc: 'Executive KPI systems, BI dashboards and portfolio communication.', subjects: [{ name: 'Executive BI Dashboards & Storytelling', sem: 'Sem 2' }, { name: 'End-to-End Business Analytics Capstone', sem: 'Sem 2' }] },
    ],
    expertiseInfoBox: 'All modules combine core analytical theory with weekly applied coding and dashboard deliverables.',
    practice: {
      items: [
        { title: 'SQL & Python Sandbox Labs', desc: 'Guided query and notebook exercises across realistic business schemas.', status: 'In programme outline', confirmed: true },
        { title: 'End-to-End Capstone Dashboard', desc: 'Documented analytics capstone reviewed against rubric criteria.', status: 'In programme outline', confirmed: true },
        { title: 'Hosted Cloud Notebook / BI Licensing', desc: 'Exact BI software license allocation awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Code editor alongside business KPI visualisations',
    },
    careers: [
      { role: 'Data Analyst', desc: 'Own SQL pipelines, KPI tracking and recurring operational insights.', skills: ['SQL', 'Python Wrangling', 'A/B Testing', 'BI Dashboards'] },
      { role: 'Business Intelligence Analyst', desc: 'Design executive metric layers, automated dashboards and variance readouts.', skills: ['Metric Trees', 'Data Visualisation', 'Schema Design', 'Stakeholder Storytelling'] },
      { role: 'Operations & Growth Analyst', desc: 'Diagnose funnel bottlenecks, supply lead times and customer churn.', skills: ['Cohort Analysis', 'Forecasting', 'Experimentation', 'Quantitative Reasoning'] },
      { role: 'Junior Analytics Consultant', desc: 'Clean client datasets and deliver structured benchmark findings.', skills: ['Exploratory Analysis', 'Regression Modelling', 'Structured Slides', 'Data Quality'] },
    ],
  }),

  'mba-business-analytics-ai': createCourseEntry('mba-business-analytics-ai', {
    heroLead: 'A 24-month MBA from Aldenbrook University uniting core enterprise management with predictive machine learning, generative AI strategy and responsible data governance.',
    discoverTitle: 'Bridge executive management and applied AI systems',
    discoverLead: 'Modern leaders must do more than commission AI pilots—they must judge model ROI, data governance risk, experimentation rigour and workflow integration. This 24-month MBA integrates management core with Python/SQL foundations, machine learning, generative AI strategy and enterprise deployment.',
    purpose: 'Prepare future analytics leaders and product strategists to translate machine learning and AI capabilities into governed business outcomes.',
    whyStudy: 'Pure technical degrees miss P&L strategy, while traditional MBAs miss ML evaluation and LLM workflow risk—this track joins both disciplines rigorously.',
    keyObjectives: [
      'Translate ambiguous business problems into supervised ML, clustering or optimisation formulations',
      'Evaluate model accuracy, precision/recall trade-offs, drift and AI governance compliance',
      'Design generative AI / LLM product workflows and lead cross-functional data teams',
    ],
    suits: ['Senior analysts targeting leadership', 'Product & tech managers', 'Data science practitioners moving into strategy', 'Operations & consulting leads', 'AI-focused founders'],
    discoverImageHint: 'Executive AI architecture review & model evaluation metrics',
    advantages: [
      { icon: 'video', title: 'Dual business & technical faculty', desc: 'Learn statistical ML principles alongside corporate finance, operations and leadership on LearnSpace.' },
      { icon: 'campus', title: 'Optional Aldenbrook residencies', desc: 'Join hybrid AI strategy workshops and executive peer clinics in person when offered.' },
      { icon: 'chart', title: 'End-to-end ML & LLM labs', desc: 'Progress from SQL/Python pipelines to gradient boosting, uplift models and RAG architectures.' },
      { icon: 'book', title: 'AI Governance & ethics focus', desc: 'Examine privacy controls, model bias audits, hallucination guardrails and regulatory readiness.' },
      { icon: 'mentor', title: 'Pre-capstone architecture review', desc: 'Validate problem framing and ROI hypotheses with practitioners prior to capstone build.' },
      { icon: 'loop', title: 'Production AI strategy capstone', desc: 'Present both technical evaluation metrics and financial business case to a review panel.' },
    ],
    outcomes: [
      { text: 'Connect enterprise unit economics and strategy levers to measurable ML KPIs.', sem: 'Semester 1' },
      { text: 'Execute SQL data extraction, statistical inference and experiment design.', sem: 'Semester 1' },
      { text: 'Train, validate and interpret classification, regression and clustering models.', sem: 'Semester 2' },
      { text: 'Design enterprise Generative AI / LLM workflows with evaluation and cost controls.', sem: 'Semester 3' },
      { text: 'Establish data governance, model monitoring and ethical AI risk guardrails.', sem: 'Semester 3' },
      { text: 'Lead an enterprise AI deployment capstone and defend ROI + risk trade-offs.', sem: 'Semester 4' },
    ],
    outcomesImageHint: 'Machine learning evaluation matrix paired with business ROI projection',
    skillsDeveloped: ['Predictive ML & Feature Design', 'Python, SQL & Experimentation', 'Generative AI & LLM Strategy', 'AI Governance & Model Risk', 'Business Case & ROI Modelling', 'Analytics Team Leadership'],
    eligibility: "Bachelor's degree in any discipline. Foundational comfort with quantitative logic helps; guided Python and SQL onboarding primers are included (final terms awaiting confirmation by Aldenbrook University).",
    assessmentMethod: 'Technical labs, management case analyses, AI architecture brief & capstone defence (weightage awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Management Core & Data Foundations',
        subjects: [
          { code: '1.1', title: 'Managerial Economics, Finance & Enterprise KPIs', explores: 'Linking contribution margin, LTV/CAC and capital allocation to analytical initiatives.', learn: 'Quantify business impact before investing engineering time in data models.', matters: 'Ensures analytics teams chase value rather than vanity metrics.' },
          { code: '1.2', title: 'SQL, Data Warehousing & Exploratory Python', explores: 'Analytical schemas, feature tables, window functions and reproducible Python notebooks.', learn: 'Prepare clean modelling tables from operational business databases.', matters: 'Garbage-in prevents even advanced AI models from succeeding.' },
          { code: '1.3', title: 'Applied Statistics & Causal Experimentation', explores: 'Hypothesis testing, A/B testing pitfalls, Bayesian intuition and uplift estimation.', learn: 'Separate correlation from causation across customer and pricing tests.', matters: 'Prevents costly misattribution in strategic rollouts.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Predictive Machine Learning & Decision Science',
        subjects: [
          { code: '2.1', title: 'Supervised Machine Learning for Business', explores: 'Regularised regression, tree ensembles, cross-validation and churn/propensity scoring.', learn: 'Evaluate precision/recall and profit-curve trade-offs for business deployment.', matters: 'Turns predictive accuracy into concrete operational thresholds.' },
          { code: '2.2', title: 'Unsupervised Segmentation, Recommender & Optimisation', explores: 'Clustering, dimensionality reduction, pricing optimisation and operations routing.', learn: 'Match algorithms cleanly to inventory, segmentation and personalisation problems.', matters: 'Broadens decision science toolkit beyond basic prediction.' },
          { code: '2.3', title: 'Organisational Leadership & Leading Data Teams', explores: 'Structuring embedded vs hub-and-spoke analytics teams and stakeholder alignment.', learn: 'Hire, scope and manage cross-functional analysts, ML engineers and PMs.', matters: 'Essential bridge from senior individual contributor to analytics head.' },
        ],
      },
      {
        sem: 'Semester 3',
        title: 'Generative AI Strategy & Governance',
        subjects: [
          { code: '3.1', title: 'Generative AI, LLMs & Enterprise Workflows', explores: 'Foundation model capabilities, retrieval-augmented generation (RAG), latency and unit cost.', learn: 'Design grounded AI assistants and evaluate hallucination, latency and API cost.', matters: 'Equips leaders to separate real GenAI ROI from demo hype.' },
          { code: '3.2', title: 'Data Governance, Privacy & Responsible AI Risk', explores: 'Model drift monitoring, algorithmic fairness, PII safeguards and audit trails.', learn: 'Build AI risk checklists and deployment approval gates for enterprise teams.', matters: 'Required for safe AI scaling in regulated industries.' },
          { code: '3.3', title: 'Industry Review & AI Capstone Proposal', explores: 'Formulating a business + ML/GenAI deployment blueprint with baseline benchmarks.', learn: 'Align executive sponsors around measurable pilot-to-production criteria.', matters: 'Lays rigorous groundwork for Semester 4 execution.' },
        ],
      },
      {
        sem: 'Semester 4',
        title: 'Enterprise AI Capstone & Leadership Clinic',
        subjects: [
          { code: '4.1', title: 'Enterprise Analytics & AI Deployment Capstone', explores: 'Implementing an end-to-end ML or GenAI workflow with financial & governance documentation.', learn: 'Combine working model notebooks with executive rollout and risk plans.', matters: 'Showcases both technical rigour and general management command.' },
          { code: '4.2', title: 'Executive & Technical Panel Defence', explores: 'Defending architecture, error handling, ROI and governance choices live.', learn: 'Communicate technical confidence intervals smoothly to executives.', matters: 'Builds poise for VP/Director-level product & data reviews.' },
          { code: '4.3', title: 'Leadership Portfolio & Career Readiness Clinic', explores: 'Curating case studies, GitHub deliverables and architectural narratives.', learn: 'Articulate measurable data product leadership during senior interviews.', matters: 'Clarifies positioning for AI strategist & manager roles.' },
        ],
      },
    ],
    expertise: [
      { icon: 'trending', title: 'Predictive & Decision Science', desc: 'Statistics, experimentation and supervised ML for business.', subjects: [{ name: 'Applied Statistics & Causal Experimentation', sem: 'Sem 1' }, { name: 'Supervised Machine Learning for Business', sem: 'Sem 2' }, { name: 'Unsupervised & Optimisation Systems', sem: 'Sem 2' }] },
      { icon: 'compass', title: 'Generative AI & Governance', desc: 'LLM workflows, cost governance and responsible AI guardrails.', subjects: [{ name: 'Generative AI, LLMs & Enterprise Workflows', sem: 'Sem 3' }, { name: 'Data Governance, Privacy & Responsible AI', sem: 'Sem 3' }, { name: 'Enterprise Analytics & AI Capstone', sem: 'Sem 4' }] },
      { icon: 'users', title: 'Analytics Management & ROI', desc: 'Connecting models cleanly to P&L and team leadership.', subjects: [{ name: 'Managerial Economics, Finance & KPIs', sem: 'Sem 1' }, { name: 'Organisational Leadership & Leading Data Teams', sem: 'Sem 2' }, { name: 'Executive & Technical Panel Defence', sem: 'Sem 4' }] },
    ],
    expertiseInfoBox: 'Balances quantitative ML engineering awareness with strategic P&L leadership.',
    practice: {
      items: [
        { title: 'Supervised ML & Experimentation Notebooks', desc: 'Hands-on business prediction and causal testing labs.', status: 'In programme outline', confirmed: true },
        { title: 'GenAI / RAG Strategy & Governance Casework', desc: 'Architecture evaluations covering latency, cost and safety.', status: 'In programme outline', confirmed: true },
        { title: 'Optional Campus Strategy Workshops', desc: 'Hybrid workshops at Aldenbrook University.', status: 'In programme outline', confirmed: true },
        { title: 'GPU Compute Credits & Software Tiers', desc: 'Compute quotas and LLM API sandbox allowances awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Applied machine learning model validation & enterprise AI architecture diagram',
    },
    careers: [
      { role: 'Business Analytics Manager', desc: 'Lead BI, experimentation and forecasting teams across product or operations.', skills: ['Experiment Design', 'Predictive ML', 'Team Leadership', 'ROI Modelling'] },
      { role: 'AI Product Strategist', desc: 'Scope GenAI and ML workflows, UX guardrails and build-vs-buy economics.', skills: ['LLM Workflows', 'AI Governance', 'Unit Economics', 'Product Discovery'] },
      { role: 'Decision Science Consultant', desc: 'Solve pricing, churn and supply allocation problems with quantitative models.', skills: ['SQL & Python', 'Optimisation', 'Causal Inference', 'Executive Briefings'] },
      { role: 'Analytics Transformation Lead', desc: 'Modernise enterprise data warehousing and self-service governance.', skills: ['Data Warehousing', 'Privacy Controls', 'Change Management', 'Stakeholder Alignment'] },
    ],
  }),

  'mba-human-resource-management': createCourseEntry('mba-human-resource-management', {
    heroLead: 'A 24-month 100% online MBA from Northbridge University focused on strategic talent architecture, people analytics, total rewards, employment governance and organisational change.',
    discoverTitle: 'Strategic people leadership backed by analytics and governance',
    discoverLead: 'Modern HR leaders act as strategic partners shaping workforce productivity, hybrid culture, equitable pay systems and succession pipelines. Delivered 100% online over 4 semesters, this MBA combines core business finance and economics with deep HR domain mastery.',
    purpose: 'Develop strategic HR business partners and people leaders fluent in both workforce empathy and financial/analytical rigour.',
    whyStudy: 'Distributed work, AI reskilling and retention pressures require HR leaders who can link people initiatives directly to productivity, attrition cost and organisational agility.',
    keyObjectives: [
      'Design competency architectures, hiring pipelines and succession plans aligned to corporate goals',
      'Build people-analytics dashboards tracking attrition risk, hiring quality and DEI balance',
      'Structure transparent compensation bands, performance systems and compliant employee relations',
    ],
    suits: ['HR generalists & business partners', 'Talent acquisition leads', 'People operations specialists', 'Learning & L&D managers', 'Line managers shifting to people leadership'],
    discoverImageHint: 'People analytics & organisational design planning workshop',
    advantages: [
      { icon: 'video', title: '100% online interactive cohort', desc: 'Attend evening sessions on LearnSpace with zero mandatory travel alongside full-time HR roles.' },
      { icon: 'book', title: 'Roleplay & case workshops', desc: 'Practise compensation negotiations, restructuring plans and sensitive employee relations briefings.' },
      { icon: 'chart', title: 'People analytics labs', desc: 'Turn HRIS exports into retention diagnostics, hiring funnel metrics and pay-equity analyses.' },
      { icon: 'campus', title: 'Employment governance focus', desc: 'Examine policy frameworks, workplace compliance and ethical AI usage in hiring.' },
      { icon: 'mentor', title: 'HR transformation proposal review', desc: 'Test organisational design blueprints with experienced people leaders prior to capstone.' },
      { icon: 'loop', title: 'People strategy capstone', desc: 'Complete a multi-quarter workforce or culture transformation strategy.' },
    ],
    outcomes: [
      { text: 'Translate corporate financial targets into workforce capacity and cost budgets.', sem: 'Semester 1' },
      { text: 'Architect structured, bias-aware talent acquisition and onboarding systems.', sem: 'Semester 1' },
      { text: 'Build transparent job levelling, incentive plans and total rewards structures.', sem: 'Semester 2' },
      { text: 'Analyse HRIS attrition, engagement and productivity metrics quantitatively.', sem: 'Semester 2' },
      { text: 'Navigate labour compliance, conflict resolution and distributed change management.', sem: 'Semester 3' },
      { text: 'Design and defend an integrated people-strategy capstone.', sem: 'Semester 4' },
    ],
    outcomesImageHint: 'Workforce planning framework & compensation matrix presentation',
    skillsDeveloped: ['Talent Architecture & Hiring', 'People Analytics & HR Metrics', 'Compensation & Total Rewards', 'Organisational Design', 'Change Management', 'Employment Policy & Ethics'],
    eligibility: "Bachelor's degree in any discipline (preferred 1+ year HR or team management experience for working tracks; final criteria awaiting confirmation by Northbridge University).",
    assessmentMethod: 'Case studies, HR metrics projects, roleplay reviews & capstone presentation (rubric awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Business Context & Talent Foundations',
        subjects: [
          { code: '1.1', title: 'Business Economics, Finance & Workforce Budgeting', explores: 'Revenue per employee, headcount budgeting and financial justification for HR investments.', learn: 'Read company P&Ls and build credible annual headcount and L&D budgets.', matters: 'Gives HR partners an equal seat in CFO and CEO planning rooms.' },
          { code: '1.2', title: 'Strategic Talent Acquisition & Employer Brand', explores: 'Competency scorecards, structured interviewing, assessment validity and onboarding.', learn: 'Reduce mis-hire rates and design scalable hiring pipelines.', matters: 'Directly elevates organisational talent density.' },
          { code: '1.3', title: 'Organisational Behaviour & Hybrid Culture', explores: 'Motivation theory, team cohesion, psychological safety and remote work design.', learn: 'Diagnose cultural friction across distributed and hybrid teams.', matters: 'Keeps productivity high without burnout.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Total Rewards, L&D & People Analytics',
        subjects: [
          { code: '2.1', title: 'Compensation Architecture, Benefits & Performance Systems', explores: 'Job evaluation, pay bands, variable bonuses, equity logic and appraisal fairness.', learn: 'Design equitable, market-calibrated compensation bands.', matters: 'Drives retention and internal trust in rewards.' },
          { code: '2.2', title: 'People Analytics & Quantitative Workforce Planning', explores: 'Attrition cohort analysis, survey statistics, funnel conversion and skills forecasting.', learn: 'Turn HRIS spreadsheets into predictive turnover insights.', matters: 'Shifts HR decisions from anecdote to empirical evidence.' },
          { code: '2.3', title: 'Learning Systems, Leadership Pipelines & Succession', explores: 'Skill taxonomies, manager coaching, career ladders and succession planning.', learn: 'Identify critical role bench strength and structure measurable upskilling.', matters: 'Protects long-term leadership continuity.' },
        ],
      },
      {
        sem: 'Semester 3',
        title: 'Governance, Change & Global HR',
        subjects: [
          { code: '3.1', title: 'Employment Compliance, Policy & Workplace Ethics', explores: 'Contract principles, grievance redressal, workplace safety and ethical HR automation.', learn: 'Draft consistent workplace policies and audit compliance gaps.', matters: 'Safeguards employees and institutional integrity.' },
          { code: '3.2', title: 'Organisational Design, Restructuring & Change Management', explores: 'Span of control, matrix vs functional org charts and M&A cultural integration.', learn: 'Execute restructuring and change communications with clarity and care.', matters: 'Critical capability during fast growth or consolidation.' },
          { code: '3.3', title: 'Pre-Capstone People Strategy Brief', explores: 'Selecting a real workplace challenge in attrition, rewards or reskilling.', learn: 'Establish diagnostic metrics and leadership alignment milestones.', matters: 'Frames a practical, measurable Semester 4 capstone.' },
        ],
      },
      {
        sem: 'Semester 4',
        title: 'People Strategy Capstone',
        subjects: [
          { code: '4.1', title: 'Strategic Human Capital Transformation Capstone', explores: 'Comprehensive workforce plan integrating hiring, rewards, analytics and change.', learn: 'Deliver a cohesive executive roadmap ready for leadership sign-off.', matters: 'Validates readiness for senior HRBP & People Lead roles.' },
          { code: '4.2', title: 'Executive & CHRO Simulation Defence', explores: 'Defending workforce budget, risk mitigation and KPI targets live.', learn: 'Respond calmly to CEO/CFO trade-off challenges.', matters: 'Builds executive presence.' },
          { code: '4.3', title: 'HR Leadership Portfolio & Interview Readiness', explores: 'Organising policy frameworks, analytics readouts and case work.', learn: 'Present people-impact metrics clearly in senior interviews.', matters: 'Accelerates career progression across HR functions.' },
        ],
      },
    ],
    expertise: [
      { icon: 'users', title: 'Talent, Culture & Change', desc: 'Hiring validity, culture design and M&A change leadership.', subjects: [{ name: 'Strategic Talent Acquisition & Brand', sem: 'Sem 1' }, { name: 'Organisational Design & Change Management', sem: 'Sem 3' }, { name: 'Human Capital Transformation Capstone', sem: 'Sem 4' }] },
      { icon: 'trending', title: 'People Analytics & Rewards', desc: 'HR metrics, job levelling and compensation equity.', subjects: [{ name: 'Compensation Architecture & Performance', sem: 'Sem 2' }, { name: 'People Analytics & Workforce Planning', sem: 'Sem 2' }, { name: 'Business Economics & Workforce Budgeting', sem: 'Sem 1' }] },
      { icon: 'compass', title: 'Governance & L&D Pipelines', desc: 'Compliance, ethical policy and leadership succession.', subjects: [{ name: 'Learning Systems & Succession', sem: 'Sem 2' }, { name: 'Employment Compliance & Ethics', sem: 'Sem 3' }, { name: 'Executive & CHRO Simulation Defence', sem: 'Sem 4' }] },
    ],
    expertiseInfoBox: 'Designed for 100% online completion without pausing full-time People/HR roles.',
    practice: {
      items: [
        { title: 'HRIS Attrition & Compensation Workshops', desc: 'Practical pay-band and turnover analytics labs.', status: 'In programme outline', confirmed: true },
        { title: 'Restructuring & Policy Simulation Clinics', desc: 'Peer-tested policy memos and change rollout playbooks.', status: 'In programme outline', confirmed: true },
        { title: 'People Strategy Capstone Panel', desc: 'Live panel evaluation of final workforce roadmap.', status: 'In programme outline', confirmed: true },
        { title: 'Jurisdiction-Specific Labour Law Electives', desc: 'Regional employment law supplements awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Team planning & employee retention dashboard critique',
    },
    careers: [
      { role: 'HR Business Partner', desc: 'Advise business unit leaders on org design, talent gaps and performance.', skills: ['Workforce Budgeting', 'Org Design', 'Change Management', 'Stakeholder Coaching'] },
      { role: 'People Analytics Lead', desc: 'Build attrition models, compensation equity audits and hiring metrics.', skills: ['People Analytics', 'Survey Statistics', 'Pay Equity Analysis', 'Dashboarding'] },
      { role: 'Compensation & Rewards Manager', desc: 'Architect salary bands, incentive plans and executive benchmarking.', skills: ['Job Levelling', 'Total Rewards', 'Cost Modelling', 'Performance Systems'] },
      { role: 'Talent & L&D Director', desc: 'Lead structured hiring systems, leadership succession and reskilling.', skills: ['Structured Hiring', 'Competency Frameworks', 'Succession Planning', 'Policy Governance'] },
    ],
  }),

  'pg-diploma-financial-management': createCourseEntry('pg-diploma-financial-management', {
    heroLead: 'A practical 12-month 100% online Postgraduate Diploma from Crestwood School of Business focusing on corporate budgeting, capital structure, financial analysis and tax/compliance foundations.',
    discoverTitle: 'Practical command of corporate finance and accounting in one year',
    discoverLead: 'Built for professionals working in accounting, business operations, founders and finance coordinators who want rigorous mastery of financial reporting, cost budgeting, working capital optimisation and investment appraisal in 12 months.',
    purpose: 'Equip learners to prepare financial plans, audit cash flow health and evaluate capital investments systematically.',
    whyStudy: 'Operational managers and business owners often understand revenue well yet struggle with working capital crunches, tax planning and capital budgeting ROI.',
    keyObjectives: [
      'Analyse audited financial statements, liquidity ratios and cash conversion cycles',
      'Prepare departmental operating budgets, variance reports and cost-control models',
      'Evaluate capital expenditure using NPV, IRR and debt/equity financing trade-offs',
    ],
    suits: ['Accounts & finance executives', 'Operations & cost managers', 'Small business owners', 'Graduates targeting corporate finance roles', 'Non-finance managers stepping into P&L responsibility'],
    discoverImageHint: 'Corporate financial statements & capital budgeting review',
    advantages: [
      { icon: 'video', title: '100% Online evening sessions', desc: 'Live classes plus recorded walkthroughs on LearnSpace tailored around month-end close schedules.' },
      { icon: 'chart', title: 'Spreadsheet-first instruction', desc: 'Every core concept pairs with structured financial models and variance workbooks.' },
      { icon: 'book', title: 'Working capital & cost playbooks', desc: 'Focus heavily on real liquidity crunches, receivable days and margin sensitivity.' },
      { icon: 'mentor', title: 'Financial memo feedback', desc: 'Practise presenting capital expenditure approvals cleanly to senior finance reviewers.' },
      { icon: 'campus', title: 'Compliance & audit readiness', desc: 'Strengthen fluency across tax basics, audit trails and financial controls.' },
      { icon: 'loop', title: 'Corporate finance capstone', desc: 'Deliver a full 3-year budgeting & funding appraisal project.' },
    ],
    outcomes: [
      { text: 'Prepare and critique income statements, cash flow statements and ratio scorecards.', sem: 'Semester 1' },
      { text: 'Build flexible operating budgets, break-even analyses and variance reports.', sem: 'Semester 1' },
      { text: 'Optimise receivables, inventory, payables and short-term treasury liquidity.', sem: 'Semester 1' },
      { text: 'Apply NPV, IRR and payback metrics to capital expenditure proposals.', sem: 'Semester 2' },
      { text: 'Assess debt vs equity capital mixes and basic corporate tax implications.', sem: 'Semester 2' },
      { text: 'Complete an integrated financial planning & appraisal capstone project.', sem: 'Semester 2' },
    ],
    outcomesImageHint: 'Corporate cash flow forecast & budget variance table',
    skillsDeveloped: ['Financial Statement Analysis', 'Budgeting & Variance Control', 'Working Capital Management', 'Capital Budgeting (NPV / IRR)', 'Cost Accounting', 'Compliance & Risk Basics'],
    eligibility: "Bachelor's degree in commerce, business, engineering or any discipline with foundational numerical aptitude (final criteria awaiting confirmation by Crestwood School of Business).",
    assessmentMethod: 'Financial workbook exercises, scenario tests & capstone plan (rubric awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Reporting, Costing & Working Capital',
        subjects: [
          { code: '1.1', title: 'Financial Reporting & Statement Diagnostics', explores: 'Accrual policies, cash conversion, profitability ratios and red-flag detection.', learn: 'Turn raw annual reports into clear financial health diagnostics.', matters: 'Prevents misreading profit figures when cash is tightening.' },
          { code: '1.2', title: 'Managerial Costing, Budgeting & Variance Control', explores: 'Fixed/variable cost behaviour, activity-based costing and zero-based budgets.', learn: 'Build annual department budgets and explain variance gaps clearly.', matters: 'Core responsibility in FP&A and operations finance.' },
          { code: '1.3', title: 'Working Capital & Short-Term Liquidity Management', explores: 'Receivables ageing, inventory turns, credit terms and short-term credit lines.', learn: 'Improve free cash flow without harming supplier or customer relationships.', matters: 'Liquidity management keeps growing enterprises solvent.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Capital Appraisal, Governance & Capstone',
        subjects: [
          { code: '2.1', title: 'Capital Structure & Long-Term Investment Appraisal', explores: 'Time value of money, cost of debt/equity, NPV, IRR and scenario testing.', learn: 'Approve or reject expansion projects rigorously on risk-adjusted returns.', matters: 'Protects capital from low-return investments.' },
          { code: '2.2', title: 'Corporate Tax Foundations, Internal Controls & Risk', explores: 'Audit readiness, delegation matrices, compliance workflows and tax impact on cash flow.', learn: 'Design sound internal financial controls and tax-aware cash projections.', matters: 'Reduces leakage, fraud exposure and compliance penalties.' },
          { code: '2.3', title: 'Applied Corporate Financial Plan Capstone', explores: 'Synthesising budget, working capital and expansion capex for an enterprise.', learn: 'Produce a cohesive 3-year financial plan and executive summary.', matters: 'Creates an immediately usable FP&A portfolio deliverable.' },
        ],
      },
    ],
    expertise: [
      { icon: 'chart', title: 'Accounting & Cost Control', desc: 'Reporting diagnostics, costing and variance analysis.', subjects: [{ name: 'Financial Reporting & Statement Diagnostics', sem: 'Sem 1' }, { name: 'Managerial Costing, Budgeting & Variance Control', sem: 'Sem 1' }] },
      { icon: 'trending', title: 'Cash Flow & Capital Decisions', desc: 'Liquidity cycles, debt/equity mix and capex appraisal.', subjects: [{ name: 'Working Capital & Short-Term Liquidity', sem: 'Sem 1' }, { name: 'Capital Structure & Investment Appraisal', sem: 'Sem 2' }] },
      { icon: 'compass', title: 'Controls & Financial Planning', desc: 'Internal governance and integrated 3-year financial planning.', subjects: [{ name: 'Corporate Tax Foundations & Internal Controls', sem: 'Sem 2' }, { name: 'Applied Corporate Financial Plan Capstone', sem: 'Sem 2' }] },
    ],
    expertiseInfoBox: 'Focused 12-month syllabus ideal for working professionals seeking rapid corporate finance fluency.',
    practice: {
      items: [
        { title: 'Spreadsheet Budgeting & Variance Labs', desc: 'Monthly budget construction and scenario testing workbooks.', status: 'In programme outline', confirmed: true },
        { title: '3-Year Financial Plan Capstone', desc: 'Integrated capex and cash flow thesis reviewed by faculty.', status: 'In programme outline', confirmed: true },
        { title: 'Regional Tax Supplement Details', desc: 'Jurisdiction-specific corporate tax briefings awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Excel financial planning & capex ROI comparison',
    },
    careers: [
      { role: 'FP&A Analyst', desc: 'Manage forecasting models, department budgets and variance readouts.', skills: ['Budgeting', 'Variance Analysis', 'Cash Forecasting', 'Financial Reporting'] },
      { role: 'Corporate Finance Associate', desc: 'Evaluate capex investments, bank facilities and capital structure options.', skills: ['NPV / IRR', 'Cost of Capital', 'Ratio Diagnostics', 'Liquidity Planning'] },
      { role: 'Cost & Management Accountant', desc: 'Optimise product margins, unit costs and operational efficiency.', skills: ['Cost Accounting', 'Break-Even Modelling', 'Margin Sensitivity', 'Internal Controls'] },
      { role: 'Accounts & Treasury Coordinator', desc: 'Oversee working capital cycles, vendor terms and audit documentation.', skills: ['Working Capital', 'Audit Controls', 'Tax Awareness', 'Treasury Operations'] },
    ],
  }),

  'pg-diploma-digital-marketing': createCourseEntry('pg-diploma-digital-marketing', {
    heroLead: 'An intensive 9-month 100% online Postgraduate Diploma from Meridian Institute of Management focused on high-converting organic search, paid acquisition, conversion funnels and retention lifecycles.',
    discoverTitle: 'Execution-first growth skills in nine focused months',
    discoverLead: 'Tailored for career switchers, entrepreneurs, social/content marketers and early-career specialists who want practical fluency across SEO, paid search/social media, landing-page conversion, web analytics and CRM email automation within 9 months.',
    purpose: 'Build practical digital campaign planning, execution, measurement and optimisation skills.',
    whyStudy: 'Digital channels shift rapidly—marketers need durable grounding in search intent, funnel diagnostics, creative testing and lifecycle ROI rather than fleeting platform hacks.',
    keyObjectives: [
      'Execute technical/content SEO audits alongside structured SEM and paid social campaigns',
      'Improve landing-page conversion rates through messaging hierarchy and A/B experiments',
      'Instrument campaign analytics tags and build automated CRM retention sequences',
    ],
    suits: ['Early-career marketers', 'Freelancers & agency coordinators', 'Founders & small business operators', 'Content & social specialists', 'Career switchers into digital growth'],
    discoverImageHint: 'Digital campaign planner, conversion funnel & ad analytics board',
    advantages: [
      { icon: 'video', title: 'Rapid 9-month 100% online pace', desc: 'Evening sessions + LearnSpace recordings designed to move learners from basics to live launch briefs fast.' },
      { icon: 'chart', title: 'Channel-by-channel labs', desc: 'Plan real keyword trees, ad group structures, landing wireframes and lifecycle flows.' },
      { icon: 'book', title: 'Conversion copy & UX clinics', desc: 'Audit landing pages for clarity, trust signals and form drop-off points.' },
      { icon: 'mentor', title: 'Campaign critique workshops', desc: 'Receive practitioner reviews on media plans, creative briefs and attribution assumptions.' },
      { icon: 'campus', title: 'Retention beyond clicks', desc: 'Dedicated lifecycle CRM module covering onboarding sequences and win-back flows.' },
      { icon: 'loop', title: 'Live launch brief capstone', desc: 'Graduate with a complete multi-channel campaign blueprint ready for portfolios.' },
    ],
    outcomes: [
      { text: 'Conduct keyword research, on-page audits and content topic clustering.', sem: 'Semester 1' },
      { text: 'Structure paid search and paid social campaigns with disciplined audience and budget splits.', sem: 'Semester 1' },
      { text: 'Design high-clarity landing page funnels and hypothesis-driven A/B tests.', sem: 'Semester 1' },
      { text: 'Configure campaign UTMs, conversion events and multi-channel funnel reports.', sem: 'Semester 2' },
      { text: 'Build segmented email/CRM lifecycle automations driving repeat engagement.', sem: 'Semester 2' },
      { text: 'Deliver an integrated 90-day digital launch plan and budget forecast.', sem: 'Semester 2' },
    ],
    outcomesImageHint: 'SEO keyword map & paid acquisition ROAS scorecard',
    skillsDeveloped: ['Technical & Content SEO', 'Paid Search (SEM) & Paid Social', 'Landing Page & CRO Testing', 'Google / Web Analytics Funnels', 'CRM & Lifecycle Automation', 'Media Budgeting'],
    eligibility: "Bachelor's degree in any discipline (final-year graduates or early-career professionals welcome; exact rules awaiting confirmation by Meridian Institute of Management).",
    assessmentMethod: 'Channel audits, media plans, CRO wireframe & final campaign capstone (weightage awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Acquisition Systems & Conversion Funnels',
        subjects: [
          { code: '1.1', title: 'Digital Strategy, Audience Framing & Content SEO', explores: 'Search intent mapping, technical crawl hygiene, content architecture and organic growth.', learn: 'Build an editorial + technical SEO roadmap ranked by commercial intent.', matters: 'Compounds sustainable low-CAC acquisition over time.' },
          { code: '1.2', title: 'Paid Search (SEM) & Paid Social Media Systems', explores: 'Bidding mechanics, keyword match types, creative testing matrices and ROAS guardrails.', learn: 'Allocate test budgets cleanly across search and social ad formats.', matters: 'Gives teams disciplined control over paid spend.' },
          { code: '1.3', title: 'Conversion Copywriting & Landing Page Funnels', explores: 'Value proposition clarity, friction audits, form design and A/B test hypotheses.', learn: 'Diagnose where traffic drops off and redesign conversion steps.', matters: 'Doubling conversion rate halves effective acquisition cost.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Analytics, CRM Retention & Launch Capstone',
        subjects: [
          { code: '2.1', title: 'Web Analytics, Tagging & Funnel Reporting', explores: 'UTM taxonomy, event tracking, funnel drop-off diagnostics and attribution limits.', learn: 'Build trustworthy acquisition and conversion dashboards.', matters: 'Ensures spend decisions reflect real business outcomes.' },
          { code: '2.2', title: 'CRM Retention, Email & Lifecycle Automation', explores: 'Triggered onboarding, segmentation, deliverability hygiene and repeat-purchase loops.', learn: 'Map triggered lifecycle messaging across customer stages.', matters: 'Maximises lifetime value from already-acquired customers.' },
          { code: '2.3', title: '90-Day Omnichannel Growth Launch Capstone', explores: 'Combining SEO, paid media, CRO and retention into one realistic budget & calendar.', learn: 'Present and defend creative, channel and ROI projections cleanly.', matters: 'Creates a practical showcase for digital marketing interviews.' },
        ],
      },
    ],
    expertise: [
      { icon: 'compass', title: 'Organic & Paid Acquisition', desc: 'Search intent SEO paired with disciplined paid media.', subjects: [{ name: 'Digital Strategy & Content SEO', sem: 'Sem 1' }, { name: 'Paid Search & Paid Social Systems', sem: 'Sem 1' }] },
      { icon: 'trending', title: 'Conversion & Funnel Analytics', desc: 'Landing UX clarity, CRO experiments and UTM tracking.', subjects: [{ name: 'Conversion Copywriting & Landing Funnels', sem: 'Sem 1' }, { name: 'Web Analytics, Tagging & Reporting', sem: 'Sem 2' }] },
      { icon: 'users', title: 'Retention & Integrated Launch', desc: 'Lifecycle CRM flows and 90-day multi-channel execution.', subjects: [{ name: 'CRM Retention & Lifecycle Automation', sem: 'Sem 2' }, { name: '90-Day Omnichannel Launch Capstone', sem: 'Sem 2' }] },
    ],
    expertiseInfoBox: 'Fast-paced 9-month online curriculum designed for immediate campaign application.',
    practice: {
      items: [
        { title: 'SEO Audit & Media Plan Labs', desc: 'Hands-on keyword clustering and paid budget spreadsheets.', status: 'In programme outline', confirmed: true },
        { title: '90-Day Digital Launch Capstone', desc: 'Complete launch strategy critiqued by practitioners.', status: 'In programme outline', confirmed: true },
        { title: 'Ad Platform Sandbox Budget / Tool Access', desc: 'Whether live ad credits or simulated dashboards are supplied awaits confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Omnichannel acquisition & retention lifecycle flowchart',
    },
    careers: [
      { role: 'Digital Marketing Specialist', desc: 'Run multi-channel search, social and content calendars.', skills: ['SEO Audits', 'Paid Search', 'Media Planning', 'UTM Tracking'] },
      { role: 'Performance Marketing Executive', desc: 'Optimise campaign ROAS, CPA targets and creative testing.', skills: ['Bidding Logic', 'Creative Matrices', 'Budget Pacing', 'Attribution'] },
      { role: 'CRM & Retention Coordinator', desc: 'Manage lifecycle segments, onboarding drips and churn prevention.', skills: ['Lifecycle Mapping', 'Segmentation', 'Copy Testing', 'Cohort Retention'] },
      { role: 'SEO & Growth Associate', desc: 'Scale organic search visibility and landing page conversion rates.', skills: ['Keyword Strategy', 'On-Page SEO', 'CRO Wireframes', 'Analytics'] },
    ],
  }),

  'mba-information-technology-management': createCourseEntry('mba-information-technology-management', {
    heroLead: 'A 24-month MBA from Harlow Institute of Technology bridging engineering execution, enterprise cloud governance, agile delivery, cybersecurity risk and digital transformation leadership.',
    discoverTitle: 'Lead technology delivery, governance and enterprise architecture',
    discoverLead: 'Built for software engineers, project managers, tech leads and systems architects advancing into IT program leadership and CIO/CTO-track decision-making. Combine MBA financial and strategic foundations with enterprise architecture, agile portfolio governance and cybersecurity management.',
    purpose: 'Bridge engineering complexity and executive business strategy across large-scale software, cloud and security initiatives.',
    whyStudy: 'Technical brilliance alone rarely delivers enterprise transformation—organisations need leaders who can align cloud TCO budgets, vendor risk, agile roadmaps and security posture.',
    keyObjectives: [
      'Evaluate enterprise cloud build-vs-buy economics, vendor SLAs and IT TCO budgets',
      'Direct multi-team agile delivery, DevSecOps governance and incident reliability',
      'Lead enterprise digital transformation and cybersecurity compliance initiatives',
    ],
    suits: ['Software engineers moving into leadership', 'IT project & delivery managers', 'Systems & solutions architects', 'Engineering managers', 'Enterprise consultants'],
    discoverImageHint: 'Enterprise IT architecture & agile portfolio roadmap session',
    advantages: [
      { icon: 'video', title: 'Live tech-management cohorts', desc: 'Weekend & evening online classes with LearnSpace recordings tailored around release schedules.' },
      { icon: 'campus', title: 'Optional Harlow campus clinics', desc: 'Attend hybrid architecture clinics and leadership simulations in person.' },
      { icon: 'chart', title: 'IT TCO & vendor economics', desc: 'Master cloud FinOps, SaaS vendor negotiations and software ROI appraisal.' },
      { icon: 'book', title: 'Cybersecurity & governance depth', desc: 'Cover ISO/SOC readiness intuition, incident response playbooks and data resilience.' },
      { icon: 'mentor', title: 'Architecture review panels', desc: 'Present modernisation roadmaps to principal engineering and IT governance reviewers.' },
      { icon: 'loop', title: 'Enterprise modernisation capstone', desc: 'Deliver an end-to-end cloud & IT transformation blueprint.' },
    ],
    outcomes: [
      { text: 'Justify software, cloud and infrastructure investments using TCO and FinOps models.', sem: 'Semester 1' },
      { text: 'Design resilient enterprise system architectures and API integration standards.', sem: 'Semesters 1–2' },
      { text: 'Govern multi-squad agile delivery, release risk and SRE service-level agreements.', sem: 'Semester 2' },
      { text: 'Lead cybersecurity risk registers, vendor compliance and business continuity.', sem: 'Semester 3' },
      { text: 'Align technical teams, procurement and executive stakeholders during transformation.', sem: 'Semesters 2–3' },
      { text: 'Deliver and defend a production IT modernisation capstone before a panel.', sem: 'Semester 4' },
    ],
    outcomesImageHint: 'Cloud FinOps budget alongside agile delivery dashboard',
    skillsDeveloped: ['Enterprise IT Strategy & FinOps', 'Cloud & Microservices Governance', 'Agile Portfolio Delivery', 'Cybersecurity & Risk Management', 'Vendor & SLA Negotiation', 'Digital Transformation'],
    eligibility: "Bachelor's degree in engineering, CS, IT or any discipline with working familiarity in software or technology teams (final rules awaiting confirmation by Harlow Institute of Technology).",
    assessmentMethod: 'Architecture case critiques, IT governance proposals & modernisation capstone defence (weightage awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'IT Economics & Enterprise Core',
        subjects: [
          { code: '1.1', title: 'IT Economics, FinOps & Technology Budgeting', explores: 'Capex vs opex cloud models, software TCO, licensing and portfolio ROI.', learn: 'Build credible engineering and cloud budgets for CFO scrutiny.', matters: 'Prevents runaway cloud bills and unaligned tech spend.' },
          { code: '1.2', title: 'Managerial Strategy & Enterprise Business Models', explores: 'Platform competition, SaaS unit economics and digital disruption strategy.', learn: 'Connect product engineering roadmaps directly to market differentiation.', matters: 'Lifts engineers from feature tickets to strategic business thinking.' },
          { code: '1.3', title: 'Organisational Leadership for Engineering Teams', explores: 'Team topologies, cognitive load, technical career ladders and feedback culture.', learn: 'Scale high-trust engineering teams cleanly across geographies.', matters: 'Retains senior engineers while improving delivery pace.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Systems Architecture & Agile Delivery',
        subjects: [
          { code: '2.1', title: 'Enterprise Cloud Architecture & Microservices Governance', explores: 'Monolith-to-modular trade-offs, API gateways, multi-region availability and data stores.', learn: 'Evaluate architectural options against latency, cost and maintainability.', matters: 'Enables informed trade-off reviews with principal architects.' },
          { code: '2.2', title: 'Agile Portfolio Management, DevOps & SRE Metrics', explores: 'DORA metrics, release governance, incident post-mortems and error budgets.', learn: 'Balance deployment velocity with production stability reliably.', matters: 'Turns agile ceremonies into measurable operational excellence.' },
          { code: '2.3', title: 'Enterprise Data Platforms & Analytics Strategy', explores: 'Data lakes, event streaming, governance catalogues and BI scalability.', learn: 'Design data pipelines that empower business teams safely.', matters: 'Ensures reliable data infrastructure across the enterprise.' },
        ],
      },
      {
        sem: 'Semester 3',
        title: 'Security, Vendors & Digital Transformation',
        subjects: [
          { code: '3.1', title: 'Cybersecurity Governance, Zero Trust & Compliance', explores: 'Threat modelling, IAM principles, SOC/ISO frameworks and disaster recovery drills.', learn: 'Prioritise security investments and executive incident readiness.', matters: 'Protects enterprise continuity and customer trust.' },
          { code: '3.2', title: 'IT Procurement, Vendor Governance & Global Delivery', explores: 'RFP scoring, SaaS contract clauses, SLA penalties and outsourcing governance.', learn: 'Negotiate vendor agreements that protect uptime and avoid lock-in.', matters: 'Eliminates hidden long-term operational risks.' },
          { code: '3.3', title: 'Pre-Capstone Modernisation Proposal', explores: 'Auditing a legacy estate and scoping a phased cloud/agile migration.', learn: 'Define phasing, migration risk gates and budget milestones.', matters: 'Sets clear execution structure for Semester 4.' },
        ],
      },
      {
        sem: 'Semester 4',
        title: 'Technology Modernisation Capstone',
        subjects: [
          { code: '4.1', title: 'Enterprise Technology Modernisation Capstone', explores: 'Complete architecture, FinOps budget, security posture and rollout roadmap.', learn: 'Integrate technical, vendor and leadership choices into one plan.', matters: 'Serves as flagship proof of enterprise IT leadership readiness.' },
          { code: '4.2', title: 'CIO / Architecture Review Panel Defence', explores: 'Defending system resilience, cost assumptions and migration risk live.', learn: 'Answer probing business and technical panel questions crisply.', matters: 'Prepares learners for executive leadership committees.' },
          { code: '4.3', title: 'Tech Leadership Portfolio & Interview Clinic', explores: 'Structuring architecture case briefs and delivery metrics for senior roles.', learn: 'Articulate large-scale engineering leadership impact effectively.', matters: 'Supports Director, VP and IT Program Manager transitions.' },
        ],
      },
    ],
    expertise: [
      { icon: 'compass', title: 'Architecture & Delivery', desc: 'Cloud modernisation, DORA velocity and enterprise data design.', subjects: [{ name: 'Enterprise Cloud Architecture & Governance', sem: 'Sem 2' }, { name: 'Agile Portfolio, DevOps & SRE', sem: 'Sem 2' }, { name: 'Technology Modernisation Capstone', sem: 'Sem 4' }] },
      { icon: 'trending', title: 'FinOps & Vendor Economics', desc: 'Cloud TCO optimisation, ROI cases and procurement governance.', subjects: [{ name: 'IT Economics, FinOps & Budgeting', sem: 'Sem 1' }, { name: 'IT Procurement & Vendor Governance', sem: 'Sem 3' }, { name: 'Managerial Strategy & Business Models', sem: 'Sem 1' }] },
      { icon: 'users', title: 'Security & Engineering Leadership', desc: 'Zero-trust compliance and scaling distributed tech teams.', subjects: [{ name: 'Leadership for Engineering Teams', sem: 'Sem 1' }, { name: 'Cybersecurity Governance & Zero Trust', sem: 'Sem 3' }, { name: 'CIO / Architecture Panel Defence', sem: 'Sem 4' }] },
    ],
    expertiseInfoBox: 'Tailored for engineers and IT managers transitioning into enterprise leadership.',
    practice: {
      items: [
        { title: 'Cloud FinOps & Legacy Migration Audits', desc: 'Realistic TCO and risk-phasing technical cases.', status: 'In programme outline', confirmed: true },
        { title: 'Enterprise Modernisation Capstone & Panel', desc: 'Architecture & budget plan critiqued by practitioners.', status: 'In programme outline', confirmed: true },
        { title: 'Optional Campus Architecture Workshops', desc: 'Hybrid workshops at Harlow Institute of Technology.', status: 'In programme outline', confirmed: true },
        { title: 'Certification Exam Vouchers / Cloud Credits', desc: 'External vendor certification inclusion awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Enterprise systems topology & reliability SLO dashboard',
    },
    careers: [
      { role: 'IT Program Manager', desc: 'Coordinate multi-team delivery, budgets and executive transformation milestones.', skills: ['Agile Portfolio', 'IT Budgeting', 'Vendor Governance', 'Stakeholder Alignment'] },
      { role: 'Technology Delivery Manager', desc: 'Own production reliability, release governance and engineering productivity.', skills: ['DORA Metrics', 'SRE Governance', 'Team Leadership', 'Risk Mitigation'] },
      { role: 'Enterprise Solutions Manager', desc: 'Guide cloud architecture choices, build-vs-buy specs and security controls.', skills: ['Cloud Governance', 'FinOps', 'Enterprise Security', 'System Integration'] },
      { role: 'Digital Transformation Lead', desc: 'Modernise legacy platforms, data estates and cross-functional workflows.', skills: ['Change Leadership', 'Data Strategy', 'Migration Phasing', 'Business Strategy'] },
    ],
  }),

  'pg-diploma-cloud-devops': createCourseEntry('pg-diploma-cloud-devops', {
    heroLead: 'A hands-on 12-month Postgraduate Diploma from Harlow Institute of Technology covering cloud networking, Linux & containers, CI/CD pipelines, Infrastructure as Code and Site Reliability Engineering.',
    discoverTitle: 'Architect resilient cloud infrastructure and automated delivery pipelines',
    discoverLead: 'Built for developers, sysadmins, QA engineers and aspiring DevOps engineers who want applied mastery of modern cloud platforms, container orchestration, GitOps CI/CD automation, Terraform-style Infrastructure as Code and production observability in 12 months.',
    purpose: 'Develop practical operational mastery to build, automate, monitor and secure reliable production cloud environments.',
    whyStudy: 'Manual deployments and fragile servers slow software delivery—engineers fluent in reproducible IaC, containers and SRE reliability remain foundational to modern software teams.',
    keyObjectives: [
      'Provision VPCs, IAM least-privilege boundaries, load balancers and scalable compute tiers',
      'Containerise microservices and design automated CI/CD build, test and deploy pipelines',
      'Automate infrastructure using declarative IaC and enforce SLO observability & incident response',
    ],
    suits: ['Software developers', 'System & network administrators', 'QA / build-and-release engineers', 'IT infrastructure specialists', 'Technical graduates entering DevOps/SRE'],
    discoverImageHint: 'Cloud VPC topology, container orchestration & CI/CD pipeline trace',
    advantages: [
      { icon: 'video', title: 'Guided labs + evening sessions', desc: 'Live architecture walkthroughs on LearnSpace backed by reproducible command-line lab recordings.' },
      { icon: 'campus', title: 'Optional Harlow lab workshops', desc: 'Join weekend cloud troubleshooting clinics on campus or study completely remotely.' },
      { icon: 'chart', title: 'Observability & SRE focus', desc: 'Implement structured logs, metrics dashboards, alerting thresholds and error budgets.' },
      { icon: 'book', title: 'IaC & security-by-default', desc: 'Build modular infrastructure templates with secrets management and IAM hardening.' },
      { icon: 'mentor', title: 'Principal engineer code reviews', desc: 'Receive feedback on Dockerfiles, pipeline YAML, IaC modules and runbooks.' },
      { icon: 'loop', title: 'Production cloud deployment capstone', desc: 'Ship a resilient multi-tier architecture deployed through automated CI/CD.' },
    ],
    outcomes: [
      { text: 'Configure Linux systems, virtual networking, DNS, TLS and cloud IAM boundaries.', sem: 'Semester 1' },
      { text: 'Package applications into minimal, secure containers and orchestrated clusters.', sem: 'Semester 1' },
      { text: 'Automate build, security scanning, test and zero-downtime deployment pipelines.', sem: 'Semester 1' },
      { text: 'Provision repeatable multi-environment cloud stacks with declarative Infrastructure as Code.', sem: 'Semester 2' },
      { text: 'Instrument metrics, distributed tracing, SLO alerts and blameless incident runbooks.', sem: 'Semester 2' },
      { text: 'Deploy and document an automated production cloud architecture capstone.', sem: 'Semester 2' },
    ],
    outcomesImageHint: 'Automated CI/CD deployment log paired with Kubernetes health metrics',
    skillsDeveloped: ['Cloud Architecture & IAM', 'Linux, Networking & Containers', 'CI/CD Pipeline Automation', 'Infrastructure as Code (IaC)', 'Kubernetes Orchestration Basics', 'SRE Monitoring & Incident Ops'],
    eligibility: "Bachelor's degree in engineering, computer science, IT or any discipline with basic familiarity in software or Linux/networking concepts (final rules awaiting confirmation by Harlow Institute of Technology).",
    assessmentMethod: 'Hands-on infrastructure labs, pipeline builds & capstone architecture defence (rubric awaiting confirmation)',
    roadmap: [
      {
        sem: 'Semester 1',
        title: 'Cloud Systems, Containers & CI/CD',
        subjects: [
          { code: '1.1', title: 'Cloud Architecture, Linux & Virtual Networking', explores: 'VPC subnets, routing tables, security groups, IAM roles, TLS termination and storage.', learn: 'Design segmented cloud networks with least-privilege access control.', matters: 'Sound networking & IAM prevent 90% of cloud outages and breaches.' },
          { code: '1.2', title: 'Containers & Orchestration Foundations', explores: 'Multi-stage Docker builds, image hardening, pods, services, autoscaling and rolling updates.', learn: 'Package services reproducibly and manage declarative cluster workloads.', matters: 'Eliminates environment drift between developer laptops and production.' },
          { code: '1.3', title: 'CI/CD Delivery Pipelines & DevSecOps Gates', explores: 'Automated linting, unit tests, SAST/dependency checks, artifact registries and blue/green deploys.', learn: 'Automate safe, repeatable code-to-production deployment pipelines.', matters: 'Increases shipping frequency while catching defects early.' },
        ],
      },
      {
        sem: 'Semester 2',
        title: 'Infrastructure as Code, SRE & Capstone',
        subjects: [
          { code: '2.1', title: 'Infrastructure as Code & Configuration Automation', explores: 'Modular Terraform concepts, remote state locking, drift detection and environment parity.', learn: 'Provision identical staging and production environments reliably from version-controlled code.', matters: 'Replaces brittle click-ops manual cloud configuration.' },
          { code: '2.2', title: 'Site Reliability Engineering, Observability & FinOps', explores: 'SLIs/SLOs, Prometheus-style metrics, structured logging, alerting and cloud cost hygiene.', learn: 'Detect latency spikes before users report them and write clear runbooks.', matters: 'Keeps production systems reliable and affordable at scale.' },
          { code: '2.3', title: 'Automated Production Cloud Capstone', explores: 'Provisioning a live app stack cleanly via IaC + CI/CD + monitoring dashboards.', learn: 'Document architectural choices, failover paths and recovery runbooks.', matters: 'Demonstrates verifiable hands-on DevOps capability.' },
        ],
      },
    ],
    expertise: [
      { icon: 'compass', title: 'Cloud & Container Systems', desc: 'VPC networking, IAM hardening and container orchestration.', subjects: [{ name: 'Cloud Architecture, Linux & Networking', sem: 'Sem 1' }, { name: 'Containers & Orchestration Foundations', sem: 'Sem 1' }] },
      { icon: 'trending', title: 'CI/CD & Infrastructure as Code', desc: 'Declarative provisioning and automated security gates.', subjects: [{ name: 'CI/CD Delivery Pipelines & DevSecOps', sem: 'Sem 1' }, { name: 'Infrastructure as Code & Automation', sem: 'Sem 2' }] },
      { icon: 'users', title: 'SRE Reliability & Capstone Ops', desc: 'SLOs, observability alerts and production launch readiness.', subjects: [{ name: 'SRE, Observability & Cloud FinOps', sem: 'Sem 2' }, { name: 'Automated Production Cloud Capstone', sem: 'Sem 2' }] },
    ],
    expertiseInfoBox: 'Two intensive semesters built around reproducible CLI workflows and automation.',
    practice: {
      items: [
        { title: 'Containerisation & Pipeline Labs', desc: 'Build multi-stage containers and automated CI/CD checks.', status: 'In programme outline', confirmed: true },
        { title: 'IaC & Production Cloud Capstone', desc: 'End-to-end automated stack deployment reviewed by practitioners.', status: 'In programme outline', confirmed: true },
        { title: 'Optional Harlow Campus Weekend Labs', desc: 'In-person infrastructure troubleshooting clinics.', status: 'In programme outline', confirmed: true },
        { title: 'Managed Cloud Sandbox Account Quotas', desc: 'Included monthly cloud credit allowance awaiting confirmation.', status: 'Awaiting confirmation', confirmed: false },
      ],
      imageHint: 'Terminal IaC deployment alongside container latency & SLO graphs',
    },
    careers: [
      { role: 'DevOps Engineer', desc: 'Build and maintain CI/CD pipelines, build automation and release reliability.', skills: ['CI/CD Pipelines', 'Containers', 'Linux', 'Scripting & Automation'] },
      { role: 'Cloud Infrastructure Engineer', desc: 'Provision scalable VPCs, IAM boundaries and IaC modules.', skills: ['Cloud Networking', 'IaC Modules', 'IAM Security', 'FinOps Basics'] },
      { role: 'Site Reliability Associate', desc: 'Instrument SLO dashboards, incident alerts and automated failover.', skills: ['Observability', 'SLO Design', 'Runbooks', 'Cluster Operations'] },
      { role: 'Cloud Solutions Associate', desc: 'Design resilient deployment architectures across multi-tier applications.', skills: ['System Design', 'Security Gates', 'High Availability', 'Cost Control'] },
    ],
  }),
};

export function getCourseLandingData(program) {
  if (!program) return MARKETING_MBA_CONTENT;
  if (SPECIFIC_COURSE_CONTENT[program.slug]) {
    return SPECIFIC_COURSE_CONTENT[program.slug];
  }
  const semesters = getSemesterCurriculum(program);
  return createCourseEntry(program, {
    heroLead: `A ${program.months}-month ${(program.degree || program.level || 'programme').toLowerCase()} from ${program.university} in ${program.field}. ${program.tagline}`,
    discoverTitle: `${program.title}`,
    discoverLead: program.programmeSummary || program.tagline,
    purpose: FIELD_META[program.field]?.whoFor || '',
    whyStudy: `Structured ${program.field.toLowerCase()} preparation balancing core foundations and applied practice.`,
    keyObjectives: FIELD_META[program.field]?.learn || [],
    suits: FIELD_META[program.field]?.jobs || [],
    discoverImageHint: `${program.field} programme session`,
    advantages: [
      'Flexible 100% online study schedule',
      `Curriculum aligned with ${program.field}`,
      'Structured assignments and learner support',
    ],
    outcomes: (FIELD_META[program.field]?.learn || []).map((t, i) => ({
      text: t,
      sem: `${semesters[Math.min(Math.max(semesters.length - 1, 0), i)]?.semester || 'Module 1'}`,
    })),
    outcomesImageHint: `${program.title} outcome review`,
    skillsDeveloped: FIELD_META[program.field]?.jobs || [],
    eligibility: getQualificationEligibility(program),
    assessmentMethod: 'Coursework and structured assessments (Sample — weightage awaiting confirmation)',
    roadmap: semesters.map((s, si) => ({
      sem: s.semester,
      title: s.title,
      subjects: s.modules.map((m, mi) => ({
        code: `${si + 1}.${mi + 1}`,
        title: m,
        explores: `Core concepts and applied methods in ${m}.`,
        learn: `Apply ${m} principles in practice.`,
        matters: `Builds competence in ${program.field}.`,
      })),
    })),
    expertise: [
      `Guided modules across ${program.field}`,
      'Structured digital study materials and assessments',
      'Academic support from onboarding to completion',
    ],
    expertiseInfoBox: 'Curriculum details await final partner confirmation.',
    practice: [
      'Applied case studies and functional exercises',
      `Hands-on ${program.field.toLowerCase()} assignments`,
      'Integrative capstone or final project',
    ],
    careers: (FIELD_META[program.field]?.jobs || []).map((role) => ({
      role,
      desc: `Apply ${program.field} training in practice.`,
      skills: [program.field, 'Applied Analysis'],
    })),
  });
}
