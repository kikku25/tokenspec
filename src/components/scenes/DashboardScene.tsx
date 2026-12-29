import { useEffect, useMemo, useRef, useState } from 'react';
import { useModalFocus } from '../../hooks/useModalFocus';
import {
  LayoutDashboard,
  Layers,
  ShieldCheck,
  FileCode2,
  Settings,
  Search,
  Plus,
  ChevronRight,
  ArrowUpDown,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
} from 'lucide-react';
import type { DesignSystemState } from '../../types/tokens';
import { auditPalette, formatRatio } from '../../lib/color';
import { sanitizeSystemName } from '../../lib/sanitize';

interface DashboardSceneProps {
  state: DesignSystemState;
}

interface TokenAuditRow {
  id: string;
  token: string;
  category: 'Color' | 'Type' | 'Shape' | 'Motion';
  owner: string;
  coverage: number;
  status: 'Verified' | 'Review' | 'Draft';
  tone: 'success' | 'warning' | 'accent';
}

const ROWS: readonly TokenAuditRow[] = [
  { id: '1', token: '--color-primary', category: 'Color', owner: 'Core UI', coverage: 100, status: 'Verified', tone: 'success' },
  { id: '2', token: '--color-surface-alt', category: 'Color', owner: 'Forms', coverage: 96, status: 'Verified', tone: 'success' },
  { id: '3', token: '--color-warning', category: 'Color', owner: 'Alerts', coverage: 84, status: 'Review', tone: 'warning' },
  { id: '4', token: '--radius-md', category: 'Shape', owner: 'Controls', coverage: 99, status: 'Verified', tone: 'success' },
  { id: '5', token: '--font-display', category: 'Type', owner: 'Marketing', coverage: 92, status: 'Verified', tone: 'success' },
  { id: '6', token: '--duration-base', category: 'Motion', owner: 'Drawers', coverage: 68, status: 'Draft', tone: 'accent' },
];

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'tokens', label: 'Tokens', Icon: Layers },
  { id: 'checks', label: 'Contrast', Icon: ShieldCheck },
  { id: 'spec', label: 'DESIGN.md', Icon: FileCode2 },
  { id: 'settings', label: 'Settings', Icon: Settings },
] as const;

export function DashboardScene({ state }: DashboardSceneProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav] = useState<string>('overview');
  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Verified' | 'Review' | 'Draft'>('all');
  const modalRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(modalOpen, modalRef);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [modalOpen]);

  const audit = auditPalette(state.palettes[state.mode], state.mode);
  const passing = audit.filter((c) => c.result.ratio >= c.minRatio).length;
  const minRatio = Math.min(...audit.map((c) => c.result.ratio));

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ROWS.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return row.token.toLowerCase().includes(q) || row.category.toLowerCase().includes(q) || row.owner.toLowerCase().includes(q);
    }).sort((a, b) => (sortAsc ? a.coverage - b.coverage : b.coverage - a.coverage));
  }, [query, sortAsc, statusFilter]);

  return (
    <div className={`dash-shell ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`} data-tok-role="bg">
      <nav className="dash-sidebar" aria-label="Sample app navigation" data-tok-role="surface">
        <div className="dash-brand">
          <span className="dash-brand-dot" data-tok-role="primary" aria-hidden="true" />
          {sidebarOpen && <span className="dash-brand-name">{sanitizeSystemName(state.name)}</span>}
        </div>
        <div className="dash-nav-list">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`dash-nav-btn ${activeNav === id ? 'is-active' : ''}`}
              aria-current={activeNav === id ? 'page' : undefined}
              onClick={() => setActiveNav(id)}
              title={label}
            >
              <Icon size={15} aria-hidden="true" />
              {sidebarOpen && <span>{label}</span>}
            </button>
          ))}
        </div>
        <div className="dash-sidebar-foot">
          <button
            type="button"
            className="dash-nav-btn"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? 'Collapse sample sidebar' : 'Expand sample sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose size={15} aria-hidden="true" /> : <PanelLeftOpen size={15} aria-hidden="true" />}
            {sidebarOpen && <span>Collapse</span>}
          </button>
        </div>
      </nav>

      <div className="dash-main">
        <div className="dash-topbar" data-tok-role="surface">
          <div className="dash-breadcrumbs">
            <span className="sc-muted">Workspace</span>
            <ChevronRight size={13} aria-hidden="true" className="sc-muted" />
            <strong>{NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Overview'}</strong>
          </div>
          <div className="dash-topbar-right">
            <div className="dash-search">
              <Search size={13} aria-hidden="true" className="sc-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter tokens…"
                aria-label="Filter sample tokens table"
              />
            </div>
            <button type="button" className="sc-btn sc-btn-primary" onClick={() => setModalOpen(true)} data-tok-role="primary">
              <Plus size={14} aria-hidden="true" />
              <span>Publish</span>
            </button>
          </div>
        </div>

        <div className="dash-content">
          <div className="dash-kpi-strip">
            <div className="sc-card dash-kpi-card" data-tok-role="surface">
              <span className="sc-small sc-muted">Contrast Gate</span>
              <span className="sc-kpi-value">{passing}/{audit.length}</span>
              <span className={`sc-pill ${passing === audit.length ? 'sc-pill-success' : 'sc-pill-warning'}`}>
                Min {formatRatio(minRatio)}
              </span>
            </div>
            <div className="sc-card dash-kpi-card" data-tok-role="surface">
              <span className="sc-small sc-muted">Semantic Tokens</span>
              <span className="sc-kpi-value">12</span>
              <span className="sc-pill sc-pill-accent">+8 derived states</span>
            </div>
            <div className="sc-card dash-kpi-card" data-tok-role="surface">
              <span className="sc-small sc-muted">Radius Scale</span>
              <span className="sc-kpi-value">{state.shape.radius.md}px</span>
              <span className="sc-pill sc-pill-neutral">{state.shape.borderStyle}</span>
            </div>
          </div>

          <div className="sc-card dash-table-card" data-tok-role="surface">
            <div className="dash-table-head">
              <div>
                <h2 className="sc-h3">Token Coverage Matrix</h2>
                <p className="sc-small sc-muted">Live interactive table using your surface, border, and status tokens.</p>
              </div>
              <div className="sc-segment" role="group" aria-label="Status filter">
                {(['all', 'Verified', 'Review', 'Draft'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={statusFilter === status}
                    className={statusFilter === status ? 'is-active' : ''}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status === 'all' ? 'All' : status}
                  </button>
                ))}
              </div>
            </div>

            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Group</th>
                    <th>Owner</th>
                    <th aria-sort={sortAsc ? 'ascending' : 'descending'}>
                      <button type="button" className="dash-sort-btn" onClick={() => setSortAsc((s) => !s)}>
                        <span>Coverage</span>
                        <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td><code className="sc-code">{row.token}</code></td>
                      <td className="sc-muted">{row.category}</td>
                      <td>{row.owner}</td>
                      <td className="dash-num">{row.coverage}%</td>
                      <td><span className={`sc-pill sc-pill-${row.tone}`}>{row.status}</span></td>
                    </tr>
                  ))}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="dash-empty sc-muted">No matching tokens for “{query}”.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="dash-table-foot sc-small sc-muted">
              <span>Showing {filteredRows.length} of {ROWS.length} tokens</span>
              <span>Page 1 / 1</span>
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`dash-modal-title-${state.mode}`}
          onClick={() => setModalOpen(false)}
        >
          <div ref={modalRef} className="dash-modal sc-card" data-tok-role="surface" onClick={(e) => e.stopPropagation()}>
            <div className="sc-card-top">
              <h3 id={`dash-modal-title-${state.mode}`} className="sc-h3">Publish Token Release?</h3>
              <button
                type="button"
                className="sc-icon-toggle"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <p className="sc-small sc-muted">
              Confirming writes updated CSS variables and <code className="sc-code">DESIGN.md</code> rules for coding agents.
            </p>
            {passing < audit.length && (
              <div className="sc-alert sc-alert-warning" role="note">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>{audit.length - passing} contrast check(s) are currently below target.</span>
              </div>
            )}
            <div className="sc-btn-row dash-modal-actions">
              <button type="button" className="sc-btn sc-btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="sc-btn sc-btn-primary" onClick={() => setModalOpen(false)}>
                Confirm Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
