import { ALUMNI_STORIES } from '../data/sections';
import Reveal from './Reveal';

export default function AlumniSection() {
  return (
    <section>
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Alumni stories</div>
          <h2>Real careers, changed</h2>
        </Reveal>
        <Reveal className="g g3" id="alu">
          {ALUMNI_STORIES.map((story) => (
            <div key={story.name} className="box quote">
              <p>“{story.quote}”</p>
              <div className="who">
                <div className="av">{story.initials}</div>
                <div>
                  <b>{story.name}</b>
                  <small>{story.meta} (sample)</small>
                </div>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
