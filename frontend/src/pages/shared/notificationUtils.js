import { ROLE_HOME_PATHS } from '../../utils/formatters';

export const inferCategory = (notif) => {
  const text = `${notif?.title || ''} ${notif?.message || ''}`;
  if (/خطة|مراجعة/.test(text)) {
    return { key: 'REVISION', label: 'خطة مراجعة' };
  }
  if (/تقييم|تلاوة|حفظ|تسميع|درجة/.test(text)) {
    return { key: 'EVALUATION', label: 'تقييم وسجل قرآني' };
  }
  if (/واجب|اختبار|تسليم/.test(text)) {
    return { key: 'ASSIGNMENT', label: 'واجبات' };
  }
  if (/حضور|غياب|تأخر/.test(text)) {
    return { key: 'ATTENDANCE', label: 'حضور' };
  }
  if (/حصّة|حصة|لقاء|مباشر/.test(text)) {
    return { key: 'ONLINE_CLASS', label: 'حصة مباشرة' };
  }
  return { key: 'GENERAL', label: 'تنبيه عام' };
};

export const extractNotificationMetadata = (notif, matchedChildName = null) => {
  if (!notif) return [];
  const text = `${notif.title || ''} ${notif.message || ''}`;
  const items = [];

  if (matchedChildName) {
    items.push({ label: 'الطالب', value: matchedChildName, ltr: false });
  }

  const scoreMatch = text.match(/(\d+(?:\.\d+)?)\s*\/\s*10/);
  if (scoreMatch) {
    items.push({ label: 'الدرجة المسجلة', value: `${scoreMatch[1]} / 10`, ltr: true });
  }

  const percentMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  if (percentMatch) {
    items.push({ label: 'نسبة الحضور', value: `${percentMatch[1]}%`, ltr: true });
  }

  const surahCountMatch = text.match(/([٠-٩\d]+)\s*سور/);
  if (surahCountMatch) {
    items.push({ label: 'نطاق الخطة', value: `${surahCountMatch[1]} سور`, ltr: false });
  }

  const channels = Array.isArray(notif.deliveryChannels) ? notif.deliveryChannels : [];
  items.push({
    label: 'قناة الإشعار',
    value: channels.includes('PUSH') ? 'داخل المنصة وتنبيه فوري' : 'تنبيه داخل المنصة',
    ltr: false,
  });

  return items;
};

export const resolveRoleCta = (categoryKey, role) => {
  if (role === 'STUDENT') {
    if (categoryKey === 'REVISION') {
      return { label: 'عرض خطة المراجعة النشطة', to: '/student/revision-plan' };
    }
    if (categoryKey === 'EVALUATION') {
      return {
        label: 'عرض التقييمات والسجل القرآني',
        to: '/student/classes-evaluations?tab=records',
      };
    }
    if (categoryKey === 'ASSIGNMENT') {
      return { label: 'عرض الواجبات والاختبارات', to: '/student/assignments' };
    }
    if (categoryKey === 'ATTENDANCE' || categoryKey === 'ONLINE_CLASS') {
      return { label: 'عرض الحصص وسجل الحضور', to: '/student/classes-evaluations' };
    }
    return { label: 'العودة إلى الرئيسية', to: '/student' };
  }

  if (role === 'PARENT') {
    if (categoryKey === 'REVISION' || categoryKey === 'EVALUATION') {
      return { label: 'عرض السجل القرآني والتقييمات', to: '/parent/evaluations' };
    }
    if (categoryKey === 'ASSIGNMENT' || categoryKey === 'ATTENDANCE') {
      return { label: 'عرض الحضور والواجبات', to: '/parent/attendance-assignments' };
    }
    if (categoryKey === 'ONLINE_CLASS') {
      return { label: 'عرض الحصص المباشرة', to: '/parent/online-classes' };
    }
    return { label: 'عرض متابعة الأبناء', to: '/parent' };
  }

  return {
    label: 'العودة إلى اللوحة الرئيسية',
    to: ROLE_HOME_PATHS[role] || '/',
  };
};
