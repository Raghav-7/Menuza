import React from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ title, onClose, children }) => (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal-card" onClick={(e) => e.stopPropagation()}>
      <div className="modalhead">
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>✕</button>
      </div>
      {children}
    </div>
  </div>
);
