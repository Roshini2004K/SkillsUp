import { FACULTY_MEMBERS } from '../data/sections';
import Reveal from './Reveal';

export default function FacultySection() {
  return (
    <section>
      <div className="wrap">
        <Reveal className="head">
          <div className="eyebrow">Faculty</div>
          <h2>Learn from people who have done the work</h2>
        </Reveal>
        <Reveal className="g g4" id="fac">
          {FACULTY_MEMBERS.map((member) => (
            <div key={member.name} className="box">
              <div className="av">{member.initials}</div>
              <h3>{member.name}</h3>
              <div className="role">{member.role}</div>
              <p>{member.bio}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
