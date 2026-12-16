import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';

export const SectionPlaceholder = ({
  title,
  subtitle,
  badgeText = 'متاح من اللوحة الرئيسية',
}) => {
  const { homePath } = useAuth();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E3EAE6] rounded-2xl p-6 sm:p-10">
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#EAF7F2] text-[#0D7A5F] flex items-center justify-center">
              <Layers className="w-5 h-5" strokeWidth={1.65} />
            </div>
            <StatusBadge tone="emerald">{badgeText}</StatusBadge>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">{title}</h1>
          <p className="text-sm text-[#475569] leading-relaxed">{subtitle}</p>

          <div className="pt-3">
            <Link
              to={homePath}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.65} />
              <span>العودة إلى اللوحة الرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SectionPlaceholder;
