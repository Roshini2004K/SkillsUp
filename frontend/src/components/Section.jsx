import { useReveal } from '../hooks/useReveal';

export default function Section({
  id,
  className = '',
  containerClassName = '',
  ariaLabel,
  ariaLabelledBy,
  reveal = true,
  children,
}) {
  const [ref, visible] = useReveal({ threshold: 0.1 });
  const revealClass = reveal ? ` ls-reveal${visible ? ' is-visible' : ''}` : '';

  return (
    <section
      ref={reveal ? ref : undefined}
      id={id}
      className={`ls-section${revealClass}${className ? ` ${className}` : ''}`}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <div className={`ls-container${containerClassName ? ` ${containerClassName}` : ''}`}>
        {children}
      </div>
    </section>
  );
}
