import { useRef, useState } from 'react';
import { X, Upload, Image as ImageIcon, FileCode2, Sparkles } from 'lucide-react';
import type { DesignSystemState } from '../types/tokens';
import { generatePaletteFromSeed, normalizeHex } from '../lib/color';
import { autoImportTokens } from '../lib/importers';
import { extractPaletteFromImageFile, type ExtractedSwatch } from '../lib/importers/imagePalette';
import { useModalFocus } from '../hooks/useModalFocus';

interface ImportModalProps {
  isOpen: boolean;
  state: DesignSystemState;
  onClose: () => void;
  onApplyState: (next: DesignSystemState, label: string) => void;
}

type ImportTab = 'code' | 'seed' | 'image';

export function ImportModal({ isOpen, state, onClose, onApplyState }: ImportModalProps) {
  const [tab, setTab] = useState<ImportTab>('code');
  const [rawText, setRawText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [primarySeed, setPrimarySeed] = useState('#2563eb');
  const [accentSeed, setAccentSeed] = useState('');
  const [swatches, setSwatches] = useState<ExtractedSwatch[]>([]);
  const [selectedPrimary, setSelectedPrimary] = useState<string | null>(null);
  const [selectedAccent, setSelectedAccent] = useState<string | null>(null);
  const [pickTarget, setPickTarget] = useState<'primary' | 'accent'>('primary');
  const modalRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(isOpen, modalRef);

  if (!isOpen) return null;

  const handleImportCode = () => {
    const result = autoImportTokens(rawText, state);
    if (result.matched.length === 0) {
      setFeedback(result.warnings.join(' ') || 'No tokens recognized.');
      return;
    }
    onApplyState(result.state, `Imported ${result.matched.length} token(s) from ${result.source}`);
    setFeedback(null);
    setRawText('');
    onClose();
  };

  const handleSeedGenerate = () => {
    const p = normalizeHex(primarySeed);
    if (!p) {
      setFeedback('Enter a valid primary hex (e.g. #2563eb).');
      return;
    }
    const a = accentSeed.trim() ? normalizeHex(accentSeed) : undefined;
    if (accentSeed.trim() && !a) {
      setFeedback('Enter a valid accent hex or leave blank.');
      return;
    }
    const palettes = generatePaletteFromSeed(p, a ?? undefined);
    onApplyState({ ...state, activePresetId: null, palettes }, 'Generated dual-mode palette from brand hex');
    setFeedback(null);
    onClose();
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const extracted = await extractPaletteFromImageFile(file);
      setSwatches(extracted);
      setSelectedPrimary(extracted[0]?.hex ?? null);
      setSelectedAccent(extracted[1]?.hex ?? null);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to extract image palette.');
    }
  };

  const handleApplyImage = () => {
    if (!selectedPrimary) return;
    const palettes = generatePaletteFromSeed(selectedPrimary, selectedAccent ?? undefined);
    onApplyState({ ...state, activePresetId: null, palettes }, 'Applied palette extracted from image');
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="import-modal-title" onClick={onClose}>
      <div ref={modalRef} className="studio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="import-modal-title" className="modal-title">Import Tokens or Palette</h2>
          <button type="button" className="studio-icon-btn" onClick={onClose} aria-label="Close import modal">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-tabs" role="tablist" aria-label="Import method">
          <button type="button" role="tab" aria-selected={tab === 'code'} className={tab === 'code' ? 'is-active' : ''} onClick={() => { setTab('code'); setFeedback(null); }}>
            <FileCode2 size={14} aria-hidden="true" /><span>Paste Code</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'seed'} className={tab === 'seed' ? 'is-active' : ''} onClick={() => { setTab('seed'); setFeedback(null); }}>
            <Sparkles size={14} aria-hidden="true" /><span>Brand Hex</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'image'} className={tab === 'image' ? 'is-active' : ''} onClick={() => { setTab('image'); setFeedback(null); }}>
            <ImageIcon size={14} aria-hidden="true" /><span>From Image</span>
          </button>
        </div>

        <div className="modal-body">
          {tab === 'code' && (
            <>
              <p className="modal-hint">
                Auto-detects <strong>CSS variables</strong>, <strong>Tailwind v4</strong>, <strong>shadcn/ui OKLCH</strong>, <strong>W3C DTCG JSON</strong>, <strong>Tailwind 50–950 scale JSON</strong>, or <strong>DESIGN.md</strong>.
              </p>
              <textarea
                className="modal-textarea"
                rows={10}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`:root {\n  --color-primary: #2563eb;\n  --radius-md: 8px;\n}`}
                aria-label="Paste token source code"
              />
            </>
          )}

          {tab === 'seed' && (
            <div className="seed-form">
              <p className="modal-hint">
                Derive a WCAG-verified dual-mode flat palette in OKLCH space from 1–2 brand colors.
              </p>
              <div className="seed-field">
                <label htmlFor="seed-primary-hex">Primary Brand Hex</label>
                <div className="color-row-controls">
                  <label className="color-swatch-picker">
                    <input type="color" value={normalizeHex(primarySeed) ?? '#2563eb'} aria-label="Primary brand color picker" onChange={(e) => setPrimarySeed(e.target.value)} />
                    <span className="color-swatch-fill" style={{ backgroundColor: normalizeHex(primarySeed) ?? '#2563eb' }} aria-hidden="true" />
                  </label>
                  <input id="seed-primary-hex" className="color-hex-input" value={primarySeed} onChange={(e) => setPrimarySeed(e.target.value)} maxLength={7} />
                </div>
              </div>
              <div className="seed-field">
                <label htmlFor="seed-accent-hex">Optional Accent Hex</label>
                <input id="seed-accent-hex" className="color-hex-input wide" value={accentSeed} onChange={(e) => setAccentSeed(e.target.value)} maxLength={7} placeholder="auto-harmonized" />
              </div>
            </div>
          )}

          {tab === 'image' && (
            <div className="image-import-box">
              <p className="modal-hint">
                Processed 100% locally in your browser via offscreen canvas — your screenshot or logo is never uploaded.
              </p>
              <label className="image-dropzone">
                <Upload size={18} aria-hidden="true" />
                <span>Choose PNG, JPEG, WebP, or GIF (max 10 MB)</span>
                <input
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => {
                    void handleImageFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {swatches.length > 0 && (
                <>
                  <div className="sc-segment pick-target-seg" role="group" aria-label="Color role to assign">
                    <button type="button" aria-pressed={pickTarget === 'primary'} className={pickTarget === 'primary' ? 'is-active' : ''} onClick={() => setPickTarget('primary')}>
                      Assign Primary
                    </button>
                    <button type="button" aria-pressed={pickTarget === 'accent'} className={pickTarget === 'accent' ? 'is-active' : ''} onClick={() => setPickTarget('accent')}>
                      Assign Accent
                    </button>
                  </div>
                  <div className="extracted-grid">
                    {swatches.map((sw) => {
                      const isP = selectedPrimary === sw.hex;
                      const isA = selectedAccent === sw.hex;
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          aria-pressed={pickTarget === 'primary' ? isP : isA}
                          className={`extracted-swatch ${isP ? 'is-primary' : isA ? 'is-accent' : ''}`}
                          onClick={() => {
                            if (pickTarget === 'primary') setSelectedPrimary(sw.hex);
                            else setSelectedAccent(sw.hex);
                          }}
                          title={`Click to set ${pickTarget} (${sw.hex})`}
                        >
                          <span className="extracted-chip" style={{ backgroundColor: sw.hex }} aria-hidden="true" />
                          <span>{sw.hex}</span>
                          {isP && <em>Primary</em>}
                          {isA && <em>Accent</em>}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {feedback && <div className="modal-error" role="alert">{feedback}</div>}
        </div>

        <div className="modal-footer">
          <button type="button" className="studio-btn studio-btn-secondary" onClick={onClose}>Cancel</button>
          {tab === 'code' && <button type="button" className="studio-btn studio-btn-primary" onClick={handleImportCode}>Import Tokens</button>}
          {tab === 'seed' && <button type="button" className="studio-btn studio-btn-primary" onClick={handleSeedGenerate}>Generate Palette</button>}
          {tab === 'image' && <button type="button" className="studio-btn studio-btn-primary" disabled={!selectedPrimary} onClick={handleApplyImage}>Apply Palette</button>}
        </div>
      </div>
    </div>
  );
}
