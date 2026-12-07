import AdvantageSection from './AdvantageSection';
import { ADVANTAGE_FEATURES } from '../data/advantageFeatures';

export default function WhySection(props) {
  return <AdvantageSection features={ADVANTAGE_FEATURES} {...props} />;
}
