import type { ReactNode } from 'react';

interface AlertProps {
  type?: 'error' | 'success' | 'info' | 'warning';
  children: ReactNode;
  onClose?: () => void;
}

export function Alert({ type = 'error', children, onClose }: AlertProps) {
  const icons = {
    error: '⚠️',
    success: '✅',
    info: 'ℹ️',
    warning: '⚡',
  };

  return (
    <div className={`cat-alert cat-alert-${type}`}>
      <span className="cat-alert-icon">{icons[type]}</span>
      <div className="cat-alert-content">{children}</div>
      {onClose && (
        <button type="button" className="cat-alert-close" onClick={onClose} title="বন্ধ করুন">
          ✕
        </button>
      )}
    </div>
  );
}
