import React, { useState, useMemo, useEffect } from 'react';
import {
  UserProfile,
  TeacherEvaluation,
  TeacherReflectionTopic,
  AssessmentType,
  WhiteboardSession,
  WhiteboardMessage,
} from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { TeacherTopicModal, ASSESSMENT_OPTIONS } from './TeacherTopicModal';
import { GoogleSheetsIcon } from './GoogleSheetsModal';
import { LiveWhiteboard } from './LiveWhiteboard';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import { isClassMatching } from '../utils/classMatching';
import { safeGetItem, safeSetItem } from '../utils/storage';
import {
  Star,
  Send,
  Sparkles,
  Search,
  MessageCircle,
  Reply,
  Heart,
  Filter,
  Trash2,
  Edit3,
  Pin,
  PlusCircle,
  MessageSquarePlus,
  Users,
  Calendar,
  Layers,
  ChevronDown,
  Eye,
  CheckCircle,
  Info,
  X,
  HelpCircle,
  Smile,
  MessageSquare,
  EyeOff,
} from 'lucide-react';

interface TeacherEvaluationViewProps {
  currentUser: UserProfile;
  evaluations: TeacherEvaluation[];
  topics?: TeacherReflectionTopic[];
  whiteboardSessions?: WhiteboardSession[];
  whiteboardMessages?: WhiteboardMessage[];
  onStartWhiteboardSession?: (data: {
    title: string;
    topicCategory?: string;
    promptQuestion: string;
    imageUrl?: string;
    targetClass: string;
  }) => void;
  onEndWhiteboardSession?: (sessionId: string) => void;
  onDeleteWhiteboardSession?: (sessionId: string) => void;
  onClearAllWhiteboardSessions?: () => void;
  onSendWhiteboardMessage?: (data: { sessionId: string; text: string; imageUrl?: string }) => void;
  onDeleteWhiteboardMessage?: (messageId: string) => void;
  onUpdateWhiteboardSession?: (session: WhiteboardSession) => void;
  onEditWhiteboardMessage?: (messageId: string, updatedText: string) => void;
  onSubmitEvaluation: (newEval: TeacherEvaluation) => void;
  onTeacherReply?: (evalId: string, replyText: string) => void;
  onDeleteEvaluation?: (evalId: string) => void;
  onAwardStars: (amount: number, reason: string) => void;
  onCreateTopic?: (topic: TeacherReflectionTopic) => void;
  onUpdateTopic?: (topic: TeacherReflectionTopic) => void;
  onDeleteTopic?: (topicId: string) => void;
  onOpenGoogleSheets?: () => void;
}

const RATING_DESCRIPTIONS: Record<number, { title: string; subtitle: string; emoji: string; color: string }> = {
  1: {
    title: '1/5 ดาว (อยากให้ปรับปรุง)',
    subtitle: 'กิจกรรมยังยากเกินไป หรือยังไม่ค่อยเข้าใจเนื้อหา',
    emoji: '1',
    color: 'bg-rose-100 border-rose-400 text-rose-800',
  },
  2: {
    title: '2/5 ดาว (พอใช้ได้)',
    subtitle: 'อยากให้มีกิจกรรมหลากหลายและเพิ่มเวลาอธิบายเพิ่มเติม',
    emoji: '2',
    color: 'bg-orange-100 border-orange-400 text-orange-800',
  },
  3: {
    title: '3/5 ดาว (ปานกลาง / สนุกดี)',
    subtitle: 'กิจกรรมสนุกดี แต่ยังอยากได้ลูกเล่นและการทดลองเพิ่ม',
    emoji: '3',
    color: 'bg-yellow-100 border-yellow-400 text-yellow-800',
  },
  4: {
    title: '4/5 ดาว (สนุกมาก)',
    subtitle: 'เข้าใจง่าย กิจกรรมน่าสนใจและได้ร่วมสนุกกับเพื่อนๆ',
    emoji: '4',
    color: 'bg-lime-100 border-lime-400 text-lime-800',
  },
  5: {
    title: '5/5 ดาว (สนุกมากที่สุด!)',
    subtitle: 'เลิฟคาบนี้มาก! ครูสอนเข้าใจง่าย กิจกรรมสุดยอด อยากเรียนอีก',
    emoji: '5',
    color: 'bg-emerald-100 border-emerald-500 text-emerald-900',
  },
};

export const TeacherEvaluationView: React.FC<TeacherEvaluationViewProps> = ({
  currentUser,
  evaluations,
  topics = [],
  whiteboardSessions = [],
  whiteboardMessages = [],
  onStartWhiteboardSession,
  onEndWhiteboardSession,
  onDeleteWhiteboardSession,
  onClearAllWhiteboardSessions,
  onSendWhiteboardMessage,
  onDeleteWhiteboardMessage,
  onUpdateWhiteboardSession,
  onEditWhiteboardMessage,
  onSubmitEvaluation,
  onTeacherReply,
  onDeleteEvaluation,
  onAwardStars,
  onCreateTopic,
  onUpdateTopic,
  onDeleteTopic,
  onOpenGoogleSheets,
}) => {
  const isTeacher = currentUser.role === 'teacher';

  // Filter visible topics: Teachers strictly see their own; Students see topics for their classroom
  const visibleTopics = useMemo(() => {
    return topics.filter((topic) => {
      if (isTeacher) {
        return (
          topic.teacherId === currentUser.id ||
          (!topic.teacherId && topic.authorTeacher === currentUser.name)
        );
      }
      return isClassMatching(currentUser.classRoom, topic.targetClass);
    });
  }, [topics, isTeacher, currentUser.id, currentUser.name, currentUser.classRoom]);

  // Topic Management State (Teacher Post)
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TeacherReflectionTopic | null>(null);
  const [deletingTopic, setDeletingTopic] = useState<TeacherReflectionTopic | null>(null);
  const [presetAssessmentType, setPresetAssessmentType] = useState<AssessmentType>('คำถามชวนคิดทั่วไป');

  // Teacher Quick Inline Post Box State
  const [quickPostTitle, setQuickPostTitle] = useState('');
  const [quickPostPrompt, setQuickPostPrompt] = useState('');
  const [quickPostClass, setQuickPostClass] = useState(
    currentUser.teachingClasses && currentUser.teachingClasses.length > 0
      ? currentUser.teachingClasses[0]
      : 'ทุกห้อง'
  );
  const [quickPostAssessmentType, setQuickPostAssessmentType] = useState<AssessmentType>('คำถามชวนคิดทั่วไป');
  const [quickPostPinned, setQuickPostPinned] = useState(true);

  // Fallback general topic so students ALWAYS have a question to answer even if no custom topics were posted
  const fallbackGeneralTopic: TeacherReflectionTopic = useMemo(() => ({
    id: 'general',
    title: 'ชวนคุยและสะท้อนคิด: คาบเรียนและสิ่งที่ได้เรียนรู้วันนี้',
    promptQuestion: 'จากคาบเรียนในวันนี้ นักเรียนเข้าใจเนื้อหาตรงไหนมากที่สุด ชอบกิจกรรมไหน และมีเรื่องไหนที่ยังสงสัยหรืออยากให้คุณครูช่วยอธิบายเพิ่มเติมบ้างจ๊ะ?',
    targetClass: 'ทุกห้อง',
    authorTeacher: 'คุณครูประจำวิชา',
    teacherAvatar: 'teacher-female-glasses',
    createdAt: 'ประจำวัน',
    assessmentType: 'คำถามชวนคิดทั่วไป',
    pinned: true,
  }), []);

  const effectiveTopics = useMemo(() => {
    return visibleTopics.length > 0 ? visibleTopics : [fallbackGeneralTopic];
  }, [visibleTopics, fallbackGeneralTopic]);

  // Student Form State
  const defaultSelectedTopic = effectiveTopics.find((t) => t.pinned) || effectiveTopics[0] || null;
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    defaultSelectedTopic ? defaultSelectedTopic.id : 'general'
  );
  const [ratingStars, setRatingStars] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [improvementText, setImprovementText] = useState<string>('');
  const [recommendationText, setRecommendationText] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [showSuccessCard, setShowSuccessCard] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [revealAnonymousForTeacher, setRevealAnonymousForTeacher] = useState<boolean>(true);
  const [studentViewMode, setStudentViewMode] = useState<'form' | 'community'>('form');

  // Student Community Feed Filter State
  const [studentFeedTab, setStudentFeedTab] = useState<'all' | 'mine' | 'replied'>('all');
  const [studentFeedSearch, setStudentFeedSearch] = useState('');
  const [studentFeedTopicFilter, setStudentFeedTopicFilter] = useState('all');

  // Interactive Post Reactions (Hearts & Cheers)
  const [postReactions, setPostReactions] = useState<Record<string, { likes: number; cheered: boolean }>>(() => {
    return safeGetItem<Record<string, { likes: number; cheered: boolean }>>('hw_box_reflection_reactions', {}) || {};
  });

  const toggleCheerPost = (postId: string) => {
    setPostReactions((prev) => {
      const current = prev[postId] || { likes: 0, cheered: false };
      const updated = {
        ...prev,
        [postId]: {
          likes: current.cheered ? Math.max(0, current.likes - 1) : current.likes + 1,
          cheered: !current.cheered,
        },
      };
      safeSetItem('hw_box_reflection_reactions', updated);
      return updated;
    });
  };

  // Inline Quick Answering on Question Card State
  const [inlineReplyingTopicId, setInlineReplyingTopicId] = useState<string | null>(null);
  const [inlineAnswerText, setInlineAnswerText] = useState<string>('');
  const [inlineRatingStars, setInlineRatingStars] = useState<number>(5);
  const [inlineRecommendation, setInlineRecommendation] = useState<string>('');
  const [inlineIsAnonymous, setInlineIsAnonymous] = useState<boolean>(false);

  // Filter & Search State
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('all');
  const [searchStudent, setSearchStudent] = useState('');
  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | '4' | '3_lower'>('all');
  const [classFilter, setClassFilter] = useState('all');

  // Teacher Reply State
  const [replyingEvalId, setReplyingEvalId] = useState<string | null>(null);
  const [replyTextInput, setReplyTextInput] = useState<string>('');
  const [deleteTarget, setDeleteTarget] = useState<TeacherEvaluation | null>(null);

  // Teacher Author Inspection State
  const [inspectedAuthorEval, setInspectingAuthorEval] = useState<TeacherEvaluation | null>(null);
  const [modalReplyText, setModalReplyText] = useState<string>('');

  const currentDisplayRating = hoveredRating || ratingStars;
  const ratingInfo = RATING_DESCRIPTIONS[currentDisplayRating] || RATING_DESCRIPTIONS[5];

  // Currently active topic chosen by student to respond to
  const activeStudentTopic =
    effectiveTopics.find((t) => t.id === selectedTopicId) ||
    topics.find((t) => t.id === selectedTopicId) ||
    effectiveTopics[0];

  // Student's previous answer for the currently selected topic (if any)
  const myPreviousAnswerForTopic = useMemo(() => {
    if (isTeacher) return null;
    return evaluations.find(
      (e) =>
        e.studentId === currentUser.id &&
        (e.topicId === selectedTopicId || (!e.topicId && selectedTopicId === 'general'))
    );
  }, [evaluations, currentUser.id, selectedTopicId, isTeacher]);

  // Keep form inputs synced when selecting a topic
  useEffect(() => {
    if (!isTeacher) {
      if (myPreviousAnswerForTopic) {
        setImprovementText(myPreviousAnswerForTopic.improvementText || '');
        setRecommendationText(myPreviousAnswerForTopic.recommendationText || '');
        setRatingStars(myPreviousAnswerForTopic.ratingStars || 5);
        setIsAnonymous(myPreviousAnswerForTopic.isAnonymous || false);
      } else {
        setImprovementText('');
        setRecommendationText('');
        setRatingStars(5);
        setIsAnonymous(false);
      }
    }
  }, [selectedTopicId, myPreviousAnswerForTopic, isTeacher]);

  // Helper to select topic and smoothly scroll to the answer form
  const selectTopicForStudent = (topicId: string, scrollToForm: boolean = true) => {
    setSelectedTopicId(topicId);
    setStudentViewMode('form');
    setShowSuccessCard(false);

    const prev = evaluations.find(
      (e) => e.studentId === currentUser.id && (e.topicId === topicId || (!e.topicId && topicId === 'general'))
    );
    if (prev) {
      setImprovementText(prev.improvementText || '');
      setRecommendationText(prev.recommendationText || '');
      setRatingStars(prev.ratingStars || 5);
      setIsAnonymous(prev.isAnonymous || false);
    } else {
      setImprovementText('');
      setRecommendationText('');
      setRatingStars(5);
      setIsAnonymous(false);
    }

    if (scrollToForm) {
      setTimeout(() => {
        const formEl =
          document.getElementById('student-reflection-unified-section') ||
          document.getElementById('student-reflection-form');
        if (formEl) {
          formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const ta =
            formEl.querySelector<HTMLTextAreaElement>('#student-answer-textarea') ||
            formEl.querySelector<HTMLTextAreaElement>('textarea');
          if (ta) ta.focus();
        }
      }, 50);
    }
  };

  // Inline answering helpers for question cards
  const handleToggleInlineReply = (topic: TeacherReflectionTopic) => {
    if (inlineReplyingTopicId === topic.id) {
      setInlineReplyingTopicId(null);
      return;
    }
    const prev = evaluations.find(
      (e) => e.studentId === currentUser.id && (e.topicId === topic.id || (!e.topicId && topic.id === 'general'))
    );
    setInlineReplyingTopicId(topic.id);
    setSelectedTopicId(topic.id);
    if (prev) {
      setInlineAnswerText(prev.improvementText || '');
      setInlineRecommendation(prev.recommendationText || '');
      setInlineRatingStars(prev.ratingStars || 5);
      setInlineIsAnonymous(prev.isAnonymous || false);
    } else {
      setInlineAnswerText('');
      setInlineRecommendation('');
      setInlineRatingStars(5);
      setInlineIsAnonymous(false);
    }
  };

  const handleInlineSubmit = (topic: TeacherReflectionTopic) => {
    const trimmed = inlineAnswerText.trim();
    if (!trimmed) {
      setFormError('กรุณาพิมพ์คำตอบของคุณก่อนกดส่ง');
      return;
    }
    setFormError('');

    const prev = evaluations.find(
      (e) => e.studentId === currentUser.id && (e.topicId === topic.id || (!e.topicId && topic.id === 'general'))
    );

    const newEval: TeacherEvaluation = {
      id: prev?.id || 'eval-' + Date.now(),
      topicId: topic.id,
      topicTitle: topic.title,
      assessmentType: topic.assessmentType,
      teacherId: topic.teacherId,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentClass: currentUser.classRoom,
      studentNo: currentUser.studentNo,
      studentAvatar: currentUser.avatar,
      ratingStars: inlineRatingStars,
      improvementText: trimmed,
      recommendationText: inlineRecommendation.trim(),
      submittedAt: new Date().toLocaleString('th-TH', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      isAnonymous: inlineIsAnonymous,
      teacherReply: prev?.teacherReply,
      teacherRepliedAt: prev?.teacherRepliedAt,
    };

    onSubmitEvaluation(newEval);
    onAwardStars(30, 'ตอบคำถามมุมสะท้อนถึงคุณครู (+30 ดาว)');
    triggerFestiveConfetti();
    setInlineReplyingTopicId(null);
    setInlineAnswerText('');
    setShowSuccessCard(true);
  };

  // Handle Quick Question Post by Teacher
  const handleQuickPostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPostTitle.trim() || !quickPostPrompt.trim() || !onCreateTopic) return;

    const newTopic: TeacherReflectionTopic = {
      id: 'topic-' + Date.now(),
      assessmentType: quickPostAssessmentType,
      title: quickPostTitle.trim(),
      promptQuestion: quickPostPrompt.trim(),
      targetClass: quickPostClass.trim() || 'ทุกห้อง',
      authorTeacher: currentUser.name || 'คุณครู',
      teacherId: currentUser.id,
      teacherAvatar: currentUser.avatar || 'teacher-female-glasses',
      createdAt: new Date().toLocaleString('th-TH', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      pinned: quickPostPinned,
    };

    onCreateTopic(newTopic);
    setQuickPostTitle('');
    setQuickPostPrompt('');
    setQuickPostPinned(false);
    triggerFestiveConfetti();
  };

  // Student submit answer to teacher's question
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = improvementText.trim();
    if (!trimmed) {
      setFormError('กรุณาพิมพ์คำตอบของคุณต่อคำถามก่อนกดส่ง');
      return;
    }
    setFormError('');

    const matchedTopic =
      effectiveTopics.find((t) => t.id === selectedTopicId) ||
      topics.find((t) => t.id === selectedTopicId) ||
      defaultSelectedTopic ||
      fallbackGeneralTopic;

    const newEval: TeacherEvaluation = {
      id: myPreviousAnswerForTopic?.id || 'eval-' + Date.now(),
      topicId: matchedTopic ? matchedTopic.id : undefined,
      topicTitle: matchedTopic ? matchedTopic.title : 'สะท้อนคิดทั่วไป',
      assessmentType: matchedTopic?.assessmentType,
      teacherId: matchedTopic?.teacherId,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentClass: currentUser.classRoom,
      studentNo: currentUser.studentNo,
      studentAvatar: currentUser.avatar,
      ratingStars,
      improvementText: trimmed,
      recommendationText: recommendationText.trim(),
      submittedAt: new Date().toLocaleString('th-TH', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      isAnonymous,
      teacherReply: myPreviousAnswerForTopic?.teacherReply,
      teacherRepliedAt: myPreviousAnswerForTopic?.teacherRepliedAt,
    };

    onSubmitEvaluation(newEval);
    onAwardStars(30, 'ตอบคำถามมุมสะท้อนถึงคุณครู (+30 ดาว)');
    triggerFestiveConfetti();
    setShowSuccessCard(true);
  };

  const handleSendReply = (evalId: string) => {
    if (!replyTextInput.trim() || !onTeacherReply) return;

    onTeacherReply(evalId, replyTextInput.trim());
    setReplyingEvalId(null);
    setReplyTextInput('');
    triggerFestiveConfetti();
  };

  const handleTogglePinTopic = (topic: TeacherReflectionTopic) => {
    if (onUpdateTopic) {
      onUpdateTopic({
        ...topic,
        pinned: !topic.pinned,
      });
      triggerStarBurst();
    }
  };

  const availableClasses = Array.from(
    new Set(evaluations.map((e) => e.studentClass).filter(Boolean))
  ).sort();

  // Filter evaluations
  const filteredEvaluations = evaluations.filter((item) => {
    const matchSearch =
      item.studentName.toLowerCase().includes(searchStudent.toLowerCase()) ||
      item.improvementText.toLowerCase().includes(searchStudent.toLowerCase()) ||
      item.recommendationText.toLowerCase().includes(searchStudent.toLowerCase()) ||
      item.studentClass.toLowerCase().includes(searchStudent.toLowerCase());

    const matchClass =
      classFilter === 'all' || item.studentClass === classFilter || item.studentClass.includes(classFilter);

    let matchRating = true;
    if (ratingFilter === '5') matchRating = item.ratingStars === 5;
    else if (ratingFilter === '4') matchRating = item.ratingStars === 4;
    else if (ratingFilter === '3_lower') matchRating = item.ratingStars <= 3;

    let matchTopic = true;
    if (selectedTopicFilter !== 'all') {
      matchTopic = item.topicId === selectedTopicFilter;
    }

    return matchSearch && matchClass && matchRating && matchTopic;
  });

  // Filtered posts for student community wall
  const studentFilteredPosts = useMemo(() => {
    return evaluations.filter((item) => {
      if (studentFeedTab === 'mine' && item.studentId !== currentUser.id) return false;
      if (studentFeedTab === 'replied' && !item.teacherReply) return false;
      if (studentFeedTopicFilter !== 'all' && item.topicId !== studentFeedTopicFilter) return false;
      if (studentFeedSearch.trim()) {
        const q = studentFeedSearch.toLowerCase();
        const match =
          item.studentName.toLowerCase().includes(q) ||
          (item.improvementText || '').toLowerCase().includes(q) ||
          (item.recommendationText || '').toLowerCase().includes(q) ||
          (item.topicTitle || '').toLowerCase().includes(q) ||
          (item.teacherReply || '').toLowerCase().includes(q) ||
          (item.studentClass || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [evaluations, studentFeedTab, studentFeedTopicFilter, studentFeedSearch, currentUser.id]);

  const avgRating =
    evaluations.length > 0
      ? (evaluations.reduce((acc, curr) => acc + curr.ratingStars, 0) / evaluations.length).toFixed(1)
      : '0.0';

  const count5Star = evaluations.filter((e) => e.ratingStars === 5).length;
  const count4Star = evaluations.filter((e) => e.ratingStars === 4).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                  {isTeacher
                    ? '4. มุมสะท้อนความคิด: ครูโพสต์คำถาม & ตอบกลับนักเรียน'
                    : '4. มุมสะท้อนความคิด'}
                </h2>
                {isTeacher && (
                  <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                    ครูผู้สอน
                  </span>
                )}
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-1">
                {isTeacher
                  ? 'คุณครูสามารถเปิดกระดานขาวสนทนาสด หรือดูประวัติบทสนทนาที่ผ่านมาและตอบกลับนักเรียนได้ทันที'
                  : 'กระดานขาวสนทนาสด ร่วมแลกเปลี่ยนความคิดเห็นและส่งรูปภาพกับคุณครูและเพื่อนๆ ในชั้นเรียน'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isTeacher && onOpenGoogleSheets && (
              <button
                type="button"
                onClick={onOpenGoogleSheets}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl border border-emerald-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="ซิงค์ข้อมูลมุมสะท้อนความคิดไปยัง Google Sheets"
              >
                <GoogleSheetsIcon className="w-4 h-4" />
                <span>Google Sheets</span>
              </button>
            )}

            {isTeacher && (
              <div className="text-xs bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                <span>ความพึงพอใจการเรียน: {avgRating} / 5 ({evaluations.length} คำตอบ)</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {formError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
          <span>{formError}</span>
          <button
            type="button"
            onClick={() => setFormError('')}
            className="text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* LIVE WHITEBOARD (กระดานขาวสนทนาสด พร้อมส่งรูปภาพและตอบพร้อมกันหลายคน) */}
      {onStartWhiteboardSession && onEndWhiteboardSession && onDeleteWhiteboardSession && onSendWhiteboardMessage && onDeleteWhiteboardMessage && (
        <LiveWhiteboard
          currentUser={currentUser}
          sessions={whiteboardSessions}
          messages={whiteboardMessages}
          onStartSession={onStartWhiteboardSession}
          onEndSession={onEndWhiteboardSession}
          onDeleteSession={onDeleteWhiteboardSession}
          onClearAllEndedSessions={onClearAllWhiteboardSessions}
          onSendMessage={onSendWhiteboardMessage}
          onDeleteMessage={onDeleteWhiteboardMessage}
          onUpdateSession={onUpdateWhiteboardSession}
          onEditMessage={onEditWhiteboardMessage}
          onAwardStars={onAwardStars}
          availableClasses={
            availableClasses.length > 0
              ? availableClasses
              : currentUser.teachingClasses && currentUser.teachingClasses.length > 0
              ? currentUser.teachingClasses
              : ['ห้อง 1', 'ห้อง 2', 'ห้อง 3']
          }
        />
      )}

      {/* TEACHER DASHBOARD: VIEW STUDENT REPLIES & REPLY BACK */}
      {isTeacher && (
        <div className="space-y-4">
          {/* Header & Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="ค้นหาชื่อนักเรียน หรือคำตอบ..."
                className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:border-red-600 focus:outline-none text-xs font-medium text-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                <span className="px-2 text-slate-600">เลือกคำถาม:</span>
                <select
                  value={selectedTopicFilter}
                  onChange={(e) => setSelectedTopicFilter(e.target.value)}
                  className="bg-white px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 max-w-[200px] focus:outline-none focus:border-red-600"
                >
                  <option value="all">ทุกคำถาม ({evaluations.length})</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold overflow-x-auto">
                <span className="px-2 text-slate-600">ห้อง:</span>
                <button
                  type="button"
                  onClick={() => setClassFilter('all')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    classFilter === 'all'
                      ? 'bg-red-700 text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  ทั้งหมด
                </button>
                {availableClasses.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassFilter(cls)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      classFilter === cls
                        ? 'bg-red-700 text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setRevealAnonymousForTeacher((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                  revealAnonymousForTeacher
                    ? 'bg-red-50 hover:bg-red-100 text-red-800 border-red-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
                title="เปิด/ปิดการแสดงข้อมูลนักเรียนที่ส่งแบบไม่ระบุตัวตน"
              >
                <span>{revealAnonymousForTeacher ? 'ครูเปิดดูข้อมูลจริง' : 'ซ่อนข้อมูลตามที่นักเรียนส่ง'}</span>
              </button>
            </div>
          </div>

          {filteredEvaluations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900 text-base">
                ยังไม่มีคำตอบจากนักเรียนในเงื่อนไขที่เลือก
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                เมื่อนักเรียนกดส่งคำตอบ จะปรากฏขึ้นที่นี่แบบเรียลไทม์
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 px-1">
                <span>
                  แสดงคำตอบจากนักเรียน: {filteredEvaluations.length} รายการ
                  {selectedTopicFilter !== 'all' && ' (กรองเฉพาะคำถามนี้)'}
                </span>
              </div>

              {filteredEvaluations.map((item) => {
                const isReplying = replyingEvalId === item.id;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm space-y-4 relative"
                  >
                    {/* Header: Student Info & Question Tag */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div className="flex items-center gap-3">
                        {item.isAnonymous ? (
                          <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                            <EyeOff className="w-5 h-5" />
                          </div>
                        ) : (
                          <AvatarDisplay avatar={item.studentAvatar} className="w-11 h-11" />
                        )}
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {item.isAnonymous ? (
                              <>
                                <span className="text-xs font-semibold bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
                                  ส่งแบบไม่ระบุตัวตน
                                </span>
                                <span className="text-xs font-medium text-slate-600">
                                  ห้อง {item.studentClass} {item.studentNo ? `· เลขที่ ${item.studentNo}` : ''}
                                </span>
                              </>
                            ) : (
                              <>
                                <h4 className="text-base font-bold text-slate-900">
                                  {item.studentName}
                                </h4>
                                <span className="text-xs font-medium text-slate-500">
                                  · ห้อง {item.studentClass} {item.studentNo ? `· เลขที่ ${item.studentNo}` : ''}
                                </span>
                              </>
                            )}
                            {item.topicTitle && (
                              <span className="text-[11px] font-semibold bg-red-50 text-red-800 px-2.5 py-0.5 rounded-md border border-red-200 flex items-center gap-1">
                                <span>คำถาม:</span>
                                <span className="truncate max-w-[220px]">{item.topicTitle}</span>
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-500">
                            ส่งคำตอบเมื่อ: {item.submittedAt}
                          </span>
                        </div>
                      </div>

                      {/* Actions & Rating */}
                      <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                        {item.ratingStars && (
                          <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 text-xs font-semibold text-amber-900 tabular-nums">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            <span>{item.ratingStars}/5 ดาว</span>
                          </div>
                        )}

                        {item.isAnonymous && (
                          <button
                            type="button"
                            onClick={() => setInspectingAuthorEval(item)}
                            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 cursor-pointer flex items-center gap-1 transition-colors"
                            title="ตรวจสอบข้อมูลห้องและเลขที่"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>ดูข้อมูล</span>
                          </button>
                        )}

                        {onDeleteEvaluation && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg border border-slate-200 hover:border-rose-200 cursor-pointer transition-colors"
                            title="ลบคำตอบนี้"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Content: THE STUDENT'S ANSWER */}
                    <div className="space-y-3">
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                        <div className="text-xs font-semibold text-slate-600">
                          คำตอบของนักเรียน:
                        </div>
                        <p className="text-sm md:text-base font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                          "{item.improvementText}"
                        </p>
                      </div>

                      {item.recommendationText && (
                        <div className="p-3 bg-red-50/50 rounded-xl border border-red-100 text-xs text-slate-700 flex items-start gap-2">
                          <div>
                            <span className="font-semibold text-red-900 block">ข้อความเพิ่มเติม / กำลังใจถึงคุณครู:</span>
                            <span className="italic">"{item.recommendationText}"</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Teacher Reply Section */}
                    {item.teacherReply ? (
                      <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                          <span>คุณครูตอบกลับนักเรียนแล้ว:</span>
                          {item.teacherRepliedAt && (
                            <span className="text-[11px] font-medium text-emerald-700">
                              {item.teacherRepliedAt}
                            </span>
                          )}
                        </div>
                        <p className="text-xs md:text-sm text-slate-800 italic">
                          "{item.teacherReply}"
                        </p>
                      </div>
                    ) : (
                      <div className="pt-1">
                        {isReplying ? (
                          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                            <label className="block text-xs font-semibold text-slate-800">
                              พิมพ์ข้อความตอบกลับ {item.studentName}:
                            </label>
                            <textarea
                              rows={2}
                              value={replyTextInput}
                              onChange={(e) => setReplyTextInput(e.target.value)}
                              placeholder="เช่น ขอบคุณสำหรับคำตอบ ตอบได้ตรงประเด็นและมีความคิดสร้างสรรค์มาก..."
                              className="w-full bg-white p-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:outline-none text-xs font-medium text-slate-900"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingEvalId(null);
                                  setReplyTextInput('');
                                }}
                                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendReply(item.id)}
                                className="px-4 py-1.5 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>ส่งคำตอบกลับ</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingEvalId(item.id);
                              setReplyTextInput('');
                            }}
                            className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-red-700 text-xs font-semibold rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Reply className="w-3.5 h-3.5" />
                            <span>พิมพ์ตอบกลับนักเรียนคนนี้</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CONFIRM DELETE EVALUATION MODAL */}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={true}
          title="ยืนยันการลบคำตอบนี้?"
          itemName={`คำตอบของ ${deleteTarget.studentName}`}
          itemType="คำตอบของนักเรียน"
          description="เมื่อลบคำตอบนี้แล้ว จะไม่สามารถกู้คืนได้"
          onConfirm={() => {
            if (onDeleteEvaluation) onDeleteEvaluation(deleteTarget.id);
            setDeleteTarget(null);
            triggerStarBurst();
          }}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      {/* TEACHER INSPECT ANONYMOUS AUTHOR MODAL */}
      {inspectedAuthorEval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg w-full relative shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>ข้อมูลนักเรียนที่ส่งแบบไม่ระบุตัวตน</span>
              </h3>
              <button
                type="button"
                onClick={() => setInspectingAuthorEval(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-3">
                <AvatarDisplay avatar={inspectedAuthorEval.studentAvatar} className="w-11 h-11" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">
                    ชื่อจริง: {inspectedAuthorEval.studentName}
                  </h4>
                  <p className="text-xs font-medium text-slate-600">
                    ห้อง {inspectedAuthorEval.studentClass}{' '}
                    {inspectedAuthorEval.studentNo ? `· เลขที่ ${inspectedAuthorEval.studentNo}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    ส่งเมื่อ: {inspectedAuthorEval.submittedAt}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium text-slate-800">
              <span className="font-semibold text-slate-900 block mb-1">คำตอบของนักเรียน:</span>
              "{inspectedAuthorEval.improvementText}"
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInspectingAuthorEval(null)}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
