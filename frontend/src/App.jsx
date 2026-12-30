import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';

import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { MindTraceLoader, NavigationLoader } from '@/components/common/MotionKit';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { ToastViewport } from '@/components/ui/Primitives';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { ShortcutsModal } from '@/components/ui/ShortcutsModal';
import { useAppStore } from '@/store/useAppStore';
import { authApi } from '@/services/authApi';
import { studentApi } from '@/services/roleApi';
import { dashboardPathForRole } from '@/utils/roleNavigation';

import { MarketingLayout } from '@/layouts/MarketingLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { ParentLayout } from '@/layouts/ParentLayout';
import { AdminLayout } from '@/layouts/AdminLayout';

// Lazy-loaded route chunks
const HomePage = lazy(() => import('@/pages/marketing/HomePage').then((m) => ({ default: m.HomePage })));
const PlatformOverviewPage = lazy(() => import('@/pages/marketing/PlatformPages').then((m) => ({ default: m.PlatformOverviewPage })));
const MistakeIntelligencePage = lazy(() => import('@/pages/marketing/PlatformPages').then((m) => ({ default: m.MistakeIntelligencePage })));
const RevisionEnginePage = lazy(() => import('@/pages/marketing/PlatformPages').then((m) => ({ default: m.RevisionEnginePage })));
const ChapterMasteryPage = lazy(() => import('@/pages/marketing/PlatformPages').then((m) => ({ default: m.ChapterMasteryPage })));
const ExamReadinessPage = lazy(() => import('@/pages/marketing/PlatformPages').then((m) => ({ default: m.ExamReadinessPage })));

const MistakeDnaPublicPage = lazy(() => import('@/pages/marketing/IntelligencePages').then((m) => ({ default: m.MistakeDnaPublicPage })));
const AcademicDigitalTwinPage = lazy(() => import('@/pages/marketing/IntelligencePages').then((m) => ({ default: m.AcademicDigitalTwinPage })));
const KnowledgeGraphPublicPage = lazy(() => import('@/pages/marketing/IntelligencePages').then((m) => ({ default: m.KnowledgeGraphPublicPage })));

const HowItWorksPage = lazy(() => import('@/pages/marketing/CompanyPages').then((m) => ({ default: m.HowItWorksPage })));
const AboutPage = lazy(() => import('@/pages/marketing/CompanyPages').then((m) => ({ default: m.AboutPage })));
const PricingPage = lazy(() => import('@/pages/marketing/CompanyPages').then((m) => ({ default: m.PricingPage })));
const ContactPage = lazy(() => import('@/pages/marketing/CompanyPages').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('@/pages/marketing/CompanyPages').then((m) => ({ default: m.FaqPage })));
const ResourcesPage = lazy(() => import('@/pages/marketing/CompanyPages').then((m) => ({ default: m.ResourcesPage })));

const PrivacyPolicyPage = lazy(() => import('@/pages/marketing/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('@/pages/marketing/LegalPages').then((m) => ({ default: m.TermsPage })));
const ResponsibleAiPage = lazy(() => import('@/pages/marketing/LegalPages').then((m) => ({ default: m.ResponsibleAiPage })));
const StudentDataProtectionPage = lazy(() => import('@/pages/marketing/LegalPages').then((m) => ({ default: m.StudentDataProtectionPage })));

const LoginPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.VerifyEmailPage })));
const OnboardingPage = lazy(() => import('@/pages/auth/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));

const DashboardPage = lazy(() => import('@/pages/student/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CaptureStudioPage = lazy(() => import('@/pages/student/CaptureStudioPage').then((m) => ({ default: m.CaptureStudioPage })));
const StudyTutorPage = lazy(() => import('@/pages/student/StudyTutorPage').then((m) => ({ default: m.StudyTutorPage })));
const MistakeNotebookPage = lazy(() => import('@/pages/student/MistakeNotebookPage').then((m) => ({ default: m.MistakeNotebookPage })));
const MistakeDetailPage = lazy(() => import('@/pages/student/MistakeDetailPage').then((m) => ({ default: m.MistakeDetailPage })));
const TodaysFixPage = lazy(() => import('@/pages/student/TodaysFixPage').then((m) => ({ default: m.TodaysFixPage })));
const RevisionHistoryPage = lazy(() => import('@/pages/student/RoleStudyPages').then((m) => ({ default: m.StudentRevisionHistoryPage })));
const ChapterMasteryAppPage = lazy(() => import('@/pages/student/ChapterMasteryAppPage').then((m) => ({ default: m.ChapterMasteryAppPage })));
const ChapterDetailPage = lazy(() => import('@/pages/student/ChapterDetailPage').then((m) => ({ default: m.ChapterDetailPage })));
const MistakeDnaAppPage = lazy(() => import('@/pages/student/IntelligenceAppPages').then((m) => ({ default: m.MistakeDnaAppPage })));
const KnowledgeGraphAppPage = lazy(() => import('@/pages/student/IntelligenceAppPages').then((m) => ({ default: m.KnowledgeGraphAppPage })));
const ReadinessForecastPage = lazy(() => import('@/pages/student/IntelligenceAppPages').then((m) => ({ default: m.ReadinessForecastPage })));
const ExamCalendarPage = lazy(() => import('@/pages/student/ExamsAppPages').then((m) => ({ default: m.ExamCalendarPage })));
const ExamDetailPage = lazy(() => import('@/pages/student/ExamsAppPages').then((m) => ({ default: m.ExamDetailPage })));
const StudyPlannerPage = lazy(() => import('@/pages/student/RoleStudyPages').then((m) => ({ default: m.StudyPlannerPage })));
const RescuePlanPage = lazy(() => import('@/pages/student/RoleStudyPages').then((m) => ({ default: m.RescuePlanPage })));
const AnalyticsAppPage = lazy(() => import('@/pages/student/RoleStudyPages').then((m) => ({ default: m.StudentAnalyticsPage })));
const ProfilePage = lazy(() => import('@/pages/student/AccountAppPages').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('@/pages/student/RoleStudyPages').then((m) => ({ default: m.StudentSettingsPage })));
const SubscriptionPage = lazy(() => import('@/pages/student/RoleStudyPages').then((m) => ({ default: m.StudentSubscriptionPage })));
const StudentNotificationsPage = lazy(() => import('@/pages/student/AccountAppPages').then((m) => ({ default: m.NotificationsPage })));
const StudentConsentPage = lazy(() => import('@/pages/student/AccountAppPages').then((m) => ({ default: m.StudentConsentPage })));

const ParentDashboardPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentDashboardPage })));
const ParentStudentProgressPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentStudentProgressPage })));
const ParentReportsPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentReportsPage })));
const ParentConsentPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentConsentPage })));
const ParentSettingsPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentSettingsPage })));
const ParentChildrenPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentChildrenPage })));
const ParentChapterMasteryPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentChapterMasteryPage })));
const ParentExamCalendarPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentExamCalendarPage })));
const ParentReadinessPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentReadinessPage })));
const ParentMistakesPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentMistakesPage })));
const ParentNotificationsPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentNotificationsPage })));
const ParentProfilePage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentProfilePage })));
const ParentSubscriptionPage = lazy(() => import('@/pages/parent/RoleParentPages').then((m) => ({ default: m.ParentSubscriptionPage })));

const AdminDashboardPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminDashboardPage })));
const AdminUsersPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminUsersPage })));
const AdminStudentsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminStudentsPage })));
const AdminParentsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminParentsPage })));
const AdminClassesPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminClassesPage })));
const AdminBoardsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminBoardsPage })));
const AdminSubjectsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminSubjectsPage })));
const AdminChaptersPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminChaptersPage })));
const AdminExamsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminExamsPage })));
const AdminSubscriptionsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminSubscriptionsPage })));
const AdminSyllabusPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminSyllabusPage })));
const AdminQuestionBankPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminQuestionBankPage })));
const AdminMarkingRubricsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminMarkingRubricsPage })));
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminAnalyticsPage })));
const AdminNotificationsPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminNotificationsPage })));
const AdminProfilePage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminProfilePage })));
const AdminAiMonitoringPage = lazy(() => import('@/pages/admin/RoleAdminPages').then((m) => ({ default: m.AdminAiUsagePage })));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminOpsPages').then((m) => ({ default: m.AdminSettingsPage })));

const NotFoundPage = lazy(() => import('@/pages/errors/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: false,
    },
  },
});

function RouteFallback() {
  return <MindTraceLoader />;
}

export default function App() {
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => root.setAttribute('data-theme', theme === 'system' ? (system.matches ? 'dark' : 'light') : theme || 'light');
    applyTheme();
    if (theme === 'system') {
      system.addEventListener?.('change', applyTheme);
      return () => system.removeEventListener?.('change', applyTheme);
    }
    return undefined;
  }, [theme]);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <AuthSessionBootstrap />
            <ScrollToTop />
            <NavigationLoader />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Marketing Routes */}
                <Route element={<MarketingLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/platform" element={<PlatformOverviewPage />} />
                  <Route path="/platform/mistake-intelligence" element={<MistakeIntelligencePage />} />
                  <Route path="/platform/revision-engine" element={<RevisionEnginePage />} />
                  <Route path="/platform/chapter-mastery" element={<ChapterMasteryPage />} />
                  <Route path="/platform/exam-readiness" element={<ExamReadinessPage />} />
                  <Route path="/intelligence/mistake-dna" element={<MistakeDnaPublicPage />} />
                  <Route path="/intelligence/academic-digital-twin" element={<AcademicDigitalTwinPage />} />
                  <Route path="/intelligence/knowledge-graph" element={<KnowledgeGraphPublicPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/resources" element={<ResourcesPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/responsible-ai" element={<ResponsibleAiPage />} />
                  <Route path="/student-data-protection" element={<StudentDataProtectionPage />} />
                </Route>

                {/* Auth & Onboarding Routes */}
                <Route element={<AuthLayout />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/admin/login" element={<LoginPage loginRole="admin" />} />
                  <Route path="/parent/login" element={<LoginPage loginRole="parent" />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route element={<RequireRole roles={['student']} />}><Route path="/onboarding" element={<OnboardingPage />} /></Route>
                </Route>

                {/* Student Console Routes */}
                <Route element={<RequireRole roles={['student', 'teacher']} />}>
                <Route path="/app" element={<StudentLayout />}>
                  <Route index element={<Navigate to="/app/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="mistakes/capture" element={<CaptureStudioPage />} />
                  <Route path="study-coach" element={<StudyTutorPage />} />
                  <Route path="mistakes" element={<MistakeNotebookPage />} />
                  <Route path="mistakes/:mistakeId" element={<MistakeDetailPage />} />
                  <Route path="revision/today" element={<TodaysFixPage />} />
                  <Route path="revision/history" element={<RevisionHistoryPage />} />
                  <Route path="mastery" element={<ChapterMasteryAppPage />} />
                  <Route path="mastery/:chapterId" element={<ChapterDetailPage />} />
                  <Route path="intelligence/mistake-dna" element={<MistakeDnaAppPage />} />
                  <Route path="intelligence/knowledge-graph" element={<KnowledgeGraphAppPage />} />
                  <Route path="intelligence/readiness" element={<ReadinessForecastPage />} />
                  <Route path="exams" element={<ExamCalendarPage />} />
                  <Route path="exams/:examId" element={<ExamDetailPage />} />
                  <Route path="study-planner" element={<StudyPlannerPage />} />
                  <Route path="study-planner/rescue" element={<RescuePlanPage />} />
                  <Route path="analytics" element={<AnalyticsAppPage />} />
                  <Route path="notifications" element={<StudentNotificationsPage />} />
                  <Route path="consent" element={<StudentConsentPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="subscription" element={<SubscriptionPage />} />
                </Route>
                </Route>

                {/* Parent Portal Routes */}
                <Route element={<RequireRole roles={['parent']} />}>
                <Route path="/parent" element={<ParentLayout />}>
                  <Route index element={<Navigate to="/parent/dashboard" replace />} />
                  <Route path="dashboard" element={<ParentDashboardPage />} />
                  <Route path="children" element={<ParentChildrenPage />} />
                  <Route path="student-progress" element={<ParentStudentProgressPage />} />
                  <Route path="mastery" element={<ParentChapterMasteryPage />} />
                  <Route path="exams" element={<ParentExamCalendarPage />} />
                  <Route path="readiness" element={<ParentReadinessPage />} />
                  <Route path="mistakes" element={<ParentMistakesPage />} />
                  <Route path="reports" element={<ParentReportsPage />} />
                  <Route path="revision-progress" element={<ParentReportsPage />} />
                  <Route path="consent" element={<ParentConsentPage />} />
                  <Route path="notifications" element={<ParentNotificationsPage />} />
                  <Route path="profile" element={<ParentProfilePage />} />
                  <Route path="settings" element={<ParentSettingsPage />} />
                  <Route path="subscription" element={<ParentSubscriptionPage />} />
                </Route>
                </Route>

                {/* Admin Operations Routes */}
                <Route element={<RequireRole roles={['school_admin', 'platform_admin']} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="students" element={<AdminStudentsPage />} />
                  <Route path="parents" element={<AdminParentsPage />} />
                  <Route path="classes" element={<AdminClassesPage />} />
                  <Route path="boards" element={<AdminBoardsPage />} />
                  <Route path="subjects" element={<AdminSubjectsPage />} />
                  <Route path="chapters" element={<AdminChaptersPage />} />
                  <Route path="syllabus" element={<AdminSyllabusPage />} />
                  <Route path="questions" element={<AdminQuestionBankPage />} />
                  <Route path="exams" element={<AdminExamsPage />} />
                  <Route path="marking-rubrics" element={<AdminMarkingRubricsPage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="notifications" element={<AdminNotificationsPage />} />
                  <Route path="profile" element={<AdminProfilePage />} />
                  <Route path="ai-monitoring" element={<AdminAiMonitoringPage />} />
                  <Route path="usage" element={<AdminAiMonitoringPage />} />
                  <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>
                </Route>

                {/* Fallback */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>

            <CommandPalette />
            <ShortcutsModal />
            <ToastViewport />
          </BrowserRouter>
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

function AuthSessionBootstrap() {
  const queryClient = useQueryClient();
  const setAuthUser = useAppStore((state) => state.setAuthUser);
  const setLiveStudentData = useAppStore((state) => state.setLiveStudentData);
  const currentUser = useAppStore((state) => state.authUser);
  const previousUserId = useRef(currentUser?.id || null);
  useEffect(() => {
    const nextId = currentUser?.id || null;
    if (previousUserId.current !== nextId) queryClient.clear();
    previousUserId.current = nextId;
  }, [currentUser?.id, queryClient]);
  useEffect(() => {
    let active = true;
    const initialUserId = useAppStore.getState().authUser?.id || null;
    let appliedSessionUserId = null;
    const canApplySession = () => {
      const currentId = useAppStore.getState().authUser?.id || null;
      return active && (currentId === initialUserId || currentId === appliedSessionUserId);
    };
    const loadSession = async () => {
      try {
        let result;
        try { result = await authApi.getCurrentUser(); }
        catch (error) {
          if (error.status !== 401) throw error;
          result = await authApi.refresh();
        }
        const user = result.user || result;
        if (canApplySession()) { appliedSessionUserId = user?.id || null; setAuthUser(user); }
        if (canApplySession() && user?.role === 'student') {
          try { const data = await studentApi.workspace(user); if (canApplySession()) setLiveStudentData(data); } catch { if (canApplySession()) setLiveStudentData({ chapters: [], mistakes: [], exams: [] }); }
        }
      } catch { if (canApplySession()) setAuthUser(null); }
    };
    loadSession();
    return () => { active = false; };
  }, [setAuthUser]);
  return null;
}

function RequireRole({ roles }) {
  const location = useLocation();
  const authReady = useAppStore((state) => state.authReady);
  const authUser = useAppStore((state) => state.authUser);
  if (!authReady) return <RouteFallback />;
  if (!authUser) return <Navigate to={roles.includes('platform_admin') || roles.includes('school_admin') ? '/admin/login' : roles.includes('parent') ? '/parent/login' : '/login'} replace state={{ from: location }} />;
  if (!roles.includes(authUser.role)) return <Navigate to={dashboardPathForRole(authUser.role)} replace />;
  if (roles.includes('student') && authUser.role === 'student') {
    const onboarded = Boolean(authUser.studentAcademic?.grade && authUser.studentAcademic?.board);
    if (onboarded && location.pathname === '/onboarding') return <Navigate to="/app/dashboard" replace />;
  }
  return <Outlet />;
}
