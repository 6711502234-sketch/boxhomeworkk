import React, { useState, useMemo } from 'react';
import { QuizLesson, UserProfile, StudentExamScore } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { QuizEditorModal } from './QuizEditorModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { GoogleSheetsModal } from './GoogleSheetsModal';
import { sendScoreToGoogleSheets } from '../utils/googleSheets';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import { isClassMatching } from '../utils/classMatching';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Award,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  ArrowRight,
  Zap,
  Check,
  Search,
  Users,
  GraduationCap,
  Eye,
  TrendingUp,
  FileCheck,
  Plus,
  Edit3,
  Trash2,
  Layers,
  Calendar,
  Clock,
  ListOrdered,
  FileSpreadsheet,
  BarChart3,
  FlaskConical,
  Star,
  Crown,
  X
} from 'lucide-react';
import { FormalSymbolIcon } from './DoodleIcons';

interface QuizViewProps {
  currentUser: UserProfile;
  lessons: QuizLesson[];
  examScores: StudentExamScore[];
  onCreateLesson?: (lesson: QuizLesson) => void;
  onUpdateLesson?: (lesson: QuizLesson) => void;
  onDeleteLesson?: (lessonId: string) => void;
  onFinishQuiz: (lessonId: string, score: number, earnedStars: number) => void;
  onAwardStars: (amount: number, reason: string) => void;
}

export const QuizView: React.FC<QuizViewProps> = ({
  currentUser,
  lessons,
  examScores,
  onCreateLesson,
  onUpdateLesson,
  onDeleteLesson,
  onFinishQuiz,
  onAwardStars,
}) => {
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [filterReview, setFilterReview] = useState<'all' | 'correct' | 'wrong'>('all');

  // Teacher specific state
  const [teacherTab, setTeacherTab] = useState<'quizzes' | 'scores'>('quizzes');
  const [selectedLessonFilter, setSelectedLessonFilter] = useState<string>('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [searchStudent, setSearchStudent] = useState<string>('');
  const [inspectingQuestionLesson, setInspectingQuestionLesson] = useState<QuizLesson | null>(null);

  // Modal State for Create/Edit Quiz
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<QuizLesson | null>(null);
  const [deletingQuiz, setDeletingQuiz] = useState<{ id: string; title: string } | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<string>('');
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState<boolean>(false);

  const isTeacher = currentUser.role === 'teacher';
  const activeLesson = lessons.find((l) => l.id === activeLessonId);

  // Filter visible lessons for students strictly based on targeted classroom per requirement 4:
  // "4.ระบบจะจำการเข้าใช้งานจากการที่ครูระบุชั้นเรียนเท่านั้น เช่น หากครูไม่ได้ระบุชั้นเรียนที่นักเรียนอยู่นักเรียนคนอื่นจะไม่สามารถเห็นชิ้นงาน แบบทดสอบหรืออื่นๆได้"
  const visibleLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      if (isTeacher) return true;
      return isClassMatching(currentUser.classRoom, lesson.targetClass);
    });
  }, [lessons, isTeacher, currentUser.classRoom]);

  const handleStartLesson = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setCurrentQuestionIdx(0);
    setUserAnswers({});
    setIsSubmitted(false);
    setFilterReview('all');
  };

  const handleOpenCreateModal = () => {
    setEditingQuiz(null);
    setIsEditorOpen(true);
  };

  const handleOpenEditModal = (lesson: QuizLesson) => {
    setEditingQuiz(lesson);
    setIsEditorOpen(true);
  };

  const handleDeleteQuizWithConfirm = (lessonId: string, lessonTitle?: string) => {
    setDeletingQuiz({ id: lessonId, title: lessonTitle || '' });
  };

  const handleConfirmDeleteQuiz = () => {
    if (deletingQuiz && onDeleteLesson) {
      const deletedTitle = deletingQuiz.title;
      onDeleteLesson(deletingQuiz.id);
      setDeleteNotice(`ลบชุดแบบทดสอบ "${deletedTitle || 'ชุดแบบทดสอบ'}" ออกจากระบบเรียบร้อยแล้ว`);
      setTimeout(() => setDeleteNotice(''), 4500);
    }
    setDeletingQuiz(null);
  };

  const handleSaveQuiz = (lessonPayload: QuizLesson) => {
    const withOwner: QuizLesson = {
      ...lessonPayload,
      teacherId: lessonPayload.teacherId || currentUser.id,
      authorTeacher: lessonPayload.authorTeacher || currentUser.name,
    };
    if (editingQuiz) {
      if (onUpdateLesson) {
        onUpdateLesson(withOwner);
      }
    } else {
      if (onCreateLesson) {
        onCreateLesson(withOwner);
      }
    }
    triggerFestiveConfetti();
  };

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    if (isSubmitted) return;
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  };

  const handleCalculateAndSubmit = () => {
    if (!activeLesson) return;

    let score = 0;
    activeLesson.questions.forEach((q) => {
      if (userAnswers[q.id] === q.correctIndex) {
        score += 1;
      }
    });

    let earnedStars = score * 10;
    if (score === activeLesson.questions.length) {
      earnedStars += 30; // Perfect bonus
    }

    setIsSubmitted(true);
    onFinishQuiz(activeLesson.id, score, earnedStars);
    onAwardStars(
      earnedStars,
      `ทำแบบทดสอบ ${activeLesson.title} ได้ ${score}/${activeLesson.questions.length} (+${earnedStars} ดาว)`
    );

    // Auto-sync score to Google Sheets if configured
    try {
      const sheetsUrl = localStorage.getItem('hw_box_sheets_webhook_url');
      if (sheetsUrl && sheetsUrl.trim()) {
        const submittedAt = new Date().toLocaleString('th-TH', {
          dateStyle: 'medium',
          timeStyle: 'short',
        });
        sendScoreToGoogleSheets(
          {
            studentId: currentUser.id,
            studentName: currentUser.name,
            studentClass: currentUser.classRoom,
            studentNo: currentUser.studentNo,
            lessonId: activeLesson.id,
            lessonTitle: activeLesson.title,
            score,
            maxScore: activeLesson.questions.length,
            submittedAt,
            earnedStars,
          },
          sheetsUrl
        ).catch((err) => console.log('Sheets auto-sync notice:', err));
      }
    } catch (e) {
      console.error(e);
    }

    if (score >= Math.ceil(activeLesson.questions.length * 0.7)) {
      triggerFestiveConfetti();
    } else {
      triggerStarBurst();
    }
  };

  // Filter exam scores for teacher dashboard
  const availableClasses = Array.from(
    new Set(examScores.map((s) => s.studentClass).filter(Boolean))
  ).sort();

  const filteredExamScores = examScores.filter((record) => {
    const matchLesson = selectedLessonFilter === 'all' || record.lessonId === selectedLessonFilter;
    const matchClass = selectedClassFilter === 'all' || record.studentClass === selectedClassFilter || record.studentClass.includes(selectedClassFilter);
    const matchSearch =
      record.studentName.toLowerCase().includes(searchStudent.toLowerCase()) ||
      record.studentNo.includes(searchStudent) ||
      record.lessonTitle.toLowerCase().includes(searchStudent.toLowerCase());

    return matchLesson && matchClass && matchSearch;
  });

  // Calculate teacher summary metrics
  const totalSubmissions = examScores.length;
  const averageScore =
    totalSubmissions > 0
      ? (examScores.reduce((acc, curr) => acc + curr.score, 0) / totalSubmissions).toFixed(1)
      : '0.0';
  const highestScore =
    totalSubmissions > 0 ? Math.max(...examScores.map((s) => s.score)) : 0;
  const totalQuestionsCount = lessons.reduce((acc, curr) => acc + curr.questions.length, 0);

  // ==========================================
  // TEACHER DASHBOARD
  // ==========================================
  if (isTeacher && !activeLesson) {
    return (
      <div className="space-y-6">
        {/* Delete notification toast/banner */}
        {deleteNotice && (
          <div className="p-3.5 bg-emerald-100 border-2 border-emerald-600 rounded-xl text-emerald-950 font-bold text-xs flex items-center justify-between shadow-[2px_2px_0px_#000] animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{deleteNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setDeleteNotice('')}
              className="text-emerald-800 hover:text-emerald-950 font-bold cursor-pointer p-1"
              title="ปิดการแจ้งเตือน"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                    2. แบบทดสอบ (Teacher Quiz Hub)
                  </h2>
                  <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                    ครูผู้สอน
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-500 mt-1">
                  สร้างและมอบหมายแบบทดสอบให้นักเรียน พร้อมติดตามผลและคะแนนสอบรายบุคคลอัตโนมัติ
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs md:text-sm rounded-xl flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มแบบทดสอบใหม่</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">ชุดแบบทดสอบ</span>
              <Layers className="w-4 h-4 text-red-700" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{lessons.length} ชุด</div>
            <span className="text-xs text-slate-500">ทั้งหมด {totalQuestionsCount} ข้อ</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">นักเรียนเข้าสอบแล้ว</span>
              <Users className="w-4 h-4 text-slate-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totalSubmissions} ครั้ง</div>
            <span className="text-xs text-emerald-700 font-medium">ส่งคำตอบครบถ้วน</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">คะแนนเฉลี่ย</span>
              <TrendingUp className="w-4 h-4 text-red-700" />
            </div>
            <div className="text-2xl font-bold text-red-700 mt-1 tabular-nums">{averageScore} คะแนน</div>
            <span className="text-xs text-slate-500">จากทุกชุดข้อสอบ</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">คะแนนสูงสุด</span>
              <Award className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{highestScore} คะแนน</div>
            <span className="text-xs text-emerald-700 font-medium">ทำคะแนนได้ดีเยี่ยม</span>
          </div>
        </div>

        {/* Teacher Navigation Tabs (Quizzes vs Scores) */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setTeacherTab('quizzes')}
            className={`px-4 py-2 rounded-xl text-xs md:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer border ${
              teacherTab === 'quizzes'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>ชุดแบบทดสอบทั้งหมด ({lessons.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTeacherTab('scores')}
            className={`px-4 py-2 rounded-xl text-xs md:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer border ${
              teacherTab === 'scores'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>ตารางคะแนนสอบรายบุคคล ({examScores.length})</span>
          </button>
        </div>

        {/* TAB 1: QUIZZES MANAGEMENT */}
        {teacherTab === 'quizzes' && (
          <div className="space-y-4">
            {/* Top Action Box */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm md:text-base font-bold text-slate-900">
                  รายการชุดข้อสอบที่เปิดให้นักเรียนทำ ({lessons.length} ชุด)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  สามารถเพิ่มข้อสอบใหม่ แก้ไขชุดคำถาม ตรวจสอบเฉลย หรือทดลองทำแบบทดสอบได้
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsGoogleSheetsModalOpen(true)}
                  className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl border border-emerald-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span>บันทึกคะแนนลง Google Sheets</span>
                </button>
              </div>
            </div>

            {/* Quiz Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lessons.map((lesson) => {
                const submissionsForLesson = examScores.filter((s) => s.lessonId === lesson.id);
                return (
                  <div
                    key={lesson.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4 relative group hover:border-slate-300 transition-colors"
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                            <FormalSymbolIcon symbol={lesson.icon || 'flask'} className="w-5 h-5 text-red-700" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
                              <span>{lesson.subject || 'วิทยาศาสตร์'}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-red-700 font-semibold">{lesson.targetClass || 'ทุกห้อง'}</span>
                            </div>
                            <h4 className="text-base font-bold text-slate-900 mt-0.5">
                              {lesson.title}
                            </h4>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(lesson)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 cursor-pointer transition-colors"
                            title="แก้ไขชุดข้อสอบนี้"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuizWithConfirm(lesson.id, lesson.title)}
                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg border border-rose-200 cursor-pointer transition-colors"
                            title="ลบชุดข้อสอบนี้"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                        {lesson.subtitle}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <ListOrdered className="w-3.5 h-3.5 text-red-700" />
                          <span>{lesson.questions.length} ข้อคำถาม</span>
                        </span>

                        <span aria-hidden="true" className="text-slate-300">|</span>

                        <span className="inline-flex items-center gap-1 font-medium">
                          <Users className="w-3.5 h-3.5 text-emerald-600" />
                          <span>สอบแล้ว {submissionsForLesson.length} คน</span>
                        </span>

                        {lesson.dueDate && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">|</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>ส่งก่อน: {lesson.dueDate}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action buttons */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setInspectingQuestionLesson(lesson)}
                        className="flex-1 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>ดูข้อสอบ &amp; เฉลย</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartLesson(lesson.id)}
                        className="flex-1 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>ทดลองทำ</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT SCOREBOOK */}
        {teacherTab === 'scores' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-red-700" />
                <h3 className="text-base md:text-lg font-bold text-slate-900">
                  ตารางบันทึกคะแนนสอบรายบุคคล (Student Scorebook)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {/* Search */}
                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchStudent}
                    onChange={(e) => setSearchStudent(e.target.value)}
                    placeholder="ค้นหาชื่อหรือเลขที่..."
                    className="w-full bg-white pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:border-red-600 focus:outline-none"
                  />
                </div>

                {/* Lesson Filter */}
                <select
                  value={selectedLessonFilter}
                  onChange={(e) => setSelectedLessonFilter(e.target.value)}
                  className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 focus:border-red-600 focus:outline-none"
                >
                  <option value="all">ทุกชุดแบบทดสอบ</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>

                {/* Class Filter */}
                <select
                  value={selectedClassFilter}
                  onChange={(e) => setSelectedClassFilter(e.target.value)}
                  className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 focus:border-red-600 focus:outline-none"
                >
                  <option value="all">ทุกห้อง</option>
                  {availableClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                  {availableClasses.length === 0 && (
                    <>
                      <option value="ห้อง 1">ห้อง 1</option>
                      <option value="ห้อง 2">ห้อง 2</option>
                    </>
                  )}
                </select>

                <button
                  type="button"
                  onClick={() => setIsGoogleSheetsModalOpen(true)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  title="เปิดหน้าต่างตั้งค่า Google Sheets และ Apps Script"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>บันทึกลง Google Sheets</span>
                </button>
              </div>
            </div>

            {/* Table */}
            {filteredExamScores.length === 0 ? (
              <div className="py-10 text-center text-slate-500 text-sm">
                ไม่พบข้อมูลคะแนนสอบตามตัวกรองที่เลือก
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs md:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                      <th className="py-2.5 px-3">เลขที่ / ห้อง</th>
                      <th className="py-2.5 px-3">นักเรียน</th>
                      <th className="py-2.5 px-3">บทเรียนที่สอบ</th>
                      <th className="py-2.5 px-3 text-center">สถานะ</th>
                      <th className="py-2.5 px-3 text-center">คะแนนที่ได้</th>
                      <th className="py-2.5 px-3 text-right">เวลาที่ส่งผลสอบ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExamScores.map((item) => {
                      const isPerfect = item.score === item.maxScore;
                      const isPass = item.score >= Math.ceil(item.maxScore * 0.7);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 tabular-nums">
                              เลขที่ {item.studentNo} ({item.studentClass})
                            </span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-900 flex items-center gap-2">
                            <AvatarDisplay avatar={item.studentAvatar} className="w-7 h-7" />
                            <span>{item.studentName}</span>
                          </td>
                          <td className="py-3 px-3 text-slate-700 font-medium">
                            {item.lessonTitle}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="bg-emerald-50 text-emerald-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-emerald-200 inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> สอบแล้ว
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`font-bold text-sm px-2.5 py-0.5 rounded-md border tabular-nums ${
                                isPerfect
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : isPass
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {item.score} / {item.maxScore}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right text-xs text-slate-500">
                            {item.submittedAt}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Modal Inspecting Test Questions */}
        {inspectingQuestionLesson && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 max-w-2xl w-full relative shadow-xl max-h-[90vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                    <FormalSymbolIcon symbol={inspectingQuestionLesson.icon || 'flask'} className="w-5 h-5 text-red-700" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      ชุดข้อสอบและเฉลย: {inspectingQuestionLesson.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      ทั้งหมด {inspectingQuestionLesson.questions.length} ข้อ พร้อมคำอธิบายเฉลยละเอียด
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const lessonToDel = inspectingQuestionLesson;
                      setInspectingQuestionLesson(null);
                      handleDeleteQuizWithConfirm(lessonToDel.id, lessonToDel.title);
                    }}
                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer flex items-center gap-1 text-xs font-semibold transition-colors"
                    title="ลบชุดข้อสอบนี้"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบชุดข้อสอบ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectingQuestionLesson(null)}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {inspectingQuestionLesson.questions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between font-semibold text-xs text-slate-600">
                      <span>ข้อที่ {idx + 1}</span>
                      <span className="text-red-700">10 คะแนน</span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900">{q.question}</h4>

                    {q.imageUrl && (
                      <div className="my-2 max-h-48 max-w-sm rounded-xl border border-slate-200 bg-white p-1 overflow-hidden">
                        <img src={q.imageUrl} alt={`ภาพประกอบข้อ ${idx + 1}`} className="max-h-44 w-auto mx-auto object-contain rounded-lg" />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = optIdx === q.correctIndex;
                        const optImg = q.optionImages?.[optIdx];
                        return (
                          <div
                            key={optIdx}
                            className={`p-2.5 rounded-lg border font-medium flex flex-col gap-1.5 ${
                              isCorrect
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-[10px] shrink-0 font-bold bg-white">
                                {isCorrect ? <Check className="w-3 h-3 text-emerald-700" /> : String.fromCharCode(65 + optIdx)}
                              </span>
                              <span>{opt}</span>
                            </div>
                            {optImg && (
                              <img
                                src={optImg}
                                alt={`รูปตัวเลือก ${String.fromCharCode(65 + optIdx)}`}
                                className="max-h-24 max-w-full rounded border border-slate-200 bg-white object-contain mx-auto"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 mt-2">
                        <span className="font-bold text-slate-900">เฉลยและคำอธิบาย:</span> {q.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setInspectingQuestionLesson(null)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        )}

        {/* Modal Create / Edit Quiz */}
        <QuizEditorModal
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          onSave={handleSaveQuiz}
          onDelete={(id) => {
            const found = lessons.find((l) => l.id === id);
            handleDeleteQuizWithConfirm(id, found?.title);
          }}
          initialQuiz={editingQuiz}
          authorName={currentUser.name}
        />

        {/* Confirm Delete Quiz Modal (Teacher View) */}
        <ConfirmDeleteModal
          isOpen={deletingQuiz !== null}
          title="ยืนยันการลบชุดแบบทดสอบ"
          itemName={deletingQuiz?.title}
          itemType="ชุดแบบทดสอบ"
          description="เมื่อลบแล้ว ชุดคำถามและแบบทดสอบนี้จะถูกนำออกจากระบบทันที"
          onConfirm={handleConfirmDeleteQuiz}
          onClose={() => setDeletingQuiz(null)}
        />
      </div>
    );
  }

  // ==========================================
  // STUDENT VIEW - Lesson Selection
  // ==========================================
  if (!activeLesson) {
    return (
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                    2. แบบทดสอบ
                  </h2>
                  <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                    {lessons.length} ชุดบทเรียน
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-500 mt-1">
                  ระบบตรวจคำตอบอัตโนมัติ พร้อมบทวิเคราะห์เฉลยและทริกทำข้อสอบอย่างละเอียดทุกข้อ
                </p>
              </div>
            </div>
            <div className="text-xs bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
              <span>รับคะแนนและดาวสะสมตามจำนวนข้อที่ตอบถูก</span>
            </div>
          </div>
        </div>

        {/* Lessons Grid */}
        {visibleLessons.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mb-3">
              <FlaskConical className="w-7 h-7 text-red-700" />
            </div>
            <h4 className="text-lg font-bold text-slate-900">
              ยังไม่มีแบบทดสอบสำหรับชั้นเรียน {currentUser.classRoom || ''}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              ระบบจะแสดงเฉพาะแบบทดสอบที่ครูระบุสำหรับชั้นเรียนของคุณเท่านั้น
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleLessons.map((lesson) => (
            <div
              key={lesson.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between relative hover:border-slate-300 transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl border border-red-200 bg-red-50 flex items-center justify-center shrink-0">
                    <FormalSymbolIcon symbol={lesson.icon || 'flask'} className="w-6 h-6 text-red-700" />
                  </div>
                  {lesson.bestScore !== undefined && (
                    <span className="bg-emerald-50 text-emerald-700 font-semibold text-xs px-3 py-1 rounded-md border border-emerald-200 tabular-nums">
                      สถิติสูงสุด: {lesson.bestScore}/{lesson.questions.length}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1.5">
                  <span>{lesson.subject || 'วิทยาศาสตร์'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-700 font-semibold">{lesson.targetClass || 'ทุกห้อง'}</span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {lesson.title}
                </h3>
                <p className="text-xs md:text-sm text-slate-600 mb-4 leading-relaxed">
                  {lesson.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-6">
                  <span>{lesson.questions.length} ข้อ ปรนัย 4 ตัวเลือก</span>
                  <span aria-hidden="true">·</span>
                  <span>ข้อละ 10 คะแนนสะสม</span>
                  {lesson.dueDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>ส่งก่อน: {lesson.dueDate}</span>
                    </>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleStartLesson(lesson.id)}
                className="w-full py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors"
              >
                <span>{lesson.bestScore !== undefined ? 'ทำแบบทดสอบอีกครั้ง' : 'เริ่มทำแบบทดสอบ'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
  }

  // ==========================================
  // ACTIVE QUIZ / QUESTION SCREEN
  // ==========================================
  const currentQ = activeLesson.questions[currentQuestionIdx];
  const answeredCount = Object.keys(userAnswers).length;

  const calculateScore = () => {
    let s = 0;
    activeLesson.questions.forEach((q) => {
      if (userAnswers[q.id] === q.correctIndex) s++;
    });
    return s;
  };

  const finalScore = isSubmitted ? calculateScore() : 0;

  return (
    <div className="space-y-6">
      {/* Quiz Top Navigation Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveLessonId(null)}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer self-start sm:self-auto transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{isTeacher ? 'กลับสู่หน้าจัดการข้อสอบ' : 'เปลี่ยนบทเรียน'}</span>
        </button>

        <div className="text-center">
          <h3 className="text-sm md:text-base font-bold text-slate-900">
            {activeLesson.title}
          </h3>
          <div className="text-xs text-slate-500">
            {isSubmitted
              ? `ตรวจเสร็จสิ้น: ได้ ${finalScore}/${activeLesson.questions.length} คะแนน`
              : `ตอบแล้ว ${answeredCount} จาก ${activeLesson.questions.length} ข้อ`}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 max-w-full">
          {activeLesson.questions.map((q, idx) => {
            const isAnswered = userAnswers[q.id] !== undefined;
            const isCurrent = idx === currentQuestionIdx;
            const isCorrect = userAnswers[q.id] === q.correctIndex;

            let badgeStyle = 'bg-slate-100 text-slate-500 border-slate-200';
            if (isSubmitted) {
              badgeStyle = isCorrect
                ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                : 'bg-rose-600 text-white border-rose-600 font-semibold';
            } else if (isCurrent) {
              badgeStyle = 'bg-red-700 text-white border-red-700 font-bold';
            } else if (isAnswered) {
              badgeStyle = 'bg-red-50 text-red-700 border-red-200 font-semibold';
            }

            return (
              <button
                key={q.id || idx}
                type="button"
                onClick={() => setCurrentQuestionIdx(idx)}
                className={`w-7 h-7 rounded-lg border text-xs flex items-center justify-center transition-all cursor-pointer tabular-nums ${badgeStyle}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Question / Result Screen */}
      {!isSubmitted ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm relative">
          {/* Question Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-red-700 text-white font-bold flex items-center justify-center text-sm tabular-nums">
                {currentQuestionIdx + 1}
              </span>
              <span className="text-sm font-semibold text-slate-600">
                คำถามข้อที่ {currentQuestionIdx + 1} / {activeLesson.questions.length}
              </span>
            </div>
            <span className="text-xs font-semibold text-red-700 bg-red-50 px-3 py-1 rounded-md border border-red-200">
              10 คะแนนสะสม
            </span>
          </div>

          {/* Question Text */}
          <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-4 leading-relaxed">
            {currentQ?.question}
          </h3>

          {/* Question Image (if attached by teacher) */}
          {currentQ?.imageUrl && (
            <div className="mb-6 max-h-72 max-w-lg mx-auto rounded-xl border border-slate-200 bg-slate-50 p-2 overflow-hidden flex items-center justify-center">
              <img
                src={currentQ.imageUrl}
                alt={`ภาพประกอบโจทย์ข้อที่ ${currentQuestionIdx + 1}`}
                className="max-h-64 w-auto object-contain rounded-lg"
              />
            </div>
          )}

          {/* Choices */}
          <div className="space-y-3 mb-8">
            {currentQ?.options.map((opt, optIdx) => {
              const isSelected = userAnswers[currentQ.id] === optIdx;
              const optImg = currentQ.optionImages?.[optIdx];
              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(currentQ.id, optIdx)}
                  className={`w-full p-4 rounded-xl border text-left transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-red-50/70 border-red-600 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-red-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-red-700 border-red-700 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-700'
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : String.fromCharCode(65 + optIdx)}
                    </div>
                    <span className="text-sm md:text-base font-medium text-slate-900 leading-normal">
                      {opt}
                    </span>
                  </div>

                  {optImg && (
                    <div className="sm:max-w-[150px] max-h-24 bg-white p-1 rounded-lg border border-slate-200 overflow-hidden shrink-0 self-center sm:self-auto">
                      <img
                        src={optImg}
                        alt={`ภาพตัวเลือก ${String.fromCharCode(65 + optIdx)}`}
                        className="max-h-20 w-auto object-contain mx-auto rounded"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              disabled={currentQuestionIdx === 0}
              onClick={() => setCurrentQuestionIdx((p) => Math.max(0, p - 1))}
              className="px-4 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 font-semibold text-xs md:text-sm rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>ข้อก่อนหน้า</span>
            </button>

            {currentQuestionIdx < activeLesson.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentQuestionIdx((p) => p + 1)}
                className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs md:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <span>ข้อถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCalculateAndSubmit}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>ส่งคำตอบ &amp; ตรวจคะแนน</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* RESULT & ANALYSIS SCREEN */
        <div className="space-y-6">
          {/* Result Banner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm relative overflow-hidden text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-50 border border-red-200 mb-3">
              {finalScore === activeLesson.questions.length ? (
                <Crown className="w-8 h-8 text-amber-600" />
              ) : finalScore >= Math.ceil(activeLesson.questions.length * 0.8) ? (
                <Award className="w-8 h-8 text-red-700" />
              ) : finalScore >= Math.ceil(activeLesson.questions.length * 0.5) ? (
                <Star className="w-8 h-8 text-amber-500 fill-amber-500" />
              ) : (
                <TrendingUp className="w-8 h-8 text-slate-600" />
              )}
            </div>

            <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-1">
              {finalScore === activeLesson.questions.length
                ? `ยอดเยี่ยมสมบูรณ์แบบ! เต็ม ${finalScore}/${activeLesson.questions.length}`
                : finalScore >= Math.ceil(activeLesson.questions.length * 0.8)
                ? 'ผ่านเกณฑ์ระดับยอดเยี่ยม!'
                : finalScore >= Math.ceil(activeLesson.questions.length * 0.5)
                ? 'ผ่านเกณฑ์พื้นฐาน ทำได้ดีมาก!'
                : 'พยายามได้ดี กรุณาทบทวนและลองใหม่อีกครั้ง'}
            </h3>

            <p className="text-sm text-slate-500 mb-5">
              แบบทดสอบ: <span className="font-semibold text-slate-800">{activeLesson.title}</span>
            </p>

            {/* Score & Stars Box */}
            <div className="inline-flex items-center gap-8 bg-slate-50 px-8 py-4 rounded-xl border border-slate-200 mb-6">
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase">คะแนนที่ได้</div>
                <div className="text-3xl font-bold text-slate-900 tabular-nums">
                  {finalScore} <span className="text-lg text-slate-400">/ {activeLesson.questions.length}</span>
                </div>
              </div>
              <div className="w-px h-10 bg-slate-200" />
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase">คะแนนสะสมที่ได้รับ</div>
                <div className="text-3xl font-bold text-red-700 tabular-nums">
                  +{finalScore * 10 + (finalScore === activeLesson.questions.length ? 30 : 0)}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleStartLesson(activeLesson.id)}
                className="px-5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs md:text-sm rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>ทำแบบทดสอบอีกครั้ง</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveLessonId(null)}
                className="px-6 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs md:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <span>{isTeacher ? 'กลับสู่หน้าจัดการข้อสอบ' : 'กลับสู่หน้ารวมบทเรียน'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Deep Question Analysis & Review */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-red-700" />
                <h4 className="text-base md:text-lg font-bold text-slate-900">
                  เฉลยและบทวิเคราะห์คำตอบอย่างละเอียด ({activeLesson.questions.length} ข้อ)
                </h4>
              </div>

              {/* Review Filters */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilterReview('all')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    filterReview === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ทั้งหมด ({activeLesson.questions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterReview('correct')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    filterReview === 'correct'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ตอบถูก ({finalScore})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterReview('wrong')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    filterReview === 'wrong' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ตอบผิด ({activeLesson.questions.length - finalScore})
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {activeLesson.questions
                .filter((q) => {
                  const isCorrect = userAnswers[q.id] === q.correctIndex;
                  if (filterReview === 'correct') return isCorrect;
                  if (filterReview === 'wrong') return !isCorrect;
                  return true;
                })
                .map((q, idx) => {
                  const isCorrect = userAnswers[q.id] === q.correctIndex;
                  const userAnswerIdx = userAnswers[q.id];

                  return (
                    <div
                      key={q.id || idx}
                      className={`p-4 md:p-5 rounded-xl border space-y-3 ${
                        isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center text-white ${
                              isCorrect ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          >
                            {isCorrect ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">ข้อที่ {idx + 1}</span>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
                            isCorrect
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {isCorrect ? 'ตอบถูกต้อง (+10)' : 'ตอบไม่ถูกต้อง'}
                        </span>
                      </div>

                      <h5 className="text-sm md:text-base font-bold text-slate-900">{q.question}</h5>

                      {q.imageUrl && (
                        <div className="my-2 max-h-52 max-w-sm rounded-xl border border-slate-200 bg-white p-1 overflow-hidden">
                          <img src={q.imageUrl} alt={`ภาพประกอบข้อ ${idx + 1}`} className="max-h-48 w-auto mx-auto object-contain rounded-lg" />
                        </div>
                      )}

                      {/* Options breakdown */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {q.options.map((opt, optIdx) => {
                          const isOptCorrect = optIdx === q.correctIndex;
                          const isOptSelected = optIdx === userAnswerIdx;
                          const optImg = q.optionImages?.[optIdx];

                          let style = 'bg-white border-slate-200 text-slate-700';
                          if (isOptCorrect) {
                            style = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold';
                          } else if (isOptSelected && !isOptCorrect) {
                            style = 'bg-rose-50 border-rose-300 text-rose-800 line-through';
                          }

                          return (
                            <div key={optIdx} className={`p-2.5 rounded-lg border flex flex-col gap-1.5 ${style}`}>
                              <div className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0 bg-white">
                                  {isOptCorrect ? <Check className="w-3 h-3 text-emerald-700" /> : String.fromCharCode(65 + optIdx)}
                                </span>
                                <span>{opt}</span>
                              </div>
                              {optImg && (
                                <img
                                  src={optImg}
                                  alt={`รูปตัวเลือก ${String.fromCharCode(65 + optIdx)}`}
                                  className="max-h-20 w-auto rounded border border-slate-200 bg-white object-contain mx-auto"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation box */}
                      {q.explanation && (
                        <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-700">
                          <div className="font-bold text-slate-900 mb-0.5 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-red-700" />
                            <span>เฉลยและคำอธิบาย:</span>
                          </div>
                          <p className="leading-relaxed">{q.explanation}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Quiz Modal */}
      <ConfirmDeleteModal
        isOpen={deletingQuiz !== null}
        title="ยืนยันการลบชุดแบบทดสอบ"
        itemName={deletingQuiz?.title}
        itemType="ชุดแบบทดสอบ"
        description="เมื่อลบแล้ว ชุดคำถามและประวัติการสอบของชุดนี้จะถูกนำออกจากระบบทันที"
        onConfirm={handleConfirmDeleteQuiz}
        onClose={() => setDeletingQuiz(null)}
      />

      {/* Google Sheets Sync & Setup Modal */}
      <GoogleSheetsModal
        isOpen={isGoogleSheetsModalOpen}
        onClose={() => setIsGoogleSheetsModalOpen(false)}
        examScores={examScores}
      />
    </div>
  );
};
