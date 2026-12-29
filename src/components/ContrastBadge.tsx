import { formatApca, formatRatio, type ContrastResult } from '../lib/color';

interface ContrastBadgeProps {
  result: ContrastResult;
  compact?: boolean;
  showApca?: boolean;
}

export function ContrastBadge({ result, compact = false, showApca = false }: ContrastBadgeProps) {
  const toneClass =
    result.level === 'AAA'
      ? 'badge-aaa'
      : result.level === 'AA'
        ? 'badge-aa'
        : result.level === 'AA Large'
          ? 'badge-aa-large'
          : 'badge-fail';

  const apcaStr = formatApca(result.apcaLc);

  return (
    <span
      className={`contrast-badge ${toneClass}`}
      title={`WCAG ${formatRatio(result.ratio)} (${result.level}) · APCA ${apcaStr}`}
    >
      {compact
        ? result.level
        : showApca
          ? `${apcaStr} · ${result.level}`
          : `${formatRatio(result.ratio)} ${result.level}`}
    </span>
  );
}
