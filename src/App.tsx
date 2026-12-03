import React, { useState, useEffect, useRef, useCallback, useMemo, Suspense, lazy } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from './services/firebase';

import {
  UserProfile,
  UserRole,
  ActiveTab,
  Homework,
  TeacherEvaluation,
  QuizLesson,
  StickerAchievement,
  StudentExamScore,
  StudentRecord,
  AwardedBadgeItem,
  AssignmentTask,
  TeacherReflectionTopic,
  WhiteboardSession,
  WhiteboardMessage,
  SubjectScore,
  AssessmentPlan,
  StudentAssessmentRecord,
  TeachingSchedule,
} from './types';
import { initialQuizLessons } from './data/quizData';
import {
  initialStickers,
  sampleInitialHomeworks,
  sampleInitialEvaluations,
  sampleStudentExamScores,
  sampleStudentRecords,
  sampleInitialAssignmentTasks,
  sampleReflectionTopics,
  demoTenStudents,
} from './data/stickersData';
import { triggerFestiveConfetti, triggerStarBurst } from './utils/confetti';
import { downloadStandaloneHtml } from './utils/singleFileGenerator';

import { Header } from './components/Header';
import { NavigationTabs } from './components/NavigationTabs';
import { HomeworkView } from './components/HomeworkView';
import { LoginView } from './components/LoginView';

// Code-split heavy views and modals for instant loading on mobile & desktop
const AdminView = lazy(() =>
  import('./components/AdminView').then((m) => ({ default: m.AdminView }))
);
const HomeworkCalendarView = lazy(() =>
  import('./components/HomeworkCalendarView').then((m) => ({ default: m.HomeworkCalendarView }))
);
const SubjectScoresView = lazy(() =>
  import('./components/SubjectScoresView').then((m) => ({ default: m.SubjectScoresView }))
);
const StudentAssessmentView = lazy(() =>
  import('./components/StudentAssessmentView').then((m) => ({ default: m.StudentAssessmentView }))
);
const GoogleSheetsModal = lazy(() =>
  import('./components/GoogleSheetsModal').then((m) => ({ default: m.GoogleSheetsModal }))
);
const CloudDeployModal = lazy(() =>
  import('./components/CloudDeployModal').then((m) => ({ default: m.CloudDeployModal }))
);
const CelebrationModal = lazy(() =>
  import('./components/CelebrationModal').then((m) => ({ default: m.CelebrationModal }))
);
const ProfilePictureModal = lazy(() =>
  import('./components/ProfilePictureModal').then((m) => ({ default: m.ProfilePictureModal }))
);
const AdminProfileModal = lazy(() =>
  import('./components/AdminProfileModal').then((m) => ({ default: m.AdminProfileModal }))
);

function isSameByIdAndCount<T extends { id: string }>(prev: T[], next: T[]): boolean {
  if (prev === next) return true;
  if (!Array.isArray(prev) || !Array.isArray(next)) return false;
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i++) {
    if (prev[i]?.id !== next[i]?.id) return false;
  }
  return true;
}

const ViewLoadingSkeleton: React.FC = () => (
  <div className="w-full py-16 flex flex-col items-center justify-center space-y-3">
    <div className="w-8 h-8 border-2 border-slate-200 border-t-red-700 rounded-full animate-spin" />
    <span className="text-xs font-medium text-slate-500">กำลังโหลดข้อมูล...</span>
  </div>
);
import {
  getGoogleSheetsConfig,
  saveGoogleSheetsConfig,
  sendToGoogleSheets,
  SyncPayload,
} from './services/googleSheetsService';
import {
  saveUserProfileToFirestore,
  saveTaskToFirestore,
  saveHomeworkToFirestore,
  saveEvaluationToFirestore,
  saveReflectionToFirestore,
  saveStudentRecordToFirestore,
  saveExamScoreToFirestore,
  saveLessonToFirestore,
  deleteDocumentFromFirestore,
  USERS_COLLECTION,
  TASKS_COLLECTION,
  HOMEWORKS_COLLECTION,
  EVALUATIONS_COLLECTION,
  REFLECTIONS_COLLECTION,
  STUDENT_RECORDS_COLLECTION,
  EXAM_SCORES_COLLECTION,
  LESSONS_COLLECTION,
  WHITEBOARD_SESSIONS_COLLECTION,
  WHITEBOARD_MESSAGES_COLLECTION,
  SUBJECT_SCORES_COLLECTION,
  ASSESSMENT_PLANS_COLLECTION,
  STUDENT_ASSESSMENTS_COLLECTION,
  TEACHING_SCHEDULES_COLLECTION,
  subscribeToTasksFromFirestore,
  subscribeToHomeworksFromFirestore,
  subscribeToEvaluationsFromFirestore,
  subscribeToReflectionsFromFirestore,
  subscribeToStudentRecordsFromFirestore,
  subscribeToExamScoresFromFirestore,
  subscribeToLessonsFromFirestore,
  subscribeToUsersFromFirestore,
  subscribeToWhiteboardSessionsFromFirestore,
  subscribeToWhiteboardMessagesFromFirestore,
  subscribeToSubjectScoresFromFirestore,
  subscribeToAssessmentPlansFromFirestore,
  subscribeToStudentAssessmentsFromFirestore,
  subscribeToTeachingSchedulesFromFirestore,
  saveWhiteboardSessionToFirestore,
  saveWhiteboardMessageToFirestore,
  saveSubjectScoreToFirestore,
  saveAssessmentPlanToFirestore,
  saveStudentAssessmentToFirestore,
  saveTeachingScheduleToFirestore,
  findExistingUserInFirestore,
  broadcastRealtimeUpdate,
  subscribeToBroadcastRealtime,
} from './services/firebaseSync';
import { isClassMatching } from './utils/classMatching';
import { safeGetItem, safeSetItem } from './utils/storage';

import { Download } from 'lucide-react';

export default function App() {
  /* ---------- 0. Auth state ---------- */
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [adminOriginUser, setAdminOriginUser] = useState<UserProfile | null>(() =>
    safeGetItem<UserProfile | null>('hw_box_admin_origin_user', null)
  );
  const profileUnsubRef = useRef<null | (() => void)>(null);
  const deletedLessonIdsRef = useRef<Set<string>>(new Set());

  /* ---------- 1. User Profile ---------- */
  const [user, setUser] = useState<UserProfile>(() => {
    const remember = safeGetItem<string>('hw_box_remember_login', 'true') === 'true';
    const savedGoogle = safeGetItem<UserProfile | null>('hw_box_saved_google_user', null);
    if (remember && savedGoogle) return savedGoogle;
    return safeGetItem<UserProfile>('hw_box_user', {
      id: 'std-01',
      name: 'เด็กชายสมชาย สายวิทย์',
      role: 'student',
      classRoom: 'ห้อง 1',
      studentNo: '12',
      avatar: 'student-boy-glasses',
      totalStars: 100,
      unlockedStickers: ['first-step'],
      studentIdCode: 'STD-30112',
    });
  });

  const [assignmentTasks, setAssignmentTasks] = useState<AssignmentTask[]>(() => {
    const saved = safeGetItem<AssignmentTask[]>('hw_box_assignment_tasks_single', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [homeworkList, setHomeworkList] = useState<Homework[]>(() => {
    const saved = safeGetItem<Homework[]>('hw_box_homeworks', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [evaluations, setEvaluations] = useState<TeacherEvaluation[]>(() => {
    const saved = safeGetItem<TeacherEvaluation[]>('hw_box_evaluations', []);
    return Array.isArray(saved) && saved.length > 0 ? saved : sampleInitialEvaluations;
  });

  const [lessons, setLessons] = useState<QuizLesson[]>(() => {
    const saved = safeGetItem<QuizLesson[]>('hw_box_lessons_single', []);
    return Array.isArray(saved) && saved.length > 0 ? saved : initialQuizLessons;
  });

  const [stickers, setStickers] = useState<StickerAchievement[]>(() => {
    const saved = safeGetItem<StickerAchievement[]>('hw_box_stickers', []);
    return Array.isArray(saved) && saved.length > 0 ? saved : initialStickers;
  });

  const [examScores, setExamScores] = useState<StudentExamScore[]>(() => {
    const saved = safeGetItem<StudentExamScore[]>('hw_box_exam_scores', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [studentRecords, setStudentRecords] = useState<StudentRecord[]>(() => {
    const saved = safeGetItem<StudentRecord[]>('hw_box_student_records', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [reflectionTopics, setReflectionTopics] = useState<TeacherReflectionTopic[]>(() => {
    const saved = safeGetItem<TeacherReflectionTopic[]>('hw_box_reflection_topics', []);
    return Array.isArray(saved) && saved.length > 0 ? saved : sampleReflectionTopics;
  });

  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>(() => {
    const saved = safeGetItem<UserProfile[]>('hw_box_registered_users', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [whiteboardSessions, setWhiteboardSessions] = useState<WhiteboardSession[]>(() => {
    const saved = safeGetItem<WhiteboardSession[]>('hw_box_whiteboard_sessions', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [whiteboardMessages, setWhiteboardMessages] = useState<WhiteboardMessage[]>(() => {
    const saved = safeGetItem<WhiteboardMessage[]>('hw_box_whiteboard_messages', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [subjectScores, setSubjectScores] = useState<SubjectScore[]>(() => {
    const saved = safeGetItem<SubjectScore[]>('hw_box_subject_scores', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [assessmentPlans, setAssessmentPlans] = useState<AssessmentPlan[]>(() => {
    const saved = safeGetItem<AssessmentPlan[]>('hw_box_assessment_plans', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [studentAssessments, setStudentAssessments] = useState<StudentAssessmentRecord[]>(() => {
    const saved = safeGetItem<StudentAssessmentRecord[]>('hw_box_student_assessments', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [teachingSchedules, setTeachingSchedules] = useState<TeachingSchedule[]>(() => {
    const saved = safeGetItem<TeachingSchedule[]>('hw_box_teaching_schedules', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isAdminProfileModalOpen, setIsAdminProfileModalOpen] = useState<boolean>(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    const remember = safeGetItem<string>('hw_box_remember_login', 'true') === 'true';
    const savedGoogle = safeGetItem<UserProfile | null>('hw_box_saved_google_user', null);
    const u = (remember && savedGoogle) ? savedGoogle : safeGetItem<UserProfile | null>('hw_box_user', null);
    if (u?.role === 'admin') return 'admin_dashboard';
    return 'homework';
  });
  const [preselectedTaskForSubmit, setPreselectedTaskForSubmit] = useState<AssignmentTask | null>(null);
  const [celebration, setCelebration] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    starAmount?: number;
    icon?: string;
  }>({ isOpen: false, title: '', message: '' });

  // Guard tab consistency when user role changes
  useEffect(() => {
    if (user.role === 'admin') {
      if (!activeTab.startsWith('admin_') && activeTab !== 'admin') {
        setActiveTab('admin_dashboard');
      }
    } else if (user.role === 'teacher') {
      if (
        activeTab !== 'homework' &&
        activeTab !== 'calendar' &&
        activeTab !== 'grades' &&
        activeTab !== 'assessment'
      ) {
        setActiveTab('homework');
      }
    } else if (user.role === 'student') {
      if (activeTab !== 'homework' && activeTab !== 'calendar' && activeTab !== 'grades') {
        setActiveTab('homework');
      }
    }
  }, [user.role, activeTab]);

  /* =========================================================
     AUTH: ฟังสถานะ Google login + โหลดโปรไฟล์จาก Firestore
     ========================================================= */
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
      setFirebaseUser(fbUser);
      // เคลียร์ listener โปรไฟล์เก่าก่อนเสมอ
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }

      const localLoggedIn = safeGetItem<string>('hw_box_logged_in', 'false') === 'true';
      const localUser = safeGetItem<UserProfile | null>('hw_box_user', null);

      if (!localLoggedIn) {
        setIsAuthenticated(false);
        setAuthReady(true);
        return;
      }

      if (!fbUser) {
        if (localUser) {
          setUser(localUser);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
        setAuthReady(true);
        return;
      }

      // หากมีเซสชันที่ล็อกอินไว้แล้ว ให้ดึงข้อมูลตามอีเมลที่ล็อกอินจริงเท่านั้น ห้ามนำข้อมูลของบัญชีเก่ามาปน
      const activeEmail = fbUser.email?.trim().toLowerCase();
      findExistingUserInFirestore({
        uid: fbUser.uid,
        email: activeEmail,
      })
        .then((existing) => {
          if (existing) {
            setUser(existing);
            setIsAuthenticated(true);
            safeSetItem('hw_box_saved_google_user', existing);
            safeSetItem('hw_box_user', existing);
          } else if (
            localUser &&
            (!activeEmail ||
              (localUser.googleEmail &&
                localUser.googleEmail.trim().toLowerCase() === activeEmail))
          ) {
            setUser(localUser);
            setIsAuthenticated(true);
          }
          setAuthReady(true);
        })
        .catch(() => {
          if (
            localUser &&
            (!activeEmail ||
              (localUser.googleEmail &&
                localUser.googleEmail.trim().toLowerCase() === activeEmail))
          ) {
            setUser(localUser);
            setIsAuthenticated(true);
          }
          setAuthReady(true);
        });
    });

    return () => {
      unsubAuth();
      if (profileUnsubRef.current) profileUnsubRef.current();
    };
  }, []);

  /* ---------- Persist to storage ---------- */
  useEffect(() => {
    if (isAuthenticated) {
      safeSetItem('hw_box_user', user);
    }
  }, [user, isAuthenticated]);
  useEffect(() => { safeSetItem('hw_box_logged_in', isAuthenticated ? 'true' : 'false'); }, [isAuthenticated]);
  useEffect(() => {
    safeSetItem('hw_box_assignment_tasks_single', assignmentTasks);
    safeSetItem('hw_box_assignment_tasks', assignmentTasks);
  }, [assignmentTasks]);
  useEffect(() => { safeSetItem('hw_box_homeworks', homeworkList); }, [homeworkList]);
  useEffect(() => { safeSetItem('hw_box_evaluations', evaluations); }, [evaluations]);
  useEffect(() => {
    safeSetItem('hw_box_lessons_single', lessons);
    safeSetItem('hw_box_lessons', lessons);
  }, [lessons]);
  useEffect(() => { safeSetItem('hw_box_stickers', stickers); }, [stickers]);
  useEffect(() => { safeSetItem('hw_box_exam_scores', examScores); }, [examScores]);
  useEffect(() => { safeSetItem('hw_box_student_records', studentRecords); }, [studentRecords]);
  useEffect(() => { safeSetItem('hw_box_reflection_topics', reflectionTopics); }, [reflectionTopics]);
  useEffect(() => { safeSetItem('hw_box_registered_users', registeredUsers); }, [registeredUsers]);
  useEffect(() => { safeSetItem('hw_box_subject_scores', subjectScores); }, [subjectScores]);
  useEffect(() => { safeSetItem('hw_box_assessment_plans', assessmentPlans); }, [assessmentPlans]);
  useEffect(() => { safeSetItem('hw_box_student_assessments', studentAssessments); }, [studentAssessments]);
  useEffect(() => { safeSetItem('hw_box_teaching_schedules', teachingSchedules); }, [teachingSchedules]);

  /* ---------- Real-time Firestore sync (only when Firebase Auth is ready & signed in) ---------- */
  useEffect(() => {
    if (!authReady || !isAuthenticated || !firebaseUser) {
      return;
    }

    const unsubUsers = subscribeToUsersFromFirestore(
      (firestoreUsers) => {
        if (firestoreUsers && firestoreUsers.length > 0) {
          setRegisteredUsers((prev) => {
            const map = new Map<string, UserProfile>();
            firestoreUsers.forEach((u) => map.set(u.id, u));
            prev.forEach((u) => {
              if (!map.has(u.id)) map.set(u.id, u);
            });
            const merged = Array.from(map.values());
            if (
              merged.length === prev.length &&
              merged.every(
                (item, idx) =>
                  item.id === prev[idx]?.id &&
                  item.role === prev[idx]?.role &&
                  item.name === prev[idx]?.name &&
                  item.avatar === prev[idx]?.avatar
              )
            ) {
              return prev;
            }
            return merged;
          });
        }
      },
      {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        emailVerified: firebaseUser.emailVerified,
      }
    );
    const unsubTasks = subscribeToTasksFromFirestore((firestoreTasks) => {
      if (firestoreTasks && firestoreTasks.length > 0) {
        setAssignmentTasks((prev) => {
          const map = new Map<string, AssignmentTask>();
          firestoreTasks.forEach((t) => map.set(t.id, t));
          prev.forEach((t) => { if (!map.has(t.id)) map.set(t.id, t); });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every((item, idx) =>
              item.id === prev[idx]?.id &&
              item.createdAt === prev[idx]?.createdAt &&
              item.title === prev[idx]?.title &&
              item.dueDate === prev[idx]?.dueDate &&
              item.academicTerm === prev[idx]?.academicTerm &&
              item.description === prev[idx]?.description &&
              item.targetClass === prev[idx]?.targetClass &&
              item.maxScore === prev[idx]?.maxScore &&
              item.rewardStars === prev[idx]?.rewardStars)
          ) return prev;
          return merged;
        });
      }
    });

    const unsubHws = subscribeToHomeworksFromFirestore((firestoreHws) => {
      if (firestoreHws && firestoreHws.length > 0) {
        setHomeworkList((prev) => {
          const map = new Map<string, Homework>();
          firestoreHws.forEach((h) => map.set(h.id, h));
          prev.forEach((h) => { if (!map.has(h.id)) map.set(h.id, h); });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every((item, idx) =>
              item.id === prev[idx]?.id &&
              item.status === prev[idx]?.status &&
              item.teacherScore === prev[idx]?.teacherScore)
          ) return prev;
          return merged;
        });
      }
    });

    const unsubEvals = subscribeToEvaluationsFromFirestore((firestoreEvals) => {
      if (firestoreEvals && firestoreEvals.length > 0) {
        setEvaluations((prev) => {
          const map = new Map<string, TeacherEvaluation>();
          firestoreEvals.forEach((e) => map.set(e.id, e));
          prev.forEach((e) => { if (!map.has(e.id)) map.set(e.id, e); });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every((item, idx) =>
              item.id === prev[idx]?.id && item.teacherReply === prev[idx]?.teacherReply)
          ) return prev;
          return merged;
        });
      }
    });

    const unsubReflections = subscribeToReflectionsFromFirestore((firestoreTopics) => {
      if (firestoreTopics && firestoreTopics.length > 0) {
        setReflectionTopics((prev) => {
          const map = new Map<string, TeacherReflectionTopic>();
          firestoreTopics.forEach((t) => map.set(t.id, t));
          prev.forEach((t) => { if (!map.has(t.id)) map.set(t.id, t); });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.title === prev[idx]?.title &&
                item.promptQuestion === prev[idx]?.promptQuestion
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubStudentRecords = subscribeToStudentRecordsFromFirestore((firestoreRecords) => {
      if (firestoreRecords && firestoreRecords.length > 0) {
        setStudentRecords((prev) => {
          const map = new Map<string, StudentRecord>();
          firestoreRecords.forEach((s) => map.set(s.id, s));
          prev.forEach((s) => { if (!map.has(s.id)) map.set(s.id, s); });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.totalStars === prev[idx]?.totalStars &&
                item.homeworkCount === prev[idx]?.homeworkCount &&
                item.totalHomeworkScore === prev[idx]?.totalHomeworkScore
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubExamScores = subscribeToExamScoresFromFirestore((firestoreScores) => {
      if (firestoreScores && firestoreScores.length > 0) {
        setExamScores((prev) => {
          const map = new Map<string, StudentExamScore>();
          firestoreScores.forEach((s) => map.set(s.id, s));
          prev.forEach((s) => { if (!map.has(s.id)) map.set(s.id, s); });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.score === prev[idx]?.score &&
                item.maxScore === prev[idx]?.maxScore
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubLessons = subscribeToLessonsFromFirestore((firestoreLessons) => {
      if (Array.isArray(firestoreLessons)) {
        setLessons((prev) => {
          const map = new Map<string, QuizLesson>();
          firestoreLessons.forEach((l) => {
            if (!deletedLessonIdsRef.current.has(l.id)) {
              map.set(l.id, l);
            }
          });
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.title === prev[idx]?.title &&
                item.questions?.length === prev[idx]?.questions?.length
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubWhiteboardSessions = subscribeToWhiteboardSessionsFromFirestore((sessions) => {
      if (Array.isArray(sessions)) {
        setWhiteboardSessions((prev) => {
          if (
            prev.length === sessions.length &&
            sessions.every(
              (s, idx) =>
                s.id === prev[idx]?.id &&
                s.status === prev[idx]?.status &&
                s.averageRating === prev[idx]?.averageRating &&
                s.totalRatings === prev[idx]?.totalRatings &&
                s.title === prev[idx]?.title
            )
          ) {
            return prev;
          }
          return sessions;
        });
      }
    });

    const unsubWhiteboardMessages = subscribeToWhiteboardMessagesFromFirestore((messages) => {
      if (Array.isArray(messages)) {
        setWhiteboardMessages((prev) => {
          if (isSameByIdAndCount(prev, messages)) return prev;
          return messages;
        });
      }
    });

    const unsubSubjectScores = subscribeToSubjectScoresFromFirestore((firestoreSubjectScores) => {
      if (Array.isArray(firestoreSubjectScores)) {
        setSubjectScores((prev) => {
          const map = new Map<string, SubjectScore>();
          firestoreSubjectScores.forEach((s) => map.set(s.id, s));
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.score === prev[idx]?.score &&
                item.maxScore === prev[idx]?.maxScore &&
                item.title === prev[idx]?.title &&
                item.subject === prev[idx]?.subject &&
                item.updatedAt === prev[idx]?.updatedAt
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubAssessmentPlans = subscribeToAssessmentPlansFromFirestore((firestorePlans) => {
      if (Array.isArray(firestorePlans)) {
        setAssessmentPlans((prev) => {
          const map = new Map<string, AssessmentPlan>();
          firestorePlans.forEach((p) => map.set(p.id, p));
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.planTitle === prev[idx]?.planTitle &&
                item.updatedAt === prev[idx]?.updatedAt
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubStudentAssessments = subscribeToStudentAssessmentsFromFirestore((firestoreRecords) => {
      if (Array.isArray(firestoreRecords)) {
        setStudentAssessments((prev) => {
          const map = new Map<string, StudentAssessmentRecord>();
          firestoreRecords.forEach((r) => map.set(r.id, r));
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.knowledgeTotal === prev[idx]?.knowledgeTotal &&
                item.skillTotal === prev[idx]?.skillTotal &&
                item.affectiveTotal === prev[idx]?.affectiveTotal &&
                item.updatedAt === prev[idx]?.updatedAt
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    const unsubTeachingSchedules = subscribeToTeachingSchedulesFromFirestore((firestoreSchedules) => {
      if (Array.isArray(firestoreSchedules)) {
        setTeachingSchedules((prev) => {
          const map = new Map<string, TeachingSchedule>();
          firestoreSchedules.forEach((s) => map.set(s.id, s));
          const merged = Array.from(map.values());
          if (
            merged.length === prev.length &&
            merged.every(
              (item, idx) =>
                item.id === prev[idx]?.id &&
                item.date === prev[idx]?.date &&
                item.startTime === prev[idx]?.startTime &&
                item.endTime === prev[idx]?.endTime &&
                item.targetClass === prev[idx]?.targetClass &&
                item.updatedAt === prev[idx]?.updatedAt
            )
          ) {
            return prev;
          }
          return merged;
        });
      }
    });

    return () => {
      if (typeof unsubUsers === 'function') unsubUsers();
      if (typeof unsubTasks === 'function') unsubTasks();
      if (typeof unsubHws === 'function') unsubHws();
      if (typeof unsubEvals === 'function') unsubEvals();
      if (typeof unsubReflections === 'function') unsubReflections();
      if (typeof unsubStudentRecords === 'function') unsubStudentRecords();
      if (typeof unsubExamScores === 'function') unsubExamScores();
      if (typeof unsubLessons === 'function') unsubLessons();
      if (typeof unsubWhiteboardSessions === 'function') unsubWhiteboardSessions();
      if (typeof unsubWhiteboardMessages === 'function') unsubWhiteboardMessages();
      if (typeof unsubSubjectScores === 'function') unsubSubjectScores();
      if (typeof unsubAssessmentPlans === 'function') unsubAssessmentPlans();
      if (typeof unsubStudentAssessments === 'function') unsubStudentAssessments();
      if (typeof unsubTeachingSchedules === 'function') unsubTeachingSchedules();
    };
  }, [authReady, isAuthenticated, firebaseUser?.uid, firebaseUser?.email, firebaseUser?.emailVerified]);

  /* ---------- Cross-tab BroadcastChannel sync ---------- */
  useEffect(() => {
    const unsubBroadcast = subscribeToBroadcastRealtime((type, payload) => {
      if (type === 'NEW_TASK' || type === 'UPDATE_TASKS') {
        setAssignmentTasks((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'NEW_HOMEWORK' || type === 'UPDATE_HOMEWORKS') {
        setHomeworkList((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'NEW_EVALUATION' || type === 'UPDATE_EVALUATIONS') {
        setEvaluations((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_STUDENT_RECORDS') {
        setStudentRecords((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_REFLECTIONS') {
        setReflectionTopics((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_EXAM_SCORES') {
        setExamScores((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_LESSONS') {
        setLessons((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_WHITEBOARD_SESSIONS') {
        setWhiteboardSessions((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_WHITEBOARD_MESSAGES') {
        setWhiteboardMessages((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_SUBJECT_SCORES') {
        setSubjectScores((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_ASSESSMENT_PLANS') {
        setAssessmentPlans((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_STUDENT_ASSESSMENTS') {
        setStudentAssessments((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      } else if (type === 'UPDATE_TEACHING_SCHEDULES') {
        setTeachingSchedules((prev) => (isSameByIdAndCount(prev, payload) ? prev : payload));
      }
    });

    return () => {
      if (typeof unsubBroadcast === 'function') unsubBroadcast();
    };
  }, []);

  const handleCreateReflectionTopic = (topic: TeacherReflectionTopic) => {
    const withOwner: TeacherReflectionTopic = {
      ...topic,
      teacherId: topic.teacherId || user.id,
      authorTeacher: topic.authorTeacher || user.name,
      teacherAvatar: topic.teacherAvatar || user.avatar || 'teacher-female-glasses',
    };
    setReflectionTopics((prev) => {
      const next = [withOwner, ...prev];
      safeSetItem('hw_box_reflection_topics', next);
      broadcastRealtimeUpdate('UPDATE_REFLECTIONS', next);
      return next;
    });
    saveReflectionToFirestore(withOwner);
  };

  const handleUpdateReflectionTopic = (updated: TeacherReflectionTopic) => {
    const withOwner: TeacherReflectionTopic = {
      ...updated,
      teacherId: updated.teacherId || user.id,
      authorTeacher: updated.authorTeacher || user.name,
    };
    setReflectionTopics((prev) => {
      const next = prev.map((t) => (t.id === updated.id ? withOwner : t));
      safeSetItem('hw_box_reflection_topics', next);
      broadcastRealtimeUpdate('UPDATE_REFLECTIONS', next);
      return next;
    });
    saveReflectionToFirestore(withOwner);
  };

  const handleDeleteReflectionTopic = (topicId: string) => {
    setReflectionTopics((prev) => {
      const next = prev.filter((t) => t.id !== topicId);
      safeSetItem('hw_box_reflection_topics', next);
      broadcastRealtimeUpdate('UPDATE_REFLECTIONS', next);
      return next;
    });
    deleteDocumentFromFirestore(REFLECTIONS_COLLECTION, topicId);
  };

  /* ---------- Whiteboard Handlers ---------- */
  const handleStartWhiteboardSession = (sessionData: {
    title: string;
    topicCategory?: string;
    promptQuestion: string;
    imageUrl?: string;
    targetClass: string;
  }) => {
    const newSession: WhiteboardSession = {
      id: `wb-session-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      teacherId: user.id,
      teacherName: user.name || 'คุณครู',
      authorTeacher: user.name || 'คุณครู',
      teacherAvatar: user.avatar || 'teacher-female-glasses',
      title: sessionData.title,
      topicCategory: sessionData.topicCategory || 'คำถามชวนคิดสะท้อนบทเรียน',
      promptQuestion: sessionData.promptQuestion,
      imageUrl: sessionData.imageUrl,
      targetClass: sessionData.targetClass,
      status: 'active',
      createdAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
    };

    setWhiteboardSessions((prev) => {
      // Mark any other active sessions of this teacher as ended, then prepend new one
      const updated = [
        newSession,
        ...prev.map((s) =>
          s.teacherId === user.id && s.status === 'active'
            ? { ...s, status: 'ended' as const, endedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.' }
            : s
        ),
      ];
      safeSetItem('hw_box_whiteboard_sessions', updated);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_SESSIONS', updated);
      return updated;
    });

    saveWhiteboardSessionToFirestore(newSession);
    triggerFestiveConfetti();
  };

  const handleEndWhiteboardSession = (sessionId: string) => {
    setWhiteboardSessions((prev) => {
      const next = prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              status: 'ended' as const,
              endedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
            }
          : s
      );
      safeSetItem('hw_box_whiteboard_sessions', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_SESSIONS', next);
      const target = next.find((s) => s.id === sessionId);
      if (target) saveWhiteboardSessionToFirestore(target);
      return next;
    });
  };

  const handleDeleteWhiteboardSession = (sessionId: string) => {
    setWhiteboardSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      safeSetItem('hw_box_whiteboard_sessions', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_SESSIONS', next);
      return next;
    });
    deleteDocumentFromFirestore(WHITEBOARD_SESSIONS_COLLECTION, sessionId);

    setWhiteboardMessages((prev) => {
      const toDelete = prev.filter((m) => m.sessionId === sessionId);
      toDelete.forEach((m) => deleteDocumentFromFirestore(WHITEBOARD_MESSAGES_COLLECTION, m.id));
      const next = prev.filter((m) => m.sessionId !== sessionId);
      safeSetItem('hw_box_whiteboard_messages', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_MESSAGES', next);
      return next;
    });
  };

  const handleClearEndedWhiteboardSessions = () => {
    const toDeleteSessions = whiteboardSessions.filter(
      (s) => s.teacherId === user.id && s.status === 'ended'
    );
    if (toDeleteSessions.length === 0) return;
    const toDeleteIds = new Set(toDeleteSessions.map((s) => s.id));

    setWhiteboardSessions((prev) => {
      const next = prev.filter((s) => !toDeleteIds.has(s.id));
      safeSetItem('hw_box_whiteboard_sessions', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_SESSIONS', next);
      return next;
    });

    toDeleteSessions.forEach((s) => {
      deleteDocumentFromFirestore(WHITEBOARD_SESSIONS_COLLECTION, s.id);
    });

    setWhiteboardMessages((prev) => {
      const toDeleteMsgs = prev.filter((m) => toDeleteIds.has(m.sessionId));
      toDeleteMsgs.forEach((m) => deleteDocumentFromFirestore(WHITEBOARD_MESSAGES_COLLECTION, m.id));
      const next = prev.filter((m) => !toDeleteIds.has(m.sessionId));
      safeSetItem('hw_box_whiteboard_messages', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_MESSAGES', next);
      return next;
    });
  };

  const handleSendWhiteboardMessage = (data: {
    sessionId: string;
    text: string;
    imageUrl?: string;
  }) => {
    const isStudent = user.role === 'student';
    const newMsg: WhiteboardMessage = {
      id: `wb-msg-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      sessionId: data.sessionId,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      senderAvatar: user.avatar,
      senderClass: user.classRoom,
      senderNo: user.studentNo,
      text: data.text,
      imageUrl: data.imageUrl,
      createdAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
      timestamp: Date.now(),
    };

    setWhiteboardMessages((prev) => {
      const next = [...prev, newMsg];
      safeSetItem('hw_box_whiteboard_messages', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_MESSAGES', next);
      return next;
    });

    saveWhiteboardMessageToFirestore(newMsg);
  };

  const handleDeleteWhiteboardMessage = (messageId: string) => {
    setWhiteboardMessages((prev) => {
      const next = prev.filter((m) => m.id !== messageId);
      safeSetItem('hw_box_whiteboard_messages', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_MESSAGES', next);
      return next;
    });
    deleteDocumentFromFirestore(WHITEBOARD_MESSAGES_COLLECTION, messageId);
  };

  const handleUpdateWhiteboardSession = (updatedSession: WhiteboardSession) => {
    setWhiteboardSessions((prev) => {
      const next = prev.map((s) => (s.id === updatedSession.id ? updatedSession : s));
      safeSetItem('hw_box_whiteboard_sessions', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_SESSIONS', next);
      return next;
    });
    saveWhiteboardSessionToFirestore(updatedSession);
  };

  const handleEditWhiteboardMessage = (messageId: string, updatedText: string) => {
    setWhiteboardMessages((prev) => {
      const next = prev.map((m) => {
        if (m.id === messageId) {
          return {
            ...m,
            text: updatedText,
            isEdited: true,
            editedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
          };
        }
        return m;
      });
      safeSetItem('hw_box_whiteboard_messages', next);
      broadcastRealtimeUpdate('UPDATE_WHITEBOARD_MESSAGES', next);
      const target = next.find((m) => m.id === messageId);
      if (target) {
        saveWhiteboardMessageToFirestore(target);
      }
      return next;
    });
  };

  /* ---------- Google Sheets auto-sync ---------- */
  useEffect(() => {
    const config = getGoogleSheetsConfig();
    if (!config.webAppUrl || !config.autoSync) return;

    const timer = setTimeout(async () => {
      try {
        const payload: SyncPayload = {
          action: 'sync_all',
          timestamp: new Date().toLocaleString('th-TH'),
          studentRecords: studentRecords.map((s) => ({
            studentId: s.id,
            studentName: s.name,
            studentClass: s.classRoom,
            studentNo: s.studentNo,
            totalStars: s.totalStars,
            homeworkCompletedCount: s.homeworkCompletedCount,
            totalHomeworkScore: s.totalHomeworkScore,
            quizCompletedCount: s.quizCompletedCount,
            totalQuizScore: s.totalQuizScore,
          })),
          homeworkSubmissions: homeworkList.map((h) => ({
            homeworkId: h.id,
            title: h.title,
            subject: h.subject,
            studentName: h.studentName,
            studentClass: h.studentClass,
            studentNo: h.studentNo,
            status: h.status,
            score: h.score,
            maxScore: h.maxScore,
            submittedAt: h.submittedAt,
            feedback: h.feedback,
          })),
          examScores: examScores.map((e) => ({
            id: e.id,
            studentName: e.studentName,
            studentClass: e.studentClass,
            lessonTitle: e.lessonTitle,
            score: e.score,
            maxScore: e.maxScore,
            submittedAt: e.submittedAt,
          })),
          evaluations: evaluations.map((ev) => ({
            id: ev.id,
            topicTitle: ev.topicTitle,
            studentName: ev.studentName,
            studentClass: ev.studentClass,
            ratingStars: ev.ratingStars,
            improvementText: ev.improvementText,
            recommendationText: ev.recommendationText,
            submittedAt: ev.submittedAt,
          })),
        };

        const res = await sendToGoogleSheets(config.webAppUrl, payload);
        if (res.success) {
          saveGoogleSheetsConfig({
            ...config,
            lastSyncedAt: new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }),
            lastSyncStatus: 'success',
          });
        }
      } catch (err) {
        console.warn('Google Sheets auto-sync silent notice:', err);
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [studentRecords, homeworkList, examScores, evaluations]);

  /* ---------- Migration: Clean leftover sample data so teacher accounts only have teacher-added data ---------- */
  useEffect(() => {
    if (localStorage.getItem('hw_box_clean_teacher_v5') !== 'true') {
      localStorage.setItem('hw_box_clean_teacher_v5', 'true');
      const sampleTaskIds = new Set(sampleInitialAssignmentTasks.map((t) => t.id));
      const sampleHwIds = new Set(sampleInitialHomeworks.map((h) => h.id));
      const sampleEvalIds = new Set(sampleInitialEvaluations.map((e) => e.id));
      const sampleLessonIds = new Set(initialQuizLessons.map((l) => l.id));
      const sampleExamIds = new Set(sampleStudentExamScores.map((s) => s.id));
      const sampleStudentIds = new Set(sampleStudentRecords.map((s) => s.id));
      const sampleTopicIds = new Set(sampleReflectionTopics.map((t) => t.id));

      setAssignmentTasks((prev) => prev.filter((t) => !sampleTaskIds.has(t.id)));
      setHomeworkList((prev) => prev.filter((h) => !sampleHwIds.has(h.id)));
      setEvaluations((prev) => prev.filter((e) => !sampleEvalIds.has(e.id)));
      setLessons((prev) => prev.filter((l) => !sampleLessonIds.has(l.id)));
      setExamScores((prev) => prev.filter((s) => !sampleExamIds.has(s.id)));
      setStudentRecords((prev) => prev.filter((s) => !sampleStudentIds.has(s.id)));
      setReflectionTopics((prev) => prev.filter((t) => !sampleTopicIds.has(t.id)));
    }
  }, []);

  /* ---------- Seed 10 demo students across ม.2/1 and ม.2/2 for testing ---------- */
  useEffect(() => {
    if (localStorage.getItem('hw_box_seeded_demo_10_students_v1') !== 'true') {
      localStorage.setItem('hw_box_seeded_demo_10_students_v1', 'true');
      setStudentRecords((prev) => {
        const existingIds = new Set(prev.map((s) => s.id));
        const toAdd = demoTenStudents.filter((s) => !existingIds.has(s.id));
        if (toAdd.length === 0) return prev;
        const next = [...prev, ...toAdd];
        safeSetItem('hw_box_student_records', next);
        broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
        return next;
      });
    }
  }, []);

  /* ---------- Stickers ---------- */
  const checkAndUnlockSticker = useCallback((stickerId: string) => {
    setStickers((prev) => {
      const target = prev.find((s) => s.id === stickerId);
      if (target && !target.isUnlocked) {
        return prev.map((s) =>
          s.id === stickerId
            ? { ...s, isUnlocked: true, unlockedAt: new Date().toLocaleDateString('th-TH') }
            : s
        );
      }
      return prev;
    });
  }, []);

  // ซิงก์รายการสติกเกอร์ให้ตรงกับบัญชีที่เข้าสู่ระบบปัจจุบันเสมอ (ไม่นำสติกเกอร์ของบัญชีอื่นมาปน)
  useEffect(() => {
    const unlockedSet = new Set(user.unlockedStickers || []);
    setStickers(
      initialStickers.map((s) => ({
        ...s,
        isUnlocked: unlockedSet.has(s.id),
      }))
    );
  }, [user.id, user.unlockedStickers]);

  useEffect(() => {
    if (user.role !== 'student') return;
    const myHws = homeworkList.filter((h) => h.studentId === user.id);
    const myEvals = evaluations.filter((e) => e.studentId === user.id);
    if (myHws.length >= 1) checkAndUnlockSticker('first-step');
    if (myEvals.some((e) => e.overallRating === 5 || e.ratingStars === 5)) checkAndUnlockSticker('super-critic');
    if (user.totalStars >= 100) checkAndUnlockSticker('century-star');
    if (myHws.length >= 3 && user.totalStars >= 200) checkAndUnlockSticker('homework-legend');
  }, [user.id, user.role, user.totalStars, homeworkList, evaluations, checkAndUnlockSticker]);

  /* ---------- Login (สำหรับ LoginView แบบเดิม) ---------- */
  const handleLogin = (newUser: UserProfile) => {
    setUser(newUser);
    setIsAuthenticated(true);
    safeSetItem('hw_box_logged_in', 'true');
    safeSetItem('hw_box_user', newUser);
    if (newUser.role === 'admin') {
      setActiveTab('admin_dashboard');
    } else {
      setActiveTab('homework');
    }
    if (newUser.googleEmail) {
      safeSetItem('hw_box_saved_google_user', newUser);
      safeSetItem('hw_box_remember_login', 'true');
    }
    setRegisteredUsers((prev) => {
      const filtered = prev.filter((u) => u.id !== newUser.id);
      const updated = [newUser, ...filtered];
      safeSetItem('hw_box_registered_users', updated);
      return updated;
    });
    saveUserProfileToFirestore(newUser).catch((err) =>
      console.warn('saveUserProfileToFirestore background notice:', err)
    );

    if (newUser.role === 'student') {
      const newRecord: StudentRecord = {
        id: newUser.id,
        name: newUser.name,
        studentIdCode: newUser.studentIdCode || 'STD-' + Math.floor(1000 + Math.random() * 9000),
        classRoom: newUser.classRoom || 'ห้อง 1',
        studentNo: newUser.studentNo || '01',
        avatar: newUser.avatar || 'student-boy-glasses',
        totalStars: newUser.totalStars || 100,
        unlockedStickers: newUser.unlockedStickers || ['first-step'],
        awardedBadges: [],
        homeworkCount: 0,
        quizScores: {},
      };
      setStudentRecords((prev) => {
        const index = prev.findIndex(
          (s) => s.id === newUser.id ||
            (newUser.studentIdCode && s.studentIdCode === newUser.studentIdCode)
        );
        let updated: StudentRecord[];
        if (index === -1) {
          updated = [...prev, newRecord];
        } else {
          updated = prev.map((s, idx) => {
            if (idx === index) {
              return {
                ...s,
                name: newUser.name || s.name,
                classRoom: newUser.classRoom || s.classRoom,
                studentNo: newUser.studentNo || s.studentNo,
                avatar: newUser.avatar || s.avatar,
                studentIdCode: newUser.studentIdCode || s.studentIdCode,
              };
            }
            return s;
          });
        }
        safeSetItem('hw_box_student_records', updated);
        broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', updated);
        return updated;
      });
      saveStudentRecordToFirestore(newRecord).catch((err) =>
        console.warn('saveStudentRecordToFirestore background notice:', err)
      );
    }
    triggerStarBurst();
  };

  /* ---------- Logout (ออกจาก Firebase แต่จำบัญชีที่เคยใช้งานไว้บนอุปกรณ์เพื่อให้กลับเข้าใช้ได้ทันที) ---------- */
  const handleLogout = async () => {
    if (user?.googleEmail) {
      const cleanEmail = user.googleEmail.trim().toLowerCase();
      const expectedId = `google-${cleanEmail.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
      const rememberedProfile: UserProfile = {
        ...user,
        id: user.id.startsWith('google-') ? user.id : expectedId,
        googleEmail: cleanEmail,
      };
      const existingList = safeGetItem<UserProfile[]>('hw_box_device_google_accounts', []);
      const filtered = Array.isArray(existingList)
        ? existingList.filter((u) => u.googleEmail?.trim().toLowerCase() !== cleanEmail)
        : [];
      safeSetItem('hw_box_device_google_accounts', [rememberedProfile, ...filtered]);
    }
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('signOut error:', e);
    }
    setIsAuthenticated(false);
    setAdminOriginUser(null);
    safeSetItem('hw_box_admin_origin_user', null);
    safeSetItem('hw_box_logged_in', 'false');
    safeSetItem('hw_box_remember_login', 'false');
    safeSetItem('hw_box_saved_google_user', null);
    safeSetItem('hw_box_user', null);
  };

  const handleAwardStars = (amount: number, _reason: string) => {
    setUser((prev) => ({ ...prev, totalStars: prev.totalStars + amount }));
  };

  const handleCreateAssignmentTask = (newTask: AssignmentTask) => {
    const taskWithOwner: AssignmentTask = {
      ...newTask,
      teacherId: newTask.teacherId || user.id,
      authorTeacher: newTask.authorTeacher || user.name,
    };
    setAssignmentTasks((prev) => {
      const next = [taskWithOwner, ...prev];
      broadcastRealtimeUpdate('UPDATE_TASKS', next);
      return next;
    });
    saveTaskToFirestore(taskWithOwner);
    triggerFestiveConfetti();
  };

  const handleUpdateAssignmentTask = (updatedTask: AssignmentTask) => {
    setAssignmentTasks((prev) => {
      const next = prev.map((t) => (t.id === updatedTask.id ? updatedTask : t));
      broadcastRealtimeUpdate('UPDATE_TASKS', next);
      return next;
    });
    saveTaskToFirestore(updatedTask);
  };

  const handleDeleteAssignmentTask = (taskId: string) => {
    setAssignmentTasks((prev) => {
      const next = prev.filter((t) => t.id !== taskId);
      broadcastRealtimeUpdate('UPDATE_TASKS', next);
      return next;
    });
    deleteDocumentFromFirestore(TASKS_COLLECTION, taskId);
  };

  const handleSubmitHomework = (newHw: Homework) => {
    setHomeworkList((prev) => {
      const next = [newHw, ...prev];
      broadcastRealtimeUpdate('UPDATE_HOMEWORKS', next);
      return next;
    });
    saveHomeworkToFirestore(newHw);
    handleAwardStars(50, 'ส่งชิ้นงานการบ้านเรียบร้อย (+50 ดาว)');
    setStudentRecords((prev) => {
      const next = prev.map((s) => (s.id === user.id ? { ...s, homeworkCount: s.homeworkCount + 1 } : s));
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });
  };

  const handleUpdateHomework = (updated: Homework) => {
    setHomeworkList((prev) => {
      const next = prev.map((h) => (h.id === updated.id ? updated : h));
      broadcastRealtimeUpdate('UPDATE_HOMEWORKS', next);
      return next;
    });
    saveHomeworkToFirestore(updated);
  };

  const handleDeleteHomework = (id: string) => {
    setHomeworkList((prev) => {
      const next = prev.filter((h) => h.id !== id);
      broadcastRealtimeUpdate('UPDATE_HOMEWORKS', next);
      return next;
    });
    deleteDocumentFromFirestore(HOMEWORKS_COLLECTION, id);
  };

  const handleSubmitEvaluation = (newEval: TeacherEvaluation) => {
    setEvaluations((prev) => {
      const existingIdx = prev.findIndex((e) => e.id === newEval.id);
      const next = existingIdx >= 0
        ? prev.map((item, idx) => (idx === existingIdx ? newEval : item))
        : [newEval, ...prev];
      safeSetItem('hw_box_evaluations', next);
      broadcastRealtimeUpdate('UPDATE_EVALUATIONS', next);
      return next;
    });
    saveEvaluationToFirestore(newEval);
    handleAwardStars(30, 'ส่งคำตอบมุมสะท้อนความคิด (+30 ดาว)');
  };

  const handleTeacherReply = (evalId: string, replyText: string) => {
    const repliedAt = new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
    let updatedEval: TeacherEvaluation | null = null;
    setEvaluations((prev) => {
      const next = prev.map((e) => {
        if (e.id === evalId) {
          const up = { ...e, teacherReply: replyText, teacherRepliedAt: repliedAt };
          updatedEval = up;
          return up;
        }
        return e;
      });
      broadcastRealtimeUpdate('UPDATE_EVALUATIONS', next);
      return next;
    });
    if (updatedEval) saveEvaluationToFirestore(updatedEval);
  };

  const handleDeleteEvaluation = (evalId: string) => {
    setEvaluations((prev) => {
      const next = prev.filter((e) => e.id !== evalId);
      broadcastRealtimeUpdate('UPDATE_EVALUATIONS', next);
      return next;
    });
    deleteDocumentFromFirestore(EVALUATIONS_COLLECTION, evalId);
  };

  const handleAwardStickerToStudent = (
    studentId: string,
    stickerId: string,
    stickerName: string,
    thaiTitle: string,
    icon: string,
    bonusStars: number,
    note: string
  ) => {
    const newBadge: AwardedBadgeItem = {
      id: 'badge-' + Date.now(),
      stickerId,
      stickerName,
      thaiTitle,
      icon,
      awardedAt: new Date().toLocaleDateString('th-TH'),
      awardedBy: user.name,
      note,
      starsAdded: bonusStars,
    };

    setStudentRecords((prev) => {
      const next = prev.map((std) => {
        if (std.id === studentId) {
          const has = std.unlockedStickers.includes(stickerId);
          return {
            ...std,
            totalStars: std.totalStars + bonusStars,
            unlockedStickers: has ? std.unlockedStickers : [...std.unlockedStickers, stickerId],
            awardedBadges: [newBadge, ...(std.awardedBadges || [])],
          };
        }
        return std;
      });
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });

    if (user.id === studentId) {
      setUser((prev) => ({
        ...prev,
        totalStars: prev.totalStars + bonusStars,
        unlockedStickers: prev.unlockedStickers.includes(stickerId)
          ? prev.unlockedStickers
          : [...prev.unlockedStickers, stickerId],
      }));
    }
  };

  const handleAddStudentRecord = (newStudent: StudentRecord) => {
    const withTeacher: StudentRecord = {
      ...newStudent,
      teacherId: newStudent.teacherId || user.id,
    };
    setStudentRecords((prev) => {
      const next = [withTeacher, ...prev];
      safeSetItem('hw_box_student_records', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });
    saveStudentRecordToFirestore(withTeacher);
  };

  const handleUpdateStudentRecord = (updatedStudent: StudentRecord) => {
    setStudentRecords((prev) => {
      const next = prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s));
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });
    saveStudentRecordToFirestore(updatedStudent);
    if (user.id === updatedStudent.id) {
      setUser((prev) => ({ ...prev, totalStars: updatedStudent.totalStars }));
    }
  };

  const handleDeleteStudentRecord = (studentId: string) => {
    setStudentRecords((prev) => {
      const next = prev.filter((s) => s.id !== studentId);
      safeSetItem('hw_box_student_records', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });
    deleteDocumentFromFirestore(STUDENT_RECORDS_COLLECTION, studentId);
  };

  const handleCreateLesson = (newLesson: QuizLesson) => {
    const lessonWithOwner: QuizLesson = {
      ...newLesson,
      teacherId: newLesson.teacherId || user.id,
      authorTeacher: newLesson.authorTeacher || user.name,
    };
    setLessons((prev) => {
      const next = [lessonWithOwner, ...prev];
      broadcastRealtimeUpdate('UPDATE_LESSONS', next);
      return next;
    });
    saveLessonToFirestore(lessonWithOwner);
    triggerFestiveConfetti();
  };

  const handleUpdateLesson = (updatedLesson: QuizLesson) => {
    setLessons((prev) => {
      const next = prev.map((l) => (l.id === updatedLesson.id ? updatedLesson : l));
      broadcastRealtimeUpdate('UPDATE_LESSONS', next);
      return next;
    });
    saveLessonToFirestore(updatedLesson);
  };

  const handleDeleteLesson = (lessonId: string) => {
    deletedLessonIdsRef.current.add(lessonId);
    setLessons((prev) => {
      const next = prev.filter((l) => l.id !== lessonId);
      safeSetItem('hw_box_lessons_single', next);
      safeSetItem('hw_box_lessons', next);
      broadcastRealtimeUpdate('UPDATE_LESSONS', next);
      return next;
    });
    deleteDocumentFromFirestore(LESSONS_COLLECTION, lessonId);
  };

  const handleFinishQuiz = (lessonId: string, score: number, _earnedStars: number) => {
    setLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              bestScore: Math.max(l.bestScore ?? 0, score),
              lastAttemptAt: new Date().toLocaleDateString('th-TH'),
            }
          : l
      )
    );

    const targetLesson = lessons.find((l) => l.id === lessonId);
    const lessonTitle =
      targetLesson?.title ||
      (lessonId === 'ev-technology'
        ? '1. เทคโนโลยีรถยนต์ไฟฟ้า (EV)'
        : '2. กลศาสตร์และกฎการเคลื่อนที่ (Physics)');
    const maxScore = targetLesson?.questions?.length || 10;

    const newScoreEntry: StudentExamScore = {
      id: 'exam-' + Date.now(),
      teacherId: targetLesson?.teacherId,
      studentId: user.id,
      studentName: user.name,
      studentNo: user.studentNo || '1',
      studentClass: user.classRoom || 'ห้อง 1',
      studentAvatar: user.avatar,
      lessonId,
      lessonTitle,
      score,
      maxScore,
      submittedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
    };

    setExamScores((prev) => {
      const next = [newScoreEntry, ...prev];
      broadcastRealtimeUpdate('UPDATE_EXAM_SCORES', next);
      return next;
    });
    saveExamScoreToFirestore(newScoreEntry);

    setStudentRecords((prev) => {
      const next = prev.map((s) => {
        if (s.id === user.id) {
          const updated: StudentRecord = {
            ...s,
            quizScores: {
              ...(s.quizScores || {}),
              [lessonId]: Math.max(s.quizScores?.[lessonId] ?? 0, score),
            },
          };
          saveStudentRecordToFirestore(updated);
          return updated;
        }
        return s;
      });
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });

    if (lessonId === 'ev-technology' && score >= 8) checkAndUnlockSticker('ev-master');
    if (score === 10) checkAndUnlockSticker('quiz-champion');
  };

  const handleUpdateUserProfile = (updatedUser: UserProfile) => {
    const prevRole = user.role;
    setUser(updatedUser);
    safeSetItem('hw_box_user', updatedUser);
    safeSetItem('hw_box_saved_google_user', updatedUser);
    if (updatedUser.role === 'admin' && prevRole !== 'admin') {
      setAdminOriginUser(null);
      safeSetItem('hw_box_admin_origin_user', null);
      setActiveTab('admin_dashboard');
    } else if (updatedUser.role !== 'admin' && prevRole === 'admin') {
      setActiveTab('homework');
    }
    saveUserProfileToFirestore(updatedUser).catch(() => {});
    if (updatedUser.googleEmail) {
      const cleanEmail = updatedUser.googleEmail.trim().toLowerCase();
      const deviceList = safeGetItem<UserProfile[]>('hw_box_device_google_accounts', []);
      if (Array.isArray(deviceList)) {
        const filtered = deviceList.filter(
          (u) => u.googleEmail?.trim().toLowerCase() !== cleanEmail && u.id !== updatedUser.id
        );
        safeSetItem('hw_box_device_google_accounts', [
          { ...updatedUser, googleEmail: cleanEmail },
          ...filtered,
        ]);
      }
    }
    setRegisteredUsers((prev) => {
      const exists = prev.some((u) => u.id === updatedUser.id);
      const next = exists
        ? prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
        : [updatedUser, ...prev];
      safeSetItem('hw_box_registered_users', next);
      return next;
    });

    if (updatedUser.role === 'student') {
      setStudentRecords((prev) => {
        const index = prev.findIndex(
          (rec) =>
            (updatedUser.studentIdCode && rec.studentIdCode === updatedUser.studentIdCode) ||
            rec.id === updatedUser.id ||
            rec.studentNo === updatedUser.studentNo
        );
        if (index >= 0) {
          const updatedList = [...prev];
          updatedList[index] = {
            ...updatedList[index],
            name: updatedUser.name,
            avatar: updatedUser.avatar,
            classRoom: updatedUser.classRoom,
            studentNo: updatedUser.studentNo,
          };
          saveStudentRecordToFirestore(updatedList[index]);
          return updatedList;
        }
        return prev;
      });
    }
  };

  const handleDeleteOwnAccount = async (userId: string) => {
    const cleanEmail = user?.googleEmail?.trim().toLowerCase();
    deleteDocumentFromFirestore(USERS_COLLECTION, userId);
    deleteDocumentFromFirestore(STUDENT_RECORDS_COLLECTION, userId);

    setRegisteredUsers((prev) => {
      const next = prev.filter(
        (u) => u.id !== userId && (!cleanEmail || u.googleEmail?.trim().toLowerCase() !== cleanEmail)
      );
      safeSetItem('hw_box_registered_users', next);
      return next;
    });

    setStudentRecords((prev) => {
      const next = prev.filter((s) => s.id !== userId);
      safeSetItem('hw_box_student_records', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_RECORDS', next);
      return next;
    });

    const deviceList = safeGetItem<UserProfile[]>('hw_box_device_google_accounts', []);
    if (Array.isArray(deviceList)) {
      const nextDeviceList = deviceList.filter(
        (u) => u.id !== userId && (!cleanEmail || u.googleEmail?.trim().toLowerCase() !== cleanEmail)
      );
      safeSetItem('hw_box_device_google_accounts', nextDeviceList);
    }

    safeSetItem('hw_box_saved_google_user', null);
    safeSetItem('hw_box_user', null);
    safeSetItem('hw_box_logged_in', 'false');
    safeSetItem('hw_box_remember_login', 'false');
    setIsProfileModalOpen(false);
    setIsAuthenticated(false);

    try {
      await signOut(auth);
    } catch (e) {
      console.warn('signOut after account delete:', e);
    }
  };

  const handleAddHomework = (newHw: Homework) => {
    setHomeworkList((prev) => {
      const next = [newHw, ...prev];
      safeSetItem('hw_box_homeworks', next);
      broadcastRealtimeUpdate('UPDATE_HOMEWORKS', next);
      return next;
    });
    saveHomeworkToFirestore(newHw);
    triggerFestiveConfetti();
  };

  const handleAddUser = (newUser: UserProfile) => {
    setRegisteredUsers((prev) => {
      const next = [newUser, ...prev.filter((u) => u.id !== newUser.id)];
      safeSetItem('hw_box_registered_users', next);
      return next;
    });
    saveUserProfileToFirestore(newUser).catch(() => {});
    if (newUser.role === 'student') {
      const newRec: StudentRecord = {
        id: newUser.id,
        name: newUser.name,
        studentIdCode: newUser.studentIdCode || `STD-${Math.floor(1000 + Math.random() * 9000)}`,
        classRoom: newUser.classRoom || 'ห้อง 1',
        studentNo: newUser.studentNo || '01',
        avatar: newUser.avatar || 'student-boy-glasses',
        totalStars: newUser.totalStars || 100,
        unlockedStickers: newUser.unlockedStickers || ['first-step'],
        awardedBadges: [],
        homeworkCount: 0,
        quizScores: {},
      };
      handleAddStudentRecord(newRec);
    }
    triggerFestiveConfetti();
  };

  const handleUpdateUser = (updatedUser: UserProfile) => {
    setRegisteredUsers((prev) => {
      const next = prev.map((u) => (u.id === updatedUser.id ? updatedUser : u));
      safeSetItem('hw_box_registered_users', next);
      return next;
    });
    saveUserProfileToFirestore(updatedUser).catch(() => {});
    if (updatedUser.googleEmail) {
      const cleanEmail = updatedUser.googleEmail.trim().toLowerCase();
      const deviceList = safeGetItem<UserProfile[]>('hw_box_device_google_accounts', []);
      if (Array.isArray(deviceList)) {
        const filtered = deviceList.filter(
          (u) => u.googleEmail?.trim().toLowerCase() !== cleanEmail && u.id !== updatedUser.id
        );
        safeSetItem('hw_box_device_google_accounts', [
          { ...updatedUser, googleEmail: cleanEmail },
          ...filtered,
        ]);
      }
    }
    if (user.id === updatedUser.id) {
      setUser(updatedUser);
      safeSetItem('hw_box_user', updatedUser);
    }
    if (updatedUser.role === 'student') {
      setStudentRecords((prev) =>
        prev.map((s) => {
          if (s.id === updatedUser.id) {
            const up: StudentRecord = {
              ...s,
              name: updatedUser.name,
              classRoom: updatedUser.classRoom,
              studentNo: updatedUser.studentNo,
              avatar: updatedUser.avatar,
              studentIdCode: updatedUser.studentIdCode || s.studentIdCode,
            };
            saveStudentRecordToFirestore(up);
            return up;
          }
          return s;
        })
      );
    }
  };

  const handleDeleteUser = (userId: string) => {
    setRegisteredUsers((prev) => {
      const target = prev.find((u) => u.id === userId);
      const targetEmail = target?.googleEmail?.trim().toLowerCase();
      const deviceList = safeGetItem<UserProfile[]>('hw_box_device_google_accounts', []);
      if (Array.isArray(deviceList)) {
        safeSetItem(
          'hw_box_device_google_accounts',
          deviceList.filter(
            (u) => u.id !== userId && (!targetEmail || u.googleEmail?.trim().toLowerCase() !== targetEmail)
          )
        );
      }
      const next = prev.filter((u) => u.id !== userId);
      safeSetItem('hw_box_registered_users', next);
      return next;
    });
    setStudentRecords((prev) => {
      const next = prev.filter((s) => s.id !== userId);
      safeSetItem('hw_box_student_records', next);
      return next;
    });
    deleteDocumentFromFirestore(USERS_COLLECTION, userId);
    deleteDocumentFromFirestore(STUDENT_RECORDS_COLLECTION, userId);
  };

  const handleUpdateUserRole = (userId: string, newRole: UserRole) => {
    setRegisteredUsers((prev) => {
      const next = prev.map((u) => {
        if (u.id === userId) {
          const up = { ...u, role: newRole };
          saveUserProfileToFirestore(up).catch(() => {});
          return up;
        }
        return u;
      });
      safeSetItem('hw_box_registered_users', next);
      return next;
    });
    if (user.id === userId) {
      setUser((prev) => ({ ...prev, role: newRole }));
    }
  };

  const handleAddExamScore = (newScore: StudentExamScore) => {
    setExamScores((prev) => {
      const next = [newScore, ...prev];
      safeSetItem('hw_box_exam_scores', next);
      broadcastRealtimeUpdate('UPDATE_EXAM_SCORES', next);
      return next;
    });
    saveExamScoreToFirestore(newScore);
  };

  const handleUpdateExamScore = (updatedScore: StudentExamScore) => {
    setExamScores((prev) => {
      const next = prev.map((s) => (s.id === updatedScore.id ? updatedScore : s));
      safeSetItem('hw_box_exam_scores', next);
      broadcastRealtimeUpdate('UPDATE_EXAM_SCORES', next);
      return next;
    });
    saveExamScoreToFirestore(updatedScore);
  };

  const handleDeleteExamScore = (scoreId: string) => {
    setExamScores((prev) => {
      const next = prev.filter((s) => s.id !== scoreId);
      safeSetItem('hw_box_exam_scores', next);
      broadcastRealtimeUpdate('UPDATE_EXAM_SCORES', next);
      return next;
    });
    deleteDocumentFromFirestore(EXAM_SCORES_COLLECTION, scoreId);
  };

  const handleAddSubjectScore = (newScore: SubjectScore) => {
    setSubjectScores((prev) => {
      const next = [newScore, ...prev];
      safeSetItem('hw_box_subject_scores', next);
      broadcastRealtimeUpdate('UPDATE_SUBJECT_SCORES', next);
      return next;
    });
    saveSubjectScoreToFirestore(newScore);
  };

  const handleUpdateSubjectScore = (updatedScore: SubjectScore) => {
    setSubjectScores((prev) => {
      const next = prev.map((s) => (s.id === updatedScore.id ? updatedScore : s));
      safeSetItem('hw_box_subject_scores', next);
      broadcastRealtimeUpdate('UPDATE_SUBJECT_SCORES', next);
      return next;
    });
    saveSubjectScoreToFirestore(updatedScore);
  };

  const handleDeleteSubjectScore = (scoreId: string) => {
    setSubjectScores((prev) => {
      const next = prev.filter((s) => s.id !== scoreId);
      safeSetItem('hw_box_subject_scores', next);
      broadcastRealtimeUpdate('UPDATE_SUBJECT_SCORES', next);
      return next;
    });
    deleteDocumentFromFirestore(SUBJECT_SCORES_COLLECTION, scoreId);
  };

  const handleAddAssessmentPlan = (newPlan: AssessmentPlan) => {
    setAssessmentPlans((prev) => {
      const next = [newPlan, ...prev];
      safeSetItem('hw_box_assessment_plans', next);
      broadcastRealtimeUpdate('UPDATE_ASSESSMENT_PLANS', next);
      return next;
    });
    saveAssessmentPlanToFirestore(newPlan);
  };

  const handleUpdateAssessmentPlan = (updatedPlan: AssessmentPlan) => {
    setAssessmentPlans((prev) => {
      const next = prev.map((p) => (p.id === updatedPlan.id ? updatedPlan : p));
      safeSetItem('hw_box_assessment_plans', next);
      broadcastRealtimeUpdate('UPDATE_ASSESSMENT_PLANS', next);
      return next;
    });
    saveAssessmentPlanToFirestore(updatedPlan);
  };

  const handleDeleteAssessmentPlan = (planId: string) => {
    setAssessmentPlans((prev) => {
      const next = prev.filter((p) => p.id !== planId);
      safeSetItem('hw_box_assessment_plans', next);
      broadcastRealtimeUpdate('UPDATE_ASSESSMENT_PLANS', next);
      return next;
    });
    deleteDocumentFromFirestore(ASSESSMENT_PLANS_COLLECTION, planId);

    setStudentAssessments((prev) => {
      const removed = prev.filter((r) => r.planId === planId);
      removed.forEach((r) => deleteDocumentFromFirestore(STUDENT_ASSESSMENTS_COLLECTION, r.id));
      const next = prev.filter((r) => r.planId !== planId);
      safeSetItem('hw_box_student_assessments', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_ASSESSMENTS', next);
      return next;
    });
  };

  const handleAddStudentAssessment = (newRecord: StudentAssessmentRecord) => {
    setStudentAssessments((prev) => {
      const next = [newRecord, ...prev];
      safeSetItem('hw_box_student_assessments', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_ASSESSMENTS', next);
      return next;
    });
    saveStudentAssessmentToFirestore(newRecord);
  };

  const handleUpdateStudentAssessment = (updatedRecord: StudentAssessmentRecord) => {
    setStudentAssessments((prev) => {
      const next = prev.map((r) => (r.id === updatedRecord.id ? updatedRecord : r));
      safeSetItem('hw_box_student_assessments', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_ASSESSMENTS', next);
      return next;
    });
    saveStudentAssessmentToFirestore(updatedRecord);
  };

  const handleDeleteStudentAssessment = (recordId: string) => {
    setStudentAssessments((prev) => {
      const next = prev.filter((r) => r.id !== recordId);
      safeSetItem('hw_box_student_assessments', next);
      broadcastRealtimeUpdate('UPDATE_STUDENT_ASSESSMENTS', next);
      return next;
    });
    deleteDocumentFromFirestore(STUDENT_ASSESSMENTS_COLLECTION, recordId);
  };

  const handleAddTeachingSchedule = (newSchedule: TeachingSchedule) => {
    setTeachingSchedules((prev) => {
      const next = [newSchedule, ...prev];
      safeSetItem('hw_box_teaching_schedules', next);
      broadcastRealtimeUpdate('UPDATE_TEACHING_SCHEDULES', next);
      return next;
    });
    saveTeachingScheduleToFirestore(newSchedule);
  };

  const handleUpdateTeachingSchedule = (updatedSchedule: TeachingSchedule) => {
    setTeachingSchedules((prev) => {
      const next = prev.map((s) => (s.id === updatedSchedule.id ? updatedSchedule : s));
      safeSetItem('hw_box_teaching_schedules', next);
      broadcastRealtimeUpdate('UPDATE_TEACHING_SCHEDULES', next);
      return next;
    });
    saveTeachingScheduleToFirestore(updatedSchedule);
  };

  const handleDeleteTeachingSchedule = (scheduleId: string) => {
    setTeachingSchedules((prev) => {
      const next = prev.filter((s) => s.id !== scheduleId);
      safeSetItem('hw_box_teaching_schedules', next);
      broadcastRealtimeUpdate('UPDATE_TEACHING_SCHEDULES', next);
      return next;
    });
    deleteDocumentFromFirestore(TEACHING_SCHEDULES_COLLECTION, scheduleId);
  };

  const handleUpdateEvaluation = (updatedEval: TeacherEvaluation) => {
    setEvaluations((prev) => {
      const next = prev.map((e) => (e.id === updatedEval.id ? updatedEval : e));
      safeSetItem('hw_box_evaluations', next);
      broadcastRealtimeUpdate('UPDATE_EVALUATIONS', next);
      return next;
    });
    saveEvaluationToFirestore(updatedEval);
  };

  const handleRegisterStudent = (newRecord: StudentRecord, newUser: UserProfile) => {
    setStudentRecords((prev) => {
      const idx = prev.findIndex(
        (s) => s.id === newRecord.id ||
          (newRecord.studentIdCode && s.studentIdCode === newRecord.studentIdCode)
      );
      let updated: StudentRecord[];
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = { ...updated[idx], ...newRecord };
      } else {
        updated = [newRecord, ...prev];
      }
      safeSetItem('hw_box_student_records', updated);
      return updated;
    });
    handleLogin(newUser);
  };

  /* ---------- Scoped Data per Teacher Account & Classrooms ---------- */
  /* ---------- Scoped Data per Teacher & Admin Account & Classrooms (Optimized with useMemo) ---------- */
  const isTeacherRole = user.role === 'teacher' || user.role === 'admin';
  const isAdminRole = user.role === 'admin';

  const visibleAssignmentTasks = useMemo(() => {
    if (isAdminRole) return assignmentTasks;
    return isTeacherRole
      ? assignmentTasks.filter(
          (t) => t.teacherId === user.id || (!t.teacherId && t.authorTeacher === user.name)
        )
      : assignmentTasks;
  }, [isAdminRole, isTeacherRole, assignmentTasks, user.id, user.name]);

  const teacherTaskIds = useMemo(() => {
    return new Set(visibleAssignmentTasks.map((t) => t.id));
  }, [visibleAssignmentTasks]);

  const visibleLessons = useMemo(() => {
    if (isAdminRole) return lessons;
    if (isTeacherRole) {
      return lessons.filter(
        (l) => l.teacherId === user.id || (!l.teacherId && l.authorTeacher === user.name)
      );
    }
    // Pre-group student's exam scores by lessonId for fast O(1) retrieval
    const scoreMap = new Map<string, StudentExamScore[]>();
    for (let i = 0; i < examScores.length; i++) {
      const s = examScores[i];
      if (s.studentId === user.id) {
        let arr = scoreMap.get(s.lessonId);
        if (!arr) {
          arr = [];
          scoreMap.set(s.lessonId, arr);
        }
        arr.push(s);
      }
    }
    return lessons.map((l) => {
      const myAttempts = scoreMap.get(l.id);
      let myBest: number | undefined = undefined;
      let myLast: string | undefined = undefined;
      if (myAttempts && myAttempts.length > 0) {
        myBest = myAttempts.reduce((max, a) => Math.max(max, a.score), 0);
        myLast = myAttempts[0]?.submittedAt;
      }
      return {
        ...l,
        bestScore: myBest,
        lastAttemptAt: myLast,
      };
    });
  }, [isAdminRole, isTeacherRole, lessons, examScores, user.id, user.name]);

  const teacherLessonIds = useMemo(() => {
    return new Set(visibleLessons.map((l) => l.id));
  }, [visibleLessons]);

  const visibleReflectionTopics = useMemo(() => {
    if (isAdminRole) return reflectionTopics;
    return isTeacherRole
      ? reflectionTopics.filter(
          (t) => t.teacherId === user.id || (!t.teacherId && t.authorTeacher === user.name)
        )
      : reflectionTopics;
  }, [isAdminRole, isTeacherRole, reflectionTopics, user.id, user.name]);

  const teacherTopicIds = useMemo(() => {
    return new Set(visibleReflectionTopics.map((t) => t.id));
  }, [visibleReflectionTopics]);

  const teacherAddedStudents = useMemo(() => {
    return isTeacherRole
      ? studentRecords.filter((s) => s.teacherId === user.id)
      : [];
  }, [isTeacherRole, studentRecords, user.id]);

  const teacherHasAddedContent = useMemo(() => {
    return (
      visibleAssignmentTasks.length > 0 ||
      visibleLessons.length > 0 ||
      visibleReflectionTopics.length > 0 ||
      teacherAddedStudents.length > 0 ||
      (Array.isArray(user.teachingClasses) &&
        user.teachingClasses.some((c) => c && c.trim() !== '' && c.trim() !== 'ทุกห้อง'))
    );
  }, [
    visibleAssignmentTasks.length,
    visibleLessons.length,
    visibleReflectionTopics.length,
    teacherAddedStudents.length,
    user.teachingClasses,
  ]);

  const teacherClassrooms = useMemo(() => {
    if (!isTeacherRole || !teacherHasAddedContent) return [] as string[];
    const set = new Set<string>();
    const addRoomRaw = (raw?: string) => {
      if (!raw) return;
      raw.split(',').forEach((part) => {
        const clean = part.trim();
        if (clean && clean !== 'ทุกห้อง' && clean !== 'all') {
          set.add(clean);
        }
      });
    };
    (user.teachingClasses || []).forEach(addRoomRaw);
    visibleAssignmentTasks.forEach((t) => addRoomRaw(t.targetClass));
    visibleLessons.forEach((l) => addRoomRaw(l.targetClass));
    visibleReflectionTopics.forEach((t) => addRoomRaw(t.targetClass));
    teacherAddedStudents.forEach((s) => addRoomRaw(s.classRoom));
    return Array.from(set);
  }, [
    isTeacherRole,
    teacherHasAddedContent,
    user.teachingClasses,
    visibleAssignmentTasks,
    visibleLessons,
    visibleReflectionTopics,
    teacherAddedStudents,
  ]);

  const matchesTeacherClassroom = useCallback(
    (studentClass?: string) => {
      if (!studentClass || teacherClassrooms.length === 0) return false;
      return teacherClassrooms.some((room) => isClassMatching(studentClass, room));
    },
    [teacherClassrooms]
  );

  const visibleHomeworkList = useMemo(() => {
    if (isAdminRole) return homeworkList;
    return isTeacherRole
      ? homeworkList.filter(
          (h) =>
            h.teacherId === user.id ||
            (h.taskId && teacherTaskIds.has(h.taskId)) ||
            matchesTeacherClassroom(h.studentClass)
        )
      : homeworkList.filter(
          (h) =>
            h.studentId === user.id ||
            isClassMatching(user.classRoom, h.studentClass) ||
            (h.taskId &&
              visibleAssignmentTasks.some(
                (t) => t.id === h.taskId && isClassMatching(user.classRoom, t.targetClass)
              ))
        );
  }, [
    isAdminRole,
    isTeacherRole,
    homeworkList,
    user.id,
    user.classRoom,
    teacherTaskIds,
    matchesTeacherClassroom,
    visibleAssignmentTasks,
  ]);

  const visibleExamScores = useMemo(() => {
    if (isAdminRole) return examScores;
    return isTeacherRole
      ? examScores.filter(
          (s) =>
            s.teacherId === user.id ||
            teacherLessonIds.has(s.lessonId) ||
            matchesTeacherClassroom(s.studentClass)
        )
      : examScores.filter((s) => s.studentId === user.id);
  }, [isAdminRole, isTeacherRole, examScores, user.id, teacherLessonIds, matchesTeacherClassroom]);

  const visibleEvaluations = useMemo(() => {
    if (isAdminRole) return evaluations;
    return isTeacherRole
      ? evaluations.filter(
          (e) =>
            e.teacherId === user.id ||
            (e.topicId && teacherTopicIds.has(e.topicId))
        )
      : evaluations.filter(
          (e) =>
            e.studentId === user.id ||
            (e.studentClass && isClassMatching(user.classRoom, e.studentClass)) ||
            (!e.studentClass && (e.topicId ? teacherTopicIds.has(e.topicId) : true))
        );
  }, [isAdminRole, isTeacherRole, evaluations, user.id, user.classRoom, teacherTopicIds]);

  const teacherInteractedStudentIds = useMemo(() => {
    const set = new Set<string>();
    visibleHomeworkList.forEach((h) => set.add(h.studentId));
    visibleExamScores.forEach((s) => set.add(s.studentId));
    visibleEvaluations.forEach((e) => set.add(e.studentId));
    return set;
  }, [visibleHomeworkList, visibleExamScores, visibleEvaluations]);

  const visibleStudentRecords = useMemo(() => {
    const baseList = isAdminRole
      ? studentRecords
      : isTeacherRole
      ? studentRecords.filter(
          (s) =>
            s.teacherId === user.id ||
            s.id.startsWith('demo-std-') ||
            teacherInteractedStudentIds.has(s.id) ||
            matchesTeacherClassroom(s.classRoom)
        )
      : studentRecords;

    const map = new Map<string, StudentRecord>();
    baseList.forEach((s) => map.set(s.id, { ...s }));

    const ensureStudentFromActivity = (
      studentId: string,
      studentName: string,
      studentClass: string,
      studentNo?: string,
      studentAvatar?: string
    ) => {
      if (!studentId && !studentName) return;
      const existing =
        (studentId && map.get(studentId)) ||
        Array.from(map.values()).find(
          (s) =>
            s.name.toLowerCase() === (studentName || '').toLowerCase() &&
            isClassMatching(s.classRoom, studentClass)
        );
      if (!existing) {
        const id = studentId || `std-${studentName}-${studentClass}`;
        const cleanClass = studentClass || teacherClassrooms[0] || 'ม.2/1';
        const cleanNo = studentNo || String(map.size + 1);
        map.set(id, {
          id,
          teacherId: user.id,
          name: studentName || 'นักเรียน',
          studentIdCode: `STD-${cleanClass.replace(/[^0-9]/g, '') || '201'}${String(cleanNo).padStart(2, '0')}`,
          classRoom: cleanClass,
          studentNo: String(cleanNo),
          avatar: studentAvatar || 'student-boy-glasses',
          totalStars: 100,
          unlockedStickers: ['first-step'],
          awardedBadges: [],
          homeworkCount: 0,
          quizScores: {},
        });
      }
    };

    if (!isTeacherRole || teacherHasAddedContent || teacherInteractedStudentIds.size > 0) {
      visibleHomeworkList.forEach((h) =>
        ensureStudentFromActivity(h.studentId, h.studentName, h.studentClass, h.studentNo, h.studentAvatar)
      );
      visibleExamScores.forEach((s) =>
        ensureStudentFromActivity(s.studentId, s.studentName, s.studentClass, s.studentNo, s.studentAvatar)
      );
      visibleEvaluations.forEach((e) =>
        ensureStudentFromActivity(e.studentId, e.studentName, e.studentClass, e.studentNo, e.studentAvatar)
      );
    }

    // Pre-group by studentId and studentName for fast O(1) aggregations
    const hwByStudent = new Map<string, Homework[]>();
    for (let i = 0; i < visibleHomeworkList.length; i++) {
      const h = visibleHomeworkList[i];
      const keyId = h.studentId;
      const keyName = h.studentName?.toLowerCase();
      if (keyId) {
        let arr = hwByStudent.get(keyId);
        if (!arr) { arr = []; hwByStudent.set(keyId, arr); }
        arr.push(h);
      }
      if (keyName && keyName !== keyId) {
        let arr = hwByStudent.get(keyName);
        if (!arr) { arr = []; hwByStudent.set(keyName, arr); }
        arr.push(h);
      }
    }

    const examByStudent = new Map<string, StudentExamScore[]>();
    for (let i = 0; i < visibleExamScores.length; i++) {
      const e = visibleExamScores[i];
      const keyId = e.studentId;
      const keyName = e.studentName?.toLowerCase();
      if (keyId) {
        let arr = examByStudent.get(keyId);
        if (!arr) { arr = []; examByStudent.set(keyId, arr); }
        arr.push(e);
      }
      if (keyName && keyName !== keyId) {
        let arr = examByStudent.get(keyName);
        if (!arr) { arr = []; examByStudent.set(keyName, arr); }
        arr.push(e);
      }
    }

    const evalByStudent = new Map<string, TeacherEvaluation[]>();
    for (let i = 0; i < visibleEvaluations.length; i++) {
      const ev = visibleEvaluations[i];
      const keyId = ev.studentId;
      const keyName = ev.studentName?.toLowerCase();
      if (keyId) {
        let arr = evalByStudent.get(keyId);
        if (!arr) { arr = []; evalByStudent.set(keyId, arr); }
        arr.push(ev);
      }
      if (keyName && keyName !== keyId) {
        let arr = evalByStudent.get(keyName);
        if (!arr) { arr = []; evalByStudent.set(keyName, arr); }
        arr.push(ev);
      }
    }

    return Array.from(map.values()).map((student) => {
      const nameKey = student.name.toLowerCase();
      const myHws = hwByStudent.get(student.id) || (nameKey ? hwByStudent.get(nameKey) : undefined) || [];
      const myExams = examByStudent.get(student.id) || (nameKey ? examByStudent.get(nameKey) : undefined) || [];
      const myEvals = evalByStudent.get(student.id) || (nameKey ? evalByStudent.get(nameKey) : undefined) || [];

      const computedQuizScores: Record<string, number> = { ...(student.quizScores || {}) };
      for (let i = 0; i < myExams.length; i++) {
        const ex = myExams[i];
        computedQuizScores[ex.lessonId] = Math.max(computedQuizScores[ex.lessonId] ?? 0, ex.score);
      }

      const realHwCount = Math.max(student.homeworkCount || 0, myHws.length);
      const activityStars =
        myHws.reduce((sum, h) => sum + (h.earnedStars || 50), 0) +
        myExams.reduce((sum, e) => sum + e.score * 10, 0) +
        myEvals.length * 20 +
        (student.awardedBadges || []).reduce((sum, b) => sum + (b.starsAdded || 0), 0);

      return {
        ...student,
        homeworkCount: realHwCount,
        quizScores: computedQuizScores,
        totalStars: Math.max(student.totalStars || 0, activityStars),
      };
    });
  }, [
    isTeacherRole,
    studentRecords,
    user.id,
    teacherInteractedStudentIds,
    matchesTeacherClassroom,
    teacherHasAddedContent,
    teacherClassrooms,
    visibleHomeworkList,
    visibleExamScores,
    visibleEvaluations,
  ]);

  const hasActiveReflectionLive = useMemo(() => {
    if (user.role === 'student') {
      return whiteboardSessions.some(
        (s) => s.status === 'active' && isClassMatching(user.classRoom, s.targetClass)
      );
    } else if (user.role === 'teacher') {
      return whiteboardSessions.some(
        (s) => s.status === 'active' && s.teacherId === user.id
      );
    }
    return false;
  }, [user.role, user.classRoom, user.id, whiteboardSessions]);

  const studentCalendarTasks = useMemo(() => {
    if (user.role !== 'student') return [] as AssignmentTask[];
    return visibleAssignmentTasks.filter((t) => isClassMatching(user.classRoom, t.targetClass));
  }, [user.role, user.classRoom, visibleAssignmentTasks]);

  const studentPendingTasksCount = useMemo(() => {
    if (user.role !== 'student') return 0;
    const mySubTaskIds = new Set(
      homeworkList.filter((h) => h.studentId === user.id && h.taskId).map((h) => h.taskId as string)
    );
    return studentCalendarTasks.filter((t) => !mySubTaskIds.has(t.id)).length;
  }, [user.role, user.id, homeworkList, studentCalendarTasks]);

  const visibleAssessmentPlans = useMemo(() => {
    if (isAdminRole) return assessmentPlans;
    if (user.role === 'teacher') {
      return assessmentPlans.filter((p) => p.teacherId === user.id || !p.teacherId);
    }
    return assessmentPlans.filter((p) => isClassMatching(user.classRoom, p.targetClass));
  }, [isAdminRole, user.role, user.id, user.classRoom, assessmentPlans]);

  const visibleStudentAssessments = useMemo(() => {
    if (isAdminRole) return studentAssessments;
    if (user.role === 'teacher') {
      return studentAssessments.filter((r) => r.teacherId === user.id || !r.teacherId);
    }
    const cleanMyName = (user.name || '').trim().toLowerCase();
    return studentAssessments.filter(
      (r) =>
        r.studentId === user.id ||
        (cleanMyName !== '' &&
          (r.studentName || '').trim().toLowerCase() === cleanMyName &&
          isClassMatching(user.classRoom, r.studentClass))
    );
  }, [isAdminRole, user.role, user.id, user.name, user.classRoom, studentAssessments]);

  const visibleTeachingSchedules = useMemo(() => {
    if (isAdminRole) return teachingSchedules;
    if (user.role === 'teacher') {
      return teachingSchedules.filter((s) => s.teacherId === user.id || !s.teacherId);
    }
    return teachingSchedules.filter((s) => isClassMatching(user.classRoom, s.targetClass));
  }, [isAdminRole, user.role, user.id, user.classRoom, teachingSchedules]);

  const adminSubTab = useMemo<
    'dashboard' | 'profile' | 'homework' | 'users' | 'tasks' | 'assessments' | 'reports'
  >(() => {
    switch (activeTab) {
      case 'admin_dashboard':
      case 'dashboard':
      case 'admin':
        return 'dashboard';
      case 'admin_profile':
        return 'profile';
      case 'admin_homework':
        return 'homework';
      case 'admin_users':
        return 'users';
      case 'admin_tasks':
        return 'tasks';
      case 'admin_assessments':
        return 'assessments';
      case 'admin_reports':
        return 'reports';
      default:
        return 'dashboard';
    }
  }, [activeTab]);

  /* ---------- Render ---------- */
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 font-['IBM_Plex_Sans_Thai','Plus_Jakarta_Sans',sans-serif]">
        กำลังตรวจสอบการเข้าสู่ระบบ...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginView
        onLogin={handleLogin}
        studentRecords={studentRecords}
        registeredUsers={registeredUsers}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row font-['IBM_Plex_Sans_Thai','Plus_Jakarta_Sans',sans-serif]">
      {/* Left Sidebar Navigation (Desktop fixed rail + Mobile top bar/drawer) */}
      <NavigationTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        onOpenProfileModal={() => {
          if (user.role === 'admin') {
            setActiveTab('admin_profile');
          } else {
            setIsProfileModalOpen(true);
          }
        }}
        pendingHomeworkCount={visibleHomeworkList.filter((h) => h.status === 'pending').length}
        hasActiveReflectionLive={hasActiveReflectionLive}
        calendarTaskCount={studentCalendarTasks.length}
        calendarPendingCount={studentPendingTasksCount}
      />

      {/* Right Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Header
          user={user}
          activeTab={activeTab}
          onLogout={handleLogout}
          onOpenGoogleSheets={user.role === 'teacher' ? () => setIsGoogleSheetsModalOpen(true) : undefined}
          onOpenProfileModal={() => {
            if (user.role === 'admin') {
              setActiveTab('admin_profile');
            } else {
              setIsProfileModalOpen(true);
            }
          }}
          onOpenAdminProfile={() => setActiveTab('admin_profile')}
          onOpenCloudModal={() => setIsCloudModalOpen(true)}
          onReturnToAdmin={
            adminOriginUser
              ? () => {
                  const origin = adminOriginUser;
                  setAdminOriginUser(null);
                  safeSetItem('hw_box_admin_origin_user', null);
                  setUser(origin);
                  safeSetItem('hw_box_user', origin);
                  setActiveTab('admin_dashboard');
                  triggerFestiveConfetti();
                }
              : undefined
          }
        />

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'homework' && user.role !== 'admin' && (
            <HomeworkView
              currentUser={user}
              homeworkList={visibleHomeworkList}
              assignmentTasks={visibleAssignmentTasks}
              studentRecords={visibleStudentRecords}
              preselectedTask={preselectedTaskForSubmit}
              onClearPreselectedTask={() => setPreselectedTaskForSubmit(null)}
              onSubmitHomework={handleSubmitHomework}
              onUpdateHomework={handleUpdateHomework}
              onDeleteHomework={handleDeleteHomework}
              onCreateAssignmentTask={handleCreateAssignmentTask}
              onUpdateAssignmentTask={handleUpdateAssignmentTask}
              onDeleteAssignmentTask={handleDeleteAssignmentTask}
              onAwardStars={handleAwardStars}
            />
          )}

          {activeTab === 'calendar' && user.role !== 'admin' && (
            <Suspense fallback={<ViewLoadingSkeleton />}>
              <HomeworkCalendarView
                currentUser={user}
                assignmentTasks={visibleAssignmentTasks}
                homeworkList={visibleHomeworkList}
                teachingSchedules={visibleTeachingSchedules}
                knownClassrooms={Array.from(
                  new Set([
                    ...teacherClassrooms,
                    ...studentRecords.map((s) => s.classRoom).filter(Boolean),
                    ...registeredUsers
                      .filter((u) => u.role === 'student' && u.classRoom)
                      .map((u) => u.classRoom),
                  ])
                )}
                onAddTeachingSchedule={handleAddTeachingSchedule}
                onUpdateTeachingSchedule={handleUpdateTeachingSchedule}
                onDeleteTeachingSchedule={handleDeleteTeachingSchedule}
                onGoToSubmitTask={(task) => {
                  setPreselectedTaskForSubmit(task);
                  setActiveTab('homework');
                }}
                onSubmitHomework={handleSubmitHomework}
                onUpdateHomework={handleUpdateHomework}
                onAwardStars={handleAwardStars}
              />
            </Suspense>
          )}

          {activeTab === 'grades' && user.role !== 'admin' && (
            <Suspense fallback={<ViewLoadingSkeleton />}>
              <SubjectScoresView
                currentUser={user}
                subjectScores={subjectScores}
                studentRecords={visibleStudentRecords}
                registeredUsers={registeredUsers}
                assignmentTasks={visibleAssignmentTasks}
                homeworkList={visibleHomeworkList}
                assessmentPlans={visibleAssessmentPlans}
                studentAssessments={visibleStudentAssessments}
                onAddSubjectScore={handleAddSubjectScore}
                onUpdateSubjectScore={handleUpdateSubjectScore}
                onDeleteSubjectScore={handleDeleteSubjectScore}
              />
            </Suspense>
          )}

          {(user.role === 'teacher' || user.role === 'admin') && activeTab === 'assessment' && (
            <Suspense fallback={<ViewLoadingSkeleton />}>
              <StudentAssessmentView
                currentUser={user}
                assessmentPlans={visibleAssessmentPlans}
                studentAssessments={visibleStudentAssessments}
                studentRecords={visibleStudentRecords}
                registeredUsers={registeredUsers}
                onAddPlan={handleAddAssessmentPlan}
                onUpdatePlan={handleUpdateAssessmentPlan}
                onDeletePlan={handleDeleteAssessmentPlan}
                onAddStudentAssessment={handleAddStudentAssessment}
                onUpdateStudentAssessment={handleUpdateStudentAssessment}
                onDeleteStudentAssessment={handleDeleteStudentAssessment}
              />
            </Suspense>
          )}

          {user.role === 'admin' && (
            <Suspense fallback={<ViewLoadingSkeleton />}>
              <AdminView
                currentUser={user}
                currentSubTab={adminSubTab}
                onSelectSubTab={(tab) => setActiveTab(('admin_' + tab) as ActiveTab)}
                studentRecords={studentRecords}
                registeredUsers={registeredUsers}
                assignmentTasks={assignmentTasks}
                homeworkList={homeworkList}
                subjectScores={subjectScores}
                assessmentPlans={assessmentPlans}
                studentAssessments={studentAssessments}
                teachingSchedules={teachingSchedules}
                onUpdateUserProfile={handleUpdateUserProfile}
                onAddHomework={handleAddHomework}
                onUpdateHomework={handleUpdateHomework}
                onDeleteHomework={handleDeleteHomework}
                onAddUser={handleAddUser}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
                onUpdateUserRole={handleUpdateUserRole}
                onAddTask={handleCreateAssignmentTask}
                onUpdateTask={handleUpdateAssignmentTask}
                onDeleteTask={handleDeleteAssignmentTask}
                onDeleteAssessmentPlan={handleDeleteAssessmentPlan}
                onDeleteStudentAssessment={handleDeleteStudentAssessment}
                onDeleteSubjectScore={handleDeleteSubjectScore}
                onSwitchUser={(targetUser) => {
                  if (user.role === 'admin' && targetUser.role !== 'admin') {
                    setAdminOriginUser(user);
                    safeSetItem('hw_box_admin_origin_user', user);
                  }
                  setUser(targetUser);
                  safeSetItem('hw_box_user', targetUser);
                  if (targetUser.role === 'admin') {
                    setActiveTab('admin_dashboard');
                  } else {
                    setActiveTab('homework');
                  }
                  triggerFestiveConfetti();
                }}
              />
            </Suspense>
          )}
        </main>

        <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-normal text-slate-500">
          <div className="flex items-center gap-2">
            <span className="text-red-700 font-bold">JoyJourney</span>
            <span>·</span>
            <span>ระบบจัดการงานและประเมินผลการเรียนรู้สำหรับองค์กรและสถานศึกษา</span>
          </div>
          {user.role === 'admin' && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={downloadStandaloneHtml}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg cursor-pointer font-semibold border border-slate-200 shadow-2xs transition-colors"
                title="ดาวน์โหลดไฟล์ Single File HTML สำหรับรันแบบ Offline"
              >
                <Download className="w-3.5 h-3.5 text-red-700" />
                <span>ส่งออก Single File HTML</span>
              </button>
            </div>
          )}
        </footer>
      </div>

      {isGoogleSheetsModalOpen && (
        <Suspense fallback={null}>
          <GoogleSheetsModal
            isOpen={isGoogleSheetsModalOpen}
            onClose={() => setIsGoogleSheetsModalOpen(false)}
            studentRecords={visibleStudentRecords}
            homeworkList={visibleHomeworkList}
            examScores={visibleExamScores}
            evaluations={visibleEvaluations}
          />
        </Suspense>
      )}

      {celebration.isOpen && (
        <Suspense fallback={null}>
          <CelebrationModal
            isOpen={celebration.isOpen}
            onClose={() => setCelebration((prev) => ({ ...prev, isOpen: false }))}
            title={celebration.title}
            message={celebration.message}
            starAmount={celebration.starAmount}
            icon={celebration.icon}
          />
        </Suspense>
      )}

      {isProfileModalOpen && (
        <Suspense fallback={null}>
          <ProfilePictureModal
            isOpen={isProfileModalOpen}
            onClose={() => setIsProfileModalOpen(false)}
            user={user}
            onUpdateUser={handleUpdateUserProfile}
            onDeleteAccount={handleDeleteOwnAccount}
          />
        </Suspense>
      )}

      {isAdminProfileModalOpen && (
        <Suspense fallback={null}>
          <AdminProfileModal
            isOpen={isAdminProfileModalOpen}
            onClose={() => setIsAdminProfileModalOpen(false)}
            user={user}
            onUpdateUser={handleUpdateUserProfile}
          />
        </Suspense>
      )}

      {isCloudModalOpen && (
        <Suspense fallback={null}>
          <CloudDeployModal
            isOpen={isCloudModalOpen}
            onClose={() => setIsCloudModalOpen(false)}
            counts={{
              tasks: visibleAssignmentTasks.length,
              homeworks: visibleHomeworkList.length,
              evaluations: visibleEvaluations.length,
              reflections: visibleReflectionTopics.length,
              students: visibleStudentRecords.length,
              exams: visibleExamScores.length,
              lessons: visibleLessons.length,
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
