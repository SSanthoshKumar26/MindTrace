import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { useAppStore, computeReadinessMetrics } from '@/store/useAppStore';
import { studentApi } from '@/services/roleApi';
import { PageHeader, ConsolePanel, MetricTile, Badge, ProgressBar } from '@/components/ui/Primitives';
import { KnowledgeGraphCanvas } from '@/components/analytics/KnowledgeGraphCanvas';
import { ConsoleTooltip, axisTickProps } from '@/components/analytics/ChartTheme';
import { MISTAKE_CATEGORIES, SUBJECT_MAP } from '@/constants/taxonomy';
import { daysUntil, formatFullDate } from '@/utils/helpers';

export function MistakeDnaAppPage() {
  const mistakes = useAppStore((s) => s.mistakes);

  const distribution = useMemo(
    () =>
      MISTAKE_CATEGORIES.map((c) => {
        const items = mistakes.filter((m) => m.category === c.id);
        return {
          ...c,
          count: items.length,
          open: items.filter((m) => m.status !== 'RESOLVED').length,
          high: items.filter((m) => m.severity === 'HIGH').length,
        };
      }).sort((a, b) => b.count - a.count),
    [mistakes]
  );

  const top = distribution[0];
  const crossChapterClusters = useMemo(() => {
    const byCat = {};
    mistakes.forEach((m) => {
      if (!byCat[m.category]) byCat[m.category] = new Set();
      byCat[m.category].add(m.chapterId);
    });
    return MISTAKE_CATEGORIES.map((c) => ({
      ...c,
      chaptersCount: byCat[c.id]?.size || 0,
      chapters: Array.from(byCat[c.id] || []),
    }));
  }, [mistakes]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="INTELLIGENCE / MISTAKE DNA"
        badge={<Badge tone="cyan" dot>PERSONAL RECORDS</Badge>}
        title="Mistake DNA"
        description="Error pattern distribution, cross-chapter clusters, test-to-test shifts, and recommended corrective protocols."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricTile label="Dominant Pattern" value={top?.short || '—'} delta={`${top?.count || 0} records`} deltaTone="signal" />
        <MetricTile label="High-Impact Errors" value={mistakes.filter((m) => m.severity === 'HIGH').length} delta="across syllabus" deltaTone="error" />
        <MetricTile label="Open Clusters" value={mistakes.filter((m) => m.status !== 'RESOLVED').length} delta="active in queue" deltaTone="warning" />
        <MetricTile label="Patterns Recorded" value={distribution.filter((item) => item.count > 0).length} delta="from your mistake history" deltaTone="success" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <ConsolePanel code="DIST" title="Error Pattern Distribution" className="xl:col-span-5">
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} layout="vertical" margin={{ left: 10, right: 16, top: 4, bottom: 0 }}>
                <CartesianGrid stroke="rgba(48,63,51,0.4)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={axisTickProps} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="short" tick={axisTickProps} width={78} axisLine={false} tickLine={false} />
                <Tooltip content={<ConsoleTooltip />} />
                <Bar dataKey="count" name="Records" barSize={16}>
                  {distribution.map((d) => (
                    <Cell key={d.id} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ConsolePanel>

        <ConsolePanel code="CHAPTERS" title="Mistakes by Chapter" className="xl:col-span-7">
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.entries(mistakes.reduce((counts, item) => { const label = `${item.subject} · ${item.topic}`; counts[label] = (counts[label] || 0) + 1; return counts; }, {})).map(([chapter, count]) => ({ chapter, count }))} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(48,63,51,0.4)" vertical={false} />
                <XAxis dataKey="chapter" tick={axisTickProps} axisLine={false} tickLine={false} />
                <YAxis tick={axisTickProps} axisLine={false} tickLine={false} />
                <Tooltip content={<ConsoleTooltip />} />
                <Bar dataKey="count" name="Mistakes" fill="#C47891" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ConsolePanel>
      </div>

      <ConsolePanel code="CLUSTERS" title="Cross-Chapter Recurrence & Corrective Protocols" noPadding>
        <div className="divide-y divide-line">
          {crossChapterClusters.map((c) => (
            <div key={c.id} className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-3 flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 mt-1 shrink-0" style={{ backgroundColor: c.color }} />
                <div>
                  <div className="text-sm font-semibold text-ink">{c.label}</div>
                  <div className="font-mono text-[10px] text-ink-muted">{c.code} · {c.chaptersCount} chapter(s)</div>
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-wrap gap-1.5">
                {c.chapters.length ? c.chapters.map((chId) => <Badge key={chId} tone="neutral">{chId}</Badge>) : <span className="font-mono text-[10px] text-ink-muted">None logged</span>}
              </div>
              <div className="lg:col-span-5 text-xs text-ink-secondary leading-relaxed">
                <span className="label-tech text-cyan-intel mr-2">Strategy:</span>
                {c.strategy}
              </div>
            </div>
          ))}
        </div>
      </ConsolePanel>

      <ConsolePanel tick code="OBS" title="Pattern guidance" action={<Sparkles className="w-3.5 h-3.5 text-signal" />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px] text-ink-secondary leading-relaxed">
          <div className="border-l-2 border-signal pl-3.5">
            <strong className="text-ink">Start with your most common pattern:</strong> {top?.label || 'Log a mistake to get a personal pattern'}{top ? ` appears ${top.count} time${top.count === 1 ? '' : 's'} in your saved records.` : '.'}
          </div>
          <div className="border-l-2 border-cyan-intel pl-3.5">
            <strong className="text-ink">Review across chapters:</strong> Repeated categories in multiple chapters can point to a study habit worth addressing. This view summarizes saved mistakes and does not estimate exam marks.
          </div>
        </div>
      </ConsolePanel>
    </div>
  );
}

export function KnowledgeGraphAppPage() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.authUser);
  const query = useQuery({ queryKey: ['student-knowledge-graph', user?.id], queryFn: () => studentApi.workspace(user), enabled: Boolean(user?.id) });
  const chapters = query.data?.chapters || [];
  const mistakes = query.data?.mistakes || [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="INTELLIGENCE / GRAPH"
        title="Concept Knowledge Graph"
        description="Syllabus chapters arranged by subject, with mastery and saved mistakes from your learning records."
      />
      {query.isLoading ? <ConsolePanel code="SYLLABUS" title="Loading your syllabus"><p className="text-sm text-ink-muted">Loading chapters and mastery from your account…</p></ConsolePanel> : query.isError ? <ConsolePanel code="SYLLABUS-ERROR" title="Could not load your syllabus"><p role="alert" className="text-sm text-status-error">{query.error.message}</p></ConsolePanel> : <KnowledgeGraphCanvas
        chapters={chapters}
        mistakes={mistakes}
        height={560}
        onOpenChapter={(id) => navigate(`/app/mastery/${id}`)}
      />}
    </div>
  );
}

export function ReadinessForecastPage() {
  const chapters = useAppStore((s) => s.chapters);
  const mistakes = useAppStore((s) => s.mistakes);
  const exams = useAppStore((s) => s.exams);
  const readiness = computeReadinessMetrics(chapters, mistakes);
  const nextExam = [...exams].filter((e) => e.status === 'UPCOMING').sort((a, b) => a.date.localeCompare(b.date))[0];
  const criticalChapters = chapters.filter((c) => c.mastery < 50);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="INTELLIGENCE / FORECAST"
        badge={<Badge tone="warning" dot>ESTIMATE FROM YOUR RECORDS</Badge>}
        title="Readiness Forecast"
        description="A local readiness estimate calculated from your chapter mastery and unresolved mistakes."
      />

      <div className="border border-status-warning/40 bg-status-warning/10 px-4 py-2.5 flex items-center gap-2.5 text-xs text-status-warning">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>This estimate uses your saved records and is not a guaranteed exam score.</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricTile label="Point Estimate" value={`${readiness.overall}%`} delta={`${readiness.confidenceLow}% – ${readiness.confidenceHigh}% range`} deltaTone="cyan" />
        <MetricTile label="Next Exam" value={nextExam ? `D−${Math.max(0, daysUntil(nextExam.date))}` : '—'} delta={nextExam ? formatFullDate(nextExam.date) : 'None'} deltaTone="signal" />
        <MetricTile label="Critical Risk Chapters" value={criticalChapters.length} delta="below 50% mastery" deltaTone="error" />
        <MetricTile label="Unresolved High Errors" value={readiness.unresolvedHigh} delta="drag factor applied" deltaTone="warning" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <ConsolePanel code="CHAPTERS" title="Current chapter signals" className="xl:col-span-8">
          <div className="space-y-3">
            {chapters.length ? chapters.map((chapter) => <div key={chapter.id} className="flex items-center justify-between gap-3 border-b border-line pb-2 text-xs"><span className="truncate text-ink">{chapter.subject} · {chapter.name}</span><span className="font-mono text-ink-secondary">{chapter.mastery}% mastery</span></div>) : <p className="text-sm text-ink-muted">No syllabus chapters are available for this profile yet.</p>}
          </div>
        </ConsolePanel>

        <ConsolePanel code="FACTORS" title="Subject Contribution & Risk" className="xl:col-span-4">
          <div className="space-y-4">
            {['PHY', 'CHM', 'MTH'].map((id) => {
              const score = readiness.subjectScores[id] || 0;
              return (
                <div key={id} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-ink">{SUBJECT_MAP[id].name}</span>
                    <span className="font-mono text-ink tabular-nums">{score}%</span>
                  </div>
                  <ProgressBar value={score} color={SUBJECT_MAP[id].color} height={5} />
                </div>
              );
            })}
            <div className="pt-4 border-t border-line space-y-2">
              <div className="label-tech text-signal">Highest Improvement Potential</div>
              {criticalChapters.map((c) => (
                <div key={c.id} className="flex justify-between text-xs py-1 border-b border-line/60">
                  <span className="text-ink truncate">{c.name}</span>
                  <span className="font-mono text-status-error">{c.mastery}%</span>
                </div>
              ))}
            </div>
          </div>
        </ConsolePanel>
      </div>
    </div>
  );
}
