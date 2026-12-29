import { formatRatio, type ContrastResult } from '../lib/color';

interface ContrastBadgeProps {
  result: ContrastResult;
  compact?: boolean;
}

export function ContrastBadge({ result, compact = false }: ContrastBadgeProps) {
  const toneClass =
    result.level === 'AAA'
      ? 'badge-aaa'
      : result.level === 'AA'
        ? 'badge-aa'
        : result.level === 'AA Large'
          ? 'badge-aa-large'
          : 'badge-fail';

  return (
    <span
      className={`contrast-badge ${toneClass}`}
      title={`WCAG contrast ratio ${formatRatio(result.ratio)} (${result.level})`}
    >
      {compact ? result.level : `${formatRatio(result.ratio)} ${result.level}`}
    </span>
  );
}
