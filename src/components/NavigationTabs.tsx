import React, { useState } from 'react';
import { ActiveTab, UserProfile } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import {
  FileText,
  BarChart3,
  ClipboardCheck,
  CalendarDays,
  Menu,
  X,
  LogOut,
  Settings,
  Users,
  ShieldCheck,
  GraduationCap,
  Layers,
  Printer,
} from 'lucide-react';

interface NavigationTabsProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: UserProfile;
  onLogout: () => void;
  onOpenProfileModal?: () => void;
  pendingHomeworkCount?: number;
  hasActiveReflectionLive?: boolean;
  calendarTaskCount?: number;
  calendarPendingCount?: number;
}

interface NavItem {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onSelectTab,
  user,
  onLogout,
  onOpenProfileModal,
  pendingHomeworkCount = 0,
  calendarPendingCount = 0,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isTeacher = user.role === 'teacher';
  const isAdmin = user.role === 'admin';

  const navItems: NavItem[] = isAdmin
    ? [
        { id: 'admin_dashboard', label: 'ภาพรวมระบบ', icon: BarChart3 },
        { id: 'admin_users', label: 'จัดการผู้ใช้งาน', icon: Users },
        { id: 'admin_tasks', label: 'ชิ้นงานที่มอบหมาย', icon: Layers },
        { id: 'admin_homework', label: 'คลังการบ้าน', icon: FileText },
        { id: 'admin_assessments', label: 'ประเมินนักเรียนและคะแนน', icon: ClipboardCheck },
        { id: 'admin_reports', label: 'ออกรายงานสรุป', icon: Printer },
        { id: 'admin_profile', label: 'ตั้งค่าระบบและโปรไฟล์', icon: Settings },
      ]
    : isTeacher
    ? [
        {
          id: 'homework',
          label: 'ส่งงาน',
          icon: FileText,
          count: pendingHomeworkCount > 0 ? pendingHomeworkCount : undefined,
        },
        {
          id: 'calendar',
          label: 'ปฏิทินการสอน',
          icon: CalendarDays,
        },
        {
          id: 'grades',
          label: 'คะแนนนักเรียน',
          icon: GraduationCap,
        },
        {
          id: 'assessment',
          label: 'ประเมินนักเรียน',
          icon: ClipboardCheck,
        },
      ]
    : [
        {
          id: 'homework',
          label: 'ส่งงาน',
          icon: FileText,
          count: calendarPendingCount > 0 ? calendarPendingCount : undefined,
        },
        {
          id: 'calendar',
          label: 'ปฏิทินการบ้าน',
          icon: CalendarDays,
        },
        {
          id: 'grades',
          label: 'คะแนนเก็บรายวิชา',
          icon: GraduationCap,
        },
      ];

  const roleLabel = isAdmin
    ? 'ผู้ดูแลระบบ'
    : isTeacher
    ? 'ผู้สอน / บุคลากร'
    : user.classRoom || 'ผู้เรียน';

  const handleSelect = (tabId: ActiveTab) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full justify-between bg-zinc-950 text-zinc-100 select-none">
      {/* Top Brand + Nav List */}
      <div className="flex flex-col min-h-0 flex-1">
        <div className="h-16 px-5 border-b border-zinc-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-red-700 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
              J
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight text-white leading-none">
                Joy<span className="text-red-500">Journey</span>
              </div>
              <div className="text-[10px] font-medium text-zinc-400 mt-1 truncate">
                Workspace Platform
              </div>
            </div>
          </div>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer"
              aria-label="ปิดเมนู"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="เมนูหลัก"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            เมนูหลัก
          </div>
          {navItems.map((tab) => {
            const isActive =
              activeTab === tab.id ||
              (isAdmin && activeTab === 'admin' && tab.id === 'admin_dashboard');
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelect(tab.id)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-red-700 text-white font-semibold shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <IconComp
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-zinc-400'
                    }`}
                  />
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-bold leading-none tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-zinc-800 text-zinc-200 border border-zinc-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card + Actions */}
      <div className="p-3 border-t border-zinc-800/80 space-y-2 shrink-0 bg-zinc-950">
        <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800/80 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenProfileModal?.();
            }}
            className="shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-red-500"
            title="ตั้งค่าข้อมูลส่วนตัว"
          >
            <AvatarDisplay avatar={user.avatar} className="w-9 h-9" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">{user.name}</div>
            <div className="text-[11px] text-zinc-400 truncate flex items-center gap-1 mt-0.5">
              {isAdmin && <ShieldCheck className="w-3 h-3 text-red-400 shrink-0" />}
              <span className="truncate">{roleLabel}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {onOpenProfileModal && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenProfileModal();
              }}
              className="px-2.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 border border-zinc-800 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>ตั้งค่า</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onLogout();
            }}
            className={`px-2.5 py-2 rounded-lg bg-zinc-900 hover:bg-red-950/80 text-zinc-300 hover:text-red-200 hover:border-red-900 text-xs font-medium inline-flex items-center justify-center gap-1.5 border border-zinc-800 cursor-pointer transition-colors whitespace-nowrap ${
              onOpenProfileModal ? '' : 'col-span-2'
            }`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>
    </div>
  );

  const currentTabLabel =
    navItems.find((t) => t.id === activeTab)?.label || 'JoyJourney';

  return (
    <>
      {/* Mobile Top Bar (< lg) */}
      <div className="lg:hidden sticky top-0 z-30 h-14 bg-zinc-950 text-white px-4 flex items-center justify-between border-b border-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-900 cursor-pointer"
            aria-label="เปิดเมนูด้านซ้าย"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-red-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
              J
            </div>
            <span className="text-sm font-bold tracking-tight truncate">
              Joy<span className="text-red-500">Journey</span>
            </span>
            <span className="text-zinc-600 text-xs" aria-hidden="true">/</span>
            <span className="text-xs font-medium text-zinc-300 truncate">{currentTabLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenProfileModal?.()}
          className="shrink-0 rounded-full cursor-pointer"
          title={user.name}
        >
          <AvatarDisplay avatar={user.avatar} className="w-8 h-8" />
        </button>
      </div>

      {/* Mobile Slide-Over Left Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full shadow-2xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop Fixed/Sticky Left Sidebar (>= lg) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 sticky top-0 h-screen border-r border-zinc-800/80 z-20">
        {renderSidebarContent(false)}
      </aside>
    </>
  );
};
