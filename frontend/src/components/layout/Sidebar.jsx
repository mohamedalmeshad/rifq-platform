import { NavLink } from 'react-router-dom';
import { X, BarChart3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PORTAL_CONFIG } from '../../config/navigationConfig';
import rifqLogo from '../../assets/rifq_logo.svg';

export const Sidebar = ({ mobileOpen, onCloseMobile }) => {
  const { user, studentMeta, branchMeta } = useAuth();
  const roleConfig = PORTAL_CONFIG[user?.role] || PORTAL_CONFIG.STUDENT;
  const contextCard = roleConfig.getContextCard({ user, studentMeta, branchMeta });

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white border-e border-[#E6ECEA] w-[272px] select-none relative overflow-hidden">
      {/* Top Brand Header + Navigation */}
      <div className="relative z-10">
        {/* Brand Block */}
        <div className="h-[76px] px-5 flex items-center justify-between border-b border-[#E6ECEA]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#EAF7F2]/60 border border-[#D4EDE3] p-1.5 flex items-center justify-center shrink-0">
              <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F172A] leading-tight">منصة رفق</h1>
              <p className="text-xs text-slate-500 mt-0.5">نور الوحي</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="إغلاق القائمة الجانبية"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Portal Label */}
        <div className="px-5 pt-5 pb-2">
          <p className="text-xs font-semibold text-slate-400">{roleConfig.portalLabel}</p>
        </div>

        {/* Role-Scoped Navigation Links */}
        <nav className="px-3.5 space-y-1" aria-label={roleConfig.portalLabel}>
          {roleConfig.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={Boolean(item.exact)}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group relative flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl text-sm transition-all ${
                    isActive
                      ? 'bg-[#EAF7F2] text-[#0D7A5F] font-semibold before:content-[""] before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-[#0D7A5F]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] font-medium'
                  }`
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badgeText && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF8EB] text-[#B45309] border border-[#F5DEC0] shrink-0">
                    {item.badgeText}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Subtle Rifq Watermark + Bottom Warm Cream Contextual Card */}
      <div className="relative z-10 p-4 pt-8">
        <img
          src={rifqLogo}
          alt=""
          aria-hidden="true"
          className="w-36 h-36 object-contain opacity-[0.04] mx-auto mb-3 pointer-events-none select-none"
        />

        <div className="rounded-2xl bg-[#FFF8EB] border border-[#F5DEC0] p-4">
          <div className="flex items-center gap-2 text-[#B45309] mb-1.5">
            <BarChart3 className="w-4 h-4 shrink-0" />
            <p className="text-xs font-bold">{contextCard.title}</p>
          </div>
          <p className="text-[11px] text-[#9A5B0A] leading-relaxed">{contextCard.description}</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Right Sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
