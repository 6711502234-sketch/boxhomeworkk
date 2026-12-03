import React, { useMemo, useState } from 'react';
import {
  AssessmentCriterion,
  AssessmentDomain,
  AssessmentPlan,
  StudentAssessmentRecord,
  StudentRecord,
  UserProfile,
} from '../types';
import { isClassMatching, parseClassString } from '../utils/classMatching';
import { getDefaultAcademicTerms, deriveAcademicTerm } from '../utils/thaiDate';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { ModernSelect } from './ModernControls';
import {
  ClipboardCheck,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Save,
  Users,
  CheckCircle2,
  BookOpen,
  Download,
  UserPlus,
  ChevronDown,
  ChevronUp,
  Check,
  AlertCircle,
} from 'lucide-react';

interface StudentAssessmentViewProps {
  currentUser: UserProfile;
  assessmentPlans: AssessmentPlan[];
  studentAssessments: StudentAssessmentRecord[];
  studentRecords: StudentRecord[];
  registeredUsers?: UserProfile[];
  onAddPlan: (plan: AssessmentPlan) => void;
  onUpdatePlan: (plan: AssessmentPlan) => void;
  onDeletePlan: (planId: string) => void;
  onAddStudentAssessment: (record: StudentAssessmentRecord) => void;
  onUpdateStudentAssessment: (record: StudentAssessmentRecord) => void;
  onDeleteStudentAssessment: (recordId: string) => void;
}

function isAllRoomsLabel(raw?: string): boolean {
  const clean = (raw || '').trim().toLowerCase();
  if (!clean) return true;
  return (
    clean === 'ทุกห้อง' ||
    clean === 'ทั้งหมด' ||
    clean === 'all' ||
    clean.includes('ทุกระดับ') ||
    clean.includes('ทุกชั้น') ||
    clean.includes('ทุกห้อง')
  );
}

function normalizeRoomLabel(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean || isAllRoomsLabel(clean)) return '';
  const parsed = parseClassString(clean);
  if (parsed.grade && parsed.room) {
    return `${parsed.grade.toUpperCase()}/${parsed.room}`;
  }
  if (parsed.room) return `ห้อง ${parsed.room}`;
  if (parsed.grade) return parsed.grade.toUpperCase();
  return clean;
}

function splitRoomLabel(raw?: string): { grade: string; room: string } {
  const clean = (raw || '').trim();
  if (!clean) return { grade: 'ม.2', room: 'ห้อง 1' };
  const parsed = parseClassString(clean);
  const grade = parsed.grade ? parsed.grade.toUpperCase() : '';
  const room = parsed.room ? `ห้อง ${parsed.room}` : '';
  if (grade || room) {
    return { grade: grade || 'ม.2', room: room || 'ห้อง 1' };
  }
  return { grade: clean, room: '' };
}

function composeRoomLabel(gradeInput: string, roomInput: string): string {
  const g = gradeInput.trim();
  const r = roomInput.trim().replace(/^ห้อง\s*/i, '');
  if (g && r) return `${g}/${r}`;
  if (g) return g;
  if (r) return `ห้อง ${r}`;
  return '';
}

function sortRoomsNaturally(a: string, b: string): number {
  const pa = parseClassString(a);
  const pb = parseClassString(b);
  const ga = (pa.grade || a).toUpperCase();
  const gb = (pb.grade || b).toUpperCase();
  const gradeCmp = ga.localeCompare(gb, 'th');
  if (gradeCmp !== 0) return gradeCmp;
  const ra = Number(pa.room) || 999;
  const rb = Number(pb.room) || 999;
  return ra - rb || a.localeCompare(b, 'th');
}

function getCritMaxScore(crit: AssessmentCriterion): number {
  const n = Number(crit.maxScore);
  return Number.isFinite(n) && n > 0 ? n : 4;
}

function getPlanKnowledgeCriteria(plan?: AssessmentPlan | null): AssessmentCriterion[] {
  if (!plan) return [];
  if (plan.knowledgeCriteria === undefined) return DEFAULT_KNOWLEDGE_CRITERIA;
  return Array.isArray(plan.knowledgeCriteria) ? plan.knowledgeCriteria : [];
}

const DEFAULT_KNOWLEDGE_CRITERIA: AssessmentCriterion[] = [
  {
    id: 'know-1',
    domain: 'knowledge',
    title: 'ความเข้าใจในสาระสำคัญและหลักการของบทเรียน',
    maxScore: 5,
    level4Desc: 'อธิบายหลักการ แนวคิด และเชื่อมโยงองค์ความรู้ได้ถูกต้องครบถ้วนสมบูรณ์',
    level3Desc: 'อธิบายหลักการและสาระสำคัญของบทเรียนได้ถูกต้องเป็นส่วนใหญ่',
    level2Desc: 'เข้าใจหลักการพื้นฐานบางส่วน ยังอธิบายรายละเอียดได้ไม่ครบถ้วน',
    level1Desc: 'ยังไม่สามารถอธิบายสาระสำคัญหรือหลักการของบทเรียนได้ถูกต้อง',
  },
  {
    id: 'know-2',
    domain: 'knowledge',
    title: 'การวิเคราะห์และประยุกต์ใช้ความรู้ในการตอบคำถาม/แบบฝึก',
    maxScore: 5,
    level4Desc: 'วิเคราะห์สถานการณ์และประยุกต์ใช้ความรู้แก้โจทย์ปัญหาได้อย่างแม่นยำ',
    level3Desc: 'ประยุกต์ใช้ความรู้แก้ปัญหาและตอบคำถามได้ถูกต้องตามแนวทางที่เรียน',
    level2Desc: 'ตอบคำถามเบื้องต้นได้ แต่ยังมีข้อผิดพลาดเมื่อประยุกต์กับโจทย์ใหม่',
    level1Desc: 'ไม่สามารถประยุกต์ใช้ความรู้ในการตอบคำถามหรือทำแบบฝึกหัดได้',
  },
];

const DEFAULT_SKILL_CRITERIA: AssessmentCriterion[] = [
  {
    id: 'skill-1',
    domain: 'skill',
    title: 'การปฏิบัติงานตามขั้นตอนและแก้ปัญหา',
    maxScore: 4,
    level4Desc: 'ปฏิบัติงานถูกต้องครบถ้วนทุกขั้นตอน เป็นระบบ และแก้ปัญหาเฉพาะหน้าได้อย่างคล่องแคล่ว',
    level3Desc: 'ปฏิบัติงานถูกต้องตามขั้นตอนส่วนใหญ่ แก้ปัญหาได้โดยมีผู้แนะนำเล็กน้อย',
    level2Desc: 'ปฏิบัติงานได้บางขั้นตอน ต้องอาศัยคำแนะนำจากผู้สอนเป็นระยะ',
    level1Desc: 'ไม่สามารถปฏิบัติงานตามขั้นตอนได้ ต้องได้รับการช่วยเหลือตลอดเวลา',
  },
  {
    id: 'skill-2',
    domain: 'skill',
    title: 'การสืบค้น วิเคราะห์ และนำเสนอผลงาน',
    maxScore: 4,
    level4Desc: 'สืบค้นและสังเคราะห์ข้อมูลได้ถูกต้องชัดเจน นำเสนออย่างสร้างสรรค์และสื่อสารเข้าใจง่าย',
    level3Desc: 'สืบค้นข้อมูลได้ครบถ้วน นำเสนอสาระสำคัญได้ถูกต้องและสื่อสารได้ดี',
    level2Desc: 'สืบค้นข้อมูลได้พื้นฐาน นำเสนอได้บางส่วน ยังขาดความชัดเจน',
    level1Desc: 'สืบค้นและเรียบเรียงข้อมูลไม่สมบูรณ์ ไม่สามารถนำเสนอสาระสำคัญได้',
  },
];

const DEFAULT_AFFECTIVE_CRITERIA: AssessmentCriterion[] = [
  {
    id: 'aff-1',
    domain: 'affective',
    title: 'ความรับผิดชอบและตรงต่อเวลา',
    maxScore: 4,
    level4Desc: 'ตั้งใจปฏิบัติงาน ส่งงานครบถ้วนตรงเวลาสม่ำเสมอ และดูแลความเรียบร้อยของงานดีเยี่ยม',
    level3Desc: 'รับผิดชอบงานที่ได้รับมอบหมายและส่งงานตรงเวลาเป็นส่วนใหญ่',
    level2Desc: 'ทำงานเสร็จตามที่กำหนดบ้าง มีความล่าช้าเป็นบางครั้งต้องคอยติดตาม',
    level1Desc: 'ขาดความรับผิดชอบ ไม่ส่งงานตามกำหนดเวลาแม้ได้รับการตักเตือน',
  },
  {
    id: 'aff-2',
    domain: 'affective',
    title: 'ความใฝ่เรียนรู้และการมีส่วนร่วม',
    maxScore: 4,
    level4Desc: 'กระตือรือร้น ซักถาม แสดงความคิดเห็นอย่างสร้างสรรค์ และร่วมกิจกรรมตลอดคาบเรียน',
    level3Desc: 'ตั้งใจเรียน มีส่วนร่วมในการตอบคำถามและกิจกรรมในชั้นเรียนสม่ำเสมอ',
    level2Desc: 'มีส่วนร่วมเมื่อถูกกระตุ้นหรือเรียกถามเป็นบางครั้ง',
    level1Desc: 'ไม่สนใจร่วมกิจกรรม ขาดความกระตือรือร้นในการเรียนรู้',
  },
  {
    id: 'aff-3',
    domain: 'affective',
    title: 'การมีวินัยและการทำงานร่วมกับผู้อื่น',
    maxScore: 4,
    level4Desc: 'เคารพกติกา รับฟังความคิดเห็น และช่วยเหลือเพื่อนร่วมงานอย่างเต็มใจ',
    level3Desc: 'ปฏิบัติตามกติกาของห้องเรียนและทำงานร่วมกับเพื่อนได้ดี',
    level2Desc: 'ทำงานร่วมกับผู้อื่นได้บ้าง มีบางครั้งที่ไม่ปฏิบัติตามข้อตกลง',
    level1Desc: 'ไม่ปฏิบัติตามข้อตกลงและไม่ให้ความร่วมมือในการทำงานกลุ่ม',
  },
];

const computeAssessmentSummary = (
  plan: AssessmentPlan,
  knowledgeScores: Record<string, number>,
  skillScores: Record<string, number>,
  affectiveScores: Record<string, number>
): {
  knowledgeTotal: number;
  knowledgeMax: number;
  skillTotal: number;
  skillMax: number;
  affectiveTotal: number;
  affectiveMax: number;
  overallLevel: 'ดีมาก' | 'ดี' | 'ผ่าน' | 'ไม่ผ่าน';
  passed: boolean;
} => {
  const kCriteria = getPlanKnowledgeCriteria(plan);

  let knowledgeMax = 0;
  let knowledgeTotal = 0;
  kCriteria.forEach((c) => {
    const cMax = getCritMaxScore(c);
    knowledgeMax += cMax;
    const val = Number(knowledgeScores[c.id]) || 0;
    knowledgeTotal += Math.min(cMax, Math.max(0, val));
  });

  let skillMax = 0;
  let skillTotal = 0;
  plan.skillCriteria.forEach((c) => {
    const cMax = getCritMaxScore(c);
    skillMax += cMax;
    const val = Number(skillScores[c.id]) || 0;
    skillTotal += Math.min(cMax, Math.max(0, val));
  });

  let affectiveMax = 0;
  let affectiveTotal = 0;
  plan.affectiveCriteria.forEach((c) => {
    const cMax = getCritMaxScore(c);
    affectiveMax += cMax;
    const val = Number(affectiveScores[c.id]) || 0;
    affectiveTotal += Math.min(cMax, Math.max(0, val));
  });

  const combinedMax = knowledgeMax + skillMax + affectiveMax;
  const combinedTotal = knowledgeTotal + skillTotal + affectiveTotal;
  const pct = combinedMax > 0 ? (combinedTotal / combinedMax) * 100 : 0;
  const threshold = plan.passingPercent || 60;

  let overallLevel: 'ดีมาก' | 'ดี' | 'ผ่าน' | 'ไม่ผ่าน' = 'ไม่ผ่าน';
  if (pct >= 80) {
    overallLevel = 'ดีมาก';
  } else if (pct >= 70) {
    overallLevel = 'ดี';
  } else if (pct >= threshold) {
    overallLevel = 'ผ่าน';
  }

  return {
    knowledgeTotal,
    knowledgeMax,
    skillTotal,
    skillMax,
    affectiveTotal,
    affectiveMax,
    overallLevel,
    passed: pct >= threshold,
  };
};

export const StudentAssessmentView: React.FC<StudentAssessmentViewProps> = ({
  currentUser,
  assessmentPlans,
  studentAssessments,
  studentRecords,
  registeredUsers = [],
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
  onAddStudentAssessment,
  onUpdateStudentAssessment,
  onDeleteStudentAssessment,
}) => {
  // Student directory built from registeredUsers + studentRecords
  const studentDirectory = useMemo(() => {
    const map = new Map<string, { id: string; name: string; studentNo: string; classRoom: string }>();
    registeredUsers
      .filter((u) => u.role === 'student')
      .forEach((u) => {
        if (!u.name?.trim()) return;
        map.set(u.id, {
          id: u.id,
          name: u.name.trim(),
          studentNo: u.studentNo || '',
          classRoom: normalizeRoomLabel(u.classRoom) || u.classRoom || '',
        });
      });
    studentRecords.forEach((r) => {
      if (!r.name?.trim()) return;
      if (!map.has(r.id)) {
        map.set(r.id, {
          id: r.id,
          name: r.name.trim(),
          studentNo: r.studentNo || '',
          classRoom: normalizeRoomLabel(r.classRoom) || r.classRoom || '',
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) =>
        sortRoomsNaturally(a.classRoom, b.classRoom) ||
        (Number(a.studentNo) || 999) - (Number(b.studentNo) || 999) ||
        a.name.localeCompare(b.name, 'th')
    );
  }, [registeredUsers, studentRecords]);

  // Teacher's own plans (admin sees all)
  const scopedPlans = useMemo(() => {
    const list =
      currentUser.role === 'admin'
        ? assessmentPlans
        : assessmentPlans.filter((p) => !p.teacherId || p.teacherId === currentUser.id);
    return [...list].sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
  }, [assessmentPlans, currentUser.id, currentUser.role]);

  // Distinct specific classrooms (NEVER allow mixing rooms / 'ทุกห้อง')
  const availableRooms = useMemo(() => {
    const set = new Set<string>();
    studentDirectory.forEach((s) => {
      const norm = normalizeRoomLabel(s.classRoom);
      if (norm) set.add(norm);
    });
    scopedPlans.forEach((p) => {
      const norm = normalizeRoomLabel(p.targetClass);
      if (norm) set.add(norm);
    });
    if (set.size === 0) {
      set.add('ม.2/1');
      set.add('ม.2/2');
    }
    return Array.from(set).sort(sortRoomsNaturally);
  }, [studentDirectory, scopedPlans]);

  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const activeRoom = useMemo(() => {
    if (selectedRoom && availableRooms.includes(selectedRoom)) return selectedRoom;
    return availableRooms[0] || 'ม.2/1';
  }, [selectedRoom, availableRooms]);

  // Plans belonging STRICTLY to activeRoom (no mixing across rooms)
  const roomScopedPlans = useMemo(() => {
    return scopedPlans.filter((p) => {
      if (isAllRoomsLabel(p.targetClass)) return false;
      const normPlanRoom = normalizeRoomLabel(p.targetClass);
      return normPlanRoom === activeRoom || isClassMatching(activeRoom, p.targetClass);
    });
  }, [scopedPlans, activeRoom]);

  // Student directory belonging STRICTLY to activeRoom
  const activeRoomDirectory = useMemo(() => {
    return studentDirectory.filter((s) => {
      const norm = normalizeRoomLabel(s.classRoom);
      return norm === activeRoom || isClassMatching(s.classRoom, activeRoom);
    });
  }, [studentDirectory, activeRoom]);

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const activePlan = useMemo(() => {
    if (roomScopedPlans.length === 0) return null;
    return roomScopedPlans.find((p) => p.id === selectedPlanId) || roomScopedPlans[0];
  }, [roomScopedPlans, selectedPlanId]);

  const [showRubricTable, setShowRubricTable] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [resultFilter, setResultFilter] = useState<'all' | 'ดีมาก' | 'ดี' | 'ผ่าน' | 'ไม่ผ่าน'>('all');

  // Plan Modal (Create / Edit Lesson Plan Rubric Header)
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AssessmentPlan | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [unitName, setUnitName] = useState('');
  const [lessonTopic, setLessonTopic] = useState('');
  const [planSubject, setPlanSubject] = useState(currentUser.teachingSubject || 'วิทยาการคำนวณ');
  const [planGrade, setPlanGrade] = useState('ม.2');
  const [planRoom, setPlanRoom] = useState('ห้อง 1');
  const [planTerm, setPlanTerm] = useState(() => deriveAcademicTerm());
  const [objectiveK, setObjectiveK] = useState('');
  const [objectiveP, setObjectiveP] = useState('');
  const [objectiveA, setObjectiveA] = useState('');
  const [passingPercent, setPassingPercent] = useState<number>(60);
  const [planFormError, setPlanFormError] = useState<string | null>(null);

  // Criterion Modal (Add / Edit Knowledge, Skill, or Affective Criterion inside Active Plan)
  const [isCriterionModalOpen, setIsCriterionModalOpen] = useState(false);
  const [editingCriterion, setEditingCriterion] = useState<AssessmentCriterion | null>(null);
  const [critDomain, setCritDomain] = useState<AssessmentDomain>('knowledge');
  const [critTitle, setCritTitle] = useState('');
  const [critMaxScore, setCritMaxScore] = useState<number>(4);
  const [critLevel4, setCritLevel4] = useState('');
  const [critLevel3, setCritLevel3] = useState('');
  const [critLevel2, setCritLevel2] = useState('');
  const [critLevel1, setCritLevel1] = useState('');

  // Student Row Modal (Add / Edit individual student record in Active Plan)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudentRec, setEditingStudentRec] = useState<StudentAssessmentRecord | null>(null);
  const [pickedStudentId, setPickedStudentId] = useState('');
  const [formStudentName, setFormStudentName] = useState('');
  const [formStudentNo, setFormStudentNo] = useState('');
  const [formStudentClass, setFormStudentClass] = useState('');
  const [formKnowledgeScores, setFormKnowledgeScores] = useState<Record<string, number>>({});
  const [formSkillScores, setFormSkillScores] = useState<Record<string, number>>({});
  const [formAffectiveScores, setFormAffectiveScores] = useState<Record<string, number>>({});
  const [formTeacherNote, setFormTeacherNote] = useState('');

  // Delete Modals
  const [deletePlanTarget, setDeletePlanTarget] = useState<AssessmentPlan | null>(null);
  const [deleteStudentTarget, setDeleteStudentTarget] = useState<StudentAssessmentRecord | null>(null);
  const [deleteCriterionTarget, setDeleteCriterionTarget] = useState<AssessmentCriterion | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Records belonging STRICTLY to the active plan AND matching activeRoom (never mix classrooms)
  const planRecords = useMemo(() => {
    if (!activePlan) return [];
    const targetRoom = normalizeRoomLabel(activePlan.targetClass) || activeRoom;
    return studentAssessments
      .filter((r) => {
        if (r.planId !== activePlan.id) return false;
        const recRoom = normalizeRoomLabel(r.studentClass);
        return recRoom === targetRoom || isClassMatching(r.studentClass, targetRoom);
      })
      .sort(
        (a, b) =>
          (Number(a.studentNo) || 999) - (Number(b.studentNo) || 999) ||
          a.studentName.localeCompare(b.studentName, 'th')
      );
  }, [activePlan, studentAssessments, activeRoom]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return planRecords.filter((rec) => {
      if (resultFilter !== 'all' && rec.overallLevel !== resultFilter) return false;
      if (q) {
        const hay = [rec.studentName, rec.studentNo, rec.studentClass, rec.overallLevel, rec.teacherNote]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [planRecords, searchQuery, resultFilter]);

  const activeKnowledgeCriteria = useMemo(
    () => getPlanKnowledgeCriteria(activePlan),
    [activePlan]
  );

  // Stats for active plan
  const planStats = useMemo(() => {
    const total = planRecords.length;
    const passedCount = planRecords.filter((r) => r.passed).length;
    const passRate = total > 0 ? (passedCount / total) * 100 : 0;

    const avgKnowledge =
      total > 0 ? planRecords.reduce((acc, r) => acc + (r.knowledgeTotal || 0), 0) / total : 0;
    const avgKnowledgeMax = activeKnowledgeCriteria.reduce((sum, c) => sum + getCritMaxScore(c), 0);

    const avgSkill =
      total > 0 ? planRecords.reduce((acc, r) => acc + (r.skillTotal || 0), 0) / total : 0;
    const avgSkillMax = activePlan
      ? activePlan.skillCriteria.reduce((sum, c) => sum + getCritMaxScore(c), 0)
      : 0;

    const avgAff =
      total > 0 ? planRecords.reduce((acc, r) => acc + (r.affectiveTotal || 0), 0) / total : 0;
    const avgAffMax = activePlan
      ? activePlan.affectiveCriteria.reduce((sum, c) => sum + getCritMaxScore(c), 0)
      : 0;

    return {
      total,
      passedCount,
      passRate,
      avgKnowledge,
      avgKnowledgeMax,
      avgSkill,
      avgSkillMax,
      avgAff,
      avgAffMax,
    };
  }, [planRecords, activePlan, activeKnowledgeCriteria]);

  /* ---------------- Plan CRUD Handlers ---------------- */
  const openCreatePlanModal = () => {
    const split = splitRoomLabel(activeRoom);
    setEditingPlan(null);
    setPlanTitle('');
    setUnitName('');
    setLessonTopic('');
    setPlanSubject(currentUser.teachingSubject || 'วิทยาการคำนวณ');
    setPlanGrade(split.grade);
    setPlanRoom(split.room);
    setPlanTerm(deriveAcademicTerm());
    setObjectiveK('');
    setObjectiveP('');
    setObjectiveA('');
    setPassingPercent(60);
    setPlanFormError(null);
    setIsPlanModalOpen(true);
  };

  const openEditPlanModal = (plan: AssessmentPlan) => {
    const split = splitRoomLabel(plan.targetClass);
    setEditingPlan(plan);
    setPlanTitle(plan.planTitle);
    setUnitName(plan.unitName || '');
    setLessonTopic(plan.lessonTopic || '');
    setPlanSubject(plan.subject);
    setPlanGrade(split.grade);
    setPlanRoom(split.room);
    setPlanTerm(plan.academicTerm);
    setObjectiveK(plan.objectiveK || '');
    setObjectiveP(plan.objectiveP || plan.learningIndicator || '');
    setObjectiveA(plan.objectiveA || '');
    setPassingPercent(plan.passingPercent || 60);
    setPlanFormError(null);
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setPlanFormError(null);

    if (!planSubject.trim()) {
      setPlanFormError('กรุณาระบุรายวิชา');
      return;
    }
    if (!unitName.trim() && !lessonTopic.trim() && !planTitle.trim()) {
      setPlanFormError('กรุณาระบุหน่วยการเรียนรู้ที่ และเรื่อง');
      return;
    }
    if (isAllRoomsLabel(planGrade) || isAllRoomsLabel(planRoom)) {
      setPlanFormError('กรุณาระบุชั้นและห้องเรียนเฉพาะ (เช่น ชั้น ม.2 ห้อง 1) เพื่อแยกแต่ละห้องไม่ให้ปนกัน');
      return;
    }

    const composedRoom = normalizeRoomLabel(composeRoomLabel(planGrade, planRoom)) || composeRoomLabel(planGrade, planRoom);
    if (!composedRoom || isAllRoomsLabel(composedRoom)) {
      setPlanFormError('กรุณาระบุชั้นและห้องเรียนให้ชัดเจน เช่น ม.2/1');
      return;
    }

    const cleanTopic = lessonTopic.trim();
    const cleanUnit = unitName.trim();
    const resolvedTitle = planTitle.trim() || cleanTopic || cleanUnit;
    const combinedSummary = [
      objectiveK.trim() ? `K: ${objectiveK.trim()}` : '',
      objectiveP.trim() ? `P: ${objectiveP.trim()}` : '',
      objectiveA.trim() ? `A: ${objectiveA.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const nowIso = new Date().toISOString();
    if (editingPlan) {
      const updated: AssessmentPlan = {
        ...editingPlan,
        planTitle: resolvedTitle,
        unitName: cleanUnit,
        lessonTopic: cleanTopic,
        subject: planSubject.trim(),
        targetClass: composedRoom,
        academicTerm: planTerm.trim() || deriveAcademicTerm(),
        objectiveK: objectiveK.trim(),
        objectiveP: objectiveP.trim(),
        objectiveA: objectiveA.trim(),
        learningIndicator: combinedSummary,
        passingPercent: Math.min(100, Math.max(1, Number(passingPercent) || 60)),
        updatedAt: nowIso,
      };
      onUpdatePlan(updated);
      setSelectedRoom(composedRoom);
      showToast(`อัปเดตแผนการประเมินห้อง ${composedRoom} เรียบร้อยแล้ว`);
    } else {
      const created: AssessmentPlan = {
        id: `plan-${Date.now()}`,
        teacherId: currentUser.id,
        teacherName: currentUser.name,
        planTitle: resolvedTitle,
        unitName: cleanUnit,
        lessonTopic: cleanTopic,
        subject: planSubject.trim(),
        targetClass: composedRoom,
        academicTerm: planTerm.trim() || deriveAcademicTerm(),
        objectiveK: objectiveK.trim(),
        objectiveP: objectiveP.trim(),
        objectiveA: objectiveA.trim(),
        learningIndicator: combinedSummary,
        knowledgeCriteria: DEFAULT_KNOWLEDGE_CRITERIA.map((c) => ({ ...c })),
        skillCriteria: DEFAULT_SKILL_CRITERIA.map((c) => ({ ...c })),
        affectiveCriteria: DEFAULT_AFFECTIVE_CRITERIA.map((c) => ({ ...c })),
        passingPercent: Math.min(100, Math.max(1, Number(passingPercent) || 60)),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      onAddPlan(created);
      setSelectedRoom(composedRoom);
      setSelectedPlanId(created.id);
      showToast(`สร้างแผนการประเมินห้อง ${composedRoom} เรียบร้อยแล้ว`);
    }
    setIsPlanModalOpen(false);
  };

  /* ---------------- Criterion CRUD Handlers ---------------- */
  const openAddCriterion = (domain: AssessmentDomain) => {
    setEditingCriterion(null);
    setCritDomain(domain);
    setCritTitle('');
    setCritMaxScore(domain === 'knowledge' ? 5 : 4);
    setCritLevel4(
      domain === 'knowledge'
        ? 'อธิบายหลักการ แนวคิด และประยุกต์ใช้ความรู้ได้ถูกต้องครบถ้วนสมบูรณ์'
        : domain === 'skill'
        ? 'ปฏิบัติได้ถูกต้อง ครบถ้วน คล่องแคล่ว และเป็นแบบอย่างที่ดี'
        : 'แสดงพฤติกรรมอย่างสม่ำเสมอด้วยความเต็มใจและเป็นแบบอย่างที่ดี'
    );
    setCritLevel3(
      domain === 'knowledge'
        ? 'เข้าใจหลักการและตอบคำถามได้ถูกต้องเป็นส่วนใหญ่'
        : domain === 'skill'
        ? 'ปฏิบัติได้ถูกต้องตามเกณฑ์ส่วนใหญ่'
        : 'แสดงพฤติกรรมตามข้อตกลงเป็นส่วนใหญ่'
    );
    setCritLevel2(
      domain === 'knowledge'
        ? 'เข้าใจพื้นฐานบางส่วน ยังอธิบายหรือประยุกต์ใช้ได้ไม่ครบ'
        : domain === 'skill'
        ? 'ปฏิบัติได้บางส่วน ต้องได้รับการชี้แนะเพิ่มเติม'
        : 'แสดงพฤติกรรมเมื่อได้รับการกระตุ้นหรือแนะนำ'
    );
    setCritLevel1(
      domain === 'knowledge'
        ? 'ยังไม่สามารถอธิบายหรือประยุกต์ใช้ความรู้ตามตัวชี้วัดได้'
        : domain === 'skill'
        ? 'ยังไม่สามารถปฏิบัติได้ตามเกณฑ์ที่กำหนด'
        : 'ไม่แสดงพฤติกรรมที่พึงประสงค์ ต้องได้รับการปรับปรุง'
    );
    setIsCriterionModalOpen(true);
  };

  const openEditCriterion = (crit: AssessmentCriterion) => {
    setEditingCriterion(crit);
    setCritDomain(crit.domain);
    setCritTitle(crit.title);
    setCritMaxScore(getCritMaxScore(crit));
    setCritLevel4(crit.level4Desc);
    setCritLevel3(crit.level3Desc);
    setCritLevel2(crit.level2Desc);
    setCritLevel1(crit.level1Desc);
    setIsCriterionModalOpen(true);
  };

  const handleSaveCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan || !critTitle.trim()) return;

    const cleanMax = Math.max(1, Math.min(100, Math.round(Number(critMaxScore) || 4)));
    const critItem: AssessmentCriterion = {
      id: editingCriterion ? editingCriterion.id : `${critDomain}-${Date.now()}`,
      domain: critDomain,
      title: critTitle.trim(),
      maxScore: cleanMax,
      level4Desc: critLevel4.trim() || 'ดีมาก',
      level3Desc: critLevel3.trim() || 'ดี',
      level2Desc: critLevel2.trim() || 'พอใช้',
      level1Desc: critLevel1.trim() || 'ปรับปรุง',
    };

    const currentK = getPlanKnowledgeCriteria(activePlan);
    const oldDomain = editingCriterion?.domain;

    let nextKnowledge = currentK.filter((c) => !(editingCriterion && oldDomain !== critDomain && c.id === critItem.id));
    let nextSkills = activePlan.skillCriteria.filter((c) => !(editingCriterion && oldDomain !== critDomain && c.id === critItem.id));
    let nextAffectives = activePlan.affectiveCriteria.filter((c) => !(editingCriterion && oldDomain !== critDomain && c.id === critItem.id));

    if (critDomain === 'knowledge') {
      const exists = nextKnowledge.some((c) => c.id === critItem.id);
      nextKnowledge = exists
        ? nextKnowledge.map((c) => (c.id === critItem.id ? critItem : c))
        : [...nextKnowledge, critItem];
    } else if (critDomain === 'skill') {
      const exists = nextSkills.some((c) => c.id === critItem.id);
      nextSkills = exists
        ? nextSkills.map((c) => (c.id === critItem.id ? critItem : c))
        : [...nextSkills, critItem];
    } else {
      const exists = nextAffectives.some((c) => c.id === critItem.id);
      nextAffectives = exists
        ? nextAffectives.map((c) => (c.id === critItem.id ? critItem : c))
        : [...nextAffectives, critItem];
    }

    const updatedPlan: AssessmentPlan = {
      ...activePlan,
      knowledgeCriteria: nextKnowledge,
      skillCriteria: nextSkills,
      affectiveCriteria: nextAffectives,
      updatedAt: new Date().toISOString(),
    };
    onUpdatePlan(updatedPlan);

    // Recompute totals on existing records in this plan (including clamping to new maxScore)
    planRecords.forEach((rec) => {
      const nextKScores = { ...(rec.knowledgeScores || {}) };
      const nextSScores = { ...rec.skillScores };
      const nextAScores = { ...rec.affectiveScores };

      if (editingCriterion && oldDomain && oldDomain !== critDomain) {
        const movedVal =
          oldDomain === 'knowledge'
            ? nextKScores[critItem.id]
            : oldDomain === 'skill'
            ? nextSScores[critItem.id]
            : nextAScores[critItem.id];
        delete nextKScores[critItem.id];
        delete nextSScores[critItem.id];
        delete nextAScores[critItem.id];
        if (movedVal !== undefined) {
          if (critDomain === 'knowledge') nextKScores[critItem.id] = Math.min(cleanMax, movedVal);
          else if (critDomain === 'skill') nextSScores[critItem.id] = Math.min(cleanMax, movedVal);
          else nextAScores[critItem.id] = Math.min(cleanMax, movedVal);
        }
      }

      const summary = computeAssessmentSummary(updatedPlan, nextKScores, nextSScores, nextAScores);
      onUpdateStudentAssessment({
        ...rec,
        knowledgeScores: nextKScores,
        skillScores: nextSScores,
        affectiveScores: nextAScores,
        ...summary,
        updatedAt: new Date().toISOString(),
      });
    });

    setIsCriterionModalOpen(false);
    showToast(editingCriterion ? 'แก้ไขตัวชี้วัดและเกณฑ์คะแนนแล้ว' : 'เพิ่มตัวชี้วัดใหม่ในตารางเกณฑ์แล้ว');
  };

  const handleConfirmDeleteCriterion = () => {
    if (!activePlan || !deleteCriterionTarget) return;
    const updatedPlan: AssessmentPlan = {
      ...activePlan,
      knowledgeCriteria: getPlanKnowledgeCriteria(activePlan).filter((c) => c.id !== deleteCriterionTarget.id),
      skillCriteria: activePlan.skillCriteria.filter((c) => c.id !== deleteCriterionTarget.id),
      affectiveCriteria: activePlan.affectiveCriteria.filter((c) => c.id !== deleteCriterionTarget.id),
      updatedAt: new Date().toISOString(),
    };
    onUpdatePlan(updatedPlan);
    planRecords.forEach((rec) => {
      const nextK = { ...(rec.knowledgeScores || {}) };
      const nextSkills = { ...rec.skillScores };
      const nextAff = { ...rec.affectiveScores };
      delete nextK[deleteCriterionTarget.id];
      delete nextSkills[deleteCriterionTarget.id];
      delete nextAff[deleteCriterionTarget.id];
      const summary = computeAssessmentSummary(updatedPlan, nextK, nextSkills, nextAff);
      onUpdateStudentAssessment({
        ...rec,
        knowledgeScores: nextK,
        skillScores: nextSkills,
        affectiveScores: nextAff,
        ...summary,
        updatedAt: new Date().toISOString(),
      });
    });
    setDeleteCriterionTarget(null);
    showToast('ลบตัวชี้วัดออกจากแผนประเมินแล้ว');
  };

  /* ---------------- Student Assessment Row Handlers ---------------- */
  const handleQuickScoreChange = (
    rec: StudentAssessmentRecord,
    domain: AssessmentDomain,
    criterionId: string,
    scoreVal: number,
    maxScore: number
  ) => {
    if (!activePlan) return;
    const clamped = Math.min(maxScore, Math.max(0, Number.isFinite(scoreVal) ? scoreVal : 0));
    const currentK = { ...(rec.knowledgeScores || {}) };
    const nextKnowledgeScores =
      domain === 'knowledge' ? { ...currentK, [criterionId]: clamped } : currentK;
    const nextSkillScores =
      domain === 'skill' ? { ...rec.skillScores, [criterionId]: clamped } : { ...rec.skillScores };
    const nextAffScores =
      domain === 'affective'
        ? { ...rec.affectiveScores, [criterionId]: clamped }
        : { ...rec.affectiveScores };

    const summary = computeAssessmentSummary(
      activePlan,
      nextKnowledgeScores,
      nextSkillScores,
      nextAffScores
    );
    onUpdateStudentAssessment({
      ...rec,
      knowledgeScores: nextKnowledgeScores,
      skillScores: nextSkillScores,
      affectiveScores: nextAffScores,
      ...summary,
      updatedAt: new Date().toISOString(),
    });
  };

  const buildDefaultScores = (criteria: AssessmentCriterion[]): Record<string, number> => {
    const out: Record<string, number> = {};
    criteria.forEach((c) => {
      const maxS = getCritMaxScore(c);
      out[c.id] = maxS <= 4 ? Math.min(maxS, 3) : Math.round(maxS * 0.75);
    });
    return out;
  };

  const openAddStudentModal = () => {
    if (!activePlan) return;
    const lockedRoom = normalizeRoomLabel(activePlan.targetClass) || activeRoom;
    setEditingStudentRec(null);
    setPickedStudentId('');
    setFormStudentName('');
    setFormStudentNo('');
    setFormStudentClass(lockedRoom);
    setFormKnowledgeScores(buildDefaultScores(getPlanKnowledgeCriteria(activePlan)));
    setFormSkillScores(buildDefaultScores(activePlan.skillCriteria));
    setFormAffectiveScores(buildDefaultScores(activePlan.affectiveCriteria));
    setFormTeacherNote('');
    setIsStudentModalOpen(true);
  };

  const openEditStudentModal = (rec: StudentAssessmentRecord) => {
    const lockedRoom = normalizeRoomLabel(activePlan?.targetClass) || rec.studentClass || activeRoom;
    setEditingStudentRec(rec);
    setPickedStudentId(rec.studentId);
    setFormStudentName(rec.studentName);
    setFormStudentNo(rec.studentNo || '');
    setFormStudentClass(lockedRoom);
    setFormKnowledgeScores({ ...(rec.knowledgeScores || {}) });
    setFormSkillScores({ ...rec.skillScores });
    setFormAffectiveScores({ ...rec.affectiveScores });
    setFormTeacherNote(rec.teacherNote || '');
    setIsStudentModalOpen(true);
  };

  const handleSaveStudentModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan || !formStudentName.trim()) return;

    const lockedRoom = normalizeRoomLabel(activePlan.targetClass) || activeRoom;
    const summary = computeAssessmentSummary(
      activePlan,
      formKnowledgeScores,
      formSkillScores,
      formAffectiveScores
    );
    const nowDisplay = new Date().toLocaleDateString('th-TH', { dateStyle: 'medium' });

    if (editingStudentRec) {
      onUpdateStudentAssessment({
        ...editingStudentRec,
        studentName: formStudentName.trim(),
        studentNo: formStudentNo.trim(),
        studentClass: lockedRoom,
        knowledgeScores: formKnowledgeScores,
        skillScores: formSkillScores,
        affectiveScores: formAffectiveScores,
        ...summary,
        teacherNote: formTeacherNote.trim(),
        updatedAt: new Date().toISOString(),
      });
      showToast(`บันทึกการแก้ไขผลประเมินของ ${formStudentName.trim()} (${lockedRoom}) แล้ว`);
    } else {
      const studentId = pickedStudentId.trim() || `std-${Date.now()}`;
      const created: StudentAssessmentRecord = {
        id: `eval-${activePlan.id}-${studentId}-${Date.now()}`.slice(0, 120),
        planId: activePlan.id,
        teacherId: currentUser.id,
        studentId,
        studentName: formStudentName.trim(),
        studentNo: formStudentNo.trim(),
        studentClass: lockedRoom,
        knowledgeScores: formKnowledgeScores,
        skillScores: formSkillScores,
        affectiveScores: formAffectiveScores,
        ...summary,
        teacherNote: formTeacherNote.trim(),
        evaluatedAt: nowDisplay,
        updatedAt: new Date().toISOString(),
      };
      onAddStudentAssessment(created);
      showToast(`เพิ่ม ${formStudentName.trim()} (${lockedRoom}) เข้าตารางประเมินแล้ว`);
    }
    setIsStudentModalOpen(false);
  };

  const handleImportClassStudents = () => {
    if (!activePlan) return;
    const lockedRoom = normalizeRoomLabel(activePlan.targetClass) || activeRoom;
    const existingIds = new Set(planRecords.map((r) => r.studentId));
    const matching = activeRoomDirectory.filter((s) => !existingIds.has(s.id));

    if (matching.length === 0) {
      showToast(`ไม่พบรายชื่อนักเรียนใหม่ในห้อง ${lockedRoom}`);
      return;
    }

    const nowDisplay = new Date().toLocaleDateString('th-TH', { dateStyle: 'medium' });
    const defaultK = buildDefaultScores(getPlanKnowledgeCriteria(activePlan));
    const defaultSkills = buildDefaultScores(activePlan.skillCriteria);
    const defaultAff = buildDefaultScores(activePlan.affectiveCriteria);
    const summary = computeAssessmentSummary(activePlan, defaultK, defaultSkills, defaultAff);

    matching.forEach((std, idx) => {
      const rec: StudentAssessmentRecord = {
        id: `eval-${activePlan.id}-${std.id}`.slice(0, 120),
        planId: activePlan.id,
        teacherId: currentUser.id,
        studentId: std.id,
        studentName: std.name,
        studentNo: std.studentNo,
        studentClass: lockedRoom,
        knowledgeScores: { ...defaultK },
        skillScores: { ...defaultSkills },
        affectiveScores: { ...defaultAff },
        ...summary,
        teacherNote: '',
        evaluatedAt: nowDisplay,
        updatedAt: new Date(Date.now() + idx).toISOString(),
      };
      onAddStudentAssessment(rec);
    });

    showToast(`นำเข้านักเรียนห้อง ${lockedRoom} จำนวน ${matching.length} คนเรียบร้อยแล้ว`);
  };

  const handleExportCsv = () => {
    if (!activePlan || planRecords.length === 0) return;
    const kList = getPlanKnowledgeCriteria(activePlan);
    const kHeaders = kList.map((c, idx) => `K${idx + 1}: ${c.title} (เต็ม ${getCritMaxScore(c)})`);
    const skillHeaders = activePlan.skillCriteria.map(
      (c, idx) => `P${idx + 1}: ${c.title} (เต็ม ${getCritMaxScore(c)})`
    );
    const affHeaders = activePlan.affectiveCriteria.map(
      (c, idx) => `A${idx + 1}: ${c.title} (เต็ม ${getCritMaxScore(c)})`
    );
    const kMaxSum = kList.reduce((s, c) => s + getCritMaxScore(c), 0);
    const pMaxSum = activePlan.skillCriteria.reduce((s, c) => s + getCritMaxScore(c), 0);
    const aMaxSum = activePlan.affectiveCriteria.reduce((s, c) => s + getCritMaxScore(c), 0);

    const headers = [
      'เลขที่',
      'ชื่อ-นามสกุล',
      'ชั้นเรียน',
      ...kHeaders,
      ...(kList.length > 0 ? [`รวมความรู้ K (${kMaxSum})`] : []),
      ...skillHeaders,
      `รวมทักษะ P (${pMaxSum})`,
      ...affHeaders,
      `รวมจิตพิสัย A (${aMaxSum})`,
      `รวมทั้งหมด (${kMaxSum + pMaxSum + aMaxSum})`,
      'สรุปผลการประเมิน',
      'หมายเหตุ',
    ];

    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = planRecords.map((rec) => {
      const kVals = kList.map((c) => rec.knowledgeScores?.[c.id] ?? 0);
      const kTot = rec.knowledgeTotal ?? kVals.reduce((a, b) => a + b, 0);
      const totalAll = kTot + (rec.skillTotal || 0) + (rec.affectiveTotal || 0);
      return [
        rec.studentNo || '-',
        rec.studentName,
        rec.studentClass,
        ...kVals,
        ...(kList.length > 0 ? [kTot] : []),
        ...activePlan.skillCriteria.map((c) => rec.skillScores[c.id] ?? 0),
        rec.skillTotal,
        ...activePlan.affectiveCriteria.map((c) => rec.affectiveScores[c.id] ?? 0),
        rec.affectiveTotal,
        totalAll,
        rec.overallLevel,
        rec.teacherNote || '',
      ];
    });

    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ประเมินKPA_${activePlan.targetClass}_${activePlan.planTitle}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getLevelBadgeStyle = (level: StudentAssessmentRecord['overallLevel']) => {
    if (level === 'ดีมาก') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (level === 'ดี') return 'bg-sky-50 text-sky-800 border-sky-200';
    if (level === 'ผ่าน') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-rose-50 text-rose-800 border-rose-200';
  };

  return (
    <div className="space-y-6">
      {/* Header & Plan Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                ประเมินนักเรียน (ด้าน K / P / A ตามแผนการจัดการเรียนรู้)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                ตารางเกณฑ์การประเมินด้านความรู้ (K) ด้านทักษะ (P) และด้านจิตพิสัย (A) พร้อมกำหนดคะแนนเต็มแต่ละเกณฑ์ได้
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreatePlanModal}
            className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>สร้างแผนประเมินห้อง {activeRoom}</span>
          </button>
        </div>

        {/* Strict Classroom & Plan Cascading Dropdowns (แยกแต่ละห้อง ห้ามปนกัน) */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
              ห้องเรียน (แยกแต่ละห้อง)
            </label>
            <ModernSelect
              value={activeRoom}
              onChange={(roomLabel) => {
                setSelectedRoom(roomLabel);
                setSelectedPlanId('');
              }}
              searchable={availableRooms.length > 6}
              placeholder="เลือกห้องเรียน..."
              options={availableRooms.map((roomLabel) => {
                const roomPlanCount = scopedPlans.filter(
                  (p) =>
                    !isAllRoomsLabel(p.targetClass) &&
                    (normalizeRoomLabel(p.targetClass) === roomLabel ||
                      isClassMatching(roomLabel, p.targetClass))
                ).length;
                const roomStudentCount = studentDirectory.filter(
                  (s) =>
                    normalizeRoomLabel(s.classRoom) === roomLabel ||
                    isClassMatching(s.classRoom, roomLabel)
                ).length;
                return {
                  value: roomLabel,
                  label: `ห้อง ${roomLabel}`,
                  meta: `${roomStudentCount} คน · ${roomPlanCount} แผนฯ`,
                };
              })}
              ariaLabel="เลือกห้องเรียน"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
              แผนการจัดการเรียนรู้ของห้อง {activeRoom}
            </label>
            {roomScopedPlans.length > 0 ? (
              <ModernSelect
                value={activePlan?.id || ''}
                onChange={setSelectedPlanId}
                searchable={roomScopedPlans.length > 5}
                placeholder="เลือกแผนการจัดการเรียนรู้..."
                options={roomScopedPlans.map((plan) => ({
                  value: plan.id,
                  label: plan.lessonTopic || plan.planTitle,
                  description: plan.unitName || undefined,
                  meta: plan.subject,
                }))}
                ariaLabel="เลือกแผนการจัดการเรียนรู้"
              />
            ) : (
              <div className="px-3.5 py-2.5 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
                ยังไม่มีแผนฯ สำหรับห้อง {activeRoom}
              </div>
            )}
          </div>

          {activePlan && (
            <div className="md:col-span-3 flex items-center md:justify-end gap-2">
              <button
                type="button"
                onClick={() => openEditPlanModal(activePlan)}
                className="flex-1 md:flex-initial px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>แก้ไขแผนฯ</span>
              </button>
              <button
                type="button"
                onClick={() => setDeletePlanTarget(activePlan)}
                className="flex-1 md:flex-initial px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ลบแผนฯ</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State when no AssessmentPlan created yet for activeRoom */}
      {!activePlan ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-12 text-center space-y-4 shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-slate-900">
              ยังไม่มีตารางประเมินนักเรียนของห้อง {activeRoom}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              สร้างแผนการจัดการเรียนรู้เฉพาะห้อง {activeRoom} (ระบุหน่วยการเรียนรู้ที่, เรื่อง, จุดประสงค์ K / P / A) เพื่อแยกประเมินนักเรียนในห้องนี้ไม่ให้ปนกับห้องอื่น ({activeRoomDirectory.length} คนในห้องนี้)
            </p>
          </div>
          <button
            type="button"
            onClick={openCreatePlanModal}
            className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>สร้างแผนประเมินสำหรับห้อง {activeRoom}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Lesson Plan Header Metadata Card (Separated Unit, Topic, K, P, A) + Rubric Criteria Matrix */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/60 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-bold">
                      ห้อง {activePlan.targetClass}
                    </span>
                    <span className="font-semibold text-red-700">{activePlan.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activePlan.academicTerm}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">เกณฑ์ผ่านร้อยละ {activePlan.passingPercent}%</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{activePlan.planTitle}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRubricTable((v) => !v)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start whitespace-nowrap"
                >
                  {showRubricTable ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      <span>ซ่อนตารางเกณฑ์ (Rubric)</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      <span>แสดงตารางเกณฑ์ (Rubric)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Structured Lesson Plan Sections: หน่วยการเรียนรู้ที่ / เรื่อง / K / P / A */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    หน่วยการเรียนรู้ที่
                  </div>
                  <div className="font-semibold text-slate-900 mt-1">
                    {activePlan.unitName || '-'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    เรื่อง
                  </div>
                  <div className="font-semibold text-slate-900 mt-1">
                    {activePlan.lessonTopic || activePlan.planTitle || '-'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-sky-800">
                    จุดประสงค์การเรียนรู้ / ตัวชี้วัด K (ด้านความรู้)
                  </div>
                  <p className="text-slate-700 mt-1 leading-relaxed whitespace-pre-line">
                    {activePlan.objectiveK || '-'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-900">
                    จุดประสงค์การเรียนรู้ / ตัวชี้วัด P (ด้านทักษะ/กระบวนการ)
                  </div>
                  <p className="text-slate-700 mt-1 leading-relaxed whitespace-pre-line">
                    {activePlan.objectiveP || activePlan.learningIndicator || '-'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-red-800">
                    จุดประสงค์การเรียนรู้ / ตัวชี้วัด A (ด้านจิตพิสัย/คุณลักษณะ)
                  </div>
                  <p className="text-slate-700 mt-1 leading-relaxed whitespace-pre-line">
                    {activePlan.objectiveA || '-'}
                  </p>
                </div>
              </div>
            </div>

            {showRubricTable && (
              <div className="p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      ตารางเกณฑ์การประเมิน (Rubric Assessment) ตามแผนการจัดการเรียนรู้
                    </h4>
                    <p className="text-xs text-slate-500">
                      กำหนดตัวชี้วัดและคะแนนเต็มของแต่ละประเด็นได้อย่างอิสระ พร้อมคำอธิบายระดับคุณภาพ 4 ระดับ
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAddCriterion('knowledge')}
                      className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มประเด็นด้านความรู้ (K)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddCriterion('skill')}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มประเด็นด้านทักษะ (P)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddCriterion('affective')}
                      className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มประเด็นด้านจิตพิสัย (A)</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-300 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                        <th className="p-3 border-r border-slate-300 min-w-[200px]">
                          ประเด็นการประเมิน / คะแนนเต็ม
                        </th>
                        <th className="p-3 border-r border-slate-300 min-w-[140px] text-center bg-emerald-50/70">
                          ดีมาก (80%+)
                        </th>
                        <th className="p-3 border-r border-slate-300 min-w-[140px] text-center bg-sky-50/70">
                          ดี (70–79%)
                        </th>
                        <th className="p-3 border-r border-slate-300 min-w-[140px] text-center bg-amber-50/70">
                          พอใช้ (50–69%)
                        </th>
                        <th className="p-3 border-r border-slate-300 min-w-[140px] text-center bg-rose-50/70">
                          ปรับปรุง (&lt;50%)
                        </th>
                        <th className="p-3 text-center w-20">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Domain 1: Knowledge (K) */}
                      <tr className="bg-sky-50/70 border-b border-slate-300">
                        <td colSpan={6} className="px-3 py-2 font-bold text-sky-950">
                          1. ด้านความรู้ (Knowledge : K) — {activeKnowledgeCriteria.length} ตัวชี้วัด (เต็ม {activeKnowledgeCriteria.reduce((s, c) => s + getCritMaxScore(c), 0)} คะแนน)
                        </td>
                      </tr>
                      {activeKnowledgeCriteria.length === 0 ? (
                        <tr className="border-b border-slate-200 bg-white">
                          <td colSpan={6} className="p-3 text-center text-slate-500">
                            ยังไม่มีตัวชี้วัดด้านความรู้ (K) ในแผนนี้ — กดปุ่ม &ldquo;+ เพิ่มประเด็นด้านความรู้ (K)&rdquo; ด้านบนเพื่อกำหนดเกณฑ์คะแนน
                          </td>
                        </tr>
                      ) : (
                        activeKnowledgeCriteria.map((crit, idx) => (
                          <tr key={crit.id} className="border-b border-slate-200 hover:bg-slate-50/50 align-top">
                            <td className="p-3 border-r border-slate-200 font-semibold text-slate-900">
                              <div>
                                <span className="text-sky-700 font-mono mr-1.5">K{idx + 1}.</span>
                                {crit.title}
                              </div>
                              <div className="text-[11px] font-semibold text-sky-700 mt-1 tabular-nums">
                                เกณฑ์คะแนนเต็ม: {getCritMaxScore(crit)} คะแนน
                              </div>
                            </td>
                            <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                              {crit.level4Desc}
                            </td>
                            <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                              {crit.level3Desc}
                            </td>
                            <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                              {crit.level2Desc}
                            </td>
                            <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                              {crit.level1Desc}
                            </td>
                            <td className="p-3 text-center whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditCriterion(crit)}
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                                  title="แก้ไขเกณฑ์และคะแนนเต็ม"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteCriterionTarget(crit)}
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-red-700 cursor-pointer"
                                  title="ลบตัวชี้วัด"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}

                      {/* Domain 2: Skills (P) */}
                      <tr className="bg-slate-50 border-b border-slate-300">
                        <td colSpan={6} className="px-3 py-2 font-bold text-slate-900">
                          2. ด้านทักษะ / กระบวนการ (Psychomotor : P) — {activePlan.skillCriteria.length} ตัวชี้วัด (เต็ม {activePlan.skillCriteria.reduce((s, c) => s + getCritMaxScore(c), 0)} คะแนน)
                        </td>
                      </tr>
                      {activePlan.skillCriteria.map((crit, idx) => (
                        <tr key={crit.id} className="border-b border-slate-200 hover:bg-slate-50/50 align-top">
                          <td className="p-3 border-r border-slate-200 font-semibold text-slate-900">
                            <div>
                              <span className="text-slate-800 font-mono mr-1.5">P{idx + 1}.</span>
                              {crit.title}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-600 mt-1 tabular-nums">
                              เกณฑ์คะแนนเต็ม: {getCritMaxScore(crit)} คะแนน
                            </div>
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level4Desc}
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level3Desc}
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level2Desc}
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level1Desc}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditCriterion(crit)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title="แก้ไขเกณฑ์และคะแนนเต็ม"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteCriterionTarget(crit)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-red-700 cursor-pointer"
                                title="ลบตัวชี้วัด"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {/* Domain 3: Affective (A) */}
                      <tr className="bg-red-50/40 border-b border-slate-300">
                        <td colSpan={6} className="px-3 py-2 font-bold text-red-950">
                          3. ด้านจิตพิสัย / คุณลักษณะอันพึงประสงค์ (Affective : A) — {activePlan.affectiveCriteria.length} ตัวชี้วัด (เต็ม {activePlan.affectiveCriteria.reduce((s, c) => s + getCritMaxScore(c), 0)} คะแนน)
                        </td>
                      </tr>
                      {activePlan.affectiveCriteria.map((crit, idx) => (
                        <tr key={crit.id} className="border-b border-slate-200 hover:bg-slate-50/50 align-top">
                          <td className="p-3 border-r border-slate-200 font-semibold text-slate-900">
                            <div>
                              <span className="text-red-700 font-mono mr-1.5">A{idx + 1}.</span>
                              {crit.title}
                            </div>
                            <div className="text-[11px] font-semibold text-red-700 mt-1 tabular-nums">
                              เกณฑ์คะแนนเต็ม: {getCritMaxScore(crit)} คะแนน
                            </div>
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level4Desc}
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level3Desc}
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level2Desc}
                          </td>
                          <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed">
                            {crit.level1Desc}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditCriterion(crit)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title="แก้ไขเกณฑ์และคะแนนเต็ม"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteCriterionTarget(crit)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-red-700 cursor-pointer"
                                title="ลบตัวชี้วัด"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Student Evaluation Matrix Table */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {/* Summary Strip + Actions */}
            <div className="p-5 border-b border-slate-200 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    แบบบันทึกผลการประเมินนักเรียน ห้อง {activePlan.targetClass} (ด้าน K / P / A)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    แสดงเฉพาะนักเรียนห้อง {activePlan.targetClass} แยกออกจากห้องอื่น — กรอกหรือกดเลือกคะแนนตามเกณฑ์ที่กำหนดได้ทันที
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleImportClassStudents}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-600" />
                    <span>ดึงรายชื่อนักเรียนห้อง {activePlan.targetClass}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAddStudentModal}
                    className="px-3.5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>เพิ่มนักเรียนเข้าตาราง</span>
                  </button>
                  {planRecords.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>ส่งออก CSV</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 5 KPI Counters (including K, P, A averages) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-medium text-slate-500">นักเรียนในตาราง</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                    {planStats.total} คน
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-medium text-emerald-700">ผ่านเกณฑ์</div>
                  <div className="text-lg font-bold text-emerald-700 mt-0.5 tabular-nums">
                    {planStats.passedCount} คน ({planStats.passRate.toFixed(0)}%)
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200">
                  <div className="text-[11px] font-medium text-sky-800">เฉลี่ยด้านความรู้ (K)</div>
                  <div className="text-lg font-bold text-sky-900 mt-0.5 tabular-nums">
                    {planStats.avgKnowledge.toFixed(1)} / {planStats.avgKnowledgeMax}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-medium text-slate-500">เฉลี่ยด้านทักษะ (P)</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                    {planStats.avgSkill.toFixed(1)} / {planStats.avgSkillMax}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-red-50/40 border border-red-200/70">
                  <div className="text-[11px] font-medium text-red-800">เฉลี่ยด้านจิตพิสัย (A)</div>
                  <div className="text-lg font-bold text-red-900 mt-0.5 tabular-nums">
                    {planStats.avgAff.toFixed(1)} / {planStats.avgAffMax}
                  </div>
                </div>
              </div>

              {/* Search & Result Filter Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาชื่อนักเรียน, เลขที่, ชั้นเรียน, หรือหมายเหตุ..."
                    className="w-full bg-slate-50 pl-10 pr-9 py-2 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-xs sm:text-sm text-slate-900"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="w-full sm:w-48 shrink-0">
                  <ModernSelect
                    size="sm"
                    value={resultFilter}
                    onChange={(val) =>
                      setResultFilter(val as 'all' | 'ดีมาก' | 'ดี' | 'ผ่าน' | 'ไม่ผ่าน')
                    }
                    searchable={false}
                    options={[
                      { value: 'all', label: 'ผลการประเมิน: ทุกระดับ' },
                      { value: 'ดีมาก', label: 'ดีมาก' },
                      { value: 'ดี', label: 'ดี' },
                      { value: 'ผ่าน', label: 'ผ่าน' },
                      { value: 'ไม่ผ่าน', label: 'ไม่ผ่าน' },
                    ]}
                    ariaLabel="กรองตามระดับผลการประเมิน"
                  />
                </div>
              </div>
            </div>

            {/* Matrix Table */}
            {filteredRecords.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Users className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  {planRecords.length === 0
                    ? 'ยังไม่มีรายชื่อนักเรียนในแบบประเมินนี้'
                    : 'ไม่พบรายชื่อนักเรียนตามเงื่อนไขที่ค้นหา'}
                </p>
                <p className="text-xs text-slate-500">
                  กดปุ่ม &ldquo;ดึงรายชื่อนักเรียนทั้งห้อง&rdquo; หรือ &ldquo;เพิ่มนักเรียนเข้าตาราง&rdquo; เพื่อเริ่มบันทึกผลการประเมิน
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <th rowSpan={2} className="p-2.5 border-r border-slate-300 text-center w-14">
                        เลขที่
                      </th>
                      <th rowSpan={2} className="p-2.5 border-r border-slate-300 min-w-[165px]">
                        ชื่อ-นามสกุล
                      </th>
                      <th rowSpan={2} className="p-2.5 border-r border-slate-300 text-center min-w-[75px]">
                        ชั้น
                      </th>
                      {activeKnowledgeCriteria.length > 0 && (
                        <th
                          colSpan={activeKnowledgeCriteria.length + 1}
                          className="p-2 border-r border-slate-300 text-center bg-sky-50 text-sky-950"
                        >
                          ด้านความรู้ (K)
                        </th>
                      )}
                      <th
                        colSpan={activePlan.skillCriteria.length + 1}
                        className="p-2 border-r border-slate-300 text-center bg-slate-200/70 text-slate-900"
                      >
                        ด้านทักษะ / กระบวนการ (P)
                      </th>
                      <th
                        colSpan={activePlan.affectiveCriteria.length + 1}
                        className="p-2 border-r border-slate-300 text-center bg-red-50 text-red-900"
                      >
                        ด้านจิตพิสัย (A)
                      </th>
                      <th rowSpan={2} className="p-2.5 border-r border-slate-300 text-center min-w-[85px]">
                        รวม (K+P+A)
                      </th>
                      <th rowSpan={2} className="p-2.5 border-r border-slate-300 text-center min-w-[95px]">
                        สรุปผล
                      </th>
                      <th rowSpan={2} className="p-2.5 border-r border-slate-300 min-w-[120px]">
                        หมายเหตุ
                      </th>
                      <th rowSpan={2} className="p-2.5 text-center w-20">
                        จัดการ
                      </th>
                    </tr>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-300">
                      {activeKnowledgeCriteria.map((c, idx) => (
                        <th
                          key={c.id}
                          className="p-2 border-r border-slate-200 text-center min-w-[105px] bg-sky-50/40"
                          title={c.title}
                        >
                          <div className="font-mono text-sky-700">
                            K{idx + 1} <span className="text-[10px] font-sans text-slate-500">({getCritMaxScore(c)})</span>
                          </div>
                          <div className="text-[10px] font-medium text-slate-600 truncate max-w-[105px] mx-auto">
                            {c.title}
                          </div>
                        </th>
                      ))}
                      {activeKnowledgeCriteria.length > 0 && (
                        <th className="p-2 border-r border-slate-300 text-center min-w-[65px] bg-sky-50/70">
                          รวม K
                        </th>
                      )}

                      {activePlan.skillCriteria.map((c, idx) => (
                        <th
                          key={c.id}
                          className="p-2 border-r border-slate-200 text-center min-w-[105px]"
                          title={c.title}
                        >
                          <div className="font-mono text-slate-900">
                            P{idx + 1} <span className="text-[10px] font-sans text-slate-500">({getCritMaxScore(c)})</span>
                          </div>
                          <div className="text-[10px] font-medium text-slate-600 truncate max-w-[105px] mx-auto">
                            {c.title}
                          </div>
                        </th>
                      ))}
                      <th className="p-2 border-r border-slate-300 text-center min-w-[65px] bg-slate-100">
                        รวม P
                      </th>

                      {activePlan.affectiveCriteria.map((c, idx) => (
                        <th
                          key={c.id}
                          className="p-2 border-r border-slate-200 text-center min-w-[105px]"
                          title={c.title}
                        >
                          <div className="font-mono text-red-700">
                            A{idx + 1} <span className="text-[10px] font-sans text-slate-500">({getCritMaxScore(c)})</span>
                          </div>
                          <div className="text-[10px] font-medium text-slate-600 truncate max-w-[105px] mx-auto">
                            {c.title}
                          </div>
                        </th>
                      ))}
                      <th className="p-2 border-r border-slate-300 text-center min-w-[65px] bg-red-50/50">
                        รวม A
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredRecords.map((rec) => {
                      const kTotal = rec.knowledgeTotal ?? 0;
                      const kMax =
                        rec.knowledgeMax ??
                        activeKnowledgeCriteria.reduce((s, c) => s + getCritMaxScore(c), 0);
                      const grandTotal = kTotal + (rec.skillTotal || 0) + (rec.affectiveTotal || 0);
                      const grandMax =
                        kMax +
                        (rec.skillMax || activePlan.skillCriteria.reduce((s, c) => s + getCritMaxScore(c), 0)) +
                        (rec.affectiveMax || activePlan.affectiveCriteria.reduce((s, c) => s + getCritMaxScore(c), 0));

                      const renderMatrixCell = (
                        domain: AssessmentDomain,
                        c: AssessmentCriterion,
                        currentVal: number,
                        activeBgClass: string
                      ) => {
                        const cMax = getCritMaxScore(c);
                        if (cMax <= 5) {
                          const levels = Array.from({ length: cMax }, (_, i) => cMax - i);
                          return (
                            <td key={c.id} className="p-1.5 border-r border-slate-200 text-center">
                              <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                                {levels.map((lvl) => (
                                  <button
                                    key={lvl}
                                    type="button"
                                    onClick={() =>
                                      handleQuickScoreChange(
                                        rec,
                                        domain,
                                        c.id,
                                        currentVal === lvl ? 0 : lvl,
                                        cMax
                                      )
                                    }
                                    className={`w-6 h-6 rounded text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                                      currentVal === lvl
                                        ? activeBgClass
                                        : 'text-slate-600 hover:bg-white'
                                    }`}
                                    title={`${c.title}: ${lvl}/${cMax} คะแนน`}
                                  >
                                    {lvl}
                                  </button>
                                ))}
                              </div>
                            </td>
                          );
                        }

                        return (
                          <td key={c.id} className="p-1.5 border-r border-slate-200 text-center">
                            <div className="inline-flex items-center gap-1 bg-slate-50 px-1.5 py-0.5 rounded-lg border border-slate-200">
                              <input
                                type="number"
                                min={0}
                                max={cMax}
                                step="any"
                                value={currentVal}
                                onChange={(e) => {
                                  const raw = Number(e.target.value);
                                  handleQuickScoreChange(
                                    rec,
                                    domain,
                                    c.id,
                                    Number.isFinite(raw) ? raw : 0,
                                    cMax
                                  );
                                }}
                                aria-label={`${c.title} ของ ${rec.studentName}`}
                                className="w-12 bg-white px-1.5 py-1 rounded border border-slate-300 focus:border-red-700 outline-none text-center text-xs font-bold text-slate-900 tabular-nums"
                              />
                              <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                                /{cMax}
                              </span>
                            </div>
                          </td>
                        );
                      };

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-2.5 border-r border-slate-200 text-center font-semibold text-slate-700 tabular-nums">
                            {rec.studentNo || '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-semibold text-slate-900">
                            {rec.studentName}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 text-center text-slate-600 whitespace-nowrap">
                            {rec.studentClass}
                          </td>

                          {/* Knowledge scores */}
                          {activeKnowledgeCriteria.map((c) =>
                            renderMatrixCell(
                              'knowledge',
                              c,
                              rec.knowledgeScores?.[c.id] ?? 0,
                              'bg-sky-700 text-white'
                            )
                          )}
                          {activeKnowledgeCriteria.length > 0 && (
                            <td className="p-2.5 border-r border-slate-300 text-center font-bold text-sky-900 bg-sky-50/40 tabular-nums whitespace-nowrap">
                              {kTotal}/{kMax}
                            </td>
                          )}

                          {/* Skill scores */}
                          {activePlan.skillCriteria.map((c) =>
                            renderMatrixCell(
                              'skill',
                              c,
                              rec.skillScores[c.id] ?? 0,
                              'bg-slate-900 text-white'
                            )
                          )}
                          <td className="p-2.5 border-r border-slate-300 text-center font-bold text-slate-900 bg-slate-50/70 tabular-nums whitespace-nowrap">
                            {rec.skillTotal}/{rec.skillMax}
                          </td>

                          {/* Affective scores */}
                          {activePlan.affectiveCriteria.map((c) =>
                            renderMatrixCell(
                              'affective',
                              c,
                              rec.affectiveScores[c.id] ?? 0,
                              'bg-red-700 text-white'
                            )
                          )}
                          <td className="p-2.5 border-r border-slate-300 text-center font-bold text-red-800 bg-red-50/30 tabular-nums whitespace-nowrap">
                            {rec.affectiveTotal}/{rec.affectiveMax}
                          </td>

                          {/* Combined Total */}
                          <td className="p-2.5 border-r border-slate-200 text-center font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {grandTotal}/{grandMax}
                          </td>

                          <td className="p-2.5 border-r border-slate-200 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold ${getLevelBadgeStyle(
                                rec.overallLevel
                              )}`}
                            >
                              {rec.passed ? (
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                              ) : (
                                <AlertCircle className="w-3 h-3 shrink-0" />
                              )}
                              <span>{rec.overallLevel}</span>
                            </span>
                          </td>
                          <td className="p-2.5 border-r border-slate-200 text-slate-600 max-w-[160px] truncate">
                            {rec.teacherNote || '-'}
                          </td>
                          <td className="p-2.5 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditStudentModal(rec)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title="แก้ไขข้อมูลและหมายเหตุ"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteStudentTarget(rec)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-red-700 cursor-pointer"
                                title="ลบรายการนักเรียน"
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
            )}
          </section>
        </>
      )}

      {/* =========================================================
          MODAL 1: CREATE / EDIT ASSESSMENT PLAN (Separated Unit, Topic, K/P/A & Single Room)
         ========================================================= */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSavePlan}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-2xl w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingPlan ? 'แก้ไขแผนการประเมินนักเรียน' : 'สร้างแบบประเมินตามแผนการจัดการเรียนรู้'}
              </h3>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {planFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {planFormError}
              </div>
            )}

            <div className="space-y-3.5">
              {/* Classroom (strict single grade + single room) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ชั้นเรียน <span className="text-red-600">*</span>
                  </label>
                  <ModernSelect
                    value={planGrade}
                    onChange={setPlanGrade}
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ห้อง (แยกเฉพาะห้อง) <span className="text-red-600">*</span>
                  </label>
                  <ModernSelect
                    value={planRoom}
                    onChange={setPlanRoom}
                    allowCustom
                    searchable
                    placeholder="เลือกห้อง เช่น ห้อง 1"
                    customPlaceholder="ค้นหาหรือพิมพ์ห้องเรียน..."
                    options={['ห้อง 1', 'ห้อง 2', 'ห้อง 3', 'ห้อง 4', 'ห้อง 5', 'ห้อง 6', 'ห้อง 7', 'ห้อง 8', 'ห้อง 9', 'ห้อง 10'].map(
                      (r) => ({ value: r, label: r })
                    )}
                    ariaLabel="เลือกห้องเรียน"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    รายวิชา <span className="text-red-600">*</span>
                  </label>
                  <ModernSelect
                    value={planSubject}
                    onChange={setPlanSubject}
                    allowCustom
                    searchable
                    placeholder="เลือกรายวิชา..."
                    customPlaceholder="ค้นหาหรือพิมพ์ชื่อรายวิชา..."
                    options={Array.from(
                      new Set([
                        'วิทยาการคำนวณ',
                        'วิทยาศาสตร์และเทคโนโลยี',
                        'คณิตศาสตร์',
                        'ภาษาไทย',
                        'ภาษาอังกฤษ',
                        'สังคมศึกษา ศาสนา และวัฒนธรรม',
                        ...scopedPlans.map((p) => p.subject).filter(Boolean),
                      ])
                    ).map((subj) => ({ value: subj, label: subj }))}
                    ariaLabel="เลือกรายวิชา"
                  />
                </div>
              </div>

              {/* Separated หน่วยการเรียนรู้ที่ & เรื่อง */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    หน่วยการเรียนรู้ที่ <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    placeholder="เช่น หน่วยการเรียนรู้ที่ 1 แนวคิดเชิงคำนวณ"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    เรื่อง <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lessonTopic}
                    onChange={(e) => setLessonTopic(e.target.value)}
                    placeholder="เช่น การออกแบบอัลกอริทึมเพื่อแก้ปัญหา"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ชื่อแผนฯ (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                    placeholder="เช่น แผนที่ 1 (เว้นว่างใช้ชื่อเรื่อง)"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ภาคเรียน (เทอม) <span className="text-red-600">*</span>
                  </label>
                  <ModernSelect
                    value={planTerm}
                    onChange={setPlanTerm}
                    allowCustom
                    searchable
                    placeholder="เลือกภาคเรียน..."
                    customPlaceholder="ค้นหาหรือพิมพ์ภาคเรียน..."
                    options={getDefaultAcademicTerms().map((t) => ({ value: t, label: t }))}
                    ariaLabel="เลือกภาคเรียน"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    เกณฑ์ผ่าน (ร้อยละ)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={passingPercent}
                    onChange={(e) => setPassingPercent(Number(e.target.value))}
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Separated K / P / A Objectives & Indicators */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">
                    จุดประสงค์การเรียนรู้ / ตัวชี้วัด K (ด้านความรู้ : Knowledge)
                  </label>
                  <textarea
                    rows={2}
                    value={objectiveK}
                    onChange={(e) => setObjectiveK(e.target.value)}
                    placeholder="ระบุจุดประสงค์หรือตัวชี้วัดด้านความรู้ (K)..."
                    className="w-full bg-sky-50/30 p-3 rounded-xl border border-sky-200 focus:bg-white focus:border-sky-600 outline-none text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-900 mb-1">
                    จุดประสงค์การเรียนรู้ / ตัวชี้วัด P (ด้านทักษะ/กระบวนการ : Process / Psychomotor)
                  </label>
                  <textarea
                    rows={2}
                    value={objectiveP}
                    onChange={(e) => setObjectiveP(e.target.value)}
                    placeholder="ระบุจุดประสงค์หรือตัวชี้วัดด้านทักษะ/กระบวนการ (P)..."
                    className="w-full bg-slate-50 p-3 rounded-xl border border-slate-300 focus:bg-white focus:border-slate-700 outline-none text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-red-900 mb-1">
                    จุดประสงค์การเรียนรู้ / ตัวชี้วัด A (ด้านจิตพิสัย/คุณลักษณะ : Attitude / Affective)
                  </label>
                  <textarea
                    rows={2}
                    value={objectiveA}
                    onChange={(e) => setObjectiveA(e.target.value)}
                    placeholder="ระบุจุดประสงค์หรือตัวชี้วัดด้านจิตพิสัย/คุณลักษณะอันพึงประสงค์ (A)..."
                    className="w-full bg-red-50/30 p-3 rounded-xl border border-red-200 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกแผนการประเมิน</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL 2: ADD / EDIT RUBRIC CRITERION (WITH CUSTOM MAX SCORE & K/P/A DOMAIN)
         ========================================================= */}
      {isCriterionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCriterion}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-xl w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCriterion ? 'แก้ไขตัวชี้วัดและเกณฑ์คะแนน' : 'เพิ่มตัวชี้วัดเกณฑ์การประเมิน'}
                <span className="text-red-700 ml-1.5 text-sm">
                  (
                  {critDomain === 'knowledge'
                    ? 'ด้านความรู้ : K'
                    : critDomain === 'skill'
                    ? 'ด้านทักษะ : P'
                    : 'ด้านจิตพิสัย : A'}
                  )
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCriterionModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ด้านการประเมิน (K / P / A)
                  </label>
                  <ModernSelect
                    value={critDomain}
                    onChange={(val) => setCritDomain(val as AssessmentDomain)}
                    searchable={false}
                    options={[
                      { value: 'knowledge', label: 'ด้านความรู้ (Knowledge : K)' },
                      { value: 'skill', label: 'ด้านทักษะ/กระบวนการ (P)' },
                      { value: 'affective', label: 'ด้านจิตพิสัย/คุณลักษณะ (A)' },
                    ]}
                    ariaLabel="เลือกด้านการประเมิน"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    คะแนนเต็มของเกณฑ์นี้ <span className="text-red-600">*</span>
                  </label>
                  <ModernSelect
                    value={String(critMaxScore)}
                    onChange={(val) => {
                      const parsed = Number(val);
                      if (Number.isFinite(parsed) && parsed > 0) {
                        setCritMaxScore(Math.min(100, Math.round(parsed)));
                      }
                    }}
                    allowCustom
                    searchable
                    placeholder="เลือกหรือพิมพ์คะแนนเต็ม..."
                    customPlaceholder="พิมพ์คะแนนเต็ม (1–100)..."
                    options={[
                      ...(![4, 5, 10, 15, 20, 25, 30, 50].includes(critMaxScore)
                        ? [{ value: String(critMaxScore), label: `${critMaxScore} คะแนน` }]
                        : []),
                      { value: '4', label: '4 คะแนน (รูบริคมาตรฐาน)' },
                      { value: '5', label: '5 คะแนน' },
                      { value: '10', label: '10 คะแนน' },
                      { value: '15', label: '15 คะแนน' },
                      { value: '20', label: '20 คะแนน' },
                      { value: '25', label: '25 คะแนน' },
                      { value: '30', label: '30 คะแนน' },
                      { value: '50', label: '50 คะแนน' },
                    ]}
                    ariaLabel="เลือกคะแนนเต็มของเกณฑ์"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ประเด็นการประเมิน / ตัวชี้วัด <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={critTitle}
                  onChange={(e) => setCritTitle(e.target.value)}
                  placeholder="เช่น ความเข้าใจหลักการ, ความถูกต้องในการปฏิบัติงาน หรือ ความรับผิดชอบ"
                  className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                />
              </div>

              {(() => {
                const m = Math.max(1, Number(critMaxScore) || 4);
                const t4Min = Math.ceil(m * 0.8);
                const t3Min = Math.ceil(m * 0.7);
                const t2Min = Math.ceil(m * 0.5);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-emerald-800 mb-1">
                        ดีมาก ({t4Min}–{m} คะแนน)
                      </label>
                      <textarea
                        rows={2}
                        value={critLevel4}
                        onChange={(e) => setCritLevel4(e.target.value)}
                        className="w-full bg-emerald-50/40 p-2.5 rounded-xl border border-emerald-200 focus:bg-white focus:border-emerald-600 outline-none text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-sky-800 mb-1">
                        ดี ({t3Min}{t4Min - 1 > t3Min ? `–${t4Min - 1}` : ''} คะแนน)
                      </label>
                      <textarea
                        rows={2}
                        value={critLevel3}
                        onChange={(e) => setCritLevel3(e.target.value)}
                        className="w-full bg-sky-50/40 p-2.5 rounded-xl border border-sky-200 focus:bg-white focus:border-sky-600 outline-none text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-amber-800 mb-1">
                        พอใช้ ({t2Min}{t3Min - 1 > t2Min ? `–${t3Min - 1}` : ''} คะแนน)
                      </label>
                      <textarea
                        rows={2}
                        value={critLevel2}
                        onChange={(e) => setCritLevel2(e.target.value)}
                        className="w-full bg-amber-50/40 p-2.5 rounded-xl border border-amber-200 focus:bg-white focus:border-amber-600 outline-none text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-rose-800 mb-1">
                        ปรับปรุง (0{t2Min - 1 > 0 ? `–${t2Min - 1}` : ''} คะแนน)
                      </label>
                      <textarea
                        rows={2}
                        value={critLevel1}
                        onChange={(e) => setCritLevel1(e.target.value)}
                        className="w-full bg-rose-50/40 p-2.5 rounded-xl border border-rose-200 focus:bg-white focus:border-rose-600 outline-none text-xs"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsCriterionModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกตัวชี้วัด</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL 3: ADD / EDIT STUDENT EVALUATION ROW
         ========================================================= */}
      {isStudentModalOpen && activePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveStudentModal}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-xl w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingStudentRec ? 'แก้ไขผลการประเมินนักเรียน' : 'เพิ่มนักเรียนเข้าตารางประเมิน'}
              </h3>
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              {!editingStudentRec && activeRoomDirectory.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    เลือกจากรายชื่อในห้อง {activePlan.targetClass} (ไม่บังคับ)
                  </label>
                  <ModernSelect
                    value={pickedStudentId}
                    onChange={(val) => {
                      setPickedStudentId(val);
                      const found = activeRoomDirectory.find((s) => s.id === val);
                      if (found) {
                        setFormStudentName(found.name);
                        setFormStudentNo(found.studentNo);
                        setFormStudentClass(
                          normalizeRoomLabel(activePlan.targetClass) || found.classRoom
                        );
                      }
                    }}
                    searchable
                    placeholder={`เลือกรายชื่อนักเรียนห้อง ${activePlan.targetClass}...`}
                    customPlaceholder="ค้นหาชื่อหรือเลขที่นักเรียน..."
                    options={[
                      { value: '', label: 'กรอกข้อมูลนักเรียนด้วยตนเองด้านล่าง' },
                      ...activeRoomDirectory.map((s) => ({
                        value: s.id,
                        label: `${s.studentNo ? `เลขที่ ${s.studentNo} · ` : ''}${s.name}`,
                        meta: s.classRoom,
                      })),
                    ]}
                    ariaLabel="เลือกนักเรียนจากรายชื่อในห้อง"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ชื่อ-นามสกุลนักเรียน <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formStudentName}
                    onChange={(e) => setFormStudentName(e.target.value)}
                    placeholder="เช่น เด็กหญิงปวีณา รักเรียน"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เลขที่</label>
                  <input
                    type="text"
                    value={formStudentNo}
                    onChange={(e) => setFormStudentNo(e.target.value)}
                    placeholder="เช่น 5"
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ห้อง (ล็อกตามแผน)</label>
                  <input
                    type="text"
                    readOnly
                    value={formStudentClass}
                    className="w-full bg-slate-100 px-3 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold outline-none text-xs sm:text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              {(() => {
                const renderModalScoreRow = (
                  prefix: string,
                  c: AssessmentCriterion,
                  scoresState: Record<string, number>,
                  setScoresState: React.Dispatch<React.SetStateAction<Record<string, number>>>,
                  activeClass: string
                ) => {
                  const cMax = getCritMaxScore(c);
                  const curVal = scoresState[c.id] ?? 0;
                  if (cMax <= 5) {
                    const lvls = Array.from({ length: cMax + 1 }, (_, i) => cMax - i);
                    return (
                      <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-700 font-medium truncate">
                          {prefix}. {c.title} <span className="text-slate-400 tabular-nums">(เต็ม {cMax})</span>
                        </span>
                        <div className="inline-flex items-center gap-1 shrink-0">
                          {lvls.map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setScoresState((prev) => ({ ...prev, [c.id]: lvl }))}
                              className={`w-7 h-7 rounded-lg text-xs font-bold border cursor-pointer tabular-nums ${
                                curVal === lvl
                                  ? activeClass
                                  : 'bg-white text-slate-700 border-slate-300'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 font-medium truncate">
                        {prefix}. {c.title}
                      </span>
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min={0}
                          max={cMax}
                          step="any"
                          value={curVal}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const clamped = Math.min(cMax, Math.max(0, Number.isFinite(raw) ? raw : 0));
                            setScoresState((prev) => ({ ...prev, [c.id]: clamped }));
                          }}
                          className="w-16 bg-white px-2 py-1.5 rounded-lg border border-slate-300 focus:border-red-700 outline-none text-center text-xs font-bold text-slate-900 tabular-nums"
                        />
                        <span className="text-xs font-semibold text-slate-500 tabular-nums">
                          / {cMax}
                        </span>
                      </div>
                    </div>
                  );
                };

                const previewSummary = computeAssessmentSummary(
                  activePlan,
                  formKnowledgeScores,
                  formSkillScores,
                  formAffectiveScores
                );
                const totalScorePreview =
                  previewSummary.knowledgeTotal +
                  previewSummary.skillTotal +
                  previewSummary.affectiveTotal;
                const totalMaxPreview =
                  previewSummary.knowledgeMax +
                  previewSummary.skillMax +
                  previewSummary.affectiveMax;
                const previewPct =
                  totalMaxPreview > 0 ? Math.round((totalScorePreview / totalMaxPreview) * 100) : 0;

                return (
                  <>
                    {/* Knowledge Scores (K) */}
                    {activeKnowledgeCriteria.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-bold text-sky-900">
                          <span>1. คะแนนด้านความรู้ (K)</span>
                          <span className="tabular-nums">
                            {previewSummary.knowledgeTotal} / {previewSummary.knowledgeMax}
                          </span>
                        </div>
                        {activeKnowledgeCriteria.map((c, idx) =>
                          renderModalScoreRow(
                            `K${idx + 1}`,
                            c,
                            formKnowledgeScores,
                            setFormKnowledgeScores,
                            'bg-sky-700 text-white border-sky-700'
                          )
                        )}
                      </div>
                    )}

                    {/* Skill Scores (P) */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                        <span>{activeKnowledgeCriteria.length > 0 ? '2' : '1'}. คะแนนด้านทักษะ / กระบวนการ (P)</span>
                        <span className="tabular-nums">
                          {previewSummary.skillTotal} / {previewSummary.skillMax}
                        </span>
                      </div>
                      {activePlan.skillCriteria.map((c, idx) =>
                        renderModalScoreRow(
                          `P${idx + 1}`,
                          c,
                          formSkillScores,
                          setFormSkillScores,
                          'bg-slate-900 text-white border-slate-900'
                        )
                      )}
                    </div>

                    {/* Affective Scores (A) */}
                    <div className="p-3.5 rounded-xl bg-red-50/40 border border-red-200/80 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-red-900">
                        <span>{activeKnowledgeCriteria.length > 0 ? '3' : '2'}. คะแนนด้านจิตพิสัย (A)</span>
                        <span className="tabular-nums">
                          {previewSummary.affectiveTotal} / {previewSummary.affectiveMax}
                        </span>
                      </div>
                      {activePlan.affectiveCriteria.map((c, idx) =>
                        renderModalScoreRow(
                          `A${idx + 1}`,
                          c,
                          formAffectiveScores,
                          setFormAffectiveScores,
                          'bg-red-700 text-white border-red-700'
                        )
                      )}
                    </div>

                    {/* Live Preview Summary Strip */}
                    <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold">
                        คะแนนรวมทั้งหมด: <span className="font-bold tabular-nums">{totalScorePreview} / {totalMaxPreview}</span> ({previewPct}%)
                      </span>
                      <span className="font-bold">
                        ผลประเมิน: {previewSummary.overallLevel}
                      </span>
                    </div>
                  </>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  บันทึกข้อสังเกต / หมายเหตุผู้สอน
                </label>
                <input
                  type="text"
                  value={formTeacherNote}
                  onChange={(e) => setFormTeacherNote(e.target.value)}
                  placeholder="ระบุจุดเด่นหรือสิ่งที่ควรพัฒนาเพิ่มเติม..."
                  className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:bg-white focus:border-red-700 outline-none text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกผลการประเมิน</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modals */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletePlanTarget)}
        title="ยืนยันการลบแผนการประเมิน"
        itemType="แผนการประเมิน"
        itemName={deletePlanTarget?.planTitle}
        description="เมื่อลบแผนการประเมินนี้ รายการประเมินนักเรียนในแผนนี้จะไม่แสดงอีกต่อไป"
        onConfirm={() => {
          if (deletePlanTarget) {
            onDeletePlan(deletePlanTarget.id);
            showToast('ลบแผนการประเมินเรียบร้อยแล้ว');
            setDeletePlanTarget(null);
          }
        }}
        onClose={() => setDeletePlanTarget(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteCriterionTarget)}
        title="ยืนยันการลบตัวชี้วัด"
        itemType="ตัวชี้วัดเกณฑ์การประเมิน"
        itemName={deleteCriterionTarget?.title}
        description="เมื่อลบตัวชี้วัดนี้ คะแนนรวมของนักเรียนในแผนนี้จะถูกคำนวณใหม่โดยอัตโนมัติ"
        onConfirm={handleConfirmDeleteCriterion}
        onClose={() => setDeleteCriterionTarget(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteStudentTarget)}
        title="ยืนยันการลบรายการประเมินนักเรียน"
        itemType="ผลการประเมินนักเรียน"
        itemName={deleteStudentTarget?.studentName}
        description="ข้อมูลผลการประเมินด้านทักษะและจิตพิสัยของนักเรียนคนนี้ในแผนนี้จะถูกลบออกจากระบบ"
        onConfirm={() => {
          if (deleteStudentTarget) {
            onDeleteStudentAssessment(deleteStudentTarget.id);
            showToast(`ลบผลการประเมินของ ${deleteStudentTarget.studentName} เรียบร้อยแล้ว`);
            setDeleteStudentTarget(null);
          }
        }}
        onClose={() => setDeleteStudentTarget(null)}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2 text-xs font-semibold">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
