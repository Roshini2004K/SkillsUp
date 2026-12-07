import { HOW_IT_WORKS_STEPS, TYPICAL_WEEK_ITEMS } from '../data/sections';
import Reveal from './Reveal';

export default function LearningSection() {
  return (
    <section id="learning">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">How it works</div>
          <h2>How online learning works</h2>
          <p className="sub">Four simple steps from your first login to your graduation.</p>
        </Reveal>
        <Reveal className="g g4" id="how">
          {HOW_IT_WORKS_STEPS.map((step, i) => (
            <div key={step.title} className="box">
              <span className="num">STEP {i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          ))}
        </Reveal>
        <Reveal className="week">
          <div>
            <b>A typical week</b>
            <div style={{ opacity: 0.8, fontSize: 15 }}>
              About 8 to 10 hours, planned around your job
            </div>
          </div>
          <ul>
            {TYPICAL_WEEK_ITEMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
