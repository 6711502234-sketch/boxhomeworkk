import React, { useState } from 'react';
import {
  UserProfile,
  StickerAchievement,
  QuizLesson,
  Homework,
  StudentRecord,
  AwardedBadgeItem
} from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import {
  Award,
  Lock,
  Sparkles,
  Star,
  CheckCircle2,
  BookOpen,
  Info,
  X,
  TrendingUp,
  CheckCircle,
  FileText,
  GraduationCap,
  Gift,
  PlusCircle,
  Users,
  Search,
  Check,
  Save,
  Table,
  LayoutGrid,
  Edit3,
  Package,
  FlaskConical
} from 'lucide-react';
import { FormalSymbolIcon } from './DoodleIcons';

import { GoogleSheetsIcon } from './GoogleSheetsModal';

interface ScorebookViewProps {
  currentUser: UserProfile;
  stickers: StickerAchievement[];
  quizLessons: QuizLesson[];
  homeworkList: Homework[];
  studentRecords: StudentRecord[];
  onAwardStickerToStudent: (
    studentId: string,
    stickerId: string,
    stickerName: string,
    thaiTitle: string,
    icon: string,
    bonusStars: number,
    note: string
  ) => void;
  onUpdateStudentRecord?: (updatedStudent: StudentRecord) => void;
  onAddStudent?: (student: StudentRecord) => void;
  onOpenGoogleSheets?: () => void;
}

export const ScorebookView: React.FC<ScorebookViewProps> = ({
  currentUser,
  stickers,
  quizLessons,
  homeworkList,
  studentRecords,
  onAwardStickerToStudent,
  onUpdateStudentRecord,
  onAddStudent,
  onOpenGoogleSheets,
}) => {
  const [inspectSticker, setInspectSticker] = useState<StickerAchievement | null>(null);

  // Add Student State
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentClass, setNewStudentClass] = useState(
    currentUser.teachingClasses?.[0] || 'ม.2/1'
  );
  const [newStudentNo, setNewStudentNo] = useState('');

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim() || !onAddStudent) return;
    const cleanNo = newStudentNo.trim() || String(studentRecords.length + 1);
    const cleanClass = newStudentClass.trim() || 'ม.2/1';
    const created: StudentRecord = {
      id: 'std-' + Date.now(),
      teacherId: currentUser.id,
      name: newStudentName.trim(),
      studentIdCode: `STD-${cleanClass.replace(/[^0-9]/g, '') || '201'}${cleanNo.padStart(2, '0')}`,
      classRoom: cleanClass,
      studentNo: cleanNo,
      avatar: 'student-boy-glasses',
      totalStars: 0,
      unlockedStickers: [],
      awardedBadges: [],
      homeworkCount: 0,
      quizScores: {},
    };
    onAddStudent(created);
    setNewStudentName('');
    setNewStudentNo('');
    setIsAddStudentOpen(false);
    triggerStarBurst();
  };

  // Teacher Award Modal State
  const [isAwardModalOpen, setIsAwardModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(studentRecords[0]?.id || 'std-01');
  const [selectedStickerChoice, setSelectedStickerChoice] = useState<string>('first-step');
  const [bonusStarsChoice, setBonusStarsChoice] = useState<number>(50);
  const [teacherAwardNote, setTeacherAwardNote] = useState<string>(
    'ครูขอชื่นชมในความตั้งใจส่งงานตรงเวลาและความคิดสร้างสรรค์ ขอให้รักษามาตรฐานนี้ไว้นะจ๊ะ!'
  );

  // Filters for Teacher
  const [searchStudent, setSearchStudent] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Inline Score Edit State for Teacher: { [studentId]: { stars: number, hwCount: number } }
  const [editingStars, setEditingStars] = useState<Record<string, number>>({});
  const [savedStudentId, setSavedStudentId] = useState<string | null>(null);

  const isTeacher = currentUser.role === 'teacher';

  // Custom Teacher Badges List
  const availableStickersToAward = [
    {
      id: 'first-step',
      name: 'First Step',
      thaiTitle: 'ผู้เริ่มต้นไฟแรง',
      icon: 'star',
      color: 'bg-amber-100 border-amber-500 text-amber-950',
    },
    {
      id: 'super-critic',
      name: 'Super Critic',
      thaiTitle: 'นักประเมินยอดเยี่ยม',
      icon: 'heart',
      color: 'bg-pink-100 border-rose-500 text-rose-950',
    },
    {
      id: 'ev-master',
      name: 'EV Master',
      thaiTitle: 'เซียนรถยนต์ไฟฟ้า EV',
      icon: 'zap',
      color: 'bg-emerald-100 border-emerald-500 text-emerald-950',
    },
    {
      id: 'quiz-champion',
      name: 'Quiz Champion',
      thaiTitle: 'ยอดนักคิดคะแนนเต็ม',
      icon: 'target',
      color: 'bg-sky-100 border-blue-500 text-sky-950',
    },
    {
      id: 'century-star',
      name: 'Century Star',
      thaiTitle: 'ดาวรุ่งพุ่งแรง 100+',
      icon: 'award',
      color: 'bg-purple-100 border-purple-500 text-purple-950',
    },
    {
      id: 'homework-legend',
      name: 'Homework Legend',
      thaiTitle: 'แชมป์ JoyJourney',
      icon: 'crown',
      color: 'bg-orange-100 border-orange-500 text-orange-950',
    },
    {
      id: 'punctual-champ',
      name: 'Punctual Champion',
      thaiTitle: 'เหรียญส่งงานตรงเวลา',
      icon: 'clock',
      color: 'bg-teal-100 border-teal-500 text-teal-950',
    },
    {
      id: 'creative-spark',
      name: 'Creative Spark',
      thaiTitle: 'นักคิดสร้างสรรค์ดีเด่น',
      icon: 'palette',
      color: 'bg-violet-100 border-violet-500 text-violet-950',
    },
    {
      id: 'team-helper',
      name: 'Classroom Hero',
      thaiTitle: 'จิตอาสาช่วยเพื่อนร่วมชั้น',
      icon: 'handshake',
      color: 'bg-blue-100 border-blue-500 text-blue-950',
    },
  ];

  const handleOpenAwardForStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setIsAwardModalOpen(true);
  };

  const handleConfirmAward = () => {
    const sticker = availableStickersToAward.find((s) => s.id === selectedStickerChoice);
    if (!sticker || !selectedStudentId) return;

    onAwardStickerToStudent(
      selectedStudentId,
      sticker.id,
      sticker.name,
      sticker.thaiTitle,
      sticker.icon,
      bonusStarsChoice,
      teacherAwardNote.trim() || 'คุณครูมอบสติกเกอร์เกียรติยศให้เพื่อเป็นกำลังใจ'
    );

    triggerFestiveConfetti();
    setIsAwardModalOpen(false);
  };

  const handleSaveStudentScore = (student: StudentRecord) => {
    const newStarVal = editingStars[student.id] !== undefined ? editingStars[student.id] : student.totalStars;
    if (onUpdateStudentRecord) {
      onUpdateStudentRecord({
        ...student,
        totalStars: Number(newStarVal),
      });
    }
    setSavedStudentId(student.id);
    setTimeout(() => setSavedStudentId(null), 2500);
    triggerStarBurst();
  };

  // Compute Rank based on stars for student
  const getRankInfo = (stars: number) => {
    if (stars >= 250) {
      return { level: 5, title: 'แชมป์เปี้ยน JoyJourney (Level MAX)', nextGoal: 300 };
    }
    if (stars >= 180) {
      return { level: 4, title: 'ยอดนักเรียนดีเด่น (Level 4)', nextGoal: 250 };
    }
    if (stars >= 100) {
      return { level: 3, title: 'อัจฉริยะนักประดิษฐ์ (Level 3)', nextGoal: 180 };
    }
    if (stars >= 50) {
      return { level: 2, title: 'นักสืบการบ้านไฟแรง (Level 2)', nextGoal: 100 };
    }
    return { level: 1, title: 'ก้าวแรกนักเรียนคนเก่ง (Level 1)', nextGoal: 50 };
  };

  const rank = getRankInfo(currentUser.totalStars);
  const progressPercent = Math.min(100, Math.round((currentUser.totalStars / rank.nextGoal) * 100));
  const unlockedCount = stickers.filter((s) => s.isUnlocked).length;

  const availableClasses = Array.from(
    new Set(studentRecords.map((s) => s.classRoom).filter(Boolean))
  ).sort();

  const filteredStudents = studentRecords.filter((std) => {
    const matchSearch =
      std.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
      std.studentNo.includes(searchStudent) ||
      std.studentIdCode.toLowerCase().includes(searchStudent.toLowerCase());
    const matchClass = classFilter === 'all' || std.classRoom === classFilter || std.classRoom.includes(classFilter);
    return matchSearch && matchClass;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm relative overflow-hidden">
        {isTeacher ? (
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                    3. สมุดคะแนน (สามารถให้สติกเกอร์กับนักเรียนได้)
                  </h2>
                  <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                    ครูผู้สอน
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-500 mt-1">
                  ตรวจสอบและกรอกคะแนนนักเรียนรายบุคคล พร้อมมอบสติกเกอร์เกียรติยศและดาวพิเศษ
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onOpenGoogleSheets && (
                <button
                  type="button"
                  onClick={onOpenGoogleSheets}
                  className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-sm rounded-xl flex items-center gap-2 cursor-pointer transition-colors shrink-0"
                  title="ซิงค์และส่งออกสมุดคะแนนไปยัง Google Sheets"
                >
                  <GoogleSheetsIcon className="w-4 h-4" />
                  <span>Google Sheets</span>
                </button>
              )}
              {onAddStudent && (
                <button
                  type="button"
                  onClick={() => setIsAddStudentOpen((v) => !v)}
                  className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-sm rounded-xl flex items-center gap-2 cursor-pointer transition-colors shrink-0"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>เพิ่มนักเรียน</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedStudentId(studentRecords[0]?.id || 'std-01');
                  setIsAwardModalOpen(true);
                }}
                className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl flex items-center gap-2 cursor-pointer shadow-sm transition-colors shrink-0"
              >
                <Gift className="w-4 h-4" />
                <span>มอบสติกเกอร์ให้นักเรียน</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Stars Display Box */}
            <div className="md:col-span-5 bg-slate-50 border border-slate-200 p-6 rounded-xl text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-2">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>สมุดบันทึกคะแนน &amp; ดาวสะสม</span>
              </div>

              <div className="text-4xl md:text-5xl font-extrabold text-red-700 tracking-tight my-1">
                {currentUser.totalStars} <span className="text-xl font-medium text-slate-500">ดวง</span>
              </div>

              <p className="text-xs font-medium text-slate-500 mt-1">
                {currentUser.name} ({currentUser.classRoom})
              </p>
            </div>

            {/* Level Progress */}
            <div className="md:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-500">
                    ระดับเกียรติยศประจำตัว
                  </span>
                  <h3 className="text-lg md:text-xl font-bold text-slate-900">{rank.title}</h3>
                </div>
                <span className="text-xs font-semibold bg-red-50 text-red-700 px-3 py-1 rounded-md border border-red-200">
                  สติกเกอร์ {unlockedCount}/6 ชิ้น
                </span>
              </div>

              {/* Progress bar */}
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
                  <span>ความคืบหน้าระดับถัดไป</span>
                  <span>
                    {currentUser.totalStars} / {rank.nextGoal} ดวง ({progressPercent}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TEACHER VIEW: STUDENT ROSTER & STICKER AWARDS WITH EDITABLE SCORE FIELDS */}
      {isTeacher ? (
        <div className="space-y-4">
          {isAddStudentOpen && (
            <form
              onSubmit={handleAddStudentSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3"
            >
              <div className="text-sm font-bold text-slate-900">เพิ่มรายชื่อนักเรียนใหม่ในระบบ</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="ชื่อ-นามสกุลนักเรียน *"
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-red-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={newStudentClass}
                  onChange={(e) => setNewStudentClass(e.target.value)}
                  placeholder="ชั้นเรียน เช่น ม.2/1 *"
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-red-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={newStudentNo}
                  onChange={(e) => setNewStudentNo(e.target.value)}
                  placeholder="เลขที่ เช่น 1 *"
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-red-600 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddStudentOpen(false)}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-xl cursor-pointer shadow-xs"
                >
                  บันทึกข้อมูลนักเรียน
                </button>
              </div>
            </form>
          )}

          {/* Filter & View Mode Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="ค้นหาชื่อ, รหัสนักเรียน หรือเลขที่..."
                className="w-full bg-white pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:border-red-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold overflow-x-auto">
                <span className="px-2 text-slate-500">ห้อง:</span>
                <button
                  type="button"
                  onClick={() => setClassFilter('all')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    classFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ทุกห้อง
                </button>
                {availableClasses.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassFilter(cls)}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      classFilter === cls ? 'bg-red-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>

              {/* View mode toggle */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                    viewMode === 'cards' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="มุมมองการ์ด"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>การ์ด</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                    viewMode === 'table' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="ตารางกรอกคะแนน"
                >
                  <Table className="w-3.5 h-3.5" />
                  <span>ตารางกรอกคะแนน</span>
                </button>
              </div>
            </div>
          </div>

          {/* VIEW MODE: TABLE (SPREADSHEET SCORE ENTRY) */}
          {filteredStudents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
              <p className="font-bold text-slate-800 text-base">ยังไม่มีข้อมูลนักเรียนในระบบ</p>
              <p className="text-xs text-slate-500 mt-1">
                คุณครูสามารถคลิกปุ่ม "เพิ่มนักเรียน" ด้านบนเพื่อเพิ่มข้อมูลนักเรียนเข้าสู่ระบบเองได้ทันที
              </p>
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 font-semibold text-xs bg-slate-50">
                    <th className="p-3">เลขที่ / รหัส</th>
                    <th className="p-3">ชื่อ-นามสกุล</th>
                    <th className="p-3">ห้อง</th>
                    <th className="p-3 text-center">การบ้านที่ส่ง</th>
                    <th className="p-3 text-center">สติกเกอร์ที่ได้</th>
                    <th className="p-3 text-center">ช่องกรอกคะแนน (คะแนนสะสม)</th>
                    <th className="p-3 text-right">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredStudents.map((student) => {
                    const currentStarsVal =
                      editingStars[student.id] !== undefined
                        ? editingStars[student.id]
                        : student.totalStars;
                    const isSaved = savedStudentId === student.id;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 font-medium">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-slate-800 font-semibold tabular-nums">
                            {student.studentNo}
                          </span>{' '}
                          <span className="text-slate-400 ml-1">{student.studentIdCode}</span>
                        </td>
                        <td className="p-3 font-semibold text-slate-900 flex items-center gap-2">
                          <AvatarDisplay avatar={student.avatar} className="w-8 h-8" />
                          <span>{student.name}</span>
                        </td>
                        <td className="p-3 font-medium">{student.classRoom}</td>
                        <td className="p-3 text-center font-semibold text-slate-700 tabular-nums">
                          {student.homeworkCount} งาน
                        </td>
                        <td className="p-3 text-center font-semibold text-slate-700 tabular-nums">
                          {student.unlockedStickers.length + (student.awardedBadges?.length || 0)} เหรียญ
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              max="999"
                              value={currentStarsVal}
                              onChange={(e) =>
                                setEditingStars((prev) => ({
                                  ...prev,
                                  [student.id]: Number(e.target.value),
                                }))
                              }
                              className="w-20 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-xs text-slate-900 focus:border-red-600 focus:outline-none tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveStudentScore(student)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] rounded-lg cursor-pointer flex items-center gap-1 transition-colors"
                            >
                              <Save className="w-3 h-3" />
                              <span>บันทึก</span>
                            </button>
                            {isSaved && (
                              <span className="text-xs font-bold text-emerald-700 inline-flex items-center">
                                <Check className="w-4 h-4" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenAwardForStudent(student.id)}
                            className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs rounded-lg border border-red-200 cursor-pointer inline-flex items-center gap-1 transition-colors"
                          >
                            <Gift className="w-3.5 h-3.5" /> ให้สติกเกอร์
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* VIEW MODE: CARDS WITH SCORE INPUTS */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredStudents.map((student) => {
                const stdRank = getRankInfo(student.totalStars);
                const currentStarsVal =
                  editingStars[student.id] !== undefined
                    ? editingStars[student.id]
                    : student.totalStars;
                const isSaved = savedStudentId === student.id;

                return (
                  <div
                    key={student.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 hover:border-slate-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <AvatarDisplay avatar={student.avatar} className="w-11 h-11" />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-bold text-slate-900">{student.name}</h4>
                              <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 tabular-nums">
                                เลขที่ {student.studentNo}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500">
                              {student.classRoom} · {student.studentIdCode}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-base font-bold text-red-700 tabular-nums inline-flex items-center justify-end gap-1">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            <span>{student.totalStars}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 block">คะแนนสะสม</span>
                        </div>
                      </div>

                      {/* Stats & Rank */}
                      <div className="grid grid-cols-3 gap-2 my-3 text-center text-xs">
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <div className="text-slate-500 text-[11px]">ระดับเกียรติยศ</div>
                          <div className="font-bold text-slate-900 text-xs truncate mt-0.5">
                            {stdRank.title}
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <div className="text-slate-500 text-[11px]">ส่งการบ้าน</div>
                          <div className="font-bold text-slate-900 text-xs mt-0.5 tabular-nums">{student.homeworkCount} ชิ้น</div>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <div className="text-slate-500 text-[11px]">สติกเกอร์ที่ได้</div>
                          <div className="font-bold text-slate-900 text-xs mt-0.5 tabular-nums">
                            {student.unlockedStickers.length + (student.awardedBadges?.length || 0)} ชิ้น
                          </div>
                        </div>
                      </div>

                      {/* Score Input Box for Student */}
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 my-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-700">
                            คะแนนสะสม:
                          </span>
                          <input
                            type="number"
                            min="0"
                            max="999"
                            value={currentStarsVal}
                            onChange={(e) =>
                              setEditingStars((prev) => ({
                                ...prev,
                                [student.id]: Number(e.target.value),
                              }))
                            }
                            className="w-20 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-xs text-slate-900 focus:border-red-600 focus:outline-none tabular-nums"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSaveStudentScore(student)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg cursor-pointer flex items-center gap-1 transition-colors"
                        >
                          <Save className="w-3 h-3" />
                          <span>{isSaved ? 'บันทึกแล้ว' : 'บันทึก'}</span>
                        </button>
                      </div>

                      {/* Awarded Badges list */}
                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                          <span>สติกเกอร์และเหรียญรางวัลของนักเรียน:</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 min-h-[28px] items-center">
                          {student.unlockedStickers.map((stkId) => {
                            const stk = availableStickersToAward.find((s) => s.id === stkId);
                            if (!stk) return null;
                            return (
                              <span
                                key={stkId}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 flex items-center gap-1"
                              >
                                <FormalSymbolIcon symbol={stk.icon} className="w-3.5 h-3.5 text-slate-700" />
                                <span>{stk.thaiTitle}</span>
                              </span>
                            );
                          })}

                          {student.awardedBadges?.map((badge) => (
                            <span
                              key={badge.id}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-red-50 border-red-200 text-red-800 flex items-center gap-1"
                            >
                              <FormalSymbolIcon symbol={badge.icon} className="w-3.5 h-3.5 text-red-700" />
                              <span>{badge.thaiTitle} (+{badge.starsAdded})</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Give Sticker Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenAwardForStudent(student.id)}
                      className="w-full py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                    >
                      <Gift className="w-4 h-4" />
                      <span>มอบสติกเกอร์ &amp; คะแนนให้นักเรียนคนนี้</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* STUDENT VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Quiz Exam Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                  <FlaskConical className="w-5 h-5 text-red-700" />
                </div>
                <h3 className="text-base md:text-lg font-bold text-slate-900">คะแนนแบบทดสอบรายบทเรียน</h3>
              </div>
              <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                10 ข้อ/บท
              </span>
            </div>

            <div className="space-y-2.5">
              {quizLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      <FormalSymbolIcon symbol={lesson.icon || 'flask'} className="w-5 h-5 text-red-700" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-tight">{lesson.title}</h4>
                      <span className="text-xs text-slate-500">
                        {lesson.lastAttemptAt ? `ทำล่าสุดเมื่อ: ${lesson.lastAttemptAt}` : 'ยังไม่ได้เริ่มทำ'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-sm text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200 tabular-nums">
                      {lesson.bestScore !== undefined ? `${lesson.bestScore} / 10` : '- / 10'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Homework Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5 text-red-700" />
                </div>
                <h3 className="text-base md:text-lg font-bold text-slate-900">สถานะการส่งชิ้นงาน &amp; การบ้าน</h3>
              </div>
              <span className="text-xs font-semibold bg-red-50 text-red-700 px-2.5 py-1 rounded-md border border-red-200">
                +50 คะแนน/ชิ้น
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center mb-3">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-2xl font-bold text-slate-900 tabular-nums">{homeworkList.length}</div>
                <div className="text-xs font-medium text-slate-600 mt-1">ส่งชิ้นงานทั้งหมด</div>
              </div>
              <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200">
                <div className="text-2xl font-bold text-emerald-700 tabular-nums">
                  {homeworkList.filter((h) => h.status === 'reviewed').length}
                </div>
                <div className="text-xs font-medium text-emerald-800 mt-1">ครูตรวจเรียบร้อย</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6 Official Stickers Showcase */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h3 className="text-base md:text-lg font-bold text-slate-900">
                ทำเนียบ 6 สติกเกอร์เกียรติยศ (Achievement Badges)
              </h3>
              <p className="text-xs text-slate-500">
                สติกเกอร์เกียรติประวัติแห่งความพยายามและการส่งงานของนักเรียน
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {stickers.map((sticker) => {
            return (
              <div
                key={sticker.id}
                onClick={() => {
                  setInspectSticker(sticker);
                  if (sticker.isUnlocked) triggerStarBurst();
                }}
                className={`p-4 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between relative ${
                  sticker.isUnlocked
                    ? 'bg-white border-slate-200 hover:border-red-300 hover:shadow-sm'
                    : 'bg-slate-50 border-dashed border-slate-300 opacity-70 hover:opacity-90'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-2.5">
                  {sticker.isUnlocked ? (
                    <FormalSymbolIcon symbol={sticker.icon} className="w-6 h-6 text-slate-800" />
                  ) : (
                    <Lock className="w-5 h-5 text-slate-400" />
                  )}
                </div>

                <div>
                  <h4 className="text-xs md:text-sm font-bold text-slate-900 line-clamp-1">
                    {sticker.thaiTitle}
                  </h4>
                  <span className="text-[11px] text-slate-500">{sticker.name}</span>
                </div>

                <div className="mt-2.5 w-full pt-2 border-t border-slate-100">
                  {sticker.isUnlocked ? (
                    <span className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> ปลดล็อกแล้ว
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500 flex items-center justify-center gap-1">
                      <Lock className="w-3 h-3" /> ยังล็อกอยู่
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TEACHER AWARD MODAL */}
      {isAwardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg w-full shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5 text-red-700" />
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-bold text-slate-900">
                    มอบสติกเกอร์เกียรติยศ &amp; คะแนนให้นักเรียน
                  </h3>
                  <span className="text-xs text-slate-500">
                    เลือกสติกเกอร์และเพิ่มคะแนนสะสมเพื่อเสริมแรงบวก
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAwardModalOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            {/* Select Student */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">นักเรียนที่จะมอบให้:</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full bg-white p-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-red-600 focus:outline-none"
              >
                {studentRecords.map((std) => (
                  <option key={std.id} value={std.id}>
                    เลขที่ {std.studentNo} {std.name} ({std.classRoom}) - คะแนนปัจจุบัน: {std.totalStars}
                  </option>
                ))}
              </select>
            </div>

            {/* Choose Sticker */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                เลือกสติกเกอร์เกียรติยศที่จะมอบ:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availableStickersToAward.map((stk) => (
                  <div
                    key={stk.id}
                    onClick={() => setSelectedStickerChoice(stk.id)}
                    className={`p-2.5 rounded-xl border cursor-pointer text-center transition-all flex flex-col items-center justify-center ${
                      selectedStickerChoice === stk.id
                        ? 'bg-red-50 border-red-600 text-red-900 font-semibold shadow-2xs'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700 font-medium'
                    }`}
                  >
                    <div className="mb-1.5 w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                      <FormalSymbolIcon symbol={stk.icon} className="w-4 h-4 text-red-700" />
                    </div>
                    <span className="text-[11px] leading-tight">{stk.thaiTitle}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bonus Stars */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                มอบคะแนนสะสมพิเศษ:
              </label>
              <div className="flex items-center gap-2">
                {[20, 50, 100].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setBonusStarsChoice(star)}
                    className={`flex-1 py-2 rounded-xl border font-semibold text-xs cursor-pointer transition-colors ${
                      bonusStarsChoice === star
                        ? 'bg-red-700 border-red-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +{star} คะแนน
                  </button>
                ))}
              </div>
            </div>

            {/* Award Note */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ข้อความชื่นชมและคำแนะนำจากครู:
              </label>
              <textarea
                rows={2}
                value={teacherAwardNote}
                onChange={(e) => setTeacherAwardNote(e.target.value)}
                placeholder="พิมพ์ข้อความชื่นชม..."
                className="w-full bg-white p-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-red-600 focus:outline-none"
              />
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsAwardModalOpen(false)}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmAward}
                className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs md:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>ยืนยันมอบรางวัล</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT STICKER MODAL */}
      {inspectSticker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-xl space-y-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
              <FormalSymbolIcon symbol={inspectSticker.icon} className="w-8 h-8 text-red-700" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{inspectSticker.thaiTitle}</h3>
              <span className="text-xs text-slate-500">{inspectSticker.name}</span>
            </div>

            <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
              {inspectSticker.description}
            </p>

            <div className="text-xs text-slate-600 space-y-1">
              <div>เงื่อนไข: {inspectSticker.condition}</div>
              {inspectSticker.isUnlocked && inspectSticker.unlockedAt && (
                <div className="text-emerald-700 font-semibold">
                  ปลดล็อกเมื่อ: {inspectSticker.unlockedAt}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInspectSticker(null)}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
