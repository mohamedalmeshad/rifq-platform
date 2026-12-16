import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { formatArabicDate } from '../../utils/formatters';

export const StudentRecentRecordsTable = ({ loading, rows }) => (
  <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="text-base font-bold text-[#0F172A]">أحدث سجلات التسميع والتقييم</h2>
      <Link
        to="/student/classes-evaluations?tab=records"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
      >
        <span>عرض السجل الكامل</span>
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
      </Link>
    </div>

    {loading ? (
      <div className="space-y-2.5 animate-pulse">
        <div className="h-10 rounded-xl bg-[#F3F6F5]" />
        <div className="h-10 rounded-xl bg-[#F3F6F5]" />
        <div className="h-10 rounded-xl bg-[#F3F6F5]" />
      </div>
    ) : rows.length === 0 ? (
      <EmptyState
        icon={BookOpen}
        title="لا توجد سجلات تسميع أو تقييمات بعد"
        description="ستظهر هنا جميع درجات التسميع والتقييمات الدورية فور رصدها من معلم الحلقة."
      />
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead>
            <tr className="border-b border-[#EBF0EE] text-[#64748B] bg-[#F8FAF9]">
              <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
              <th className="py-3 px-3 font-semibold text-start">السورة / المسار</th>
              <th className="py-3 px-3 font-semibold text-start">الدرجة</th>
              <th className="py-3 px-3 font-semibold text-start">مصدر التقييم</th>
              <th className="py-3 px-3 font-semibold text-start rounded-e-xl">حالة الاعتماد</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBF0EE]">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-[#F8FAF9] transition-colors">
                <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                  {formatArabicDate(row.date)}
                </td>
                <td className="py-3.5 px-3 font-bold text-[#0F172A]">{row.title}</td>
                <td className="py-3.5 px-3 font-bold text-[#0F172A] whitespace-nowrap">
                  <span dir="ltr" className="inline-block tabular-nums">
                    {Number(row.score).toFixed(1)} / 10
                  </span>
                </td>
                <td className="py-3.5 px-3 text-[#475569]">{row.sourceLabel}</td>
                <td className="py-3.5 px-3">
                  <StatusBadge tone={row.statusTone}>{row.statusLabel}</StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export default StudentRecentRecordsTable;
