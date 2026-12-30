import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader, ConsolePanel, MetricTile, Badge, Button } from '@/components/ui/Primitives';
import { DataTable } from '@/components/ui/DataTable';

export function AdminDashboardPage() {
  const schools = useAppStore((s) => s.schools);
  const studentCount = schools.reduce((total, school) => total + school.students, 0);
  const averageReadiness = schools.length ? Math.round(schools.reduce((total, school) => total + school.cohortReadiness, 0) / schools.length) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="SCHOOL / EXAM READINESS"
        badge={<Badge tone="neutral" dot>DEMO DATA</Badge>}
        title="School readiness overview"
        description="Read-only sample cohort visibility for the BRD 1 school stakeholder. Live ERP exam marks and dates are not connected in this preview."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <MetricTile label="Sample school cohorts" value={schools.length} delta="demo only" />
        <MetricTile label="Sample students" value={studentCount} delta="demo only" />
        <MetricTile label="Average readiness" value={`${averageReadiness}%`} delta="sample estimate" deltaTone="cyan" />
      </div>

      <ConsolePanel code="ERP / READ ONLY" title="Pilot school cohort snapshot" noPadding>
        <DataTable columns={[
          { key: 'name', label: 'School', sortable: true },
          { key: 'board', label: 'Board' },
          { key: 'students', label: 'Students' },
          { key: 'cohortReadiness', label: 'Readiness estimate', render: (school) => `${school.cohortReadiness}%` },
          { key: 'status', label: 'Pilot status' },
        ]} data={schools} />
        <p className="px-4 py-3 text-xs text-ink-muted">BRD 1 calls for read-only sync of school test marks and exam dates. This preview has no live ERP connection or write-back controls.</p>
      </ConsolePanel>
    </div>
  );
}

export function AdminUsersPage() {
  const users = useAppStore((s) => s.adminUsers);
  const toggleAdminUserStatus = useAppStore((s) => s.toggleAdminUserStatus);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const data = roleFilter === 'ALL' ? users : users.filter((u) => u.role === roleFilter);

  const columns = [
    { key: 'id', label: 'ID', sortable: true, render: (u) => <span className="font-mono text-xs text-cyan-intel">{u.id}</span> },
    { key: 'name', label: 'Name & Email', sortable: true, render: (u) => <div><div className="font-medium text-ink">{u.name}</div><div className="font-mono text-[10px] text-ink-muted">{u.email}</div></div> },
    { key: 'role', label: 'Role', sortable: true, render: (u) => <Badge tone="neutral">{u.role}</Badge> },
    { key: 'school', label: 'Organization / Link', render: (u) => <span className="text-xs text-ink-secondary">{u.school}</span> },
    { key: 'plan', label: 'Plan', render: (u) => <Badge tone={u.plan === 'Premium' ? 'signal' : 'neutral'}>{u.plan}</Badge> },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (u) => <Badge dot tone={u.status === 'Active' ? 'success' : u.status === 'Suspended' ? 'error' : 'warning'}>{u.status}</Badge>,
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (u) => (
        <Button size="xs" variant={u.status === 'Suspended' ? 'outline' : 'danger'} onClick={() => toggleAdminUserStatus(u.id)}>
          {u.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / DIRECTORY" title="User Management" description="Inspect accounts and simulate suspend/reactivate governance actions." />
      <div className="flex gap-1.5">
        {['ALL', 'Student', 'Parent'].map((r) => (
          <button key={r} onClick={() => setRoleFilter(r)} className={`px-3 py-1 font-mono text-[10px] uppercase border ${roleFilter === r ? 'bg-cyan-intel text-navy-950 border-cyan-intel font-semibold' : 'bg-surface border-line text-ink-muted'}`}>{r}</button>
        ))}
      </div>
      <DataTable columns={columns} data={data} />
    </div>
  );
}

export function AdminStudentsPage() {
  const users = useAppStore((s) => s.adminUsers).filter((u) => u.role === 'Student');
  const columns = [
    { key: 'id', label: 'Student ID', render: (u) => <span className="font-mono text-xs text-signal">{u.id}</span> },
    { key: 'name', label: 'Student', sortable: true, render: (u) => <span className="font-medium text-ink">{u.name}</span> },
    { key: 'school', label: 'School', render: (u) => <span className="text-xs text-ink-secondary">{u.school}</span> },
    { key: 'mistakes', label: 'Mistakes Logged', sortable: true, render: (u) => <span className="font-mono">{u.mistakes}</span> },
    { key: 'plan', label: 'Tier', render: (u) => <Badge tone={u.plan === 'Premium' ? 'cyan' : 'neutral'}>{u.plan}</Badge> },
    { key: 'status', label: 'Status', render: (u) => <Badge tone={u.status === 'Active' ? 'success' : 'warning'}>{u.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / STUDENTS" title="Student Accounts" description="Directory of sample student enrollments and notebook volume." />
      <DataTable columns={columns} data={users} />
    </div>
  );
}

export function AdminParentsPage() {
  const users = useAppStore((s) => s.adminUsers).filter((u) => u.role === 'Parent');
  const columns = [
    { key: 'id', label: 'Guardian ID', render: (u) => <span className="font-mono text-xs text-status-success">{u.id}</span> },
    { key: 'name', label: 'Parent Name', render: (u) => <span className="font-medium text-ink">{u.name}</span> },
    { key: 'email', label: 'Email', render: (u) => <span className="font-mono text-xs text-ink-secondary">{u.email}</span> },
    { key: 'school', label: 'Consent Link', render: (u) => <Badge tone="success">{u.school}</Badge> },
    { key: 'joined', label: 'Linked Date', render: (u) => <span className="font-mono text-xs text-ink-muted">{u.joined}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / PARENTS" title="Parent Accounts" description="Consent-linked guardian accounts without unrestricted image privileges." />
      <DataTable columns={columns} data={users} />
    </div>
  );
}

export function AdminSchoolsPage() {
  const schools = useAppStore((s) => s.schools);
  const columns = [
    { key: 'id', label: 'Code', render: (s) => <span className="font-mono text-xs text-cyan-intel">{s.id}</span> },
    { key: 'name', label: 'Institution (Sample)', sortable: true, render: (s) => <span className="font-medium text-ink">{s.name}</span> },
    { key: 'city', label: 'City', render: (s) => <span className="text-xs text-ink-secondary">{s.city}</span> },
    { key: 'board', label: 'Board', render: (s) => <Badge tone="neutral">{s.board}</Badge> },
    { key: 'students', label: 'Students', sortable: true, render: (s) => <span className="font-mono">{s.students}</span> },
    { key: 'cohortReadiness', label: 'Cohort Est.', sortable: true, render: (s) => <span className="font-mono text-cyan-intel">{s.cohortReadiness}%</span> },
    { key: 'status', label: 'Status', render: (s) => <Badge tone={s.status === 'Pilot Active' ? 'success' : 'warning'}>{s.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / INSTITUTIONS" title="School & Pilot Management" description="Sample institutional cohorts configured for MindTrace evaluations." />
      <DataTable columns={columns} data={schools} />
    </div>
  );
}

export function AdminSyllabusPage() {
  const chapters = useAppStore((s) => s.chapters);
  const updateChapterWeight = useAppStore((s) => s.updateChapterWeight);
  const columns = [
    { key: 'id', label: 'Chapter ID', sortable: true, render: (c) => <span className="font-mono text-xs text-signal">{c.id}</span> },
    { key: 'name', label: 'Chapter Name', sortable: true, render: (c) => <span className="font-medium text-ink">{c.name}</span> },
    { key: 'subjectId', label: 'Subject', sortable: true, render: (c) => <Badge tone="neutral">{c.subjectId}</Badge> },
    { key: 'classLevel', label: 'Class', render: (c) => <span className="font-mono text-xs">{c.classLevel}</span> },
    {
      key: 'examWeight',
      label: 'Exam Weight',
      render: (c) => (
        <select
          value={c.examWeight}
          onChange={(e) => updateChapterWeight(c.id, e.target.value)}
          className="bg-elevated border border-line px-2 py-1 font-mono text-[11px] text-ink focus:border-signal focus:outline-none"
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      ),
    },
    { key: 'topics', label: 'Subtopics', render: (c) => <span className="font-mono text-xs text-ink-muted">{c.topics?.length || 0}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ADMIN / TAXONOMY" title="Syllabus Registry" description="Adjusting chapter exam weight updates readiness calculations and audit logs immediately." />
      <DataTable columns={columns} data={chapters} dense />
    </div>
  );
}
