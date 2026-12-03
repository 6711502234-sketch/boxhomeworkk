import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import {
  STUDENT_DOODLE_AVATARS,
  TEACHER_DOODLE_AVATARS,
} from './DoodleAvatars';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { ModernSelect } from './ModernControls';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import {
  Camera,
  Upload,
  Trash2,
  X,
  Sparkles,
  User,
  Save,
  Phone,
  Building2,
  Hash,
  Layers,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';

interface ProfilePictureModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onDeleteAccount?: (userId: string) => void;
}

const parseGradeAndRoom = (user: UserProfile): { grade: string; room: string } => {
  if (user.gradeLevel || user.room) {
    return {
      grade: user.gradeLevel || '',
      room: user.room || '',
    };
  }
  const raw = (user.classRoom || '').trim();
  if (!raw || raw === 'ทุกห้อง' || raw === 'ส่วนกลาง (Admin)') {
    return { grade: '', room: '' };
  }
  if (raw.includes('/')) {
    const [g, ...rest] = raw.split('/');
    return { grade: g.trim(), room: rest.join('/').trim() };
  }
  if (raw.startsWith('ห้อง')) {
    return { grade: '', room: raw.replace(/^ห้อง\s*/, '').trim() };
  }
  return { grade: raw, room: '' };
};

const buildClassRoom = (grade: string, room: string, fallback: string): string => {
  const g = grade.trim();
  const r = room.trim();
  if (g && r) {
    if (r.includes('/') || r.startsWith(g)) return r;
    if (r.startsWith('ห้อง')) return `${g} ${r}`;
    return `${g}/${r}`;
  }
  if (r) return r.startsWith('ห้อง') ? r : `ห้อง ${r}`;
  if (g) return g;
  return fallback;
};

export const ProfilePictureModal: React.FC<ProfilePictureModalProps> = ({
  isOpen,
  onClose,
  user,
  onUpdateUser,
  onDeleteAccount,
}) => {
  const [selectedAvatar, setSelectedAvatar] = useState<string>(user.avatar || 'student-boy-glasses');
  const [displayName, setDisplayName] = useState<string>(user.name || '');
  const [studentNo, setStudentNo] = useState<string>(user.studentNo || '');
  const [gradeLevel, setGradeLevel] = useState<string>('');
  const [room, setRoom] = useState<string>('');
  const [phone, setPhone] = useState<string>(user.phone || '');
  const [schoolName, setSchoolName] = useState<string>(user.schoolName || '');
  const [subjectDepartment, setSubjectDepartment] = useState<string>(user.subjectDepartment || '');
  const [selectedRole, setSelectedRole] = useState<UserRole>(user.role);
  const [activeTab, setActiveTab] = useState<'upload' | 'doodle'>('upload');
  const [uploadError, setUploadError] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const parsed = parseGradeAndRoom(user);
      setSelectedAvatar(user.avatar || 'student-boy-glasses');
      setDisplayName(user.name || '');
      setStudentNo(user.studentNo || '');
      setGradeLevel(parsed.grade);
      setRoom(parsed.room);
      setPhone(user.phone || '');
      setSchoolName(user.schoolName || '');
      setSubjectDepartment(user.subjectDepartment || '');
      setSelectedRole(user.role);
      setUploadError('');
      setFormError('');
      setConfirmDeleteOpen(false);
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const isCustomImage =
    selectedAvatar.startsWith('data:image/') ||
    selectedAvatar.startsWith('http://') ||
    selectedAvatar.startsWith('https://') ||
    selectedAvatar.startsWith('blob:');

  const handleFileProcess = (file: File) => {
    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง (PNG, JPG, JPEG, WebP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('ขนาดไฟล์ใหญ่เกิน 5MB กรุณาเลือกรูปภาพที่มีขนาดเล็กลง');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (!result) return;

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 240;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setSelectedAvatar(result);
          return;
        }

        const minDim = Math.min(img.width, img.height);
        const startX = (img.width - minDim) / 2;
        const startY = (img.height - minDim) / 2;

        ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, size, size);
        const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setSelectedAvatar(optimizedDataUrl);
        triggerStarBurst();
      };
      img.onerror = () => {
        setUploadError('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้ กรุณาลองใหม่อีกครั้ง');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleDeleteAvatar = () => {
    const defaultAvatar =
      user.role === 'teacher' ? 'teacher-female-glasses' : 'student-boy-glasses';
    setSelectedAvatar(defaultAvatar);
    triggerStarBurst();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = displayName.trim();
    if (!cleanName) {
      setFormError('กรุณากรอกชื่อ-นามสกุล');
      return;
    }

    const fallbackClass = selectedRole === 'admin' ? 'ส่วนกลาง (Admin)' : selectedRole === 'teacher' ? 'ทุกห้อง' : 'ห้อง 1';
    const nextClassRoom = buildClassRoom(gradeLevel, room, fallbackClass);

    const updated: UserProfile = {
      ...user,
      role: selectedRole,
      avatar: selectedAvatar,
      name: cleanName,
      studentNo: studentNo.trim() || (selectedRole === 'teacher' ? '-' : selectedRole === 'admin' ? 'Admin' : ''),
      gradeLevel: gradeLevel.trim(),
      room: room.trim(),
      classRoom: nextClassRoom,
      phone: phone.trim(),
      schoolName: schoolName.trim(),
      subjectDepartment: subjectDepartment.trim(),
      onboardingCompleted: true,
    };

    onUpdateUser(updated);
    triggerFestiveConfetti();
    onClose();
  };

  const avatarChoices =
    user.role === 'teacher' ? TEACHER_DOODLE_AVATARS : STUDENT_DOODLE_AVATARS;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
        <div className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xl max-h-[92vh] overflow-y-auto">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 cursor-pointer transition-colors"
            title="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Header */}
          <div className="flex items-center gap-3 mb-5 pb-3.5 border-b border-slate-200">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                ข้อมูลส่วนตัวผู้ใช้งาน
              </h2>
              <p className="text-xs font-medium text-slate-500">
                สามารถเพิ่ม แก้ไข หรือลบข้อมูลส่วนตัว รูปภาพ และบัญชีผู้ใช้งานได้
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            {/* Avatar Section */}
            <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileInputChange}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`relative group cursor-pointer transition-transform ${
                  isDragging ? 'scale-105' : 'hover:scale-[1.02]'
                }`}
                title="คลิกเพื่อเปลี่ยนรูปภาพ Profile"
              >
                <div
                  className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 ${
                    isDragging ? 'border-red-600 bg-red-50' : 'border-slate-300 bg-white'
                  } overflow-hidden shadow-sm flex items-center justify-center transition-colors`}
                >
                  <AvatarDisplay
                    avatar={selectedAvatar}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="absolute inset-0 rounded-full bg-slate-900/50 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white font-semibold text-xs transition-opacity pointer-events-none gap-1">
                  <Camera className="w-5 h-5" />
                  <span>เปลี่ยนรูปภาพ</span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-red-700 hover:bg-red-800 border-2 border-white flex items-center justify-center text-white shadow-sm cursor-pointer transition-colors"
                  title="เลือกรูปภาพใหม่"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {uploadError && (
                <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
                  {uploadError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>อัปโหลดรูปภาพ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'doodle' ? 'upload' : 'doodle')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'doodle'
                      ? 'bg-red-50 border-red-300 text-red-700'
                      : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{activeTab === 'doodle' ? 'ซ่อนสัญลักษณ์' : 'เลือกสัญลักษณ์'}</span>
                </button>

                {isCustomImage && (
                  <button
                    type="button"
                    onClick={handleDeleteAvatar}
                    className="px-3 py-2 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบรูปภาพ</span>
                  </button>
                )}
              </div>

              {activeTab === 'doodle' && (
                <div className="w-full mt-4 pt-4 border-t border-slate-200 text-left">
                  <span className="text-xs font-semibold text-slate-700 block mb-2">
                    คลิกเพื่อเลือกสัญลักษณ์ประจำตัว:
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto p-2 bg-white rounded-xl border border-slate-200">
                    {avatarChoices.map((item) => {
                      const isSelected = selectedAvatar === item.id;
                      const IconComp = item.component;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedAvatar(item.id);
                            triggerStarBurst();
                          }}
                          className={`p-2 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-red-50 border-red-700 ring-1 ring-red-700'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                          title={item.name}
                        >
                          <IconComp className="w-8 h-8" />
                          <span className="text-[10px] font-medium text-slate-700 mt-1 truncate max-w-full">
                            {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {formError}
              </div>
            )}

            {/* Personal Details Form */}
            <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-red-700" />
                  <span>รายละเอียดข้อมูลส่วนตัว</span>
                </span>
                {user.googleEmail && (
                  <span className="text-[11px] text-slate-500 truncate max-w-[220px]">
                    {user.googleEmail}
                  </span>
                )}
              </div>

              {/* ชื่อ-นามสกุล */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่อ-นามสกุล <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="กรอกชื่อ-นามสกุล"
                  className="w-full bg-white px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                />
              </div>

              {/* เลขที่ / ชั้น / ห้อง */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
                      <Hash className="w-3 h-3 text-slate-400" />
                      <span>เลขที่</span>
                    </label>
                    {studentNo && (
                      <button
                        type="button"
                        onClick={() => setStudentNo('')}
                        className="text-[10px] font-semibold text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        ลบค่า
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={studentNo}
                    onChange={(e) => setStudentNo(e.target.value)}
                    placeholder="เช่น 12"
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-700 focus:outline-none text-xs sm:text-sm font-medium text-slate-900 tabular-nums"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
                      <Layers className="w-3 h-3 text-slate-400" />
                      <span>ชั้น</span>
                    </label>
                    {gradeLevel && (
                      <button
                        type="button"
                        onClick={() => setGradeLevel('')}
                        className="text-[10px] font-semibold text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        ลบค่า
                      </button>
                    )}
                  </div>
                  <ModernSelect
                    value={gradeLevel}
                    onChange={setGradeLevel}
                    allowCustom
                    searchable
                    placeholder="เลือกชั้น เช่น ม.2"
                    customPlaceholder="ค้นหาหรือพิมพ์ชั้นเรียน..."
                    options={['ป.4', 'ป.5', 'ป.6', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'].map(
                      (g) => ({ value: g, label: g })
                    )}
                    ariaLabel="เลือกชั้นเรียน"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">ห้อง</label>
                    {room && (
                      <button
                        type="button"
                        onClick={() => setRoom('')}
                        className="text-[10px] font-semibold text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        ลบค่า
                      </button>
                    )}
                  </div>
                  <ModernSelect
                    value={room}
                    onChange={setRoom}
                    allowCustom
                    searchable
                    placeholder="เลือกห้อง เช่น 1"
                    customPlaceholder="ค้นหาหรือพิมพ์เลขห้อง..."
                    options={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((r) => ({
                      value: r,
                      label: `ห้อง ${r}`,
                    }))}
                    ariaLabel="เลือกห้องเรียน"
                  />
                </div>
              </div>

              {/* เบอร์โทร / โรงเรียน */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>เบอร์โทร</span>
                    </label>
                    {phone && (
                      <button
                        type="button"
                        onClick={() => setPhone('')}
                        className="text-[10px] font-semibold text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        ลบค่า
                      </button>
                    )}
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="เช่น 08X-XXX-XXXX"
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-700 focus:outline-none text-xs sm:text-sm font-medium text-slate-900 tabular-nums"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      <span>โรงเรียน</span>
                    </label>
                    {schoolName && (
                      <button
                        type="button"
                        onClick={() => setSchoolName('')}
                        className="text-[10px] font-semibold text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        ลบค่า
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="ระบุชื่อโรงเรียน / หน่วยงาน"
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-700 focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                  />
                </div>
              </div>

              {selectedRole === 'teacher' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      กลุ่มสาระ / รายวิชาที่สอน
                    </label>
                    {subjectDepartment && (
                      <button
                        type="button"
                        onClick={() => setSubjectDepartment('')}
                        className="text-[10px] font-semibold text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        ลบค่า
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={subjectDepartment}
                    onChange={(e) => setSubjectDepartment(e.target.value)}
                    placeholder="เช่น วิทยาศาสตร์และเทคโนโลยี"
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 focus:border-red-700 focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                  />
                </div>
              )}

              {/* Temporary Role Switcher (Open Admin Access for testing) */}
              <div className="pt-3 border-t border-slate-200">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-red-700" />
                  <span>สลับบทบาทผู้ใช้งาน (เปิดให้เข้าแอดมินได้ทุกบัญชีชั่วคราว)</span>
                </label>
                <ModernSelect
                  value={selectedRole}
                  onChange={(val) => setSelectedRole(val as UserRole)}
                  searchable={false}
                  options={[
                    { value: 'student', label: 'นักเรียน', description: 'ส่งงาน ดูปฏิทิน และตรวจคะแนนเก็บ' },
                    { value: 'teacher', label: 'คุณครู', description: 'สั่งงาน กรอกคะแนน และประเมินผู้เรียน' },
                    { value: 'admin', label: 'แอดมิน (Admin)', description: 'จัดการระบบและสิทธิ์ผู้ใช้ทั้งหมด' },
                  ]}
                  ariaLabel="สลับบทบาทผู้ใช้งาน"
                />
              </div>
            </div>

            {/* Danger Zone: Delete Account / Profile */}
            {onDeleteAccount && (
              <div className="p-4 rounded-2xl border border-red-200 bg-red-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-red-900">ลบข้อมูลบัญชีผู้ใช้งาน</div>
                    <p className="text-[11px] text-red-700 mt-0.5">
                      ลบโปรไฟล์และออกจากระบบ เพื่อลงทะเบียนเลือกบทบาทและกรอกข้อมูลใหม่ตั้งแต่ต้น
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-red-700 text-red-700 hover:text-white border border-red-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบบัญชีของฉัน</span>
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold cursor-pointer transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกข้อมูล</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={confirmDeleteOpen}
        title="ยืนยันการลบข้อมูลบัญชีผู้ใช้"
        itemType="บัญชีผู้ใช้"
        itemName={`${user.name}${user.googleEmail ? ` (${user.googleEmail})` : ''}`}
        description="ข้อมูลโปรไฟล์ทั้งหมดของคุณจะถูกลบออกจากระบบและกลับไปยังหน้าเข้าสู่ระบบทันที"
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onClose();
          onDeleteAccount?.(user.id);
        }}
        onClose={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
};
