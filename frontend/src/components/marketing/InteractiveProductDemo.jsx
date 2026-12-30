import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, RotateCcw, ArrowRight, Sparkles, AlertTriangle, Calendar } from 'lucide-react';
import { cn } from '@/utils/helpers';

const DEMO_QUESTIONS = [
  {
    id: 'demo-phy',
    code: 'PHY-12-03',
    subject: 'Physics · Electromagnetic Induction',
    question:
      'A conducting ring falls vertically toward the north pole of a fixed bar magnet. Viewed from above, what is the induced current direction before crossing the magnet?',
    studentAttempt: 'Clockwise — aligned the induced field with the downward external field B.',
    correctAnswer: 'Counter-clockwise — opposes the increasing downward flux with an upward north pole.',
    category: 'Conceptual Gap',
    catCode: 'ERR-01',
    severity: 'High Impact',
    diagnosis:
      'Opposed the static field vector B instead of the time rate of change of magnetic flux (dΦ/dt). Approaching flux increases downward, triggering an opposing upward field.',
    schedule: [
      { step: 'Day 0', note: 'Active recall on right-hand curl rule' },
      { step: 'Day 1', note: 'Reattempt receding-magnet mirror case' },
      { step: 'Day 4', note: 'Mixed EMI polarity check (timed)' },
    ],
    baseMastery: 41,
    improvedMastery: 54,
  },
  {
    id: 'demo-mth',
    code: 'MTH-12-02',
    subject: 'Mathematics · Definite Integration',
    question:
      'Evaluate ∫₀^(π/2) [sin³(x) / (sin³(x) + cos³(x))] dx.',
    studentAttempt: 'π/2 — computed 2I correctly via King’s property, omitted final division by 2.',
    correctAnswer: 'π/4.',
    category: 'Calculation Error',
    catCode: 'ERR-02',
    severity: 'Moderate',
    diagnosis:
      'Valid symmetry transform produced 2I = π/2. Error occurred strictly in transcription of the final step. Sanity check: mean integrand height is ~0.5 across width π/2.',
    schedule: [
      { step: 'Day 0', note: 'Add bounding sanity check line' },
      { step: 'Day 2', note: 'Reattempt cosine symmetry variant' },
      { step: 'Day 6', note: 'Include inside mixed calculus drill' },
    ],
    baseMastery: 46,
    improvedMastery: 57,
  },
  {
    id: 'demo-chm',
    code: 'CHM-12-04',
    subject: 'Chemistry · Aldehydes & Ketones',
    question:
      'Which reagent drives Cannizzaro disproportionation in benzaldehyde without triggering Aldol condensation?',
    studentAttempt: 'Dilute NaOH at room temperature.',
    correctAnswer: 'Concentrated NaOH (~50%) with gentle heating.',
    category: 'Formula / Condition Recall',
    catCode: 'ERR-03',
    severity: 'High Impact',
    diagnosis:
      'Conflated dilute base (enolate generation in α-H aldehydes) with concentrated alkali needed for irreversible hydride transfer in non-α-H aldehydes.',
    schedule: [
      { step: 'Day 0', note: 'α-hydrogen decision fork card' },
      { step: 'Day 1', note: 'Crossed Cannizzaro comparison' },
      { step: 'Day 3', note: 'Rapid reagent recognition drill' },
    ],
    baseMastery: 44,
    improvedMastery: 56,
  },
];

export function InteractiveProductDemo() {
  const [selectedId, setSelectedId] = useState(DEMO_QUESTIONS[0].id);
  const [stage, setStage] = useState('attempt'); // 'attempt' | 'diagnosed' | 'reattempted'
  const q = DEMO_QUESTIONS.find((d) => d.id === selectedId) || DEMO_QUESTIONS[0];

  const handleSelect = (id) => {
    setSelectedId(id);
    setStage('attempt');
  };

  const currentMastery = stage === 'reattempted' ? q.improvedMastery : q.baseMastery;

  return (
    <div className="overflow-hidden rounded-3xl border border-charcoal/15 bg-ivory-50 text-charcoal shadow-editorial">
      {/* Top Question Selector Strip */}
      <div className="border-b border-charcoal/15 bg-ivory-200 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {DEMO_QUESTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 font-mono text-[10px] border transition-colors',
                item.id === selectedId
                  ? 'bg-charcoal text-ivory-100 border-charcoal'
                  : 'bg-ivory-100 text-charcoal/75 border-charcoal/20 hover:border-charcoal'
              )}
            >
              {item.code}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-signal font-medium">
          Interactive Sandbox · Simulated Output
        </span>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-charcoal/15">
        {/* Left: Question & Student Error */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal/65">
              <span>{q.subject}</span>
              <span className="px-2 py-0.5 border border-charcoal/20 bg-ivory-100">{q.code}</span>
            </div>

            <h3 className="font-serif text-2xl sm:text-[26px] leading-[1.28] text-charcoal">
              {q.question}
            </h3>

            <div className="border-l-2 border-status-error bg-status-error/10 px-4 py-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#B96B77] mb-1">
                Student Incorrect Attempt
              </div>
              <p className="text-[13px] text-charcoal leading-relaxed">{q.studentAttempt}</p>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-charcoal/15">
            {stage === 'attempt' && (
              <button
                type="button"
                onClick={() => setStage('diagnosed')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.1em] hover:bg-navy-850 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-signal" />
                Reveal Simulated AI Diagnosis
              </button>
            )}
            {stage === 'diagnosed' && (
              <button
                type="button"
                onClick={() => setStage('reattempted')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-signal text-navy-950 font-mono text-[11px] uppercase tracking-[0.1em] font-semibold hover:bg-[#D394A6] transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Simulate Correct Reattempt
              </button>
            )}
            {stage === 'reattempted' && (
              <button
                type="button"
                onClick={() => setStage('attempt')}
                className="inline-flex items-center gap-2 px-4 py-2 border border-charcoal/30 text-charcoal font-mono text-[11px] uppercase tracking-[0.1em] hover:border-charcoal transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Step
              </button>
            )}
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-charcoal/60 ml-auto">
              Step {stage === 'attempt' ? '01' : stage === 'diagnosed' ? '02' : '03'} / 03
            </span>
          </div>
        </div>

        {/* Right: Diagnosis, Schedule & Mastery Shift */}
        <div className="lg:col-span-5 rounded-none bg-navy-950 text-ash p-6 sm:p-7 flex flex-col justify-between gap-6">
          <AnimatePresence mode="wait">
            {stage === 'attempt' ? (
              <motion.div
                key="locked"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="my-auto py-8 text-center space-y-3"
              >
                <div className="w-10 h-10 border border-navy-700 bg-navy-900 mx-auto flex items-center justify-center text-signal">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-ash">
                  Diagnosis Standing By
                </div>
                <p className="text-xs text-slateink max-w-xs mx-auto leading-relaxed">
                  Click &ldquo;Reveal Simulated AI Diagnosis&rdquo; to inspect chapter mapping, root-cause taxonomy, and spaced revision intervals.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="revealed"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-navy-700">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-signal">
                    {q.catCode} · {q.category}
                  </span>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-navy-700 text-cyan-intel">
                    {q.severity}
                  </span>
                </div>

                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-slateink mb-1">
                    Simulated Root-Cause Diagnosis
                  </div>
                  <p className="text-[12.5px] text-ash/90 leading-relaxed">{q.diagnosis}</p>
                </div>

                <div className="bg-navy-900 border border-navy-700 p-3">
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-status-success mb-1">
                    Reference Resolution
                  </div>
                  <p className="text-xs text-ash leading-relaxed">{q.correctAnswer}</p>
                </div>

                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-slateink mb-2 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 text-cyan-intel" /> Recommended Revision Schedule
                  </div>
                  <div className="space-y-1.5">
                    {q.schedule.map((s, i) => (
                      <div key={s.step} className="flex items-center gap-2.5 text-[11px]">
                        <span className="font-mono text-[10px] text-cyan-intel w-12 shrink-0">{s.step}</span>
                        <ArrowRight className="w-3 h-3 text-navy-600 shrink-0" />
                        <span className={cn(i === 0 && stage === 'reattempted' ? 'line-through text-slateink/60' : 'text-slateink')}>
                          {s.note}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live Mastery Readout */}
          <div className="pt-4 border-t border-navy-700">
            <div className="flex items-center justify-between font-mono text-[10px] mb-1.5">
              <span className="uppercase tracking-[0.12em] text-slateink">Chapter Mastery ({q.code})</span>
              <span className="tabular-nums">
                <strong className={stage === 'reattempted' ? 'text-status-success' : 'text-ash'}>
                  {currentMastery}%
                </strong>
                {stage === 'reattempted' && (
                  <span className="text-status-success ml-1.5">(+{q.improvedMastery - q.baseMastery}%)</span>
                )}
              </span>
            </div>
            <div className="h-2 bg-navy-850 overflow-hidden">
              <motion.div
                className="h-full"
                initial={false}
                animate={{
                  width: `${currentMastery}%`,
                  backgroundColor: stage === 'reattempted' ? '#779984' : '#B96B77',
                }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
