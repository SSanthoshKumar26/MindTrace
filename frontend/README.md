# MindTrace — Academic Intelligence Console (Frontend)

Frontend web application for **MindTrace**, an AI mistake notebook and exam readiness intelligence platform designed with an editorial + technical console aesthetic (**Academic Intelligence Console**).

> **Note:** This repository phase is frontend-only. All AI diagnoses, OCR parsing, forecasts, authentication steps, billing states, and operational metrics are **simulated locally** with browser persistence (`localStorage`). No external backend server is contacted.

---

## Tech Stack

- **React 18** + **Vite 6** (JavaScript)
- **Tailwind CSS 3.4** (custom CSS variable token system supporting Dark Console Navy & Light Editorial Ivory themes)
- **React Router 6** (lazy-loaded route chunks)
- **Framer Motion** (subtle UI transitions, reveals, modal/drawer motion)
- **Zustand** (persistent centralized local store)
- **TanStack Query** (configured provider ready for REST integration)
- **React Hook Form + Zod** (validated auth and contact forms)
- **Recharts** (area, bar, stacked bar, and line analytics visualizations)
- **Lucide React** (crisp geometric iconography — no emoji icons)

---

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

---

## Route Map Summary

### Public Website (`MarketingLayout`)
- `/` — Editorial Homepage (Hero Console, Problem Statement, 5-Stage Pipeline, 8-Module Showcase, Mistake DNA, Academic Digital Twin, 7-Day Rescue Plan, Interactive Demo, Audience Matrix, Platform Preview, Privacy & Trust, Pricing Preview, FAQ, CTA)
- `/platform` · `/platform/mistake-intelligence` · `/platform/revision-engine` · `/platform/chapter-mastery` · `/platform/exam-readiness`
- `/intelligence/mistake-dna` · `/intelligence/academic-digital-twin` · `/intelligence/knowledge-graph`
- `/how-it-works` · `/about` · `/pricing` · `/contact` · `/faq` · `/resources`
- `/privacy` (includes `#cookies`) · `/terms` · `/responsible-ai` · `/student-data-protection`

### Authentication & Onboarding (`AuthLayout`)
- `/login` · `/register` (includes minor-aware guardian consent gate) · `/forgot-password` · `/reset-password` · `/verify-email` · `/onboarding`

### Student Intelligence Console (`StudentLayout`)
- `/app/dashboard` — Academic Overview
- `/app/mistakes/capture` — Mistake Capture Studio (drag & drop, image preview, rotate/crop/compression preview, camera API with fallback, manual entry, simulated OCR & AI analysis)
- `/app/mistakes` & `/app/mistakes/:mistakeId` — Searchable/sortable/paginated Mistake Notebook (table/cards) & detail editor
- `/app/revision/today` & `/app/revision/history` — Spaced repetition active recall queue (SM-2-inspired) & history log
- `/app/mastery` & `/app/mastery/:chapterId` — Syllabus heatmap, table & chapter deep dive
- `/app/intelligence/mistake-dna` · `/app/intelligence/knowledge-graph` · `/app/intelligence/readiness`
- `/app/exams` & `/app/exams/:examId` — Exam calendar CRUD & mapped readiness
- `/app/study-planner` & `/app/study-planner/rescue` — Adaptive weekly planner & 7-day rescue timeline
- `/app/analytics` · `/app/notifications` · `/app/profile` · `/app/settings` · `/app/subscription`

### Parent Portal (`ParentLayout` — Consent-Scoped)
- `/parent/dashboard` · `/parent/student-progress` · `/parent/reports` · `/parent/settings`
- Respects student privacy defaults: raw question images and granular activity logs stay hidden unless explicitly consented inside Student Settings.

### Admin Operations Console (`AdminLayout`)
- `/admin/dashboard` · `/admin/users` · `/admin/students` · `/admin/parents` · `/admin/schools` · `/admin/syllabus` · `/admin/ai-monitoring` · `/admin/usage` · `/admin/subscriptions` · `/admin/feedback` · `/admin/support` · `/admin/settings`

---

## Keyboard Shortcuts

- `Ctrl / ⌘ + K` — Open Command Palette
- `?` — Toggle Keyboard Shortcuts sheet
- `G` then `D` / `M` / `R` / `C` / `K` / `P` — Jump to Dashboard, Mistakes, Today's Fix, Capture, Knowledge Graph, or Planner
- `Esc` — Close open modal or drawer

---

## Future Backend Integration Notes

- Mock datasets live in `src/data/`
- Simulated asynchronous calls live in `src/services/apiService.js`
- Global state and optimistic updates live in `src/store/useAppStore.js`
- Swapping `apiService.js` methods to Node.js + Express REST calls preserves all UI components without structural rewrites.
