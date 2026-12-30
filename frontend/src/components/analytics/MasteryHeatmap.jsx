import { useState } from 'react';
import { cn } from '@/utils/helpers';
import { getMasteryBand, SUBJECT_MAP } from '@/constants/taxonomy';

export function MasteryHeatmap({ chapters = [], onSelect, compact = false }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'grid gap-2.5',
          compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        )}
      >
        {chapters.map((ch) => {
          const band = getMasteryBand(ch.mastery);
          const subj = SUBJECT_MAP[ch.subjectId];
          const isCritical = band.id === 'critical';
          const isDeveloping = band.id === 'developing';
          const pillColor = isCritical ? '#B96B77' : isDeveloping ? '#BC9A6F' : '#779984';
          const softBg = isCritical ? 'rgba(184,64,58,0.08)' : isDeveloping ? 'rgba(184,120,28,0.09)' : 'rgba(46,110,78,0.09)';

          return (
            <button
              key={ch.id}
              type="button"
              onClick={onSelect ? () => onSelect(ch) : undefined}
              onMouseEnter={() => setHovered(ch)}
              onMouseLeave={() => setHovered(null)}
              className="text-left rounded-xl p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-soft border border-line/70 hover:border-signal/60"
              style={{ backgroundColor: softBg }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono text-[10px] text-ink-muted">{compact ? ch.id : ch.id}</span>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: subj?.color || pillColor }} />
              </div>
              <div className={cn('font-semibold text-ink truncate mt-1.5', compact ? 'text-[12.5px]' : 'text-[13.5px]')}>
                {compact ? ch.shortName : ch.name}
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <span className="font-serif text-[22px] leading-none font-medium tabular-nums" style={{ color: pillColor }}>
                  {ch.mastery}%
                </span>
                {!compact && (
                  <span className="text-[11px] text-ink-muted">{ch.unresolvedMistakes} open</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-line/70 text-[11.5px] text-ink-muted">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-status-error/70" /> Needs work (&lt;50%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-status-warning/75" /> Developing (50–74%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-status-success/75" /> Stable (75%+)
          </span>
        </div>
        <div className="truncate font-medium text-ink-secondary">
          {hovered ? `${hovered.name} · Retention ${hovered.retention}% · Recurrence ${hovered.errorRecurrence}%` : 'Hover any chapter to inspect metrics'}
        </div>
      </div>
    </div>
  );
}
