// Placeholder program catalog and field metadata for Learnsphere.
// University names, taglines, curriculum items, career paths, and eligibility
// are sample content designed to be replaced with partner university data.

export const FIELD_META = {
  Management: {
    icon: 'management',
    gradient: ['#4b25c4', '#9b6dff'],
    whoFor:
      'Mid-career managers, team leads, and aspiring executives looking to sharpen strategic decision-making and cross-functional leadership.',
    highlights: [
      'Live weekend masterclasses with senior industry practitioners',
      'Applied boardroom case studies and quarterly leadership sprints',
      'Dedicated academic mentor from admission through graduation',
    ],
    learn: [
      'Corporate Strategy, Competitive Positioning & Governance',
      'Financial Accounting, Valuation & Capital Allocation',
      'Organisational Design, People Leadership & Change Management',
      'Capstone Strategy Consulting Project with Industry Feedback',
    ],
    jobs: [
      'Business Operations Manager',
      'Strategy Consultant',
      'General Manager',
      'People & Talent Partner',
    ],
    eligibility:
      "Bachelor's degree in any discipline with at least 50% aggregate marks. Working professionals with 1+ year of experience are preferred for executive tracks.",
  },
  Finance: {
    icon: 'finance',
    gradient: ['#0f6bd6', '#5bb5ff'],
    whoFor:
      'Finance analysts, banking professionals, and founders building fluency in corporate finance, fintech ecosystems, and modern risk models.',
    highlights: [
      'Hands-on financial modelling, valuation, and risk labs',
      'Real-world fintech product, payments, and regulatory case studies',
      'Portfolio reviews and interview prep with finance mentors',
    ],
    learn: [
      'Corporate Finance, Capital Markets & Investment Analysis',
      'Digital Banking, Payments Architecture & Fintech Innovation',
      'Quantitative Risk Management, Derivatives & Treasury Operations',
      'Applied Financial Modelling & Valuation Capstone',
    ],
    jobs: [
      'Financial Analyst',
      'Fintech Product Manager',
      'Corporate Treasury Lead',
      'Investment & Risk Associate',
    ],
    eligibility:
      "Bachelor's degree in commerce, business, economics, engineering, or any discipline with foundational quantitative comfort.",
  },
  'Analytics & AI': {
    icon: 'analytics',
    gradient: ['#7a1fa2', '#d17bff'],
    whoFor:
      'Analysts, engineers, and business leaders who want to translate data pipelines and applied AI into measurable business decisions.',
    highlights: [
      'Project-first curriculum using Python, SQL, BI tools, and modern ML',
      'Weekly guided coding clinics and dataset review sessions',
      'Build a recruiter-ready analytics and AI capstone portfolio',
    ],
    learn: [
      'Applied Statistics, SQL & Business Data Visualisation',
      'Predictive Modelling, Machine Learning & Experimentation',
      'Generative AI Strategy, LLM Workflows & Responsible Governance',
      'End-to-End Business Analytics & AI Deployment Capstone',
    ],
    jobs: [
      'Business Analytics Manager',
      'Data Analyst',
      'AI Product Strategist',
      'Decision Science Consultant',
    ],
    eligibility:
      "Bachelor's degree in any discipline. Prior programming experience is helpful but not mandatory; guided Python and SQL primers are included.",
  },
  Marketing: {
    icon: 'marketing',
    gradient: ['#d6336c', '#ff9ec4'],
    whoFor:
      'Brand builders, growth marketers, and agency professionals aiming to master full-funnel acquisition, brand positioning, and analytics.',
    highlights: [
      'Campaign teardown workshops across D2C, B2B, and global brands',
      'Performance marketing, attribution, and CRM automation playbooks',
      'Hands-on brand strategy pitch reviewed by CMO mentors',
    ],
    learn: [
      'Consumer Insights, Brand Architecture & Positioning Strategy',
      'Performance Marketing, SEO/SEM & Paid Acquisition Systems',
      'Marketing Analytics, Attribution & Retention Lifecycle Design',
      'Integrated Omnichannel Brand & Growth Launch Capstone',
    ],
    jobs: [
      'Brand Strategy Manager',
      'Growth Marketing Lead',
      'Digital Acquisition Specialist',
      'Product Marketing Manager',
    ],
    eligibility:
      "Bachelor's degree in any discipline. Ideal for early- to mid-career marketers, sales professionals, and entrepreneurs.",
  },
  Technology: {
    icon: 'technology',
    gradient: ['#0e8a8a', '#4fd1c5'],
    whoFor:
      'Software engineers, IT leads, and systems architects stepping into cloud infrastructure, DevOps automation, and enterprise technology leadership.',
    highlights: [
      'Guided cloud architecture, CI/CD, and container orchestration labs',
      'Enterprise IT governance, cybersecurity, and scale-up case studies',
      'Architecture design reviews led by principal engineering mentors',
    ],
    learn: [
      'Enterprise Cloud Architecture, Microservices & System Design',
      'DevOps Pipelines, Infrastructure as Code & Site Reliability',
      'IT Governance, Cybersecurity & Digital Transformation Strategy',
      'Production Cloud & Technology Modernisation Capstone',
    ],
    jobs: [
      'IT Program Manager',
      'Cloud Solutions Architect',
      'DevOps & SRE Lead',
      'Technology Delivery Manager',
    ],
    eligibility:
      "Bachelor's degree in engineering, computer science, IT, or any discipline with working familiarity in software or technical teams.",
  },
  'Business & Management': {
    icon: 'management',
    gradient: ['#4b25c4', '#9b6dff'],
    whoFor: 'Aspiring managers, project leads, and business graduates building operational and leadership fluency.',
    highlights: ['Applied case studies across global operations', 'Structured project leadership sprints', 'Dedicated academic support'],
    learn: ['Global Business Operations & Supply Chains', 'Organisational Behaviour & Team Leadership', 'Strategic Project Planning & Delivery', 'Applied Business Capstone'],
    jobs: ['Operations Coordinator', 'Project Lead', 'Business Analyst', 'Management Associate'],
    eligibility: 'Recognised higher secondary or undergraduate qualification depending on programme level.',
  },
  'Technology & Computer Science': {
    icon: 'technology',
    gradient: ['#0e8a8a', '#4fd1c5'],
    whoFor: 'Students and developers building strong foundations in computer science, cloud systems, and full-stack software.',
    highlights: ['Hands-on coding & system design labs', 'Cloud-native architecture practice', 'Portfolio-ready engineering projects'],
    learn: ['Data Structures, Algorithms & Systems', 'Distributed Cloud & Database Engineering', 'Full-Stack Web & API Development', 'Software Engineering Capstone'],
    jobs: ['Software Developer', 'Cloud Engineer', 'Full-Stack Engineer', 'Systems Analyst'],
    eligibility: 'Higher secondary completion with quantitative aptitude or equivalent technical background.',
  },
  'AI & Data Science': {
    icon: 'analytics',
    gradient: ['#7a1fa2', '#d17bff'],
    whoFor: 'Analysts, engineers, and graduates pursuing applied machine learning, generative AI, and data science.',
    highlights: ['Deep learning and NLP project labs', 'Applied generative AI evaluation workflows', 'Mentor-reviewed technical capstones'],
    learn: ['Statistical Inference & Machine Learning', 'Deep Learning & Natural Language Processing', 'Generative AI & RAG Architectures', 'Applied AI Research Capstone'],
    jobs: ['Machine Learning Engineer', 'Data Scientist', 'AI Specialist', 'Applied Research Analyst'],
    eligibility: "Bachelor's degree or technical foundation in mathematics, computing, or analytics.",
  },
  'Finance & Accounting': {
    icon: 'finance',
    gradient: ['#0f6bd6', '#5bb5ff'],
    whoFor: 'Learners building careers in corporate accounting, auditing, investment analysis, and risk management.',
    highlights: ['Financial reporting and audit simulations', 'Equity and fixed-income valuation labs', 'Quantitative risk modelling'],
    learn: ['Corporate Accounting & Financial Reporting', 'Auditing & Internal Controls', 'Investment Valuation & Portfolio Analysis', 'Market & Credit Risk Capstone'],
    jobs: ['Financial Analyst', 'Audit Associate', 'Investment Risk Analyst', 'Corporate Accountant'],
    eligibility: 'Higher secondary or undergraduate qualification with quantitative comfort.',
  },
  'Marketing & Communication': {
    icon: 'marketing',
    gradient: ['#d6336c', '#ff9ec4'],
    whoFor: 'Communicators, brand builders, and growth marketers developing digital media and analytics expertise.',
    highlights: ['Omnichannel media and brand labs', 'Performance attribution workshops', 'Campaign analytics capstones'],
    learn: ['Digital Media & Brand Storytelling', 'Strategic Public Relations & Content', 'Performance Acquisition & Funnel Analytics', 'Integrated Growth Campaign Project'],
    jobs: ['Digital Media Specialist', 'Growth Marketer', 'Brand Coordinator', 'Communications Strategist'],
    eligibility: 'Open to graduates and learners interested in marketing, media, and communication.',
  },
  'Design & Creative Studies': {
    icon: 'marketing',
    gradient: ['#d6336c', '#ff9ec4'],
    whoFor: 'Designers and creative thinkers crafting user-centred digital products, interfaces, and brand systems.',
    highlights: ['Interactive UX/UI prototyping critiques', 'Visual identity and motion labs', 'Recruiter-ready design portfolio'],
    learn: ['User Research & Information Architecture', 'Interface Systems & Prototyping', 'Visual Brand & Motion Storytelling', 'Digital Product Design Capstone'],
    jobs: ['UX/UI Designer', 'Product Designer', 'Visual Brand Designer', 'Interaction Designer'],
    eligibility: 'Open to learners from any discipline with creative interest in digital design.',
  },
  'Engineering & Technology': {
    icon: 'technology',
    gradient: ['#0e8a8a', '#4fd1c5'],
    whoFor: 'Engineers and technical learners advancing into industrial automation, IoT, and renewable energy systems.',
    highlights: ['Applied control and telemetry modelling', 'Sustainable grid and storage labs', 'Industry-oriented engineering projects'],
    learn: ['Embedded Systems & Industrial IoT', 'Automation & Control Engineering', 'Renewable Energy & Grid Integration', 'Systems Engineering Capstone'],
    jobs: ['Automation Engineer', 'IoT Systems Specialist', 'Energy Systems Analyst', 'Technical Project Engineer'],
    eligibility: 'Science or engineering academic background appropriate to the programme level.',
  },
  'Healthcare & Life Sciences': {
    icon: 'management',
    gradient: ['#0f6bd6', '#5bb5ff'],
    whoFor: 'Healthcare professionals and graduates preparing for hospital operations, clinical informatics, and public health.',
    highlights: ['Health systems and informatics case studies', 'Epidemiology and biostatistics practice', 'Public health programme design'],
    learn: ['Healthcare Operations & Patient Safety', 'Clinical Informatics & Health Data Standards', 'Biostatistics & Epidemiological Methods', 'Public Health Evaluation Capstone'],
    jobs: ['Healthcare Operations Coordinator', 'Clinical Informatics Analyst', 'Public Health Associate', 'Health Programme Officer'],
    eligibility: 'Higher secondary or undergraduate qualification in life sciences, health, or management.',
  },
  'Education & Teaching': {
    icon: 'management',
    gradient: ['#4b25c4', '#9b6dff'],
    whoFor: 'Educators, curriculum designers, and learning specialists shaping modern digital and inclusive classrooms.',
    highlights: ['Digital pedagogy and assessment design', 'Interactive EdTech storyboarding', 'Applied curriculum design project'],
    learn: ['Learning Theory & Digital Pedagogy', 'Curriculum Architecture & Assessment', 'Instructional Design & EdTech Tools', 'Teaching Practice Capstone'],
    jobs: ['Instructional Designer', 'Curriculum Specialist', 'EdTech Learning Designer', 'Academic Coordinator'],
    eligibility: 'Open to graduates, educators, and training professionals.',
  },
  'Law & Professional Studies': {
    icon: 'finance',
    gradient: ['#4b25c4', '#9b6dff'],
    whoFor: 'Legal graduates and compliance professionals navigating corporate governance, technology law, and regulatory risk.',
    highlights: ['Corporate and technology contracting cases', 'Data protection and compliance workshops', 'Regulatory governance capstones'],
    learn: ['Corporate Governance & Commercial Law', 'Data Protection & Technology Regulation', 'Compliance Controls & Risk Assessment', 'Legal & Regulatory Capstone'],
    jobs: ['Compliance Analyst', 'Corporate Legal Associate', 'Privacy & Governance Specialist', 'Regulatory Affairs Officer'],
    eligibility: 'Recognised undergraduate qualification; legal background recommended for LLM tracks.',
  },
};

import {
  getBudgetThresholds,
  getFee,
  getMonthlyEmi,
} from './fees.config';
import { formatCurrencyAmount } from '../services/countryCurrencyService';

export const PROGRAMS = [
  {
    id: 0,
    slug: 'executive-mba-business-administration',
    title: 'Executive MBA in Business Administration',
    level: 'MBA',
    field: 'Management',
    degree: 'MBA',
    isSampleRecord: true,
    months: 24,
    fee: getFee(0, 'INR'),
    tag: 'Most popular',
    hybrid: true,
    tagline:
      'Build boardroom-ready leadership across strategy, finance, and operations without pausing your career.',
    university: 'Northbridge University',
  },
  {
    id: 1,
    slug: 'mba-digital-finance-fintech',
    title: 'MBA in Digital Finance and Fintech',
    level: 'MBA',
    field: 'Finance',
    degree: 'MBA',
    isSampleRecord: true,
    months: 24,
    fee: getFee(1, 'INR'),
    tag: 'Trending',
    hybrid: true,
    tagline:
      'Master corporate valuation, digital payments, and modern financial risk for high-growth finance roles.',
    university: 'Crestwood School of Business',
  },
  {
    id: 2,
    slug: 'pg-diploma-data-analytics',
    title: 'PG Diploma in Data Analytics',
    level: 'PG Diploma',
    field: 'Analytics & AI',
    degree: 'PG Diploma',
    isSampleRecord: true,
    months: 12,
    fee: getFee(2, 'INR'),
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Turn raw business data into executive dashboards and predictive insights in twelve focused months.',
    university: 'Aldenbrook University',
  },
  {
    id: 3,
    slug: 'mba-business-analytics-ai',
    title: 'MBA in Business Analytics and AI',
    level: 'MBA',
    field: 'Analytics & AI',
    degree: 'MBA',
    isSampleRecord: true,
    months: 24,
    fee: getFee(3, 'INR'),
    tag: 'New',
    hybrid: true,
    tagline:
      'Combine enterprise management with applied machine learning and AI strategy to lead data-driven teams.',
    university: 'Aldenbrook University',
  },
  {
    id: 4,
    slug: 'mba-marketing-brand-strategy',
    title: 'MBA in Marketing and Brand Strategy',
    level: 'MBA',
    field: 'Marketing',
    degree: 'MBA',
    isSampleRecord: true,
    months: 24,
    fee: getFee(4, 'INR'),
    tag: '',
    hybrid: true,
    tagline:
      'Craft differentiated brand positioning and measurable full-funnel growth campaigns across modern channels.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 5,
    slug: 'mba-human-resource-management',
    title: 'MBA in Human Resource Management',
    level: 'MBA',
    field: 'Management',
    degree: 'MBA',
    isSampleRecord: true,
    months: 24,
    fee: getFee(5, 'INR'),
    tag: '',
    hybrid: false,
    tagline:
      'Lead people analytics, organisational design, and talent strategy for distributed modern workplaces.',
    university: 'Northbridge University',
  },
  {
    id: 6,
    slug: 'pg-diploma-financial-management',
    title: 'PG Diploma in Financial Management',
    level: 'PG Diploma',
    field: 'Finance',
    degree: 'PG Diploma',
    isSampleRecord: true,
    months: 12,
    fee: getFee(6, 'INR'),
    tag: '',
    hybrid: false,
    tagline:
      'Strengthen your command of budgeting, capital structure, and financial reporting in one practical year.',
    university: 'Crestwood School of Business',
  },
  {
    id: 7,
    slug: 'pg-diploma-digital-marketing',
    title: 'PG Diploma in Digital Marketing',
    level: 'PG Diploma',
    field: 'Marketing',
    degree: 'PG Diploma',
    isSampleRecord: true,
    months: 9,
    fee: getFee(7, 'INR'),
    tag: 'New',
    hybrid: false,
    tagline:
      'Launch high-converting paid, organic, and retention campaigns with real-world performance frameworks.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 8,
    slug: 'mba-information-technology-management',
    title: 'MBA in Information Technology Management',
    level: 'MBA',
    field: 'Technology',
    degree: 'MBA',
    isSampleRecord: true,
    months: 24,
    fee: getFee(8, 'INR'),
    tag: '',
    hybrid: true,
    tagline:
      'Bridge engineering execution and business strategy to deliver resilient enterprise technology initiatives.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 9,
    slug: 'pg-diploma-cloud-devops',
    title: 'PG Diploma in Cloud and DevOps',
    level: 'PG Diploma',
    field: 'Technology',
    degree: 'PG Diploma',
    isSampleRecord: true,
    months: 12,
    fee: getFee(9, 'INR'),
    tag: 'Trending',
    hybrid: true,
    tagline:
      'Architect scalable cloud workloads and automated CI/CD delivery pipelines with hands-on infrastructure labs.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 101,
    slug: 'bba-global-business-operations',
    title: "Bachelor's Degree in Global Business Operations",
    level: "Bachelor's Degree",
    field: 'Business & Management',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 135000,
    pricing: { INR: 135000, USD: 3600, GBP: 2872, EUR: 3293, AED: 13235 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Develop foundational skills in international trade, supply chain coordination, organisational behaviour, and enterprise operations.',
    university: 'Crestwood School of Business',
  },
  {
    id: 102,
    slug: 'certificate-strategic-project-leadership',
    title: 'Professional Certificate in Strategic Project Leadership',
    level: 'Professional Certificate',
    field: 'Business & Management',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 48000,
    pricing: { INR: 48000, USD: 1280, GBP: 1021, EUR: 1171, AED: 4706 },
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Master agile delivery, stakeholder alignment, risk planning, and cross-functional programme execution in six months.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 103,
    slug: 'bsc-computer-science-cloud-systems',
    title: 'B.Sc. in Computer Science & Cloud Systems',
    level: "Bachelor's Degree",
    field: 'Technology & Computer Science',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 148000,
    pricing: { INR: 148000, USD: 3947, GBP: 3149, EUR: 3610, AED: 14510 },
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Build strong computer science foundations across algorithms, distributed systems, databases, and cloud-native software architecture.',
    university: 'Aldenbrook University',
  },
  {
    id: 104,
    slug: 'short-course-full-stack-web-engineering',
    title: 'Full-Stack Web Engineering Skill Track',
    level: 'Short Course',
    field: 'Technology & Computer Science',
    degree: 'Short Course',
    isSampleRecord: true,
    months: 4,
    fee: 36000,
    pricing: { INR: 36000, USD: 960, GBP: 766, EUR: 878, AED: 3529 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Design and ship responsive web applications, REST APIs, and relational databases through guided weekly coding sprints.',
    university: 'Aldenbrook University',
  },
  {
    id: 105,
    slug: 'msc-artificial-intelligence-machine-learning',
    title: 'M.Sc. in Artificial Intelligence & Machine Learning',
    level: "Master's Degree",
    field: 'AI & Data Science',
    degree: "Master's Degree",
    isSampleRecord: true,
    months: 24,
    fee: 198000,
    pricing: { INR: 198000, USD: 5280, GBP: 4213, EUR: 4829, AED: 19412 },
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Advance into deep learning, natural language processing, statistical inference, and production ML engineering.',
    university: 'Aldenbrook University',
  },
  {
    id: 106,
    slug: 'certificate-applied-generative-ai',
    title: 'Professional Certificate in Applied Generative AI',
    level: 'Professional Certificate',
    field: 'AI & Data Science',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 52000,
    pricing: { INR: 52000, USD: 1387, GBP: 1106, EUR: 1268, AED: 5098 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Learn prompt engineering, retrieval-augmented generation, evaluation pipelines, and responsible AI deployment.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 107,
    slug: 'bcom-corporate-accounting-auditing',
    title: 'B.Com. in Corporate Accounting & Auditing',
    level: "Bachelor's Degree",
    field: 'Finance & Accounting',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 128000,
    pricing: { INR: 128000, USD: 3413, GBP: 2723, EUR: 3122, AED: 12549 },
    tag: '',
    hybrid: false,
    tagline:
      'Gain thorough training in financial reporting, management accounting, taxation frameworks, and internal audit practices.',
    university: 'Crestwood School of Business',
  },
  {
    id: 108,
    slug: 'pg-diploma-investment-risk-analysis',
    title: 'PG Diploma in Investment & Risk Analysis',
    level: 'PG Diploma',
    field: 'Finance & Accounting',
    degree: 'PG Diploma',
    isSampleRecord: true,
    months: 12,
    fee: 92000,
    pricing: { INR: 92000, USD: 2453, GBP: 1957, EUR: 2244, AED: 9020 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Analyse equity valuation, fixed-income portfolios, credit risk modelling, and capital market instruments.',
    university: 'Crestwood School of Business',
  },
  {
    id: 109,
    slug: 'ba-digital-media-strategic-communication',
    title: 'B.A. in Digital Media & Strategic Communication',
    level: "Bachelor's Degree",
    field: 'Marketing & Communication',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 122000,
    pricing: { INR: 122000, USD: 3253, GBP: 2596, EUR: 2976, AED: 11961 },
    tag: '',
    hybrid: false,
    tagline:
      'Explore brand storytelling, public relations, media planning, and audience research for digital-first organisations.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 110,
    slug: 'short-course-performance-marketing-analytics',
    title: 'Performance Marketing & Growth Analytics Sprint',
    level: 'Short Course',
    field: 'Marketing & Communication',
    degree: 'Short Course',
    isSampleRecord: true,
    months: 3,
    fee: 29000,
    pricing: { INR: 29000, USD: 773, GBP: 617, EUR: 707, AED: 2843 },
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Build practical skills in paid acquisition, conversion rate optimisation, funnel attribution, and campaign analytics.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 111,
    slug: 'diploma-ux-ui-product-design',
    title: 'Diploma in UX/UI & Digital Product Design',
    level: 'Diploma',
    field: 'Design & Creative Studies',
    degree: 'Diploma',
    isSampleRecord: true,
    months: 12,
    fee: 84000,
    pricing: { INR: 84000, USD: 2240, GBP: 1787, EUR: 2049, AED: 8235 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Design human-centred digital interfaces, conduct usability research, and build interactive design systems.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 112,
    slug: 'certificate-visual-brand-motion-design',
    title: 'Professional Certificate in Visual Brand & Motion Design',
    level: 'Professional Certificate',
    field: 'Design & Creative Studies',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 45000,
    pricing: { INR: 45000, USD: 1200, GBP: 957, EUR: 1098, AED: 4412 },
    tag: '',
    hybrid: false,
    tagline:
      'Craft cohesive brand identities, typography systems, and motion graphics for web and digital campaigns.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 113,
    slug: 'btech-industrial-automation-iot',
    title: "Bachelor's Degree in Industrial Automation & IoT",
    level: "Bachelor's Degree",
    field: 'Engineering & Technology',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 156000,
    pricing: { INR: 156000, USD: 4160, GBP: 3319, EUR: 3805, AED: 15294 },
    tag: '',
    hybrid: false,
    tagline:
      'Study embedded systems, sensor networks, control engineering, and smart manufacturing telemetry.',
    university: 'Aldenbrook University',
  },
  {
    id: 114,
    slug: 'msc-renewable-energy-systems-engineering',
    title: 'M.Sc. in Renewable Energy Systems Engineering',
    level: "Master's Degree",
    field: 'Engineering & Technology',
    degree: "Master's Degree",
    isSampleRecord: true,
    months: 24,
    fee: 175000,
    pricing: { INR: 175000, USD: 4667, GBP: 3723, EUR: 4268, AED: 17157 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Specialise in solar and wind power integration, energy storage modelling, and sustainable grid engineering.',
    university: 'Aldenbrook University',
  },
  {
    id: 115,
    slug: 'bsc-healthcare-management-informatics',
    title: 'B.Sc. in Healthcare Management & Clinical Informatics',
    level: "Bachelor's Degree",
    field: 'Healthcare & Life Sciences',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 138000,
    pricing: { INR: 138000, USD: 3680, GBP: 2936, EUR: 3366, AED: 13529 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Prepare for healthcare administration roles combining hospital operations, health data standards, and patient safety systems.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 116,
    slug: 'pg-diploma-public-health-epidemiology',
    title: 'PG Diploma in Public Health & Epidemiology',
    level: 'PG Diploma',
    field: 'Healthcare & Life Sciences',
    degree: 'PG Diploma',
    isSampleRecord: true,
    months: 12,
    fee: 89000,
    pricing: { INR: 89000, USD: 2373, GBP: 1894, EUR: 2171, AED: 8725 },
    tag: '',
    hybrid: false,
    tagline:
      'Develop capabilities in biostatistics, disease surveillance, health policy analysis, and community programme evaluation.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 117,
    slug: 'med-digital-pedagogy-curriculum-design',
    title: 'Master of Education in Digital Pedagogy & Curriculum Design',
    level: "Master's Degree",
    field: 'Education & Teaching',
    degree: "Master's Degree",
    isSampleRecord: true,
    months: 24,
    fee: 142000,
    pricing: { INR: 142000, USD: 3787, GBP: 3021, EUR: 3463, AED: 13922 },
    tag: '',
    hybrid: false,
    tagline:
      'Lead modern teaching practice with research-backed learning theory, assessment design, and inclusive digital classrooms.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 118,
    slug: 'certificate-instructional-design-edtech',
    title: 'Professional Certificate in Instructional Design & EdTech',
    level: 'Professional Certificate',
    field: 'Education & Teaching',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 42000,
    pricing: { INR: 42000, USD: 1120, GBP: 894, EUR: 1024, AED: 4118 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Create structured online learning experiences, interactive storyboards, and measurable learner assessments.',
    university: 'Crestwood School of Business',
  },
  {
    id: 119,
    slug: 'llm-corporate-technology-governance',
    title: "Master's Degree in Corporate & Technology Law",
    level: "Master's Degree",
    field: 'Law & Professional Studies',
    degree: "Master's Degree",
    isSampleRecord: true,
    months: 24,
    fee: 168000,
    pricing: { INR: 168000, USD: 4480, GBP: 3574, EUR: 4098, AED: 16471 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Examine corporate governance, data protection frameworks, intellectual property, and technology contracting.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 120,
    slug: 'diploma-compliance-regulatory-affairs',
    title: 'Diploma in Corporate Compliance & Regulatory Affairs',
    level: 'Diploma',
    field: 'Law & Professional Studies',
    degree: 'Diploma',
    isSampleRecord: true,
    months: 12,
    fee: 78000,
    pricing: { INR: 78000, USD: 2080, GBP: 1660, EUR: 1902, AED: 7647 },
    tag: '',
    hybrid: false,
    tagline:
      'Build practical expertise in regulatory risk assessments, ethics governance, and statutory reporting controls.',
    university: 'Crestwood School of Business',
  },
  {
    id: 121,
    slug: 'bdes-interaction-digital-product-design',
    title: 'B.Des. in Interaction & Digital Product Design',
    level: "Bachelor's Degree",
    field: 'Design & Creative Studies',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 144000,
    pricing: { INR: 144000, USD: 3840, GBP: 3064, EUR: 3512, AED: 14118 },
    tag: 'New',
    hybrid: true,
    tagline:
      'Develop end-to-end product design foundations across user research, interaction systems, prototyping, and visual craft.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 122,
    slug: 'mdes-human-centred-experience-design',
    title: 'M.Des. in Human-Centred Experience Design',
    level: "Master's Degree",
    field: 'Design & Creative Studies',
    degree: "Master's Degree",
    isSampleRecord: true,
    months: 24,
    fee: 164000,
    pricing: { INR: 164000, USD: 4373, GBP: 3489, EUR: 4000, AED: 16078 },
    tag: '',
    hybrid: true,
    tagline:
      'Lead strategic service design, accessibility engineering, and multi-platform experience architecture.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 123,
    slug: 'llb-business-regulatory-law',
    title: "Bachelor's Degree in Business & Regulatory Law",
    level: "Bachelor's Degree",
    field: 'Law & Professional Studies',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 136000,
    pricing: { INR: 136000, USD: 3627, GBP: 2894, EUR: 3317, AED: 13333 },
    tag: 'New',
    hybrid: false,
    tagline:
      'Build a strong foundation in commercial contracts, corporate law, dispute resolution, and statutory frameworks.',
    university: 'Northbridge University',
  },
  {
    id: 124,
    slug: 'certificate-data-privacy-cyber-law',
    title: 'Professional Certificate in Data Privacy & Cyber Law',
    level: 'Professional Certificate',
    field: 'Law & Professional Studies',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 46000,
    pricing: { INR: 46000, USD: 1227, GBP: 979, EUR: 1122, AED: 4510 },
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Master global data protection regulations, cross-border compliance, and digital governance frameworks.',
    university: 'Crestwood School of Business',
  },
  {
    id: 125,
    slug: 'bed-educational-technology-learning-design',
    title: 'Bachelor of Education in Learning Design & EdTech',
    level: "Bachelor's Degree",
    field: 'Education & Teaching',
    degree: "Bachelor's Degree",
    isSampleRecord: true,
    months: 36,
    fee: 118000,
    pricing: { INR: 118000, USD: 3147, GBP: 2511, EUR: 2878, AED: 11569 },
    tag: 'New',
    hybrid: true,
    tagline:
      'Prepare for modern classroom and digital teaching careers with pedagogy, assessment, and educational technology.',
    university: 'Crestwood School of Business',
  },
  {
    id: 126,
    slug: 'certificate-clinical-data-health-analytics',
    title: 'Professional Certificate in Clinical Data & Health Analytics',
    level: 'Professional Certificate',
    field: 'Healthcare & Life Sciences',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 49000,
    pricing: { INR: 49000, USD: 1307, GBP: 1043, EUR: 1195, AED: 4804 },
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Apply health informatics, EHR data standards, and outcomes analytics to improve clinical decision-making.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 127,
    slug: 'certificate-financial-modelling-corporate-treasury',
    title: 'Professional Certificate in Financial Modelling & Treasury',
    level: 'Professional Certificate',
    field: 'Finance & Accounting',
    degree: 'Professional Certificate',
    isSampleRecord: true,
    months: 6,
    fee: 44000,
    pricing: { INR: 44000, USD: 1173, GBP: 936, EUR: 1073, AED: 4314 },
    tag: '',
    hybrid: false,
    tagline:
      'Build three-statement financial models, DCF valuations, and working-capital treasury dashboards.',
    university: 'Crestwood School of Business',
  },
];

// Unpublished demo-only records kept strictly for local testing; not part of published catalogue.
export const DEMO_ONLY_PROGRAMS = [
  {
    id: 11,
    slug: 'ux-product-design-certificate',
    title: 'Professional Certificate in UX & Product Design',
    level: 'Certificate',
    field: 'Design',
    degree: 'Professional Certificate',
    months: 6,
    fee: getFee(2, 'INR'),
    tag: 'New',
    hybrid: false,
    isSampleRecord: true,
    isPublished: false,
    isDemoOnly: true,
    tagline:
      'Design intuitive digital products, user research workflows, and interactive prototypes in a 100% online studio.',
    university: 'Aldenbrook University',
  },
  {
    id: 12,
    slug: 'healthcare-management-systems',
    title: 'B.Sc. in Healthcare Management & Systems',
    level: 'Degree',
    field: 'Healthcare',
    degree: "Bachelor's Degree",
    months: 36,
    fee: getFee(0, 'INR'),
    tag: 'New',
    hybrid: false,
    isSampleRecord: true,
    isPublished: false,
    isDemoOnly: true,
    tagline:
      'Build leadership and operational skills for modern healthcare administration, public health, and clinical systems.',
    university: 'Northbridge University',
  },
  {
    id: 13,
    slug: 'applied-ai-engineering-bootcamp',
    title: 'Applied AI & Software Engineering Bootcamp',
    level: 'Bootcamp',
    field: 'Engineering',
    degree: 'Bootcamp',
    months: 6,
    fee: getFee(3, 'INR'),
    tag: 'Trending',
    hybrid: false,
    isSampleRecord: true,
    isPublished: false,
    isDemoOnly: true,
    tagline:
      'Build production-ready AI applications, APIs, and full-stack cloud systems through guided online projects.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 14,
    slug: 'digital-education-instructional-design',
    title: 'Certificate in Digital Education & Instructional Design',
    level: 'Certificate',
    field: 'Education',
    degree: 'Professional Certificate',
    months: 6,
    fee: getFee(7, 'INR'),
    tag: '',
    hybrid: false,
    isSampleRecord: true,
    isPublished: false,
    isDemoOnly: true,
    tagline:
      'Create engaging online curricula, learning assessments, and digital teaching experiences for modern learners.',
    university: 'Crestwood School of Business',
  },
];

export const TAG_RANK = {
  'Most popular': 0,
  Trending: 1,
  New: 2,
  '': 3,
};

export const PROGRAM_LEVELS = [
  'All',
  ...new Set(PROGRAMS.map((p) => p.degree || p.level).filter(Boolean)),
];

export const LEARNING_MODES = ['All', 'Online'];

export const PROGRAM_FIELDS = [...new Set(PROGRAMS.map((p) => p.field))];

export const PROGRAM_UNIVERSITIES = [...new Set(PROGRAMS.map((p) => p.university))];

export function getBudgetOptions(currencyOrCountry = 'USD') {
  const caps = getBudgetThresholds(currencyOrCountry);
  return [
    { value: 0, label: 'Any budget' },
    ...caps.map((cap) => ({
      value: cap,
      label: `Up to ${formatCurrencyAmount(cap, currencyOrCountry)}`,
    })),
  ];
}

export const BUDGET_OPTIONS = getBudgetOptions('USD');

export const EMI_TENURES = [6, 12, 18, 24];

export function computeMonthlyEmi(totalFee, months) {
  const safeMonths = Math.max(1, Number(months) || 1);
  return Math.round(Number(totalFee || 0) / safeMonths);
}

export function computeTotalPayable(totalFee) {
  return Math.round(Number(totalFee || 0));
}

export function formatINR(amount) {
  return formatCurrencyAmount(amount, 'INR');
}

export { getFee, getMonthlyEmi };

export const PROGRAM_DURATIONS = [...new Set(PROGRAMS.map((p) => p.months))].sort((a, b) => a - b);

export const FEATURED_PROGRAM = PROGRAMS[0];

export function getCourseByParam(param) {
  if (!param) return null;
  const normalized = String(param).trim().toLowerCase();
  return (
    PROGRAMS.find(
      (p) => p.slug === normalized || String(p.id) === normalized
    ) || null
  );
}

const FIELD_CURRICULUM_TOPICS = {
  'Law & Professional Studies': {
    foundations: 'Legal & Regulatory Foundations',
    core: 'Corporate Governance & Commercial Law',
    applied: 'Data Protection, Compliance & Technology Regulation',
    advanced: 'Regulatory Risk, Ethics & Statutory Reporting',
    capstone: 'Legal Research & Governance Capstone (Sample)',
  },
  'Healthcare & Life Sciences': {
    foundations: 'Healthcare Systems & Public Health Foundations',
    core: 'Clinical Informatics & Health Data Standards',
    applied: 'Biostatistics, Epidemiology & Patient Safety',
    advanced: 'Healthcare Operations, Policy & Evaluation',
    capstone: 'Healthcare Informatics & Practice Capstone (Sample)',
  },
  'Education & Teaching': {
    foundations: 'Learning Theory & Digital Pedagogy',
    core: 'Curriculum & Instructional Design',
    applied: 'Educational Technology & Assessment Design',
    advanced: 'Inclusive Digital Classrooms & Learning Analytics',
    capstone: 'Instructional Design Portfolio Project (Sample)',
  },
  'Engineering & Technology': {
    foundations: 'Engineering Systems & Quantitative Modelling',
    core: 'Embedded Systems, Automation & Control',
    applied: 'Sustainable Grid, IoT & Telemetry Integration',
    advanced: 'System Reliability, Testing & Safety Standards',
    capstone: 'Applied Engineering Design Capstone (Sample)',
  },
  'Design & Creative Studies': {
    foundations: 'Design Thinking, Typography & Visual Systems',
    core: 'User Research, Wireframing & Interaction Design',
    applied: 'Brand Identity, Prototyping & Motion Systems',
    advanced: 'Design Systems & Cross-Platform Accessibility',
    capstone: 'Portfolio & Product Design Critique (Sample)',
  },
  'Technology & Computer Science': {
    foundations: 'Computer Systems, Data Structures & Networking',
    core: 'Software Engineering & Cloud Architecture',
    applied: 'Databases, APIs & Distributed Systems',
    advanced: 'DevSecOps, Testing & Production Reliability',
    capstone: 'Full-Stack & Cloud Systems Capstone (Sample)',
  },
  'AI & Data Science': {
    foundations: 'Probability, Statistics & Data Engineering',
    core: 'Machine Learning & Predictive Modelling',
    applied: 'Deep Learning, NLP & Applied Generative AI',
    advanced: 'Model Evaluation, MLOps & Responsible AI',
    capstone: 'Applied AI & Data Science Capstone (Sample)',
  },
  'Finance & Accounting': {
    foundations: 'Corporate Accounting & Financial Reporting',
    core: 'Corporate Valuation & Capital Structure',
    applied: 'Digital Payments, Fintech & Treasury Risk',
    advanced: 'Financial Modelling & Regulatory Compliance',
    capstone: 'Applied Finance & Risk Capstone (Sample)',
  },
  'Marketing & Communication': {
    foundations: 'Consumer Behaviour & Market Research',
    core: 'Brand Positioning & Integrated Communication',
    applied: 'Digital Acquisition, Content & Funnel Analytics',
    advanced: 'Lifecycle CRM, Attribution & Pricing Strategy',
    capstone: 'Omnichannel Brand & Growth Capstone (Sample)',
  },
  'Business & Management': {
    foundations: 'Managerial Economics & Organisational Behaviour',
    core: 'Financial Accounting & Strategic Decision-Making',
    applied: 'Operations, People Analytics & Growth Strategy',
    advanced: 'Enterprise Governance & Cross-Functional Leadership',
    capstone: 'Integrative Management Capstone (Sample)',
  },
};

function resolveCurriculumTopics(field) {
  const alias = {
    Management: 'Business & Management',
    Finance: 'Finance & Accounting',
    'Analytics & AI': 'AI & Data Science',
    Marketing: 'Marketing & Communication',
    Technology: 'Technology & Computer Science',
  };
  const key = alias[field] || field;
  return (
    FIELD_CURRICULUM_TOPICS[key] || {
      foundations: `${field || 'Core'} Foundations`,
      core: `Applied ${field || 'Domain'} Methods`,
      applied: `${field || 'Domain'} Practice & Analysis`,
      advanced: `Advanced ${field || 'Domain'} Applications`,
      capstone: `${field || 'Programme'} Applied Capstone (Sample)`,
    }
  );
}

export function getSemesterCurriculum(program) {
  if (!program) return [];
  const meta = FIELD_META[program.field] || FIELD_META.Management;
  const learn = meta.learn || [];
  const topics = resolveCurriculumTopics(program.field);
  const degreeText = `${program.degree || ''} ${program.level || ''}`.toLowerCase();
  const isModular =
    program.months < 12 ||
    degreeText.includes('certificate') ||
    degreeText.includes('bootcamp') ||
    degreeText.includes('short');

  if (isModular) {
    return [
      {
        semester: 'Module 1',
        title: 'Foundational Concepts (Sample)',
        modules: [
          learn[0] || topics.foundations,
          learn[1] || topics.core,
        ],
      },
      {
        semester: 'Module 2',
        title: 'Applied Practice & Project (Sample)',
        modules: [
          learn[2] || topics.applied,
          learn[3] || topics.capstone,
        ],
      },
    ];
  }

  if (program.months >= 36) {
    return [
      {
        semester: 'Semester 1',
        title: 'Foundations & Core Principles (Sample)',
        modules: [
          topics.foundations,
          `Introduction to ${program.field}`,
          'Academic Writing & Quantitative Reasoning',
        ],
      },
      {
        semester: 'Semester 2',
        title: 'Core Methods & Frameworks (Sample)',
        modules: [
          learn[0] || topics.core,
          topics.core,
          `Analytical Methods in ${program.field}`,
        ],
      },
      {
        semester: 'Semester 3',
        title: 'Intermediate Domain Study (Sample)',
        modules: [
          learn[1] || topics.applied,
          topics.applied,
          `Applied Tools & Practice in ${program.field}`,
        ],
      },
      {
        semester: 'Semester 4',
        title: 'Functional Specialisation (Sample)',
        modules: [
          learn[2] || topics.advanced,
          topics.advanced,
          `${program.field} Case Analysis & Problem Solving`,
        ],
      },
      {
        semester: 'Semester 5',
        title: 'Advanced Electives & Research (Sample)',
        modules: [
          `Contemporary Topics in ${program.field}`,
          'Research Methodology & Pre-Capstone Proposal',
          `Industry & Ethical Standards in ${program.field}`,
        ],
      },
      {
        semester: 'Semester 6',
        title: 'Integrative Capstone & Portfolio (Sample)',
        modules: [
          learn[3] || topics.capstone,
          `Integrative ${program.field} Project Defence`,
          'Academic Portfolio & Assessment Completion',
        ],
      },
    ];
  }

  if (program.months >= 24) {
    return [
      {
        semester: 'Semester 1',
        title: 'Core Foundations (Sample)',
        modules: [
          topics.foundations,
          learn[0] || topics.core,
          learn[1] || topics.applied,
        ],
      },
      {
        semester: 'Semester 2',
        title: 'Domain Specialisation (Sample)',
        modules: [
          learn[2] || topics.applied,
          topics.core,
          `Research & Analytical Methods in ${program.field}`,
        ],
      },
      {
        semester: 'Semester 3',
        title: 'Advanced Study & Practice (Sample)',
        modules: [
          topics.advanced,
          `${program.field} Case Analysis & Practice`,
          'Pre-Capstone Proposal & Applied Review',
        ],
      },
      {
        semester: 'Semester 4',
        title: 'Applied Capstone Project (Sample)',
        modules: [
          learn[3] || topics.capstone,
          `Integrative ${program.field} Project Defence`,
          'Portfolio & Assessment Completion',
        ],
      },
    ];
  }

  return [
    {
      semester: 'Semester 1',
      title: 'Core Frameworks & Methods (Sample)',
      modules: [
        learn[0] || topics.foundations,
        learn[1] || topics.core,
      ],
    },
    {
      semester: 'Semester 2',
      title: 'Applied Practice & Capstone (Sample)',
      modules: [
        learn[2] || topics.applied,
        learn[3] || topics.capstone,
      ],
    },
  ];
}
