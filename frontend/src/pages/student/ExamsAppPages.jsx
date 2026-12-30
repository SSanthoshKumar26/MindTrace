import { useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Plus, Calendar as CalIcon, Trash2, Pencil, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  PageHeader,
  ConsolePanel,
  Badge,
  Button,
  Modal,
  ConfirmDialog,
  ProgressBar,
  Tabs,
  inputClass,
  labelClass,
} from '@/components/ui/Primitives';
import { SUBJECTS, SUBJECT_MAP, getMasteryBand } from '@/constants/taxonomy';
import { daysUntil, formatFullDate, cn } from '@/utils/helpers';
import { studentApi } from '@/services/roleApi';

export function ExamCalendarPage() {
  const navigate = useNavigate();
  const exams = useAppStore((s) => s.exams);
  const addExam = useAppStore((s) => s.addExam);
  const updateExam = useAppStore((s) => s.updateExam);
  const deleteExam = useAppStore((s) => s.deleteExam);
  const pushToast = useAppStore((s) => s.pushToast);
  const [saving, setSaving] = useState(false);
  const [erpFile, setErpFile] = useState(null);
  const [erpStatus, setErpStatus] = useState('');
  const [erpBusy, setErpBusy] = useState(false);
  const [erpPreview, setErpPreview] = useState(null);
  const [erpMapping, setErpMapping] = useState({});

  const [tab, setTab] = useState('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);

  const [title, setTitle] = useState('');
  const [type, setType] = useState('Mock Test');
  const [date, setDate] = useState('2027-01-15');
  const [time, setTime] = useState('09:00');
  const [targetScore, setTargetScore] = useState('');
  const [subjects, setSubjects] = useState(['PHY', 'CHM', 'MTH']);
  const [notes, setNotes] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setType('Mock Test');
    setDate('2027-01-15');
    setTime('09:00');
    setTargetScore('');
    setSubjects(['PHY', 'CHM', 'MTH']);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (ex) => {
    setEditing(ex);
    setTitle(ex.title);
    setType(ex.type);
    setDate(ex.date);
    setTime(ex.time || '09:00');
    setTargetScore(ex.targetScore || '');
    setSubjects(ex.subjects || ['PHY']);
    setNotes(ex.notes || '');
    setModalOpen(true);
  };

  const saveExam = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      type,
      date,
      time,
      durationMins: 180,
      targetScore: targetScore.trim() || 'TBD',
      subjects: subjects.length ? subjects : ['PHY'],
      notes,
      syllabusChapterIds: editing?.syllabusChapterIds || ['PHY-12-03', 'MTH-12-02', 'CHM-12-04'],
    };
    setSaving(true);
    try {
      const body = { name: payload.title, date: payload.date, subjects: payload.subjects.map((id) => SUBJECT_MAP[id]?.name || id), type: payload.type, time: payload.time, targetScore: payload.targetScore, notes: payload.notes };
      const result = editing ? await studentApi.updateExam(editing.id, body) : await studentApi.createExam(body);
      const normalized = { ...payload, id: result._id, title: result.name, status: new Date(result.date) >= new Date() ? 'UPCOMING' : 'COMPLETED' };
      if (editing) updateExam(editing.id, normalized); else addExam(normalized);
      setModalOpen(false);
    } catch (error) { pushToast({ title: 'Could not save exam', message: error.message, tone: 'error' }); }
    finally { setSaving(false); }
  };

  const toggleSubj = (id) =>
    setSubjects((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));

  const upcoming = exams.filter((e) => e.status === 'UPCOMING').sort((a, b) => a.date.localeCompare(b.date));
  const completed = exams.filter((e) => e.status === 'COMPLETED').sort((a, b) => b.date.localeCompare(a.date));

  // January 2027 starts on Friday (offset 5 for Sun-first calendar)
  const janCells = useMemo(() => {
    const pad = Array.from({ length: 5 }, (_, i) => ({ empty: true, key: `p-${i}` }));
    const days = Array.from({ length: 31 }, (_, i) => {
      const day = i + 1;
      const iso = `2027-01-${String(day).padStart(2, '0')}`;
      return { day, iso, events: exams.filter((e) => e.date === iso) };
    });
    return [...pad, ...days];
  }, [exams]);

  const list = tab === 'upcoming' ? upcoming : completed;

  const previewErp = async (demo = false) => {
    setErpBusy(true); setErpStatus('');
    try {
      const csv = !demo && erpFile ? await erpFile.text() : undefined;
      const response = await studentApi.previewErpRecords({ source: demo ? 'demo' : 'csv', format: 'csv', csv, demo });
      setErpPreview({ csv, demo, ...response }); setErpMapping(response.mapping || {});
    } catch (error) { setErpStatus(error.message || 'Preview failed.'); }
    finally { setErpBusy(false); }
  };
  const importErp = async () => {
    setErpBusy(true); setErpStatus('');
    try {
      const response = await studentApi.importErpRecords({ source: erpPreview.demo ? 'demo' : 'csv', format: 'csv', csv: erpPreview.csv, mapping: erpMapping, demo: erpPreview.demo });
      const imported = response.imported ?? 0;
      if (imported) {
        const records = await studentApi.exams();
        records.filter((record) => ['erp_import', 'erp_api', 'demo'].includes(record.source)).forEach((record) => {
          const normalized = { id: record._id, title: record.name, type: record.source === 'demo' ? 'Demo import' : 'School import', source: record.source, date: new Date(record.date).toISOString().slice(0, 10), subjects: record.subject ? [record.subject] : [], targetScore: record.marksObtained != null ? `${record.marksObtained}/${record.maxMarks ?? '?'}` : '', status: new Date(record.date) >= new Date() ? 'UPCOMING' : 'COMPLETED', notes: record.source === 'demo' ? 'Demo data · not synced from a school ERP' : 'Imported from school data' };
          const existing = exams.find((item) => item.id === record._id);
          if (existing) updateExam(record._id, normalized); else addExam(normalized);
        });
      }
      setErpStatus(`${response.demo ? 'Demo data' : 'ERP import'}: ${response.message}`);
      setErpPreview(null);
    } catch (error) { setErpStatus(error.message || 'Import failed.'); }
    finally { setErpBusy(false); }
  };
  const refreshErpPreview = async () => {
    if (!erpPreview) return;
    setErpBusy(true);
    try {
      const refreshed = await studentApi.previewErpRecords({ source: erpPreview.demo ? 'demo' : 'csv', format: 'csv', csv: erpPreview.csv, mapping: erpMapping, demo: erpPreview.demo });
      setErpPreview({ ...erpPreview, ...refreshed }); setErpMapping(refreshed.mapping || erpMapping);
    } catch (error) { setErpStatus(error.message || 'Could not refresh preview.'); }
    finally { setErpBusy(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PLANNING / EXAMS"
        title="Exam Calendar"
        description="Track upcoming mocks, pre-boards, and national exam targets with readiness links and CRUD controls."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" /> Add Exam
          </Button>
        }
      />

      <ConsolePanel code="SCHOOL DATA" title="Import exam dates and marks" subtitle="Vendor-neutral field mapping · demo records are labeled and never represent a real school sync">
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" accept=".csv,text/csv" onChange={(event) => setErpFile(event.target.files?.[0] || null)} aria-label="Choose ERP CSV export" className="max-w-full text-sm text-ink-secondary" />
          <Button size="sm" disabled={!erpFile || erpBusy} onClick={() => previewErp(false)}>{erpBusy ? 'Preparing…' : 'Preview CSV'}</Button>
          <Button size="sm" variant="outline" disabled={erpBusy} onClick={() => previewErp(true)}>Preview local demo data</Button>
        </div>
        <p className="mt-2 text-xs text-ink-muted">Choose any ERP column names in the mapping step. Supported dates include ISO and DD/MM/YYYY. Demo records are visibly separate from real ERP imports.</p>
        {erpPreview && <div className="mt-4 space-y-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-ink">Preview · {erpPreview.totalRows} rows · {erpPreview.validRows} valid · {erpPreview.invalidRows} need correction</p><div className="flex gap-2"><Button size="sm" variant="outline" disabled={erpBusy} onClick={refreshErpPreview}>Update preview</Button><Button size="sm" disabled={erpBusy || erpPreview.validRows === 0 || !erpMapping.name || !erpMapping.date} onClick={importErp}>Confirm import</Button></div></div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{[['name','Exam name'],['date','Exam date'],['subject','Subject'],['marks','Marks'],['maxMarks','Maximum marks'],['id','Record ID (optional)']].map(([field,label]) => <label key={field} className="text-xs text-ink-muted">{label}<select className={`${inputClass} mt-1`} value={erpMapping[field] || ''} onChange={(event) => setErpMapping((current) => ({ ...current, [field]: event.target.value }))}><option value="">(not mapped)</option>{erpPreview.headers.map((header) => <option key={header} value={header}>{header}</option>)}</select></label>)}</div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-line text-ink-muted"><th className="p-2">Row</th><th className="p-2">Exam</th><th className="p-2">Date</th><th className="p-2">Subject</th><th className="p-2">Marks</th><th className="p-2">Status</th></tr></thead><tbody>{erpPreview.sample.map((row) => <tr key={row.row} className="border-b border-line/50"><td className="p-2">{row.row}</td><td className="p-2">{row.name || '—'}</td><td className="p-2">{row.date || '—'}</td><td className="p-2">{row.subject || '—'}</td><td className="p-2">{row.marks ?? '—'}{row.maxMarks != null ? ` / ${row.maxMarks}` : ''}</td><td className={`p-2 ${row.error ? 'text-status-error' : 'text-status-success'}`}>{row.error || (row.source === 'demo' ? 'Demo' : 'Ready')}</td></tr>)}</tbody></table></div>
        </div>}
        {erpStatus && <p role="status" className="mt-2 text-sm text-ink-secondary">{erpStatus}</p>}
      </ConsolePanel>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'upcoming', label: 'Upcoming Exams', count: upcoming.length },
          { id: 'calendar', label: 'January 2027 Grid' },
          { id: 'history', label: 'Completed History', count: completed.length },
        ]}
      />

      {tab === 'calendar' ? (
        <ConsolePanel code="CAL / JAN 2027" title="Monthly Exam Schedule">
          <div className="grid grid-cols-7 gap-1 mb-1 font-mono text-[10px] uppercase text-ink-muted text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {janCells.map((cell) =>
              cell.empty ? (
                <div key={cell.key} className="h-20 sm:h-24 bg-void/40 border border-line/40" />
              ) : (
                <div key={cell.iso} className="h-20 sm:h-24 bg-surface border border-line p-1.5 flex flex-col justify-between overflow-hidden">
                  <span className="font-mono text-[10px] text-ink-muted">{cell.day}</span>
                  <div className="space-y-1">
                    {cell.events.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => navigate(`/app/exams/${ev.id}`)}
                        className="w-full text-left px-1.5 py-0.5 bg-signal/20 border border-signal/50 text-[9px] font-mono text-signal truncate block hover:bg-signal hover:text-navy-950 transition-colors"
                      >
                        {ev.title}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </ConsolePanel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((ex) => {
            const dLeft = daysUntil(ex.date);
            return (
              <div key={ex.id} className="bg-surface border border-line p-5 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone={ex.source === 'demo' ? 'warning' : ex.status === 'UPCOMING' ? 'signal' : 'success'}>{ex.source === 'demo' ? 'DEMO DATA' : ex.type}</Badge>
                      {ex.status === 'UPCOMING' && (
                        <span className="font-mono text-[10px] text-cyan-intel">D−{Math.max(0, dLeft)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(ex)} className="p-1 text-ink-muted hover:text-ink" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDelTarget(ex)} className="p-1 text-ink-muted hover:text-status-error" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <Link to={`/app/exams/${ex.id}`} className="block font-serif text-2xl text-ink hover:text-signal transition-colors">
                    {ex.title}
                  </Link>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1"><CalIcon className="w-3 h-3" /> {formatFullDate(ex.date)}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {ex.time}</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {ex.subjects.map((s) => <Badge key={s} tone="neutral">{SUBJECT_MAP[s]?.name || s}</Badge>)}
                    <Badge tone="cyan">Target: {ex.targetScore}</Badge>
                    {ex.actualScore && <Badge tone="success">Score: {ex.actualScore}</Badge>}
                  </div>
                  {ex.notes && <p className="text-xs text-ink-secondary pt-1">{ex.notes}</p>}
                </div>
                <div className="pt-3 border-t border-line flex justify-between items-center font-mono text-[10px]">
                  <span className="text-ink-muted">{ex.syllabusChapterIds?.length || 0} chapters mapped</span>
                  <Link to={`/app/exams/${ex.id}`} className="text-signal hover:underline inline-flex items-center gap-1">
                    Inspect Readiness <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Exam' : 'Schedule New Exam'} code="EXAM ENTRY">
        <form onSubmit={saveExam} className="space-y-4">
          <div>
            <label className={labelClass}>Exam Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="e.g. Chemistry Pre-Board Paper" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
                <option>Mock Test</option>
                <option>Pre-Board</option>
                <option>Unit Test</option>
                <option>National Exam</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Time</label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Subjects</label>
            <div className="flex gap-2">
              {SUBJECTS.slice(0, 3).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSubj(s.id)}
                  className={cn(
                    'px-3 py-1.5 border font-mono text-xs',
                    subjects.includes(s.id) ? 'bg-signal text-navy-950 border-signal font-semibold' : 'bg-elevated border-line text-ink-secondary'
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelClass}>Target Score / Percentile</label>
            <input value={targetScore} onChange={(e) => setTargetScore(e.target.value)} className={inputClass} placeholder="e.g. 64 / 70 or 98 %ile" />
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">{editing ? 'Save Changes' : 'Add Exam'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={async () => { try { await studentApi.deleteExam(delTarget.id); deleteExam(delTarget.id); setDelTarget(null); } catch (error) { pushToast({ title: 'Could not delete exam', message: error.message, tone: 'error' }); } }}
        title={`Remove "${delTarget?.title}"?`}
        message="This exam will be removed from your local calendar and countdown."
        confirmLabel="Remove"
        danger
      />
    </div>
  );
}

export function ExamDetailPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const exams = useAppStore((s) => s.exams);
  const chapters = useAppStore((s) => s.chapters);
  const pushToast = useAppStore((s) => s.pushToast);

  const exam = exams.find((e) => e.id === examId);
  if (!exam) {
    return (
      <div className="py-16 text-center space-y-3">
        <div className="font-mono text-xs text-signal">EXAM NOT FOUND</div>
        <Button variant="outline" size="sm" onClick={() => navigate('/app/exams')}>Return to Calendar</Button>
      </div>
    );
  }

  const mappedChapters = chapters.filter((c) => exam.syllabusChapterIds?.includes(c.id));
  const avgMastery = mappedChapters.length
    ? Math.round(mappedChapters.reduce((a, b) => a + b.mastery, 0) / mappedChapters.length)
    : 0;
  const weakAreas = [...mappedChapters].sort((a, b) => a.mastery - b.mastery).slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
        <Link to="/app/exams" className="hover:text-signal inline-flex items-center gap-1"><ArrowLeft className="w-3 h-3" /> Exam Calendar</Link>
        <span>/</span>
        <span className="text-ink">{exam.id}</span>
      </div>

      <PageHeader
        eyebrow={`${exam.type} · ${formatFullDate(exam.date)} · ${exam.time}`}
        badge={<Badge tone="cyan">D−{Math.max(0, daysUntil(exam.date))}</Badge>}
        title={exam.title}
        description={exam.notes || `Target: ${exam.targetScore} · ${mappedChapters.length} syllabus chapters tracked`}
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              pushToast({ title: 'Rescue plan synchronized', message: `Loaded priority tasks for ${exam.title}.`, tone: 'success' });
              navigate('/app/study-planner/rescue');
            }}
          >
            Generate Exam Rescue Plan <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <ConsolePanel code="READY" title="Exam-Specific Readiness (Estimate)" className="lg:col-span-4">
          <div className="font-mono text-5xl text-ink tabular-nums">{avgMastery}%</div>
          <div className="font-mono text-xs text-cyan-intel mt-1">Target: {exam.targetScore}</div>
          <ProgressBar value={avgMastery} color={getMasteryBand(avgMastery).color} height={6} className="mt-4" />
          <div className="mt-5 pt-4 border-t border-line space-y-2">
            <div className="label-tech text-signal">Weakest Mapped Chapters</div>
            {weakAreas.map((c) => (
              <Link key={c.id} to={`/app/mastery/${c.id}`} className="flex justify-between text-xs py-1 border-b border-line/60 hover:text-signal">
                <span className="truncate">{c.name}</span>
                <span className="font-mono text-status-error">{c.mastery}%</span>
              </Link>
            ))}
          </div>
        </ConsolePanel>

        <ConsolePanel code="SYL" title={`Mapped Syllabus (${mappedChapters.length} chapters)`} className="lg:col-span-8" noPadding>
          <div className="divide-y divide-line">
            {mappedChapters.map((c) => {
              const b = getMasteryBand(c.mastery);
              return (
                <Link key={c.id} to={`/app/mastery/${c.id}`} className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-elevated/60">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-signal mr-2">{c.id}</span>
                    <span className="text-sm text-ink">{c.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 w-36">
                    <ProgressBar value={c.mastery} color={b.color} height={4} className="flex-1" />
                    <span className="font-mono text-xs w-9 text-right" style={{ color: b.color }}>{c.mastery}%</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </ConsolePanel>
      </div>
    </div>
  );
}
