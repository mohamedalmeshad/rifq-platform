import { Link } from 'react-router-dom';
import { Sparkles, Volume2, ShieldCheck, ArrowRight, Layers } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';

export const SectionPlaceholder = ({
  title,
  subtitle,
  badgeText = 'متصل بالواجهة الرئيسية',
  isAiPreview = false,
}) => {
  const { homePath } = useAuth();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E6ECEA] rounded-2xl p-6 sm:p-10 shadow-card">
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF7F2] text-[#0D7A5F] flex items-center justify-center">
              {isAiPreview ? <Sparkles className="w-6 h-6" /> : <Layers className="w-6 h-6" />}
            </div>
            <StatusBadge tone={isAiPreview ? 'amber' : 'emerald'}>
              {isAiPreview ? 'قريباً في المرحلة 3 (Tilawa AI)' : badgeText}
            </StatusBadge>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">{title}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>

          {isAiPreview && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3">
              <div className="rounded-2xl bg-[#F7F9F8] border border-[#E6ECEA] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-[#0D7A5F] font-bold text-xs">
                  <Volume2 className="w-4 h-4" />
                  <span>النطق باللمس (Tap-to-Listen)</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  الاستماع الفوري لتلاوة كل آية على حدة مع تظليل بصري مريح وتفريغ نصي كامل لدعم الصم وضعاف السمع وذوي البصيرة.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF8EB] border border-[#F5DEC0] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-[#B45309] font-bold text-xs">
                  <ShieldCheck className="w-4 h-4" />
                  <span>إشراف المعلم البشري (Human-in-the-Loop)</span>
                </div>
                <p className="text-xs text-[#9A5B0A] leading-relaxed">
                  يُحفظ تقييم الذكاء الاصطناعي كمسودة أولية في طابور المراجعة ليعتمدها المعلم قبل تحديث مؤشر الـ RPI.
                </p>
              </div>
            </div>
          )}

          <div className="pt-3">
            <Link
              to={homePath}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A634D] text-white text-xs font-semibold transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى لوحة التحكم الرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SectionPlaceholder;
