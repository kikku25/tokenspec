import { useMemo, useRef, useState } from 'react';
import { X, Copy, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import type { DesignSystemState } from '../types/tokens';
import { buildLintFixPrompt, lintSnippet } from '../lib/lint';
import { copyToClipboard } from '../lib/clipboard';
import { useModalFocus } from '../hooks/useModalFocus';

interface LintModalProps {
  isOpen: boolean;
  state: DesignSystemState;
  onClose: () => void;
  onNotify: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
}

const SAMPLE_DRIFT = `.card {
  background: #ffffff;
  border-radius: 13px;
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2);
}
<button className="bg-[#2563eb] rounded-[7px]">Save</button>`;

export function LintModal({ isOpen, state, onClose, onNotify }: LintModalProps) {
  const [code, setCode] = useState(SAMPLE_DRIFT);
  const issues = useMemo(() => lintSnippet(code, state), [code, state]);
  const modalRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(isOpen, modalRef);

  if (!isOpen) return null;

  const handleCopyPrompt = async () => {
    const prompt = buildLintFixPrompt(issues, state);
    const ok = await copyToClipboard(prompt);
    onNotify(ok ? 'Copied AI fix prompt to clipboard' : 'Clipboard unavailable', ok ? 'success' : 'warning');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lint-modal-title" onClick={onClose}>
      <div ref={modalRef} className="studio-modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="lint-modal-title" className="modal-title">Token Drift Linter</h2>
          <button type="button" className="studio-icon-btn" onClick={onClose} aria-label="Close drift linter">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-hint">
            Paste CSS, TSX, JSX, or HTML to catch hardcoded hex colors, arbitrary Tailwind values, off-scale radii, blurred shadows, and missing dark-mode parity against <strong>{state.name}</strong>.
          </p>
          <textarea
            className="modal-textarea"
            rows={7}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="Paste code to lint for token drift"
          />

          <div className="lint-summary">
            {issues.length === 0 ? (
              <span className="lint-ok"><CheckCircle2 size={14} aria-hidden="true" /> Zero drift issues found.</span>
            ) : (
              <span className="lint-count">
                <AlertTriangle size={14} aria-hidden="true" /> {issues.length} issue{issues.length === 1 ? '' : 's'} detected
              </span>
            )}
          </div>

          {issues.length > 0 && (
            <ul className="lint-list">
              {issues.slice(0, 200).map((issue, idx) => (
                <li key={idx} className={`lint-item sev-${issue.severity}`}>
                  {issue.severity === 'error' ? <AlertCircle size={13} aria-hidden="true" /> : <AlertTriangle size={13} aria-hidden="true" />}
                  <div className="lint-item-body">
                    <div className="lint-item-head">
                      <span className="lint-line">L{issue.line}</span>
                      <code className="lint-rule">{issue.rule}</code>
                      <code>{issue.match}</code>
                    </div>
                    <span className="lint-suggestion">{issue.suggestion}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="studio-btn studio-btn-secondary" onClick={onClose}>Close</button>
          <button type="button" className="studio-btn studio-btn-primary" disabled={issues.length === 0} onClick={handleCopyPrompt}>
            <Copy size={14} aria-hidden="true" />
            <span>Copy Fix Prompt for AI Agent</span>
          </button>
        </div>
      </div>
    </div>
  );
}
