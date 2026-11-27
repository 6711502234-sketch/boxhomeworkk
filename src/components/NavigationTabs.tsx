import React from 'react';
import { ActiveTab, UserRole } from '../types';
import {
  FileText,
  Shuffle,
  BarChart3,
  ClipboardCheck,
  Award,
  MessageSquare,
  CalendarDays,
} from 'lucide-react';

interface NavigationTabsProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userRole: UserRole;
  pendingHomeworkCount?: number;
  hasActiveReflectionLive?: boolean;
  calendarTaskCount?: number;
  calendarPendingCount?: number;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onSelectTab,
  userRole,
  pendingHomeworkCount = 0,
  hasActiveReflectionLive = false,
  calendarTaskCount = 0,
  calendarPendingCount = 0,
}) => {
  // -------------------------------------------------------------
  // 1. ADMIN MAIN MENU (Admin ใช้แบนเนอร์ศูนย์ควบคุมและแถบเมนูใน AdminView เป็นเมนูหลักด้านบนสุดโดยตรง)
  // -------------------------------------------------------------
  if (userRole === 'admin') {
    return null;
  }

  // -------------------------------------------------------------
  // 2. TEACHER & STUDENT TABS
  // นักเรียน: เหลือเฉพาะ "ส่งงาน" และ "ปฏิทินการบ้าน"
  // -------------------------------------------------------------
  const isTeacher = userRole === 'teacher';

  const regularTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: string;
    isLiveAlert: boolean;
  }[] = !isTeacher
    ? [
        {
          id: 'homework',
          label: 'ส่งงาน',
          icon: FileText,
          badge:
            calendarPendingCount > 0
              ? `${calendarPendingCount} งานรอส่ง`
              : 'ชิ้นงานที่ได้รับมอบหมาย',
          isLiveAlert: false,
        },
        {
          id: 'calendar',
          label: 'ปฏิทินการบ้าน',
          icon: CalendarDays,
          badge:
            calendarTaskCount > 0
              ? `${calendarTaskCount} งานที่มอบหมาย`
              : 'กำหนดส่งจากครู',
          isLiveAlert: false,
        },
      ]
    : [
        {
          id: 'homework',
          label: 'ส่งงาน & การบ้าน',
          icon: FileText,
          badge: pendingHomeworkCount > 0 ? `${pendingHomeworkCount} รอตรวจ` : 'ตรวจงาน',
          isLiveAlert: false,
        },
        {
          id: 'random',
          label: 'สุ่มเลขที่แข่งขัน',
          icon: Shuffle,
          badge: 'แข่งขันประลอง',
          isLiveAlert: false,
        },
        {
          id: 'dashboard',
          label: 'แดชบอร์ดความก้าวหน้า',
          icon: BarChart3,
          badge: 'สมรรถนะ',
          isLiveAlert: false,
        },
        {
          id: 'quiz',
          label: 'แบบทดสอบ',
          icon: ClipboardCheck,
          badge: 'ดูผลสอบ',
          isLiveAlert: false,
        },
        {
          id: 'scorebook',
          label: 'สมุดคะแนน',
          icon: Award,
          badge: 'ให้สติกเกอร์',
          isLiveAlert: false,
        },
        {
          id: 'reflection',
          label: 'มุมสะท้อนคิด',
          icon: MessageSquare,
          badge: hasActiveReflectionLive ? 'เปิดสนทนาสดอยู่' : 'กระดานสนทนา',
          isLiveAlert: false,
        },
      ];

  return (
    <nav
      className={
        isTeacher
          ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 w-full mb-6'
          : 'grid grid-cols-2 gap-3 w-full mb-6'
      }
    >
      {regularTabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const IconComp = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`w-full min-h-[58px] flex flex-col items-center justify-center gap-0.5 px-3 py-2.5 rounded-xl border text-sm transition-all cursor-pointer select-none ${
              isActive
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-red-300 hover:bg-slate-50 shadow-2xs'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <IconComp className="w-4 h-4 shrink-0" />
              <span className="tracking-tight text-center truncate font-semibold text-xs sm:text-sm whitespace-nowrap">
                {tab.label}
              </span>
            </div>
            {tab.badge && (
              <span
                className={`text-[11px] font-medium shrink-0 whitespace-nowrap inline-flex items-center gap-1 tabular-nums ${
                  tab.isLiveAlert
                    ? 'text-rose-200 font-semibold'
                    : isActive
                    ? 'text-red-100'
                    : 'text-slate-500'
                }`}
              >
                <span>{tab.badge}</span>
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
