import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Globe,
  AlertCircle,
  CheckCircle2,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveArabicAuthError } from '../../utils/formatters';
import rifqLogo from '../../assets/rifq_logo.svg';

const DICTIONARY = {
  ar: {
    pageTitle: 'منصة رفق — تسجيل الدخول | Rifq Platform',
    brandName: 'رفق',
    brandShort: 'منصة الحلقات القرآنية والعلوم الشرعية',
    brandTagSmall: 'منصة رفق التعليمية',
    langToggle: 'English',
    welcomeTitle: 'أهلاً بك مجدداً',
    welcomeSubtitle: 'سجّل دخولك لمتابعة رحلتك التعليمية',
    emailLabel: 'البريد الإلكتروني',
    passwordLabel: 'كلمة المرور',
    rememberMe: 'تذكرني',
    forgotPassword: 'نسيت كلمة المرور؟',
    submitBtn: 'تسجيل الدخول',
    submittingBtn: 'جارٍ تسجيل الدخول...',
    footerCopy: '© 2026 منصة رفق. جميع الحقوق محفوظة.',
    panelBadge: 'بيئة تعليمية هادئة ومنظمة',
    tagline: 'رفق — رفيقك في رحلة حفظ القرآن الكريم والعلوم الشرعية',
    verseRef: 'سورة القمر — آية ١٧',
    panelFootNote: 'معاً نحو إتقان التلاوة وثبات الحفظ',
    errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    errPassword: 'يرجى إدخال كلمة المرور (٦ أحرف على الأقل)',
    forgotTitle: 'استعادة كلمة المرور',
    forgotDesc:
      'أدخل بريدك الإلكتروني المسجّل لدينا وسنرسل لك رابطاً لإعادة تعيين كلمة المرور، أو تواصل مع إدارة فرعك مباشرة.',
    forgotSubmit: 'إرسال الرابط',
    forgotCancel: 'إلغاء',
    forgotSent: 'تم إرسال تعليمات الاستعادة، أو يرجى مراجعة إدارة الفرع لإعادة تعيين كلمة المرور.',
    demoAccountsToggle: 'حسابات العرض التجريبي السريع',
  },
  en: {
    pageTitle: 'Rifq Platform — Sign In',
    brandName: 'Rifq',
    brandShort: 'Quranic & Islamic Studies Platform',
    brandTagSmall: 'Rifq Learning Platform',
    langToggle: 'العربية',
    welcomeTitle: 'Welcome Back',
    welcomeSubtitle: 'Sign in to continue your learning journey',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot password?',
    submitBtn: 'Sign In',
    submittingBtn: 'Signing in...',
    footerCopy: '© 2026 Rifq Platform. All rights reserved.',
    panelBadge: 'A Serene & Structured Learning Space',
    tagline: 'Rifq — Your gentle companion in Quran memorization & Islamic studies',
    verseRef: 'Surah Al-Qamar — Ayah 17',
    panelFootNote: 'Together toward mastery and lasting retention',
    errEmail: 'Please enter a valid email address',
    errPassword: 'Please enter your password (at least 6 characters)',
    forgotTitle: 'Reset Password',
    forgotDesc:
      'Enter your registered email address or contact your branch administration directly to reset your password.',
    forgotSubmit: 'Request Reset',
    forgotCancel: 'Cancel',
    forgotSent: 'Reset request noted. Please check with your branch manager if needed.',
    demoAccountsToggle: 'Quick Demo Accounts',
  },
};

const DEMO_ACCOUNTS = [
  { label: 'طالب (<18)', email: 'student.minor@demo.rifq.edu', pass: 'Demo@123456' },
  { label: 'طالب مستقل (+18)', email: 'student.adult@demo.rifq.edu', pass: 'Demo@123456' },
  { label: 'معلم الحلقات', email: 'teacher.tanta@demo.rifq.edu', pass: 'Demo@123456' },
  { label: 'ولي أمر', email: 'parent.omar@demo.rifq.edu', pass: 'Demo@123456' },
  { label: 'مدير الفرع', email: 'manager.tanta@demo.rifq.edu', pass: 'Demo@123456' },
  { label: 'مدير النظام', email: 'admin@rifq.edu', pass: 'Admin@123456' },
];

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [lang, setLang] = useState('ar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDemoPicker, setShowDemoPicker] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotFeedback, setForgotFeedback] = useState({ type: '', text: '' });

  const dict = DICTIONARY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = dict.pageTitle;

    return () => {
      document.documentElement.lang = 'ar';
      document.documentElement.dir = 'rtl';
    };
  }, [dict.pageTitle, lang]);

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
    setFieldErrors({});
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setServerError('');
    const nextErrors = {};
    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      nextErrors.email = dict.errEmail;
    }
    if (!password || password.length < 6) {
      nextErrors.password = dict.errPassword;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const { redirectPath } = await login({
        email: trimmedEmail,
        password,
        remember,
      });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setServerError(resolveArabicAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectDemoAccount = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setFieldErrors({});
    setServerError('');
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!forgotEmail.trim() || !emailRegex.test(forgotEmail.trim())) {
      setForgotFeedback({ type: 'error', text: dict.errEmail });
      return;
    }
    setForgotFeedback({ type: 'success', text: dict.forgotSent });
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8F7F4] text-[#0F172A]">
      {/* Mobile Brand Header (< lg) */}
      <header className="lg:hidden relative overflow-hidden bg-gradient-to-br from-[#064E3B] to-[#042F2E] text-white px-5 py-6">
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <pattern id="mobile-lattice" width="64" height="64" patternUnits="userSpaceOnUse">
              <path
                d="M32 4 L38 19 L53 13 L47 28 L62 34 L47 40 L53 55 L38 49 L32 64 L26 49 L11 55 L17 40 L2 34 L17 28 L11 13 L26 19 Z"
                fill="none"
                stroke="#E3C376"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mobile-lattice)" />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center p-1 shadow-sm shrink-0">
              <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold tracking-tight text-white">
                  {dict.brandName}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#E3C376] inline-block" />
              </div>
              <p className="text-[11px] text-emerald-100/80">{dict.brandShort}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#E3C376]" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>
        </div>

        <p
          dir="rtl"
          className="relative z-10 mt-4 pt-3 border-t border-white/10 font-quran text-center text-base text-amber-100/95"
        >
          ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
        </p>
      </header>

      {/* 1. Login Form Panel (Start in RTL Desktop) */}
      <main className="w-full lg:w-[54%] xl:w-[52%] flex-1 flex flex-col justify-between bg-[#F8F7F4] px-5 py-6 sm:px-10 sm:py-8 lg:px-14 xl:px-20">
        {/* Desktop Language Toggle */}
        <div className="hidden lg:flex items-center justify-end w-full max-w-md mx-auto">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#C59B43]/60 text-xs font-semibold text-[#0F172A] shadow-sm transition-all"
          >
            <Globe className="w-4 h-4 text-[#064E3B]" />
            <span>{dict.langToggle}</span>
          </button>
        </div>

        {/* Centered Login Card */}
        <section className="w-full max-w-md mx-auto my-6 lg:my-auto">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 sm:p-9">
            {/* Rifq Logo + Wordmark */}
            <div className="flex items-center gap-3 mb-7">
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center p-1.5 shrink-0">
                <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-bold tracking-tight text-[#064E3B] leading-none">
                    {dict.brandName}
                  </span>
                  <span className="w-2 h-2 rotate-45 bg-[#C59B43] inline-block mt-0.5" />
                </div>
                <span className="text-[11px] font-medium text-[#475569] mt-1">
                  {dict.brandTagSmall}
                </span>
              </div>
            </div>

            {/* Welcome Heading */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
                {dict.welcomeTitle}
              </h1>
              <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
                {dict.welcomeSubtitle}
              </p>
            </div>

            {/* Server Error Banner */}
            {serverError && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-[#FEF2F2] border border-red-200 px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#DC2626] font-medium animate-fade-slide"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{serverError}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Email Field */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  {dict.emailLabel}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none">
                    <Mail
                      className={`w-4 h-4 transition-colors ${
                        fieldErrors.email ? 'text-red-500' : 'text-slate-400'
                      }`}
                    />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                      if (serverError) setServerError('');
                    }}
                    placeholder="name@example.com"
                    className={`w-full ps-10 pe-3.5 py-3 rounded-xl text-sm bg-white border text-[#0F172A] placeholder:text-slate-400 text-start outline-none transition-all ${
                      fieldErrors.email
                        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                        : 'border-slate-200 focus:border-[#064E3B] focus:ring-2 focus:ring-emerald-900/10'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs text-red-600 font-medium">{fieldErrors.email}</p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  {dict.passwordLabel}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none">
                    <Lock
                      className={`w-4 h-4 transition-colors ${
                        fieldErrors.password ? 'text-red-500' : 'text-slate-400'
                      }`}
                    />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                      if (serverError) setServerError('');
                    }}
                    placeholder="••••••••"
                    className={`w-full ps-10 pe-11 py-3 rounded-xl text-sm bg-white border text-[#0F172A] placeholder:text-slate-400 text-start outline-none transition-all ${
                      fieldErrors.password
                        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                        : 'border-slate-200 focus:border-[#064E3B] focus:ring-2 focus:ring-emerald-900/10'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 end-0 pe-3.5 flex items-center text-slate-400 hover:text-[#064E3B] transition-colors"
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs text-red-600 font-medium">{fieldErrors.password}</p>
                )}
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#064E3B] accent-[#064E3B] focus:ring-[#064E3B]"
                  />
                  <span className="text-xs font-medium text-[#475569]">{dict.rememberMe}</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email.trim());
                    setForgotFeedback({ type: '', text: '' });
                    setForgotOpen(true);
                  }}
                  className="text-xs font-semibold text-[#064E3B] hover:text-[#047857] transition-colors"
                >
                  {dict.forgotPassword}
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#064E3B] hover:bg-[#047857] active:scale-[0.99] text-white text-sm font-semibold shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed min-h-[48px]"
              >
                {isSubmitting && (
                  <svg
                    className="w-4 h-4 animate-spin text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                )}
                <span>{isSubmitting ? dict.submittingBtn : dict.submitBtn}</span>
              </button>
            </form>

            {/* Collapsible Demo Accounts Quick-Fill for Live Supervisor Presentation */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDemoPicker((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-500 hover:text-[#064E3B] transition-colors"
              >
                <span>{dict.demoAccountsToggle}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showDemoPicker ? 'rotate-180' : ''}`}
                />
              </button>

              {showDemoPicker && (
                <div className="mt-3 grid grid-cols-2 gap-2 animate-fade-slide">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => handleSelectDemoAccount(acc)}
                      className="text-start px-3 py-2 rounded-xl border border-[#E6ECEA] bg-[#F7F9F8] hover:bg-[#EAF7F2] hover:border-[#0D7A5F]/40 transition-colors"
                    >
                      <p className="text-xs font-semibold text-[#0F172A]">{acc.label}</p>
                      <p dir="ltr" className="text-[10px] text-slate-500 truncate mt-0.5">
                        {acc.email}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="w-full max-w-md mx-auto pt-4 text-center">
          <p className="text-xs text-[#475569]">{dict.footerCopy}</p>
        </footer>
      </main>

      {/* 2. Visual Brand Panel (End in RTL Desktop) */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[48%] relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#053D32] to-[#042F2E] text-white flex-col justify-between p-12 xl:p-16">
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none select-none"
          aria-hidden="true"
        >
          <defs>
            <pattern id="desktop-lattice" width="76" height="76" patternUnits="userSpaceOnUse">
              <path
                d="M38 4 L45 22 L63 15 L56 33 L74 40 L56 47 L63 65 L45 58 L38 76 L31 58 L13 65 L20 47 L2 40 L20 33 L13 15 L31 22 Z"
                fill="none"
                stroke="#E3C376"
                strokeWidth="1"
              />
              <circle cx="38" cy="40" r="9" fill="none" stroke="#FFFFFF" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#desktop-lattice)" />
        </svg>

        <div className="absolute -top-24 -end-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 -start-24 w-80 h-80 rounded-full bg-[#C59B43]/15 blur-3xl pointer-events-none" />

        {/* Top Brand Logo & Wordmark */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center p-1.5 shadow-md shrink-0">
            <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-white">
                {dict.brandName}
              </span>
              <span className="w-2 h-2 rotate-45 bg-[#E3C376] inline-block mt-0.5" />
            </div>
            <p className="text-xs text-emerald-100/80 mt-0.5">{dict.brandShort}</p>
          </div>
        </div>

        {/* Centerpiece Tagline & Framed Quranic Verse */}
        <div className="relative z-10 my-auto py-8 space-y-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#E3C376]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E3C376]" />
              <span>{dict.panelBadge}</span>
            </div>
            <h2 className="text-2xl xl:text-[28px] font-bold leading-snug text-white">
              {dict.tagline}
            </h2>
          </div>

          <div className="relative rounded-2xl bg-white/[0.06] backdrop-blur-md border border-[#E3C376]/30 p-7 shadow-lg">
            <span className="absolute top-3 start-3 w-3 h-3 border-t-2 border-s-2 border-[#E3C376]/70" />
            <span className="absolute bottom-3 end-3 w-3 h-3 border-b-2 border-e-2 border-[#E3C376]/70" />

            <p
              dir="rtl"
              className="font-quran text-2xl xl:text-[27px] text-center text-white leading-[2.2]"
            >
              ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#E3C376]/70" />
              <span className="text-xs font-medium text-[#E3C376]">{dict.verseRef}</span>
              <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#E3C376]/70" />
            </div>
          </div>
        </div>

        {/* Bottom Ornament */}
        <div className="relative z-10 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-emerald-100/75">
          <span>{dict.panelFootNote}</span>
          <span className="w-2 h-2 rotate-45 bg-[#E3C376]/80" />
        </div>
      </aside>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setForgotOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-xl p-6 animate-fade-slide">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#0F172A]">{dict.forgotTitle}</h3>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed mb-4">{dict.forgotDesc}</p>

            <form onSubmit={handleForgotSubmit} noValidate className="space-y-3">
              <input
                type="email"
                dir="ltr"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white border border-slate-200 text-[#0F172A] text-start outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-emerald-900/10"
              />
              {forgotFeedback.text && (
                <p
                  className={`text-xs font-medium flex items-center gap-1.5 ${
                    forgotFeedback.type === 'error' ? 'text-red-600' : 'text-[#064E3B]'
                  }`}
                >
                  {forgotFeedback.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{forgotFeedback.text}</span>
                </p>
              )}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
                >
                  {dict.forgotSubmit}
                </button>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#475569] text-xs font-semibold transition-colors"
                >
                  {dict.forgotCancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
