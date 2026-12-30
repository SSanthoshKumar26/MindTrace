import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, CheckCircle2, XCircle, ArrowRight, RotateCcw, Calendar } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader, ConsolePanel, Badge, Button, ProgressBar, inputClass, labelClass } from '@/components/ui/Primitives';
import { CATEGORY_MAP, SUBJECT_MAP } from '@/constants/taxonomy';
import { formatFullDate } from '@/utils/helpers';
import { studentApi } from '@/services/roleApi';
import { StructuredText } from '@/components/common/StructuredText';

export function TodaysFixPage() {
  const mistakes = useAppStore((s) => s.mistakes);
  const recordRevisionAttempt = useAppStore((s) => s.recordRevisionAttempt);
  const pushToast = useAppStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const revisionQuery = useQuery({ queryKey: ['student-revision-today'], queryFn: studentApi.revisionToday, refetchOnWindowFocus: true });
  const sessionsQuery = useQuery({ queryKey: ['student-revision-sessions'], queryFn: studentApi.revisionSessions, staleTime: 10000 });

  const initialQueue = useMemo(
    () => (revisionQuery.data || []).map((item) => {
      const cached = mistakes.find((mistake) => mistake.id === item._id);
      if (cached) return cached;
      const category = { concept_gap: 'CONCEPTUAL_GAP', silly_mistake: 'CALCULATION_ERROR', forgot_formula: 'FORMULA_RECALL', ran_out_of_time: 'TIME_PRESSURE' }[item.category] || 'CONCEPTUAL_GAP';
      return { ...item, id: item._id, code: `MIS-${String(item._id).slice(-6)}`, topic: item.chapter, chapterId: item.syllabusId || item.chapter, question: item.questionText, diagnosis: item.explanation || '', explanation: item.explanation || '', category, status: 'UNRESOLVED', severity: category === 'CONCEPTUAL_GAP' ? 'HIGH' : 'MEDIUM' };
    }),
    [mistakes, revisionQuery.data]
  );

  const [idx, setIdx] = useState(0);
  const [userDraft, setUserDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [confidence, setConfidence] = useState(3);
  const [difficulty, setDifficulty] = useState(3);
  const [lastScheduled, setLastScheduled] = useState(null);
  const [results, setResults] = useState([]);
  const [saving, setSaving] = useState(false);
  const [revisionSessionId, setRevisionSessionId] = useState('');
  const [sessionStarting, setSessionStarting] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [plannedCount, setPlannedCount] = useState(0);
  const openedSessionRef = useRef('');
  const sessionKey = initialQueue.map((item) => item.id).join(',');

  useEffect(() => {
    if (sessionsQuery.isPending) return undefined;
    let active = true;
    if (!sessionKey) { setRevisionSessionId(''); setSessionStarting(false); return undefined; }
    const today = new Date().toISOString().slice(0, 10);
    const dueIds = sessionKey.split(',');
    const resumable = (sessionsQuery.data || []).find((session) => {
      if (session.status !== 'in_progress' || !String(session.createdAt || '').startsWith(today)) return false;
      const savedIds = (session.mistakeIds || []).map(String);
      return dueIds.every((id) => savedIds.includes(id)) && session.results.length < savedIds.length;
    });
    const mistakeIds = resumable ? resumable.mistakeIds.map(String) : dueIds;
    const openKey = resumable?._id || `${today}:${sessionKey}`;
    if (openedSessionRef.current === openKey) return undefined;
    openedSessionRef.current = openKey;
    const priorResults = resumable ? resumable.results.map((result) => {
      const cached = mistakes.find((item) => item.id === String(result.mistakeId) || item._id === String(result.mistakeId));
      return { id: String(result.mistakeId), code: cached?.code || `MIS-${String(result.mistakeId).slice(-6)}`, topic: cached?.topic || cached?.chapter || 'Previously reviewed question', correct: result.correct, intervalDays: cached?.intervalDays || 1, nextReviewDate: cached?.nextReviewAt || '' };
    }) : [];
    setResults(priorResults);
    setPlannedCount(mistakeIds.length);
    setSessionStarting(true); setSessionError(''); setRevisionSessionId('');
    studentApi.startRevisionSession({ idempotencyKey: resumable?.idempotencyKey || `${today}:${mistakeIds.join(',')}`, mistakeIds })
      .then((session) => { if (active) setRevisionSessionId(session._id); })
      .catch((error) => { if (active) setSessionError(error.message || 'Could not start this revision session.'); })
      .finally(() => { if (active) setSessionStarting(false); });
    return () => { active = false; };
  }, [sessionKey, sessionsQuery.data, sessionsQuery.isPending]);

  const finished = idx >= initialQueue.length;
  const current = !finished ? initialQueue[idx] : null;
  const pct = plannedCount ? Math.min(100, Math.round((results.length / plannedCount) * 100)) : 100;

  if (revisionQuery.isLoading) return <div className="space-y-5"><PageHeader eyebrow="REVISION / TODAY'S FIX" title="Daily Adaptive Revision" description="Loading the mistakes due for review today." /><ConsolePanel code="REVISION" title="Loading today's due questions…" /></div>;
  if (revisionQuery.isError) return <div className="space-y-5"><PageHeader eyebrow="REVISION / TODAY'S FIX" title="Daily Adaptive Revision" description="Could not load the due revision queue." /><ConsolePanel code="REVISION-ERROR" title="Revision queue unavailable"><p role="alert" className="text-sm text-status-error">{revisionQuery.error.message}</p></ConsolePanel></div>;

  const commitAttempt = async (correct) => {
    if (saving || !revisionSessionId) return;
    setSaving(true);
    try {
    const savedAttempt = await studentApi.attempt(current.id, { answer: userDraft.trim() || 'No written answer', correct, confidence, difficulty, sessionId: revisionSessionId });
    const sched = recordRevisionAttempt({
      mistakeId: current.id,
      correct,
      confidence,
      difficulty,
      schedule: savedAttempt.schedule,
      note: userDraft.trim() ? `Self-attempt logged (${correct ? 'Pass' : 'Miss'})` : undefined,
    });
    // A live revision can be returned by the API before the matching mistake
    // exists in the local notebook cache. The server attempt is already saved;
    // refresh the queue and avoid dereferencing a missing local schedule.
    if (!sched) {
      await queryClient.invalidateQueries({ queryKey: ['student-revision-today'] });
      pushToast({ title: 'Reattempt saved', message: 'Your revision queue was refreshed.', tone: 'success' });
      setIdx((i) => i + 1);
      setUserDraft('');
      setRevealed(false);
      return;
    }
    setLastScheduled({ ...sched, correct, code: current.code });
    setResults((prev) => [...prev, { id: current.id, code: current.code, topic: current.topic, correct, nextReviewDate: sched.nextReviewDate, intervalDays: sched.intervalDays }]);
    pushToast({
      title: correct ? `${current.code} reinforced` : `${current.code} requeued`,
      message: `Next review in ${sched.intervalDays} day(s) (${formatFullDate(sched.nextReviewDate)}).`,
      tone: correct ? 'success' : 'warning',
    });
    setIdx((i) => i + 1);
    setUserDraft('');
    setRevealed(false);
    setConfidence(3);
    setDifficulty(3);
    } catch (error) {
      pushToast({ title: 'Could not save revision', message: error.message, tone: 'error' });
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="REVISION / TODAY'S FIX"
        title="Daily Adaptive Revision"
        description="Recall the mechanism before revealing the reference answer. Your confidence rating calibrates the next spaced interval."
        badge={<Badge tone="signal">{results.length} / {plannedCount || initialQueue.length} completed</Badge>}
      />

      <ProgressBar value={pct} color={finished ? '#779984' : '#C47891'} height={5} showLabel />
      {sessionStarting && <p role="status" className="text-xs text-ink-muted">Opening a saved revision session…</p>}
      {sessionError && <p role="alert" className="text-xs text-status-error">{sessionError}</p>}

      {lastScheduled && !finished && (
        <div className="bg-surface border border-line px-4 py-2.5 flex items-center justify-between font-mono text-[11px]">
          <span className="text-ink-secondary">
            Saved <strong className="text-ink">{lastScheduled.code}</strong> ({lastScheduled.correct ? 'Correct' : 'Missed'})
          </span>
          <span className="text-cyan-intel inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Scheduled +{lastScheduled.intervalDays}d ({formatFullDate(lastScheduled.nextReviewDate)})
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          {finished ? (
            <ConsolePanel tick code="SESSION COMPLETE" title="Today's Fix Summary">
              <div className="py-4 space-y-6">
                <div className="grid grid-cols-3 gap-3 font-mono">
                  <div className="bg-elevated border border-line p-4">
                    <div className="text-[10px] uppercase text-ink-muted">Reviewed</div>
                    <div className="text-2xl text-ink mt-1">{results.length}</div>
                  </div>
                  <div className="bg-elevated border border-line p-4">
                    <div className="text-[10px] uppercase text-ink-muted">Accuracy</div>
                    <div className="text-2xl text-status-success mt-1">
                      {results.length ? Math.round((results.filter((r) => r.correct).length / results.length) * 100) : 100}%
                    </div>
                  </div>
                  <div className="bg-elevated border border-line p-4">
                    <div className="text-[10px] uppercase text-ink-muted">Reset to 24h</div>
                    <div className="text-2xl text-signal mt-1">{results.filter((r) => !r.correct).length}</div>
                  </div>
                </div>

                <div className="divide-y divide-line border border-line">
                  {results.map((r) => (
                    <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                      <span className="min-w-0 truncate">
                        <span className="font-mono text-signal mr-2">{r.code}</span>
                        <span className="text-ink">{r.topic}</span>
                      </span>
                      <span className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-cyan-intel">+{r.intervalDays}d</span>
                        <Badge tone={r.correct ? 'success' : 'error'}>{r.correct ? 'PASS' : 'MISS'}</Badge>
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 flex-wrap">
                  <Link to="/app/dashboard"><Button variant="primary" size="sm">Return to Overview <ArrowRight className="w-3.5 h-3.5" /></Button></Link>
                  <Link to="/app/revision/history"><Button variant="outline" size="sm">Inspect Revision History</Button></Link>
                </div>
              </div>
            </ConsolePanel>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <ConsolePanel
                  tick
                  code={`CARD 0${idx + 1} / 0${initialQueue.length}`}
                  title={`${current.code} · ${current.topic}`}
                  subtitle={`${SUBJECT_MAP[current.subjectId]?.name} · ${current.chapterId}`}
                  action={<Badge tone={current.severity === 'HIGH' ? 'signal' : 'warning'}>{CATEGORY_MAP[current.category]?.short}</Badge>}
                >
                  <div className="space-y-5">
                    <p className="font-serif text-[23px] leading-[1.35] text-ink">{current.question}</p>

                    <div>
                      <label className={labelClass}>Your Reattempt Working (Hidden Reference)</label>
                      <textarea
                        rows={3}
                        value={userDraft}
                        onChange={(e) => setUserDraft(e.target.value)}
                        placeholder="Write out the key step, formula, or answer before revealing..."
                        className={inputClass}
                      />
                    </div>

                    {!revealed ? (
                      <Button variant="primary" size="md" className="w-full min-h-11 px-5 shadow-md" onClick={() => setRevealed(true)}>
                        <Eye className="w-4 h-4" /> Reveal Reference Solution &amp; Diagnosis
                      </Button>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-5 border-t border-line pt-5"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="border-l-2 border-status-error bg-status-error/10 p-3.5">
                            <div className="label-tech text-status-error mb-1">Previous Slip</div>
                            <p className="text-xs text-ink leading-relaxed">{current.studentAnswer}</p>
                          </div>
                          <div className="border-l-2 border-status-success bg-status-success/10 p-3.5">
                            <div className="label-tech text-status-success mb-1">Correct Answer</div>
                            <p className="text-xs text-ink leading-relaxed">{current.correctAnswer}</p>
                          </div>
                        </div>

                        <div className="bg-elevated border border-line p-4 space-y-1.5">
                          <div className="label-tech text-cyan-intel">Diagnosis Anchor</div>
                          <StructuredText>{current.diagnosis}</StructuredText>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <div className={labelClass}>Confidence: {confidence} / 5</div>
                            <div className="flex gap-1.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setConfidence(n)}
                                  className={`w-9 h-9 font-mono text-xs border transition-colors ${confidence === n ? 'bg-signal text-navy-950 border-signal font-semibold' : 'bg-elevated border-line text-ink'}`}
                                >
                                  {n}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className={labelClass}>Perceived Difficulty: {difficulty} / 5</div>
                            <div className="flex gap-1.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setDifficulty(n)}
                                  className={`w-9 h-9 font-mono text-xs border transition-colors ${difficulty === n ? 'bg-cyan-intel text-navy-950 border-cyan-intel font-semibold' : 'bg-elevated border-line text-ink'}`}
                                >
                                  {n}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2.5 pt-2">
                          <Button variant="primary" size="md" disabled={saving || sessionStarting || !revisionSessionId} onClick={() => commitAttempt(true)}>
                            <CheckCircle2 className="w-4 h-4" /> Mark Correct &amp; Schedule
                          </Button>
                          <Button variant="danger" size="md" disabled={saving || sessionStarting || !revisionSessionId} onClick={() => commitAttempt(false)}>
                            <XCircle className="w-4 h-4" /> Mark Incorrect (Reset 24h)
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </ConsolePanel>
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Queue Rail */}
        <div className="xl:col-span-4 space-y-4">
          <ConsolePanel code="QUEUE" title="Session Stack" noPadding>
            <div className="divide-y divide-line">
              {initialQueue.map((item, i) => {
                const done = results.find((r) => r.id === item.id);
                const isActive = i === idx && !finished;
                return (
                  <div
                    key={item.id}
                    className={`px-4 py-3 flex items-center justify-between gap-2 text-xs ${isActive ? 'bg-elevated border-l-2 border-l-signal' : ''}`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-ink-muted">{item.code} · {item.chapterId}</div>
                      <div className={`truncate ${done ? 'line-through text-ink-muted' : 'text-ink'}`}>{item.topic}</div>
                    </div>
                    {done ? (
                      <Badge tone={done.correct ? 'success' : 'error'}>{done.correct ? 'OK' : 'MISS'}</Badge>
                    ) : isActive ? (
                      <Badge tone="signal">NOW</Badge>
                    ) : (
                      <span className="font-mono text-[10px] text-ink-muted">#{i + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </ConsolePanel>
          <div className="border border-line bg-surface p-4 text-xs text-ink-secondary space-y-2">
            <div className="label-tech text-cyan-intel flex items-center gap-1.5"><RotateCcw className="w-3 h-3" /> Scheduling Rule</div>
            <p className="leading-relaxed">
              Interval scaling uses correctness, confidence, and difficulty locally. Failed cards return in 24 hours; confident recalls scale up to 30 days.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
