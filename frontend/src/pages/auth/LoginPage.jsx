import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import { Modal } from '../../components/ui/Modal';
import { resolveArabicAuthError } from '../../utils/formatters';
import rifqLogo from '../../assets/rifq_logo.svg';

const DICTIONARY = {
  ar: {
    pageTitle: 'منصة رفق — تسجيل الدخول',
    brandName: 'رفق',
    brandShort: 'منصة الحلقات القرآنية',
    langToggle: 'English',
    welcomeTitle: 'تسجيل الدخول',
    welcomeSubtitle: 'أدخل بياناتك للوصول إلى مساحتك التعليمية',
    emailLabel: 'البريد الإلكتروني',
    passwordLabel: 'كلمة المرور',
    rememberMe: 'تذكرني',
    forgotPassword: 'نسيت كلمة المرور؟',
    submitBtn: 'تسجيل الدخول',
    submittingBtn: 'جارٍ تسجيل الدخول...',
    verseRef: 'سورة القمر — آية ١٧',
    panelFootNote: 'معاً نحو إتقان التلاوة وثبات الحفظ',
    errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    errPassword: 'يرجى إدخال كلمة المرور (٦ أحرف على الأقل)',
    forgotTitle: 'استعادة كلمة المرور',
    forgotDesc:
      'أدخل بريدك الإلكتروني المسجّل لدينا أو تواصل مع إدارة فرعك مباشرة لإعادة تعيين كلمة المرور.',
    forgotSubmit: 'إرسال الطلب',
    forgotCancel: 'إلغاء',
    forgotSent: 'تم تسجيل طلب الاستعادة، ويمكنك مراجعة إدارة الفرع لإعادة تعيين كلمة المرور.',
    demoAccountsToggle: 'حسابات العرض التجريبي السريع',
    showPasswordLabel: 'إظهار كلمة المرور',
    hidePasswordLabel: 'إخفاء كلمة المرور',
    fontScaleIncrease: 'تكبير حجم النص',
    fontScaleReset: 'إرجاع حجم النص للوضع القياسي',
  },
  en: {
    pageTitle: 'Rifq Platform — Sign In',
    brandName: 'Rifq',
    brandShort: 'Quranic Circles Platform',
    langToggle: 'العربية',
    welcomeTitle: 'Sign In',
    welcomeSubtitle: 'Enter your credentials to access your learning workspace',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot password?',
    submitBtn: 'Sign In',
    submittingBtn: 'Signing in...',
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
    showPasswordLabel: 'Show password',
    hidePasswordLabel: 'Hide password',
    fontScaleIncrease: 'Increase text size',
    fontScaleReset: 'Reset text size to default',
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

const GeometricStarPattern = ({ patternId }) => (
  <svg
    className="absolute inset-0 w-full h-full text-ivory opacity-[0.05] pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <pattern id={patternId} width="88" height="88" patternUnits="userSpaceOnUse">
        <path
          d="M44 6 L52 26 L72 18 L64 38 L84 46 L64 54 L72 74 L52 66 L44 86 L36 66 L16 74 L24 54 L4 46 L24 38 L16 18 L36 26 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <polygon
          points="44,24 56,36 44,48 32,36"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.7"
        />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${patternId})`} />
  </svg>
);

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { isLargeFont, toggleFontScale } = useAccessibility();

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
  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.title = dict.pageTitle;

    return () => {
      document.documentElement.lang = 'ar';
      document.documentElement.dir = 'rtl';
    };
  }, [dict.pageTitle, isRtl, lang]);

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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-canvas text-ink overflow-x-hidden">
      {/* Mobile Compact Architectural Heritage Header (< lg) */}
      <header className="lg:hidden relative overflow-hidden bg-brand text-ivory px-5 py-6">
        <GeometricStarPattern patternId="rifq-mobile-heritage-pattern" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-surface p-1.5 border border-ivory/20 flex items-center justify-center shrink-0">
              <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold text-ivory leading-tight">{dict.brandName}</p>
              <p className="text-xs text-ivory/75 mt-0.5 truncate">{dict.brandShort}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-ivory/20 text-xs font-medium text-ivory hover:bg-ivory/10 transition-colors duration-150"
            >
              <Globe className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={toggleFontScale}
              aria-pressed={isLargeFont}
              aria-label={isLargeFont ? dict.fontScaleReset : dict.fontScaleIncrease}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors duration-150 ${isLargeFont
                ? 'bg-ivory text-brand border-ivory'
                : 'border-ivory/20 text-ivory hover:bg-ivory/10'
                }`}
            >
              Aa
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-5 pt-4 border-t border-ivory/15 text-center">
          <p dir="rtl" className="font-quran text-lg text-ivory leading-[2.1]">
            ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
          </p>
          <div className="mt-2 flex items-center justify-center gap-2.5">
            <span className="h-px w-8 bg-brass/75" aria-hidden="true" />
            <span className="text-[11px] text-ivory/75">{dict.verseRef}</span>
            <span className="h-px w-8 bg-brass/75" aria-hidden="true" />
          </div>
        </div>
      </header>

      {/* Right Panel in RTL Desktop — Warm Alabaster Frameless Open Form */}
      <main className="w-full flex flex-col justify-between bg-canvas px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
        {/* Quiet Minimal Top Controls (Desktop) */}
        <div className="hidden lg:flex items-center justify-end gap-3 w-full">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink hover:text-brand hover:bg-surface-subtle transition-colors duration-150"
          >
            <Globe className="w-4 h-4 text-ink-muted" strokeWidth={1.65} />
            <span>{dict.langToggle}</span>
          </button>

          <span className="h-4 w-px bg-hairline" aria-hidden="true" />

          <button
            type="button"
            onClick={toggleFontScale}
            aria-pressed={isLargeFont}
            title={isLargeFont ? dict.fontScaleReset : dict.fontScaleIncrease}
            aria-label={isLargeFont ? dict.fontScaleReset : dict.fontScaleIncrease}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${isLargeFont
              ? 'bg-brand-soft text-brand border border-brand-border'
              : 'text-ink hover:text-brand hover:bg-surface-subtle'
              }`}
          >
            Aa
          </button>
        </div>

        {/* Frameless Centered Form Column */}
        <section className="w-full max-w-[400px] mx-auto my-8 lg:my-auto">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-[28px] font-bold text-ink leading-snug">
              {dict.welcomeTitle}
            </h1>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              {dict.welcomeSubtitle}
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-6 rounded-xl bg-status-danger-bg border border-status-danger-border px-3.5 py-3 flex items-start gap-2.5 text-xs text-status-danger font-medium animate-fade-slide"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.65} />
              <span className="leading-relaxed">{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Email Input */}
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-ink mb-2"
              >
                {dict.emailLabel}
              </label>
              <div className="relative">
                <input
                  id="login-email"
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
                  className={`w-full py-3 rounded-xl text-sm bg-surface border text-ink placeholder:text-ink-muted/60 outline-none transition-colors duration-150 ${isRtl ? 'pl-10 pr-4 text-right' : 'pl-10 pr-4 text-left'
                    } ${fieldErrors.email
                      ? 'border-status-danger focus:border-status-danger focus:ring-2 focus:ring-status-danger/15'
                      : 'border-hairline focus:border-brand focus:ring-2 focus:ring-brand/10'
                    }`}
                />
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail
                    className={`w-4 h-4 transition-colors duration-150 ${fieldErrors.email ? 'text-status-danger' : 'text-ink-muted/75'
                      }`}
                    strokeWidth={1.65}
                  />
                </div>
              </div>
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-status-danger font-medium">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password Input */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-ink mb-2"
              >
                {dict.passwordLabel}
              </label>
              <div className="relative">
                <div
                  className={`absolute inset-y-0 flex items-center pointer-events-none ${isRtl ? 'right-0 pr-3.5' : 'left-0 pl-3.5'
                    }`}
                >
                  <Lock
                    className={`w-4 h-4 transition-colors duration-150 ${fieldErrors.password ? 'text-status-danger' : 'text-ink-muted/75'
                      }`}
                    strokeWidth={1.65}
                  />
                </div>

                <input
                  id="login-password"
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
                  className={`w-full px-10 py-3 rounded-xl text-sm bg-surface border text-ink placeholder:text-ink-muted/60 text-left outline-none transition-colors duration-150 ${fieldErrors.password
                    ? 'border-status-danger focus:border-status-danger focus:ring-2 focus:ring-status-danger/15'
                    : 'border-hairline focus:border-brand focus:ring-2 focus:ring-brand/10'
                    }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`absolute inset-y-0 flex items-center text-ink-muted/80 hover:text-brand transition-colors duration-150 ${isRtl ? 'left-0 pl-3.5' : 'right-0 pr-3.5'
                    }`}
                  aria-label={showPassword ? dict.hidePasswordLabel : dict.showPasswordLabel}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.65} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.65} />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-status-danger font-medium">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-hairline accent-brand focus:ring-brand"
                />
                <span className="text-xs font-medium text-ink-muted">{dict.rememberMe}</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email.trim());
                  setForgotFeedback({ type: '', text: '' });
                  setForgotOpen(true);
                }}
                className="text-xs font-medium text-ink-muted hover:text-brand transition-colors duration-150"
              >
                {dict.forgotPassword}
              </button>
            </div>

            {/* Single Primary Deep Matte Forest Green CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-sm font-semibold transition-colors duration-150 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed min-h-[48px]"
            >
              {isSubmitting && (
                <svg
                  className="w-4 h-4 animate-spin text-ivory"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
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

          {/* Collapsible Demo Accounts Quick-Fill */}
          <div className="mt-7 pt-5 border-t border-hairline">
            <button
              type="button"
              onClick={() => setShowDemoPicker((prev) => !prev)}
              aria-expanded={showDemoPicker}
              className="w-full flex items-center justify-between text-xs font-medium text-ink-muted hover:text-ink transition-colors duration-150"
            >
              <span>{dict.demoAccountsToggle}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${showDemoPicker ? 'rotate-180' : ''
                  }`}
                strokeWidth={1.65}
              />
            </button>

            {showDemoPicker && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-fade-slide">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleSelectDemoAccount(acc)}
                    className="text-start px-3 py-2.5 rounded-xl border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border transition-colors duration-150"
                  >
                    <p className="text-xs font-semibold text-ink">{acc.label}</p>
                    <p dir="ltr" className="text-[11px] text-ink-muted truncate mt-0.5 text-start">
                      {acc.email}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Spacer preserving calm vertical balance on desktop */}
        <div className="hidden lg:block h-6" aria-hidden="true" />
      </main>

      {/* Left Panel in RTL Desktop — Solid Deep Matte Forest Green Architectural Heritage Panel */}
      <aside className="hidden lg:flex relative overflow-hidden bg-brand text-ivory flex-col justify-between p-12 xl:p-16">
        <GeometricStarPattern patternId="rifq-desktop-heritage-pattern" />

        {/* Top-Right Ivory Brand Lockup */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-surface p-1.5 border border-ivory/20 flex items-center justify-center shrink-0">
            <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
          </div>
          <div>
            <p className="text-2xl font-bold text-ivory leading-tight">{dict.brandName}</p>
            <p className="text-xs text-ivory/75 mt-1">{dict.brandShort}</p>
          </div>
        </div>

        {/* Centered Refined Ivory Amiri Calligraphy with Antique Brass Hairlines */}
        <div className="relative z-10 my-auto py-8 text-center">
          <p
            dir="rtl"
            className="font-quran text-3xl xl:text-[36px] text-ivory leading-[2.2]"
          >
            ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
          </p>

          <div className="mt-5 flex items-center justify-center gap-3.5">
            <span className="h-px w-12 bg-brass/80" aria-hidden="true" />
            <span className="text-xs font-medium text-ivory/75">{dict.verseRef}</span>
            <span className="h-px w-12 bg-brass/80" aria-hidden="true" />
          </div>
        </div>

        {/* Bottom Hairline Divider & Antique Brass Diamond Accent */}
        <div className="relative z-10 pt-5 border-t border-ivory/15 flex items-center justify-between text-xs text-ivory/75">
          <span>{dict.panelFootNote}</span>
          <span className="w-2 h-2 rotate-45 bg-brass shrink-0" aria-hidden="true" />
        </div>
      </aside>

      {/* Forgot Password Modal (Reusing Shared Institutional Modal) */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title={dict.forgotTitle}
        size="sm"
      >
        <p className="text-xs text-ink-muted leading-relaxed mb-4">{dict.forgotDesc}</p>

        <form onSubmit={handleForgotSubmit} noValidate className="space-y-3.5">
          <div>
            <label htmlFor="forgot-email" className="sr-only">
              {dict.emailLabel}
            </label>
            <input
              id="forgot-email"
              type="email"
              dir="ltr"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-surface border border-hairline text-ink text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
            />
          </div>

          {forgotFeedback.text && (
            <p
              className={`text-xs font-medium flex items-center gap-1.5 ${forgotFeedback.type === 'error' ? 'text-status-danger' : 'text-status-success'
                }`}
            >
              {forgotFeedback.type === 'success' && (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.65} />
              )}
              <span>{forgotFeedback.text}</span>
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              {dict.forgotSubmit}
            </button>
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="py-2.5 px-4 rounded-xl border border-hairline bg-surface hover:bg-canvas text-ink-muted hover:text-ink text-xs font-semibold transition-colors duration-150"
            >
              {dict.forgotCancel}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LoginPage;
