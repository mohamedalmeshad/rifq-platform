export const ROLE_HOME_PATHS = Object.freeze({
  ADMIN: '/admin',
  MANAGER: '/manager',
  TEACHER: '/teacher',
  STUDENT: '/student',
  PARENT: '/parent',
});

export const ROLE_ARABIC_LABELS = Object.freeze({
  ADMIN: 'مدير النظام الأكاديمي',
  MANAGER: 'مدير الفرع',
  TEACHER: 'معلم ومُراجع الحلقات',
  STUDENT: 'طالب',
  PARENT: 'ولي أمر',
});

export const TRACK_TYPE_LABELS = Object.freeze({
  QURAN_MEMORIZATION: { label: 'حفظ القرآن', tone: 'emerald' },
  TAJWEED_ONLY: { label: 'التجويد التطبيقي', tone: 'amber' },
  GENERAL_STUDIES: { label: 'العلوم الشرعية', tone: 'blue' },
});

export const ASSIGNMENT_TYPE_LABELS = Object.freeze({
  RECITING: 'تسميع قرآني',
  QUIZ: 'اختبار قصير',
  WRITTEN_TASK: 'مهمة كتابية',
  READING: 'قراءة وتدبر',
});

export const SESSION_TYPE_LABELS = Object.freeze({
  MEMORIZATION: 'حفظ جديد',
  REVISION: 'مراجعة',
  EVALUATION: 'تقييم',
  LESSON: 'درس علمي',
  ONLINE: 'جلسة أونلاين',
});

export const DAY_ARABIC_LABELS = Object.freeze({
  saturday: 'السبت',
  sunday: 'الأحد',
  monday: 'الإثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
});

export const formatScheduleDay = (day = '') => {
  const normalized = String(day).trim().toLowerCase();
  return DAY_ARABIC_LABELS[normalized] || day;
};

export const formatArabicDate = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

export const formatArabicDateTime = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

export const getUserDisplayName = (user) => {
  if (!user) return 'مستخدم رفق';
  if (user.fullName && user.fullName.trim()) return user.fullName.trim();
  const fallbackByRole = {
    ADMIN: 'مدير النظام الأكاديمي',
    MANAGER: 'مدير الفرع',
    TEACHER: 'معلم الحلقات',
    STUDENT: 'طالب العلم',
    PARENT: 'ولي الأمر',
  };
  return fallbackByRole[user.role] || user.email?.split('@')[0] || 'مستخدم رفق';
};

export const getUserInitials = (user) => {
  const display = getUserDisplayName(user);
  const parts = display.replace(/^(أ\.|د\.|م\.|الشيخ)\s*/g, '').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`;
  }
  return parts[0]?.slice(0, 2) || 'رف';
};

/**
 * Translates Axios / API errors into calm, non-technical Arabic UX messages
 * strictly adhering to the Production UX Copy Rule (zero JWT/HTTP code leakage).
 */
export const resolveArabicAuthError = (error) => {
  if (!error.response) {
    return 'تعذّر الاتصال بالخادم حالياً. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.';
  }

  const status = error.response.status;
  const code = error.response.data?.error?.code;

  if (status === 423 || code === 'AUTH_ACCOUNT_LOCKED') {
    return 'تم إيقاف تسجيل الدخول مؤقتاً لحماية حسابك بعد عدة محاولات غير صحيحة. يرجى المحاولة بعد ١٥ دقيقة.';
  }

  if (code === 'AUTH_ACCOUNT_INACTIVE') {
    return 'هذا الحساب غير نشط حالياً. يرجى التواصل مع إدارة الفرع لتفعيله.';
  }

  if (status === 401 || code === 'AUTH_INVALID_CREDENTIALS') {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مجدداً.';
  }

  if (status === 429 || code === 'RATE_LIMIT_EXCEEDED') {
    return 'تم تجاوز عدد المحاولات المسموح بها حالياً. يرجى الانتظار قليلاً ثم المحاولة.';
  }

  return 'تعذّر إتمام تسجيل الدخول حالياً. يرجى المحاولة مرة أخرى.';
};
