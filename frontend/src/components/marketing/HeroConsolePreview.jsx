import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, BookOpen, Check, RotateCcw } from 'lucide-react';

const STEPS = [
  { title: 'Capture', text: 'Keep the question and your original approach together, so you can see exactly where your thinking began.', icon: BookOpen },
  { title: 'Understand', text: 'Work out whether the gap came from a missing idea, a calculation, or the way you read the question.', icon: ArrowDownRight },
  { title: 'Revisit', text: 'Return to the idea later and try it from memory before checking the explanation again.', icon: RotateCcw },
];

export function HeroConsolePreview() {
  const [activeStep, setActiveStep] = useState(0);
  const ActiveIcon = STEPS[activeStep].icon;

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#211B23] shadow-[0_24px_70px_rgba(0,0,0,.3)]">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-7">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#C47891]/12 text-[#D49AAE]"><BookOpen className="h-4 w-4" /></span>
        <div><div className="text-[13px] font-semibold text-[#F3EEF3]">A more thoughtful way to study</div><div className="mt-0.5 text-[11px] text-[#B9AEBB]">A simple loop that turns practice into progress</div></div>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-[0.9fr_1.1fr] sm:gap-5 sm:p-6">
        <div className="space-y-1" role="tablist" aria-label="Study process">
          {STEPS.map(({ title, icon: Icon }, index) => <button key={title} type="button" role="tab" aria-selected={activeStep === index} onClick={() => setActiveStep(index)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${activeStep === index ? 'bg-white/[0.055] text-[#F3EEF3]' : 'text-[#B9AEBB] hover:bg-white/[0.025] hover:text-[#E5DCE6]'}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${activeStep === index ? 'border-[#C47891]/35 bg-[#C47891]/10 text-[#D49AAE]' : 'border-white/[0.08] bg-[#2B2630] text-[#948897]'}`}><Icon className="h-3.5 w-3.5" /></span>
            <span className="min-w-0 flex-1 text-[12px] font-semibold">{title}</span>
            {activeStep === index && <Check className="h-3.5 w-3.5 text-[#AAB8A7]" />}
          </button>)}
        </div>

        <div className="flex min-h-[190px] flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#18151A]/55 p-5 sm:min-h-[216px] sm:p-6" role="tabpanel" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={activeStep} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
              <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold text-[#C4AFCB]"><ActiveIcon className="h-3.5 w-3.5" /> A PRACTICAL STUDY LOOP</div>
              <h3 className="font-serif text-[22px] leading-tight text-[#F3EEF3]">{STEPS[activeStep].title}</h3>
              <p className="mt-2 text-[12px] leading-relaxed text-[#B9AEBB]">{STEPS[activeStep].text}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex items-center gap-1.5" aria-hidden="true">{STEPS.map((step, index) => <span key={step.title} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${index <= activeStep ? 'bg-[#C47891]' : 'bg-white/[0.1]'}`} />)}</div>
        </div>
      </div>
    </div>
  );
}
