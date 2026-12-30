import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader, ConsolePanel, MetricTile, Badge, ProgressBar } from '@/components/ui/Primitives';
import { DataTable } from '@/components/ui/DataTable';
import { ConsoleTooltip, axisTickProps } from '@/components/analytics/ChartTheme';
import { INITIAL_AI_METRICS_SERIES } from '@/data/mockAdmin';

export function AdminAiMonitoringPage() {
  const aiJobs = useAppStore((s) => s.aiJobs);
  const columns = [
    { key: 'id', label: 'Job ID', render: (j) => <span className="font-mono text-xs text-cyan-intel">{j.id}</span> },
    { key: 'pipeline', label: 'Pipeline', render: (j) => <span className="text-ink font-medium">{j.pipeline}</span> },
    { key: 'model', label: 'Model (Sim)', render: (j) => <span className="font-mono text-[11px] text-ink-muted">{j.model}</span> },
    { key: 'latencyMs', label: 'Latency', sortable: true, render: (j) => <span className="font-mono text-xs">{j.latencyMs} ms</span> },
    { key: 'chapter', label: 'Chapter', render: (j) => <span className="font-mono text-[11px]">{j.chapter}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (j) => <Badge dot tone={j.status === 'OK' ? 'success' : j.status === 'RETRY' ? 'warning' : 'error'}>{j.status}</Badge> },
    { key: 'note', label: 'Diagnostics', render: (j) => <span className="text-[11px] text-ink-muted">{j.note || 'Nominal'}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / AI PIPELINE" title="AI Processing & Failure Monitoring" description="Simulated OCR, classification, clustering, and forecast job telemetry." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricTile label="Success Rate (Sim)" value="97.4%" delta="24h rolling window" deltaTone="success" />
        <MetricTile label="Median Latency" value="1.4" unit="s" delta="OCR + parse" />
        <MetricTile label="Retries Triggered" value={aiJobs.filter((j) => j.status === 'RETRY').length} delta="low contrast" deltaTone="warning" />
        <MetricTile label="Hard Failures" value={aiJobs.filter((j) => j.status === 'FAILED').length} delta="blur threshold" deltaTone="error" />
      </div>
      <DataTable columns={columns} data={aiJobs} dense />
    </div>
  );
}

export function AdminUsagePage() {
  const rows = [
    { tier: 'Free (Preview)', used: 1840, cap: 2500, label: 'OCR Scans / mo' },
    { tier: 'Premium (Preview)', used: 4290, cap: 15000, label: 'OCR Scans / mo' },
    { tier: 'Diagnosis Engine', used: 6130, cap: 20000, label: 'Diagnostic Runs' },
    { tier: 'Graph Queries', used: 2480, cap: 10000, label: 'Dependency Traversals' },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / QUOTAS" title="Usage & Quota Telemetry" description="Simulated resource consumption across active preview tiers." />
      <ConsolePanel code="QUOTA-BARS" title="Monthly Utilization">
        <div className="space-y-5">
          {rows.map((r) => {
            const pct = Math.round((r.used / r.cap) * 100);
            return (
              <div key={r.tier} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink">{r.tier} — <span className="text-ink-muted">{r.label}</span></span>
                  <span className="font-mono text-cyan-intel">{r.used.toLocaleString()} / {r.cap.toLocaleString()} ({pct}%)</span>
                </div>
                <ProgressBar value={pct} color={pct > 70 ? '#C47891' : '#B69AC3'} height={6} />
              </div>
            );
          })}
        </div>
      </ConsolePanel>
      <ConsolePanel code="LAT" title="Hourly Request Distribution (Sample)">
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={INITIAL_AI_METRICS_SERIES} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="rgba(48,63,51,0.45)" vertical={false} />
              <XAxis dataKey="hour" tick={axisTickProps} axisLine={false} tickLine={false} />
              <YAxis tick={axisTickProps} axisLine={false} tickLine={false} />
              <Tooltip content={<ConsoleTooltip />} />
              <Bar dataKey="requests" name="Requests" fill="#B69AC3" barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ConsolePanel>
    </div>
  );
}

export function AdminSubscriptionsPage() {
  const subs = useAppStore((s) => s.subscriptions);
  const columns = [
    { key: 'id', label: 'Sub ID', render: (s) => <span className="font-mono text-xs text-cyan-intel">{s.id}</span> },
    { key: 'account', label: 'Account', render: (s) => <span className="font-medium text-ink">{s.account}</span> },
    { key: 'tier', label: 'Tier', render: (s) => <Badge tone={s.tier.includes('Premium') ? 'signal' : 'neutral'}>{s.tier}</Badge> },
    { key: 'quotaUsed', label: 'Quota Used', render: (s) => <span className="font-mono text-xs">{s.quotaUsed}</span> },
    { key: 'status', label: 'Status', render: (s) => <Badge tone={s.status === 'Active' ? 'success' : 'warning'}>{s.status}</Badge> },
    { key: 'renewal', label: 'Billing Cycle', render: (s) => <span className="font-mono text-xs text-ink-muted">{s.renewal}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / BILLING" title="Subscription Registry (Simulated)" description="Preview plan allocations. Live payment gateway integration is out of scope for this phase." />
      <DataTable columns={columns} data={subs} />
    </div>
  );
}

export function AdminFeedbackPage() {
  const feedback = useAppStore((s) => s.feedbackList);
  const updateFeedbackStatus = useAppStore((s) => s.updateFeedbackStatus);
  const columns = [
    { key: 'id', label: 'ID', render: (f) => <span className="font-mono text-xs text-signal">{f.id}</span> },
    { key: 'user', label: 'Reporter', render: (f) => <span className="font-medium text-ink">{f.user}</span> },
    { key: 'type', label: 'Type', render: (f) => <Badge tone="cyan">{f.type}</Badge> },
    { key: 'note', label: 'Observation', render: (f) => <span className="text-xs text-ink-secondary">{f.note}</span> },
    {
      key: 'status',
      label: 'Triage Status',
      render: (f) => (
        <select
          value={f.status}
          onChange={(e) => updateFeedbackStatus(f.id, e.target.value)}
          className="bg-elevated border border-line px-2 py-1 font-mono text-[11px] text-ink"
        >
          <option>Open</option><option>Triaged</option><option>Planned</option><option>Closed</option>
        </select>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / FEEDBACK" title="Feedback & Diagnosis Corrections" description="Review student overrides and OCR quality notes." />
      <DataTable columns={columns} data={feedback} />
    </div>
  );
}

export function AdminSupportPage() {
  const tickets = useAppStore((s) => s.supportTickets);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);
  const columns = [
    { key: 'id', label: 'Ticket', render: (t) => <span className="font-mono text-xs text-cyan-intel">{t.id}</span> },
    { key: 'requester', label: 'Requester', render: (t) => <div><div className="font-medium text-ink">{t.requester}</div><div className="font-mono text-[10px] text-ink-muted">{t.role}</div></div> },
    { key: 'topic', label: 'Topic', render: (t) => <span className="text-xs text-ink">{t.topic}</span> },
    { key: 'priority', label: 'Priority', render: (t) => <Badge tone={t.priority === 'High' ? 'signal' : t.priority === 'Medium' ? 'warning' : 'neutral'}>{t.priority}</Badge> },
    {
      key: 'status',
      label: 'Status',
      render: (t) => (
        <select
          value={t.status}
          onChange={(e) => updateTicketStatus(t.id, e.target.value)}
          className="bg-elevated border border-line px-2 py-1 font-mono text-[11px] text-ink"
        >
          <option>Open</option><option>In Progress</option><option>Resolved</option>
        </select>
      ),
    },
    { key: 'updated', label: 'Updated', render: (t) => <span className="font-mono text-[11px] text-ink-muted">{t.updated}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / SUPPORT" title="Support Tickets" description="Manage inquiries across students, parents, and pilot coordinators." />
      <DataTable columns={columns} data={tickets} />
    </div>
  );
}

export function AdminSettingsPage() {
  const featureFlags = useAppStore((s) => s.featureFlags);
  const toggleFeatureFlag = useAppStore((s) => s.toggleFeatureFlag);
  const auditLog = useAppStore((s) => s.auditLog);

  const flags = [
    ['ocrPreviewEnabled', 'OCR Capture Studio Preview', 'Allows local simulated text extraction from uploaded question images.'],
    ['mistakeDnaClustering', 'Mistake DNA Pattern Clustering', 'Enables cross-chapter error grouping across mock tests.'],
    ['readinessConfidenceBands', 'Readiness Confidence Ranges', 'Displays lower/upper uncertainty bands alongside point estimates.'],
    ['parentPortalBeta', 'Parent Consent Portal', 'Enables summary-only guardian workspace access.'],
    ['minorConsentGate', 'Minor-Aware Registration Gate', 'Requires guardian email input for under-18 registration preview.'],
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / CONFIG" title="System Settings & Feature Flags" description="Toggle module availability flags and inspect the operational audit log." />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <ConsolePanel code="FLAGS" title="Runtime Feature Flags" className="lg:col-span-7">
          <div className="divide-y divide-line">
            {flags.map(([key, title, desc]) => (
              <label key={key} className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[13px] font-medium text-ink">{title}</div>
                  <div className="text-xs text-ink-muted">{desc}</div>
                </div>
                <input type="checkbox" checked={!!featureFlags[key]} onChange={() => toggleFeatureFlag(key)} className="accent-signal w-4 h-4 shrink-0" />
              </label>
            ))}
          </div>
        </ConsolePanel>
        <ConsolePanel code="AUDIT" title="Audit Log" className="lg:col-span-5" noPadding>
          <div className="divide-y divide-line">
            {auditLog.map((a) => (
              <div key={a.id} className="px-4 py-3 text-xs space-y-0.5">
                <div className="font-mono text-[10px] text-cyan-intel">{a.id} · {a.timestamp}</div>
                <div className="text-ink">{a.action}</div>
              </div>
            ))}
          </div>
        </ConsolePanel>
      </div>
    </div>
  );
}
