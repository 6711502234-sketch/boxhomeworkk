import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import {
  UserProfile,
  Homework,
  AssignmentTask,
  TeacherEvaluation,
  TeacherReflectionTopic,
  StudentRecord,
  StudentExamScore,
  QuizLesson,
  WhiteboardSession,
  WhiteboardMessage,
  SubjectScore,
  AssessmentPlan,
  StudentAssessmentRecord,
  TeachingSchedule,
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

/**
 * Recursively remove undefined fields before writing to Firestore
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : sanitizeForFirestore(item))) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, any> = {};
    Object.entries(value as Record<string, any>).forEach(([k, v]) => {
      if (v !== undefined) {
        cleaned[k] = sanitizeForFirestore(v);
      }
    });
    return cleaned as T;
  }
  return value;
}

// Collection references
export const USERS_COLLECTION = 'users';
export const HOMEWORKS_COLLECTION = 'homeworks';
export const TASKS_COLLECTION = 'assignmentTasks';
export const EVALUATIONS_COLLECTION = 'evaluations';
export const REFLECTIONS_COLLECTION = 'reflectionTopics';
export const STUDENT_RECORDS_COLLECTION = 'studentRecords';
export const EXAM_SCORES_COLLECTION = 'examScores';
export const LESSONS_COLLECTION = 'quizLessons';
export const WHITEBOARD_SESSIONS_COLLECTION = 'whiteboardSessions';
export const WHITEBOARD_MESSAGES_COLLECTION = 'whiteboardMessages';
export const SUBJECT_SCORES_COLLECTION = 'subjectScores';
export const ASSESSMENT_PLANS_COLLECTION = 'assessmentPlans';
export const STUDENT_ASSESSMENTS_COLLECTION = 'studentAssessments';
export const TEACHING_SCHEDULES_COLLECTION = 'teachingSchedules';

export const ADMIN_BOOTSTRAPPED_EMAIL = '6711502234@chandra.ac.th';

/**
 * Delete a document from Firestore collection
 */
export async function deleteDocumentFromFirestore(collectionName: string, docId: string): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

/**
 * Save or update student record in Firestore
 */
export async function saveStudentRecordToFirestore(record: StudentRecord): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, STUDENT_RECORDS_COLLECTION, record.id);
    await setDoc(docRef, sanitizeForFirestore(record), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STUDENT_RECORDS_COLLECTION}/${record.id}`);
  }
}

/**
 * Real-time listener for student records
 */
export function subscribeToStudentRecordsFromFirestore(onUpdate: (records: StudentRecord[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, STUDENT_RECORDS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const records: StudentRecord[] = [];
        snapshot.forEach((docSnap) => {
          records.push(docSnap.data() as StudentRecord);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (records.length > 0 || hasRemovals) {
          onUpdate(records);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, STUDENT_RECORDS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update exam score in Firestore
 */
export async function saveExamScoreToFirestore(score: StudentExamScore): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, EXAM_SCORES_COLLECTION, score.id);
    await setDoc(docRef, sanitizeForFirestore(score), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${EXAM_SCORES_COLLECTION}/${score.id}`);
  }
}

/**
 * Real-time listener for exam scores
 */
export function subscribeToExamScoresFromFirestore(onUpdate: (scores: StudentExamScore[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, EXAM_SCORES_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const scores: StudentExamScore[] = [];
        snapshot.forEach((docSnap) => {
          scores.push(docSnap.data() as StudentExamScore);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (scores.length > 0 || hasRemovals) {
          onUpdate(scores);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, EXAM_SCORES_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update quiz lesson in Firestore
 */
export async function saveLessonToFirestore(lesson: QuizLesson): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, LESSONS_COLLECTION, lesson.id);
    await setDoc(docRef, sanitizeForFirestore(lesson), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${LESSONS_COLLECTION}/${lesson.id}`);
  }
}

/**
 * Real-time listener for quiz lessons
 */
export function subscribeToLessonsFromFirestore(onUpdate: (lessons: QuizLesson[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, LESSONS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const lessons: QuizLesson[] = [];
        snapshot.forEach((docSnap) => {
          lessons.push(docSnap.data() as QuizLesson);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (lessons.length > 0 || hasRemovals) {
          onUpdate(lessons);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, LESSONS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update user profile in Firestore
 */
export async function saveUserProfileToFirestore(user: UserProfile): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const userDocRef = doc(db, USERS_COLLECTION, user.id);
    const currentFbUser = auth.currentUser;
    const isOwnProfile =
      currentFbUser &&
      ((user.googleEmail &&
        currentFbUser.email &&
        user.googleEmail.trim().toLowerCase() === currentFbUser.email.trim().toLowerCase()) ||
        user.id === currentFbUser.uid);

    const payload: Record<string, any> = {
      ...user,
      updatedAt: new Date().toISOString(),
    };
    if (isOwnProfile && currentFbUser?.uid) {
      payload.uid = currentFbUser.uid;
    }

    await setDoc(userDocRef, sanitizeForFirestore(payload), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${user.id}`);
  }
}

/**
 * Real-time listener for registered users in Firestore.
 * Non-admin users strictly query only their own profile documents (uid / verified googleEmail)
 * to comply with Firestore PII isolation security rules.
 */
export function subscribeToUsersFromFirestore(
  onUpdate: (users: UserProfile[]) => void,
  options?: { uid?: string | null; email?: string | null; emailVerified?: boolean | null }
) {
  const currentFbUser = auth.currentUser;
  if (!currentFbUser) return () => {};

  const activeUid = options?.uid ?? currentFbUser.uid;
  const activeEmail = (options?.email ?? currentFbUser.email ?? '').trim().toLowerCase();
  const activeEmailVerified = options?.emailVerified ?? currentFbUser.emailVerified ?? false;
  const isBootstrappedAdmin = Boolean(activeEmailVerified && activeEmail === ADMIN_BOOTSTRAPPED_EMAIL);

  const mapDoc = (docSnap: { id: string; data: () => Record<string, any> }): UserProfile | null => {
    const data = docSnap.data();
    if (data && (data.name || data.fullName) && data.role) {
      return {
        ...(data as UserProfile),
        id: data.id || docSnap.id,
        name: data.name || data.fullName,
        googleEmail: data.googleEmail || data.email || data.usernameOrEmail,
      };
    }
    return null;
  };

  try {
    if (isBootstrappedAdmin) {
      const q = query(collection(db, USERS_COLLECTION));
      return onSnapshot(
        q,
        (snapshot) => {
          const users: UserProfile[] = [];
          snapshot.forEach((docSnap) => {
            const mapped = mapDoc(docSnap);
            if (mapped) users.push(mapped);
          });
          const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
          if (users.length > 0 || hasRemovals) {
            onUpdate(users);
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, USERS_COLLECTION);
        }
      );
    }

    const uidMap = new Map<string, UserProfile>();
    const emailMap = new Map<string, UserProfile>();
    const unsubs: (() => void)[] = [];

    const emitMerged = (hasRemovals: boolean) => {
      const combined = new Map<string, UserProfile>();
      uidMap.forEach((u, id) => combined.set(id, u));
      emailMap.forEach((u, id) => combined.set(id, u));
      const users = Array.from(combined.values());
      if (users.length > 0 || hasRemovals) {
        onUpdate(users);
      }
    };

    if (activeUid) {
      const qUid = query(collection(db, USERS_COLLECTION), where('uid', '==', activeUid));
      unsubs.push(
        onSnapshot(
          qUid,
          (snapshot) => {
            uidMap.clear();
            snapshot.forEach((docSnap) => {
              const mapped = mapDoc(docSnap);
              if (mapped) uidMap.set(mapped.id, mapped);
            });
            const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
            emitMerged(hasRemovals);
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, USERS_COLLECTION);
          }
        )
      );
    }

    if (activeEmail && activeEmailVerified) {
      const qEmail = query(collection(db, USERS_COLLECTION), where('googleEmail', '==', activeEmail));
      unsubs.push(
        onSnapshot(
          qEmail,
          (snapshot) => {
            emailMap.clear();
            snapshot.forEach((docSnap) => {
              const mapped = mapDoc(docSnap);
              if (mapped) emailMap.set(mapped.id, mapped);
            });
            const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
            emitMerged(hasRemovals);
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, USERS_COLLECTION);
          }
        )
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  } catch (e) {
    console.warn('Firestore subscribe users error:', e);
    return () => {};
  }
}

/**
 * Normalize name or email for consistent account matching
 */
export function normalizeIdentity(val?: string | null): string {
  if (!val) return '';
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Find an existing registered user in Firestore (by uid, email, or full name)
 * Ensures one role per account (deduplicating any legacy duplicate documents).
 */
export async function findExistingUserInFirestore(criteria: {
  uid?: string;
  email?: string;
  name?: string;
  localUsers?: UserProfile[];
}): Promise<UserProfile | null> {
  const normEmail = normalizeIdentity(criteria.email);
  const normName = normalizeIdentity(criteria.name);
  const normUid = criteria.uid?.trim();
  const cleanGoogleUid = normUid ? `google-${normUid.replace(/[^a-zA-Z0-9_-]/g, '-')}` : '';
  const cleanEmailDocId = normEmail ? `google-${normEmail.replace(/[^a-zA-Z0-9_-]/g, '-')}` : '';

  const matchesCriteria = (u: Record<string, any>, docId?: string): boolean => {
    const uId = String(u.id || docId || '').trim();
    const uEmail = normalizeIdentity(u.googleEmail || u.email || u.usernameOrEmail);
    const uName = normalizeIdentity(u.name || u.fullName);

    // ข้ามข้อมูลตัวอย่างเริ่มต้น
    if (uId === 'std-01' && uName === normalizeIdentity('เด็กชายสมชาย สายวิทย์') && !uEmail) {
      return false;
    }

    // หากเป็นการค้นหาด้วยอีเมล (เช่น เข้าสู่ระบบด้วย Google) ต้องตรงกับเอกสารของอีเมลนี้โดยเฉพาะ ห้ามดึงข้อมูลที่สมัครผ่านฟอร์มธรรมดาหรือของอีเมลอื่นมาปนเด็ดขาด
    if (normEmail) {
      if (uId.startsWith('std-') || uId.startsWith('tch-') || uId.startsWith('user-')) {
        return false;
      }
      if (cleanEmailDocId && uId === cleanEmailDocId) {
        return true;
      }
      if (normUid && (uId === normUid || uId === cleanGoogleUid) && (!uEmail || uEmail === normEmail)) {
        return true;
      }
      return false;
    }

    if (normUid && (uId === normUid || uId === cleanGoogleUid)) return true;
    if (normName && uName && uName === normName && !uEmail) return true;
    return false;
  };

  try {
    const matchedDocs: { docId: string; data: Record<string, any> }[] = [];
    const seenDocIds = new Set<string>();

    const collectSnap = (docId: string, data?: Record<string, any>) => {
      if (!data || seenDocIds.has(docId)) return;
      if (matchesCriteria(data, docId)) {
        seenDocIds.add(docId);
        matchedDocs.push({ docId, data });
      }
    };

    // 1. Direct document lookups (matches allow get rules without broad list)
    const directIds = [cleanEmailDocId, normUid, cleanGoogleUid].filter(Boolean);
    for (const targetId of directIds) {
      try {
        const directSnap = await getDoc(doc(db, USERS_COLLECTION, targetId));
        if (directSnap.exists()) {
          collectSnap(directSnap.id, directSnap.data() as Record<string, any>);
        }
      } catch {
        // Ignore single-doc permission miss and continue checking other identifiers
      }
    }

    // 2. Scoped queries matching Firestore security rules (googleEmail / uid)
    if (normEmail) {
      try {
        const emailSnap = await getDocs(
          query(collection(db, USERS_COLLECTION), where('googleEmail', '==', normEmail))
        );
        emailSnap.forEach((d) => collectSnap(d.id, d.data() as Record<string, any>));
      } catch {
        // Fallback if unauthenticated or offline
      }
    }

    if (normUid) {
      try {
        const uidSnap = await getDocs(
          query(collection(db, USERS_COLLECTION), where('uid', '==', normUid))
        );
        uidSnap.forEach((d) => collectSnap(d.id, d.data() as Record<string, any>));
      } catch {
        // Fallback if unauthenticated or offline
      }
    }

    if (matchedDocs.length > 0) {
      // เรียงตามเวลาที่อัปเดตล่าสุด (updatedAt) เพื่อให้ยึดบทบาทที่บัญชีนี้ใช้งานจริงเป็นหลัก
      matchedDocs.sort((a, b) => {
        const timeA = a.data.updatedAt ? String(a.data.updatedAt) : '';
        const timeB = b.data.updatedAt ? String(b.data.updatedAt) : '';
        return timeB.localeCompare(timeA);
      });

      const primary = matchedDocs[0];

      // ลบเอกสารซ้ำซ้อนที่อาจค้างจากการทดสอบก่อนหน้า เพื่อให้ 1 อีเมลมีได้เพียง 1 บทบาทเท่านั้น
      if (matchedDocs.length > 1) {
        for (let i = 1; i < matchedDocs.length; i++) {
          const dup = matchedDocs[i];
          if (dup.docId !== primary.docId) {
            deleteDoc(doc(db, USERS_COLLECTION, dup.docId)).catch(() => {});
          }
        }
      }

      return {
        ...(primary.data as UserProfile),
        id: primary.data.id || primary.docId,
        name: primary.data.name || primary.data.fullName || '',
        googleEmail: primary.data.googleEmail || primary.data.email || primary.data.usernameOrEmail,
      };
    }
  } catch (e) {
    console.warn('Firestore user lookup fallback to local:', e);
  }

  if (criteria.localUsers && criteria.localUsers.length > 0) {
    const foundLocal = criteria.localUsers.find((u) => matchesCriteria(u, u.id));
    if (foundLocal) return foundLocal;
  }

  return null;
}

/**
 * Save assignment task to Firestore
 */
export async function saveTaskToFirestore(task: AssignmentTask): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const taskDocRef = doc(db, TASKS_COLLECTION, task.id);
    await setDoc(taskDocRef, sanitizeForFirestore(task), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${TASKS_COLLECTION}/${task.id}`);
  }
}

/**
 * Save homework submission to Firestore
 */
export async function saveHomeworkToFirestore(hw: Homework): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const hwDocRef = doc(db, HOMEWORKS_COLLECTION, hw.id);
    await setDoc(hwDocRef, sanitizeForFirestore(hw), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${HOMEWORKS_COLLECTION}/${hw.id}`);
  }
}

/**
 * Save evaluation to Firestore
 */
export async function saveEvaluationToFirestore(evaluation: TeacherEvaluation): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const evalDocRef = doc(db, EVALUATIONS_COLLECTION, evaluation.id);
    await setDoc(evalDocRef, sanitizeForFirestore(evaluation), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${EVALUATIONS_COLLECTION}/${evaluation.id}`);
  }
}

/**
 * Real-time listener for tasks
 */
export function subscribeToTasksFromFirestore(onUpdate: (tasks: AssignmentTask[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, TASKS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const tasks: AssignmentTask[] = [];
        snapshot.forEach((docSnap) => {
          tasks.push(docSnap.data() as AssignmentTask);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (tasks.length > 0 || hasRemovals) {
          onUpdate(tasks);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, TASKS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Real-time listener for homeworks
 */
export function subscribeToHomeworksFromFirestore(onUpdate: (hws: Homework[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, HOMEWORKS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const homeworks: Homework[] = [];
        snapshot.forEach((docSnap) => {
          homeworks.push(docSnap.data() as Homework);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (homeworks.length > 0 || hasRemovals) {
          onUpdate(homeworks);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, HOMEWORKS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Real-time listener for evaluations
 */
export function subscribeToEvaluationsFromFirestore(onUpdate: (evals: TeacherEvaluation[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, EVALUATIONS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const evals: TeacherEvaluation[] = [];
        snapshot.forEach((docSnap) => {
          evals.push(docSnap.data() as TeacherEvaluation);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (evals.length > 0 || hasRemovals) {
          onUpdate(evals);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, EVALUATIONS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save reflection topic to Firestore
 */
export async function saveReflectionToFirestore(topic: TeacherReflectionTopic): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const topicDocRef = doc(db, REFLECTIONS_COLLECTION, topic.id);
    await setDoc(topicDocRef, sanitizeForFirestore(topic), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${REFLECTIONS_COLLECTION}/${topic.id}`);
  }
}

/**
 * Real-time listener for reflection topics
 */
export function subscribeToReflectionsFromFirestore(onUpdate: (topics: TeacherReflectionTopic[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, REFLECTIONS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const topics: TeacherReflectionTopic[] = [];
        snapshot.forEach((docSnap) => {
          topics.push(docSnap.data() as TeacherReflectionTopic);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (topics.length > 0 || hasRemovals) {
          onUpdate(topics);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, REFLECTIONS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update whiteboard session in Firestore
 */
export async function saveWhiteboardSessionToFirestore(session: WhiteboardSession): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, WHITEBOARD_SESSIONS_COLLECTION, session.id);
    await setDoc(docRef, sanitizeForFirestore(session), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${WHITEBOARD_SESSIONS_COLLECTION}/${session.id}`);
  }
}

/**
 * Real-time listener for whiteboard sessions
 */
export function subscribeToWhiteboardSessionsFromFirestore(onUpdate: (sessions: WhiteboardSession[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, WHITEBOARD_SESSIONS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const sessions: WhiteboardSession[] = [];
        snapshot.forEach((docSnap) => {
          sessions.push(docSnap.data() as WhiteboardSession);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (sessions.length > 0 || hasRemovals) {
          onUpdate(sessions);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, WHITEBOARD_SESSIONS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save whiteboard message to Firestore
 */
export async function saveWhiteboardMessageToFirestore(message: WhiteboardMessage): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, WHITEBOARD_MESSAGES_COLLECTION, message.id);
    await setDoc(docRef, sanitizeForFirestore(message), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${WHITEBOARD_MESSAGES_COLLECTION}/${message.id}`);
  }
}

/**
 * Real-time listener for whiteboard messages
 */
export function subscribeToWhiteboardMessagesFromFirestore(onUpdate: (messages: WhiteboardMessage[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, WHITEBOARD_MESSAGES_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const messages: WhiteboardMessage[] = [];
        snapshot.forEach((docSnap) => {
          messages.push(docSnap.data() as WhiteboardMessage);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (messages.length > 0 || hasRemovals) {
          onUpdate(messages);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, WHITEBOARD_MESSAGES_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update subject accumulated score in Firestore
 */
export async function saveSubjectScoreToFirestore(scoreItem: SubjectScore): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, SUBJECT_SCORES_COLLECTION, scoreItem.id);
    await setDoc(docRef, sanitizeForFirestore(scoreItem), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SUBJECT_SCORES_COLLECTION}/${scoreItem.id}`);
  }
}

/**
 * Real-time listener for subject accumulated scores
 */
export function subscribeToSubjectScoresFromFirestore(onUpdate: (scores: SubjectScore[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, SUBJECT_SCORES_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const scores: SubjectScore[] = [];
        snapshot.forEach((docSnap) => {
          scores.push(docSnap.data() as SubjectScore);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (scores.length > 0 || hasRemovals) {
          onUpdate(scores);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, SUBJECT_SCORES_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update lesson plan rubric assessment template in Firestore
 */
export async function saveAssessmentPlanToFirestore(plan: AssessmentPlan): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, ASSESSMENT_PLANS_COLLECTION, plan.id);
    await setDoc(docRef, sanitizeForFirestore(plan), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ASSESSMENT_PLANS_COLLECTION}/${plan.id}`);
  }
}

/**
 * Real-time listener for lesson plan rubric assessment templates
 */
export function subscribeToAssessmentPlansFromFirestore(onUpdate: (plans: AssessmentPlan[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, ASSESSMENT_PLANS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const plans: AssessmentPlan[] = [];
        snapshot.forEach((docSnap) => {
          plans.push(docSnap.data() as AssessmentPlan);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (plans.length > 0 || hasRemovals) {
          onUpdate(plans);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, ASSESSMENT_PLANS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update individual student skill & affective assessment record in Firestore
 */
export async function saveStudentAssessmentToFirestore(record: StudentAssessmentRecord): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, STUDENT_ASSESSMENTS_COLLECTION, record.id);
    await setDoc(docRef, sanitizeForFirestore(record), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STUDENT_ASSESSMENTS_COLLECTION}/${record.id}`);
  }
}

/**
 * Real-time listener for individual student skill & affective assessment records
 */
export function subscribeToStudentAssessmentsFromFirestore(onUpdate: (records: StudentAssessmentRecord[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, STUDENT_ASSESSMENTS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const records: StudentAssessmentRecord[] = [];
        snapshot.forEach((docSnap) => {
          records.push(docSnap.data() as StudentAssessmentRecord);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (records.length > 0 || hasRemovals) {
          onUpdate(records);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, STUDENT_ASSESSMENTS_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

/**
 * Save or update teaching schedule session in Firestore
 */
export async function saveTeachingScheduleToFirestore(schedule: TeachingSchedule): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const docRef = doc(db, TEACHING_SCHEDULES_COLLECTION, schedule.id);
    await setDoc(docRef, sanitizeForFirestore(schedule), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${TEACHING_SCHEDULES_COLLECTION}/${schedule.id}`);
  }
}

/**
 * Real-time listener for teacher teaching schedule sessions
 */
export function subscribeToTeachingSchedulesFromFirestore(onUpdate: (schedules: TeachingSchedule[]) => void) {
  if (!auth.currentUser) return () => {};
  try {
    const q = query(collection(db, TEACHING_SCHEDULES_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const schedules: TeachingSchedule[] = [];
        snapshot.forEach((docSnap) => {
          schedules.push(docSnap.data() as TeachingSchedule);
        });
        const hasRemovals = snapshot.docChanges().some((c) => c.type === 'removed');
        if (schedules.length > 0 || hasRemovals) {
          onUpdate(schedules);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, TEACHING_SCHEDULES_COLLECTION);
      }
    );
  } catch (e) {
    console.warn('Firestore subscribe error:', e);
    return () => {};
  }
}

// Cross-tab real-time broadcast channel
const syncChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('taskhub_realtime_channel')
  : null;

export function broadcastRealtimeUpdate(type: string, payload: any) {
  try {
    if (syncChannel) {
      syncChannel.postMessage({ type, payload, timestamp: Date.now() });
    }
  } catch (e) {
    console.error('BroadcastChannel error:', e);
  }
}

export function subscribeToBroadcastRealtime(onMessage: (type: string, payload: any) => void) {
  if (!syncChannel) return () => {};
  const handler = (event: MessageEvent) => {
    if (event.data && event.data.type) {
      onMessage(event.data.type, event.data.payload);
    }
  };
  syncChannel.addEventListener('message', handler);
  return () => {
    syncChannel.removeEventListener('message', handler);
  };
}
