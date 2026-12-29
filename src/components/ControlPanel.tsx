import { type KeyboardEvent, useRef } from 'react';
import { Palette, Square, Type } from 'lucide-react';
import type {
  ColorRoleKey,
  DesignSystemState,
  RadiusConfig,
  ShapeConfig,
  ThemeMode,
  TypographyConfig,
} from '../types/tokens';
import { PaletteTab } from './PaletteTab';
import { ShapeTab } from './ShapeTab';
import { TypographyTab } from './TypographyTab';

export type InspectorTabId = 'palette' | 'shape' | 'typography';

interface ControlPanelProps {
  activeTab: InspectorTabId;
  onTabChange: (tab: InspectorTabId) => void;
  state: DesignSystemState;
  lockedRoles: Partial<Record<ColorRoleKey, boolean>>;
  onApplyPreset: (presetId: string) => void;
  onApplyArchetype: (archetypeId: string) => void;
  onToggleLockRole: (role: ColorRoleKey) => void;
  onHighlightRole: (role: string | null) => void;
  onSetColor: (role: ColorRoleKey, hex: string, targetMode?: ThemeMode, coalesce?: boolean) => void;
  onFixPair: (fgKey: ColorRoleKey, bgKey: ColorRoleKey, minRatio: number) => void;
  onFixAll: () => void;
  onSyncAccents: () => void;
  onRandomize: () => void;
  onSetRadius: (partial: Partial<RadiusConfig>, coalesceKey?: string) => void;
  onSetShape: (partial: Partial<Omit<ShapeConfig, 'radius'>>, coalesceKey?: string) => void;
  onSetTypography: (partial: Partial<TypographyConfig>, coalesceKey?: string) => void;
}

const TABS: ReadonlyArray<{ id: InspectorTabId; label: string; Icon: typeof Palette }> = [
  { id: 'palette', label: 'Palette', Icon: Palette },
  { id: 'shape', label: 'Shape', Icon: Square },
  { id: 'typography', label: 'Type', Icon: Type },
];

export function ControlPanel(props: ControlPanelProps) {
  const { activeTab, onTabChange, state } = props;
  const tabRefs = useRef<Partial<Record<InspectorTabId, HTMLButtonElement | null>>>({});

  const moveFocusTo = (nextId: InspectorTabId) => {
    onTabChange(nextId);
    tabRefs.current[nextId]?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = TABS.findIndex((t) => t.id === activeTab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveFocusTo(TABS[(idx + 1) % TABS.length]!.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveFocusTo(TABS[(idx - 1 + TABS.length) % TABS.length]!.id);
    } else if (e.key === 'Home') {
      e.preventDefault();
      moveFocusTo(TABS[0]!.id);
    } else if (e.key === 'End') {
      e.preventDefault();
      moveFocusTo(TABS[TABS.length - 1]!.id);
    }
  };

  return (
    <aside className="studio-inspector" aria-label="Token controls">
      <h2 className="sr-only">Design Token Controls</h2>
      <div
        className="inspector-tabs"
        role="tablist"
        aria-label="Control categories"
        onKeyDown={handleKeyDown}
      >
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`inspector-tab-${id}`}
              aria-selected={active}
              aria-controls={active ? `inspector-panel-${id}` : undefined}
              tabIndex={active ? 0 : -1}
              className={`inspector-tab ${active ? 'is-active' : ''}`}
              onClick={() => onTabChange(id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div
        className="inspector-scroll"
        role="tabpanel"
        id={`inspector-panel-${activeTab}`}
        aria-labelledby={`inspector-tab-${activeTab}`}
      >
        {activeTab === 'palette' && (
          <PaletteTab
            mode={state.mode}
            activePresetId={state.activePresetId}
            palettes={state.palettes}
            lockedRoles={props.lockedRoles}
            onApplyPreset={props.onApplyPreset}
            onApplyArchetype={props.onApplyArchetype}
            onToggleLockRole={props.onToggleLockRole}
            onHighlightRole={props.onHighlightRole}
            onSetColor={props.onSetColor}
            onFixPair={props.onFixPair}
            onFixAll={props.onFixAll}
            onSyncAccents={props.onSyncAccents}
            onRandomize={props.onRandomize}
          />
        )}
        {activeTab === 'shape' && (
          <ShapeTab
            shape={state.shape}
            onSetRadius={props.onSetRadius}
            onSetShape={props.onSetShape}
          />
        )}
        {activeTab === 'typography' && (
          <TypographyTab
            state={state}
            onSetTypography={props.onSetTypography}
          />
        )}
      </div>
    </aside>
  );
}
