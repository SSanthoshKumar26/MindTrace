import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  Download,
  Trash2,
  Shield,
  Sun,
  Moon,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentApi } from '@/services/roleApi';
import {
  PageHeader,
  ConsolePanel,
  Badge,
  Button,
  ProgressBar,
  Tabs,
  ConfirmDialog,
  inputClass,
  labelClass,
} from '@/components/ui/Primitives';
import { PLANS } from '@/constants/taxonomy';
import { downloadJsonFile, formatRelative, cn } from '@/utils/helpers';
import { authApi } from '@/services/authApi';

export function NotificationsPage() {
  const qc = useQueryClient();
  const notificationQuery = useQuery({ queryKey: ['student-notifications'], queryFn: studentApi.notifications, refetchInterval: 30000, refetchOnWindowFocus: true });
  const notifications = notificationQuery.data?.items || [];
  const markOne = useMutation({ mutationFn: studentApi.readNotification, onSuccess: () => qc.invalidateQueries({ queryKey: ['student-notifications'] }) });
  const markAll = useMutation({ mutationFn: studentApi.readAllNotifications, onSuccess: () => qc.invalidateQueries({ queryKey: ['student-notifications'] }) });
  const [filter, setFilter] = useState('ALL');
  const [prefs, setPrefs] = useState({ revision: true, exam: true, insight: true, plan: true });

  const list = notifications.filter((n) => filter === 'ALL' || (filter === 'UNREAD' ? !n.readAt : n.type === filter));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ACCOUNT / ALERTS"
        title="Notifications"
        description={`${notificationQuery.data?.unread || 0} unread alert(s) across revisions, exams, and study plans.`}
        actions={
          <Button variant="outline" size="sm" disabled={!notificationQuery.data?.unread || markAll.isPending} onClick={() => markAll.mutate()}>
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {['ALL', 'UNREAD', 'revision', 'exam', 'insight', 'plan'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 font-mono text-[10px] uppercase border ${filter === f ? 'bg-signal text-navy-950 border-signal font-semibold' : 'bg-surface border-line text-ink-muted'}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <ConsolePanel code="FEED" title="Inbox" className="xl:col-span-8" noPadding>
          <div className="divide-y divide-line">
            {notificationQuery.isLoading ? <p className="p-5 text-sm text-ink-muted">Loading your notifications…</p> : notificationQuery.isError ? <p role="alert" className="p-5 text-sm text-status-error">{notificationQuery.error.message}</p> : list.length ? list.map((n) => (
              <div key={n._id} className={cn('px-4 py-3.5 flex items-start justify-between gap-3', !n.readAt && 'bg-elevated/45 border-l-2 border-l-signal')}>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <Badge tone={n.type === 'exam' ? 'signal' : n.type === 'insight' ? 'cyan' : 'neutral'}>{n.type}</Badge>
                    <span className="text-ink-muted">{formatRelative(n.createdAt)}</span>
                  </div>
                  <Link to={n.link || '/app/dashboard'} onClick={() => { if (!n.readAt) markOne.mutate(n._id); }} className="block text-[13px] font-medium text-ink hover:text-signal">
                    {n.title}
                  </Link>
                  <p className="text-xs text-ink-secondary">{n.body}</p>
                </div>
                {!n.readAt && (
                  <button onClick={() => markOne.mutate(n._id)} title="Mark read" className="p-1.5 text-ink-muted hover:text-status-success shrink-0">
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            )) : <p className="p-6 text-center text-sm text-ink-muted">No notifications in this view yet.</p>}
          </div>
        </ConsolePanel>

        <ConsolePanel code="PREFS" title="Alert Preferences" className="xl:col-span-4">
          <div className="space-y-3">
            {[
              ['revision', "Today's Fix reminders"],
              ['exam', 'Exam countdown alerts'],
              ['insight', 'Mistake DNA observations'],
              ['plan', 'Missed study session alerts'],
            ].map(([k, l]) => (
              <label key={k} className="flex items-center justify-between text-xs text-ink py-1.5 border-b border-line/60 cursor-pointer">
                <span>{l}</span>
                <input type="checkbox" checked={prefs[k]} onChange={() => setPrefs((p) => ({ ...p, [k]: !p[k] }))} className="accent-signal" />
              </label>
            ))}
          </div>
        </ConsolePanel>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const student = useAppStore((s) => s.student);
  const authUser = useAppStore((s) => s.authUser);
  const setAuthUser = useAppStore((s) => s.setAuthUser);
  const updateStudentProfile = useAppStore((s) => s.updateStudentProfile);
  const pushToast = useAppStore((s) => s.pushToast);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const isLiveProfile = Boolean(authUser);
  const identityName = authUser?.name || student.name;
  const identityInitials = identityName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const [form, setForm] = useState({
    name: authUser?.name || student.name,
    email: authUser?.email || student.email,
    classLevel: authUser?.studentAcademic?.grade ? `Class ${authUser.studentAcademic.grade}` : student.classLevel,
    board: authUser?.studentAcademic?.board || student.board,
    targetExams: (authUser?.studentAcademic?.targetExams || student.targetExams || []).join(', '),
    examDate: authUser?.studentAcademic?.examDate ? new Date(authUser.studentAcademic.examDate).toISOString().slice(0, 10) : '',
    targetScore: student.targetScore,
    preferredLanguage: student.preferredLanguage,
    dailyStudyHours: student.dailyStudyHours,
    school: student.school,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if (isLiveProfile) {
      setSaving(true);
      try {
        const grade = Number(String(form.classLevel).replace(/\D/g, ''));
        const { user } = await authApi.updateProfile({
          name: form.name.trim(),
          studentAcademic: {
            ...(Number.isInteger(grade) && grade >= 9 && grade <= 12 ? { grade } : {}),
            board: form.board,
            targetExams: form.targetExams.split(',').map((value) => value.trim()).filter(Boolean).slice(0, 12),
            examDate: form.examDate || null,
          },
        });
        setAuthUser(user);
        updateStudentProfile({ name: user.name, email: user.email, classLevel: form.classLevel, board: form.board, targetExams: user.studentAcademic?.targetExams || [], examDate: user.studentAcademic?.examDate || null });
        pushToast({ title: 'Profile saved', message: 'Your account profile was updated.', tone: 'success' });
      } catch (error) {
        setSaveError(error.message);
      } finally {
        setSaving(false);
      }
      return;
    }
    updateStudentProfile({ ...form, dailyStudyHours: Number(form.dailyStudyHours) });
    pushToast({ title: 'Profile saved', message: 'Your sample profile was updated.', tone: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ACCOUNT / PROFILE"
        title="Student Profile"
        description={isLiveProfile ? 'Update your account name and academic track.' : `Sample identity ${student.id} · Update academic track, target score, and study preferences.`}
      />

      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <ConsolePanel code="ID" title="Academic Identity" className="xl:col-span-4">
          <div className="flex flex-col items-center text-center space-y-3 py-4">
            <div className="w-20 h-20 bg-elevated border border-signal flex items-center justify-center font-mono text-2xl font-semibold text-signal">
              {isLiveProfile ? identityInitials : student.avatarInitials}
            </div>
            <div>
              <h2 className="font-serif text-2xl text-ink">{identityName}</h2>
              <p className="font-mono text-[10px] text-ink-muted mt-0.5">{student.id} · {student.academicYear}</p>
            </div>
            <div className="flex gap-1.5 flex-wrap justify-center">
              {student.targetExams.map((t) => <Badge key={t} tone="cyan">{t}</Badge>)}
            </div>
          </div>
        </ConsolePanel>

        <ConsolePanel code="FORM" title="Profile Details" className="xl:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} readOnly={isLiveProfile} />
            </div>
            <div>
              <label className={labelClass}>Class</label>
              <select value={form.classLevel} onChange={(e) => setForm({ ...form, classLevel: e.target.value })} className={inputClass}>
                <option>Class 9</option><option>Class 10</option><option>Class 11</option><option>Class 12</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Board</label>
              <select value={form.board} onChange={(e) => setForm({ ...form, board: e.target.value })} className={inputClass}>
                <option>CBSE</option><option>ISC</option><option>State</option>
              </select>
            </div>
            {isLiveProfile && <div className="sm:col-span-2">
              <label className={labelClass}>Target exams <span className="normal-case tracking-normal text-ink-muted">· comma separated</span></label>
              <input value={form.targetExams} onChange={(e) => setForm({ ...form, targetExams: e.target.value })} className={inputClass} placeholder="CBSE Boards, JEE Main, NEET" />
            </div>}
            {isLiveProfile && <div>
              <label className={labelClass}>Primary exam date</label>
              <input type="date" value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} className={inputClass} />
            </div>}
            {!isLiveProfile && <div>
              <label className={labelClass}>Target Score / Percentile</label>
              <input value={form.targetScore} onChange={(e) => setForm({ ...form, targetScore: e.target.value })} className={inputClass} />
            </div>}
            {!isLiveProfile && <div>
              <label className={labelClass}>Daily Study Hours</label>
              <input type="number" step="0.5" min="1" max="12" value={form.dailyStudyHours} onChange={(e) => setForm({ ...form, dailyStudyHours: e.target.value })} className={inputClass} />
            </div>}
            {!isLiveProfile && <div className="sm:col-span-2">
              <label className={labelClass}>School / Institute (Sample)</label>
              <input value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} className={inputClass} />
            </div>}
          </div>
          {saveError && <p role="alert" className="mt-4 text-xs text-status-danger">{saveError}</p>}
          <div className="mt-5 pt-4 border-t border-line flex justify-end">
            <Button type="submit" variant="primary" size="sm" disabled={saving}>{saving ? 'Saving…' : 'Save Profile Changes'}</Button>
          </div>
        </ConsolePanel>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const student = useAppStore((s) => s.student);
  const mistakes = useAppStore((s) => s.mistakes);
  const chapters = useAppStore((s) => s.chapters);
  const exams = useAppStore((s) => s.exams);
  const sessions = useAppStore((s) => s.sessions);
  const revokeSession = useAppStore((s) => s.revokeSession);
  const updateConsent = useAppStore((s) => s.updateConsent);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const pushToast = useAppStore((s) => s.pushToast);

  const [tab, setTab] = useState('privacy');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    downloadJsonFile({ exportedAt: new Date().toISOString(), student, chapters, mistakes, exams }, 'mindtrace-local-export.json');
    pushToast({ title: 'Data exported', message: 'Downloaded mindtrace-local-export.json.', tone: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ACCOUNT / SETTINGS"
        title="Settings & Privacy Controls"
        description="Theme preferences, active sessions, consent-based parent sharing, and full student data export."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'privacy', label: 'Privacy & Consent' },
          { id: 'appearance', label: 'Appearance & Reminders' },
          { id: 'security', label: 'Security & Sessions' },
          { id: 'data', label: 'Data Export & Reset' },
        ]}
      />

      {tab === 'privacy' && (
        <ConsolePanel tick code="CONSENT" title="Parental Sharing Scope" subtitle="Changes immediately sync with the Parent Portal preview.">
          <div className="divide-y divide-line">
            {[
              { k: 'shareMasterySummary', label: 'Share Chapter Mastery Summary', desc: 'Shows subject & chapter mastery bands only.' },
              { k: 'shareExamReadiness', label: 'Share Exam Readiness Estimate', desc: 'Displays upcoming exam countdown and range.' },
              { k: 'shareWeeklyDigest', label: 'Send Weekly Progress Digest', desc: 'High-level consistency summary.' },
              { k: 'shareQuestionImages', label: 'Expose Raw Question Images (Off by Default)', desc: 'Private uploaded photos stay hidden unless explicitly enabled.' },
              { k: 'shareRawActivityLog', label: 'Expose Granular Activity Log (Off by Default)', desc: 'Individual click-by-click timestamps stay private by default.' },
            ].map((item) => (
              <label key={item.k} className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[13px] font-medium text-ink">{item.label}</div>
                  <div className="text-xs text-ink-muted">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={!!student.consent[item.k]}
                  onChange={() => updateConsent({ [item.k]: !student.consent[item.k] })}
                  className="accent-signal w-4 h-4 shrink-0"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-line font-mono text-[10px] text-cyan-intel flex items-center gap-2">
            <Shield className="w-3.5 h-3.5" /> Guardian link: {student.consent.guardianEmail}
          </div>
        </ConsolePanel>
      )}

      {tab === 'appearance' && (
        <ConsolePanel code="UI" title="Console Theme & Cadence">
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-line">
              <div>
                <div className="text-sm font-medium text-ink">Interface Theme</div>
                <div className="text-xs text-ink-muted">Switch between Console Navy (Dark) and Editorial Ivory (Light).</div>
              </div>
              <Button variant="outline" size="sm" onClick={toggleTheme}>
                {theme === 'dark' ? <><Sun className="w-3.5 h-3.5" /> Editorial Ivory</> : <><Moon className="w-3.5 h-3.5" /> Console Navy</>}
              </Button>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="text-sm text-ink">Daily Revision Reminder Time</div>
              <span className="font-mono text-xs text-cyan-intel">{student.reminderTime}</span>
            </div>
          </div>
        </ConsolePanel>
      )}

      {tab === 'security' && (
        <ConsolePanel code="SEC" title="Active Browser Sessions (Simulated)" noPadding>
          <div className="divide-y divide-line">
            {sessions.map((ses) => (
              <div key={ses.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-ink">{ses.device}</div>
                  <div className="font-mono text-[10px] text-ink-muted">{ses.location} · {ses.lastActive}</div>
                </div>
                {ses.current ? (
                  <Badge tone="success">Current</Badge>
                ) : (
                  <Button variant="danger" size="xs" onClick={() => revokeSession(ses.id)}>Revoke</Button>
                )}
              </div>
            ))}
          </div>
        </ConsolePanel>
      )}

      {tab === 'data' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ConsolePanel code="EXPORT" title="Export Local Academic Record">
            <p className="text-xs text-ink-secondary mb-4 leading-relaxed">
              Download your full profile, chapters, mistakes, and exam calendar as structured JSON.
            </p>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" /> Export JSON Archive
            </Button>
          </ConsolePanel>
          <ConsolePanel code="RESET" title="Reset Demo Data / Account Deletion Preview">
            <p className="text-xs text-ink-secondary mb-4 leading-relaxed">
              Restore baseline sample records inside browser storage. No external server accounts are deleted here.
            </p>
            <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
              <Trash2 className="w-3.5 h-3.5" /> Restore Baseline Sample Data
            </Button>
          </ConsolePanel>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Restore baseline sample records?"
        message="This overwrites local edits made in this browser session with default MindTrace sample data."
        confirmLabel="Restore Baseline"
        danger
      />
    </div>
  );
}

export function SubscriptionPage() {
  const student = useAppStore((s) => s.student);
  const changePlan = useAppStore((s) => s.changePlan);
  const quotaPct = Math.round((student.aiScansUsed / Math.max(1, student.aiScansQuota)) * 100);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ACCOUNT / SUBSCRIPTION"
        badge={<Badge tone="cyan" dot>SIMULATED BILLING</Badge>}
        title="Plan & Usage Quota"
        description="Preview tier switching and monthly AI scan quotas. No real payment method or charges are processed."
      />

      <ConsolePanel code="QUOTA" title="Current Simulated Usage">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
          <div>
            <div className="font-mono text-[10px] uppercase text-ink-muted">Active Tier</div>
            <div className="font-serif text-2xl text-ink">
              {student.plan === 'premium' ? 'Premium Learning Intelligence' : 'Free Academic Intelligence'} (Preview)
            </div>
          </div>
          <div className="font-mono text-sm text-cyan-intel">
            {student.aiScansUsed} / {student.aiScansQuota} AI scans
          </div>
        </div>
        <ProgressBar value={quotaPct} color={quotaPct > 85 ? '#B96B77' : '#B69AC3'} height={6} />
      </ConsolePanel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {PLANS.map((plan) => {
          const isCurrent = student.plan === plan.id;
          return (
            <ConsolePanel key={plan.id} tick={plan.highlight} code={plan.code} title={plan.name}>
              <div className="space-y-4">
                <div className="font-mono text-sm text-ink">{plan.priceLabel}</div>
                <p className="text-xs text-ink-secondary">{plan.billingNote}</p>
                <ul className="space-y-2 text-xs text-ink border-t border-line pt-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-signal shrink-0 mt-0.5" /> {f}
                    </li>
                  ))}
                </ul>
                <Button
                  variant={isCurrent ? 'subtle' : 'primary'}
                  size="sm"
                  disabled={isCurrent}
                  onClick={() => changePlan(plan.id)}
                  className="w-full"
                >
                  {isCurrent ? 'Active Preview Plan' : `Simulate Switch to ${plan.id === 'premium' ? 'Premium' : 'Free'}`}
                </Button>
              </div>
            </ConsolePanel>
          );
        })}
      </div>

      <ConsolePanel code="LEDGER" title="Billing History (Preview Placeholder)">
        <div className="flex items-center gap-2 font-mono text-xs text-ink-muted py-2">
          <Bell className="w-3.5 h-3.5 text-cyan-intel" />
          No invoices exist during frontend preview mode. Live billing history will connect upon backend integration.
        </div>
      </ConsolePanel>
    </div>
  );
}

export function StudentConsentPage() {
  const queryClient = useQueryClient();
  const [consentMessage, setConsentMessage] = useState('');
  const query = useQuery({ queryKey: ['student-consents'], queryFn: studentApi.consents });
  const mutation = useMutation({
    mutationFn: studentApi.setConsent,
    onSuccess: (_result, variables) => {
      setConsentMessage(variables.granted ? 'Parent access approved.' : 'Parent access declined or revoked.');
      queryClient.invalidateQueries({ queryKey: ['student-consents'] });
    },
    onError: (error) => setConsentMessage(error.message),
  });
  const history = query.data?.history || [];
  const latest = new Map();
  for (const record of history) if (!latest.has(String(record.parentId))) latest.set(String(record.parentId), record);

  return <div className="space-y-5"><PageHeader eyebrow="ACCOUNT / GUARDIAN CONSENT" title="Parent access & consent" description="Give your parent the email on your student account. Their link request appears below for your approval before any progress is shared." />
    {query.isLoading ? <ConsolePanel code="CONSENT" title="Loading requests…" /> : query.isError ? <ConsolePanel code="CONSENT" title="Could not load consent records"><p className="text-sm text-status-error">{query.error.message}</p></ConsolePanel> : <>
      <ConsolePanel code="REQUESTS" title="Pending parent requests">{query.data?.pendingRequests?.length ? <div className="divide-y divide-line">{query.data.pendingRequests.map((request) => <div key={request._id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="font-medium text-ink">{request.parentId?.name || 'Parent account'}</div><div className="text-xs text-ink-muted">{request.parentId?.email || request.parentId?._id}</div></div><div className="flex gap-2"><Button size="xs" variant="primary" disabled={mutation.isPending} onClick={() => { setConsentMessage(''); mutation.mutate({ parentId: request.parentId?._id || request.parentId, granted: true }); }}>{mutation.isPending ? 'Saving…' : 'Allow progress access'}</Button><Button size="xs" variant="outline" disabled={mutation.isPending} onClick={() => { setConsentMessage(''); mutation.mutate({ parentId: request.parentId?._id || request.parentId, granted: false }); }}>Decline</Button></div></div>)}</div> : <p className="text-sm text-ink-muted">No pending parent requests.</p>}{consentMessage && <p role={mutation.isError ? 'alert' : 'status'} className={`mt-3 text-xs ${mutation.isError ? 'text-status-error' : 'text-ink-secondary'}`}>{consentMessage}</p>}</ConsolePanel>
      <ConsolePanel code="LINKS" title="Current parent access">{[...latest.entries()].filter(([, record]) => record.granted && !record.revokedAt).length ? [...latest.entries()].filter(([, record]) => record.granted && !record.revokedAt).map(([parentId, record]) => <div key={parentId} className="flex items-center justify-between gap-3 border-b border-line py-3"><span className="text-sm text-ink">Parent account · {parentId.slice(-6)}</span><Button size="xs" variant="danger" disabled={mutation.isPending} onClick={() => mutation.mutate({ parentId, granted: false })}>Revoke access</Button></div>) : <p className="text-sm text-ink-muted">No parent account currently has access.</p>}</ConsolePanel>
      {mutation.isError && <p role="alert" className="text-sm text-status-error">{mutation.error.message}</p>}
    </>}
  </div>;
}
