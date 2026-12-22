import {
  Award,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Heart,
  LayoutGrid,
  Mic,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';

export const PORTAL_CONFIG = {
  STUDENT: {
    portalLabel: 'بوابة الطالب',
    brandSubtitle: 'نور الوحي',
    defaultSubtitle: 'خطوات صغيرة، وأثر يبقى. واصل رحلتك مع القرآن الكريم',
    items: [
      { label: 'الرئيسية والتحضير اليومي', path: '/student', icon: LayoutGrid, exact: true },
      { label: 'استوديو التسميع الذكي', path: '/student/ai-studio', icon: Mic },
      { label: 'خطة المراجعة النشطة', path: '/student/revision-plan', icon: ClipboardCheck },
      { label: 'الواجبات والاختبارات', path: '/student/assignments', icon: BookOpen },
      { label: 'الحصص المباشرة والتقييمات', path: '/student/classes-evaluations', icon: Video },
      {
        label: 'الإشعارات',
        path: '/student/notifications',
        icon: Bell,
        isNotificationLink: true,
      },
    ],
  },

  TEACHER: {
    portalLabel: 'بوابة المعلم',
    brandSubtitle: 'نور الوحي',
    defaultSubtitle: 'إدارة الحلقات والتسميع والتصحيح في مساحة واحدة',
    items: [
      { label: 'الرئيسية', path: '/teacher', icon: LayoutGrid, exact: true },
      { label: 'حلقاتي', path: '/teacher/groups', icon: Users },
      { label: 'الجلسات والحضور', path: '/teacher/sessions', icon: CalendarCheck2 },
      { label: 'التسميع وخطط المراجعة', path: '/teacher/rpi-studio', icon: ClipboardCheck },
      { label: 'الواجبات والتصحيح', path: '/teacher/assignments', icon: FileCheck2 },
      { label: 'الحصص المباشرة والتقييمات', path: '/teacher/online-classes', icon: Video },
      {
        label: 'الإشعارات',
        path: '/teacher/notifications',
        icon: Bell,
        isNotificationLink: true,
      },
    ],
  },

  MANAGER: {
    portalLabel: 'بوابة مدير الفرع',
    brandSubtitle: 'إدارة الفرع',
    defaultSubtitle: 'متابعة الحلقات والمعلمين وانتظام الطلاب في الفرع',
    items: [
      { label: 'الرئيسية', path: '/manager', icon: LayoutGrid, exact: true },
      { label: 'الحلقات', path: '/manager/groups', icon: BookOpen },
      { label: 'المعلمون', path: '/manager/teachers', icon: GraduationCap },
      { label: 'الطلاب وأولياء الأمور', path: '/manager/students', icon: Users },
      { label: 'التقييمات والإعلانات', path: '/manager/evaluations', icon: Award },
      {
        label: 'الإشعارات',
        path: '/manager/notifications',
        icon: Bell,
        isNotificationLink: true,
      },
    ],
  },

  ADMIN: {
    portalLabel: 'بوابة مدير النظام',
    brandSubtitle: 'الإدارة العامة',
    defaultSubtitle: 'إدارة الفروع والحسابات ومتابعة نشاط المنصة',
    items: [
      { label: 'الرئيسية', path: '/admin', icon: LayoutGrid, exact: true },
      { label: 'الفروع', path: '/admin/branches', icon: Building2 },
      { label: 'المستخدمون', path: '/admin/users', icon: Users },
      { label: 'الحلقات والإعلانات', path: '/admin/groups', icon: BookOpen },
      { label: 'سجل النشاط', path: '/admin/audits', icon: ShieldCheck },
      {
        label: 'الإشعارات',
        path: '/admin/notifications',
        icon: Bell,
        isNotificationLink: true,
      },
    ],
  },

  PARENT: {
    portalLabel: 'مساحة ولي الأمر',
    brandSubtitle: 'مساحة ولي الأمر',
    defaultSubtitle: 'متابعة هادئة لحفظ الأبناء وانتظام حضورهم وتقييماتهم',
    items: [
      { label: 'متابعة الأبناء', path: '/parent', icon: Heart, exact: true },
      { label: 'التقييمات والسجل القرآني', path: '/parent/evaluations', icon: Award },
      {
        label: 'الحضور والواجبات',
        path: '/parent/attendance-assignments',
        icon: CheckCircle2,
      },
      { label: 'الحصص المباشرة', path: '/parent/online-classes', icon: Video },
      {
        label: 'تنبيهات الأسرة',
        path: '/parent/notifications',
        icon: Bell,
        isNotificationLink: true,
      },
    ],
  },
};
