import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, FileImage, CheckCircle2, Clock, RotateCcw, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useAppStore, computeReadinessMetrics } from '@/store/useAppStore';
import { Badge, Button, ConsolePanel, ProgressBar } from '@/components/ui/Primitives';
import { ConsoleTooltip, axisTickProps } from '@/components/analytics/ChartTheme';
import { getMasteryBand } from '@/constants/taxonomy';
import { daysUntil, formatShortDate } from '@/utils/helpers';
import { roleIdentityForUser } from '@/utils/roleNavigation';
import { studentApi } from '@/services/roleApi';

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } };

export function DashboardPage() {
  const navigate = useNavigate();
  const student = useAppStore((s) => s.student);
  const authUser = useAppStore((s) => s.authUser);
  const parentRequestsQuery = useQuery({
    queryKey: ['student-consents'],
    queryFn: studentApi.consents,
    enabled: authUser?.role === 'student',
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
  const parentRequests = parentRequestsQuery.data?.pendingRequests || [];
  const chapters = useAppStore((s) => s.chapters);
  const mistakes = useAppStore((s) => s.mistakes);
  const exams = useAppStore((s) => s.exams);
  const timeline = useMemo(() => {
    const grouped = new Map();
    for (const mistake of mistakes) for (const attempt of mistake.attemptHistory || []) {
      const day = new Date(attempt.date).toISOString().slice(0, 10);
      const current = grouped.get(day) || { label: day.slice(5), attempts: 0, correct: 0 };
      current.attempts += 1;
      if (attempt.result === 'CORRECT') current.correct += 1;
      grouped.set(day, current);
    }
    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-7).map(([, row]) => ({ ...row, overall: row.attempts ? Math.round(row.correct / row.attempts * 100) : 0, readiness: row.attempts ? Math.round(row.correct / row.attempts * 100) : 0 }));
  }, [mistakes]);
  const readiness = computeReadinessMetrics(chapters, mistakes);
  const nextExam = [...exams].filter((e) => e.status === 'UPCOMING').sort((a, b) => a.date.localeCompare(b.date))[0];
  const examDays = nextExam ? Math.max(0, daysUntil(nextExam.date)) : 0;
  const dueQueue = mistakes.filter((m) => m.status !== 'RESOLVED' && (!m.nextReviewAt || new Date(m.nextReviewAt) <= new Date())).slice(0, 5);
  const weakChapters = [...chapters].sort((a, b) => a.mastery - b.mastery).slice(0, 4);
  const resolvedCount = mistakes.filter((m) => m.status === 'RESOLVED').length;
  const academic = authUser?.studentAcademic || {};
  const missingSetup = [
    !academic.grade && 'class',
    !academic.board && 'board',
    !academic.targetExams?.length && 'target exam',
    !academic.examDate && 'exam date',
  ].filter(Boolean);

  const stats = [
    { label: 'Readiness', value: `${readiness.overall}%`, note: `${readiness.confidenceLow}–${readiness.confidenceHigh}% confidence` },
    { label: 'Next exam', value: nextExam ? `D−${examDays}` : '—', note: nextExam ? formatShortDate(nextExam.date) : 'No exam scheduled' },
    { label: 'Open mistakes', value: String(mistakes.length - resolvedCount), note: `${readiness.unresolvedHigh} need attention` },
    { label: 'Study streak', value: `${student.streakDays} days`, note: `Best: ${student.longestStreak} days` },
  ];

  return (
    <div className="student-dashboard-page space-y-7 sm:space-y-9">
      <motion.section {...enter} className="workspace-hero relative overflow-hidden rounded-[28px] border border-line bg-surface px-5 py-6 sm:px-8 sm:py-8 shadow-console">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-signal/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-status-success shadow-[0_0_12px_rgba(91,170,120,.55)]" />
              Your learning, in focus
              <span className="text-line-strong">/</span>
              <span className="normal-case tracking-normal">{student.classLevel || 'Class not set'} · {student.board || 'Board not set'}</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl leading-tight tracking-[-0.035em] text-ink sm:text-4xl">
              {roleIdentityForUser(authUser).welcome}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-secondary">
              Your learning, in focus. See what is improving and where to concentrate next.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/app/revision/today')}><RotateCcw className="h-3.5 w-3.5" /> Today’s review</Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/app/mistakes/capture')}><FileImage className="h-3.5 w-3.5" /> Capture a mistake</Button>
          </div>
        </div>
        <div className="relative mt-7 grid grid-cols-2 gap-3 border-t border-line/70 pt-5 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.35 }} className="rounded-2xl px-3 py-2.5 transition-colors hover:bg-elevated/60 sm:px-4">
              <div className="text-xs text-ink-muted">{stat.label}</div>
              <div className="mt-1 font-serif text-2xl tracking-tight text-ink tabular-nums">{stat.value}</div>
              <div className="mt-1 text-[11px] text-ink-secondary">{stat.note}</div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {parentRequests.length > 0 && <ConsolePanel code="PARENT ACCESS" title={parentRequests.length === 1 ? 'A parent wants to connect' : `${parentRequests.length} parents want to connect`}>
        <p className="mb-3 text-sm text-ink-secondary">Review each request before any progress is shared.</p>
        <div className="space-y-3">
          {parentRequests.map((request) => <div key={request._id} className="flex flex-col gap-3 rounded-xl border border-line bg-elevated/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div><div className="text-sm font-semibold text-ink">{request.parentId?.name || 'Parent account'}</div><div className="text-xs text-ink-muted">{request.parentId?.email || 'Email unavailable'}</div></div>
            <Link to="/app/consent" className="inline-flex items-center gap-1 text-sm font-semibold text-signal hover:text-signal-muted">Review consent <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>)}
        </div>
      </ConsolePanel>}

      {missingSetup.length > 0 && <ConsolePanel code="PROFILE" title="Personalize your study dashboard" className="dashboard-profile-panel">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">Your dashboard is ready. Add your {missingSetup.join(', ')}{missingSetup.length === 1 ? '' : ' details'} when you’re ready to personalize your syllabus, study plan, and exam readiness.</p>
          <Button variant="outline" size="sm" onClick={() => navigate('/onboarding')}>Complete profile <ArrowRight className="h-3.5 w-3.5" /></Button>
        </div>
      </ConsolePanel>}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ConsolePanel title="Readiness over time" subtitle="Your recent test accuracy and readiness estimate" className="xl:col-span-7 workspace-panel">
          <div className="h-[250px] sm:h-[285px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs><linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4C79D1" stopOpacity={0.24} /><stop offset="100%" stopColor="#4C79D1" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="rgba(184,177,164,0.10)" vertical={false} />
                <XAxis dataKey="label" tick={axisTickProps} axisLine={false} tickLine={false} />
                <YAxis domain={[35, 100]} tick={axisTickProps} axisLine={false} tickLine={false} />
                <Tooltip content={<ConsoleTooltip suffix="%" />} />
                <Area type="monotone" dataKey="overall" name="Accuracy" stroke="#68A9A1" fill="rgba(104,169,161,0.08)" strokeWidth={1.7} />
                <Area type="monotone" dataKey="readiness" name="Readiness" stroke="#4C79D1" fill="url(#readinessFill)" strokeWidth={2.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {!timeline.length && <p className="text-center text-xs text-ink-muted">Revision accuracy trends will appear after you record attempts.</p>}
          <div className="mt-1 flex items-center gap-4 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-4 rounded-full bg-[#4C79D1]" /> Readiness</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-4 rounded-full bg-[#68A9A1]" /> Accuracy</span>
            <Link to="/app/analytics" className="ml-auto inline-flex items-center gap-1 text-signal hover:text-signal-muted">View details <ArrowRight className="h-3 w-3" /></Link>
          </div>
        </ConsolePanel>

        <ConsolePanel title="Today’s review" subtitle={`${dueQueue.length} items selected to keep the queue manageable`} className="xl:col-span-5 workspace-panel" action={<Link to="/app/revision/today" className="text-xs font-semibold text-signal hover:text-signal-muted">Open queue <ArrowRight className="ml-1 inline h-3 w-3" /></Link>} noPadding>
          <div className="divide-y divide-line/70">
            {dueQueue.map((mistake, i) => (
              <motion.div key={mistake.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                <Link to={`/app/mistakes/${mistake.id}`} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-elevated/45">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-ink-muted transition-colors group-hover:text-signal"><Clock className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-ink">{mistake.topic}</span><span className="mt-0.5 block text-[11px] text-ink-muted">{mistake.chapterId} · {mistake.severity.toLowerCase()} priority</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-signal" />
                </Link>
              </motion.div>
            ))}
            {!dueQueue.length && <div className="p-8 text-center text-sm text-status-success"><CheckCircle2 className="mx-auto mb-2 h-5 w-5" />All caught up for now.</div>}
          </div>
        </ConsolePanel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ConsolePanel title="Chapters to revisit" subtitle="A short list based on current mastery" className="lg:col-span-7 workspace-panel" noPadding action={<Link to="/app/mastery" className="text-xs font-semibold text-signal hover:text-signal-muted">All chapters <ArrowRight className="ml-1 inline h-3 w-3" /></Link>}>
          <div className="divide-y divide-line/70">
            {weakChapters.map((chapter, i) => {
              const band = getMasteryBand(chapter.mastery);
              return <Link key={chapter.id} to={`/app/mastery/${chapter.id}`} className="group flex items-center gap-3 px-5 py-3.5 hover:bg-elevated/40">
                <span className="w-5 text-xs tabular-nums text-ink-muted">0{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-ink">{chapter.name}</span><ProgressBar value={chapter.mastery} color={band.color} height={4} className="mt-2" /></span>
                <span className="font-mono text-xs tabular-nums" style={{ color: band.color }}>{chapter.mastery}%</span>
              </Link>;
            })}
          </div>
        </ConsolePanel>
        <ConsolePanel title="A small nudge" className="lg:col-span-5 workspace-panel">
          <div className="flex h-full flex-col justify-between gap-5">
            <div><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-signal/10 text-signal"><TrendingUp className="h-5 w-5" /></div><p className="text-sm leading-relaxed text-ink-secondary">Keep your revision rhythm steady. Clearing one high priority mistake today can make the next practice set feel much easier.</p></div>
            <Link to={nextExam ? `/app/exams/${nextExam.id}` : '/app/exams'} className="flex items-center justify-between rounded-2xl border border-line bg-elevated/35 px-4 py-3 transition-colors hover:bg-elevated/70"><span><span className="block text-[11px] text-ink-muted">Next milestone</span><span className="mt-0.5 block text-[13px] font-semibold text-ink">{nextExam?.title || 'Plan your next exam'}</span></span><Badge tone="signal">{nextExam ? `${examDays} days` : 'View exams'}</Badge></Link>
          </div>
        </ConsolePanel>
      </div>
    </div>
  );
}
