import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleHomeRedirect,
  RoleRoute,
} from './routes/RouteGuards';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/auth/LoginPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ParentDashboard } from './pages/parent/ParentDashboard';
import { SectionPlaceholder } from './pages/shared/SectionPlaceholder';

export const App = () => (
  <AccessibilityProvider>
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
              {/* STUDENT PORTAL */}
              <Route path="/student" element={<RoleRoute allowedRoles={['STUDENT']} />}>
                <Route index element={<StudentDashboard />} />
                <Route
                  path="revision-plan"
                  element={
                    <SectionPlaceholder
                      title="خطة المراجعة النشطة (RPI)"
                      subtitle="يمكنك استعراض جميع سور خطة المراجعة النشطة وتحديد ما أتممته مباشرة من بطاقة خطة المراجعة التفاعلية في اللوحة الرئيسية، مع توسعة العرض التفصيلي للخطط السابقة في الخطوة القادمة."
                    />
                  }
                />
                <Route
                  path="ai-studio"
                  element={
                    <SectionPlaceholder
                      isAiPreview
                      title="استوديو التسميع الذكي (Tilawa AI)"
                      subtitle="قريباً في المرحلة 3: تسميع قرآني مباشر مدعوم بالذكاء الاصطناعي مع اكتشاف التردد وملاحظات التجويد المكتوبة والنطق باللمس (Tap-to-Listen) تحت إشراف واعتماد معلم الحلقة."
                    />
                  }
                />
                <Route
                  path="assignments"
                  element={
                    <SectionPlaceholder
                      title="الواجبات والاختبارات"
                      subtitle="ملخص الواجبات المطلوبة ومواعيد تسليمها متاح مباشرة في لوحتك الرئيسية، وسيتم استكمال مساحة التسليم التفصيلية تباعاً."
                    />
                  }
                />
                <Route
                  path="classes-evaluations"
                  element={
                    <SectionPlaceholder
                      title="الحصص المباشرة والتقييمات"
                      subtitle="روابط الانضمام للحصص المباشرة القادمة وسجل التقييمات المعتمدة معروضة بالكامل في لوحتك الرئيسية."
                    />
                  }
                />
              </Route>

              {/* TEACHER PORTAL */}
              <Route path="/teacher" element={<RoleRoute allowedRoles={['TEACHER']} />}>
                <Route index element={<TeacherDashboard />} />
                <Route
                  path="groups"
                  element={
                    <SectionPlaceholder
                      title="حلقاتي والمسارات التعليمية"
                      subtitle="بطاقات الحلقات المسندة إليك ومواعيدها وأعداد طلابها متاحة بشكل حي في لوحة المعلم الرئيسية."
                    />
                  }
                />
                <Route
                  path="sessions"
                  element={
                    <SectionPlaceholder
                      title="الجلسات وسجل الحضور"
                      subtitle="سجل الجلسات المنعقدة متاح في اللوحة الرئيسية، وسيتم إضافة نموذج التحضير الجماعي السريع في الخطوة التالية."
                    />
                  }
                />
                <Route
                  path="rpi-studio"
                  element={
                    <SectionPlaceholder
                      title="التسميع وخطط المراجعة الذكية (RPI)"
                      subtitle="مساحة توليد مسودات خطط الـ RPI واعتمادها وتسجيل التسميع اليومي للطلاب."
                    />
                  }
                />
                <Route
                  path="assignments"
                  element={
                    <SectionPlaceholder
                      title="الواجبات والتصحيح"
                      subtitle="يمكنك استعراض تسليمات الطلاب ورصد الدرجات والملاحظات مباشرة من قسم الواجبات في لوحة المعلم الرئيسية."
                    />
                  }
                />
                <Route
                  path="online-classes"
                  element={
                    <SectionPlaceholder
                      title="إدارة الحصص المباشرة"
                      subtitle="روابط البث المباشر للحصص القادمة متاحة للبدء الفوري من اللوحة الرئيسية."
                    />
                  }
                />
              </Route>

              {/* MANAGER PORTAL */}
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
                      subtitle="سجل طلاب الفرع وحالة الولاية الشرعية (<18 مقابل +18) معروض في لوحة مدير الفرع الرئيسية."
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
                <Route
                  path="notifications"
                  element={
                    <SectionPlaceholder
                      title="إشعارات وتعميمات الفرع"
                      subtitle="إرسال ومتابعة الإشعارات الموجهة لمعلمي وطلاب وأولياء أمور الفرع."
                    />
                  }
                />
              </Route>

              {/* ADMIN PORTAL */}
              <Route path="/admin" element={<RoleRoute allowedRoles={['ADMIN']} />}>
                <Route index element={<AdminDashboard />} />
                <Route
                  path="branches"
                  element={
                    <SectionPlaceholder
                      title="إدارة فروع الأكاديمية"
                      subtitle="دليل الفروع وحالتها ومديرو الفروع معروض بشكل حي في لوحة الحوكمة الرئيسية."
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
                      title="سجل التدقيق الأمني (System Audits)"
                      subtitle="أحدث العمليات الموثقة معروضة مباشرة في لوحة مدير النظام الرئيسية."
                    />
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <SectionPlaceholder
                      title="التعميمات المركزية"
                      subtitle="بث الإشعارات العامة عبر جميع فروع الأكاديمية."
                    />
                  }
                />
              </Route>

              {/* PARENT PORTAL */}
              <Route path="/parent" element={<RoleRoute allowedRoles={['PARENT']} />}>
                <Route index element={<ParentDashboard />} />
                <Route
                  path="children"
                  element={
                    <SectionPlaceholder
                      title="ملفات الأبناء المرتبطين"
                      subtitle="بطاقات الأبناء ونسب الحضور ومتوسط الدرجات معروضة بالكامل في لوحة ولي الأمر الرئيسية."
                    />
                  }
                />
                <Route
                  path="revision-plans"
                  element={
                    <SectionPlaceholder
                      title="خطط المراجعة المعتمدة للأبناء"
                      subtitle="متابعة نسب إنجاز خطط المراجعة النشطة المعتمدة من معلمي الحلقات."
                    />
                  }
                />
                <Route
                  path="attendance-evaluations"
                  element={
                    <SectionPlaceholder
                      title="سجل الحضور والتقييمات الدورية"
                      subtitle="متابعة انتظام حضور الأبناء وبطاقات التقييم الصادرة."
                    />
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <SectionPlaceholder
                      title="تنبيهات المتابعة الأسرية"
                      subtitle="جميع إشعارات الأبناء متاحة في اللوحة الرئيسية ومن جرس الإشعارات العلوي."
                    />
                  }
                />
              </Route>
            </Route>
          </Route>

          {/* Root & Catch-All Redirects */}
          <Route path="/" element={<RoleHomeRedirect />} />
          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </AccessibilityProvider>
);

export default App;
