import { useReveal } from '../hooks/useReveal';

export default function Reveal({ as: Tag = 'div', className = '', style, children, ...rest }) {
  const [ref, visible] = useReveal(0.2);
  const combinedClass = `rv${visible ? ' in' : ''}${className ? ` ${className}` : ''}`;

  return (
    <Tag ref={ref} className={combinedClass} style={style} {...rest}>
      {children}
    </Tag>
  );
}
