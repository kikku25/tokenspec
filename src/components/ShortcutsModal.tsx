import { useRef } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Ctrl / Cmd + K', desc: 'Open command palette' },
  { keys: 'Alt + Shift + T', desc: 'Toggle Day / Night mode' },
  { keys: 'Ctrl / Cmd + Z', desc: 'Undo last change' },
  { keys: 'Ctrl / Cmd + Shift + Z', desc: 'Redo change' },
  { keys: 'Arrow Keys / Home / End', desc: 'Navigate focused tablist' },
  { keys: 'Shift + ?', desc: 'Open keyboard shortcuts' },
  { keys: 'Escape', desc: 'Close active modal or tablet drawer' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(isOpen, modalRef);
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="shortcuts-modal-title" onClick={onClose}>
      <div ref={modalRef} className="studio-modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="shortcuts-modal-title" className="modal-title">Keyboard Shortcuts</h2>
          <button type="button" className="studio-icon-btn" onClick={onClose} aria-label="Close shortcuts">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <ul className="shortcuts-list">
            {SHORTCUTS.map((s) => (
              <li key={s.keys}>
                <span>{s.desc}</span>
                <kbd>{s.keys}</kbd>
              </li>
            ))}
          </ul>

          <div className="shortcuts-links">
            <a href="https://github.com/kikku25/tokenspec" target="_blank" rel="noopener noreferrer">
              GitHub Repository <ExternalLink size={12} aria-hidden="true" />
            </a>
            <a href="https://github.com/kikku25/tokenspec/issues/new/choose" target="_blank" rel="noopener noreferrer">
              Submit a Preset / Bug <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
