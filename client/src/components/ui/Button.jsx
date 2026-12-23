const VARIANTS = {
  primary: 'bg-brand text-on-brand hover:opacity-90',
  secondary: 'border border-line bg-surface text-ink hover:border-brand',
  danger: 'bg-bad text-on-brand hover:opacity-90',
  quiet: 'text-ink hover:bg-brand/10',
};

const SHAPE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:opacity-60';

// `as` renders another element with the same look, such as a router Link.
// `iconOnly` makes a square button; give it an aria-label.
export default function Button({
  as: Component = 'button',
  variant = 'primary',
  iconOnly = false,
  className = '',
  ...props
}) {
  const type = Component === 'button' ? { type: 'button' } : {};
  const size = iconOnly ? 'w-11 shrink-0' : 'px-4';
  return (
    <Component {...type} {...props} className={`${SHAPE} ${size} ${VARIANTS[variant]} ${className}`} />
  );
}
