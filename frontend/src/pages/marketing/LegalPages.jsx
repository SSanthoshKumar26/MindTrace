import { SectionLabel } from '@/components/ui/Primitives';

function LegalShell({ index, eyebrow, title, notice, sections }) {
  return (
    <div>
      <section className="band-navy border-b border-navy-700 py-14">
        <div className="max-w-[960px] mx-auto px-5 lg:px-8 space-y-4">
          <SectionLabel index={index}>{eyebrow}</SectionLabel>
          <h1 className="font-serif text-[40px] sm:text-[48px] text-ash leading-tight">{title}</h1>
          <div className="border border-status-warning/50 bg-status-warning/10 px-4 py-3 font-mono text-[11px] text-status-warning">
            {notice}
          </div>
        </div>
      </section>
      <section className="band-ivory py-16">
        <div className="max-w-[960px] mx-auto px-5 lg:px-8 space-y-10">
          {sections.map((s) => (
            <article key={s.heading} id={s.id} className="border-t border-charcoal/20 pt-6 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal mb-1">{s.code}</div>
                <h2 className="font-serif text-2xl text-charcoal">{s.heading}</h2>
              </div>
              <p className="md:col-span-8 text-[14px] text-charcoal/80 leading-relaxed">{s.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalShell
      index="LEG.01"
      eyebrow="Privacy Policy (Draft Structure)"
      title="Privacy Policy"
      notice="DRAFT PLACEHOLDER — Formal legal review and jurisdiction-specific counsel sign-off are required before production deployment."
      sections={[
        { code: '01', heading: 'Data Minimization', body: 'MindTrace collects only information necessary to operate the mistake notebook, revision scheduling, and readiness estimation workflows. In this frontend preview, all data stays strictly inside browser localStorage.' },
        { code: '02', heading: 'Uploaded Academic Images', body: 'Question photos are processed for OCR and diagnostic drafting. Production storage must enforce private object buckets, short-lived signed URLs, and explicit user-triggered deletion.' },
        { code: '03', id: 'cookies', heading: 'Cookie & Local Storage Policy', body: 'This preview uses browser localStorage exclusively to persist theme selection, sample mistakes, exam calendar entries, and preference toggles. No third-party advertising trackers are loaded.' },
        { code: '04', heading: 'Student Export & Erasure', body: 'Account owners can export their records as structured JSON or request complete deletion from inside the Settings console.' },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <LegalShell
      index="LEG.02"
      eyebrow="Terms of Service (Draft Structure)"
      title="Terms of Service"
      notice="DRAFT PLACEHOLDER — Requires legal review before commercial availability or student onboarding."
      sections={[
        { code: '01', heading: 'Preview Scope', body: 'This application represents an interactive frontend prototype powered by sample data and simulated AI outputs. No academic guarantees, payment obligations, or live SLAs apply.' },
        { code: '02', heading: 'Acceptable Use', body: 'Users must upload only content they are permitted to process for personal educational study and must not attempt to reverse-engineer or misuse automated analysis services.' },
        { code: '03', heading: 'Advisory Outputs', body: 'Diagnostic tags, explanations, study schedules, and readiness scores are assistive study aids. Verify critical exam derivations against official board textbooks and qualified educators.' },
      ]}
    />
  );
}

export function ResponsibleAiPage() {
  return (
    <LegalShell
      index="GOV.01"
      eyebrow="AI Principles & Boundaries"
      title="Responsible AI"
      notice="TRANSPARENCY NOTICE — All AI diagnostics and forecasts in this frontend preview are deterministic local simulations."
      sections={[
        { code: '01', heading: 'Uncertainty Disclosure', body: 'Readiness forecasts are expressed as confidence ranges alongside factor breakdowns. MindTrace avoids presenting heuristic estimates as deterministic predictions.' },
        { code: '02', heading: 'Human Correction First', body: 'Every automated chapter mapping, mistake category, severity flag, and explanation can be edited or rejected by the student at any time.' },
        { code: '03', heading: 'Known Limitations', body: 'Handwritten diagrams, dense chemistry reaction arrows, and faded scans can trigger OCR misreads. Users are prompted to verify extracted text before committing records.' },
        { code: '04', heading: 'No Public Training on Private Logs', body: 'Product policy forbids repurposing private student uploads or mistake logs as public content or unconsented model training corpora.' },
      ]}
    />
  );
}

export function StudentDataProtectionPage() {
  return (
    <LegalShell
      index="GOV.02"
      eyebrow="Minor-Aware Governance"
      title="Student Data Protection"
      notice="GOVERNANCE OUTLINE — Production deployments involving minors must comply with applicable regional child-data regulations (e.g., DPDP Act, FERPA, GDPR-K)."
      sections={[
        { code: '01', heading: 'Student Ownership', body: 'Students retain direct visibility and export control over their academic history, mistake notebook, and revision telemetry.' },
        { code: '02', heading: 'Consent-Based Parent Access', body: 'Linked parent accounts receive summary progress metrics only (mastery bands, consistency, upcoming exams). Raw question images and granular activity logs stay off by default unless explicitly consented.' },
        { code: '03', heading: 'Minor Consent Gate', body: 'During registration, learners indicating an age under 18 are routed through a guardian email consent flow before enabling external sharing or cloud processing in production.' },
      ]}
    />
  );
}
