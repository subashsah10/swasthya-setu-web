/** Props: standard span attributes. */
export function VisuallyHidden({ children, ...props }) {
  return <span className="sr-only" {...props}>{children}</span>
}
