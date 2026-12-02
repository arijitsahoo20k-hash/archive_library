export default function IconButton({ icon: Icon, label, size = 18, ...rest }) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} {...rest}>
      <Icon size={size} strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}
