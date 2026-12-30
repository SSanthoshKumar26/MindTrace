export const CHART_COLORS = {
  signal: '#C47891',
  signalMuted: '#A25E75',
  cyan: '#B69AC3',
  success: '#779984',
  warning: '#BC9A6F',
  error: '#B96B77',
  grid: 'rgba(27, 26, 23, 0.08)',
  gridLight: 'rgba(27, 26, 23, 0.08)',
  axis: '#948897',
};

export const axisTickProps = {
  fill: '#948897',
  fontSize: 11,
  fontFamily: '"Nunito Sans", sans-serif',
};

export function ConsoleTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-line rounded-xl px-3.5 py-2.5 shadow-float text-ink">
      {label && (
        <div className="text-[11px] font-semibold text-ink-secondary mb-1.5 pb-1 border-b border-line">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4 text-[12px]">
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color || entry.stroke }} />
              {entry.name}
            </span>
            <span className="font-mono text-[11px] text-ink tabular-nums font-semibold">
              {entry.value}
              {suffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
