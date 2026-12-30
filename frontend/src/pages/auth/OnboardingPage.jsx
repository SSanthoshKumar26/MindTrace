import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { studentApi } from '@/services/roleApi';
import { authApi } from '@/services/authApi';
import { cn } from '@/utils/helpers';

export function OnboardingPage() {
  const navigate = useNavigate();
  const student = useAppStore((s) => s.student);
  const authUser = useAppStore((s) => s.authUser);
  const setAuthUser = useAppStore((s) => s.setAuthUser);
  const setLiveStudentData = useAppStore((s) => s.setLiveStudentData);
  const updateStudentProfile = useAppStore((s) => s.updateStudentProfile);
  const [step, setStep] = useState(0);
  const [classLevel, setClassLevel] = useState(authUser?.studentAcademic?.grade ? `Class ${authUser.studentAcademic.grade}` : student.classLevel);
  const [board, setBoard] = useState(authUser?.studentAcademic?.board || student.board);
  const [target, setTarget] = useState(authUser?.studentAcademic?.targetExams?.[0] || student.targetExams[0] || 'JEE Main');
  const [dailyHours, setDailyHours] = useState(student.dailyStudyHours);
  const [examDate, setExamDate] = useState(authUser?.studentAcademic?.examDate ? new Date(authUser.studentAcademic.examDate).toISOString().slice(0, 10) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState(student.subjects);

  const toggleSubj = (code) => {
    setSelectedSubjects((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const finish = async () => {
    setSaving(true); setError('');
    const grade = Number(String(classLevel).replace(/\D/g, '')) || 12;
    try {
      await studentApi.updateProfile({ grade, board, targetExams: [target], ...(examDate ? { examDate } : {}) });
      updateStudentProfile({ classLevel: `Class ${grade}`, board, targetExams: [target], dailyStudyHours: Number(dailyHours), subjects: selectedSubjects });
      const result = await authApi.getCurrentUser();
      setAuthUser(result.user);
      setLiveStudentData(await studentApi.workspace(result.user));
      navigate('/app/dashboard');
    } catch (requestError) { setError(requestError.message || 'Could not save onboarding details.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
          SETUP / STEP 0{step + 1} OF 03
        </span>
        <div className="flex gap-1 w-28">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn('h-1 flex-1', i <= step ? 'bg-signal' : 'bg-charcoal/15')} />
          ))}
        </div>
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <h2 className="font-serif text-[32px] text-charcoal leading-tight">Academic track &amp; board.</h2>
          <div className="grid grid-cols-2 gap-2">
            {['Class 9', 'Class 10', 'Class 11', 'Class 12'].map((lvl) => (
              <button key={lvl} type="button" onClick={() => setClassLevel(lvl)} className={cn('py-3 border font-mono text-xs', classLevel === lvl ? 'bg-charcoal text-ivory-100 border-charcoal' : 'bg-ivory-50 border-charcoal/20')}>
                {lvl}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['CBSE', 'ISC', 'State'].map((b) => (
              <button key={b} type="button" onClick={() => setBoard(b)} className={cn('py-2.5 border font-mono text-xs', board === b ? 'bg-signal text-navy-950 border-signal font-semibold' : 'bg-ivory-50 border-charcoal/20')}>
                {b}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="font-serif text-[32px] text-charcoal leading-tight">Subjects &amp; exam goal.</h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { c: 'PHY', n: 'Physics' },
              { c: 'CHM', n: 'Chemistry' },
              { c: 'MTH', n: 'Mathematics' },
              { c: 'BIO', n: 'Biology' },
            ].map((s) => {
              const on = selectedSubjects.includes(s.c);
              return (
                <button key={s.c} type="button" onClick={() => toggleSubj(s.c)} className={cn('px-3 py-2.5 border flex items-center justify-between text-xs', on ? 'bg-charcoal text-ivory-100 border-charcoal' : 'bg-ivory-50 border-charcoal/20')}>
                  <span>{s.n}</span>
                  {on && <Check className="w-3.5 h-3.5 text-signal" />}
                </button>
              );
            })}
          </div>
          <div className="space-y-1.5">
            <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal/70">Primary Target Exam</label>
            <select value={target} onChange={(e) => setTarget(e.target.value)} className="w-full bg-ivory-50 border border-charcoal/25 px-3 py-2.5 text-sm">
              <option>JEE Main</option>
              <option>JEE Advanced</option>
              <option>NEET UG</option>
              <option>CUET</option>
              <option>CBSE Board Finals</option>
            </select>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="font-serif text-[32px] text-charcoal leading-tight">Daily study bandwidth.</h2>
          <p className="text-xs text-charcoal/75">Used by the Adaptive Study Planner and Seven-Day Rescue workload allocator.</p>
          <div className="border border-charcoal/20 bg-ivory-50 p-5 space-y-3">
            <div className="flex justify-between font-mono text-sm">
              <span>Target Study Window</span>
              <span className="text-signal font-semibold">{dailyHours} hrs / day</span>
            </div>
            <input type="range" min="1.5" max="10" step="0.5" value={dailyHours} onChange={(e) => setDailyHours(e.target.value)} className="w-full accent-signal" />
          </div>
          <label className="block space-y-1.5"><span className="font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal/70">Target exam date (optional)</span><input type="date" min={new Date().toISOString().slice(0, 10)} value={examDate} onChange={(event) => setExamDate(event.target.value)} className="w-full bg-ivory-50 border border-charcoal/25 px-3 py-2.5 text-sm" /></label>
        </div>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-charcoal/15">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-charcoal/70 disabled:opacity-30">
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
        {step < 2 ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} className="inline-flex items-center gap-2 px-5 py-2.5 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em]">
            Next <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button type="button" onClick={finish} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 bg-signal text-navy-950 font-mono text-[11px] uppercase tracking-[0.12em] font-semibold disabled:opacity-60">
            {saving ? 'Saving…' : 'Launch Console'} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-status-error">{error}</p>}
    </div>
  );
}
