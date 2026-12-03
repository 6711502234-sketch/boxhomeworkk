import React, { useMemo, useState } from 'react';
import {
  AssessmentPlan,
  AssignmentTask,
  Homework,
  StudentAssessmentRecord,
  StudentRecord,
  SubjectScore,
  UserProfile,
} from '../types';
import { isClassMatching, parseClassString } from '../utils/classMatching';
import { normalizeIdentity } from '../services/firebaseSync';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { ModernSelect } from './ModernControls';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Download,
  Edit3,
  Filter,
  Lock,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
  Check,
  Save,
  TrendingUp,
  FileSpreadsheet,
} from 'lucide-react';

interface SubjectScoresViewProps {
  currentUser: UserProfile;
  subjectScores: SubjectScore[];
  studentRecords: StudentRecord[];
  registeredUsers?: UserProfile[];
  assignmentTasks?: AssignmentTask[];
  homeworkList?: Homework[];
  assessmentPlans?: AssessmentPlan[];
  studentAssessments?: StudentAssessmentRecord[];
  onAddSubjectScore: (score: SubjectScore) => void;
  onUpdateSubjectScore: (score: SubjectScore) => void;
  onDeleteSubjectScore: (scoreId: string) => void;
}

const SCORE_CATEGORIES = [
  'งานที่มอบหมาย',
  'สอบย่อย',
  'ปฏิบัติการ',
  'จิตพิสัย',
  'อื่นๆ',
];

const DEFAULT_SUBJECT_SUGGESTIONS = [
  'วิทยาการคำนวณ',
  'วิทยาศาสตร์และเทคโนโลยี',
  'คณิตศาสตร์',
  'ภาษาไทย',
  'ภาษาอังกฤษ',
  'สังคมศึกษา ศาสนา และวัฒนธรรม',
];

interface StudentDirectoryOption {
  id: string;
  name: string;
  studentCode: string;
  classRoom: string;
  studentNo: string;
}

const GRADE_SUGGESTIONS = ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'];

function extractGradeAndRoom(rawClass?: string): {
  grade: string;
  room: string;
  roomNum: string;
  canonicalClass: string;
} {
  const clean = (rawClass || '').trim();
  if (!clean) {
    return { grade: 'ไม่ระบุชั้น', room: 'ไม่ระบุห้อง', roomNum: '', canonicalClass: 'ไม่ระบุห้อง' };
  }
  const parsed = parseClassString(clean);
  const grade = parsed.grade ? parsed.grade.toUpperCase() : parsed.room ? 'ไม่ระบุชั้น' : clean;
  const roomNum = parsed.room || '';
  const room = roomNum ? `ห้อง ${roomNum}` : 'ไม่ระบุห้อง';
  const canonicalClass =
    grade !== 'ไม่ระบุชั้น' && roomNum
      ? `${grade}/${roomNum}`
      : grade !== 'ไม่ระบุชั้น'
      ? grade
      : room;
  return { grade, room, roomNum, canonicalClass };
}

function composeGradeAndRoom(gradeInput: string, roomInput: string): string {
  const g = gradeInput.trim();
  const r = roomInput.trim().replace(/^ห้อง\s*/i, '');
  if (g && r) return `${g}/${r}`;
  if (g) return g;
  if (r) return `ห้อง ${r}`;
  return 'ไม่ระบุห้อง';
}

export const SubjectScoresView: React.FC<SubjectScoresViewProps> = ({
  currentUser,
  subjectScores,
  studentRecords,
  registeredUsers = [],
  assignmentTasks = [],
  homeworkList = [],
  assessmentPlans = [],
  studentAssessments = [],
  onAddSubjectScore,
  onUpdateSubjectScore,
  onDeleteSubjectScore,
}) => {
  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [roomFilter, setRoomFilter] = useState<string>('all');

  // Teacher CRUD Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingScore, setEditingScore] = useState<SubjectScore | null>(null);
  const [selectedDirectoryKey, setSelectedDirectoryKey] = useState<string>('');
  const [formStudentId, setFormStudentId] = useState('');
  const [formStudentName, setFormStudentName] = useState('');
  const [formStudentCode, setFormStudentCode] = useState('');
  const [formGrade, setFormGrade] = useState('');
  const [formRoom, setFormRoom] = useState('');
  const [formStudentNo, setFormStudentNo] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('งานที่มอบหมาย');
  const [formScore, setFormScore] = useState('');
  const [formMaxScore, setFormMaxScore] = useState('10');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<SubjectScore | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Build deduplicated student directory for teacher quick-selection
  const studentDirectory = useMemo<StudentDirectoryOption[]>(() => {
    const map = new Map<string, StudentDirectoryOption>();

    const upsert = (opt: StudentDirectoryOption) => {
      if (!opt.name.trim()) return;
      const key = opt.id || `${normalizeIdentity(opt.name)}|${normalizeIdentity(opt.classRoom)}`;
      if (!map.has(key)) {
        map.set(key, opt);
      } else {
        const existing = map.get(key)!;
        map.set(key, {
          ...existing,
          studentCode: existing.studentCode || opt.studentCode,
          classRoom: existing.classRoom || opt.classRoom,
          studentNo: existing.studentNo || opt.studentNo,
        });
      }
    };

    registeredUsers
      .filter((u) => u.role === 'student')
      .forEach((u) =>
        upsert({
          id: u.id,
          name: u.name,
          studentCode: u.studentIdCode || '',
          classRoom: u.classRoom || '',
          studentNo: u.studentNo || '',
        })
      );

    studentRecords.forEach((rec) =>
      upsert({
        id: rec.id,
        name: rec.name,
        studentCode: rec.studentIdCode || '',
        classRoom: rec.classRoom || '',
        studentNo: rec.studentNo || '',
      })
    );

    homeworkList.forEach((hw) =>
      upsert({
        id: hw.studentId,
        name: hw.studentName,
        studentCode: '',
        classRoom: hw.studentClass || '',
        studentNo: hw.studentNo || '',
      })
    );

    return Array.from(map.values()).sort((a, b) =>
      a.classRoom.localeCompare(b.classRoom, 'th') || a.name.localeCompare(b.name, 'th')
    );
  }, [registeredUsers, studentRecords, homeworkList]);

  // Scoped scores for current role
  const roleScopedScores = useMemo(() => {
    if (isTeacher) {
      if (currentUser.role === 'admin') return subjectScores;
      return subjectScores.filter(
        (s) => !s.teacherId || s.teacherId === currentUser.id
      );
    }

    // Student: read-only access strictly to own scores
    const myNormName = normalizeIdentity(currentUser.name);
    const myNormCode = currentUser.studentIdCode?.trim().toLowerCase() || '';

    return subjectScores.filter((s) => {
      if (s.studentId && s.studentId === currentUser.id) return true;
      if (myNormCode && s.studentCode && s.studentCode.trim().toLowerCase() === myNormCode) {
        return true;
      }
      if (
        myNormName &&
        normalizeIdentity(s.studentName) === myNormName &&
        (!s.studentClass || isClassMatching(currentUser.classRoom, s.studentClass))
      ) {
        return true;
      }
      return false;
    });
  }, [isTeacher, currentUser, subjectScores]);

  // Distinct subjects and classrooms for filters & suggestions
  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    roleScopedScores.forEach((s) => {
      if (s.subject?.trim()) set.add(s.subject.trim());
    });
    if (isTeacher) {
      if (currentUser.teachingSubject?.trim()) set.add(currentUser.teachingSubject.trim());
      assignmentTasks.forEach((t) => {
        if (t.subject?.trim()) set.add(t.subject.trim());
      });
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [roleScopedScores, isTeacher, currentUser.teachingSubject, assignmentTasks]);

  const subjectSuggestions = useMemo(() => {
    const set = new Set<string>(availableSubjects);
    DEFAULT_SUBJECT_SUGGESTIONS.forEach((s) => set.add(s));
    return Array.from(set);
  }, [availableSubjects]);

  // Distinct grades & rooms derived from both recorded scores and student directory
  const availableGrades = useMemo(() => {
    const set = new Set<string>();
    roleScopedScores.forEach((s) => {
      const { grade } = extractGradeAndRoom(s.studentClass);
      if (grade && grade !== 'ไม่ระบุชั้น') set.add(grade);
    });
    studentDirectory.forEach((s) => {
      const { grade } = extractGradeAndRoom(s.classRoom);
      if (grade && grade !== 'ไม่ระบุชั้น') set.add(grade);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [roleScopedScores, studentDirectory]);

  const availableRooms = useMemo(() => {
    const set = new Set<string>();
    const collect = (raw?: string) => {
      const { grade, room } = extractGradeAndRoom(raw);
      if (gradeFilter !== 'all' && grade !== gradeFilter) return;
      if (room && room !== 'ไม่ระบุห้อง') set.add(room);
    };
    roleScopedScores.forEach((s) => collect(s.studentClass));
    studentDirectory.forEach((s) => collect(s.classRoom));
    return Array.from(set).sort((a, b) => {
      const numA = Number(a.replace(/\D/g, '')) || 999;
      const numB = Number(b.replace(/\D/g, '')) || 999;
      return numA - numB || a.localeCompare(b, 'th');
    });
  }, [roleScopedScores, studentDirectory, gradeFilter]);

  // Directory grouped by Grade & Room for quick overview / empty state
  const directoryClassroomSummary = useMemo(() => {
    const map = new Map<
      string,
      { key: string; grade: string; room: string; canonicalClass: string; count: number }
    >();
    studentDirectory.forEach((std) => {
      const { grade, room, canonicalClass } = extractGradeAndRoom(std.classRoom);
      const key = `${grade}:::${room}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, grade, room, canonicalClass, count: 1 });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) =>
        a.grade.localeCompare(b.grade, 'th') ||
        (Number(a.room.replace(/\D/g, '')) || 999) - (Number(b.room.replace(/\D/g, '')) || 999)
    );
  }, [studentDirectory]);

  // Filtered scores
  const filteredScores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleScopedScores
      .filter((item) => {
        if (subjectFilter !== 'all' && item.subject.trim() !== subjectFilter) return false;
        if (isTeacher) {
          const { grade, room } = extractGradeAndRoom(item.studentClass);
          if (gradeFilter !== 'all' && grade !== gradeFilter) return false;
          if (roomFilter !== 'all' && room !== roomFilter) return false;
        }
        if (q) {
          const hay = [
            item.studentName,
            item.studentCode,
            item.studentClass,
            item.studentNo,
            item.subject,
            item.title,
            item.category,
            item.note,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.updatedAt || b.recordedAt || '').localeCompare(a.updatedAt || a.recordedAt || ''));
  }, [roleScopedScores, subjectFilter, gradeFilter, roomFilter, searchQuery, isTeacher]);

  // Per-subject aggregations (used for Student grouped view & Teacher summary strip)
  const subjectGroups = useMemo(() => {
    const groupMap = new Map<
      string,
      {
        subject: string;
        items: SubjectScore[];
        earned: number;
        max: number;
        studentIds: Set<string>;
        teacherNames: Set<string>;
      }
    >();

    for (const item of filteredScores) {
      const subj = item.subject.trim() || 'รายวิชาทั่วไป';
      let g = groupMap.get(subj);
      if (!g) {
        g = {
          subject: subj,
          items: [],
          earned: 0,
          max: 0,
          studentIds: new Set<string>(),
          teacherNames: new Set<string>(),
        };
        groupMap.set(subj, g);
      }
      g.items.push(item);
      g.earned += Number(item.score) || 0;
      g.max += Number(item.maxScore) || 0;
      g.studentIds.add(item.studentId || item.studentName);
      if (item.teacherName) g.teacherNames.add(item.teacherName);
    }

    return Array.from(groupMap.values())
      .map((g) => ({
        ...g,
        percent: g.max > 0 ? (g.earned / g.max) * 100 : 0,
        studentCount: g.studentIds.size,
        teacherLabel: Array.from(g.teacherNames).join(', '),
      }))
      .sort((a, b) => a.subject.localeCompare(b.subject, 'th'));
  }, [filteredScores]);

  // Per-classroom aggregations for Teacher view (separated strictly by ชั้น และ ห้อง)
  const classroomGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        grade: string;
        room: string;
        roomNum: string;
        canonicalClass: string;
        items: SubjectScore[];
        earned: number;
        max: number;
        studentKeys: Set<string>;
      }
    >();

    for (const item of filteredScores) {
      const { grade, room, roomNum, canonicalClass } = extractGradeAndRoom(item.studentClass);
      const key = `${grade}:::${room}`;
      let grp = map.get(key);
      if (!grp) {
        grp = {
          key,
          grade,
          room,
          roomNum,
          canonicalClass,
          items: [],
          earned: 0,
          max: 0,
          studentKeys: new Set<string>(),
        };
        map.set(key, grp);
      }
      grp.items.push(item);
      grp.earned += Number(item.score) || 0;
      grp.max += Number(item.maxScore) || 0;
      grp.studentKeys.add(item.studentId || item.studentName);
    }

    return Array.from(map.values())
      .map((grp) => ({
        ...grp,
        items: [...grp.items].sort(
          (a, b) =>
            (Number(a.studentNo) || 999) - (Number(b.studentNo) || 999) ||
            a.studentName.localeCompare(b.studentName, 'th') ||
            (b.updatedAt || b.recordedAt || '').localeCompare(a.updatedAt || a.recordedAt || '')
        ),
        percent: grp.max > 0 ? (grp.earned / grp.max) * 100 : 0,
        studentCount: grp.studentKeys.size,
      }))
      .sort(
        (a, b) =>
          a.grade.localeCompare(b.grade, 'th') ||
          (Number(a.roomNum) || 999) - (Number(b.roomNum) || 999) ||
          a.room.localeCompare(b.room, 'th')
      );
  }, [filteredScores]);

  // Global KPI stats
  const summaryStats = useMemo(() => {
    const base = roleScopedScores;
    const totalItems = base.length;
    const uniqueSubjects = new Set(base.map((s) => s.subject.trim())).size;
    const uniqueStudents = new Set(base.map((s) => s.studentId || s.studentName)).size;
    const earnedSum = base.reduce((acc, s) => acc + (Number(s.score) || 0), 0);
    const maxSum = base.reduce((acc, s) => acc + (Number(s.maxScore) || 0), 0);
    const avgPercent = maxSum > 0 ? (earnedSum / maxSum) * 100 : 0;

    return {
      totalItems,
      uniqueSubjects,
      uniqueStudents,
      earnedSum,
      maxSum,
      avgPercent,
    };
  }, [roleScopedScores]);

  const openAddModal = (presetGrade?: string, presetRoom?: string) => {
    setEditingScore(null);
    setSelectedDirectoryKey('');
    setFormStudentId('');
    setFormStudentName('');
    setFormStudentCode('');

    const fallbackGrade =
      presetGrade && presetGrade !== 'ไม่ระบุชั้น'
        ? presetGrade
        : gradeFilter !== 'all'
        ? gradeFilter
        : availableGrades[0] || 'ม.2';
    const fallbackRoom =
      presetRoom && presetRoom !== 'ไม่ระบุห้อง'
        ? presetRoom
        : roomFilter !== 'all'
        ? roomFilter
        : availableRooms[0] || 'ห้อง 1';

    setFormGrade(fallbackGrade);
    setFormRoom(fallbackRoom);
    setFormStudentNo('');
    setFormSubject(
      subjectFilter !== 'all'
        ? subjectFilter
        : currentUser.teachingSubject || availableSubjects[0] || ''
    );
    setFormTitle('');
    setFormCategory('งานที่มอบหมาย');
    setFormScore('');
    setFormMaxScore('10');
    setFormNote('');
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (item: SubjectScore) => {
    const parsed = extractGradeAndRoom(item.studentClass);
    setEditingScore(item);
    setSelectedDirectoryKey(item.studentId || '');
    setFormStudentId(item.studentId);
    setFormStudentName(item.studentName);
    setFormStudentCode(item.studentCode || '');
    setFormGrade(parsed.grade === 'ไม่ระบุชั้น' ? '' : parsed.grade);
    setFormRoom(parsed.room === 'ไม่ระบุห้อง' ? '' : parsed.room);
    setFormStudentNo(item.studentNo || '');
    setFormSubject(item.subject);
    setFormTitle(item.title);
    setFormCategory(item.category || 'งานที่มอบหมาย');
    setFormScore(String(item.score));
    setFormMaxScore(String(item.maxScore));
    setFormNote(item.note || '');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSelectDirectoryStudent = (val: string) => {
    setSelectedDirectoryKey(val);
    const matched = studentDirectory.find((s) => s.id === val);
    if (matched) {
      const parsed = extractGradeAndRoom(matched.classRoom);
      setFormStudentId(matched.id);
      setFormStudentName(matched.name);
      setFormStudentCode(matched.studentCode);
      setFormGrade(parsed.grade === 'ไม่ระบุชั้น' ? '' : parsed.grade);
      setFormRoom(parsed.room === 'ไม่ระบุห้อง' ? '' : parsed.room);
      setFormStudentNo(matched.studentNo);
    }
  };

  // Directory options filtered by selected Grade & Room inside the modal (fallback to all if none match)
  const modalFilteredDirectory = useMemo(() => {
    const cleanG = formGrade.trim();
    const cleanR = formRoom.trim().replace(/^ห้อง\s*/i, '');
    if (!cleanG && !cleanR) return studentDirectory;
    const matched = studentDirectory.filter((s) => {
      const parsed = extractGradeAndRoom(s.classRoom);
      if (cleanG && parsed.grade !== cleanG) return false;
      if (cleanR && parsed.roomNum !== cleanR && parsed.room !== formRoom.trim()) return false;
      return true;
    });
    return matched.length > 0 ? matched : studentDirectory;
  }, [studentDirectory, formGrade, formRoom]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = formStudentName.trim();
    const cleanSubject = formSubject.trim();
    const cleanTitle = formTitle.trim();
    const parsedScore = Number(formScore);
    const parsedMax = Number(formMaxScore);

    if (!cleanName) {
      setFormError('กรุณาระบุชื่อ-นามสกุลนักเรียน');
      return;
    }
    if (!cleanSubject) {
      setFormError('กรุณาระบุรายวิชา');
      return;
    }
    if (!cleanTitle) {
      setFormError('กรุณาระบุชื่อรายการคะแนน');
      return;
    }
    if (Number.isNaN(parsedScore) || parsedScore < 0) {
      setFormError('คะแนนที่ได้ต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');
      return;
    }
    if (Number.isNaN(parsedMax) || parsedMax <= 0) {
      setFormError('คะแนนเต็มต้องมากกว่า 0');
      return;
    }

    const nowDisplay = new Date().toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const resolvedStudentId =
      formStudentId.trim() ||
      `std-${cleanName.replace(/[^a-zA-Z0-9ก-๙_-]/g, '-').slice(0, 40)}-${Date.now()}`;

    const composedClass = composeGradeAndRoom(formGrade, formRoom);

    if (editingScore) {
      const updated: SubjectScore = {
        ...editingScore,
        studentId: resolvedStudentId,
        studentName: cleanName,
        studentCode: formStudentCode.trim() || undefined,
        studentClass: composedClass,
        studentNo: formStudentNo.trim() || undefined,
        subject: cleanSubject,
        title: cleanTitle,
        category: formCategory,
        score: parsedScore,
        maxScore: parsedMax,
        note: formNote.trim() || undefined,
        updatedAt: nowDisplay,
      };
      onUpdateSubjectScore(updated);
      showToast(`บันทึกการแก้ไขคะแนนของ ${cleanName} เรียบร้อยแล้ว`);
    } else {
      const created: SubjectScore = {
        id: `subj-score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentId: resolvedStudentId,
        studentName: cleanName,
        studentCode: formStudentCode.trim() || undefined,
        studentClass: composedClass,
        studentNo: formStudentNo.trim() || undefined,
        subject: cleanSubject,
        title: cleanTitle,
        category: formCategory,
        score: parsedScore,
        maxScore: parsedMax,
        teacherId: currentUser.id,
        teacherName: currentUser.name,
        note: formNote.trim() || undefined,
        recordedAt: nowDisplay,
        updatedAt: nowDisplay,
      };
      onAddSubjectScore(created);
      showToast(`เพิ่มคะแนนวิชา ${cleanSubject} ให้ ${cleanName} (${composedClass}) เรียบร้อยแล้ว`);
    }

    setIsFormOpen(false);
  };

  const formatNum = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');

  const getScoreToneClass = (pct: number) => {
    if (pct >= 80) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (pct >= 60) return 'text-slate-700 bg-slate-100 border-slate-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  const myAssessmentDetails = useMemo(() => {
    if (isTeacher) return [];
    const planMap = new Map<string, AssessmentPlan>();
    assessmentPlans.forEach((p) => planMap.set(p.id, p));

    return studentAssessments
      .map((rec) => {
        const plan = planMap.get(rec.planId);
        return {
          record: rec,
          plan,
          subject: plan?.subject || 'รายวิชาเรียน',
          planTitle: plan?.planTitle || plan?.lessonTopic || 'แบบประเมินผลการเรียนรู้',
          unitName: plan?.unitName || '',
          term: plan?.academicTerm || '',
          teacherName: plan?.teacherName || '',
        };
      })
      .filter((item) => {
        if (subjectFilter !== 'all' && item.subject.trim() !== subjectFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          return (
            item.subject.toLowerCase().includes(q) ||
            item.planTitle.toLowerCase().includes(q) ||
            item.unitName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.record.updatedAt || b.record.evaluatedAt || '').localeCompare(a.record.updatedAt || a.record.evaluatedAt || ''));
  }, [isTeacher, assessmentPlans, studentAssessments, subjectFilter, searchQuery]);

  const handleExportScoresCsv = () => {
    if (filteredScores.length === 0) return;
    const csvEscape = (v: unknown) => {
      const str = String(v ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const headers = ['ชั้น/ห้อง', 'เลขที่', 'ชื่อ-นามสกุล', 'รหัสนักเรียน', 'รายวิชา', 'รายการคะแนน', 'ประเภท', 'คะแนนที่ได้', 'คะแนนเต็ม', 'ร้อยละ', 'หมายเหตุ', 'วันที่บันทึก'];
    const rows = filteredScores.map((item) => {
      const pct = item.maxScore > 0 ? ((item.score / item.maxScore) * 100).toFixed(1) : '0.0';
      return [
        item.studentClass,
        item.studentNo || '-',
        item.studentName,
        item.studentCode || '-',
        item.subject,
        item.title,
        item.category || 'คะแนนเก็บ',
        item.score,
        item.maxScore,
        `${pct}%`,
        item.note || '',
        item.updatedAt || item.recordedAt || '',
      ]
        .map(csvEscape)
        .join(',');
    });
    const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `subject_scores_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('ส่งออกไฟล์คะแนน CSV เรียบร้อยแล้ว');
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  คะแนนเก็บรายวิชา
                </h2>
                {!isTeacher && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                    <Lock className="w-3 h-3" />
                    <span>ดูข้อมูลอย่างเดียว</span>
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {isTeacher
                  ? 'บันทึก เพิ่ม แก้ไข ลบ และค้นหาคะแนนเก็บสะสมของนักเรียนในแต่ละรายวิชา'
                  : `สรุปคะแนนเก็บสะสมและผลการประเมิน K/P/A ของ ${currentUser.name} (${currentUser.classRoom || 'ผู้เรียน'})`}
              </p>
            </div>
          </div>

          {isTeacher && (
            <div className="flex flex-wrap items-center gap-2">
              {filteredScores.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportScoresCsv}
                  className="px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-2xs"
                >
                  <Download className="w-4 h-4 text-slate-600" />
                  <span>ส่งออก CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openAddModal()}
                className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap shadow-2xs"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มคะแนนนักเรียน</span>
              </button>
            </div>
          )}
        </div>

        {/* KPI Summary Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
          {isTeacher ? (
            <>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>นักเรียนที่มีคะแนน</span>
                </div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summaryStats.uniqueStudents} คน
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                  <span>รายวิชาที่บันทึก</span>
                </div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summaryStats.uniqueSubjects} วิชา
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
                  <span>รายการคะแนนทั้งหมด</span>
                </div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summaryStats.totalItems} รายการ
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-red-600" />
                  <span>ร้อยละเฉลี่ยรวม</span>
                </div>
                <div className="text-xl font-bold text-red-700 mt-1 tabular-nums">
                  {summaryStats.avgPercent.toFixed(1)}%
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">รายวิชาที่มีคะแนน</div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summaryStats.uniqueSubjects} วิชา
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">คะแนนเก็บสะสมรวม</div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {formatNum(summaryStats.earnedSum)} / {formatNum(summaryStats.maxSum)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">ร้อยละเฉลี่ยรวม</div>
                <div className="text-xl font-bold text-red-700 mt-1 tabular-nums">
                  {summaryStats.avgPercent.toFixed(1)}%
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">จำนวนรายการที่บันทึก</div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summaryStats.totalItems} รายการ
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar (separated by ชั้น and ห้อง) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isTeacher
                  ? 'ค้นหาชื่อนักเรียน, เลขที่, รหัสนักเรียน, รายวิชา, หรือชื่อรายการคะแนน...'
                  : 'ค้นหารายวิชา หรือชื่อรายการคะแนน...'
              }
              className="w-full bg-slate-50 pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="ล้างคำค้นหา"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            className={`grid gap-2 ${
              isTeacher ? 'grid-cols-1 sm:grid-cols-3 lg:w-[470px]' : 'w-full sm:w-56'
            }`}
          >
            <ModernSelect
              size="sm"
              value={subjectFilter}
              onChange={setSubjectFilter}
              searchable={availableSubjects.length > 6}
              icon={<Filter className="w-3.5 h-3.5 text-slate-400" />}
              options={[
                { value: 'all', label: `ทุกรายวิชา (${availableSubjects.length})` },
                ...availableSubjects.map((subj) => ({ value: subj, label: subj })),
              ]}
              ariaLabel="กรองตามรายวิชา"
            />

            {isTeacher && (
              <>
                <ModernSelect
                  size="sm"
                  value={gradeFilter}
                  onChange={(val) => {
                    setGradeFilter(val);
                    setRoomFilter('all');
                  }}
                  searchable={availableGrades.length > 6}
                  options={[
                    { value: 'all', label: 'ชั้น: ทุกชั้น' },
                    ...availableGrades.map((g) => ({ value: g, label: `ชั้น ${g}` })),
                  ]}
                  ariaLabel="กรองตามชั้น"
                />

                <ModernSelect
                  size="sm"
                  value={roomFilter}
                  onChange={setRoomFilter}
                  searchable={availableRooms.length > 6}
                  options={[
                    { value: 'all', label: 'ห้อง: ทุกห้อง' },
                    ...availableRooms.map((r) => ({ value: r, label: r })),
                  ]}
                  ariaLabel="กรองตามห้อง"
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredScores.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              {roleScopedScores.length === 0
                ? 'ยังไม่มีข้อมูลคะแนนเก็บรายวิชา'
                : 'ไม่พบข้อมูลคะแนนตามเงื่อนไขที่ค้นหา'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              {isTeacher
                ? roleScopedScores.length === 0
                  ? 'เลือกชั้นและห้องเรียนจากรายการด้านล่างเพื่อเริ่มกรอกคะแนน หรือกดปุ่ม "เพิ่มคะแนนนักเรียน"'
                  : 'ลองล้างคำค้นหาหรือปรับตัวกรองรายวิชา ชั้น และห้องเรียน'
                : 'เมื่อผู้สอนบันทึกคะแนนเก็บรายวิชาของคุณแล้ว รายละเอียดคะแนนจะแสดงที่นี่โดยอัตโนมัติ'}
            </p>
          </div>

          {isTeacher && directoryClassroomSummary.length > 0 && (
            <div className="max-w-xs mx-auto pt-2">
              <ModernSelect
                value=""
                onChange={(val) => {
                  const found = directoryClassroomSummary.find((c) => c.key === val);
                  if (found) openAddModal(found.grade, found.room);
                }}
                searchable={directoryClassroomSummary.length > 6}
                placeholder="เลือกห้องเรียนเพื่อกรอกคะแนน..."
                options={directoryClassroomSummary.map((cls) => ({
                  value: cls.key,
                  label: `ชั้น ${cls.grade} · ${cls.room}`,
                  meta: `${cls.count} คน`,
                }))}
                ariaLabel="เลือกห้องเรียนเพื่อกรอกคะแนน"
              />
            </div>
          )}

          {isTeacher && roleScopedScores.length === 0 && (
            <button
              type="button"
              onClick={() => openAddModal()}
              className="mt-2 px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคะแนนนักเรียนรายการแรก</span>
            </button>
          )}
        </div>
      ) : isTeacher ? (
        /* =========================================================
           TEACHER VIEW: Subject Summary Strip + Tables Separated Strictly by ชั้น & ห้อง
           ========================================================= */
        <div className="space-y-5">
          {/* Subject quick overview strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {subjectGroups.map((grp) => (
              <button
                key={grp.subject}
                type="button"
                onClick={() =>
                  setSubjectFilter((prev) => (prev === grp.subject ? 'all' : grp.subject))
                }
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer bg-white ${
                  subjectFilter === grp.subject
                    ? 'border-red-700 ring-1 ring-red-700'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {grp.subject}
                  </span>
                  <span className="text-xs font-bold text-red-700 tabular-nums shrink-0">
                    เฉลี่ย {grp.percent.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span>{grp.studentCount} คน</span>
                  <span aria-hidden="true">·</span>
                  <span>{grp.items.length} รายการคะแนน</span>
                </div>
              </button>
            ))}
          </div>

          {/* Filter Clear Bar */}
          {(searchQuery || subjectFilter !== 'all' || gradeFilter !== 'all' || roomFilter !== 'all') && (
            <div className="flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border border-slate-200 text-xs">
              <span className="font-semibold text-slate-600">
                แสดงผล {classroomGroups.length} ห้องเรียน · {filteredScores.length} รายการคะแนน
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSubjectFilter('all');
                  setGradeFilter('all');
                  setRoomFilter('all');
                }}
                className="font-semibold text-red-700 hover:text-red-800 cursor-pointer"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          )}

          {/* Classroom-separated CRUD Tables (ชั้น & ห้อง) */}
          <div className="space-y-5">
            {classroomGroups.map((clsGrp) => (
              <section
                key={clsGrp.key}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold">
                      ชั้น {clsGrp.grade}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-800 border border-red-200 text-xs font-bold">
                      {clsGrp.room}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
                      {clsGrp.studentCount} คน · {clsGrp.items.length} รายการ · เฉลี่ย {clsGrp.percent.toFixed(1)}%
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddModal(clsGrp.grade, clsGrp.room)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-red-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มคะแนนห้องนี้</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/40">
                        <th className="py-3 px-4 text-center w-16">เลขที่</th>
                        <th className="py-3 px-4">นักเรียน</th>
                        <th className="py-3 px-4">รายวิชา</th>
                        <th className="py-3 px-4">รายการคะแนน</th>
                        <th className="py-3 px-4 text-right">คะแนนที่ได้</th>
                        <th className="py-3 px-4 hidden md:table-cell">วันที่บันทึก</th>
                        <th className="py-3 px-4 text-right">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {clsGrp.items.map((item) => {
                        const pct = item.maxScore > 0 ? (item.score / item.maxScore) * 100 : 0;
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4 text-center font-bold text-slate-700 tabular-nums">
                              {item.studentNo || '-'}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-900">{item.studentName}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums flex flex-wrap items-center gap-1.5">
                                <span>{clsGrp.canonicalClass}</span>
                                {item.studentCode && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>รหัส {item.studentCode}</span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-slate-800">{item.subject}</span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-slate-900">{item.title}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{item.category || 'คะแนนเก็บ'}</span>
                                {item.note && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate max-w-[200px]">{item.note}</span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2 tabular-nums">
                                <span className="font-bold text-slate-900">
                                  {formatNum(item.score)} / {formatNum(item.maxScore)}
                                </span>
                                <span
                                  className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border ${getScoreToneClass(
                                    pct
                                  )}`}
                                >
                                  {pct.toFixed(0)}%
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-500 hidden md:table-cell tabular-nums whitespace-nowrap">
                              {item.updatedAt || item.recordedAt}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer transition-colors"
                                  title="แก้ไขคะแนน"
                                  aria-label={`แก้ไขคะแนน ${item.title}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-red-700 cursor-pointer transition-colors"
                                  title="ลบคะแนน"
                                  aria-label={`ลบคะแนน ${item.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : (
        /* =========================================================
           STUDENT VIEW (READ-ONLY): Grouped Accumulated Scores per Subject
           ========================================================= */
        <div className="space-y-4">
          {subjectGroups.map((grp) => (
            <section
              key={grp.subject}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs"
            >
              {/* Subject Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-red-700 shrink-0" />
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                      {grp.subject}
                    </h3>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                    <span>{grp.items.length} รายการคะแนน</span>
                    {grp.teacherLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                          <span>ผู้สอน: {grp.teacherLabel}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="sm:text-right shrink-0 space-y-1.5 min-w-[160px]">
                  <div className="flex sm:justify-end items-baseline gap-2 tabular-nums">
                    <span className="text-xs text-slate-500 font-medium">คะแนนเก็บสะสม</span>
                    <span className="text-lg font-bold text-slate-900">
                      {formatNum(grp.earned)} / {formatNum(grp.max)}
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded border ${getScoreToneClass(
                        grp.percent
                      )}`}
                    >
                      {grp.percent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        grp.percent >= 80
                          ? 'bg-emerald-600'
                          : grp.percent >= 60
                          ? 'bg-slate-700'
                          : 'bg-red-700'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, grp.percent))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Subject Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-4 sm:px-5">รายการคะแนน</th>
                      <th className="py-2.5 px-4 hidden sm:table-cell">ประเภท</th>
                      <th className="py-2.5 px-4 hidden md:table-cell">วันที่บันทึก</th>
                      <th className="py-2.5 px-4 sm:px-5 text-right">คะแนนที่ได้</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {grp.items.map((item) => {
                      const pct = item.maxScore > 0 ? (item.score / item.maxScore) * 100 : 0;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 sm:px-5">
                            <div className="font-semibold text-slate-900">{item.title}</div>
                            {item.note && (
                              <div className="text-xs text-slate-500 mt-0.5">{item.note}</div>
                            )}
                            <div className="text-[11px] text-slate-400 mt-0.5 sm:hidden">
                              {item.category || 'คะแนนเก็บ'} · {item.updatedAt || item.recordedAt}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 hidden sm:table-cell">
                            {item.category || 'คะแนนเก็บ'}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 hidden md:table-cell tabular-nums whitespace-nowrap">
                            {item.updatedAt || item.recordedAt}
                          </td>
                          <td className="py-3 px-4 sm:px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2 tabular-nums">
                              <span className="font-bold text-slate-900">
                                {formatNum(item.score)} / {formatNum(item.maxScore)}
                              </span>
                              <span
                                className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border ${getScoreToneClass(
                                  pct
                                )}`}
                              >
                                {pct.toFixed(0)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* =========================================================
          STUDENT VIEW (READ-ONLY): K / P / A Evaluation Results from Teacher
         ========================================================= */}
      {!isTeacher && myAssessmentDetails.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  ผลการประเมินการเรียนรู้ด้าน K / P / A ของฉัน
                </h3>
                <p className="text-xs text-slate-500">
                  คะแนนประเมินด้านความรู้ (K) · ทักษะปฏิบัติ (P) · คุณลักษณะอันพึงประสงค์/จิตพิสัย (A)
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {myAssessmentDetails.length} แผนการประเมิน
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myAssessmentDetails.map(({ record, subject, planTitle, unitName, term, teacherName }) => {
              const kMax = Number(record.knowledgeMax) || 0;
              const kGot = Number(record.knowledgeTotal) || 0;
              const pMax = Number(record.skillMax) || 0;
              const pGot = Number(record.skillTotal) || 0;
              const aMax = Number(record.affectiveMax) || 0;
              const aGot = Number(record.affectiveTotal) || 0;
              const sumGot = kGot + pGot + aGot;
              const sumMax = kMax + pMax + aMax;
              const sumPct = sumMax > 0 ? Math.round((sumGot / sumMax) * 100) : 0;

              return (
                <div
                  key={record.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-500 flex flex-wrap items-center gap-1.5">
                        <span className="text-red-700 font-bold">{subject}</span>
                        {unitName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{unitName}</span>
                          </>
                        )}
                        {term && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{term}</span>
                          </>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                        {planTitle}
                      </h4>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold shrink-0 ${
                        record.overallLevel === 'ดีมาก'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : record.overallLevel === 'ดี'
                          ? 'bg-sky-50 text-sky-800 border-sky-200'
                          : record.overallLevel === 'ผ่าน'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {record.overallLevel} ({sumPct}%)
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {kMax > 0 && (
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-[11px] text-slate-500 font-medium">ด้านความรู้ (K)</div>
                        <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                          {formatNum(kGot)} / {formatNum(kMax)}
                        </div>
                      </div>
                    )}
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                      <div className="text-[11px] text-slate-500 font-medium">ด้านทักษะ (P)</div>
                      <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {formatNum(pGot)} / {formatNum(pMax)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                      <div className="text-[11px] text-slate-500 font-medium">จิตพิสัย (A)</div>
                      <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {formatNum(aGot)} / {formatNum(aMax)}
                      </div>
                    </div>
                  </div>

                  {(record.teacherNote || teacherName) && (
                    <div className="text-xs text-slate-600 bg-white px-3 py-2 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {record.teacherNote ? `ข้อเสนอแนะ: "${record.teacherNote}"` : ''}
                      </span>
                      {teacherName && (
                        <span className="text-[11px] text-slate-400">
                          ผู้ประเมิน: {teacherName}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =========================================================
          TEACHER ADD / EDIT SCORE MODAL
         ========================================================= */}
      {isTeacher && isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-xl w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingScore ? 'แก้ไขคะแนนนักเรียน' : 'เพิ่มคะแนนนักเรียน'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ระบุข้อมูลนักเรียน รายวิชา และคะแนนเก็บที่ต้องการบันทึก
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Grade & Room & Student No (separated clearly) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ชั้น
                  </label>
                  <ModernSelect
                    value={formGrade}
                    onChange={setFormGrade}
                    allowCustom
                    searchable
                    placeholder="เลือกชั้น เช่น ม.2"
                    customPlaceholder="ค้นหาหรือพิมพ์ชั้นเรียน..."
                    options={Array.from(new Set([...availableGrades, ...GRADE_SUGGESTIONS])).map(
                      (g) => ({ value: g, label: g })
                    )}
                    ariaLabel="เลือกชั้นเรียน"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ห้อง
                  </label>
                  <ModernSelect
                    value={formRoom}
                    onChange={setFormRoom}
                    allowCustom
                    searchable
                    placeholder="เลือกห้อง เช่น ห้อง 1"
                    customPlaceholder="ค้นหาหรือพิมพ์ห้องเรียน..."
                    options={Array.from(
                      new Set([
                        ...availableRooms,
                        'ห้อง 1',
                        'ห้อง 2',
                        'ห้อง 3',
                        'ห้อง 4',
                        'ห้อง 5',
                        'ห้อง 6',
                        'ห้อง 7',
                        'ห้อง 8',
                      ])
                    ).map((r) => ({ value: r, label: r }))}
                    ariaLabel="เลือกห้องเรียน"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    เลขที่
                  </label>
                  <input
                    type="text"
                    value={formStudentNo}
                    onChange={(e) => setFormStudentNo(e.target.value)}
                    placeholder="เช่น 12"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900 tabular-nums"
                  />
                </div>
              </div>

              {/* Quick Directory Picker (filtered by selected Grade/Room if set) */}
              {modalFilteredDirectory.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    เลือกนักเรียนจากรายชื่อในระบบ (ไม่บังคับ — เลือกเพื่อกรอกอัตโนมัติ)
                  </label>
                  <ModernSelect
                    value={selectedDirectoryKey}
                    onChange={handleSelectDirectoryStudent}
                    searchable
                    placeholder="เลือกรายชื่อนักเรียน..."
                    customPlaceholder="ค้นหาชื่อ, เลขที่, หรือห้อง..."
                    options={[
                      { value: '', label: 'กรอกข้อมูลนักเรียนด้วยตนเองด้านล่าง' },
                      ...modalFilteredDirectory.map((s) => ({
                        value: s.id,
                        label: `${s.studentNo ? `เลขที่ ${s.studentNo} · ` : ''}${s.name}`,
                        description: s.studentCode ? `รหัส ${s.studentCode}` : undefined,
                        meta: s.classRoom || undefined,
                      })),
                    ]}
                    ariaLabel="เลือกนักเรียนจากรายชื่อในระบบ"
                  />
                </div>
              )}

              {/* Student Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ชื่อ-นามสกุลนักเรียน <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formStudentName}
                    onChange={(e) => setFormStudentName(e.target.value)}
                    placeholder="เช่น เด็กชายสมชาย สายวิทย์"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    รหัสนักเรียน / รหัสพนักงาน
                  </label>
                  <input
                    type="text"
                    value={formStudentCode}
                    onChange={(e) => setFormStudentCode(e.target.value)}
                    placeholder="เช่น STD-670301"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900"
                  />
                </div>
              </div>

              {/* Subject Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  รายวิชา <span className="text-red-600">*</span>
                </label>
                <ModernSelect
                  value={formSubject}
                  onChange={setFormSubject}
                  allowCustom
                  searchable
                  placeholder="เลือกรายวิชา..."
                  customPlaceholder="ค้นหาหรือพิมพ์ชื่อรายวิชา..."
                  options={subjectSuggestions.map((subj) => ({
                    value: subj,
                    label: subj,
                  }))}
                  ariaLabel="เลือกรายวิชา"
                />
              </div>

              {/* Assessment Title & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ชื่อรายการคะแนน <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="เช่น คะแนนเก็บครั้งที่ 1 / ใบงานบทที่ 2"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ประเภทคะแนน
                  </label>
                  <ModernSelect
                    value={formCategory}
                    onChange={setFormCategory}
                    searchable={false}
                    options={SCORE_CATEGORIES.map((cat) => ({
                      value: cat,
                      label: cat,
                    }))}
                    ariaLabel="เลือกประเภทคะแนน"
                  />
                </div>
              </div>

              {/* Numeric Score & Max Score */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    คะแนนที่ได้ <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={formScore}
                    onChange={(e) => setFormScore(e.target.value)}
                    placeholder="0"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-sm font-bold text-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    คะแนนเต็ม <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={formMaxScore}
                    onChange={(e) => setFormMaxScore(e.target.value)}
                    placeholder="10"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-sm font-bold text-slate-900 tabular-nums"
                  />
                </div>
              </div>

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  หมายเหตุ / ข้อเสนอแนะเพิ่มเติม
                </label>
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="ระบุหมายเหตุ (ถ้ามี)..."
                  className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-300 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingScore ? 'บันทึกการแก้ไข' : 'บันทึกคะแนน'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="ยืนยันการลบคะแนน"
        itemType="รายการคะแนน"
        itemName={
          deleteTarget
            ? `${deleteTarget.studentName} — ${deleteTarget.subject} (${deleteTarget.title})`
            : undefined
        }
        description="เมื่อลบแล้ว รายการคะแนนนี้จะถูกนำออกจากระบบและบัญชีนักเรียนทันที ไม่สามารถกู้คืนได้"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteSubjectScore(deleteTarget.id);
            showToast(`ลบรายการคะแนน "${deleteTarget.title}" เรียบร้อยแล้ว`);
            setDeleteTarget(null);
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2 text-xs font-semibold">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
