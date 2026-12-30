import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader, ConsolePanel, MetricTile, Badge, Button, ProgressBar } from '@/components/ui/Primitives';
import { ConsoleTooltip, axisTickProps } from '@/components/analytics/ChartTheme';
import { getMasteryBand, SUBJECT_MAP, CATEGORY_MAP, MISTAKE_CATEGORIES } from '@/constants/taxonomy';
import { formatFullDate } from '@/utils/helpers';

export function ChapterDetailPage() {
  const { chapterId } = useParams();
  const navigate = useNavigate();
  const chapters = useAppStore((s) => s.chapters);
  const mistakes = useAppStore((s) => s.mistakes);

  const ch = chapters.find((c) => c.id === chapterId);
  if (!ch) {
    return (
      <div className="py-16 text-center space-y-4">
        <div className="font-mono text-xs text-signal">CHAPTER NOT FOUND</div>
        <h2 className="font-serif text-3xl text-ink">{chapterId} is not in syllabus registry.</h2>
        <Button variant="outline" size="sm" onClick={() => navigate('/app/mastery')}>
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Mastery
        </Button>
      </div>
    );
  }

  const band = getMasteryBand(ch.mastery);
  const chMistakes = mistakes.filter((m) => m.chapterId === ch.id);
  const trendData = ch.trend.map((v, i) => ({ point: `W${i + 1}`, mastery: v }));
  const catData = MISTAKE_CATEGORIES.map((cat) => ({
    name: cat.short,
    count: chMistakes.filter((m) => m.category === cat.id).length,
  }));
  const related = chapters.filter(
    (other) => other.id !== ch.id && (other.subjectId === ch.subjectId || ch.prerequisites.includes(other.id))
  ).slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
        <Link to="/app/mastery" className="hover:text-signal inline-flex items-center gap-1"><ArrowLeft className="w-3 h-3" /> Mastery</Link>
        <span>/</span>
        <span className="text-ink">{ch.id}</span>
      </div>

      <PageHeader
        eyebrow={`${ch.id} · ${SUBJECT_MAP[ch.subjectId]?.name} · Class ${ch.classLevel}`}
        badge={<Badge tone={band.id === 'critical' ? 'error' : band.id === 'developing' ? 'warning' : 'success'}>{band.label}</Badge>}
        title={ch.name}
        description={`Exam Weight: ${ch.examWeight} · Last reviewed ${formatFullDate(ch.lastReviewed)}`}
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('/app/revision/today')}>
            Revise Chapter Queue <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <MetricTile label="Mastery Score" value={`${ch.mastery}%`} delta={band.label} deltaTone={band.id === 'critical' ? 'error' : band.id === 'developing' ? 'warning' : 'success'} />
        <MetricTile label="Accuracy" value={`${ch.accuracy}%`} delta={`${ch.attempts} attempts`} />
        <MetricTile label="Retention Est." value={`${ch.retention}%`} deltaTone="cyan" delta="spaced model" />
        <MetricTile label="Error Recurrence" value={`${ch.errorRecurrence}%`} deltaTone={ch.errorRecurrence > 30 ? 'error' : 'neutral'} delta="repeat rate" />
        <MetricTile label="Open Mistakes" value={ch.unresolvedMistakes} deltaTone="signal" delta={`${chMistakes.length} logged`} className="col-span-2 lg:col-span-1" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <ConsolePanel code="TRD" title="Mastery Timeline" className="xl:col-span-7">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(48,63,51,0.45)" vertical={false} />
                <XAxis dataKey="point" tick={axisTickProps} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={axisTickProps} axisLine={false} tickLine={false} />
                <Tooltip content={<ConsoleTooltip suffix="%" />} />
                <Area type="monotone" dataKey="mastery" name="Mastery" stroke={band.color} fill={`${band.color}22`} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ConsolePanel>

        <ConsolePanel code="CAT" title="Mistake Category Breakdown" className="xl:col-span-5">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(48,63,51,0.45)" vertical={false} />
                <XAxis dataKey="name" tick={axisTickProps} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTickProps} axisLine={false} tickLine={false} />
                <Tooltip content={<ConsoleTooltip />} />
                <Bar dataKey="count" name="Records" fill="#C47891" barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ConsolePanel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <ConsolePanel code="TOPICS" title="Topic Breakdown & Weaknesses" className="lg:col-span-6">
          <div className="space-y-4">
            {ch.topics.map((t) => {
              const tb = getMasteryBand(t.mastery);
              return (
                <div key={t.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{t.name}</span>
                    <span className="font-mono tabular-nums" style={{ color: tb.color }}>{t.mastery}% · {t.mistakes} err</span>
                  </div>
                  <ProgressBar value={t.mastery} color={tb.color} height={5} />
                </div>
              );
            })}
          </div>
        </ConsolePanel>

        <ConsolePanel code="SUGGEST" title="Suggested Revision Actions" className="lg:col-span-6">
          <ul className="space-y-2.5 text-[13px] text-ink-secondary">
            <li className="border-l-2 border-signal pl-3 py-1">Re-derive weakest topic ({ch.topics.sort((a, b) => a.mastery - b.mastery)[0]?.name}) from first principles before timed drills.</li>
            <li className="border-l-2 border-cyan-intel pl-3 py-1">Audit the {ch.unresolvedMistakes} open mistake(s) inside Today&apos;s Fix to raise revision stability above 70%.</li>
            <li className="border-l-2 border-status-success pl-3 py-1">Check prerequisite graph connections for upstream concept gaps slowing retention.</li>
          </ul>
          <div className="pt-4 mt-4 border-t border-line">
            <div className="label-tech text-ink-muted mb-2">Related Chapters</div>
            <div className="grid grid-cols-2 gap-2">
              {related.map((r) => (
                <Link key={r.id} to={`/app/mastery/${r.id}`} className="p-2.5 border border-line bg-elevated hover:border-signal text-xs">
                  <div className="font-mono text-[9px] text-signal">{r.id} · {r.mastery}%</div>
                  <div className="text-ink truncate mt-0.5">{r.name}</div>
                </Link>
              ))}
            </div>
          </div>
        </ConsolePanel>
      </div>

      {chMistakes.length > 0 && (
        <ConsolePanel code="REC" title="Chapter Mistake History" noPadding>
          <div className="divide-y divide-line">
            {chMistakes.map((m) => (
              <Link key={m.id} to={`/app/mistakes/${m.id}`} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-elevated/60 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-signal mr-2">{m.code}</span>
                  <span className="text-ink font-medium">{m.topic}</span>
                  <span className="text-ink-muted ml-2 hidden sm:inline">{CATEGORY_MAP[m.category]?.short}</span>
                </div>
                <Badge tone={m.status === 'RESOLVED' ? 'success' : m.status === 'IN_REVISION' ? 'warning' : 'error'}>{m.status}</Badge>
              </Link>
            ))}
          </div>
        </ConsolePanel>
      )}
    </div>
  );
}
