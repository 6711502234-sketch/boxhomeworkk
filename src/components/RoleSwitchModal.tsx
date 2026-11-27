import React, { useState } from 'react';
import { UserProfile, UserRole } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { UserCheck, GraduationCap, ShieldCheck, X, Check } from 'lucide-react';

interface RoleSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
}

const AVATAR_OPTIONS = [
  'student-boy-glasses',
  'student-girl-ponytail',
  'student-kid-scientist',
  'student-boy-cap',
  'student-girl-short',
  'student-kid-artist',
  'student-robot-doodle',
  'student-astronaut-doodle',
  'teacher-female-glasses',
  'teacher-male-tie',
  'teacher-owl-wise',
  'admin-shield',
];

export const RoleSwitchModal: React.FC<RoleSwitchModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSaveProfile,
}) => {
  if (!isOpen) return null;

  const [role, setRole] = useState<UserRole>(currentUser.role);
  const [name, setName] = useState<string>(currentUser.name);
  const [classRoom, setClassRoom] = useState<string>(currentUser.classRoom || 'ห้อง 1');
  const [studentNo, setStudentNo] = useState<string>(currentUser.studentNo || '12');
  const [avatar, setAvatar] = useState<string>(currentUser.avatar || 'student-boy-glasses');

  const handleSelectRole = (newRole: UserRole) => {
    setRole(newRole);
    if (newRole === 'admin') {
      if (name.includes('สมชาย') || !name) {
        setName('ผู้ดูแลระบบ JoyJourney');
      }
      setAvatar('admin-shield');
    } else if (newRole === 'teacher' && (name.includes('สมชาย') || name.includes('Admin') || name.includes('ผู้ดูแล'))) {
      setName('คุณครูนิภาภรณ์ ใจดี');
      setAvatar('teacher-female-glasses');
    } else if (newRole === 'student' && (name.includes('ครู') || name.includes('Admin') || name.includes('ผู้ดูแล'))) {
      setName('เด็กชายสมชาย สายวิทย์');
      setAvatar('student-boy-glasses');
    }
  };

  const handleSave = () => {
    onSaveProfile({
      ...currentUser,
      role,
      name: name.trim() || (role === 'admin' ? 'ผู้ดูแลระบบ' : role === 'teacher' ? 'คุณครู' : 'นักเรียน'),
      classRoom,
      studentNo,
      avatar,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-6 md:p-8 max-w-xl w-full relative animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-red-50 border border-red-200 rounded-xl text-red-700 mb-3">
            <UserCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            ระบบสลับสถานะและโปรไฟล์ผู้ใช้งาน
          </h2>
          <p className="text-sm font-medium text-slate-500 mt-1">
            เลือกบทบาทเพื่อใช้งานระบบ JoyJourney (นักเรียน, ครู หรือ Admin)
          </p>
        </div>

        {/* Role Toggle Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <button
            type="button"
            onClick={() => handleSelectRole('student')}
            className={`p-3.5 rounded-xl text-left border cursor-pointer transition-all ${
              role === 'student'
                ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 shadow-xs'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              {role === 'student' && (
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <div className="font-bold text-slate-900 text-sm sm:text-base">นักเรียน</div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">
              ส่งการบ้าน • ทำควิซ • สนทนาสด
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole('teacher')}
            className={`p-3.5 rounded-xl text-left border cursor-pointer transition-all ${
              role === 'teacher'
                ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-200 shadow-xs'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              {role === 'teacher' && (
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <div className="font-bold text-slate-900 text-sm sm:text-base">คุณครู</div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">
              ตรวจงาน • เปิดสนทนาสด • ดูสถิติ
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole('admin')}
            className={`p-3.5 rounded-xl text-left border cursor-pointer transition-all ${
              role === 'admin'
                ? 'bg-red-50 border-red-600 ring-2 ring-red-200 shadow-xs'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 rounded-lg bg-red-100 border border-red-200 text-red-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              {role === 'admin' && (
                <span className="w-6 h-6 rounded-full bg-red-700 text-white flex items-center justify-center text-xs">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <div className="font-bold text-slate-900 text-sm sm:text-base">Admin</div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">
              จัดการระบบ • รูปแบบสนทนา • ข้อมูล
            </div>
          </button>
        </div>

        {/* Profile Details Form */}
        <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {role === 'admin' ? 'ชื่อผู้ดูแลระบบ (Admin)' : role === 'teacher' ? 'ชื่อคุณครู' : 'ชื่อ-นามสกุล นักเรียน'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-600 focus:outline-none text-sm font-medium text-slate-900"
              placeholder="กรอกชื่อของคุณ"
            />
          </div>

          {role === 'student' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ห้องเรียน
                </label>
                <input
                  type="text"
                  list="roleswitch-classroom-list"
                  value={classRoom}
                  onChange={(e) => setClassRoom(e.target.value)}
                  placeholder="เช่น ห้อง 1, ห้อง 2, ป.6/1"
                  className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-600 focus:outline-none text-sm font-medium text-slate-900"
                />
                <datalist id="roleswitch-classroom-list">
                  <option value="ห้อง 1" />
                  <option value="ห้อง 2" />
                  <option value="ห้อง 3" />
                  <option value="ห้อง 4" />
                  <option value="ห้อง 5" />
                  <option value="ห้อง 6" />
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  เลขที่
                </label>
                <input
                  type="text"
                  value={studentNo}
                  onChange={(e) => setStudentNo(e.target.value)}
                  className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-600 focus:outline-none text-sm font-medium text-slate-900"
                  placeholder="เช่น 12"
                />
              </div>
            </div>
          )}

          {/* Avatar Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              เลือกสัญลักษณ์ประจำตัว (Avatar)
            </label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setAvatar(item)}
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                    avatar === item
                      ? 'bg-red-50 border-red-700 ring-2 ring-red-200'
                      : 'bg-white border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <AvatarDisplay avatar={item} className="w-7 h-7" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-xl border border-slate-300 text-sm cursor-pointer transition-colors"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 px-4 bg-red-700 hover:bg-red-800 text-white font-semibold rounded-xl text-sm cursor-pointer shadow-sm transition-colors"
          >
            บันทึกและเริ่มใช้งาน
          </button>
        </div>
      </div>
    </div>
  );
};
