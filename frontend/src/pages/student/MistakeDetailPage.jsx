import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RotateCcw, Pencil, Trash2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  PageHeader,
  ConsolePanel,
  Badge,
  Button,
  ConfirmDialog,
  Modal,
  inputClass,
  labelClass,
} from '@/components/ui/Primitives';
import { CATEGORY_MAP, SUBJECT_MAP, MISTAKE_CATEGORIES } from '@/constants/taxonomy';
import { formatFullDate } from '@/utils/helpers';
import { StructuredText } from '@/components/common/StructuredText';
import { studentApi } from '@/services/roleApi';

export function MistakeDetailPage() {
  const { mistakeId } = useParams();
  const navigate = useNavigate();
  const mistakes = useAppStore((s) => s.mistakes);
  const chapters = useAppStore((s) => s.chapters);
  const resolveMistake = useAppStore((s) => s.resolveMistake);
  const updateMistake = useAppStore((s) => s.updateMistake);
  const deleteMistake = useAppStore((s) => s.deleteMistake);
  const recordRevisionAttempt = useAppStore((s) => s.recordRevisionAttempt);
  const pushToast = useAppStore((s) => s.pushToast);

  const m = mistakes.find((item) => item.id === mistakeId);
  const sourcesQuery = useQuery({ queryKey: ['mistake-sources', mistakeId], queryFn: () => studentApi.mistakeSources(mistakeId), enabled: Boolean(m) });
  const [editOpen, setEditOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [draftDiag, setDraftDiag] = useState(m?.diagnosis || '');
  const [draftCat, setDraftCat] = useState(m?.category || 'CONCEPTUAL_GAP');

  if (!m) {
    return (
      <div className="py-16 text-center space-y-4">
        <div className="font-mono text-xs text-signal">RECORD NOT FOUND</div>
        <h2 className="font-serif text-3xl text-ink">Mistake {mistakeId} does not exist.</h2>
        <Button variant="outline" size="sm" onClick={() => navigate('/app/mistakes')}>
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Notebook
        </Button>
      </div>
    );
  }

  const chapter = chapters.find((c) => c.id === m.chapterId);
  const similar = mistakes.filter(
    (other) => other.id !== m.id && (other.chapterId === m.chapterId || other.category === m.category)
  ).slice(0, 3);

  const handleQuickReattempt = async (correct) => {
    try {
    await studentApi.attempt(m.id, { answer: 'Quick reattempt', correct });
    const sched = recordRevisionAttempt({ mistakeId: m.id, correct, confidence: correct ? 4 : 2, difficulty: m.difficulty || 3 });
    pushToast({
      title: correct ? 'Reattempt recorded (Correct)' : 'Reattempt recorded (Incorrect)',
      message: `Next review scheduled in ${sched?.intervalDays || 1} day(s).`,
      tone: correct ? 'success' : 'warning',
    });
    } catch (error) { pushToast({ title: 'Could not save reattempt', message: error.message, tone: 'error' }); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
        <Link to="/app/mistakes" className="hover:text-signal inline-flex items-center gap-1">
          <ArrowLeft className="w-3 h-3" /> Notebook
        </Link>
        <span>/</span>
        <span className="text-ink">{m.code}</span>
      </div>

      <PageHeader
        eyebrow={`${m.code} · ${SUBJECT_MAP[m.subjectId]?.name} · ${m.chapterId}`}
        badge={
          <Badge dot tone={m.status === 'RESOLVED' ? 'success' : m.status === 'IN_REVISION' ? 'warning' : 'error'}>
            {m.status.replace('_', ' ')}
          </Badge>
        }
        title={m.topic}
        description={`Source: ${m.source} · Captured ${formatFullDate(m.capturedAt)}`}
        actions={
          <>
            <Button variant="subtle" size="sm" onClick={() => { setDraftDiag(m.diagnosis); setDraftCat(m.category); setEditOpen(true); }}>
              <Pencil className="w-3.5 h-3.5" /> Edit Diagnosis
            </Button>
            {m.status !== 'RESOLVED' && (
              <Button variant="primary" size="sm" onClick={() => resolveMistake(m.id)}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
              </Button>
            )}
            <Button variant="danger" size="sm" onClick={() => setDelOpen(true)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Main */}
        <div className="xl:col-span-8 space-y-4">
          <ConsolePanel code="Q-01" title="Question Statement">
            {!!sourcesQuery.data?.length && <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{sourcesQuery.data.map((source, index) => <figure key={`${source.name}-${index}`} className="overflow-hidden rounded-xl border border-line bg-elevated"><img src={`data:${source.mimeType};base64,${source.data}`} alt={source.name || 'Original uploaded question'} className="max-h-96 w-full object-contain" /><figcaption className="border-t border-line px-3 py-2 text-xs text-ink-muted">{source.name || 'Uploaded source'}</figcaption></figure>)}</div>}
            <p className="font-serif text-[22px] leading-[1.35] text-ink">{m.question}</p>
            <div className="mt-3 text-xs text-ink-muted">Answer assessment: <span className="font-semibold text-ink-secondary">{m.answerAssessment || 'Unclear'}</span></div>
            {!!m.options?.length && <div className="mt-3 text-sm text-ink-secondary">Options: {m.options.join(' · ')}</div>}
            {!!m.equations?.length && <div className="mt-2 text-sm text-ink-secondary">Equations: {m.equations.join(' · ')}</div>}
            {!!m.diagramDescription && <div className="mt-2 text-sm text-ink-secondary">Diagram: {m.diagramDescription}</div>}
            {!!m.uncertaintyFlags?.length && <div className="mt-3 text-xs text-status-warning">Extraction notes: {m.uncertaintyFlags.join(' · ')}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              <div className="border-l-2 border-status-error bg-status-error/10 p-4">
                <div className="label-tech text-status-error mb-1">Original Student Attempt</div>
                <p className="text-[13px] text-ink leading-relaxed">{m.studentAnswer}</p>
              </div>
              <div className="border-l-2 border-status-success bg-status-success/10 p-4">
                <div className="label-tech text-status-success mb-1">Reference Answer</div>
                <p className="text-[13px] text-ink leading-relaxed">{m.correctAnswer}</p>
              </div>
            </div>
          </ConsolePanel>

          <ConsolePanel tick code="DIAG / SIM" title="Diagnosis & Step Explanation" subtitle="Human-editable hypothesis">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <Badge tone="signal">{CATEGORY_MAP[m.category]?.code} · {CATEGORY_MAP[m.category]?.label}</Badge>
              <Badge tone="cyan">{m.severity} IMPACT</Badge>
            </div>
            <StructuredText className="mb-4" >{m.diagnosis}</StructuredText>
            <div className="border-t border-line pt-4">
              <div className="label-tech text-ink-muted mb-1.5">Resolution Walkthrough</div>
              <StructuredText>{m.explanation}</StructuredText>
            </div>
            {!!m.stepByStepSolution && <div className="border-t border-line pt-4 mt-4">
              <div className="label-tech text-ink-muted mb-1.5">Step-by-step solution</div>
              <StructuredText>{m.stepByStepSolution}</StructuredText>
            </div>}
            <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-line">
              {(m.relatedConcepts || []).map((c) => (
                <Badge key={c} tone="neutral">{c}</Badge>
              ))}
            </div>
          </ConsolePanel>

          <ConsolePanel code="HIST" title="Attempt History" noPadding>
            <div className="divide-y divide-line">
              {(m.attemptHistory || []).map((a, idx) => (
                <div key={`${a.date}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-ink-muted">{formatFullDate(a.date)}</span>
                    <span className="text-ink">{a.note}</span>
                  </div>
                  <Badge tone={a.result === 'CORRECT' ? 'success' : 'error'}>{a.result}</Badge>
                </div>
              ))}
            </div>
          </ConsolePanel>
        </div>

        {/* Right Contextual Rail */}
        <div className="xl:col-span-4 space-y-4">
          <ConsolePanel code="REV" title="Revision Schedule & Reattempt">
            <div className="grid grid-cols-2 gap-2.5 mb-4 font-mono">
              <div className="bg-elevated border border-line p-3">
                <div className="text-[9px] uppercase text-ink-muted">Next Review</div>
                <div className="text-sm text-cyan-intel mt-0.5">{formatFullDate(m.nextReviewDate)}</div>
              </div>
              <div className="bg-elevated border border-line p-3">
                <div className="text-[9px] uppercase text-ink-muted">Interval</div>
                <div className="text-sm text-ink mt-0.5">{m.intervalDays || 1} day(s)</div>
              </div>
            </div>
            <div className="space-y-2">
              <Button variant="primary" size="sm" className="w-full" onClick={() => handleQuickReattempt(true)}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Reattempted — Correct
              </Button>
              <Button variant="outline" size="sm" className="w-full" onClick={() => handleQuickReattempt(false)}>
                <RotateCcw className="w-3.5 h-3.5" /> Reattempted — Missed
              </Button>
            </div>
          </ConsolePanel>

          {chapter && (
            <ConsolePanel code="CH" title="Mapped Chapter">
              <Link to={`/app/mastery/${chapter.id}`} className="block group">
                <div className="font-mono text-[10px] text-signal">{chapter.id}</div>
                <div className="font-serif text-xl text-ink group-hover:text-signal mt-0.5">{chapter.name}</div>
                <div className="font-mono text-[11px] text-ink-muted mt-1">
                  Mastery {chapter.mastery}% · Retention {chapter.retention}%
                </div>
              </Link>
            </ConsolePanel>
          )}

          <ConsolePanel code="REL" title="Similar Mistakes" noPadding>
            <div className="divide-y divide-line">
              {similar.map((s) => (
                <Link key={s.id} to={`/app/mistakes/${s.id}`} className="block px-4 py-3 hover:bg-elevated/60">
                  <div className="font-mono text-[9px] text-cyan-intel">{s.code} · {s.chapterId}</div>
                  <div className="text-xs text-ink font-medium truncate mt-0.5">{s.topic}</div>
                </Link>
              ))}
            </div>
          </ConsolePanel>
        </div>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Diagnosis & Category"
        code={m.code}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                studentApi.updateMistake(m.id, { diagnosis: draftDiag, category: ({ CONCEPTUAL_GAP: 'concept_gap', MISINTERPRETATION: 'silly_mistake', CALCULATION_ERROR: 'silly_mistake', FORMULA_RECALL: 'forgot_formula', TIME_PRESSURE: 'ran_out_of_time' })[draftCat] || 'concept_gap' }).catch((error) => pushToast({ title: 'Could not save changes', message: error.message, tone: 'error' }));
                updateMistake(m.id, { diagnosis: draftDiag, category: draftCat });
                setEditOpen(false);
              }}
            >
              Save Override
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Error Category</label>
            <select value={draftCat} onChange={(e) => setDraftCat(e.target.value)} className={inputClass}>
              {MISTAKE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Diagnosis Note</label>
            <textarea rows={4} value={draftDiag} onChange={(e) => setDraftDiag(e.target.value)} className={inputClass} />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={delOpen}
        onClose={() => setDelOpen(false)}
        onConfirm={() => {
          studentApi.deleteMistake(m.id).catch((error) => pushToast({ title: 'Could not delete mistake', message: error.message, tone: 'error' }));
          deleteMistake(m.id);
          navigate('/app/mistakes');
        }}
        title={`Delete ${m.code}?`}
        message="This record will be removed from your local notebook immediately."
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
