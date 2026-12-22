export const ROLE_HOME_PATHS = Object.freeze({
  ADMIN: '/admin',
  MANAGER: '/manager',
  TEACHER: '/teacher',
  STUDENT: '/student',
  PARENT: '/parent',
});

export const ROLE_NOTIFICATION_PATHS = Object.freeze({
  ADMIN: '/admin/notifications',
  MANAGER: '/manager/notifications',
  TEACHER: '/teacher/notifications',
  STUDENT: '/student/notifications',
  PARENT: '/parent/notifications',
});

export const ROLE_ARABIC_LABELS = Object.freeze({
  ADMIN: 'مدير النظام',
  MANAGER: 'مدير الفرع',
  TEACHER: 'معلم الحلقات',
  STUDENT: 'طالب',
  PARENT: 'ولي أمر',
});

export const TRACK_TYPE_LABELS = Object.freeze({
  QURAN_MEMORIZATION: { label: 'حفظ القرآن الكريم', tone: 'emerald' },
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
  ONLINE: 'لقاء مرئي عن بُعد',
});

export const ATTENDANCE_STATUS_META = Object.freeze({
  PRESENT: { label: 'حاضر', tone: 'emerald', textClass: 'text-[#0D7A5F]' },
  LATE: { label: 'متأخر', tone: 'amber', textClass: 'text-[#B45309]' },
  EXCUSED: { label: 'بعذر', tone: 'slate', textClass: 'text-[#64748B]' },
  ABSENT: { label: 'غائب', tone: 'rose', textClass: 'text-[#DC2626]' },
});

export const EVALUATION_TYPE_LABELS = Object.freeze({
  REGULAR: 'تقييم دوري',
  FINAL: 'تقييم نهائي',
});

export const QURAN_PROGRESS_TYPE_LABELS = Object.freeze({
  NEW_MEMORIZATION: 'حفظ جديد',
  REVISION: 'مراجعة',
});

export const QURAN_SOURCE_LABELS = Object.freeze({
  TEACHER: 'تقييم المعلم',
  AI_ASSISTED: 'التسميع الذكي',
});

export const VERIFICATION_STATUS_META = Object.freeze({
  VERIFIED: { label: 'معتمد', tone: 'emerald' },
  PENDING_MONITOR: { label: 'بانتظار مراجعة المعلم', tone: 'amber' },
});

export const REVISION_PLAN_STATUS_LABELS = Object.freeze({
  DRAFT: 'مسودة',
  APPROVED: 'معتمدة',
  ACTIVE: 'نشطة',
  COMPLETED: 'مكتملة',
  CANCELLED: 'ملغاة',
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

export const formatArabicShortDate = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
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

export const formatArabicTime = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

export const formatDurationClock = (totalSeconds = 0) => {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

export const getUserDisplayName = (user) => {
  if (!user) return 'مستخدم رفق';
  if (user.fullName && user.fullName.trim()) return user.fullName.trim();
  const fallbackByRole = {
    ADMIN: 'مدير النظام',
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

export const NOTIFICATIONS_UPDATED_EVENT = 'rifq:notifications-updated';

export const dispatchNotificationsUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
  }
};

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

export const resolveArabicApiError = (error, fallback = 'تعذّر إتمام العملية حالياً. يرجى المحاولة مرة أخرى.') => {
  if (!error?.response) {
    return 'تعذّر الاتصال بالخادم حالياً. يرجى التحقق من اتصال الإنترنت.';
  }
  const code = error.response.data?.error?.code;
  if (code === 'DUPLICATE_RESOURCE' || error.response.status === 409) {
    return 'تم تسجيل هذا العنصر مسبقاً.';
  }
  if (code === 'ASSIGNMENT_TIME_EXPIRED') {
    return 'انتهى الوقت المحدد لتسليم هذا الواجب.';
  }
  if (code === 'ASSIGNMENT_LIVE_AUDIO_REQUIRED') {
    return 'يتطلب هذا الواجب تسجيلاً صوتياً مباشراً من داخل المنصة.';
  }
  if (code === 'QURAN_INVALID_AYAH_RANGE') {
    return 'نطاق الآيات المحدد غير صالح لهذه السورة.';
  }
  if (code === 'REVISION_PLAN_IMMUTABLE') {
    return 'اكتملت هذه الخطة ولا يمكن تعديل عناصرها.';
  }
  if (error.response.status === 403) {
    return 'لا تملك صلاحية تنفيذ هذا الإجراء.';
  }
  return fallback;
};
