export default function Notice({ kind = "error", children, onClose }) {
  if (!children) return null;
  return (
    <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span className="notice-text">{children}</span>
      {onClose && (
        <button type="button" className="notice-x" onClick={onClose} aria-label="বন্ধ করুন">
          ×
        </button>
      )}
    </div>
  );
}
