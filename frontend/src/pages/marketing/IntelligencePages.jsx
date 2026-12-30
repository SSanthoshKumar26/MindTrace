import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SectionLabel } from '@/components/ui/Primitives';

function IntelligencePage({ eyebrow, title, description, points, to, action }) {
  return <div>
    <section className="band-navy border-b border-navy-700">
      <div className="mx-auto max-w-[1120px] px-5 py-16 sm:py-20 lg:px-8">
        <div className="max-w-3xl">
          <SectionLabel>{eyebrow}</SectionLabel>
          <h1 className="mt-3 font-serif text-[38px] leading-[1.12] tracking-[-0.025em] text-ash sm:text-[50px]">{title}</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slateink">{description}</p>
          <Link to={to} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-3 text-[13px] font-semibold text-[#1a161c] transition-colors hover:bg-signal-muted">{action}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
    <section className="band-ivory py-14 sm:py-18">
      <div className="mx-auto grid max-w-[1120px] gap-8 px-5 sm:grid-cols-3 sm:gap-10 lg:px-8">
        {points.map(([heading, text]) => <article key={heading} className="border-t border-charcoal/20 pt-4"><h2 className="font-serif text-2xl text-charcoal">{heading}</h2><p className="mt-3 text-sm leading-relaxed text-charcoal/70">{text}</p></article>)}
      </div>
    </section>
  </div>;
}

export function MistakeDnaPublicPage() {
  return <IntelligencePage eyebrow="Mistake patterns" title="Notice when the same kind of mistake keeps returning." description="A useful review begins with the cause of an error. Group similar slips so you can work on the habit behind them." to="/app/intelligence/mistake-dna" action="Review patterns" points={[
    ['Look for repetition', 'See whether the same kind of misunderstanding or rushed step appears again.'],
    ['Keep the context', 'Connect an error to the chapter and the original question that exposed it.'],
    ['Choose a response', 'Turn a recurring pattern into one practical change for your next attempt.'],
  ]} />;
}

export function AcademicDigitalTwinPage() {
  return <IntelligencePage eyebrow="Learning record" title="Keep a clearer picture of how your study is going." description="Bring chapter progress, review habits, and exam plans into a record you can understand and update as you learn." to="/app/intelligence/readiness" action="Open your learning overview" points={[
    ['Your chapters', 'Keep subject and topic progress together in one place.'],
    ['Your review rhythm', 'See which ideas you have revisited and which still feel uncertain.'],
    ['Your next priorities', 'Use what you know today to choose what deserves attention next.'],
  ]} />;
}

export function KnowledgeGraphPublicPage() {
  return <IntelligencePage eyebrow="Connected learning" title="Understand how one idea supports another." description="When a question feels difficult, the missing piece may sit earlier in the syllabus. Follow the connection and review the prerequisite first." to="/app/mastery" action="Browse chapters" points={[
    ['Find the earlier idea', 'Trace a difficult topic back to the concepts it depends on.'],
    ['Review in order', 'Strengthen the foundation before returning to more advanced work.'],
    ['Build useful links', 'Keep related topics close so practice makes sense across chapters.'],
  ]} />;
}
