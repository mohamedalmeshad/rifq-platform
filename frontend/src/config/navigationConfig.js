import {
  LayoutGrid,
  Sparkles,
  ClipboardCheck,
  BookOpen,
  Video,
  Users,
  CalendarCheck2,
  FileCheck2,
  Building2,
  ShieldCheck,
  Bell,
  GraduationCap,
  Award,
  HeartHandshake,
} from 'lucide-react';

export const PORTAL_CONFIG = {
  STUDENT: {
    portalLabel: 'بوابة الطالب',
    defaultSubtitle: 'خطوات صغيرة، وأثر يبقى. واصل رحلتك مع القرآن الكريم',
    items: [
      { label: 'الرئيسية والتحضير اليومي', path: '/student', icon: LayoutGrid, exact: true },
      { label: 'خطة المراجعة النشطة (RPI)', path: '/student/revision-plan', icon: ClipboardCheck },
      {
        label: 'استوديو التسميع الذكي (AI)',
        path: '/student/ai-studio',
        icon: Sparkles,
        badgeText: 'المرحلة 3',
      },
      { label: 'الواجبات والاختبارات', path: '/student/assignments', icon: BookOpen },
      { label: 'الحصص المباشرة والتقييمات', path: '/student/classes-evaluations', icon: Video },
    ],
    getContextCard: ({ studentMeta }) => {
      const isMinor = studentMeta && studentMeta.isIndependent === false;
      if (isMinor) {
        return {
          title: 'بمتابعة ولي الأمر',
          description: 'تصلك وتصل لولي أمرك إشعارات الحضور وخطط المراجعة الذكية أولاً بأول.',
        };
      }
      return {
        title: 'لوحة المتابعة الذاتية',
        description: 'تصلك إشعارات الحضور وخطط المراجعة والتقييمات المعتمدة مباشرة.',
      };
    },
  },

  TEACHER: {
    portalLabel: 'بوابة المعلم',
    defaultSubtitle: 'كل ما تحتاجه لإدارة حلقات اليوم والتسميع والتصحيح في مكان واحد',
    items: [
      { label: 'الرئيسية', path: '/teacher', icon: LayoutGrid, exact: true },
      { label: 'حلقاتي', path: '/teacher/groups', icon: Users },
      { label: 'الجلسات والحضور', path: '/teacher/sessions', icon: CalendarCheck2 },
      { label: 'التسميع وخطط الـ RPI', path: '/teacher/rpi-studio', icon: Sparkles },
      { label: 'الواجبات والتصحيح', path: '/teacher/assignments', icon: FileCheck2 },
      { label: 'الحصص المباشرة', path: '/teacher/online-classes', icon: Video },
    ],
    getContextCard: () => ({
      title: 'رِفقٌ في التعليم، وإتقانٌ في الأثر',
      description: 'جميع التقييمات وخطط المراجعة الذكية تخضع لاعتمادك المباشر قبل إظهارها للطلاب.',
    }),
  },

  MANAGER: {
    portalLabel: 'بوابة مدير الفرع',
    defaultSubtitle: 'متابعة الحلقات والمعلمين وانتظام الطلاب داخل نطاق الفرع',
    items: [
      { label: 'الرئيسية', path: '/manager', icon: LayoutGrid, exact: true },
      { label: 'الحلقات', path: '/manager/groups', icon: BookOpen },
      { label: 'المعلمون', path: '/manager/teachers', icon: GraduationCap },
      { label: 'الطلاب وأولياء الأمور', path: '/manager/students', icon: Users },
      { label: 'التقييمات', path: '/manager/evaluations', icon: Award },
      { label: 'الإشعارات', path: '/manager/notifications', icon: Bell },
    ],
    getContextCard: ({ branchMeta }) => ({
      title: branchMeta?.name ? `نطاق ${branchMeta.name}` : 'عزل بيانات الفرع مفعّل',
      description: 'تخضع كافة السجلات والحلقات لسياسة العزل الصارم لبيانات الفرع.',
    }),
  },

  ADMIN: {
    portalLabel: 'بوابة مدير النظام',
    defaultSubtitle: 'الحوكمة الشاملة للفروع والحسابات وسجلات التدقيق الأمني',
    items: [
      { label: 'الرئيسية', path: '/admin', icon: LayoutGrid, exact: true },
      { label: 'الفروع', path: '/admin/branches', icon: Building2 },
      { label: 'المستخدمون', path: '/admin/users', icon: Users },
      { label: 'سجل التدقيق (Audits)', path: '/admin/audits', icon: ShieldCheck },
      { label: 'الإشعارات', path: '/admin/notifications', icon: Bell },
    ],
    getContextCard: () => ({
      title: 'حوكمة الأكاديمية الشاملة',
      description: 'إشراف مركزي كامل على جميع الفروع والصلاحيات وسجل التدقيق الأمني.',
    }),
  },

  PARENT: {
    portalLabel: 'بوابة ولي الأمر',
    defaultSubtitle: 'متابعة هادئة ومطمئنة لحفظ الأبناء وانتظام حضورهم وتقييماتهم',
    items: [
      { label: 'الرئيسية', path: '/parent', icon: LayoutGrid, exact: true },
      { label: 'أبنائي', path: '/parent/children', icon: HeartHandshake },
      { label: 'خطط المراجعة', path: '/parent/revision-plans', icon: ClipboardCheck },
      { label: 'الحضور والتقييمات', path: '/parent/attendance-evaluations', icon: Award },
      { label: 'الإشعارات', path: '/parent/notifications', icon: Bell },
    ],
    getContextCard: () => ({
      title: 'متابعة أسرية مطمئنة',
      description: 'تصلك تنبيهات خطط المراجعة المعتمدة ونسب الحضور والتقييمات الدورية لأبنائك.',
    }),
  },
};
