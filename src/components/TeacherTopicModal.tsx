import React, { useState, useEffect } from 'react';
import { TeacherReflectionTopic, UserProfile, AssessmentType } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { DoodleReflectionChat } from './DoodleIcons';
import { X, Pin, Send, Check } from 'lucide-react';

export const ASSESSMENT_OPTIONS: {
  type: AssessmentType;
  thaiSubtitle: string;
  description: string;
  defaultTitle: string;
  defaultPrompt: string;
  badgeClass: string;
  cardActiveClass: string;
}[] = [
  {
    type: 'คำถามชวนคิดทั่วไป',
    thaiSubtitle: 'คำถามชวนคิด / ชวนคุยประจำคาบเรียน',
    description: 'ตั้งประเด็นคำถามปลายเปิดหรือข้อคิดเห็น เพื่อให้นักเรียนร่วมตอบและแลกเปลี่ยน',
    defaultTitle: 'คำถามชวนคิดประจำคาบเรียน',
    defaultPrompt:
      'จากบทเรียนในวันนี้ นักเรียนมีข้อคิดเห็น ความรู้สึก หรือสิ่งที่อยากแบ่งปันกับคุณครูและเพื่อนๆ อย่างไรบ้าง?',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    cardActiveClass: 'bg-red-50/70 border-red-700 ring-1 ring-red-700 shadow-xs',
  },
  {
    type: 'Assessment as Learning',
    thaiSubtitle: 'การประเมินเพื่อพัฒนาการเรียนรู้ด้วยตนเอง',
    description: 'ให้นักเรียนทบทวน สะท้อนคิด และประเมินกระบวนการเรียนรู้ของตนเอง',
    defaultTitle: 'Assessment as Learning: สะท้อนคิดและประเมินการเรียนรู้ด้วยตนเอง',
    defaultPrompt:
      'วันนี้เราได้เรียนรู้อะไรใหม่บ้าง? นักเรียนคิดว่าตนเองเข้าใจเนื้อหามากน้อยแค่ไหน และมีวิธีพัฒนาการเรียนรู้ของตนเองอย่างไรในหัวข้อนี้?',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    cardActiveClass: 'bg-amber-50/70 border-amber-600 ring-1 ring-amber-600 shadow-xs',
  },
  {
    type: 'Assessment for Learning',
    thaiSubtitle: 'การประเมินเพื่อพัฒนาการเรียนรู้ระหว่างเรียน',
    description: 'สำรวจความเข้าใจและจุดที่ยังสงสัย เพื่อนำมาปรับการสอนและช่วยเหลือผู้เรียน',
    defaultTitle: 'Assessment for Learning: สำรวจความเข้าใจและข้อสงสัยระหว่างเรียน',
    defaultPrompt:
      'จากกิจกรรมและเนื้อหาในคาบเรียนนี้ มีจุดไหนที่นักเรียนยังสงสัย อยากให้ครูอธิบายเพิ่มเติม หรืออยากให้ปรับรูปแบบกิจกรรมอย่างไรบ้าง?',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    cardActiveClass: 'bg-sky-50/70 border-sky-600 ring-1 ring-sky-600 shadow-xs',
  },
  {
    type: 'Assessment of Learning',
    thaiSubtitle: 'การประเมินเพื่อสรุปผลการเรียนรู้',
    description: 'สรุปองค์ความรู้รวบยอดและการนำความรู้ไปประยุกต์ใช้หลังจบหน่วยการเรียนรู้',
    defaultTitle: 'Assessment of Learning: สรุปองค์ความรู้และการนำไปประยุกต์ใช้',
    defaultPrompt:
      'สรุปใจความสำคัญที่ได้จากบทเรียนนี้คืออะไร และนักเรียนสามารถนำความรู้นี้ไปประยุกต์ใช้ในชีวิตประจำวันหรือชิ้นงานได้อย่างไรบ้าง?',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardActiveClass: 'bg-emerald-50/70 border-emerald-600 ring-1 ring-emerald-600 shadow-xs',
  },
];

interface TeacherTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onSaveTopic: (topic: TeacherReflectionTopic) => void;
  initialTopic?: TeacherReflectionTopic | null;
  initialAssessmentType?: AssessmentType;
}

export const TeacherTopicModal: React.FC<TeacherTopicModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSaveTopic,
  initialTopic,
  initialAssessmentType = 'คำถามชวนคิดทั่วไป',
}) => {
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('คำถามชวนคิดทั่วไป');
  const [title, setTitle] = useState('');
  const [promptQuestion, setPromptQuestion] = useState('');
  const [targetClass, setTargetClass] = useState('ทุกห้อง');
  const [pinned, setPinned] = useState(true);

  useEffect(() => {
    if (initialTopic) {
      setAssessmentType(initialTopic.assessmentType || 'Assessment as Learning');
      setTitle(initialTopic.title);
      setPromptQuestion(initialTopic.promptQuestion);
      setTargetClass(initialTopic.targetClass || 'ทุกห้อง');
      setPinned(initialTopic.pinned ?? false);
    } else {
      const selectedOpt =
        ASSESSMENT_OPTIONS.find((o) => o.type === initialAssessmentType) ||
        ASSESSMENT_OPTIONS[0];
      setAssessmentType(selectedOpt.type);
      setTitle(selectedOpt.type);
      setPromptQuestion(selectedOpt.defaultPrompt);
      setTargetClass(
        currentUser.teachingClasses && currentUser.teachingClasses.length > 0
          ? currentUser.teachingClasses[0]
          : 'ทุกห้อง'
      );
      setPinned(true);
    }
  }, [initialTopic, initialAssessmentType, isOpen, currentUser.teachingClasses]);

  const handleSelectAssessmentType = (option: (typeof ASSESSMENT_OPTIONS)[number]) => {
    setAssessmentType(option.type);
    const isDefaultOrEmpty =
      !title.trim() ||
      ASSESSMENT_OPTIONS.some(
        (o) => title.trim() === o.type || title.trim() === o.defaultTitle
      );
    if (isDefaultOrEmpty) {
      setTitle(option.type);
    }
    const isDefaultPromptOrEmpty =
      !promptQuestion.trim() ||
      ASSESSMENT_OPTIONS.some((o) => promptQuestion.trim() === o.defaultPrompt);
    if (isDefaultPromptOrEmpty) {
      setPromptQuestion(option.defaultPrompt);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !promptQuestion.trim()) return;

    const topic: TeacherReflectionTopic = {
      id: initialTopic ? initialTopic.id : 'topic-' + Date.now(),
      assessmentType,
      title: title.trim(),
      promptQuestion: promptQuestion.trim(),
      targetClass: targetClass.trim() || 'ทุกห้อง',
      authorTeacher: currentUser.name || 'คุณครู',
      teacherId: currentUser.id,
      teacherAvatar: currentUser.avatar || 'teacher-female-glasses',
      createdAt: initialTopic
        ? initialTopic.createdAt
        : new Date().toLocaleString('th-TH', {
            dateStyle: 'medium',
            timeStyle: 'short',
          }),
      pinned,
    };

    onSaveTopic(topic);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 max-w-2xl w-full relative shadow-xl max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
          title="ปิดหน้าต่าง"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200 pr-10">
          <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
            <DoodleReflectionChat className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg md:text-xl font-bold text-slate-900">
                {initialTopic ? 'แก้ไขคำถามมุมสะท้อนความคิด' : 'โพสต์มุมสะท้อนความคิด'}
              </h3>
              <span className="bg-red-50 text-red-800 font-semibold text-[11px] px-2.5 py-0.5 rounded-full border border-red-200">
                คุณครู
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              พิมพ์คำถามและเลือกหัวข้อต่างๆ เพื่อให้นักเรียนในชั้นเรียนร่วมตอบและสะท้อนความคิด
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* เลือกหัวข้อในการโพสต์: Assessment as / for / of Learning */}
          <div>
            <label className="block text-xs md:text-sm font-bold text-slate-800 mb-2">
              เลือกหัวข้อในการโพสต์ (ประเภทการประเมิน) <span className="text-red-600">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ASSESSMENT_OPTIONS.map((opt) => {
                const isSelected = assessmentType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => handleSelectAssessmentType(opt)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? opt.cardActiveClass
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                          {opt.type}
                        </span>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-red-700 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700 mt-1">
                        {opt.thaiSubtitle}
                      </div>
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-1.5 leading-snug">
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>หัวข้อโพสต์ <span className="text-red-600">*</span></span>
              <span className="text-[11px] font-normal text-slate-500">
                ปรับแต่งข้อความหัวข้อเพิ่มเติมได้
              </span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น Assessment as Learning"
              className="w-full bg-slate-50 p-3 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 focus:ring-2 focus:ring-red-700/10 outline-none text-xs md:text-sm font-medium text-slate-900 transition-all"
            />
          </div>

          {/* Prompt / Discussion Question */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>ข้อความคำถาม / ประเด็นชวนสะท้อนคิด <span className="text-red-600">*</span></span>
              <span className="text-[11px] font-medium text-red-700">จะแสดงให้นักเรียนเห็นและตอบ</span>
            </label>
            <textarea
              rows={3}
              required
              value={promptQuestion}
              onChange={(e) => setPromptQuestion(e.target.value)}
              placeholder="พิมพ์คำถามหรือประเด็นที่ต้องการให้นักเรียนสะท้อนคิด..."
              className="w-full bg-slate-50 p-3 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 focus:ring-2 focus:ring-red-700/10 outline-none text-xs md:text-sm font-medium text-slate-900 resize-y transition-all"
            />
          </div>

          {/* Target Classroom & Pin Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  ห้องเรียนเป้าหมาย:
                </label>
                <span className="text-[10px] font-medium text-slate-500">
                  เช่น ม.2/1, ทุกห้อง
                </span>
              </div>
              <input
                type="text"
                list="topic-targetclass-list"
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                placeholder="เช่น ทุกห้อง, ม.2/1, ห้อง 1..."
                className="w-full bg-white p-2.5 rounded-lg border border-slate-200 focus:border-red-700 outline-none text-xs font-medium text-slate-900"
              />
              <datalist id="topic-targetclass-list">
                <option value="ทุกห้อง" />
                {currentUser.teachingClasses?.map((cls) => (
                  <option key={cls} value={cls} />
                ))}
                <option value="ม.2/1" />
                <option value="ม.2/2" />
                <option value="ห้อง 1" />
                <option value="ห้อง 2" />
              </datalist>

              {/* Quick Classroom Buttons */}
              <div className="flex items-center gap-1 mt-1.5 overflow-x-auto pb-0.5">
                {[
                  'ทุกห้อง',
                  ...(currentUser.teachingClasses && currentUser.teachingClasses.length > 0
                    ? currentUser.teachingClasses
                    : ['ม.2/1', 'ม.2/2']),
                ].map((val) => {
                  const isSel = targetClass === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTargetClass(val)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer shrink-0 ${
                        isSel
                          ? 'bg-red-700 text-white border-red-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer mt-4 sm:mt-2">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-red-700 focus:ring-red-700 cursor-pointer accent-red-700"
                />
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                  <Pin className="w-3.5 h-3.5 text-red-700" />
                  <span>ปักหมุดไว้บนสุด (Featured)</span>
                </span>
              </label>
            </div>
          </div>

          {/* Live Preview Card */}
          {title && promptQuestion && (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <span>ตัวอย่างการแสดงผลให้นักเรียนเห็น:</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <AvatarDisplay avatar={currentUser.avatar} className="w-6 h-6" />
                  <span className="text-xs font-bold text-slate-900">{currentUser.name}</span>
                  <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                    {assessmentType}
                  </span>
                  <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200">
                    {targetClass}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mt-1">{title}</h4>
                <p className="text-xs font-medium text-slate-600 leading-relaxed italic">
                  "{promptQuestion}"
                </p>
              </div>
            </div>
          )}

          {/* Submit and Cancel Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs md:text-sm font-semibold rounded-xl cursor-pointer transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs md:text-sm font-semibold rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{initialTopic ? 'บันทึกการแก้ไขคำถาม' : 'โพสต์คำถามให้นักเรียนตอบ'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

