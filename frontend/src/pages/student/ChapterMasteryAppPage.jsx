import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader, ConsolePanel, Badge, ProgressBar } from '@/components/ui/Primitives';
import { MasteryHeatmap } from '@/components/analytics/MasteryHeatmap';
import { DataTable } from '@/components/ui/DataTable';
import { SUBJECTS, SUBJECT_MAP, getMasteryBand } from '@/constants/taxonomy';
import { formatShortDate } from '@/utils/helpers';

export function ChapterMasteryAppPage() {
  const navigate = useNavigate();
  const chapters = useAppStore((s) => s.chapters);
  const [subject, setSubject] = useState('ALL');
  const [bandFilter, setBandFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return chapters.filter((c) => {
      if (subject !== 'ALL' && c.subjectId !== subject) return false;
      if (bandFilter !== 'ALL' && getMasteryBand(c.mastery).id !== bandFilter) return false;
      return true;
    });
  }, [chapters, subject, bandFilter]);

  const counts = {
    critical: chapters.filter((c) => c.mastery < 50).length,
    developing: chapters.filter((c) => c.mastery >= 50 && c.mastery < 75).length,
    stable: chapters.filter((c) => c.mastery >= 75).length,
  };

  const columns = [
    { key: 'id', label: 'Code', sortable: true, render: (c) => <span className="font-mono text-xs text-signal">{c.id}</span> },
    {
      key: 'name',
      label: 'Chapter',
      sortable: true,
      render: (c) => (
        <div>
          <div className="font-medium text-ink">{c.name}</div>
          <div className="font-mono text-[10px] text-ink-muted">{SUBJECT_MAP[c.subjectId]?.name} · Class {c.classLevel}</div>
        </div>
      ),
    },
    {
      key: 'mastery',
      label: 'Mastery',
      sortable: true,
      render: (c) => {
        const b = getMasteryBand(c.mastery);
        return (
          <div className="w-28">
            <div className="flex justify-between font-mono text-[11px] mb-1">
              <span style={{ color: b.color }}>{c.mastery}%</span>
              <span className="text-ink-muted text-[9px] uppercase">{b.label}</span>
            </div>
            <ProgressBar value={c.mastery} color={b.color} height={4} />
          </div>
        );
      },
    },
    { key: 'accuracy', label: 'Accuracy', sortable: true, render: (c) => <span className="font-mono text-xs">{c.accuracy}%</span> },
    { key: 'errorRecurrence', label: 'Recurrence', sortable: true, render: (c) => <span className="font-mono text-xs text-status-error">{c.errorRecurrence}%</span> },
    { key: 'revisionStability', label: 'Stability', sortable: true, render: (c) => <span className="font-mono text-xs text-cyan-intel">{c.revisionStability}%</span> },
    {
      key: 'unresolvedMistakes',
      label: 'Open Errors',
      sortable: true,
      render: (c) => <Badge tone={c.unresolvedMistakes >= 2 ? 'error' : c.unresolvedMistakes === 1 ? 'warning' : 'success'}>{c.unresolvedMistakes}</Badge>,
    },
    { key: 'lastReviewed', label: 'Last Reviewed', sortable: true, render: (c) => <span className="font-mono text-[11px] text-ink-muted">{formatShortDate(c.lastReviewed)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MASTERY / SYLLABUS"
        title="Chapter Mastery"
        description="Complete syllabus heatmap and sortable metrics table covering accuracy, error recurrence, revision stability, and unresolved mistakes."
        badge={
          <div className="flex gap-1.5">
            <Badge tone="error">{counts.critical} Critical</Badge>
            <Badge tone="warning">{counts.developing} Developing</Badge>
            <Badge tone="success">{counts.stable} Stable</Badge>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[{ id: 'ALL', name: 'All Subjects' }, ...SUBJECTS.slice(0, 3)].map((s) => (
            <button
              key={s.id}
              onClick={() => setSubject(s.id)}
              className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] border ${subject === s.id ? 'bg-signal text-navy-950 border-signal font-semibold' : 'bg-surface border-line text-ink-secondary hover:border-line-strong'}`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', l: 'All Bands' },
            { id: 'critical', l: 'Critical (<50%)' },
            { id: 'developing', l: 'Developing' },
            { id: 'stable', l: 'Stable (75%+)' },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => setBandFilter(b.id)}
              className={`px-2.5 py-1 font-mono text-[10px] uppercase border ${bandFilter === b.id ? 'border-cyan-intel text-cyan-intel bg-cyan-intel/10' : 'border-line text-ink-muted bg-surface'}`}
            >
              {b.l}
            </button>
          ))}
        </div>
      </div>

      <ConsolePanel code="HEATMAP" title="Interactive Chapter Matrix">
        <MasteryHeatmap chapters={filtered} onSelect={(ch) => navigate(`/app/mastery/${ch.id}`)} />
      </ConsolePanel>

      <ConsolePanel code="SYLLABUS" title="Syllabus Hierarchy Metrics" noPadding>
        <DataTable columns={columns} data={filtered} onRowClick={(ch) => navigate(`/app/mastery/${ch.id}`)} initialSort={{ key: 'mastery', dir: 'asc' }} />
      </ConsolePanel>
    </div>
  );
}
