import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';

export interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  run: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  commands: readonly CommandItem[];
  onClose: () => void;
}

export function CommandPalette({ isOpen, commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const paletteRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(isOpen, paletteRef, false);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIdx(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.hint?.toLowerCase().includes(q) ?? false),
    );
  }, [commands, query]);

  if (!isOpen) return null;

  const execute = (item: CommandItem | undefined) => {
    if (!item) return;
    item.run();
    onClose();
  };

  return (
    <div className="modal-backdrop cmd-backdrop" role="dialog" aria-modal="true" aria-label="Command palette" onClick={onClose}>
      <div ref={paletteRef} className="cmd-palette" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-search-row">
          <Search size={15} aria-hidden="true" className="cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIdx(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => filtered.length === 0 ? 0 : Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(filtered[activeIdx]);
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
            placeholder="Jump to preset, scene, archetype, or action…"
            aria-label="Search commands"
          />
        </div>
        <div className="cmd-list" role="listbox">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={idx === activeIdx}
              className={`cmd-item ${idx === activeIdx ? 'is-active' : ''}`}
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => execute(item)}
            >
              <span className="cmd-group">{item.group}</span>
              <span className="cmd-label">{item.label}</span>
              {item.hint && <span className="cmd-hint">{item.hint}</span>}
            </button>
          ))}
          {filtered.length === 0 && <div className="cmd-empty">No matching commands.</div>}
        </div>
      </div>
    </div>
  );
}
