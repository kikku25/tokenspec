import { Check, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastMessage } from '../hooks/useToast';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  onPause: () => void;
  onResume: () => void;
}

export function Toast({ toast, onDismiss, onPause, onResume }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.tone === 'success' ? Check : toast.tone === 'warning' ? AlertTriangle : Info;

  return (
    <div
      key={toast.id}
      className={`studio-toast tone-${toast.tone}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
    >
      <Icon size={15} aria-hidden="true" />
      <span>{toast.text}</span>
      <button
        type="button"
        className="studio-toast-close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
