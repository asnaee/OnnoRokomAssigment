import type { ReactNode } from 'react';

interface ModalProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ title, isOpen, onClose, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="cat-modal-backdrop" onClick={onClose}>
      <div className="cat-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="cat-modal-header">
          <h3>{title}</h3>
          <button type="button" className="cat-modal-close" onClick={onClose} title="বন্ধ করুন">
            ✕
          </button>
        </div>
        <div className="cat-modal-body">{children}</div>
      </div>
    </div>
  );
}
