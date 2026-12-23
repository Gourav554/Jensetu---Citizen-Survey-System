// `flush` removes the padding, for content such as tables that reaches the edges.
export default function Card({ as: Component = 'section', flush = false, className = '', ...props }) {
  const padding = flush ? '' : 'p-5 sm:p-6';
  return (
    <Component {...props} className={`border-line bg-surface rounded-lg border ${padding} ${className}`} />
  );
}
