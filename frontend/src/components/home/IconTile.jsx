import './IconTile.css';

export default function IconTile({ icon: Icon, featured = false }) {
  return (
    <span className={`sp-icon${featured ? ' sp-icon--featured' : ''}`} aria-hidden="true">
      <Icon size={22} strokeWidth={1.5} />
    </span>
  );
}
