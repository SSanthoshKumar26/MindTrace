import { apiRequest } from '@/services/authApi';

const withQuery = (path, values = {}) => {
  const params = new URLSearchParams(Object.entries(values).filter(([, value]) => value != null && value !== ''));
  return params.size ? `${path}?${params}` : path;
};
const subjectCode = (subject = '') => {
  const value = subject.toLowerCase();
  if (value.includes('chem')) return 'CHM';
  if (value.includes('math')) return 'MTH';
  if (value.includes('bio')) return 'BIO';
  if (value.includes('phys')) return 'PHY';
  return subject.toUpperCase().slice(0, 3) || 'GEN';
};
const categoryCode = (category) => ({ concept_gap: 'CONCEPTUAL_GAP', silly_mistake: 'CALCULATION_ERROR', forgot_formula: 'FORMULA_RECALL', ran_out_of_time: 'TIME_PRESSURE' })[category] || 'CONCEPTUAL_GAP';

export const studentApi = {
  profile: () => apiRequest('/students/profile'),
  updateProfile: (studentAcademic) => apiRequest('/students/profile', { method: 'PATCH', body: { studentAcademic } }),
  syllabus: (filters) => apiRequest(withQuery('/students/syllabus', filters)),
  questions: (filters) => apiRequest(withQuery('/students/questions', filters)),
  workspace: async (user) => {
    const [mistakesResult, progressResult, examsResult, syllabusResult, studyTasksResult] = await Promise.allSettled([
      studentApi.mistakes(), studentApi.progress(), studentApi.exams(),
      studentApi.syllabus({ classLevel: user.studentAcademic?.grade, board: user.studentAcademic?.board }), studentApi.studyTasks(),
    ]);
    const mistakes = mistakesResult.status === 'fulfilled' ? mistakesResult.value.map((item) => ({
      ...item, id: item._id, subjectId: subjectCode(item.subject), chapterId: item.syllabusId || item.chapter,
      topic: item.topic || item.chapter, question: item.questionText, status: item.status === 'resolved' ? 'RESOLVED' : 'UNRESOLVED',
      diagnosis: item.diagnosis || item.explanation || '', explanation: item.explanation || '', correctAnswer: item.correctAnswer || '',
      stepByStepSolution: item.stepByStepSolution || '', conceptExplanation: item.conceptExplanation || item.explanation || '',
      answerAssessment: item.answerAssessment || 'Unclear',
      options: item.options || [], equations: item.equations || [], diagramDescription: item.diagramDescription || '', uncertaintyFlags: item.uncertaintyFlags || [],
      capturedAt: item.createdAt, attemptsCount: item.attempts?.length || 0,
      attemptHistory: (item.attempts || []).map((attempt) => ({ date: attempt.attemptedAt, result: attempt.correct ? 'CORRECT' : 'INCORRECT', note: attempt.answer })),
      severity: item.category === 'concept_gap' ? 'HIGH' : 'MEDIUM', category: categoryCode(item.category),
    })) : [];
    const mastery = progressResult.status === 'fulfilled' ? progressResult.value.chapters : [];
    const chapters = (syllabusResult.status === 'fulfilled' ? syllabusResult.value : []).map((chapter) => {
      const progress = mastery.find((item) => item.chapter === chapter.chapter && item.subject === chapter.subject);
      return { id: chapter._id, name: chapter.chapter, subjectId: subjectCode(chapter.subject), subject: chapter.subject, classLevel: chapter.classLevel, mastery: progress?.score || 0, retention: progress?.score || 0, examWeight: 'Medium', topics: (chapter.topics || []).map((name) => ({ name })) };
    });
    const exams = examsResult.status === 'fulfilled' ? examsResult.value.map((exam) => ({ ...exam, id: exam._id, title: exam.name, source: exam.source || 'manual', marksObtained: exam.marksObtained ?? null, maxMarks: exam.maxMarks ?? null, status: new Date(exam.date) >= new Date() ? 'UPCOMING' : 'COMPLETED' })) : [];
    const studyTasks = studyTasksResult.status === 'fulfilled' ? studyTasksResult.value.map((task) => ({
      ...task, id: task._id, title: task.title, chapterId: task.chapter || '', subjectId: subjectCode(task.subject),
      day: new Date(task.scheduledDate).toLocaleDateString('en-US', { weekday: 'short' }),
      priority: String(task.priority || 'medium').toUpperCase(), completed: task.completed,
    })) : [];
    return { chapters, mistakes, exams, studyTasks };
  },
  mistakes: async (params = {}) => {
    const first = await apiRequest(withQuery('/students/mistakes', { page: 1, limit: 100, ...params }));
    const pages = await Promise.all(Array.from({ length: Math.max(0, first.pagination.pages - 1) }, (_, i) => apiRequest(withQuery('/students/mistakes', { page: i + 2, limit: 100, ...params }))));
    return [...first.data, ...pages.flatMap((page) => page.data)];
  },
  createMistake: (body) => apiRequest('/students/mistakes', { method: 'POST', body }),
  analyzeMistake: (body) => apiRequest('/students/mistakes/analyze', { method: 'POST', body }),
  evaluateWrittenAnswer: (body) => apiRequest('/students/answers/evaluate', { method: 'POST', body }),
  answerRubrics: () => apiRequest('/students/answers/rubrics'),
  aiImageUsage: () => apiRequest('/students/mistakes/ai-usage'),
  updateMistake: (id, body) => apiRequest(`/students/mistakes/${id}`, { method: 'PATCH', body }),
  deleteMistake: (id) => apiRequest(`/students/mistakes/${id}`, { method: 'DELETE' }),
  mistakeSources: (id) => apiRequest(`/students/mistakes/${id}/sources`),
  revisionToday: () => apiRequest('/students/revision/today'),
  startRevisionSession: (body) => apiRequest('/students/revision/sessions', { method: 'POST', body }),
  revisionSessions: () => apiRequest('/students/revision/sessions'),
  attempt: (id, body) => apiRequest(`/students/revision/${id}/attempts`, { method: 'POST', body }),
  progress: () => apiRequest('/students/progress'),
  rescuePlan: () => apiRequest('/students/plans/rescue'),
  exams: () => apiRequest('/students/exams'),
  studyTasks: () => apiRequest('/students/study-plan'),
  createStudyTask: (body) => apiRequest('/students/study-plan', { method: 'POST', body }),
  updateStudyTask: (id, body) => apiRequest(`/students/study-plan/${id}`, { method: 'PATCH', body }),
  createExam: (body) => apiRequest('/students/exams', { method: 'POST', body }),
  updateExam: (id, body) => apiRequest(`/students/exams/${id}`, { method: 'PATCH', body }),
  deleteExam: (id) => apiRequest(`/students/exams/${id}`, { method: 'DELETE' }),
  importErpRecords: (body) => apiRequest('/students/erp/import', { method: 'POST', body }),
  previewErpRecords: (body) => apiRequest('/students/erp/preview', { method: 'POST', body }),
  consents: () => apiRequest('/students/consents'),
  setConsent: (body) => apiRequest('/students/consents', { method: 'POST', body }),
  notifications: () => apiRequest('/students/notifications'),
  readNotification: (id) => apiRequest(`/students/notifications/${id}/read`, { method: 'PATCH' }),
  readAllNotifications: () => apiRequest('/students/notifications/read-all', { method: 'PATCH' }),
  askTutor: (body) => apiRequest('/students/tutor', { method: 'POST', body }),
  tutorConversations: () => apiRequest('/students/tutor/conversations'),
  tutorConversation: (id) => apiRequest(`/students/tutor/conversations/${id}`),
};

export const parentApi = {
  children: () => apiRequest('/parents/children'),
  consents: () => apiRequest('/parents/consents'),
  subscription: () => apiRequest('/parents/subscription'),
  requestLink: (studentEmail) => apiRequest('/parents/link-requests', { method: 'POST', body: { studentEmail } }),
  progress: (studentId) => apiRequest(`/parents/children/${studentId}/progress`),
  weeklyReport: (studentId) => apiRequest(`/parents/children/${studentId}/reports/weekly`),
};

export const adminApi = {
  users: (filters) => apiRequest(withQuery('/admin/users', filters)),
  students: (filters) => apiRequest(withQuery('/admin/students', filters)),
  parents: (filters) => apiRequest(withQuery('/admin/parents', filters)),
  updateUserStatus: (id, accountStatus) => apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { accountStatus } }),
  updateUserRole: (id, role) => apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),
  syllabus: async (filters) => {
    const result = await apiRequest(withQuery('/admin/syllabus', filters));
    return Array.isArray(result) ? { data: result } : result;
  },
  createSyllabus: (body) => apiRequest('/admin/syllabus', { method: 'POST', body }),
  updateSyllabus: (id, body) => apiRequest(`/admin/syllabus/${id}`, { method: 'PATCH', body }),
  deleteSyllabus: (id) => apiRequest(`/admin/syllabus/${id}`, { method: 'DELETE' }),
  rubrics: () => apiRequest('/admin/rubrics'),
  createRubric: (body) => apiRequest('/admin/rubrics', { method: 'POST', body }),
  deleteRubric: (id) => apiRequest(`/admin/rubrics/${id}`, { method: 'DELETE' }),
  questions: (filters) => apiRequest(withQuery('/admin/questions', filters)),
  createQuestion: (body) => apiRequest('/admin/questions', { method: 'POST', body }),
  updateQuestion: (id, body) => apiRequest(`/admin/questions/${id}`, { method: 'PATCH', body }),
  deleteQuestion: (id) => apiRequest(`/admin/questions/${id}`, { method: 'DELETE' }),
  overview: () => apiRequest('/admin/usage'),
  setDailyAiLimit: (dailyAiLimit) => apiRequest('/admin/usage/limits', { method: 'PATCH', body: { dailyAiLimit } }),
  subscriptions: (filters) => apiRequest(withQuery('/admin/subscriptions', filters)),
  createSubscription: (body) => apiRequest('/admin/subscriptions', { method: 'POST', body }),
  updateSubscription: (id, body) => apiRequest(`/admin/subscriptions/${id}`, { method: 'PATCH', body }),
  deleteSubscription: (id) => apiRequest(`/admin/subscriptions/${id}`, { method: 'DELETE' }),
  exams: (filters) => apiRequest(withQuery('/admin/exams', filters)),
};
