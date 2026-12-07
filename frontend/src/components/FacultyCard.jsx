import Card from './Card';

export default function FacultyCard({ member, index = 0 }) {
  return (
    <Card
      as="article"
      variant="pro"
      className="ls-faculty-card ls-stagger-item"
      style={{ '--stagger': `${index * 80}ms` }}
    >
      <div className={`ls-faculty-avatar ls-faculty-avatar--${member.tone}`} aria-hidden="true">
        <span>{member.initials}</span>
      </div>
      <div className="ls-faculty-info">
        <p className="ls-faculty-role">{member.role}</p>
        <h3 className="ls-faculty-name">{member.name}</h3>
        <p className="ls-faculty-bio">{member.bio}</p>
      </div>
    </Card>
  );
}
