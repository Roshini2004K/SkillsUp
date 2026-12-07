export default function Card({
  as: Component = 'div',
  variant = 'pro',
  interactive = true,
  className = '',
  style,
  children,
  ...rest
}) {
  const classes = [
    'ls-card',
    `ls-card--${variant}`,
    interactive ? 'ls-card--hover' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} style={style} {...rest}>
      {children}
    </Component>
  );
}
