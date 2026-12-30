import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Plus, CheckSquare, Square, AlertCircle, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { plannerService } from '@/services/apiService';
import {
  PageHeader,
  ConsolePanel,
  MetricTile,
  Badge,
  Button,
  ProgressBar,
  Modal,
  inputClass,
  labelClass,
} from '@/components/ui/Primitives';
import { SUBJECTS } from '@/constants/taxonomy';
import { cn } from '@/utils/helpers';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function StudyPlannerPage() {
  const studyTasks = useAppStore((s) => s.studyTasks);
  const chapters = useAppStore((s) => s.chapters);
  const student = useAppStore((s) => s.student);
  const toggleStudyTask = useAppStore((s) => s.toggleStudyTask);
  const addStudyTask = useAppStore((s) => s.addStudyTask);
  const replaceStudyTasks = useAppStore((s) => s.replaceStudyTasks);

  const [selectedDay, setSelectedDay] = useState('ALL');
  const [regenLoading, setRegenLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('Wed');
  const [subjectId, setSubjectId] = useState('PHY');
  const [minutes, setMinutes] = useState(45);
  const [priority, setPriority] = useState('HIGH');

  const doneCount = studyTasks.filter((t) => t.completed).length;
  const missedCount = studyTasks.filter((t) => t.missed && !t.completed).length;
  const totalMins = studyTasks.reduce((a, b) => a + b.minutes, 0);
  const pct = studyTasks.length ? Math.round((doneCount / studyTasks.length) * 100) : 0;

  const visible = selectedDay === 'ALL' ? studyTasks : studyTasks.filter((t) => t.day === selectedDay);

  const handleRegenerate = async () => {
    setRegenLoading(true);
    const nextTasks = await plannerService.regenerateWeeklyPlan(chapters);
    replaceStudyTasks(nextTasks);
    setRegenLoading(false);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addStudyTask({ day, subjectId, chapterId: chapters.find((c) => c.subjectId === subjectId)?.id || 'PHY-12-03', title: title.trim(), minutes: Number(minutes), priority });
    setTitle('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PLANNING / ADAPTIVE"
        title="Adaptive Study Planner"
        description={`Balanced around ${student.dailyStudyHours} hrs/day target bandwidth. Regenerate automatically from current weak-chapter rankings.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={regenLoading}>
              <RefreshCw className={cn('w-3.5 h-3.5', regenLoading && 'animate-spin')} />
              {regenLoading ? 'Rebalancing...' : 'Regenerate Plan'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Task
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricTile label="Completion" value={`${pct}%`} delta={`${doneCount} / ${studyTasks.length} blocks`} deltaTone="success" />
        <MetricTile label="Weekly Allocation" value={`${(totalMins / 60).toFixed(1)}`} unit="hrs" delta={`${totalMins} mins total`} />
        <MetricTile label="Missed Sessions" value={missedCount} delta={missedCount ? 'auto-triage ready' : 'none missed'} deltaTone={missedCount ? 'error' : 'success'} />
        <MetricTile label="Rescue Window" value="D−7" delta="view final week →" deltaTone="signal" />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setSelectedDay('ALL')}
          className={`px-3 py-1.5 font-mono text-[10px] uppercase border ${selectedDay === 'ALL' ? 'bg-signal text-navy-950 border-signal font-semibold' : 'bg-surface border-line text-ink-secondary'}`}
        >
          All Week
        </button>
        {DAYS.map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDay(d)}
            className={`px-3 py-1.5 font-mono text-[10px] uppercase border ${selectedDay === d ? 'bg-elevated border-cyan-intel text-cyan-intel' : 'bg-surface border-line text-ink-muted'}`}
          >
            {d}
          </button>
        ))}
        <Link to="/app/study-planner/rescue" className="ml-auto font-mono text-[10px] uppercase text-signal hover:underline inline-flex items-center gap-1">
          Open 7-Day Rescue <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <ConsolePanel code="TASKS" title="Scheduled Study Blocks" className="xl:col-span-8" noPadding>
          <div className="divide-y divide-line">
            {visible.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleStudyTask(t.id)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-elevated/50 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {t.completed ? (
                    <CheckSquare className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className={cn('text-[13px] font-medium truncate', t.completed ? 'line-through text-ink-muted' : 'text-ink')}>
                      {t.title}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-ink-muted mt-0.5">
                      <span className="text-cyan-intel">{t.day}</span>
                      <span>·</span>
                      <span>{t.chapterId}</span>
                      {t.missed && !t.completed && (
                        <span className="inline-flex items-center gap-1 text-status-error">
                          <AlertCircle className="w-3 h-3" /> Missed — check box to recover
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone={t.priority === 'HIGH' ? 'signal' : t.priority === 'MEDIUM' ? 'warning' : 'neutral'}>{t.priority}</Badge>
                  <span className="font-mono text-xs text-ink-secondary w-10 text-right">{t.minutes}m</span>
                </div>
              </button>
            ))}
          </div>
        </ConsolePanel>

        <ConsolePanel code="ALLOC" title="Subject Time Allocation" className="xl:col-span-4">
          <div className="space-y-4">
            {SUBJECTS.slice(0, 3).map((s) => {
              const sMins = studyTasks.filter((t) => t.subjectId === s.id).reduce((a, b) => a + b.minutes, 0);
              const share = totalMins ? Math.round((sMins / totalMins) * 100) : 0;
              return (
                <div key={s.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink font-medium">{s.name}</span>
                    <span className="font-mono text-ink-muted">{sMins}m ({share}%)</span>
                  </div>
                  <ProgressBar value={share} color={s.color} height={5} />
                </div>
              );
            })}
            <ProgressBar value={pct} color="#779984" height={6} showLabel className="pt-4 border-t border-line" />
          </div>
        </ConsolePanel>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Study Block" code="PLANNER ENTRY">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className={labelClass}>Task Description *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="e.g. Derive Faraday motional EMF set" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelClass}>Day</label>
              <select value={day} onChange={(e) => setDay(e.target.value)} className={inputClass}>
                {DAYS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Subject</label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputClass}>
                {SUBJECTS.slice(0, 3).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Minutes</label>
              <input type="number" min="15" max="180" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Add Block</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RescuePlanPage() {
  const rescuePlan = useAppStore((s) => s.rescuePlan);
  const toggleRescueTask = useAppStore((s) => s.toggleRescueTask);
  const [selectedDayNum, setSelectedDayNum] = useState(1);

  const allTasks = rescuePlan.flatMap((d) => d.tasks);
  const completedCount = allTasks.filter((t) => t.done).length;
  const overallPct = allTasks.length ? Math.round((completedCount / allTasks.length) * 100) : 0;
  const activeDay = rescuePlan.find((d) => d.dayNumber === selectedDayNum) || rescuePlan[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="FINAL WEEK / RESCUE PLAN"
        badge={<Badge tone="signal" dot>D−7 ACTIVE</Badge>}
        title="Seven-Day Exam Rescue Plan"
        description="High-leverage triage sequence tapering from critical error stabilization into calm pre-exam recall."
      />

      <ProgressBar value={overallPct} color="#C47891" height={6} showLabel />

      {/* 7-Day Selector Rail */}
      <div className="grid grid-cols-4 sm:grid-cols-7 border border-line divide-x divide-y sm:divide-y-0 divide-line bg-surface">
        {rescuePlan.map((d) => {
          const done = d.tasks.filter((t) => t.done).length;
          const active = d.dayNumber === selectedDayNum;
          return (
            <button
              key={d.dayNumber}
              onClick={() => setSelectedDayNum(d.dayNumber)}
              className={cn(
                'p-3 text-left transition-colors relative',
                active ? 'bg-elevated' : 'hover:bg-elevated/50'
              )}
            >
              {active && <span className="absolute top-0 left-0 right-0 h-[2px] bg-signal" />}
              <div className="font-mono text-xs font-semibold text-signal">{d.label}</div>
              <div className="font-mono text-[10px] text-ink-muted">{d.dateLabel}</div>
              <div className="font-mono text-[10px] text-cyan-intel mt-1.5">{done}/{d.tasks.length} done</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <ConsolePanel tick code={`${activeDay.label} · ${activeDay.dateLabel}`} title={activeDay.focus} subtitle={activeDay.summary} className="xl:col-span-8" noPadding>
          <div className="divide-y divide-line">
            {activeDay.tasks.map((t) => (
              <button
                key={t.id}
                onClick={() => toggleRescueTask(activeDay.dayNumber, t.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-elevated/50 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  {t.done ? <CheckSquare className="w-4 h-4 text-status-success shrink-0" /> : <Square className="w-4 h-4 text-ink-muted shrink-0" />}
                  <span className={cn('text-sm', t.done ? 'line-through text-ink-muted' : 'text-ink')}>{t.title}</span>
                </span>
                <span className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                  <Badge tone="neutral">{t.chapterId}</Badge>
                  <span className="text-ink-secondary w-9 text-right">{t.minutes}m</span>
                </span>
              </button>
            ))}
          </div>
        </ConsolePanel>

        <ConsolePanel code="CHECKLIST" title="Final Revision Protocol" className="xl:col-span-4">
          <ul className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
            <li className="border-l-2 border-signal pl-3">Workload tapers smoothly: 180m (D−7) → 75m (D−1).</li>
            <li className="border-l-2 border-cyan-intel pl-3">Avoid learning brand-new low-weight chapters inside D−2.</li>
            <li className="border-l-2 border-status-success pl-3">Review personal Mistake DNA warning list on the evening of D−1.</li>
          </ul>
          <div className="mt-5 pt-3 border-t border-line font-mono text-[10px] text-ink-muted flex justify-between">
            <span>Daily Target</span>
            <span className="text-ink">{activeDay.targetMinutes} mins</span>
          </div>
        </ConsolePanel>
      </div>
    </div>
  );
}
