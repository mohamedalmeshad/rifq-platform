import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { ToastProvider } from './components/ui/ToastProvider';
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

// Shared Notifications & Placeholders for Batches 2 & 3
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { SectionPlaceholder } from './pages/shared/SectionPlaceholder';

// Intact Dashboards for Batches 2 & 3
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';

export const App = () => (
  <AccessibilityProvider>
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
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
                {/* STUDENT PORTAL — 100% Live Pages (Zero SectionPlaceholder) */}
                <Route path="/student" element={<RoleRoute allowedRoles={['STUDENT']} />}>
                  <Route index element={<StudentDashboard />} />
                  <Route path="revision-plan" element={<StudentRevisionPlanPage />} />
                  <Route path="ai-studio" element={<StudentAiStudioPage />} />
                  <Route path="assignments" element={<StudentAssignmentsPage />} />
                  <Route path="classes-evaluations" element={<StudentClassesEvaluationsPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                {/* TEACHER PORTAL — Kept Intact for Batch 2 + Shared Notifications */}
                <Route path="/teacher" element={<RoleRoute allowedRoles={['TEACHER']} />}>
                  <Route index element={<TeacherDashboard />} />
                  <Route
                    path="groups"
                    element={
                      <SectionPlaceholder
                        title="حلقاتي والمسارات التعليمية"
                        subtitle="بطاقات الحلقات المسندة إليك ومواعيدها وأعداد طلابها متاحة في لوحة المعلم الرئيسية."
                      />
                    }
                  />
                  <Route
                    path="sessions"
                    element={
                      <SectionPlaceholder
                        title="الجلسات وسجل الحضور"
                        subtitle="سجل الجلسات المنعقدة متاح في اللوحة الرئيسية."
                      />
                    }
                  />
                  <Route
                    path="rpi-studio"
                    element={
                      <SectionPlaceholder
                        title="التسميع وخطط المراجعة"
                        subtitle="مساحة إعداد خطط المراجعة واعتمادها وتسجيل التسميع اليومي للطلاب."
                      />
                    }
                  />
                  <Route
                    path="assignments"
                    element={
                      <SectionPlaceholder
                        title="الواجبات والتصحيح"
                        subtitle="يمكنك استعراض تسليمات الطلاب ورصد الدرجات والملاحظات من قسم الواجبات في لوحة المعلم الرئيسية."
                      />
                    }
                  />
                  <Route
                    path="online-classes"
                    element={
                      <SectionPlaceholder
                        title="إدارة الحصص المباشرة"
                        subtitle="روابط اللقاءات المباشرة للحصص القادمة متاحة للبدء الفوري من اللوحة الرئيسية."
                      />
                    }
                  />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                {/* MANAGER PORTAL — Kept Intact for Batch 3 + Shared Notifications */}
                <Route path="/manager" element={<RoleRoute allowedRoles={['MANAGER']} />}>
                  <Route index element={<ManagerDashboard />} />
                  <Route
                    path="groups"
                    element={
                      <SectionPlaceholder
                        title="إدارة حلقات الفرع"
                        subtitle="قائمة الحلقات النشطة والمعلمين المسندين إليها متاحة في لوحة مدير الفرع الرئيسية."
                      />
                    }
                  />
                  <Route
                    path="teachers"
                    element={
                      <SectionPlaceholder
                        title="هيئة المعلمين بالفرع"
                        subtitle="متابعة المعلمين المسجلين وتوزيع الحلقات دون تعارض في الجداول الزمنية."
                      />
                    }
                  />
                  <Route
                    path="students"
                    element={
                      <SectionPlaceholder
                        title="الطلاب وأولياء الأمور"
                        subtitle="سجل طلاب الفرع وحالة متابعة ولي الأمر معروض في لوحة مدير الفرع الرئيسية."
                      />
                    }
                  />
                  <Route
                    path="evaluations"
                    element={
                      <SectionPlaceholder
                        title="تقارير التقييمات الدورية"
                        subtitle="ملخص التقييمات الدورية والنهائية لطلاب الفرع."
                      />
                    }
                  />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                {/* ADMIN PORTAL — Kept Intact for Batch 3 + Shared Notifications */}
                <Route path="/admin" element={<RoleRoute allowedRoles={['ADMIN']} />}>
                  <Route index element={<AdminDashboard />} />
                  <Route
                    path="branches"
                    element={
                      <SectionPlaceholder
                        title="إدارة فروع الأكاديمية"
                        subtitle="دليل الفروع وحالتها ومديرو الفروع معروض في لوحة الإدارة الرئيسية."
                      />
                    }
                  />
                  <Route
                    path="users"
                    element={
                      <SectionPlaceholder
                        title="إدارة الحسابات والصلاحيات"
                        subtitle="إشراف مركزي على حسابات مديري الفروع والمعلمين والطلاب وأولياء الأمور."
                      />
                    }
                  />
                  <Route
                    path="audits"
                    element={
                      <SectionPlaceholder
                        title="سجل النشاط"
                        subtitle="أحدث العمليات المسجلة معروضة مباشرة في لوحة مدير النظام الرئيسية."
                      />
                    }
                  />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                {/* PARENT PORTAL — 100% Live Pages (Zero SectionPlaceholder) */}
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
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  </AccessibilityProvider>
);

export default App;
