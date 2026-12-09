import slide1 from '../assets/hero/slide-1.jpg';
import slide2 from '../assets/hero/slide-2.jpg';
import slide3 from '../assets/hero/slide-3.jpg';
import slide4 from '../assets/hero/slide-4.jpg';
import slide5 from '../assets/hero/slide-5.jpg';

export const HERO_SLIDES = [
  {
    image: slide1,
    alt: 'Students studying together at a library table',
    objectPosition: '50% 45%',
    animation: 'fade',
    title: 'Earn an MBA or Diploma.',
    highlight: 'Learn Without Limits.',
    description:
      'Study at your own pace, balance education with your career, and gain the knowledge to achieve your professional goals.',
    primaryCta: { label: 'Explore Programmes', href: '#programs' },
    secondaryCta: { label: 'Talk to an Advisor', href: '/contact#apply' },
    points: ['Flexible Learning', 'Online Education', 'Career Growth'],
  },
  {
    image: slide2,
    alt: 'Classroom session with an instructor',
    objectPosition: '50% 50%',
    animation: 'rise',
    title: 'Knowledge That Shapes Your Future.',
    highlight: 'Learn From the Best.',
    description:
      'Discover university programmes designed to strengthen your expertise, expand your knowledge, and prepare you for tomorrow’s opportunities.',
    primaryCta: { label: 'Discover Universities', href: '/universities' },
    secondaryCta: { label: 'Explore Courses', href: '#programs' },
    points: ['University Programmes', 'Academic Excellence', 'Expert Learning'],
  },
  {
    image: slide3,
    alt: 'Students collaborating on a group project',
    objectPosition: '50% 40%',
    animation: 'left',
    title: 'Grow Your Skills. Elevate Your Career.',
    highlight: 'Unlock Your Potential.',
    description:
      'Take the next step in your professional journey with programmes that help you develop new skills and discover exciting career possibilities.',
    primaryCta: { label: 'Find Your Programme', href: '#programs' },
    secondaryCta: { label: 'Start Your Journey', href: '#admissions' },
    points: ['Skill Development', 'Career Advancement', 'Lifelong Learning'],
  },
  {
    image: slide4,
    alt: 'Group of smiling graduates holding diplomas',
    objectPosition: '50% 35%',
    animation: 'mask',
    title: 'Your Dreams Deserve a Degree.',
    highlight: 'Turn Ambition Into Achievement.',
    description:
      'Make your educational ambitions a reality. Choose the right qualification and move closer to the future you’ve always envisioned.',
    primaryCta: { label: 'Explore Degrees', href: '#programs' },
    secondaryCta: { label: 'View Programmes', href: '#programs' },
    points: ['MBA Programmes', 'Higher Education', 'New Opportunities'],
  },
  {
    image: slide5,
    alt: 'Graduate holding a diploma',
    objectPosition: '50% 50%',
    animation: 'type',
    title: 'Every Achievement Begins With a Step.',
    highlight: 'Shape Your Future.',
    description:
      'Whether you’re starting out or advancing your career, find a learning path that matches your ambitions and helps you move forward.',
    primaryCta: { label: 'Begin Your Journey', href: '#admissions' },
    secondaryCta: { label: 'Talk to an Advisor', href: '/contact#apply' },
    points: ['Your Goals', 'Your Journey', 'Your Success'],
  },
];
