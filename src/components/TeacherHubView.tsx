import React, { useState } from 'react';
import { UserProfile, Homework, TeacherEvaluation, QuizLesson } from '../types';
import { triggerFestiveConfetti } from '../utils/confetti';
import {
  GraduationCap,
  CheckCircle,
  Clock,
  AlertCircle,
  Star,
  MessageSquare,
  Sparkles,
  Award,
  BookOpen,
  Send,
  X,
  Check
} from 'lucide-react';
import { AvatarDisplay } from './DoodleAvatars';

interface TeacherHubViewProps {
  currentUser: UserProfile;
  homeworkList: Homework[];
  evaluations: TeacherEvaluation[];
  lessons: QuizLesson[];
  onReviewHomework: (
    homeworkId: string,
    score: number,
    comment: string,
    status: 'reviewed' | 'needs_fix'
  ) => void;
  onAwardStars: (amount: number, reason: string) => void;
}

export const TeacherHubView: React.FC<TeacherHubViewProps> = ({
  currentUser,
  homeworkList,
  evaluations,
  lessons,
  onReviewHomework,
  onAwardStars,
}) => {
  const [selectedReviewHw, setSelectedReviewHw] = useState<Homework | null>(null);
  const [scoreInput, setScoreInput] = useState<number>(10);
  const [commentInput, setCommentInput] = useState<string>('ทำงานได้ยอดเยี่ยม ชัดเจน ครบถ้วนตามตัวชี้วัด ม.3!');
  const [statusInput, setStatusInput] = useState<'reviewed' | 'needs_fix'>('reviewed');

  // Compute evaluation stats
  const totalEvals = evaluations.length;
  const avgRating =
    totalEvals > 0
      ? (evaluations.reduce((sum, e) => sum + e.ratingStars, 0) / totalEvals).toFixed(1)
      : '5.0';

  const pendingHomeworks = homeworkList.filter((h) => h.status === 'pending');
  const reviewedHomeworks = homeworkList.filter((h) => h.status === 'reviewed');

  const openReviewModal = (hw: Homework) => {
    setSelectedReviewHw(hw);
    setScoreInput(hw.teacherScore ?? 10);
    setCommentInput(hw.teacherComment || 'ทำงานได้ยอดเยี่ยม ชัดเจน ครบถ้วนตามตัวชี้วัด ม.3!');
    setStatusInput(hw.status === 'needs_fix' ? 'needs_fix' : 'reviewed');
  };

  const handleSaveReview = () => {
    if (!selectedReviewHw) return;

    onReviewHomework(selectedReviewHw.id, scoreInput, commentInput, statusInput);
    triggerFestiveConfetti();
    setSelectedReviewHw(null);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                  แดชบอร์ดผู้สอน (Teacher Hub)
                </h2>
                <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                  ครูผู้สอน
                </span>
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                ตรวจการบ้าน ให้คะแนนและข้อเสนอแนะ พร้อมสรุปความคิดเห็นและผลประเมินจากนักเรียน
              </p>
            </div>
          </div>
          <div className="text-xs bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl border border-slate-200 font-semibold">
            ผู้สอน: {currentUser.name}
          </div>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">การบ้านที่รอตรวจ</div>
          <div className="text-3xl font-bold text-amber-600 mt-1 tabular-nums">
            {pendingHomeworks.length}{' '}
            <span className="text-xs font-medium text-slate-500">งาน</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">การบ้านที่ตรวจแล้ว</div>
          <div className="text-3xl font-bold text-emerald-700 mt-1 tabular-nums">
            {reviewedHomeworks.length}{' '}
            <span className="text-xs font-medium text-slate-500">งาน</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">คะแนนความพึงพอใจเฉลี่ย</div>
          <div className="text-3xl font-bold text-red-700 mt-1 flex items-center gap-1.5 tabular-nums">
            <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
            <span>{avgRating}</span>
            <span className="text-xs font-medium text-slate-500">/ 5.0</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">จำนวนเสียงสะท้อนจากนักเรียน</div>
          <div className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">
            {totalEvals}{' '}
            <span className="text-xs font-medium text-slate-500">รายการ</span>
          </div>
        </div>
      </div>

      {/* Homework Review Queue Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 mb-4 gap-2">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-red-700" />
            <h3 className="text-base md:text-lg font-bold text-slate-900">
              คลังตรวจการบ้านนักเรียน (Submission Queue)
            </h3>
          </div>
          <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-3 py-1 rounded-lg border border-slate-200 tabular-nums">
            ทั้งหมด {homeworkList.length} รายการ
          </span>
        </div>

        {homeworkList.length === 0 ? (
          <div className="p-8 text-center text-slate-500 font-medium text-sm">
            ยังไม่มีนักเรียนส่งการบ้านเข้ามาในขณะนี้
          </div>
        ) : (
          <div className="space-y-3">
            {homeworkList.map((hw) => (
              <div
                key={hw.id}
                className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200">
                      {hw.subject}
                    </span>
                    {hw.status === 'reviewed' ? (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1 tabular-nums">
                        <CheckCircle className="w-3 h-3" /> ตรวจแล้ว ({hw.teacherScore}/10)
                      </span>
                    ) : hw.status === 'needs_fix' ? (
                      <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> แจ้งให้นักเรียนแก้ไข
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-md border border-sky-200 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> รอการตรวจ
                      </span>
                    )}
                  </div>
                  <h4 className="text-base font-bold text-slate-900">
                    {hw.title}
                  </h4>
                  <div className="text-xs font-medium text-slate-500 flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5">
                      <AvatarDisplay avatar={hw.studentAvatar} className="w-5 h-5" />
                      <span>{hw.studentName} ({hw.studentClass})</span>
                    </span>
                    <span>• ส่งเมื่อ: {hw.submittedAt}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openReviewModal(hw)}
                  className={`px-4 py-2 font-semibold text-xs rounded-xl cursor-pointer shrink-0 transition-colors ${
                    hw.status === 'reviewed'
                      ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                      : 'bg-red-700 hover:bg-red-800 text-white shadow-xs'
                  }`}
                >
                  {hw.status === 'reviewed' ? 'แก้ไขผลตรวจ / ข้อเสนอแนะ' : 'ตรวจงานและให้คะแนน'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Teacher Evaluation Feedback Wall */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 mb-4 gap-2">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-red-700" />
            <h3 className="text-base md:text-lg font-bold text-slate-900">
              เสียงสะท้อนและผลประเมินจากนักเรียน (Student Feedback)
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            เฉลี่ย {avgRating} / 5.0 ดาว
          </span>
        </div>

        {evaluations.length === 0 ? (
          <div className="p-8 text-center text-slate-500 font-medium text-sm">
            ยังไม่มีแบบประเมินถูกส่งเข้ามา
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluations.map((item) => (
              <div
                key={item.id}
                className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-amber-500 font-bold text-xs tabular-nums">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: item.ratingStars }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      ))}
                    </div>
                    <span className="text-slate-700 ml-1 font-semibold">
                      ({item.ratingStars}/5 ดาว)
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">
                    {item.submittedAt}
                  </span>
                </div>

                <div className="text-xs space-y-2 text-slate-800">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="font-semibold text-red-800 block mb-0.5">สิ่งที่อยากให้ครูปรับปรุง:</span>
                    <p className="text-slate-700">{item.improvementText}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="font-semibold text-slate-800 block mb-0.5">สิ่งที่อยากแนะนำครู:</span>
                    <p className="text-slate-700">{item.recommendationText}</p>
                  </div>
                </div>

                <div className="text-[11px] font-medium text-slate-500 pt-1 flex items-center justify-between">
                  <span>ผู้ประเมิน: {item.studentName}</span>
                  <span>{item.studentClass}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedReviewHw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-7 max-w-lg w-full relative shadow-xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedReviewHw(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 mb-1 pr-8">
              ตรวจและให้คะแนนการบ้าน
            </h3>
            <p className="text-xs font-medium text-slate-500 mb-4">
              งาน: {selectedReviewHw.title} ({selectedReviewHw.studentName})
            </p>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 mb-4 text-xs space-y-1.5 font-medium text-slate-700">
              <div><span className="font-bold text-slate-900">คำอธิบายงาน:</span> {selectedReviewHw.description}</div>
              {selectedReviewHw.link && (
                <div>
                  <span className="font-bold text-slate-900">ลิงก์แนบ:</span>{' '}
                  <a
                    href={selectedReviewHw.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red-700 underline font-semibold hover:text-red-800"
                  >
                    เปิดดูผลงาน
                  </a>
                </div>
              )}
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  สถานะการตรวจ
                </label>
                <select
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value as any)}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-xs font-semibold text-slate-900"
                >
                  <option value="reviewed">ตรวจผ่านเรียบร้อย (Reviewed)</option>
                  <option value="needs_fix">ส่งกลับให้นักเรียนแก้ไข (Needs Revision)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  คะแนนที่ได้ (เต็ม 10 คะแนน)
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={scoreInput}
                  onChange={(e) => setScoreInput(Number(e.target.value))}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-sm font-bold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ข้อเสนอแนะและคำชมจากคุณครู
                </label>
                <textarea
                  rows={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-xs font-medium text-slate-900"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedReviewHw(null)}
                className="flex-1 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 cursor-pointer transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveReview}
                className="flex-1 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
              >
                <Check className="w-4 h-4" />
                <span>บันทึกผลการตรวจ</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
