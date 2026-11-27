import React from 'react';
import { UserProfile, UserRole } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { GoogleIcon } from './GoogleIcon';
import { GoogleSheetsIcon } from './GoogleSheetsModal';
import { getGoogleSheetsConfig } from '../services/googleSheetsService';
import { LogOut, Camera, Star, GraduationCap, Building2, Cloud, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  user: UserProfile;
  onLogout: () => void;
  onOpenGoogleSheets?: () => void;
  onOpenProfileModal?: () => void;
  onOpenAdminProfile?: () => void;
  onOpenCloudModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onLogout,
  onOpenGoogleSheets,
  onOpenProfileModal,
  onOpenAdminProfile,
  onOpenCloudModal,
}) => {
  return (
    <header className="w-full bg-white border border-slate-200 rounded-2xl p-4 md:p-5 mb-6 shadow-sm relative overflow-hidden">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 relative z-10">
        {/* Brand - JoyJourney (Modern Red Highlight) */}
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight flex items-center">
              <span className="text-slate-900">Joy</span>
              <span className="text-red-700 ml-1">Journey</span>
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            ระบบส่งงานและประเมินผลการเรียนรู้ผู้เรียน • สำหรับองค์กรและสถานศึกษา
          </p>
        </div>

        {/* User Info & Role Actions */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5 w-full md:w-auto">
          {/* Star Balance - Red Accented (Hidden for Admin) */}
          {user.role !== 'admin' && (
            <div className="flex items-center gap-2.5 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <Star className="w-4 h-4 fill-red-600/15" />
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  คะแนนสะสม
                </div>
                <div className="text-base sm:text-lg font-bold text-slate-900 leading-none tabular-nums">
                  {user.totalStars}{' '}
                  <span className="text-xs font-normal text-slate-500">แต้ม</span>
                </div>
              </div>
            </div>
          )}

          {/* User Profile Badge with Edit Avatar Action */}
          <div className="flex items-center gap-2.5 bg-white pl-3 pr-3.5 py-2 rounded-xl border border-slate-200 text-left shadow-xs">
            <button
              type="button"
              onClick={user.role === 'admin' ? (onOpenAdminProfile || onOpenProfileModal) : onOpenProfileModal}
              className="relative shrink-0 cursor-pointer group/avatar transition-transform hover:scale-105 active:scale-95"
              title={user.role === 'admin' ? 'คลิกเพื่อแก้ไขข้อมูลส่วนตัว Admin' : 'คลิกเพื่อตั้งค่าข้อมูลส่วนตัว'}
            >
              <AvatarDisplay avatar={user.avatar} className="w-9 h-9" />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-600 text-white rounded-full border border-white flex items-center justify-center text-[9px] shadow-xs group-hover/avatar:bg-red-700">
                <Camera className="w-2.5 h-2.5" />
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 truncate max-w-[150px] sm:max-w-[190px]">
                  {user.name}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    user.role === 'admin'
                      ? 'bg-slate-900 text-white'
                      : user.role === 'teacher'
                      ? 'bg-red-700 text-white'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {user.role === 'admin' ? (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      <span>Admin</span>
                    </>
                  ) : user.role === 'teacher' ? (
                    'คุณครู'
                  ) : (
                    user.classRoom
                  )}
                </span>

                {user.role === 'admin' ? (
                  <button
                    type="button"
                    onClick={onOpenAdminProfile || onOpenProfileModal}
                    className="text-xs font-semibold text-red-700 hover:text-red-900 bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded-md border border-red-200 cursor-pointer ml-1 shrink-0 transition-colors whitespace-nowrap"
                    title="แก้ไขข้อมูลส่วนตัว Admin"
                  >
                    <span>ตั้งค่าส่วนตัว</span>
                  </button>
                ) : onOpenProfileModal ? (
                  <button
                    type="button"
                    onClick={onOpenProfileModal}
                    className="text-xs font-semibold text-slate-700 hover:text-red-700 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 cursor-pointer ml-1 shrink-0 transition-colors whitespace-nowrap"
                    title="ตั้งค่าข้อมูลส่วนตัว"
                  >
                    ตั้งค่าส่วนตัว
                  </button>
                ) : null}
              </div>
              <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5 mt-0.5">
                {user.googleEmail ? (
                  <span className="flex items-center gap-1 text-xs text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 max-w-[180px] truncate" title={`Google: ${user.googleEmail}`}>
                    <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{user.googleEmail}</span>
                  </span>
                ) : user.role === 'teacher' ? (
                  <>
                    <GraduationCap className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span>{user.teacherIdCode ? `รหัส: ${user.teacherIdCode}` : 'ครูผู้สอน'}</span>
                  </>
                ) : (
                  <>
                    <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span>{user.studentIdCode ? `รหัส: ${user.studentIdCode}` : `เลขที่ ${user.studentNo}`}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Firebase & GitHub Cloud Hub Button */}
          {onOpenCloudModal && (
            <button
              onClick={onOpenCloudModal}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer shadow-xs transition-colors whitespace-nowrap"
              title="ศูนย์เชื่อมต่อใช้งานจริง Firebase & GitHub"
            >
              <Cloud className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">Cloud &amp; Sync</span>
            </button>
          )}

          {/* Google Sheets Sync Hub Button (Teachers Only) */}
          {user.role === 'teacher' && onOpenGoogleSheets && (
            <button
              onClick={onOpenGoogleSheets}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl border border-emerald-200 cursor-pointer shadow-xs transition-colors"
              title="เชื่อมต่อและซิงค์ข้อมูลกับ Google Sheets"
            >
              <GoogleSheetsIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Google Sheets</span>
            </button>
          )}

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer transition-colors shadow-xs"
            title="ออกจากระบบ"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>
    </header>
  );
};

