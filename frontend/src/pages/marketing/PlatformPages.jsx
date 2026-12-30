import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SectionLabel } from '@/components/ui/Primitives';
import { cn } from '@/utils/helpers';

function MarketingSubHero({ eyebrow, title, description, ctaTo = '/app/dashboard', ctaLabel = 'Open workspace', tone = 'navy' }) {
  const isLight = tone === 'ivory';
  return (
    <section className={cn('border-b', isLight ? 'band-ivory border-ivory-300' : 'band-navy border-navy-700 bg-grid-dark bg-grid')}>
      <div className="max-w-[1380px] mx-auto px-5 lg:px-8 py-16 lg:py-20">
        <div className="max-w-3xl space-y-5">
          <SectionLabel tone={isLight ? 'light' : 'dark'}>{eyebrow}</SectionLabel>
          <h1 className={cn('font-serif text-[40px] sm:text-[52px] leading-[1.06] tracking-[-0.025em]', isLight ? 'text-charcoal' : 'text-ash')}>
            {title}
          </h1>
          <p className={cn('text-[15px] sm:text-base leading-relaxed max-w-2xl', isLight ? 'text-charcoal/75' : 'text-slateink')}>
            {description}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-[13px] font-semibold text-[#1a161c] transition-colors hover:bg-signal-muted"
            >
              {ctaLabel} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PlatformOverviewPage() {
  const modules = [
    { name: 'Mistake notes', route: '/platform/mistake-intelligence', desc: 'Keep a question, your approach, and what you learned together.' },
    { name: 'Revision', route: '/platform/revision-engine', desc: 'Return to fragile ideas and practise recalling them.' },
    { name: 'Chapter progress', route: '/platform/chapter-mastery', desc: 'Keep your syllabus in view and choose a useful next topic.' },
    { name: 'Exam preparation', route: '/platform/exam-readiness', desc: 'Connect upcoming exams to the work that still needs attention.' },
  ];
  return <div>
    <MarketingSubHero eyebrow="Platform" title="A calmer place to learn from your practice." description="Bring mistakes, revision, chapter progress, and exam preparation into one focused study workspace." />
    <section className="band-ivory py-16 sm:py-20"><div className="mx-auto grid max-w-[1120px] gap-4 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
      {modules.map((item) => <Link key={item.name} to={item.route} className="group rounded-2xl border border-charcoal/15 bg-ivory-50 p-6 shadow-paper transition-all hover:-translate-y-1 hover:bg-navy-950 hover:shadow-editorial"><h2 className="font-serif text-2xl text-charcoal group-hover:text-ash">{item.name}</h2><p className="mt-3 text-[13px] leading-relaxed text-charcoal/70 group-hover:text-slateink">{item.desc}</p><span className="mt-6 inline-flex items-center gap-1.5 text-[12px] font-semibold text-signal">Explore <ArrowRight className="h-3.5 w-3.5" /></span></Link>)}
    </div></section>
  </div>;
}

export function MistakeIntelligencePage() {
  return <div>
    <MarketingSubHero eyebrow="Mistake intelligence" title="Understand why an answer went wrong." description="Keep the question, your original thinking, and what you learned together so the next attempt has a clear purpose." ctaTo="/app/mistakes/capture" ctaLabel="Capture a mistake" />
    <section className="band-ivory py-16 sm:py-20"><div className="mx-auto grid max-w-[1120px] gap-10 px-5 sm:grid-cols-3 lg:px-8">
      {[['Keep the context', 'Save the question with your own attempt and the idea you were trying to use.'], ['Name the cause', 'Separate a concept gap from a calculation slip or a rushed read.'], ['Return with a plan', 'Give every mistake a next step that makes sense for your study routine.']].map(([title, text]) => <article key={title} className="border-t border-charcoal/20 pt-5"><h2 className="font-serif text-2xl text-charcoal">{title}</h2><p className="mt-3 text-sm leading-relaxed text-charcoal/70">{text}</p></article>)}
    </div></section>
  </div>;
}

export function RevisionEnginePage() {
  return <div>
    <MarketingSubHero eyebrow="Revision" title="Come back to a concept while it can still use your attention." description="A focused review queue helps you practise active recall without making you sort through an entire notebook first." ctaTo="/app/revision/today" ctaLabel="Open today's review" />
    <section className="band-ivory py-16 sm:py-20"><div className="mx-auto grid max-w-[1120px] gap-10 px-5 sm:grid-cols-3 lg:px-8">
      {[['Choose one idea', 'Bring a single unresolved concept into focus instead of opening another long task list.'], ['Try from memory', 'Work the question again before looking at the explanation.'], ['Build a steady rhythm', 'Return to difficult material over time and let familiar ideas take less space.']].map(([title, text]) => <article key={title} className="border-t border-charcoal/20 pt-5"><h2 className="font-serif text-2xl text-charcoal">{title}</h2><p className="mt-3 text-sm leading-relaxed text-charcoal/70">{text}</p></article>)}
    </div></section>
  </div>;
}

export function ChapterMasteryPage() {
  return <div>
    <MarketingSubHero eyebrow="Chapter mastery" title="See where to spend your next study session." description="Keep your syllabus in view and make it easier to choose what needs attention, what is improving, and what can wait." ctaTo="/app/mastery" ctaLabel="Review your chapters" />
    <section className="band-ivory py-16 sm:py-20"><div className="mx-auto grid max-w-[1120px] gap-10 px-5 sm:grid-cols-3 lg:px-8">
      {[['Keep chapters together', 'Browse progress by subject and syllabus rather than scattered notes.'], ['Spot fragile topics', 'Use recent practice and revision to see which ideas need another pass.'], ['Make a smaller plan', 'Choose a manageable next step and keep the rest of the syllabus in perspective.']].map(([title, text]) => <article key={title} className="border-t border-charcoal/20 pt-5"><h2 className="font-serif text-2xl text-charcoal">{title}</h2><p className="mt-3 text-sm leading-relaxed text-charcoal/70">{text}</p></article>)}
    </div></section>
  </div>;
}

export function ExamReadinessPage() {
  return <div>
    <MarketingSubHero eyebrow="Exam preparation" title="Prepare with a clearer sense of what is ready." description="Bring upcoming exams, chapter progress, and unresolved mistakes into one practical view so your study time has direction." ctaTo="/app/intelligence/readiness" ctaLabel="Review readiness" />
    <section className="band-ivory py-16 sm:py-20"><div className="mx-auto grid max-w-[1120px] gap-10 px-5 sm:grid-cols-3 lg:px-8">
      {[['Start with the date', 'Keep the next exam visible while shaping a realistic study plan.'], ['Review the weak links', 'Spend time on the chapters and mistakes most likely to hold you back.'], ['Adjust as you learn', 'Let new practice and revision change what deserves your attention.']].map(([title, text]) => <article key={title} className="border-t border-charcoal/20 pt-5"><h2 className="font-serif text-2xl text-charcoal">{title}</h2><p className="mt-3 text-sm leading-relaxed text-charcoal/70">{text}</p></article>)}
    </div></section>
  </div>;
}
