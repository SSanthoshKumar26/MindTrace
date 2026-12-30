import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_STUDENT_PROFILE, INITIAL_PARENT_PROFILE, INITIAL_SESSIONS } from '@/data/mockStudents';
import { INITIAL_CHAPTERS } from '@/data/mockMastery';
import { INITIAL_MISTAKES } from '@/data/mockMistakes';
import { INITIAL_EXAMS } from '@/data/mockExams';
import {
  INITIAL_STUDY_TASKS,
  INITIAL_RESCUE_PLAN,
  INITIAL_NOTIFICATIONS,
} from '@/data/mockStudyPlans';
import {
  INITIAL_ADMIN_USERS,
  INITIAL_SCHOOLS,
  INITIAL_AI_JOBS,
  INITIAL_FEEDBACK,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_AUDIT_LOG,
  INITIAL_SUBSCRIPTION_RECORDS,
} from '@/data/mockAdmin';
import { REVISION_HISTORY_LOG } from '@/data/mockTests';
import { clamp, computeNextRevision, generateId } from '@/utils/helpers';

export const useAppStore = create(
  persist(
    (set, get) => ({
      // Appearance & Shell
      theme: 'light',
      sidebarCollapsed: false,
      commandOpen: false,
      shortcutsOpen: false,
      isAuthenticated: false,
      authReady: false,
      authUser: null,
      toasts: [],

      // Domain State
      student: INITIAL_STUDENT_PROFILE,
      parent: INITIAL_PARENT_PROFILE,
      sessions: INITIAL_SESSIONS,
      chapters: INITIAL_CHAPTERS,
      mistakes: INITIAL_MISTAKES,
      exams: INITIAL_EXAMS,
      studyTasks: INITIAL_STUDY_TASKS,
      rescuePlan: INITIAL_RESCUE_PLAN,
      revisionLog: REVISION_HISTORY_LOG,
      notifications: INITIAL_NOTIFICATIONS,

      // Admin State
      adminUsers: INITIAL_ADMIN_USERS,
      schools: INITIAL_SCHOOLS,
      aiJobs: INITIAL_AI_JOBS,
      feedbackList: INITIAL_FEEDBACK,
      supportTickets: INITIAL_SUPPORT_TICKETS,
      auditLog: INITIAL_AUDIT_LOG,
      subscriptions: INITIAL_SUBSCRIPTION_RECORDS,
      featureFlags: {
        ocrPreviewEnabled: true,
        mistakeDnaClustering: true,
        readinessConfidenceBands: true,
        parentPortalBeta: true,
        minorConsentGate: true,
      },

      // UI Actions
      setTheme: (theme) => {
        set({ theme });
      },
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        set({ theme: next });
      },
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setCommandOpen: (v) => set({ commandOpen: v }),
      setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
      setAuthenticated: (v) => set({ isAuthenticated: v, authReady: true }),
      setAuthUser: (user) => set(() => ({
        authUser: user,
        isAuthenticated: Boolean(user),
        authReady: true,
        student: user?.role === 'student' || user?.role === 'teacher' ? {
          ...INITIAL_STUDENT_PROFILE, id: user.id, name: user.name, email: user.email, role: user.role,
          avatarInitials: user.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
          classLevel: user.studentAcademic?.grade ? `Class ${user.studentAcademic.grade}` : '',
          board: user.studentAcademic?.board || '', targetExams: user.studentAcademic?.targetExams || [], subjects: [], streakDays: 0, longestStreak: 0, isSampleProfile: false,
        } : INITIAL_STUDENT_PROFILE,
        parent: user?.role === 'parent' ? { ...INITIAL_PARENT_PROFILE, id: user.id, name: user.name, email: user.email, role: 'parent', linkedStudents: [], isSampleProfile: false } : INITIAL_PARENT_PROFILE,
        chapters: [], mistakes: [], exams: [], studyTasks: [], rescuePlan: [], revisionLog: [], notifications: [],
      })),
      setLiveStudentData: ({ chapters, mistakes, exams, studyTasks = [] }) => set({ chapters, mistakes, exams, studyTasks }),

      pushToast: ({ title, message = '', tone = 'info' }) => {
        const id = generateId('TST');
        set((s) => ({ toasts: [...s.toasts.slice(-4), { id, title, message, tone }] }));
        setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        }, 4200);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      // Mistakes CRUD
      addMistake: (payload) => {
        const id = generateId('MT');
        const newMistake = {
          id,
          code: id,
          status: 'UNRESOLVED',
          capturedAt: new Date().toISOString().slice(0, 10),
          nextReviewDate: new Date().toISOString().slice(0, 10),
          intervalDays: 1,
          confidence: 2,
          difficulty: 3,
          attemptsCount: 1,
          attemptHistory: [{ date: new Date().toISOString().slice(0, 10), result: 'INCORRECT', note: 'Initial capture' }],
          ...payload,
        };
        set((s) => ({
          mistakes: [newMistake, ...s.mistakes],
          student: { ...s.student, aiScansUsed: Math.min(s.student.aiScansQuota, s.student.aiScansUsed + 1) },
          chapters: s.chapters.map((ch) =>
            ch.id === newMistake.chapterId
              ? {
                  ...ch,
                  unresolvedMistakes: ch.unresolvedMistakes + 1,
                  mastery: clamp(ch.mastery - 1, 10, 99),
                  attempts: ch.attempts + 1,
                }
              : ch
          ),
          notifications: [
            {
              id: generateId('NTF'),
              type: 'revision',
              title: `Captured ${newMistake.code} into notebook`,
              body: `Scheduled for first active recall inside Today's Fix.`,
              time: new Date().toISOString(),
              read: false,
              link: `/app/mistakes/${newMistake.id}`,
            },
            ...s.notifications,
          ],
        }));
        get().pushToast({ title: 'Mistake logged', message: `${id} added to notebook & revision queue.`, tone: 'success' });
        return newMistake;
      },

      updateMistake: (id, patch) => {
        set((s) => ({
          mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        }));
        get().pushToast({ title: 'Record updated', message: `Changes saved for ${id}.`, tone: 'info' });
      },

      deleteMistake: (id) => {
        const target = get().mistakes.find((m) => m.id === id);
        set((s) => ({
          mistakes: s.mistakes.filter((m) => m.id !== id),
          chapters:
            target && target.status !== 'RESOLVED'
              ? s.chapters.map((ch) =>
                  ch.id === target.chapterId
                    ? { ...ch, unresolvedMistakes: Math.max(0, ch.unresolvedMistakes - 1) }
                    : ch
                )
              : s.chapters,
        }));
        get().pushToast({ title: 'Mistake removed', message: `${id} deleted from local notebook.`, tone: 'warning' });
      },

      resolveMistake: (id) => {
        const target = get().mistakes.find((m) => m.id === id);
        if (!target) return;
        const alreadyResolved = target.status === 'RESOLVED';
        set((s) => ({
          mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, status: 'RESOLVED' } : m)),
          chapters: alreadyResolved
            ? s.chapters
            : s.chapters.map((ch) =>
                ch.id === target.chapterId
                  ? {
                      ...ch,
                      unresolvedMistakes: Math.max(0, ch.unresolvedMistakes - 1),
                      mastery: clamp(ch.mastery + 3, 0, 99),
                      retention: clamp(ch.retention + 3, 0, 99),
                    }
                  : ch
              ),
        }));
        get().pushToast({ title: 'Mistake resolved', message: `Mastery adjusted for ${target.chapterId}.`, tone: 'success' });
      },

      recordRevisionAttempt: ({ mistakeId, correct, confidence = 3, difficulty = 3, note = '', schedule = null }) => {
        const m = get().mistakes.find((item) => item.id === mistakeId);
        if (!m) return null;
        const sched = schedule || computeNextRevision({
          correct,
          confidence,
          difficulty,
          priorInterval: m.intervalDays || 1,
        });
        const newStatus = correct && confidence >= 4 && sched.intervalDays >= 5 ? 'RESOLVED' : correct ? 'IN_REVISION' : 'UNRESOLVED';
        const today = new Date().toISOString().slice(0, 10);
        set((s) => {
          const existingLogIdx = s.revisionLog.findIndex((r) => r.date === today);
          const nextLog = [...s.revisionLog];
          if (existingLogIdx >= 0) {
            const cur = nextLog[existingLogIdx];
            nextLog[existingLogIdx] = {
              ...cur,
              completed: cur.completed + 1,
              correct: cur.correct + (correct ? 1 : 0),
              avgConfidence: Number(((cur.avgConfidence * cur.completed + confidence) / (cur.completed + 1)).toFixed(1)),
              minutes: cur.minutes + 4,
            };
          } else {
            nextLog.unshift({
              id: generateId('REV'),
              date: today,
              completed: 1,
              correct: correct ? 1 : 0,
              overdue: 0,
              avgConfidence: confidence,
              minutes: 4,
            });
          }

          return {
            mistakes: s.mistakes.map((item) =>
              item.id === mistakeId
                ? {
                    ...item,
                    status: newStatus,
                    confidence,
                    difficulty,
                    intervalDays: sched.intervalDays,
                    nextReviewDate: sched.nextReviewDate,
                    attemptsCount: item.attemptsCount + 1,
                    attemptHistory: [
                      { date: today, result: correct ? 'CORRECT' : 'INCORRECT', note: note || (correct ? `Confidence ${confidence}/5` : 'Reset to 24h queue') },
                      ...(item.attemptHistory || []),
                    ],
                  }
                : item
            ),
            chapters: s.chapters.map((ch) =>
              ch.id === m.chapterId
                ? {
                    ...ch,
                    mastery: clamp(ch.mastery + (correct ? 4 : -2), 10, 99),
                    retention: clamp(ch.retention + (correct ? 5 : -3), 10, 99),
                    revisionStability: clamp(ch.revisionStability + (correct ? 4 : -2), 10, 99),
                    lastReviewed: today,
                    unresolvedMistakes:
                      newStatus === 'RESOLVED' && m.status !== 'RESOLVED'
                        ? Math.max(0, ch.unresolvedMistakes - 1)
                        : ch.unresolvedMistakes,
                  }
                : ch
            ),
            revisionLog: nextLog,
            student: { ...s.student, streakDays: Math.max(s.student.streakDays, 14) },
          };
        });
        return sched;
      },

      // Exams CRUD
      addExam: (exam) => {
        const created = { id: generateId('EXM'), status: 'UPCOMING', ...exam };
        set((s) => ({ exams: [created, ...s.exams] }));
        get().pushToast({ title: 'Exam added', message: `${created.title} scheduled.`, tone: 'success' });
        return created;
      },
      updateExam: (id, patch) => {
        set((s) => ({ exams: s.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
        get().pushToast({ title: 'Exam updated', message: 'Calendar details saved.', tone: 'info' });
      },
      deleteExam: (id) => {
        set((s) => ({ exams: s.exams.filter((e) => e.id !== id) }));
        get().pushToast({ title: 'Exam deleted', message: 'Removed from calendar.', tone: 'warning' });
      },

      // Study Planner & Rescue Plan
      toggleStudyTask: (id) =>
        set((s) => ({
          studyTasks: s.studyTasks.map((t) =>
            t.id === id ? { ...t, completed: !t.completed, missed: false } : t
          ),
        })),
      addStudyTask: (task) => {
        const created = { id: generateId('TSK'), completed: false, missed: false, ...task };
        set((s) => ({ studyTasks: [created, ...s.studyTasks] }));
        get().pushToast({ title: 'Task added', message: created.title, tone: 'success' });
      },
      replaceStudyTasks: (tasks) => {
        set({ studyTasks: tasks });
        get().pushToast({ title: 'Adaptive plan regenerated', message: `${tasks.length} prioritized blocks scheduled from weak chapters.`, tone: 'success' });
      },
      toggleRescueTask: (dayNumber, taskId) =>
        set((s) => ({
          rescuePlan: s.rescuePlan.map((d) =>
            d.dayNumber === dayNumber
              ? {
                  ...d,
                  tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
                }
              : d
          ),
        })),

      // Notifications
      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),

      // Profile, Consent, Sessions & Subscription
      updateStudentProfile: (patch) => {
        set((s) => ({ student: { ...s.student, ...patch } }));
        get().pushToast({ title: 'Profile saved', message: 'Changes stored locally.', tone: 'success' });
      },
      updateConsent: (patch) => {
        set((s) => ({
          student: { ...s.student, consent: { ...s.student.consent, ...patch } },
          parent: {
            ...s.parent,
            linkedStudents: s.parent.linkedStudents.map((ls) =>
              ls.studentId === s.student.id
                ? {
                    ...ls,
                    rawImagesAllowed: patch.shareQuestionImages ?? ls.rawImagesAllowed,
                    activityLogAllowed: patch.shareRawActivityLog ?? ls.activityLogAllowed,
                  }
                : ls
            ),
          },
        }));
        get().pushToast({ title: 'Privacy consent updated', message: 'Parent workspace scope updated immediately.', tone: 'info' });
      },
      revokeSession: (id) => {
        set((s) => ({ sessions: s.sessions.filter((ses) => ses.id !== id) }));
        get().pushToast({ title: 'Session revoked', message: `${id} terminated (simulated).`, tone: 'warning' });
      },
      changePlan: (planId) => {
        set((s) => ({
          student: {
            ...s.student,
            plan: planId,
            aiScansQuota: planId === 'premium' ? 300 : 25,
          },
        }));
        get().pushToast({
          title: `Switched to ${planId === 'premium' ? 'Premium Preview' : 'Free Preview'}`,
          message: 'Simulated subscription state updated (no payment charged).',
          tone: 'success',
        });
      },

      // Admin Mutations
      toggleAdminUserStatus: (id) =>
        set((s) => ({
          adminUsers: s.adminUsers.map((u) =>
            u.id === id ? { ...u, status: u.status === 'Suspended' ? 'Active' : 'Suspended' } : u
          ),
          auditLog: [
            {
              id: generateId('AUD'),
              actor: 'admin@mindtrace.local',
              action: `Toggled account status for ${id}`,
              target: 'User Directory',
              timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
            },
            ...s.auditLog,
          ],
        })),
      updateTicketStatus: (id, status) =>
        set((s) => ({
          supportTickets: s.supportTickets.map((t) =>
            t.id === id ? { ...t, status, updated: new Date().toISOString().slice(0, 16).replace('T', ' ') } : t
          ),
        })),
      updateFeedbackStatus: (id, status) =>
        set((s) => ({
          feedbackList: s.feedbackList.map((f) => (f.id === id ? { ...f, status } : f)),
        })),
      updateChapterWeight: (chapterId, examWeight) =>
        set((s) => ({
          chapters: s.chapters.map((c) => (c.id === chapterId ? { ...c, examWeight } : c)),
          auditLog: [
            {
              id: generateId('AUD'),
              actor: 'admin@mindtrace.local',
              action: `Updated syllabus weight ${chapterId} → ${examWeight}`,
              target: 'Syllabus Registry',
              timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
            },
            ...s.auditLog,
          ],
        })),
      toggleFeatureFlag: (key) =>
        set((s) => ({ featureFlags: { ...s.featureFlags, [key]: !s.featureFlags[key] } })),

      resetDemoData: () => {
        set({
          student: INITIAL_STUDENT_PROFILE,
          parent: INITIAL_PARENT_PROFILE,
          chapters: INITIAL_CHAPTERS,
          mistakes: INITIAL_MISTAKES,
          exams: INITIAL_EXAMS,
          studyTasks: INITIAL_STUDY_TASKS,
          rescuePlan: INITIAL_RESCUE_PLAN,
          notifications: INITIAL_NOTIFICATIONS,
          revisionLog: REVISION_HISTORY_LOG,
        });
        get().pushToast({ title: 'Demo data restored', message: 'Workspace reset to baseline sample records.', tone: 'info' });
      },
    }),
    {
      name: 'mindtrace-console-store-v2',
      version: 3,
      migrate: (persistedState) => ({ ...persistedState, theme: 'dark' }),
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        student: state.student,
        parent: state.parent,
        chapters: state.chapters,
        mistakes: state.mistakes,
        exams: state.exams,
        studyTasks: state.studyTasks,
        rescuePlan: state.rescuePlan,
        revisionLog: state.revisionLog,
        notifications: state.notifications,
        featureFlags: state.featureFlags,
      }),
    }
  )
);

// Helper selector to compute overall readiness transparently
export function computeReadinessMetrics(chapters = [], mistakes = []) {
  if (!chapters.length) return { overall: 0, confidenceLow: 0, confidenceHigh: 0, subjectScores: {} };
  const weightMap = { High: 1.4, Medium: 1.0, Low: 0.7 };
  let weightedSum = 0;
  let totalWeight = 0;
  const subjAgg = {};

  for (const ch of chapters) {
    const w = weightMap[ch.examWeight] || 1;
    weightedSum += (ch.mastery * 0.65 + ch.retention * 0.35) * w;
    totalWeight += w;
    if (!subjAgg[ch.subjectId]) subjAgg[ch.subjectId] = { sum: 0, count: 0 };
    subjAgg[ch.subjectId].sum += ch.mastery;
    subjAgg[ch.subjectId].count += 1;
  }
  const unresolvedHigh = mistakes.filter((m) => m.status === 'UNRESOLVED' && m.severity === 'HIGH').length;
  const base = totalWeight ? weightedSum / totalWeight : 0;
  const overall = clamp(Math.round(base - unresolvedHigh * 0.6), 20, 96);
  const subjectScores = Object.fromEntries(
    Object.entries(subjAgg).map(([k, v]) => [k, Math.round(v.sum / v.count)])
  );
  return {
    overall,
    confidenceLow: clamp(overall - 6, 15, 92),
    confidenceHigh: clamp(overall + 5, 25, 99),
    unresolvedHigh,
    subjectScores,
  };
}
