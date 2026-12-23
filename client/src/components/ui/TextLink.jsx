// A link inside text. `as` takes a router Link.
export default function TextLink({ as: Component = 'a', className = '', ...props }) {
  return (
    <Component {...props} className={`text-brand font-semibold underline underline-offset-4 ${className}`} />
  );
}
