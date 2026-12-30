import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  LayoutGrid,
  Table2,
  CheckCircle2,
  Trash2,
  Pencil,
  Eye,
  BookOpen,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  PageHeader,
  Badge,
  Button,
  Pagination,
  ConfirmDialog,
  Modal,
  EmptyState,
  inputClass,
  labelClass,
} from '@/components/ui/Primitives';
import { DataTable } from '@/components/ui/DataTable';
import { SUBJECTS, SUBJECT_MAP, MISTAKE_CATEGORIES, CATEGORY_MAP } from '@/constants/taxonomy';
import { formatShortDate } from '@/utils/helpers';
import { studentApi } from '@/services/roleApi';

const PAGE_SIZE = 6;

export function MistakeNotebookPage() {
  const navigate = useNavigate();
  const mistakes = useAppStore((s) => s.mistakes);
  const chapters = useAppStore((s) => s.chapters);
  const resolveMistake = useAppStore((s) => s.resolveMistake);
  const deleteMistake = useAppStore((s) => s.deleteMistake);
  const updateMistake = useAppStore((s) => s.updateMistake);
  const pushToast = useAppStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('ALL');
  const [chapterId, setChapterId] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editTopic, setEditTopic] = useState('');
  const [editCategory, setEditCategory] = useState('CONCEPTUAL_GAP');
  const [editSeverity, setEditSeverity] = useState('MEDIUM');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mistakes.filter((m) => {
      if (subject !== 'ALL' && m.subjectId !== subject) return false;
      if (chapterId !== 'ALL' && m.chapterId !== chapterId) return false;
      if (category !== 'ALL' && m.category !== category) return false;
      if (status !== 'ALL' && m.status !== status) return false;
      if (dateFilter === '7D' && m.capturedAt < '2026-12-18') return false;
      if (q) {
        const hay = `${m.code} ${m.topic} ${m.question} ${m.source} ${m.chapterId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mistakes, query, subject, chapterId, category, status, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openEdit = (m) => {
    setEditTarget(m);
    setEditTopic(m.topic);
    setEditCategory(m.category);
    setEditSeverity(m.severity);
  };

  const columns = [
    {
      key: 'code',
      label: 'ID / Chapter',
      sortable: true,
      render: (m) => (
        <div>
          <div className="font-mono text-[11px] text-signal font-medium">{m.code}</div>
          <div className="font-mono text-[10px] text-ink-muted">{m.chapterId}</div>
        </div>
      ),
    },
    {
      key: 'topic',
      label: 'Topic & Question',
      sortable: true,
      render: (m) => (
        <div className="max-w-md">
          <div className="font-medium text-ink text-[13px] truncate">{m.topic}</div>
          <div className="text-[11px] text-ink-muted truncate mt-0.5">{m.question}</div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
      render: (m) => <Badge tone="neutral">{CATEGORY_MAP[m.category]?.short || m.category}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (m) => (
        <Badge
          dot
          tone={m.status === 'RESOLVED' ? 'success' : m.status === 'IN_REVISION' ? 'warning' : 'error'}
        >
          {m.status.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'capturedAt',
      label: 'Captured',
      sortable: true,
      render: (m) => <span className="font-mono text-[11px] text-ink-secondary">{formatShortDate(m.capturedAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (m) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => navigate(`/app/mistakes/${m.id}`)} title="View detail" className="p-1.5 hover:bg-elevated text-ink-muted hover:text-cyan-intel">
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => openEdit(m)} title="Edit" className="p-1.5 hover:bg-elevated text-ink-muted hover:text-ink">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {m.status !== 'RESOLVED' && (
            <button onClick={async () => { try { await studentApi.updateMistake(m.id, { status: 'resolved' }); resolveMistake(m.id); } catch (error) { pushToast({ title: 'Could not update mistake', message: error.message, tone: 'error' }); } }} title="Mark resolved" className="p-1.5 hover:bg-elevated text-ink-muted hover:text-status-success">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={() => setDeleteTarget(m)} title="Delete" className="p-1.5 hover:bg-elevated text-ink-muted hover:text-status-error">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="NOTEBOOK / ARCHIVE"
        title="Mistake Notebook"
        description={`${mistakes.length} tracked records · ${mistakes.filter((m) => m.status === 'UNRESOLVED').length} unresolved · Search, filter, edit, or launch reattempts.`}
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('/app/mistakes/capture')}>
            <Plus className="w-3.5 h-3.5" /> Log New Mistake
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="bg-surface border border-line p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search ID, topic, stem, source..."
              className={`${inputClass} pl-8 py-1.5 text-xs`}
            />
          </div>
          <select value={subject} onChange={(e) => { setSubject(e.target.value); setChapterId('ALL'); setPage(1); }} className={`${inputClass} py-1.5 text-xs`}>
            <option value="ALL">All Subjects</option>
            {SUBJECTS.slice(0, 3).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={chapterId} onChange={(e) => { setChapterId(e.target.value); setPage(1); }} className={`${inputClass} py-1.5 text-xs`}>
            <option value="ALL">All Chapters</option>
            {chapters
              .filter((c) => subject === 'ALL' || c.subjectId === subject)
              .map((c) => <option key={c.id} value={c.id}>{c.id} · {c.shortName}</option>)}
          </select>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={`${inputClass} py-1.5 text-xs`}>
            <option value="ALL">All Categories</option>
            {MISTAKE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputClass} py-1.5 text-xs`}>
            <option value="ALL">All Statuses</option>
            <option value="UNRESOLVED">Unresolved</option>
            <option value="IN_REVISION">In Revision</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/70 flex-wrap">
          <div className="flex items-center gap-2 font-mono text-[10px]">
            <button onClick={() => setDateFilter('ALL')} className={`px-2 py-0.5 border ${dateFilter === 'ALL' ? 'border-signal text-signal' : 'border-line text-ink-muted'}`}>All Dates</button>
            <button onClick={() => setDateFilter('7D')} className={`px-2 py-0.5 border ${dateFilter === '7D' ? 'border-signal text-signal' : 'border-line text-ink-muted'}`}>Last 7 Days</button>
            {(query || subject !== 'ALL' || category !== 'ALL' || status !== 'ALL' || chapterId !== 'ALL') && (
              <button
                onClick={() => { setQuery(''); setSubject('ALL'); setChapterId('ALL'); setCategory('ALL'); setStatus('ALL'); setDateFilter('ALL'); }}
                className="text-cyan-intel hover:underline ml-2"
              >
                Reset filters
              </button>
            )}
          </div>
          <div className="flex border border-line bg-elevated">
            <button onClick={() => setViewMode('table')} aria-label="Table view" className={`p-1.5 ${viewMode === 'table' ? 'bg-surface text-signal' : 'text-ink-muted'}`}>
              <Table2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setViewMode('cards')} aria-label="Card view" className={`p-1.5 ${viewMode === 'cards' ? 'bg-surface text-signal' : 'text-ink-muted'}`}>
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No mistake records match these filters"
          description="Try clearing search keywords or capture a new question mistake directly."
          action={<Button variant="primary" size="sm" onClick={() => navigate('/app/mistakes/capture')}>Capture Mistake</Button>}
        />
      ) : viewMode === 'table' ? (
        <DataTable columns={columns} data={paged} onRowClick={(m) => navigate(`/app/mistakes/${m.id}`)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paged.map((m) => (
            <div key={m.id} className="bg-surface border border-line p-4 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-signal">{m.code} · {m.chapterId}</span>
                  <Badge tone={m.status === 'RESOLVED' ? 'success' : m.status === 'IN_REVISION' ? 'warning' : 'error'}>
                    {m.status.replace('_', ' ')}
                  </Badge>
                </div>
                <Link to={`/app/mistakes/${m.id}`} className="block font-serif text-lg text-ink hover:text-signal transition-colors">
                  {m.topic}
                </Link>
                <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">{m.question}</p>
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <Badge tone="neutral">{SUBJECT_MAP[m.subjectId]?.name}</Badge>
                  <Badge tone="cyan">{CATEGORY_MAP[m.category]?.short}</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-line font-mono text-[10px]">
                <span className="text-ink-muted">{formatShortDate(m.capturedAt)}</span>
                <div className="flex items-center gap-2">
                  <Link to={`/app/mistakes/${m.id}`} className="text-cyan-intel hover:underline">Inspect</Link>
                  <button onClick={() => openEdit(m)} className="text-ink-muted hover:text-ink">Edit</button>
                  <button onClick={() => setDeleteTarget(m)} className="text-ink-muted hover:text-status-error">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} onPageChange={setPage} />

      {/* Edit Modal */}
      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={`Edit ${editTarget?.code || ''}`}
        code="NOTEBOOK EDIT"
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                studentApi.updateMistake(editTarget.id, { topic: editTopic, category: ({ CONCEPTUAL_GAP: 'concept_gap', MISINTERPRETATION: 'silly_mistake', CALCULATION_ERROR: 'silly_mistake', FORMULA_RECALL: 'forgot_formula', TIME_PRESSURE: 'ran_out_of_time' })[editCategory] || 'concept_gap' }).then(() => { updateMistake(editTarget.id, { topic: editTopic, category: editCategory, severity: editSeverity }); setEditTarget(null); }).catch((error) => pushToast({ title: 'Could not save changes', message: error.message, tone: 'error' }));
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Topic Label</label>
            <input value={editTopic} onChange={(e) => setEditTopic(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Mistake Category</label>
            <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className={inputClass}>
              {MISTAKE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Severity</label>
            <select value={editSeverity} onChange={(e) => setEditSeverity(e.target.value)} className={inputClass}>
              <option value="HIGH">High Impact</option>
              <option value="MEDIUM">Moderate</option>
              <option value="LOW">Low Impact</option>
            </select>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => { try { await studentApi.deleteMistake(deleteTarget.id); deleteMistake(deleteTarget.id); setDeleteTarget(null); } catch (error) { pushToast({ title: 'Could not delete mistake', message: error.message, tone: 'error' }); } }}
        title={`Delete ${deleteTarget?.code}?`}
        message="This removes the mistake record and its revision history from your account."
        confirmLabel="Delete Record"
        danger
      />
    </div>
  );
}
