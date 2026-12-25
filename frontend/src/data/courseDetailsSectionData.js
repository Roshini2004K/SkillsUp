import { FIELD_META } from './programs';
import { FACULTY_PROFILES } from './faculty';
import { BEFORE_YOU_APPLY_CARDS } from './admissionsData';

const DEFAULT_SAMPLE_WEEK = [
  {
    key: 'mon',
    day: 'Monday',
    title: 'Concept Briefing (Illustrative)',
    summary: 'Recorded walkthroughs & module readings',
    detail:
      'Review recorded concept walkthroughs and structured framework readings on the SkillsPath learning portal.',
  },
  {
    key: 'tue',
    day: 'Tuesday',
    title: 'Guided Study Block (Illustrative)',
    summary: 'Core topic study & note-taking',
    detail:
      'Work through weekly module topics and annotated academic resources at your own pace.',
  },
  {
    key: 'wed',
    day: 'Wednesday',
    title: 'Case & Problem Analysis (Illustrative)',
    summary: 'Applied scenario evaluation',
    detail:
      'Analyse domain-specific case studies and structured exercises aligned with the current module.',
  },
  {
    key: 'thu',
    day: 'Thursday',
    title: 'Assignment Preparation (Illustrative)',
    summary: 'Coursework drafting & support',
    detail:
      'Draft module assignment deliverables and reach out to learner support if clarification is needed.',
  },
  {
    key: 'fri',
    day: 'Friday',
    title: 'Review & Check-In (Illustrative)',
    summary: 'Weekly consolidation & quiz',
    detail:
      'Complete module knowledge checks and consolidate key takeaways before moving to the next topic.',
  },
];

const DEFAULT_LEARNING_COMPONENTS = [
  { key: 'recorded', tone: 'lavender', title: 'Recorded Learning Resources', desc: 'On-demand concept walkthroughs and module briefings.' },
  { key: 'materials', tone: 'lavender', title: 'Structured Study Materials', desc: 'Curated readings, notes, and domain frameworks.' },
  { key: 'assignments', tone: 'coral', title: 'Applied Assignments', desc: 'Structured tasks reinforcing each subject or module.' },
  { key: 'cases', tone: 'coral', title: 'Case & Problem Analysis', desc: 'Field-relevant scenarios and applied exercises.' },
  { key: 'assessments', tone: 'success', title: 'Module Assessments', desc: 'Continuous evaluation and term assessments where applicable.' },
  { key: 'live', tone: 'success', title: '100% Online Portal Access', desc: 'Organised modules accessible from anywhere on your schedule.' },
  { key: 'discussions', tone: 'orange', title: 'Application & Enrolment Tracking', desc: 'Clear milestone visibility from application to enrolment.' },
  { key: 'support', tone: 'orange', title: 'Academic & Learner Support', desc: 'Dedicated guidance through the SkillsPath support channel.' },
];

const FIELD_DOMAINS = {
  Management: [
    {
      key: 'strategy-leadership',
      badge: 'Strategy & Leadership',
      tone: 'lavender',
      items: [
        { title: 'Strategic Thinking', desc: 'Evaluate competitive landscapes, long-term positioning, and strategic trade-offs.' },
        { title: 'Leadership & Management', desc: 'Guide cross-functional teams, organisational culture, and change initiatives.' },
      ],
    },
    {
      key: 'finance-analytics',
      badge: 'Finance & Analytics',
      tone: 'coral',
      items: [
        { title: 'Financial Decision-Making', desc: 'Apply budgeting, capital allocation, and financial statement analysis.' },
        { title: 'Business Analytics', desc: 'Interpret operational and market datasets to support evidence-based decisions.' },
      ],
    },
    {
      key: 'markets-operations',
      badge: 'Markets & Operations',
      tone: 'success',
      items: [
        { title: 'Marketing Analysis', desc: 'Understand customer segmentation, brand positioning, and go-to-market planning.' },
        { title: 'Business Operations', desc: 'Design reliable processes, supply chains, and quality management systems.' },
      ],
    },
    {
      key: 'venture-innovation',
      badge: 'Venture & Innovation',
      tone: 'orange',
      items: [
        { title: 'Entrepreneurship & Governance', desc: 'Structure new venture models, commercial assumptions, and sustainable growth.' },
        { title: 'Integrative Capstone', desc: 'Synthesise cross-functional frameworks into an executive boardroom recommendation.' },
      ],
    },
  ],
  Finance: [
    {
      key: 'valuation-markets',
      badge: 'Valuation & Markets',
      tone: 'lavender',
      items: [
        { title: 'Corporate Valuation', desc: 'Apply discounted cash-flow models, comparables, and capital allocation logic.' },
        { title: 'Capital Markets', desc: 'Examine debt, equity, treasury liquidity, and institutional funding structures.' },
      ],
    },
    {
      key: 'fintech-payments',
      badge: 'Fintech & Payments',
      tone: 'coral',
      items: [
        { title: 'Digital Banking & Payments', desc: 'Understand clearing networks, embedded finance, and modern payment rails.' },
        { title: 'Regulatory Compliance', desc: 'Navigate governance frameworks, KYC standards, and prudential controls.' },
      ],
    },
    {
      key: 'risk-treasury',
      badge: 'Risk & Treasury',
      tone: 'success',
      items: [
        { title: 'Quantitative Risk Models', desc: 'Measure credit, liquidity, and market exposure across changing cycles.' },
        { title: 'Corporate Treasury', desc: 'Manage working capital, FX exposure, and short-term cash planning.' },
      ],
    },
    {
      key: 'modeling-capstone',
      badge: 'Financial Modelling',
      tone: 'orange',
      items: [
        { title: 'Sensitivity Forecasting', desc: 'Build structured operating forecasts and scenario stress tests cleanly.' },
        { title: 'Finance Capstone', desc: 'Defend an institutional investment or fintech product case study.' },
      ],
    },
  ],
  'Analytics & AI': [
    {
      key: 'data-foundations',
      badge: 'Data Foundations',
      tone: 'lavender',
      items: [
        { title: 'Statistical Reasoning', desc: 'Evaluate distributions, hypothesis tests, and uncertainty in business metrics.' },
        { title: 'SQL & Data Pipelines', desc: 'Query relational warehouses and prepare clean analytical tables reliably.' },
      ],
    },
    {
      key: 'ml-ai',
      badge: 'Predictive ML & AI',
      tone: 'coral',
      items: [
        { title: 'Predictive Modelling', desc: 'Train, validate, and interpret supervised classification and forecasting models.' },
        { title: 'Applied GenAI Strategy', desc: 'Assess LLM workflows, evaluation criteria, and responsible AI governance.' },
      ],
    },
    {
      key: 'bi-experimentation',
      badge: 'BI & Experimentation',
      tone: 'success',
      items: [
        { title: 'Executive Dashboards', desc: 'Translate operational KPIs into clear visual narratives for decision-makers.' },
        { title: 'A/B Experimentation', desc: 'Design controlled experiments and measure incremental business lift.' },
      ],
    },
    {
      key: 'ai-capstone',
      badge: 'Decision Science Synthesis',
      tone: 'orange',
      items: [
        { title: 'Business Translation', desc: 'Align data science outputs with commercial trade-offs and adoption plans.' },
        { title: 'Analytics Capstone', desc: 'Deliver an end-to-end analytical solution and executive briefing.' },
      ],
    },
  ],
  Marketing: [
    {
      key: 'brand-positioning',
      badge: 'Brand & Positioning',
      tone: 'lavender',
      items: [
        { title: 'Consumer Insights', desc: 'Connect structured buyer research with clear segment positioning statements.' },
        { title: 'Brand Architecture', desc: 'Design portfolio coherence, messaging tiers, and long-term equity.' },
      ],
    },
    {
      key: 'growth-acquisition',
      badge: 'Acquisition & Performance',
      tone: 'coral',
      items: [
        { title: 'Paid & Organic Channels', desc: 'Balance search, paid social, and owned ecosystems against acquisition targets.' },
        { title: 'Funnel Conversion', desc: 'Audit landing experiences, creative testing, and customer journey drop-offs.' },
      ],
    },
    {
      key: 'attribution-crm',
      badge: 'Attribution & Retention',
      tone: 'success',
      items: [
        { title: 'Marketing Attribution', desc: 'Evaluate multi-touch channel impact, incrementality, and budget allocation.' },
        { title: 'Lifecycle CRM Design', desc: 'Build onboarding and retention sequences that compound customer lifetime value.' },
      ],
    },
    {
      key: 'pricing-capstone',
      badge: 'Commercial Strategy',
      tone: 'orange',
      items: [
        { title: 'Pricing & Go-To-Market', desc: 'Link willingness-to-pay research with launch economics and margin goals.' },
        { title: 'Brand Launch Capstone', desc: 'Present a complete omnichannel launch strategy before practitioner reviewers.' },
      ],
    },
  ],
  Technology: [
    {
      key: 'architecture-cloud',
      badge: 'Architecture & Cloud',
      tone: 'lavender',
      items: [
        { title: 'Distributed Cloud Systems', desc: 'Design resilient multi-region compute, storage, and networking topologies.' },
        { title: 'Enterprise Architecture', desc: 'Align technical modernisation choices with scalability and maintainability goals.' },
      ],
    },
    {
      key: 'devops-delivery',
      badge: 'Automation & DevOps',
      tone: 'coral',
      items: [
        { title: 'CI/CD Delivery Pipelines', desc: 'Automate testing, release governance, and deployment rollback workflows.' },
        { title: 'Infrastructure as Code', desc: 'Manage reproducible cloud environments through versioned templates.' },
      ],
    },
    {
      key: 'security-reliability',
      badge: 'Security & Reliability',
      tone: 'success',
      items: [
        { title: 'Observability & SRE', desc: 'Establish meaningful service-level objectives, alerts, and incident post-mortems.' },
        { title: 'Security & Compliance', desc: 'Embed least-privilege access controls and defensive governance in delivery.' },
      ],
    },
    {
      key: 'tech-strategy',
      badge: 'Technology Leadership',
      tone: 'orange',
      items: [
        { title: 'FinOps & IT Governance', desc: 'Balance cloud spend, vendor commitments, and portfolio delivery priorities.' },
        { title: 'Systems Capstone', desc: 'Deliver an audited architecture or migration blueprint for stakeholder review.' },
      ],
    },
  ],
};

const FIELD_ALIAS = {
  'Business & Management': 'Management',
  'Finance & Accounting': 'Finance',
  'AI & Data Science': 'Analytics & AI',
  'Marketing & Communication': 'Marketing',
  'Technology & Computer Science': 'Technology',
};

const EXTRA_FIELD_DOMAINS = {
  'Design & Creative Studies': [
    {
      key: 'ux-research',
      badge: 'UX & Product Systems',
      tone: 'lavender',
      items: [
        { title: 'User Research & Architecture', desc: 'Conduct usability interviews, information architecture mapping, and journey testing.' },
        { title: 'Interactive Prototyping', desc: 'Build accessible component systems and interactive product prototypes.' },
      ],
    },
    {
      key: 'visual-brand',
      badge: 'Visual & Brand Craft',
      tone: 'coral',
      items: [
        { title: 'Typography & Layout Systems', desc: 'Apply visual hierarchy, colour contrast, and responsive grid principles.' },
        { title: 'Design Capstone', desc: 'Assemble a documented design portfolio addressing a real user problem.' },
      ],
    },
  ],
  'Engineering & Technology': [
    {
      key: 'systems-iot',
      badge: 'Systems & Automation',
      tone: 'lavender',
      items: [
        { title: 'Control & Sensor Systems', desc: 'Model embedded telemetry, automation workflows, and industrial reliability.' },
        { title: 'Sustainable Energy Systems', desc: 'Evaluate renewable integration, storage sizing, and grid performance.' },
      ],
    },
    {
      key: 'eng-capstone',
      badge: 'Applied Engineering',
      tone: 'success',
      items: [
        { title: 'Technical Modelling', desc: 'Use quantitative simulation and verification to validate system trade-offs.' },
        { title: 'Engineering Capstone', desc: 'Deliver a technical architecture and validation dossier.' },
      ],
    },
  ],
  'Healthcare & Life Sciences': [
    {
      key: 'health-ops',
      badge: 'Healthcare Systems',
      tone: 'lavender',
      items: [
        { title: 'Operations & Patient Safety', desc: 'Coordinate clinical workflows, quality standards, and healthcare administration.' },
        { title: 'Clinical Informatics', desc: 'Work with health data standards, privacy safeguards, and care analytics.' },
      ],
    },
    {
      key: 'public-health',
      badge: 'Public Health & Epidemiology',
      tone: 'coral',
      items: [
        { title: 'Biostatistics & Surveillance', desc: 'Interpret population health data and evaluate community interventions.' },
        { title: 'Health Policy Capstone', desc: 'Design an evidence-based healthcare or public health programme plan.' },
      ],
    },
  ],
  'Education & Teaching': [
    {
      key: 'pedagogy',
      badge: 'Digital Pedagogy',
      tone: 'lavender',
      items: [
        { title: 'Curriculum Design', desc: 'Structure measurable learning objectives, modules, and inclusive lesson plans.' },
        { title: 'Assessment & Feedback', desc: 'Design formative and summative assessments aligned with learning outcomes.' },
      ],
    },
    {
      key: 'edtech',
      badge: 'Instructional Technology',
      tone: 'success',
      items: [
        { title: 'EdTech Authoring', desc: 'Create engaging multimedia storyboards and interactive digital activities.' },
        { title: 'Teaching Practice Capstone', desc: 'Build and evaluate a complete online learning unit.' },
      ],
    },
  ],
  'Law & Professional Studies': [
    {
      key: 'corp-law',
      badge: 'Corporate & Tech Law',
      tone: 'lavender',
      items: [
        { title: 'Governance & Contracting', desc: 'Analyse corporate governance duties, commercial agreements, and IP rights.' },
        { title: 'Data Protection & Privacy', desc: 'Navigate statutory privacy, AI governance, and technology regulations.' },
      ],
    },
    {
      key: 'compliance',
      badge: 'Compliance & Risk',
      tone: 'orange',
      items: [
        { title: 'Regulatory Controls', desc: 'Design internal compliance audits, reporting controls, and ethics frameworks.' },
        { title: 'Legal Analysis Capstone', desc: 'Prepare a structured regulatory compliance or legal advisory brief.' },
      ],
    },
  ],
};

function getFieldDomains(field) {
  return (
    EXTRA_FIELD_DOMAINS[field] ||
    FIELD_DOMAINS[field] ||
    FIELD_DOMAINS[FIELD_ALIAS[field]] ||
    FIELD_DOMAINS.Management
  );
}

function getFieldProjects(program) {
  const field = program.field;
  const direct = FIELD_SAMPLE_PROJECTS[field] || FIELD_SAMPLE_PROJECTS[FIELD_ALIAS[field]];
  if (direct) return direct;
  return [
    { badge: 'Sample Project 01', tone: 'lavender', title: `${field} Foundations Brief`, problem: `Analyse a core challenge in ${field.toLowerCase()} using structured frameworks.`, skills: `${field}, critical analysis`, deliverable: 'Analytical brief & summary' },
    { badge: 'Sample Project 02', tone: 'coral', title: `Applied ${field} Case Study`, problem: `Evaluate practical trade-offs and implementation options in a ${field.toLowerCase()} scenario.`, skills: 'Problem solving, documentation', deliverable: 'Case study report' },
    { badge: 'Sample Project 03', tone: 'success', title: `${field} Methods Lab`, problem: `Apply domain tools and structured evaluation criteria to an assigned dataset or brief.`, skills: 'Applied methods, evaluation', deliverable: 'Practical lab submission' },
    { badge: 'Sample Project 04', tone: 'orange', title: `${field} Capstone Proposal`, problem: `Scope and defend an integrative project aligned with ${program.title}.`, skills: 'Project scoping, synthesis', deliverable: 'Capstone proposal dossier' },
  ];
}

const FIELD_SAMPLE_PROJECTS = {
  Management: [
    { badge: 'Sample Project 01', tone: 'lavender', title: 'Business Strategy Case Study', problem: 'Evaluate a mid-sized firm facing margin pressure and shifting customer demand.', skills: 'Strategic thinking, competitive analysis', deliverable: 'Strategic options brief & presentation' },
    { badge: 'Sample Project 02', tone: 'coral', title: 'Market Research Project', problem: 'Assess buyer preferences and channel readiness for a new regional service launch.', skills: 'Marketing analysis, research design', deliverable: 'Market insights report & positioning plan' },
    { badge: 'Sample Project 03', tone: 'success', title: 'Financial Analysis Assignment', problem: 'Diagnose working-capital bottlenecks and compare two capital investment proposals.', skills: 'Financial decision-making, budgeting', deliverable: 'Financial model & executive memo' },
    { badge: 'Sample Project 04', tone: 'orange', title: 'Business Innovation Project', problem: 'Design a sustainable business model addressing an operational or customer gap.', skills: 'Entrepreneurship, value design', deliverable: 'Venture concept & feasibility dossier' },
  ],
  Finance: [
    { badge: 'Sample Project 01', tone: 'lavender', title: 'Corporate Valuation Brief', problem: 'Value a growth-stage enterprise under varying cost-of-capital assumptions.', skills: 'DCF modelling, multiples', deliverable: 'Valuation workbook & board summary' },
    { badge: 'Sample Project 02', tone: 'coral', title: 'Fintech Product Architecture', problem: 'Map settlement flows, compliance checkpoints, and unit economics for digital lending.', skills: 'Payments design, compliance', deliverable: 'Fintech product specification' },
    { badge: 'Sample Project 03', tone: 'success', title: 'Portfolio Risk Stress Test', problem: 'Evaluate liquidity and credit concentration across shifting interest-rate scenarios.', skills: 'Risk modelling, treasury', deliverable: 'Risk mitigation report & scorecard' },
    { badge: 'Sample Project 04', tone: 'orange', title: 'Capital Structure Audit', problem: 'Compare debt vs equity refinancing pathways for multi-market expansion.', skills: 'Corporate finance, capital planning', deliverable: 'Treasury recommendation memo' },
  ],
  'Analytics & AI': [
    { badge: 'Sample Project 01', tone: 'lavender', title: 'SQL & KPI Diagnostic Lab', problem: 'Identify revenue leakage and cohort retention patterns across multi-year transaction logs.', skills: 'SQL querying, cohort analysis', deliverable: 'Executive KPI workbook & brief' },
    { badge: 'Sample Project 02', tone: 'coral', title: 'Predictive Churn Model', problem: 'Build and evaluate a classification pipeline to prioritise proactive retention outreach.', skills: 'Machine learning, validation', deliverable: 'Model evaluation & action playbook' },
    { badge: 'Sample Project 03', tone: 'success', title: 'Experimentation Readout', problem: 'Design an online A/B pricing test and quantify statistically sound business lift.', skills: 'Statistical inference, dashboards', deliverable: 'Experiment design & readout deck' },
    { badge: 'Sample Project 04', tone: 'orange', title: 'Applied GenAI Workflow Pilot', problem: 'Specify guardrails, evaluation metrics, and ROI checks for an internal copilot workflow.', skills: 'AI governance, workflow design', deliverable: 'Responsible AI pilot blueprint' },
  ],
  Marketing: [
    { badge: 'Sample Project 01', tone: 'lavender', title: 'Brand Positioning Dossier', problem: 'Reposition an established product portfolio to capture an emerging mid-market segment.', skills: 'Consumer insight, positioning', deliverable: 'Brand architecture & messaging guide' },
    { badge: 'Sample Project 02', tone: 'coral', title: 'Full-Funnel Acquisition Plan', problem: 'Allocate search, paid social, and organic spend against strict CAC targets.', skills: 'Performance marketing, budgeting', deliverable: 'Channel mix plan & forecast' },
    { badge: 'Sample Project 03', tone: 'success', title: 'Attribution & CRM Redesign', problem: 'Diagnose post-purchase drop-off and construct an automated retention lifecycle journey.', skills: 'Attribution, lifecycle CRM', deliverable: 'Retention workflow & KPI dashboard' },
    { badge: 'Sample Project 04', tone: 'orange', title: 'Omnichannel Campaign Audit', problem: 'Review creative effectiveness and pricing elasticity across two competing regions.', skills: 'Pricing economics, analytics', deliverable: 'Executive teardown presentation' },
  ],
  Technology: [
    { badge: 'Sample Project 01', tone: 'lavender', title: 'Cloud Migration Blueprint', problem: 'Transition a legacy monolithic application into resilient, cost-bounded cloud services.', skills: 'Cloud architecture, FinOps', deliverable: 'Target architecture & migration roadmap' },
    { badge: 'Sample Project 02', tone: 'coral', title: 'Automated CI/CD Pipeline', problem: 'Eliminate manual deployment bottlenecks with automated testing and canary rollouts.', skills: 'DevOps, release automation', deliverable: 'Pipeline design & runbook' },
    { badge: 'Sample Project 03', tone: 'success', title: 'Observability & SRE Audit', problem: 'Define latency SLIs, alerting thresholds, and incident response playbooks at scale.', skills: 'Reliability, monitoring', deliverable: 'SLO framework & incident playbook' },
    { badge: 'Sample Project 04', tone: 'orange', title: 'Enterprise Security Review', problem: 'Audit IAM posture, secret handling, and compliance controls for regulated workloads.', skills: 'Cloud security, governance', deliverable: 'Security hardening checklist' },
  ],
};

const EXTRA_COURSE_FAQS = [
  {
    q: 'Are sessions live or recorded?',
    a: 'Learners attend scheduled live faculty sessions and also have access to recorded lectures and study materials for flexible revision.',
  },
  {
    q: 'Are practical projects included?',
    a: 'Yes. Learners complete applied case studies, functional assignments, and a culminating Capstone Project tailored to the programme track.',
  },
  {
    q: 'When should programme fees be paid?',
    a: 'Tuition payment takes place after your admission application has been reviewed and approved, not before submission.',
  },
  {
    q: 'How do learners access Smart Campus after enrolment?',
    a: 'Once enrolment is confirmed, learners receive Smart Campus credentials to access classes, materials, assignments, and academic support.',
  },
];

const FACULTY_PORTRAITS = ['/alumni/priya.jpg', '/alumni/daniel.jpg', '/alumni/hannah.jpg'];

export function buildCourseDetailsViewModel(program, content) {
  const fieldMeta = FIELD_META[program.field] || FIELD_META[FIELD_ALIAS[program.field]] || FIELD_META.Management;
  const roadmap = content.roadmap || [];
  const skills = content.skillsDeveloped || [];
  const objectives = content.discover?.keyObjectives || fieldMeta.highlights || [];
  const outcomesList = (content.outcomes || []).map((o) => o.text);
  const suitsList = content.discover?.suits || [];

  const qualificationLabel = program.degree || program.level || 'Programme';

  const modeLabel = '100% Online';
  const termUnit = roadmap[0]?.sem?.includes('Module')
    ? 'Modules'
    : roadmap[0]?.sem?.includes('Term')
      ? 'Terms'
      : 'Semesters';

  const overviewCards = [
    {
      key: 'about',
      tone: 'lavender',
      title: 'What the Programme Is About',
      desc: `A ${program.months}-month ${qualificationLabel.toLowerCase()} progressing from foundational concepts into applied ${program.field.toLowerCase()} practice.`,
    },
    {
      key: 'understand',
      tone: 'coral',
      title: 'What Learners Understand',
      desc: `How core theory, analytical methods, and practical execution connect across ${program.field.toLowerCase()}.`,
    },
    {
      key: 'suitable',
      tone: 'success',
      title: 'Who It Is Suitable For',
      desc: fieldMeta.whoFor || `Learners building structured capability in ${program.field.toLowerCase()}.`,
    },
    {
      key: 'experience',
      tone: 'orange',
      title: 'Valuable Learning Experience',
      desc: `Combines structured study modules, recorded resources, practical assignments, and learner support in a ${modeLabel.toLowerCase()} format.`,
    },
  ];

  const fitProfiles = [
    {
      key: 'graduates',
      label: 'Recent Graduates',
      badge: 'Profile Focus: Recent Graduates',
      heading: `Build Structured ${program.field} Foundations`,
      summary: `Designed for graduates seeking a clear foundation in ${program.field.toLowerCase()} frameworks and applied problem-solving.`,
      benefits: [
        `Structured progression across ${roadmap.length || 2} ${termUnit.toLowerCase()}`,
        'Applied case studies connecting theory with practice',
        'Structured project work for portfolio demonstration',
      ],
      goals: [
        objectives[0] || `Master core principles across ${program.field}`,
        outcomesList[0] || 'Apply structured analytical frameworks confidently',
        outcomesList[1] || 'Communicate evidence-based recommendations',
      ],
    },
    {
      key: 'professionals',
      label: 'Working Professionals',
      badge: 'Profile Focus: Working Professionals',
      heading: `Strengthen ${program.field} Expertise`,
      summary: `Suited for professionals expanding their domain capability or preparing for broader responsibilities.${suitsList.length ? ` Relevant roles: ${suitsList.slice(0, 3).join(', ')}.` : ''}`,
      benefits: [
        `Flexible ${modeLabel.toLowerCase()} schedule compatible with full-time work`,
        'Connect workplace challenges with structured academic frameworks',
        `Strengthen command of ${skills.slice(0, 3).join(', ') || program.field}`,
      ],
      goals: [
        objectives[1] || 'Lead structured initiatives with confidence',
        outcomesList[2] || 'Evaluate trade-offs and operational impact',
        'Build specialist depth in your chosen discipline',
      ],
    },
    {
      key: 'changers',
      label: 'Career Changers & Specialisation',
      badge: 'Profile Focus: Specialisation & Further Study',
      heading: `Transition or Specialise in ${program.field}`,
      summary: `Built for learners pivoting into ${program.field.toLowerCase()} or pursuing structured academic progression.`,
      benefits: [
        'Clear onboarding from core concepts to applied practice',
        'Practical assignments to demonstrate new domain skills',
        'Guided support from admission through completion',
      ],
      goals: [
        objectives[2] || `Develop practical fluency in ${program.field}`,
        outcomesList[3] || 'Build verifiable domain deliverables',
        'Prepare for further academic or professional pathways',
      ],
    },
  ];

  const capabilityDomains = getFieldDomains(program.field);

  const flatSubjects = roadmap.flatMap((sem) =>
    (sem.subjects || []).map((subj, idx) => ({
      ...subj,
      semLabel: sem.sem,
      idx,
    }))
  );
  const baseProjects = getFieldProjects(program);

  const skillsOutcomeMap = flatSubjects.slice(0, 4).map((subj, i) => ({
    key: subj.code || `skill-${i}`,
    semLabel: subj.semLabel,
    subject: subj.title,
    outcomePill: skills[i] || `${program.field} Practice`,
    title: subj.title,
    desc: subj.explores,
    practice: subj.learn,
    project: `${baseProjects[i]?.title || `${subj.title} Assignment`} (Sample Project)`,
  }));

  const semesters = roadmap.map((sem, sIdx) => ({
    id: `sem-${sIdx + 1}`,
    label: sem.sem,
    title: sem.title,
    subjects: (sem.subjects || []).map((sub, subIdx) => ({
      id: `sem-${sIdx + 1}-sub-${subIdx + 1}`,
      code: sub.code,
      title: sub.title,
      desc: sub.explores,
      outcomes: sub.learn,
      skills: [
        skills[subIdx % Math.max(1, skills.length)],
        skills[(subIdx + 1) % Math.max(1, skills.length)],
      ]
        .filter(Boolean)
        .join(', ') || program.field,
    })),
  }));

  const sampleProjects = baseProjects.map((proj, idx) => ({
    key: `proj-${idx + 1}`,
    ...proj,
  }));

  const capstoneSubject = flatSubjects[flatSubjects.length - 1];
  const capstoneProject = {
    badge: `Sample Project 05 · ${roadmap[roadmap.length - 1]?.sem || 'Final Term'}`,
    title: capstoneSubject?.title || 'Final Capstone Project',
    problem:
      capstoneSubject?.explores ||
      `Synthesise ${program.field.toLowerCase()} strategy, quantitative analysis, and operational execution to address a comprehensive organisational challenge.`,
    skills: skills.slice(0, 3).join(', ') || 'Cross-functional synthesis, executive communication',
    deliverable:
      capstoneSubject?.learn || 'Comprehensive capstone report & structured defence',
  };

  const bespokeCareers = content.careers || [];
  const rawJobs = fieldMeta.jobs || [];
  const roleEntries = [];
  const seenRoles = new Set();

  bespokeCareers.forEach((c) => {
    const title = c.role || c.title;
    if (title && !seenRoles.has(title)) {
      seenRoles.add(title);
      roleEntries.push({
        key: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title,
        desc: c.desc,
        skills: c.skills && c.skills.length ? c.skills : skills.slice(0, 3),
        areas: flatSubjects.slice(0, 3).map((s) => `${s.title} (${s.semLabel})`),
      });
    }
  });

  rawJobs.forEach((jobTitle, idx) => {
    if (!seenRoles.has(jobTitle) && roleEntries.length < 6) {
      seenRoles.add(jobTitle);
      roleEntries.push({
        key: `job-${idx}`,
        title: jobTitle,
        desc: `Applies competencies from ${program.title} across planning, analysis, and cross-functional team execution.`,
        skills: skills.slice(0, 3).length
          ? skills.slice(0, 3)
          : ['Analytical reasoning', 'Structured delivery', 'Leadership communication'],
        areas: flatSubjects.slice(0, 3).map((s) => `${s.title} (${s.semLabel})`),
      });
    }
  });

  const facultyProfiles = FACULTY_PROFILES.slice(0, 3).map((person, idx) => ({
    ...person,
    portrait: FACULTY_PORTRAITS[idx % FACULTY_PORTRAITS.length],
    qualificationLabel: 'Verified partner credentials pending confirmation',
    experienceLabel: 'Illustrative academic & practitioner profile (Sample)',
  }));

  const requiredDocs = BEFORE_YOU_APPLY_CARDS[1]?.items || [
    'Government-issued identity proof',
    'Recent passport-size photograph',
    'Academic mark sheets & degree certificates',
  ];

  const specificFaqs = [
    {
      q: `What qualification is awarded for ${program.title}?`,
      a: `This sample listing is categorised as ${qualificationLabel} in ${program.field} (${program.months} months, ${modeLabel}). Final awarding and statutory details are confirmed by ${program.university}.`,
    },
    {
      q: `What is the eligibility for ${program.title}?`,
      a: content.programmeInfo?.eligibility || fieldMeta.eligibility || 'Sample academic eligibility criteria are confirmed by the partner institution prior to admission approval.',
    },
    {
      q: `How is ${program.title} structured and delivered?`,
      a: `The programme is structured across ${roadmap.length || 2} ${termUnit.toLowerCase()} in a ${modeLabel.toLowerCase()} format, combining digital study materials, assignments, and structured evaluations (Sample — final syllabus awaiting institution confirmation).`,
    },
    {
      q: 'Are EMI or instalment options available?',
      a: 'No 0% EMI or financing terms are pre-approved on sample listings. Any instalment schedule is confirmed by the offering institution prior to fee payment.',
    },
    {
      q: 'How do I apply and who makes the admission decision?',
      a: 'Select Apply Now to submit your application and documents. The offering institution reviews your eligibility and issues the admission decision; tuition payment is enabled only after approval.',
    },
    {
      q: 'Are job placement or salary outcomes guaranteed?',
      a: 'No. Career pathways shown are illustrative possibilities relevant to the academic field and do not guarantee employment or salary outcomes.',
    },
  ];
  const existingQuestions = new Set(
    (content.faqs || []).map((f) => (f.question || f.q || '').toLowerCase())
  );
  const mergedFaqs = [
    ...(content.faqs || []).map((f) => ({ q: f.question || f.q, a: f.answer || f.a })),
    ...specificFaqs.filter((f) => !existingQuestions.has(f.q.toLowerCase())),
  ].slice(0, 8);

  const degLower = qualificationLabel.toLowerCase();
  const eligibilityChecklist = degLower.includes('bachelor')
    ? [
        'I have completed (or am completing) Higher Secondary Education (10+2 or equivalent).',
        'I have my school academic transcripts and valid ID proof ready.',
        'I can dedicate regular weekly study time to complete online modules.',
      ]
    : degLower.includes('certificate') || degLower.includes('short') || degLower.includes('bootcamp')
      ? [
          'I meet the foundational academic background for this certificate track.',
          'I have my academic qualification record and valid ID proof ready.',
          'I can dedicate regular weekly study time to complete module tasks.',
        ]
      : [
          "I hold (or am completing) a recognised Bachelor's degree in a relevant discipline.",
          'I have my academic transcripts and valid ID proof ready.',
          'I can dedicate regular weekly study time to complete online modules.',
        ];

  const skillCategories = [
    { category: 'Subject Knowledge', items: (fieldMeta.learn || []).slice(0, 2) },
    { category: 'Technical Skills', items: skills.slice(0, 3) },
    { category: 'Professional Skills', items: ['Structured Problem Solving', 'Evidence-Based Communication'] },
    { category: 'Practical Application', items: baseProjects.slice(0, 2).map((p) => p.title) },
  ];

  const admissionSteps = [
    { step: 1, title: 'Select a programme', desc: `Review ${program.title}, duration, and sample fee details.` },
    { step: 2, title: 'Start an application', desc: 'Open the application form and choose an active institution offering.' },
    { step: 3, title: 'Complete application details', desc: 'Provide your personal, academic, and contact information.' },
    { step: 4, title: 'Upload required documents', desc: 'Submit academic transcripts and identity documents for verification.' },
    { step: 5, title: 'Institution reviews eligibility', desc: `${program.university} or its admissions team evaluates your eligibility.` },
    { step: 6, title: 'Receive admission decision', desc: 'Track your official admission decision in your candidate dashboard.' },
    { step: 7, title: 'Complete fee payment', desc: 'Pay the required tuition fee only after admission approval.' },
    { step: 8, title: 'Receive enrolment confirmation', desc: 'Download your payment receipt and official enrolment confirmation.' },
    { step: 9, title: 'Access learning platform', desc: 'Begin your online modules after enrolment is confirmed.' },
  ];

  return {
    qualificationLabel,
    modeLabel,
    termCount: roadmap.length || 2,
    termUnit,
    overviewCards,
    fitProfiles,
    capabilityDomains,
    skillsOutcomeMap,
    skillCategories,
    eligibilityChecklist,
    admissionSteps,
    semesters,
    learningComponents: DEFAULT_LEARNING_COMPONENTS,
    sampleWeekDays: DEFAULT_SAMPLE_WEEK,
    sampleProjects,
    capstoneProject,
    careerPathways: roleEntries,
    facultyProfiles,
    requiredDocs,
    faqs: mergedFaqs,
  };
}
