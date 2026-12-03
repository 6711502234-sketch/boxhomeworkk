import React from 'react';
import { ActiveTab, UserProfile } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { GoogleSheetsIcon } from './GoogleSheetsModal';
import { LogOut, Settings, Cloud, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  user: UserProfile;
  activeTab?: ActiveTab;
  onLogout: () => void;
  onOpenGoogleSheets?: () => void;
  onOpenProfileModal?: () => void;
  onOpenAdminProfile?: () => void;
  onOpenCloudModal?: () => void;
  onReturnToAdmin?: () => void;
}

const TAB_META: Record<string, { title: string; subtitle: string }> = {
  homework: {
    title: 'ส่งงาน',
    subtitle: 'ตรวจสอบชิ้นงานที่ได้รับมอบหมาย ส่งผลงาน และติดตามสถานะ',
  },
  calendar: {
    title: 'ปฏิทินการบ้านรายวิชา',
    subtitle: 'ดูรายการงานตามวันที่และรายวิชา พร้อมเปิดหน้าต่างรายละเอียดได้ทันที',
  },
  grades: {
    title: 'คะแนนเก็บรายวิชา',
    subtitle: 'ตรวจสอบคะแนนเก็บสะสมแยกตามรายวิชา',
  },
  assessment: {
    title: 'ประเมินนักเรียน (ทักษะและจิตพิสัย)',
    subtitle: 'ตารางเกณฑ์การประเมินและบันทึกผลตามแผนการจัดการเรียนรู้',
  },
};

export const Header: React.FC<HeaderProps> = ({
  user,
  activeTab = 'homework',
  onLogout,
  onOpenGoogleSheets,
  onOpenProfileModal,
  onOpenAdminProfile,
  onOpenCloudModal,
  onReturnToAdmin,
}) => {
  const roleLabel =
    user.role === 'admin'
      ? 'ผู้ดูแลระบบ'
      : user.role === 'teacher'
      ? 'ผู้สอน'
      : user.classRoom || 'ผู้เรียน';

  const handleOpenSettings = () => {
    if (user.role === 'admin') {
      (onOpenAdminProfile || onOpenProfileModal)?.();
    } else {
      onOpenProfileModal?.();
    }
  };

  const getPageMeta = () => {
    if (user.role === 'admin') {
      const adminTabMeta: Record<string, { title: string; subtitle: string }> = {
        admin_dashboard: {
          title: 'ภาพรวมระบบ',
          subtitle: 'สรุปข้อมูลผู้ใช้งาน ชิ้นงาน การส่งการบ้าน และข้อมูลรายวิชาในระบบ',
        },
        admin_users: {
          title: 'จัดการผู้ใช้งาน',
          subtitle: 'เพิ่ม แก้ไข ลบ กำหนดสิทธิ์ และสลับเข้าใช้งานบัญชี',
        },
        admin_tasks: {
          title: 'ชิ้นงานที่มอบหมาย',
          subtitle: 'จัดการหัวข้อชิ้นงาน กำหนดส่ง และกลุ่มห้องเรียนเป้าหมาย',
        },
        admin_homework: {
          title: 'คลังการบ้าน',
          subtitle: 'ตรวจสอบ แก้ไข และติดตามสถานะการส่งการบ้านของนักเรียน',
        },
        admin_assessments: {
          title: 'ประเมินนักเรียนและคะแนน',
          subtitle: 'ตรวจสอบแผนประเมิน K/P/A ผลการประเมินรายห้อง และคะแนนเก็บรายวิชา',
        },
        admin_reports: {
          title: 'ออกรายงานสรุป',
          subtitle: 'ส่งออกรายงานสรุปภาพรวมทั้งระบบเป็น PDF, Excel CSV และ Word',
        },
        admin_profile: {
          title: 'ตั้งค่าระบบและโปรไฟล์',
          subtitle: 'จัดการข้อมูลส่วนตัว รหัสผ่าน และการติดต่อผู้ดูแลระบบ',
        },
      };
      return adminTabMeta[activeTab] || adminTabMeta.admin_dashboard;
    }
    if (user.role === 'teacher') {
      if (activeTab === 'calendar') {
        return {
          title: 'ปฏิทินการสอนรายเทอม',
          subtitle: 'ดูตารางสั่งการบ้านแยกตามภาคเรียนและชั้นเรียน พร้อมกดดูรายละเอียดในหน้าต่างแยกได้ทันที',
        };
      }
      if (activeTab === 'grades') {
        return {
          title: 'คะแนนนักเรียนรายวิชา',
          subtitle: 'เพิ่ม ลบ แก้ไข และค้นหาคะแนนเก็บนักเรียนแยกตามรายวิชา',
        };
      }
      if (activeTab === 'homework') {
        return {
          title: 'ส่งงาน',
          subtitle: 'กำหนดหัวข้อและวันเวลาส่งงาน พร้อมตรวจผลงานที่นักเรียนส่งเข้ามา',
        };
      }
    }
    return (
      TAB_META[activeTab] || {
        title: 'JoyJourney Workspace',
        subtitle: 'ระบบจัดการงานและประเมินผลการเรียนรู้สำหรับองค์กร',
      }
    );
  };

  const pageMeta = getPageMeta();

  return (
    <header className="w-full bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5 sticky top-14 lg:top-0 z-10">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Current Section Context */}
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
            {pageMeta.title}
          </h1>
          <p className="text-xs text-slate-500 truncate hidden sm:block">
            {pageMeta.subtitle}
          </p>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {onReturnToAdmin && user.role !== 'admin' && (
            <button
              type="button"
              onClick={onReturnToAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors whitespace-nowrap"
              title="กลับไปยังบัญชีผู้ดูแลระบบ (Admin)"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
              <span>กลับสู่บัญชีแอดมิน</span>
            </button>
          )}

          {/* Google Sheets Export (Teachers Only) */}
          {user.role === 'teacher' && onOpenGoogleSheets && (
            <button
              type="button"
              onClick={onOpenGoogleSheets}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 hover:border-emerald-200 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer transition-colors whitespace-nowrap"
              title="ส่งออกข้อมูลไปยัง Google Sheets"
            >
              <GoogleSheetsIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Google Sheets</span>
            </button>
          )}

          {/* Admin-only Cloud Settings */}
          {user.role === 'admin' && onOpenCloudModal && (
            <button
              type="button"
              onClick={onOpenCloudModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer transition-colors whitespace-nowrap"
              title="ตั้งค่าการเชื่อมต่อระบบ"
            >
              <Cloud className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden lg:inline">ตั้งค่าระบบ</span>
            </button>
          )}

          {(onOpenProfileModal || onOpenAdminProfile) && (
            <button
              type="button"
              onClick={handleOpenSettings}
              className="hidden sm:inline-flex items-center gap-2 pl-2 pr-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer transition-colors whitespace-nowrap"
              title="ตั้งค่าข้อมูลส่วนตัว"
            >
              <AvatarDisplay avatar={user.avatar} className="w-6 h-6" />
              <span className="max-w-[130px] truncate">{user.name}</span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded inline-flex items-center gap-1 ${
                  user.role === 'admin'
                    ? 'bg-slate-900 text-white'
                    : user.role === 'teacher'
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {user.role === 'admin' && <ShieldCheck className="w-2.5 h-2.5" />}
                <span>{roleLabel}</span>
              </span>
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer transition-colors whitespace-nowrap"
            title="ออกจากระบบ"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden xs:inline">ออก</span>
          </button>
        </div>
      </div>
    </header>
  );
};
