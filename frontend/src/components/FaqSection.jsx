import { FAQ_ITEMS } from '../data/sections';
import Reveal from './Reveal';

export default function FaqSection() {
  return (
    <section id="faq">
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">FAQ</div>
          <h2>Questions we hear most</h2>
        </Reveal>

        <Reveal className="faq" id="fq">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <div className="a">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
