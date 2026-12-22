import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { ToastProvider } from './components/ui/ToastProvider';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleHomeRedirect,
  RoleRoute,
} from './routes/RouteGuards';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/auth/LoginPage';

// Student Portal Pages (Batch 1)
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentRevisionPlanPage } from './pages/student/StudentRevisionPlanPage';
import { StudentAiStudioPage } from './pages/student/StudentAiStudioPage';
import { StudentAssignmentsPage } from './pages/student/StudentAssignmentsPage';
import { StudentClassesEvaluationsPage } from './pages/student/StudentClassesEvaluationsPage';

// Parent Portal Pages (Batch 1)
import { ParentPortalProvider } from './pages/parent/ParentPortalContext';
import { ParentDashboard } from './pages/parent/ParentDashboard';
import { ParentEvaluationsQuranPage } from './pages/parent/ParentEvaluationsQuranPage';
import { ParentAttendanceAssignmentsPage } from './pages/parent/ParentAttendanceAssignmentsPage';
import { ParentOnlineClassesPage } from './pages/parent/ParentOnlineClassesPage';

// Shared Notifications
import { NotificationsPage } from './pages/shared/NotificationsPage';

// Teacher Portal Pages (Batch 2)
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { TeacherGroupsPage } from './pages/teacher/TeacherGroupsPage';
import { TeacherSessionsAttendancePage } from './pages/teacher/TeacherSessionsAttendancePage';
import { TeacherRecitationPlansPage } from './pages/teacher/TeacherRecitationPlansPage';
import { TeacherAssignmentsPage } from './pages/teacher/TeacherAssignmentsPage';
import { TeacherOnlineClassesEvaluationsPage } from './pages/teacher/TeacherOnlineClassesEvaluationsPage';

// Manager Portal Pages (Batch 3)
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { ManagerGroupsPage } from './pages/manager/ManagerGroupsPage';
import { ManagerTeachersPage } from './pages/manager/ManagerTeachersPage';
import { ManagerStudentsParentsPage } from './pages/manager/ManagerStudentsParentsPage';
import { ManagerReportsBroadcastPage } from './pages/manager/ManagerReportsBroadcastPage';

// Admin Portal Pages (Batch 3)
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminBranchesPage } from './pages/admin/AdminBranchesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminGroupsBroadcastPage } from './pages/admin/AdminGroupsBroadcastPage';
import { AdminActivityLogPage } from './pages/admin/AdminActivityLogPage';

const AppRoutes = () => {
  const location = useLocation();

  return (
    <ErrorBoundary resetKey={location.pathname}>
      <Routes>
        {/* Public Login Route */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />

        {/* Protected Role Portals inside Unified AppShell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            {/* STUDENT PORTAL — 100% Live Pages */}
            <Route path="/student" element={<RoleRoute allowedRoles={['STUDENT']} />}>
              <Route index element={<StudentDashboard />} />
              <Route path="revision-plan" element={<StudentRevisionPlanPage />} />
              <Route path="ai-studio" element={<StudentAiStudioPage />} />
              <Route path="assignments" element={<StudentAssignmentsPage />} />
              <Route path="classes-evaluations" element={<StudentClassesEvaluationsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* TEACHER PORTAL — 100% Live Pages */}
            <Route path="/teacher" element={<RoleRoute allowedRoles={['TEACHER']} />}>
              <Route index element={<TeacherDashboard />} />
              <Route path="groups" element={<TeacherGroupsPage />} />
              <Route path="sessions" element={<TeacherSessionsAttendancePage />} />
              <Route path="rpi-studio" element={<TeacherRecitationPlansPage />} />
              <Route path="assignments" element={<TeacherAssignmentsPage />} />
              <Route path="online-classes" element={<TeacherOnlineClassesEvaluationsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* MANAGER PORTAL — 100% Live Pages */}
            <Route path="/manager" element={<RoleRoute allowedRoles={['MANAGER']} />}>
              <Route index element={<ManagerDashboard />} />
              <Route path="groups" element={<ManagerGroupsPage />} />
              <Route path="teachers" element={<ManagerTeachersPage />} />
              <Route path="students" element={<ManagerStudentsParentsPage />} />
              <Route path="evaluations" element={<ManagerReportsBroadcastPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* ADMIN PORTAL — 100% Live Pages */}
            <Route path="/admin" element={<RoleRoute allowedRoles={['ADMIN']} />}>
              <Route index element={<AdminDashboard />} />
              <Route path="branches" element={<AdminBranchesPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="groups" element={<AdminGroupsBroadcastPage />} />
              <Route path="audits" element={<AdminActivityLogPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* PARENT PORTAL — 100% Live Pages */}
            <Route path="/parent" element={<RoleRoute allowedRoles={['PARENT']} />}>
              <Route element={<ParentPortalProvider />}>
                <Route index element={<ParentDashboard />} />
                <Route path="evaluations" element={<ParentEvaluationsQuranPage />} />
                <Route
                  path="attendance-assignments"
                  element={<ParentAttendanceAssignmentsPage />}
                />
                <Route path="online-classes" element={<ParentOnlineClassesPage />} />
                <Route path="notifications" element={<NotificationsPage />} />

                {/* Legacy Route Aliases so Old Bookmarks Never 404 */}
                <Route path="children" element={<Navigate to="/parent" replace />} />
                <Route
                  path="revision-plans"
                  element={<Navigate to="/parent/evaluations" replace />}
                />
                <Route
                  path="attendance-evaluations"
                  element={<Navigate to="/parent/attendance-assignments" replace />}
                />
              </Route>
            </Route>
          </Route>
        </Route>

        {/* Root & Catch-All Redirects */}
        <Route path="/" element={<RoleHomeRedirect />} />
        <Route path="*" element={<RoleHomeRedirect />} />
      </Routes>
    </ErrorBoundary>
  );
};

export const App = () => (
  <AccessibilityProvider>
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  </AccessibilityProvider>
);

export default App;
