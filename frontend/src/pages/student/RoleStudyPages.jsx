import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { studentApi } from '@/services/roleApi';
import { authApi } from '@/services/authApi';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader, ConsolePanel, MetricTile, Badge, Button, inputClass, ProgressBar } from '@/components/ui/Primitives';
import { Download, ImageDown, FileDown, Pencil, X } from 'lucide-react';

function exportPlanCalendar(tasks) {
  const escape = (value = '') => String(value).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
  const stamp = (date) => new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = tasks.map((task) => {
    const start = new Date(task.scheduledDate); start.setHours(18, 0, 0, 0);
    const end = new Date(start.getTime() + (task.minutes || 45) * 60000);
    return ['BEGIN:VEVENT', `UID:${task._id || `${task.title}-${task.scheduledDate}`}@mindtrace`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escape(task.title)}`, `DESCRIPTION:${escape([task.subject, task.chapter, task.sessionType, `${task.minutes || 45} minutes`, task.notes].filter(Boolean).join(' · '))}`, 'END:VEVENT'].join('\r\n');
  });
  const blob = new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MindTrace//Study Plan//EN', ...events, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'mindtrace-study-plan.ics'; link.click(); URL.revokeObjectURL(url);
}

function Empty({ children }) { return <div className="py-8 text-center text-sm text-ink-muted">{children}</div>; }
function exportPlanImage(tasks) {
  const canvas = document.createElement('canvas'); canvas.width = 1400; canvas.height = Math.max(520, 230 + tasks.length * 148);
  const ctx = canvas.getContext('2d'); const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height); gradient.addColorStop(0, '#102A43'); gradient.addColorStop(1, '#245C64'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '700 42px Arial'; ctx.fillText('MINDTRACE · MY STUDY PLAN', 58, 78); ctx.font = '20px Arial'; ctx.fillStyle = '#BFE7DD'; ctx.fillText(`${tasks.length} study blocks · ${tasks.reduce((sum, task) => sum + (task.minutes || 45), 0)} planned minutes`, 60, 118);
  const colors = ['#0F766E', '#2563EB', '#9333EA', '#C2415A', '#B45309'];
  tasks.forEach((task, index) => { const y = 165 + index * 148; ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.roundRect(55, y, 1290, 126, 18); ctx.fill(); ctx.fillStyle = colors[index % colors.length]; ctx.beginPath(); ctx.roundRect(55, y, 14, 126, 7); ctx.fill(); ctx.fillStyle = '#172033'; ctx.font = '700 24px Arial'; ctx.fillText(String(task.title || 'Study block').slice(0, 70), 88, y + 36); ctx.fillStyle = '#526173'; ctx.font = '18px Arial'; const date = new Date(task.scheduledDate).toLocaleDateString(); ctx.fillText(`${date} · ${task.subject || 'General'} · ${task.chapter || 'Flexible focus'} · ${(task.sessionType || 'learning').replaceAll('_', ' ')} · ${task.minutes || 45} min${task.completed ? ' · COMPLETE' : ''}`, 88, y + 68); if (task.notes) { ctx.font = '15px Arial'; ctx.fillText(String(task.notes).slice(0, 150), 88, y + 100); } });
  canvas.toBlob((blob) => { if (!blob) return; const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'mindtrace-study-plan.png'; link.click(); URL.revokeObjectURL(url); }, 'image/png');
}
function exportPlanPdf(tasks) {
  const safe = (value) => String(value || '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const popup = window.open('', '_blank');
  if (!popup) return false;
  const rows = tasks.map((task, index) => `<article class="card c${index % 5}"><h2>${safe(task.title)}</h2><p>${safe(new Date(task.scheduledDate).toLocaleDateString())} · ${safe(task.subject || 'General')} · ${safe(task.chapter || 'Flexible focus')} · ${safe(task.sessionType || 'learning')} · ${safe(task.minutes || 45)} min</p>${task.notes ? `<p class="notes">${safe(task.notes)}</p>` : ''}<b>${task.completed ? 'Completed' : 'Planned'} · ${safe(task.priority || 'medium')} priority</b></article>`).join('');
  popup.document.write(`<!doctype html><html><head><title>MindTrace Study Plan</title><style>*{box-sizing:border-box}body{margin:0;padding:36px;font:16px Arial;color:#172033;background:#f1f5f9}header{padding:28px;border-radius:20px;color:white;background:linear-gradient(120deg,#12324a,#16847a)}h1{margin:0 0 8px;font-size:30px}main{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:20px}.card{background:white;border-radius:16px;padding:18px;border-top:7px solid #0f766e;break-inside:avoid}.c1{border-color:#2563eb}.c2{border-color:#9333ea}.c3{border-color:#c2415a}.c4{border-color:#b45309}h2{font-size:18px;margin:0 0 10px}.card p{color:#526173}.card .notes{white-space:pre-wrap;font-size:13px}.card b{font-size:12px;color:#0f766e}@media print{body{padding:12px;background:white}@page{size:A4;margin:12mm}}</style></head><body><header><h1>MindTrace · My Study Plan</h1>${tasks.length} saved study blocks · Personalized for your schedule</header><main>${rows}</main><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`); popup.document.close();
  return true;
}
export function StudyPlannerPage() {
  const qc = useQueryClient();
  const chapters = useAppStore((state) => state.chapters);
  const mistakes = useAppStore((state) => state.mistakes);
  const student = useAppStore((state) => state.student);
  const authUser = useAppStore((state) => state.authUser);
  const pushToast = useAppStore((state) => state.pushToast);
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [notes, setNotes] = useState('');
  const [sessionType, setSessionType] = useState('learning');
  const [priority, setPriority] = useState('medium');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [minutes, setMinutes] = useState(45);
  const [editing, setEditing] = useState(null);
  const query = useQuery({ queryKey: ['student-study-plan'], queryFn: studentApi.studyTasks });
  const save = useMutation({ mutationFn: studentApi.createStudyTask, onSuccess: () => { qc.invalidateQueries({ queryKey: ['student-study-plan'] }); setTitle(''); setNotes(''); } });
  const toggle = useMutation({ mutationFn: ({ id, completed }) => studentApi.updateStudyTask(id, { completed }), onSuccess: () => qc.invalidateQueries({ queryKey: ['student-study-plan'] }) });
  const update = useMutation({ mutationFn: ({ id, body }) => studentApi.updateStudyTask(id, body), onSuccess: () => { qc.invalidateQueries({ queryKey: ['student-study-plan'] }); setEditing(null); } });
  const generate = useMutation({ mutationFn: async () => {
    const weak = [...chapters].sort((a, b) => a.mastery - b.mastery).slice(0, 12);
    const saved = await studentApi.studyTasks();
    const planned = new Set(saved.filter((task) => !task.completed && new Date(task.scheduledDate) >= new Date()).map((task) => `${task.subject || ''}:${task.chapter || ''}`.toLowerCase()));
    const missing = weak.filter((item) => !planned.has(`${item.subject || ''}:${item.name || ''}`.toLowerCase()));
    const examDate = authUser?.studentAcademic?.examDate ? new Date(authUser.studentAcademic.examDate) : null;
    const daysToExam = examDate && examDate > new Date() ? Math.ceil((examDate - Date.now()) / 86400000) : 7;
    const planDays = Math.max(1, Math.min(14, daysToExam));
    const minutesPerDay = Math.max(45, Math.min(360, Number(student.dailyStudyHours || 2) * 60));
    const blocksPerDay = Math.max(1, Math.floor(minutesPerDay / 45));
    return Promise.all(missing.slice(0, planDays * blocksPerDay).map((item, index) => {
      const scheduledDate = new Date(); scheduledDate.setHours(12, 0, 0, 0); scheduledDate.setDate(scheduledDate.getDate() + Math.floor(index / blocksPerDay) + 1);
      const relatedMistakes = mistakes.filter((mistake) => mistake.topic === item.name && mistake.subject === item.subject && mistake.status !== 'RESOLVED');
      const counts = new Map(); for (const mistake of relatedMistakes) counts.set(mistake.category, (counts.get(mistake.category) || 0) + 1);
      const repeatedReason = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]?.replaceAll('_', ' ').toLowerCase();
      return studentApi.createStudyTask({ title: `Targeted revision: ${item.name}`, subject: item.subject, chapter: item.name, scheduledDate, minutes: item.mastery < 50 ? Math.min(60, minutesPerDay) : Math.min(45, minutesPerDay), priority: item.mastery < 50 ? 'high' : 'medium', sessionType: 'targeted_revision', notes: `Recall the core idea, solve 3 representative questions, then explain the first step aloud.${repeatedReason ? ` Review repeated ${repeatedReason} mistakes.` : ''}` });
    }));
  }, onSuccess: (created) => { qc.invalidateQueries({ queryKey: ['student-study-plan'] }); pushToast({ title: 'Personal plan created', message: `${created.length} blocks fit your weak chapters, daily study time, and exam timeline.`, tone: 'success' }); } });
  const tasks = query.data || [];
  const done = tasks.filter((task) => task.completed).length;
  const submitNewTask = (event) => {
    event.preventDefault();
    const selected = chapters.find((item) => item.name === chapter);
    save.mutate({ title, subject: selected?.subject || '', chapter, notes, scheduledDate: date, minutes: Number(minutes), priority, sessionType });
  };

  return <div className="space-y-5">
    <PageHeader eyebrow="PLANNING / ADAPTIVE" title="Study Planner" description="Build, edit, track, and export a study plan shaped around your weak chapters, available time, and exam date." actions={<div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={!tasks.length} onClick={() => exportPlanCalendar(tasks)}><Download className="h-3.5 w-3.5" /> Calendar</Button><Button variant="outline" size="sm" disabled={!tasks.length} onClick={() => exportPlanImage(tasks)}><ImageDown className="h-3.5 w-3.5" /> PNG</Button><Button variant="outline" size="sm" disabled={!tasks.length} onClick={() => { if (!exportPlanPdf(tasks)) pushToast({ title: 'Allow the PDF window', message: 'Enable pop-ups for MindTrace, then click PDF again to save the print-ready plan.', tone: 'warning' }); }}><FileDown className="h-3.5 w-3.5" /> PDF</Button><Button variant="outline" size="sm" disabled={generate.isPending || !chapters.length} onClick={() => generate.mutate()}>{generate.isPending ? 'Building plan…' : 'Plan weak chapters'}</Button></div>} />
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3"><MetricTile label="Study blocks" value={tasks.length} /><MetricTile label="Completed" value={done} /><MetricTile label="Completion" value={`${tasks.length ? Math.round(done / tasks.length * 100) : 0}%`} /></div>
    <ConsolePanel code="ADD" title="Create a study block">
      <form className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4" onSubmit={submitNewTask}>
        <input className={inputClass} required maxLength={200} placeholder="Study task" value={title} onChange={(event) => setTitle(event.target.value)} />
        <select className={inputClass} value={chapter} onChange={(event) => { const value = event.target.value; setChapter(value); const selected = chapters.find((item) => item.name === value); if (selected) setPriority(selected.mastery < 50 ? 'high' : 'medium'); }}><option value="">Optional chapter</option>{chapters.map((item) => <option key={item.id} value={item.name}>{item.subject} · {item.name}</option>)}</select>
        <input className={inputClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        <input className={inputClass} type="number" min="5" max="360" value={minutes} onChange={(event) => setMinutes(event.target.value)} aria-label="Minutes" />
        <select className={inputClass} aria-label="Session type" value={sessionType} onChange={(event) => setSessionType(event.target.value)}><option value="learning">Learn topic</option><option value="active_recall">Active recall</option><option value="problem_solving">Problem solving</option><option value="mock_test">Mock test</option><option value="targeted_revision">Targeted revision</option></select>
        <select className={inputClass} aria-label="Priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select>
        <textarea className={`${inputClass} xl:col-span-2`} rows={2} maxLength={1000} placeholder="What to do in this block: recall prompts, question count, or resources" value={notes} onChange={(event) => setNotes(event.target.value)} />
        <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Add block'}</Button>
      </form>
      {(save.isError || generate.isError) && <p role="alert" className="mt-2 text-xs text-status-error">{save.error?.message || generate.error?.message}</p>}
    </ConsolePanel>
    <ConsolePanel code="TASKS" title="Your saved study blocks" noPadding>
      {query.isLoading ? <Empty>Loading your plan…</Empty> : query.isError ? <p role="alert" className="p-4 text-sm text-status-error">{query.error.message}</p> : tasks.length ? <div className="divide-y divide-line">{tasks.map((task) => <div key={task._id} className="flex items-start gap-3 px-4 py-3.5 hover:bg-elevated/40">
        <input type="checkbox" checked={task.completed} disabled={toggle.isPending} aria-label={`Mark ${task.title} ${task.completed ? 'not done' : 'complete'}`} onChange={() => toggle.mutate({ id: task._id, completed: !task.completed })} className="mt-1 accent-signal" />
        {editing?._id === task._id ? <form className="grid flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-4" onSubmit={(event) => { event.preventDefault(); update.mutate({ id: task._id, body: { title: editing.title, subject: editing.subject, chapter: editing.chapter, notes: editing.notes, sessionType: editing.sessionType, scheduledDate: editing.scheduledDate, minutes: Number(editing.minutes), priority: editing.priority } }); }}>
          <input className={inputClass} aria-label="Task title" value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} required />
          <input className={inputClass} aria-label="Subject" value={editing.subject || ''} onChange={(event) => setEditing({ ...editing, subject: event.target.value })} />
          <input className={inputClass} aria-label="Chapter" value={editing.chapter || ''} onChange={(event) => setEditing({ ...editing, chapter: event.target.value })} />
          <input className={inputClass} type="date" aria-label="Scheduled date" value={String(editing.scheduledDate).slice(0, 10)} onChange={(event) => setEditing({ ...editing, scheduledDate: event.target.value })} />
          <input className={inputClass} type="number" min="5" max="360" aria-label="Minutes" value={editing.minutes} onChange={(event) => setEditing({ ...editing, minutes: event.target.value })} />
          <select className={inputClass} aria-label="Session type" value={editing.sessionType || 'learning'} onChange={(event) => setEditing({ ...editing, sessionType: event.target.value })}><option value="learning">Learn topic</option><option value="active_recall">Active recall</option><option value="problem_solving">Problem solving</option><option value="mock_test">Mock test</option><option value="targeted_revision">Targeted revision</option></select>
          <select className={inputClass} aria-label="Priority" value={editing.priority || 'medium'} onChange={(event) => setEditing({ ...editing, priority: event.target.value })}><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select>
          <textarea className={inputClass} aria-label="Study notes" rows={2} maxLength={1000} value={editing.notes || ''} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} />
          <div className="flex gap-2"><Button type="submit" size="xs" disabled={update.isPending}>Save changes</Button><Button type="button" size="xs" variant="ghost" onClick={() => setEditing(null)}><X className="h-3 w-3" /> Cancel</Button></div>
        </form> : <><span className={`min-w-0 flex-1 text-sm ${task.completed ? 'text-ink-muted line-through' : 'text-ink'}`}>{task.title}<span className="block text-[11px] text-ink-muted">{task.subject || 'General'} · {task.chapter || 'No chapter'} · {new Date(task.scheduledDate).toLocaleDateString()} · {task.minutes} min · {(task.sessionType || 'learning').replaceAll('_', ' ')}</span>{task.notes && <span className="mt-1 block whitespace-pre-wrap text-xs text-ink-secondary">{task.notes}</span>}</span><Badge tone={task.priority === 'high' ? 'signal' : task.priority === 'medium' ? 'warning' : 'neutral'}>{task.priority}</Badge><Button size="xs" variant="ghost" aria-label={`Edit ${task.title}`} onClick={() => setEditing({ ...task, scheduledDate: new Date(task.scheduledDate).toISOString().slice(0, 10) })}><Pencil className="h-3 w-3" /></Button></>}
      </div>)}</div> : <Empty>No study blocks yet. Add one or build a personal plan from weak chapters.</Empty>}
    </ConsolePanel>
  </div>;
}

export function RescuePlanPage() {
  const query = useQuery({ queryKey: ['student-rescue-plan'], queryFn: studentApi.rescuePlan }); const [day, setDay] = useState(1);
  if (query.isLoading) return <PageHeader eyebrow="FINAL WEEK / RESCUE PLAN" title="Seven-Day Exam Rescue Plan" description="Loading exam date and chapter mastery…" />;
  if (query.isError) return <div className="space-y-5"><PageHeader eyebrow="FINAL WEEK / RESCUE PLAN" title="Seven-Day Exam Rescue Plan" description="Add an upcoming exam date to generate your personalized plan." /><ConsolePanel code="PLAN" title="Plan unavailable"><p className="text-sm text-ink-muted">{query.error.message}</p><Link to="/app/exams" className="mt-3 inline-block text-signal hover:underline">Open exam calendar</Link></ConsolePanel></div>;
  const plan = query.data; const active = plan.plan.find((item) => item.day === day) || plan.plan[0];
  return <div className="space-y-5"><PageHeader eyebrow="FINAL WEEK / RESCUE PLAN" badge={<Badge tone="signal" dot>{plan.daysUntilExam} days to exam</Badge>} title="Seven-Day Exam Rescue Plan" description={`Personalized chapter focus leading up to ${new Date(plan.examDate).toLocaleDateString()}.`} />
    <div className="grid grid-cols-3 sm:grid-cols-7 border border-line divide-x divide-line bg-surface">{plan.plan.map((item) => <button key={item.day} onClick={() => setDay(item.day)} className={`p-3 text-left ${active.day === item.day ? 'bg-elevated' : 'hover:bg-elevated/50'}`}><div className="font-mono text-xs text-signal">Day {item.day}</div><div className="mt-1 text-[10px] text-ink-muted">{item.date}</div></button>)}</div>
    <ConsolePanel code={`DAY-${active.day}`} title="Targeted revision"><div className="divide-y divide-line">{active.tasks.length ? active.tasks.map((task) => <div key={`${task.subject}-${task.chapter}`} className="flex items-center justify-between gap-3 py-3"><div><div className="text-sm text-ink">{task.chapter}</div><div className="text-xs text-ink-muted">{task.subject} · {task.focus}</div></div><Badge tone={task.mastery === 'red' ? 'error' : 'warning'}>{task.minutes} min</Badge></div>) : <Empty>No recorded weak chapters for this day. Capture mistakes and complete revisions to build chapter signals.</Empty>}</div></ConsolePanel>
  </div>;
}

export function StudentAnalyticsPage() {
  const user = useAppStore((state) => state.authUser);
  const progressQuery = useQuery({ queryKey: ['student-progress'], queryFn: studentApi.progress });
  const mistakesQuery = useQuery({ queryKey: ['student-mistakes'], queryFn: studentApi.mistakes });
  const tasksQuery = useQuery({ queryKey: ['student-study-tasks'], queryFn: studentApi.studyTasks });
  const chapters = progressQuery.data?.chapters || [];
  const mistakes = mistakesQuery.data || [];
  const attempts = mistakes.flatMap((mistake) => (mistake.attempts || []).map((attempt) => ({ ...attempt, chapter: mistake.chapter, subject: mistake.subject })));
  const categories = new Map(); for (const mistake of mistakes) categories.set(mistake.category, (categories.get(mistake.category) || 0) + 1);
  const averageMastery = chapters.length ? Math.round(chapters.reduce((sum, item) => sum + item.score, 0) / chapters.length) : null;
  const completedTasks = (tasksQuery.data || []).filter((task) => task.completed);
  const tasksThisWeek = completedTasks.filter((task) => Date.now() - new Date(task.completedAt || task.updatedAt).getTime() <= 7 * 86400000);
  const trackedMinutes = tasksThisWeek.reduce((sum, task) => sum + (Number(task.minutes) || 0), 0);
  const errors = [progressQuery, mistakesQuery, tasksQuery].filter((query) => query.isError);
  if (errors.length) return <div className="space-y-5"><PageHeader eyebrow="DATA / ANALYTICS" title="Personal Progress" description="Progress calculated from your saved learning records." /><ConsolePanel code="DATA-ERROR" title="Could not load analytics"><p role="alert" className="text-sm text-status-error">{errors[0].error.message}</p></ConsolePanel></div>;
  if (progressQuery.isLoading || mistakesQuery.isLoading || tasksQuery.isLoading) return <div className="space-y-5"><PageHeader eyebrow="DATA / ANALYTICS" title="Personal Progress" description="Loading your saved learning records…" /></div>;
  const score = attempts.length ? Math.round(attempts.filter((attempt) => attempt.correct).length / attempts.length * 100) : null;
  return <div className="space-y-5"><PageHeader eyebrow="DATA / ANALYTICS" title="Personal Progress" description="Metrics and revision history calculated from your saved records." /><div className="grid grid-cols-2 lg:grid-cols-4 gap-3"><MetricTile label="Tracked chapters" value={chapters.length} /><MetricTile label="Average mastery" value={averageMastery == null ? '—' : `${averageMastery}%`} /><MetricTile label="Saved mistakes" value={mistakes.length} /><MetricTile label="Recall accuracy" value={score == null ? '—' : `${score}%`} /></div><div className="grid grid-cols-1 xl:grid-cols-2 gap-4"><ConsolePanel code="CATEGORIES" title="Mistake categories">{categories.size ? <div className="space-y-3">{[...categories.entries()].map(([category, count]) => <div key={category} className="flex justify-between border-b border-line pb-2 text-sm"><span className="text-ink-secondary">{category.replaceAll('_', ' ').toLowerCase()}</span><span className="text-ink">{count}</span></div>)}</div> : <Empty>No saved mistakes yet.</Empty>}</ConsolePanel><ConsolePanel code="ATTEMPTS" title="Revision attempts">{attempts.length ? <div className="space-y-2">{[...attempts].sort((a, b) => new Date(b.attemptedAt) - new Date(a.attemptedAt)).slice(0, 12).map((attempt, index) => <div key={`${attempt.chapter}-${attempt.attemptedAt}-${index}`} className="flex justify-between gap-3 border-b border-line pb-2 text-xs"><span className="truncate text-ink">{attempt.chapter} · {attempt.subject} · {new Date(attempt.attemptedAt).toLocaleDateString()}</span><Badge tone={attempt.correct ? 'success' : 'error'}>{attempt.correct ? 'CORRECT' : 'INCORRECT'}</Badge></div>)}</div> : <Empty>No revision attempts have been recorded.</Empty>}</ConsolePanel></div><div className="grid grid-cols-1 xl:grid-cols-2 gap-4"><ConsolePanel code="MASTERY" title="Chapter mastery"><div className="space-y-3">{chapters.length ? chapters.map((chapter) => <div key={`${chapter.subject}-${chapter.chapter}`}><div className="mb-1 flex justify-between text-xs"><span className="text-ink">{chapter.chapter} · {chapter.subject}</span><span className="text-ink-muted">{chapter.score}% · {chapter.attempts} attempts</span></div><ProgressBar value={chapter.score} color={chapter.score >= 75 ? '#5BAA78' : chapter.score >= 40 ? '#D9A441' : '#C47891'} height={5} /></div>) : <Empty>No chapter attempts recorded yet.</Empty>}</div></ConsolePanel><ConsolePanel code="STUDY" title="Completed study time"><MetricTile label="Tracked this week" value={trackedMinutes ? (trackedMinutes / 60).toFixed(1) : '—'} unit={trackedMinutes ? 'hrs' : ''} delta={`${tasksThisWeek.length} completed study blocks`} /></ConsolePanel></div></div>;
}

export function StudentRevisionHistoryPage() {
  const mistakesQuery = useQuery({ queryKey: ['student-mistakes'], queryFn: studentApi.mistakes });
  const sessionsQuery = useQuery({ queryKey: ['student-revision-sessions'], queryFn: studentApi.revisionSessions });
  const mistakes = mistakesQuery.data || [];
  const mistakeById = new Map(mistakes.map((mistake) => [String(mistake._id), mistake]));
  const attempts = mistakes.flatMap((mistake) => (mistake.attempts || []).map((attempt) => ({ ...attempt, id: `${mistake._id}-${attempt._id}`, chapter: mistake.chapter, subject: mistake.subject }))).sort((a, b) => new Date(b.attemptedAt) - new Date(a.attemptedAt));
  return <div className="space-y-5"><PageHeader eyebrow="REVISION / HISTORY" title="Revision History" description="Previously recorded attempts and completed daily sessions." />
    <ConsolePanel code="ATTEMPTS" title={`${attempts.length} revision attempts`} noPadding>{mistakesQuery.isLoading ? <Empty>Loading attempts…</Empty> : mistakesQuery.isError ? <p role="alert" className="p-4 text-sm text-status-error">{mistakesQuery.error.message}</p> : attempts.length ? <div className="divide-y divide-line">{attempts.map((attempt) => <div key={attempt.id} className="flex items-center justify-between gap-3 px-4 py-3"><div className="min-w-0"><div className="truncate text-sm text-ink">{attempt.chapter}</div><div className="text-xs text-ink-muted">{attempt.subject} · {new Date(attempt.attemptedAt).toLocaleString()}</div></div><Badge tone={attempt.correct ? 'success' : 'error'}>{attempt.correct ? 'CORRECT' : 'INCORRECT'}</Badge></div>)}</div> : <Empty>No revision attempts have been recorded.</Empty>}</ConsolePanel>
    <ConsolePanel code="SESSIONS" title="Saved revision sessions" noPadding>{sessionsQuery.isLoading || mistakesQuery.isLoading ? <Empty>Loading revision sessions…</Empty> : sessionsQuery.isError ? <p role="alert" className="p-4 text-sm text-status-error">{sessionsQuery.error.message}</p> : sessionsQuery.data?.length ? <div className="divide-y divide-line">{sessionsQuery.data.map((session) => <div key={session._id} className="px-4 py-3"><div className="flex items-center justify-between gap-3"><div><div className="text-sm text-ink">{new Date(session.createdAt).toLocaleDateString()} · {session.results?.length || 0}/{session.mistakeIds?.length || 0} questions</div><div className="text-xs text-ink-muted">{session.results?.filter((result) => result.correct).length || 0} correct · {session.results?.filter((result) => !result.correct).length || 0} missed</div></div><Badge tone={session.status === 'completed' ? 'success' : 'warning'}>{session.status === 'completed' ? 'Completed' : 'In progress'}</Badge></div>{session.results?.length > 0 && <div className="mt-2 space-y-1">{session.results.map((result) => { const mistake = mistakeById.get(String(result.mistakeId)); return <div key={result.attemptId} className="text-xs text-ink-secondary">{mistake ? `${mistake.chapter} · ${mistake.subject}` : 'Saved mistake'} — {result.correct ? 'Correct' : 'Incorrect'}</div>; })}</div>}</div>)}</div> : <Empty>No daily revision sessions have been recorded yet.</Empty>}</ConsolePanel>
  </div>;
}
export function StudentSettingsPage() {
  const theme = useAppStore((state) => state.theme); const toggleTheme = useAppStore((state) => state.toggleTheme);
  const sessions = useQuery({ queryKey: ['auth-sessions'], queryFn: authApi.getSessions });
  const revoke = useMutation({ mutationFn: authApi.revokeSession, onSuccess: () => sessions.refetch() });
  return <div className="space-y-5"><PageHeader eyebrow="ACCOUNT / SETTINGS" title="Settings & Privacy" description="Appearance, active authentication sessions, and parent sharing consent." /><ConsolePanel code="PRIVACY" title="Parent access"><p className="mb-3 text-sm text-ink-secondary">Review pending parent requests, grant progress access, or revoke a parent link.</p><Link to="/app/consent" className="text-sm text-signal hover:underline">Open guardian consent settings</Link></ConsolePanel><ConsolePanel code="APPEARANCE" title="Appearance"><div className="flex items-center justify-between gap-3"><span className="text-sm text-ink-secondary">Current theme: {theme}</span><Button variant="outline" size="sm" onClick={toggleTheme}>Toggle theme</Button></div></ConsolePanel><ConsolePanel code="SESSIONS" title="Active sessions" noPadding>{sessions.isLoading ? <Empty>Loading sessions…</Empty> : sessions.isError ? <Empty>{sessions.error.message}</Empty> : sessions.data?.sessions?.length ? <div className="divide-y divide-line">{sessions.data.sessions.map((session) => <div key={session.id} className="flex items-center justify-between gap-3 px-4 py-3"><div className="min-w-0"><div className="truncate text-sm text-ink">{session.userAgent || 'Browser session'}</div><div className="text-xs text-ink-muted">Last used {new Date(session.lastUsedAt).toLocaleString()}</div></div>{session.current ? <Badge tone="success">Current</Badge> : <Button size="xs" variant="danger" disabled={revoke.isPending} onClick={() => revoke.mutate(session.id)}>Revoke</Button>}</div>)}</div> : <Empty>No active sessions.</Empty>}{revoke.isError && <p className="px-4 py-2 text-xs text-status-error">{revoke.error.message}</p>}</ConsolePanel></div>;
}
export function StudentSubscriptionPage() { return <div className="space-y-5"><PageHeader eyebrow="ACCOUNT / SUBSCRIPTION" title="Subscription" description="Billing and paid-plan management are not configured in this MVP." /><ConsolePanel code="PLAN" title="Plan information"><Empty>No active subscription record is available for this account.</Empty></ConsolePanel></div>; }
export function StudentNotificationsPage() { return <div className="space-y-5"><PageHeader eyebrow="ACCOUNT / NOTIFICATIONS" title="Notifications" description="Account notifications will appear here when notification delivery is configured." /><ConsolePanel code="INBOX" title="No notifications"><Empty>No notifications are available.</Empty></ConsolePanel></div>; }
