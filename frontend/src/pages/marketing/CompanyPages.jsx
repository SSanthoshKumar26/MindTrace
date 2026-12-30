import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check, ChevronDown, Search, CheckCircle2, Mail, MapPin, Clock } from 'lucide-react';
import { SectionLabel, Modal } from '@/components/ui/Primitives';
import { FAQ_ITEMS, RESOURCE_ARTICLES } from '@/data/mockStudyPlans';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/helpers';

export function HowItWorksPage() {
  const steps = [
    { n: '01', title: 'Set Your Academic Profile', desc: 'Select your class level, board, subjects, target exams, and daily study window during onboarding.' },
    { n: '02', title: 'Log Mistakes After Every Test', desc: 'Upload photos or PDFs, or type manually inside the Mistake Capture Studio.' },
    { n: '03', title: 'Verify Diagnosis & Taxonomy', desc: 'Review the suggested chapter code and root-cause category. Edit freely whenever you disagree.' },
    { n: '04', title: "Clear Today's Fix Queue", desc: 'Reattempt hidden solutions daily, rate confidence (1–5), and let intervals expand automatically.' },
    { n: '05', title: 'Track Mastery & Mistake DNA', desc: 'Watch weak chapters shift from critical to stable while cross-chapter patterns drop across mocks.' },
    { n: '06', title: 'Activate the Seven-Day Rescue', desc: 'During exam week, lock onto prioritized recovery tasks without overwhelming marathon schedules.' },
  ];
  return (
    <div>
      <section className="band-navy border-b border-navy-700 bg-grid-dark bg-grid py-16 lg:py-20">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 space-y-5">
          <SectionLabel index="GUIDE">HOW IT WORKS</SectionLabel>
          <h1 className="font-serif text-[42px] sm:text-[54px] leading-[1.06] text-ash max-w-3xl">
            From onboarding to exam morning in six repeatable steps.
          </h1>
          <p className="text-base text-slateink max-w-2xl">
            A calm, disciplined routine taking 10–15 minutes after each mock test and 20 minutes of targeted revision per day.
          </p>
        </div>
      </section>
      <section className="band-ivory py-20">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-charcoal/20">
          {steps.map((s) => (
            <div key={s.n} className="p-8 border-r border-b border-charcoal/20 bg-ivory-50 space-y-3">
              <div className="font-mono text-xs text-signal font-semibold">{s.n}</div>
              <h2 className="font-serif text-2xl text-charcoal">{s.title}</h2>
              <p className="text-sm text-charcoal/75 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 mt-12 flex gap-3 flex-wrap">
          <Link to="/register" className="inline-flex items-center gap-2 px-5 py-3 bg-charcoal text-ivory-100 text-[13px] font-semibold">
            Start Onboarding Preview <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/app/dashboard" className="inline-flex items-center gap-2 px-5 py-3 border border-charcoal/30 text-charcoal text-[13px] font-medium">
            Explore Live Console
          </Link>
        </div>
      </section>
    </div>
  );
}

export function AboutPage() {
  return (
    <div>
      <section className="band-navy border-b border-navy-700 bg-grid-dark bg-grid py-16 lg:py-20">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 space-y-5">
          <SectionLabel index="ABT.01">ABOUT MINDTRACE</SectionLabel>
          <h1 className="font-serif text-[42px] sm:text-[54px] leading-[1.06] text-ash max-w-4xl">
            Built around one conviction: honest error analysis outperforms endless repetition.
          </h1>
          <p className="text-base text-slateink max-w-2xl leading-relaxed">
            MindTrace is a concept and frontend product architecture for an AI-assisted mistake notebook and exam readiness console. No fabricated metrics or invented company history appear on this page.
          </p>
        </div>
      </section>

      <section className="band-ivory border-b border-ivory-300 py-20">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-4">
            <SectionLabel index="01" tone="light">VISION &amp; MISSION</SectionLabel>
            <h2 className="font-serif text-3xl text-charcoal">Turn every student&apos;s personal mistake history into durable clarity.</h2>
            <p className="text-sm text-charcoal/75 leading-relaxed">
              Students routinely lose avoidable marks from the exact same misunderstandings across multiple mock tests. Our mission is to give learners calm, instrument-grade visibility into why errors occur and what to revise next—without hype, dark patterns, or intrusive surveillance.
            </p>
          </div>
          <div className="space-y-4">
            <SectionLabel index="02" tone="light">PRODUCT PHILOSOPHY</SectionLabel>
            <ul className="space-y-3 text-sm text-charcoal/80 border-t border-charcoal/15 pt-4">
              <li><strong className="font-mono text-xs text-signal mr-2">01</strong>Clarity over gamified streaks or noisy distractions.</li>
              <li><strong className="font-mono text-xs text-signal mr-2">02</strong>Human-overridable AI hypotheses, never opaque black boxes.</li>
              <li><strong className="font-mono text-xs text-signal mr-2">03</strong>Consent-scoped guardian summaries protecting student privacy.</li>
              <li><strong className="font-mono text-xs text-signal mr-2">04</strong>Forecast uncertainty communicated honestly as ranges.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="band-stone border-b border-ivory-300 py-20" id="careers">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-2">
              <SectionLabel index="03" tone="light">TEAM &amp; ROADMAP</SectionLabel>
              <h2 className="font-serif text-3xl text-charcoal">Transparent placeholders until official launch.</h2>
              <p className="text-xs text-charcoal/70 leading-relaxed">
                Individual biographies and role listings are intentionally left as placeholders so no identities are fabricated.
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 border-t border-l border-charcoal/20">
              {['Product & Learning Design', 'Frontend & Systems Engineering', 'Curriculum & AI Governance'].map((role) => (
                <div key={role} className="p-6 border-r border-b border-charcoal/20 bg-ivory-50 space-y-2">
                  <div className="font-mono text-[10px] uppercase text-charcoal/55">Placeholder Slot</div>
                  <div className="font-serif text-xl text-charcoal">{role}</div>
                  <p className="text-xs text-charcoal/65">To be published prior to production release.</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-charcoal/20 bg-ivory-50 p-6 grid grid-cols-1 sm:grid-cols-4 gap-6 font-mono text-xs">
            {[
              ['Phase 1 (Current)', 'Complete React + Vite UI & Interactive Preview'],
              ['Phase 2', 'Node.js + Express API, Auth & DB Persistence'],
              ['Phase 3', 'Real OCR & Guardrailed Diagnosis Pipeline'],
              ['Phase 4', 'School Pilot Onboarding & Minor Consent Audits'],
            ].map(([p, d]) => (
              <div key={p} className="space-y-1">
                <div className="text-signal uppercase text-[10px]">{p}</div>
                <div className="font-sans text-[13px] text-charcoal">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function PricingPage() {
  return (
    <div className="min-h-[60vh]">
      <section className="band-navy border-b border-navy-700 py-16 lg:py-20">
        <div className="mx-auto max-w-[1000px] space-y-5 px-5 lg:px-8">
          <SectionLabel index="ACCESS.01">ACCOUNT ACCESS</SectionLabel>
          <h1 className="font-serif text-[42px] leading-tight text-ash">Use MindTrace with your account.</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slateink">Paid plans and online checkout are not available. Sign in to continue to your assigned workspace, or create a student or parent account.</p>
          <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-ivory-100 px-5 py-3 text-sm font-semibold text-charcoal">Create an account <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}

export function FaqPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id);

  const categories = useMemo(() => ['All', ...new Set(FAQ_ITEMS.map((f) => f.category))], []);
  const filtered = FAQ_ITEMS.filter((f) => {
    const matchCat = category === 'All' || f.category === category;
    const matchQ = !query || f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div>
      <section className="band-navy border-b border-navy-700 py-16">
        <div className="max-w-[1000px] mx-auto px-5 lg:px-8 space-y-5">
          <SectionLabel index="FAQ.01">SEARCHABLE KNOWLEDGE BASE</SectionLabel>
          <h1 className="font-serif text-[42px] text-ash">Frequently Asked Questions</h1>
          <div className="relative max-w-lg">
            <Search className="w-4 h-4 text-slateink absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search methodology, AI, privacy, pricing..."
              className="w-full bg-navy-900 border border-navy-700 pl-9 pr-4 py-2.5 text-sm text-ash focus:border-signal focus:outline-none"
            />
          </div>
        </div>
      </section>
      <section className="band-ivory py-16">
        <div className="max-w-[1000px] mx-auto px-5 lg:px-8 space-y-8">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={cn(
                  'px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] border',
                  category === c ? 'bg-charcoal text-ivory-100 border-charcoal' : 'bg-ivory-50 text-charcoal/70 border-charcoal/20'
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="border-t border-charcoal/20 divide-y divide-charcoal/20">
            {filtered.map((item) => {
              const open = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : item.id)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <div>
                      <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-signal mb-1">{item.category}</div>
                      <div className="font-serif text-xl text-charcoal">{item.q}</div>
                    </div>
                    <ChevronDown className={cn('w-4 h-4 text-charcoal/60 shrink-0 transition-transform', open && 'rotate-180 text-signal')} />
                  </button>
                  {open && <p className="pb-5 text-sm text-charcoal/75 leading-relaxed max-w-3xl">{item.a}</p>}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-10 font-mono text-xs text-charcoal/60">No FAQs match your filter.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function ResourcesPage() {
  const [params] = useSearchParams();
  const initialCat = params.get('category') || 'All';
  const [category, setCategory] = useState(initialCat);
  const [activeArticle, setActiveArticle] = useState(null);

  const cats = ['All', ...new Set(RESOURCE_ARTICLES.map((r) => r.category))];
  const visible = category === 'All' ? RESOURCE_ARTICLES : RESOURCE_ARTICLES.filter((r) => r.category === category);

  return (
    <div>
      <section className="band-navy border-b border-navy-700 py-16">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 space-y-4">
          <SectionLabel index="RES.01">RESOURCE LIBRARY</SectionLabel>
          <h1 className="font-serif text-[42px] text-ash">Methodology guides, notes &amp; updates.</h1>
          <p className="text-sm text-slateink max-w-2xl">Sample educational documentation illustrating how error analysis, spaced revision, and forecast transparency work together.</p>
        </div>
      </section>
      <section className="band-ivory py-16">
        <div className="max-w-[1380px] mx-auto px-5 lg:px-8 space-y-8">
          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={cn(
                  'px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] border',
                  category === c ? 'bg-charcoal text-ivory-100 border-charcoal' : 'bg-ivory-50 text-charcoal/70 border-charcoal/20'
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-charcoal/20">
            {visible.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setActiveArticle(art)}
                className="text-left p-7 border-r border-b border-charcoal/20 bg-ivory-50 hover:bg-navy-950 hover:text-ash transition-colors flex flex-col justify-between gap-6 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em]">
                    <span className="text-signal">{art.code} · {art.category}</span>
                    <span className="text-charcoal/55 group-hover:text-slateink">{art.readTime}</span>
                  </div>
                  <h2 className="font-serif text-2xl leading-snug">{art.title}</h2>
                  <p className="text-xs text-charcoal/75 group-hover:text-slateink leading-relaxed">{art.excerpt}</p>
                </div>
                <div className="font-mono text-[10px] text-charcoal/60 group-hover:text-cyan-intel">{art.date} · Read note →</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <Modal
        open={!!activeArticle}
        onClose={() => setActiveArticle(null)}
        title={activeArticle?.title || ''}
        code={activeArticle ? `${activeArticle.code} · ${activeArticle.category}` : ''}
        size="md"
      >
        {activeArticle && (
          <div className="space-y-4">
            <div className="font-mono text-[10px] text-ink-muted">{activeArticle.date} · {activeArticle.readTime} · Sample Resource</div>
            <p className="text-[14px] text-ink-secondary leading-relaxed">{activeArticle.excerpt}</p>
            <div className="border-t border-line pt-4 text-[14px] text-ink leading-relaxed">{activeArticle.body}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
