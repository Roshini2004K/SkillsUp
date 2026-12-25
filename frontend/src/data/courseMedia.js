import slide1 from '../assets/hero/slide-1.png';
import slide2 from '../assets/hero/slide-2.png';
import slide3 from '../assets/hero/slide-3.png';
import slide4 from '../assets/hero/slide-3.png';
import slide5 from '../assets/hero/slide-2.png';
import { TRENDING_COURSES } from './trendingCourses';

export const COURSE_HERO_BACKDROP = slide1;
export const COURSE_ADVISOR_PHOTO = slide3;
export const COURSE_DETAIL_PHOTO = slide2;
export const COURSE_GRAD_PHOTO = slide4;

const SLUG_IMAGES = {
  'executive-mba-business-administration': '/images/courses/exec-mba-desk.jpg',
  'exec-mba': '/images/courses/exec-mba-desk.jpg',
  'mba-digital-finance-fintech': '/images/categories/finance-accounting.jpg',
  'pg-diploma-data-analytics': '/images/courses/ai-brain-analytics.jpg',
  'mba-business-analytics-ai': '/images/courses/ai-education.jpg',
  'mba-marketing-brand-strategy': '/images/courses/growth-analytics.jpg',
  'mba-human-resource-management': '/images/courses/team-strategy.jpg',
  'pg-diploma-financial-management': '/images/trending/fintech.webp',
  'pg-diploma-digital-marketing': '/images/courses/digital-marketing-flow.jpg',
  'mba-information-technology-management': '/images/courses/cloud-security.jpg',
  'pg-diploma-cloud-devops': '/images/courses/cloud-security.jpg',
  'bba-global-business-operations': '/images/courses/bba-campus.jpg',
  'certificate-strategic-project-leadership': '/images/courses/team-strategy.jpg',
  'bsc-computer-science-cloud-systems': '/images/courses/cloud-security.jpg',
  'short-course-full-stack-web-engineering': '/images/courses/iot-engineering.jpg',
  'msc-artificial-intelligence-machine-learning': '/images/courses/ai-brain-analytics.jpg',
  'certificate-applied-generative-ai': '/images/courses/ai-education.jpg',
  'bcom-corporate-accounting-auditing': '/images/categories/finance-accounting.jpg',
  'pg-diploma-investment-risk-analysis': '/images/trending/fintech.webp',
  'ba-digital-media-strategic-communication': '/images/courses/digital-marketing-flow.jpg',
  'short-course-performance-marketing-analytics': '/images/courses/growth-analytics.jpg',
  'diploma-ux-ui-product-design': '/images/categories/design-creative.png',
  'certificate-visual-brand-motion-design': '/images/categories/design-creative.png',
  'btech-industrial-automation-iot': '/images/courses/iot-engineering.jpg',
  'msc-renewable-energy-systems-engineering': '/images/courses/iot-engineering.jpg',
  'bsc-healthcare-management-informatics': '/images/categories/healthcare-life-sciences.png',
  'pg-diploma-public-health-epidemiology': '/images/categories/healthcare-life-sciences.png',
  'llm-corporate-technology-governance': '/images/categories/law-professional.jpg',
  'diploma-compliance-regulatory-affairs': '/images/categories/law-professional.jpg',
  'med-digital-pedagogy-curriculum-design': '/images/courses/exec-mba-desk.jpg',
  'certificate-instructional-design-edtech': '/images/courses/ai-education.jpg',
  'ux-product-design-certificate': '/images/categories/design-creative.png',
  'healthcare-management-systems': '/images/categories/healthcare-life-sciences.png',
  'applied-ai-engineering-bootcamp': '/images/courses/ai-brain-analytics.jpg',
  'digital-education-instructional-design': '/images/courses/exec-mba-desk.jpg',
};

const FIELD_FALLBACK_IMAGES = {
  Management: '/images/courses/exec-mba-desk.jpg',
  'Business & Management': '/images/courses/team-strategy.jpg',
  Finance: '/images/categories/finance-accounting.jpg',
  'Finance & Accounting': '/images/categories/finance-accounting.jpg',
  'Analytics & AI': '/images/courses/ai-brain-analytics.jpg',
  'AI & Data Science': '/images/courses/ai-education.jpg',
  Marketing: '/images/courses/digital-marketing-flow.jpg',
  'Marketing & Communication': '/images/courses/growth-analytics.jpg',
  Technology: '/images/courses/cloud-security.jpg',
  'Technology & Computer Science': '/images/courses/cloud-security.jpg',
  'Design & Creative Studies': '/images/categories/design-creative.png',
  'Engineering & Technology': '/images/courses/iot-engineering.jpg',
  'Healthcare & Life Sciences': '/images/categories/healthcare-life-sciences.png',
  'Education & Teaching': '/images/courses/exec-mba-desk.jpg',
  'Law & Professional Studies': '/images/categories/law-professional.jpg',
};

const FIELD_BUNDLED_FALLBACKS = {
  Management: slide1,
  'Business & Management': slide1,
  Finance: slide2,
  'Finance & Accounting': slide2,
  'Analytics & AI': slide4,
  'AI & Data Science': slide4,
  Marketing: slide3,
  'Marketing & Communication': slide3,
  Technology: slide5,
  'Technology & Computer Science': slide5,
  'Design & Creative Studies': slide3,
  'Engineering & Technology': slide5,
  'Healthcare & Life Sciences': slide1,
  'Education & Teaching': slide4,
  'Law & Professional Studies': slide2,
};

export function getCourseFallbackImage(course) {
  return FIELD_BUNDLED_FALLBACKS[course?.field] || slide1;
}

export const FIELD_TONE_MAP = {
  Management: 'lavender',
  'Business & Management': 'lavender',
  Finance: 'orange',
  'Finance & Accounting': 'orange',
  'Analytics & AI': 'coral',
  'AI & Data Science': 'coral',
  Marketing: 'lavender',
  'Marketing & Communication': 'lavender',
  Technology: 'success',
  'Technology & Computer Science': 'success',
  'Design & Creative Studies': 'orange',
  'Engineering & Technology': 'success',
  'Healthcare & Life Sciences': 'coral',
  'Education & Teaching': 'lavender',
  'Law & Professional Studies': 'orange',
};

export function getCourseMedia(course) {
  if (!course) {
    return {
      image: slide1,
      tone: 'lavender',
      trending: null,
    };
  }
  const trending =
    TRENDING_COURSES.find(
      (item) => item.programId === course.id || item.slug === course.slug
    ) || null;

  const image =
    SLUG_IMAGES[course.slug] ||
    trending?.banner ||
    FIELD_FALLBACK_IMAGES[course.field] ||
    slide1;

  return {
    image,
    tone: FIELD_TONE_MAP[course.field] || 'lavender',
    trending,
  };
}
