import { CURRICULUM_BLOCKS } from '../data/sections';
import Reveal from './Reveal';

export default function CurriculumSection() {
  return (
    <section className="alt">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Curriculum</div>
          <h2>What you will learn</h2>
          <p className="sub">
            A snapshot of the Executive MBA. Each program page shows its full syllabus.
          </p>
        </Reveal>
        <Reveal className="g g3 cur" id="cur">
          {CURRICULUM_BLOCKS.map((block) => (
            <div key={block.title} className="box">
              <h3>{block.title}</h3>
              <ul>
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </Reveal>
        <p style={{ marginTop: 26 }}>
          <a className="btn pri" href="#apply">
            Download full syllabus
          </a>
        </p>
      </div>
    </section>
  );
}
