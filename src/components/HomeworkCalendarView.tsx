import React, { useMemo, useState } from 'react';
import { AssignmentTask, Homework, TeachingSchedule, UserProfile } from '../types';
import { isClassMatching } from '../utils/classMatching';
import { compressImageFile } from '../utils/storage';
import { triggerFestiveConfetti } from '../utils/confetti';
import {
  formatThaiDateDisplay,
  formatThaiMonthShortYear,
  formatThaiTimeDisplay,
  isAssignmentExpired,
  parseAssignmentDate,
  toDateKey,
  deriveAcademicTerm,
  getDefaultAcademicTerms,
} from '../utils/thaiDate';
import {
  ContentLinkViewerModal,
  detectPlatform,
  normalizeExternalUrl,
} from './ContentLinkViewerModal';
import { FormalSymbolIcon } from './DoodleIcons';
import { ModernDatePicker, ModernMultiSelect, ModernSelect, ModernTimePicker } from './ModernControls';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import {
  MON_TO_FRI_PASTEL_THEME,
  CalendarPdfCell,
  exportTeachingCalendarToPdf,
} from '../utils/calendarPdfExport';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Clock,
  CheckCircle2,
  Send,
  Paperclip,
  ExternalLink,
  BookOpen,
  AlertCircle,
  Eye,
  Lock,
  X,
  FileText,
  Link as LinkIcon,
  Download,
  Edit3,
  Layers,
  Save,
  Plus,
  Trash2,
  Wand2,
  GraduationCap,
  Copy,
  FileDown,
  Loader2,
  Laptop,
  Calculator,
  FlaskConical,
  Globe,
  Palette,
  Music,
  Pencil,
  UserCheck,
  Check,
} from 'lucide-react';

interface HomeworkCalendarViewProps {
  currentUser: UserProfile;
  assignmentTasks: AssignmentTask[];
  homeworkList: Homework[];
  teachingSchedules?: TeachingSchedule[];
  knownClassrooms?: string[];
  onAddTeachingSchedule?: (schedule: TeachingSchedule) => void;
  onUpdateTeachingSchedule?: (schedule: TeachingSchedule) => void;
  onDeleteTeachingSchedule?: (scheduleId: string) => void;
  onGoToSubmitTask: (task: AssignmentTask) => void;
  onSubmitHomework?: (homework: Homework) => void;
  onUpdateHomework?: (updated: Homework) => void;
  onAwardStars?: (amount: number, reason: string) => void;
}

const CuteWeekdayIcon: React.FC<{ weekday: 1 | 2 | 3 | 4 | 5; className?: string }> = ({
  weekday,
  className = 'w-4 h-4',
}) => {
  const theme = MON_TO_FRI_PASTEL_THEME[weekday];
  if (weekday === 1) {
    // Monday: Pastel Yellow Crescent Moon & Tiny Star
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M15.8 14.9A6.5 6.5 0 0 1 9.1 8.2a6.5 6.5 0 0 1 1.2-3.7A7 7 0 1 0 19.5 13.7a6.5 6.5 0 0 1-3.7 1.2Z"
          fill={theme.iconBg}
          stroke={theme.accentText}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17.5" cy="6.5" r="1.4" fill={theme.accentText} />
      </svg>
    );
  }
  if (weekday === 2) {
    // Tuesday: Pastel Pink Cherry Blossom
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="6.5" r="3" fill={theme.iconBg} stroke={theme.accentText} strokeWidth="1.6" />
        <circle cx="17.2" cy="10.3" r="3" fill={theme.iconBg} stroke={theme.accentText} strokeWidth="1.6" />
        <circle cx="15.2" cy="16.4" r="3" fill={theme.iconBg} stroke={theme.accentText} strokeWidth="1.6" />
        <circle cx="8.8" cy="16.4" r="3" fill={theme.iconBg} stroke={theme.accentText} strokeWidth="1.6" />
        <circle cx="6.8" cy="10.3" r="3" fill={theme.iconBg} stroke={theme.accentText} strokeWidth="1.6" />
        <circle cx="12" cy="12" r="2.1" fill={theme.accentText} />
      </svg>
    );
  }
  if (weekday === 3) {
    // Wednesday: Pastel Mint Sprout
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 20V10" stroke={theme.accentText} strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M12 12c-3.8 0-6.5-2.2-6.5-5.5 3.4 0 6.5 1.8 6.5 5.5Z"
          fill={theme.iconBg}
          stroke={theme.accentText}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M12 10.5c0-3.7 3.1-5.5 6.5-5.5 0 3.3-2.7 5.5-6.5 5.5Z"
          fill={theme.iconBg}
          stroke={theme.accentText}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (weekday === 4) {
    // Thursday: Pastel Peach Warm Sun
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="4.3" fill={theme.iconBg} stroke={theme.accentText} strokeWidth="1.75" />
        <path
          d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"
          stroke={theme.accentText}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  // Friday: Pastel Sky Blue Fluffy Cloud
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7.5 18h9.2a3.8 3.8 0 0 0 .4-7.6 5 5 0 0 0-9.6-1.1A3.6 3.6 0 0 0 7.5 18Z"
        fill={theme.iconBg}
        stroke={theme.accentText}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const SubjectMiniIcon: React.FC<{ subject: string; className?: string }> = ({
  subject,
  className = 'w-3 h-3 shrink-0',
}) => {
  const s = (subject || '').toLowerCase();
  if (s.includes('คำนวณ') || s.includes('คอมพิวเตอร์') || s.includes('เทคโนโลยี')) {
    return <Laptop className={className} aria-hidden="true" />;
  }
  if (s.includes('คณิต')) {
    return <Calculator className={className} aria-hidden="true" />;
  }
  if (s.includes('วิทย')) {
    return <FlaskConical className={className} aria-hidden="true" />;
  }
  if (s.includes('อังกฤษ') || s.includes('สังคม') || s.includes('ภาษาต่าง')) {
    return <Globe className={className} aria-hidden="true" />;
  }
  if (s.includes('ศิลป')) {
    return <Palette className={className} aria-hidden="true" />;
  }
  if (s.includes('ดนตรี')) {
    return <Music className={className} aria-hidden="true" />;
  }
  if (s.includes('ไทย') || s.includes('การงาน')) {
    return <Pencil className={className} aria-hidden="true" />;
  }
  return <BookOpen className={className} aria-hidden="true" />;
};

const LANE_HEIGHT_PX = 66;
const MIN_DAY_ROW_HEIGHT_PX = 88;

const STANDARD_PERIODS = [
  { label: 'คาบที่ 1', start: '08:30', end: '09:20' },
  { label: 'คาบที่ 2', start: '09:20', end: '10:10' },
  { label: 'คาบที่ 3', start: '10:20', end: '11:10' },
  { label: 'คาบที่ 4', start: '11:10', end: '12:00' },
  { label: 'คาบที่ 5', start: '13:00', end: '13:50' },
  { label: 'คาบที่ 6', start: '13:50', end: '14:40' },
  { label: 'คาบที่ 7', start: '14:40', end: '15:30' },
  { label: 'คาบที่ 8', start: '15:30', end: '16:20' },
];

const DEFAULT_CLASSROOM_SUGGESTIONS = [
  'ม.1/1', 'ม.1/2', 'ม.2/1', 'ม.2/2', 'ม.3/1', 'ม.3/2',
  'ม.4/1', 'ม.5/1', 'ม.6/1', 'ป.4/1', 'ป.5/1', 'ป.6/1',
];

const DEFAULT_SUBJECT_SUGGESTIONS = [
  'วิทยาการคำนวณ',
  'วิทยาศาสตร์และเทคโนโลยี',
  'คณิตศาสตร์',
  'ภาษาไทย',
  'ภาษาอังกฤษ',
  'สังคมศึกษา ศาสนา และวัฒนธรรม',
  'สุขศึกษาและพลศึกษา',
  'ศิลปะ',
  'การงานอาชีพ',
];

function timeToMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return 8 * 60 + 30;
  return Math.min(23, Math.max(0, Number(m[1]))) * 60 + Math.min(59, Math.max(0, Number(m[2])));
}

function minutesToTime(totalMins: number): string {
  const clamped = Math.min(23 * 60 + 59, Math.max(0, totalMins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function isRangeOverlapping(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function resolvePeriodLabel(startTime: string, endTime: string): string {
  const exact = STANDARD_PERIODS.find((p) => p.start === startTime && p.end === endTime);
  if (exact) return exact.label;
  const startM = timeToMinutes(startTime);
  const near = STANDARD_PERIODS.find((p) => Math.abs(timeToMinutes(p.start) - startM) <= 10);
  return near ? near.label : 'คาบเรียน';
}

function computeAutoTimeSlot(
  existingOnDate: TeachingSchedule[],
  durationMinutes: number,
  preferredStartTime = '08:30',
  excludeId?: string | null
): { startTime: string; endTime: string; periodLabel: string; conflictShifted: boolean } {
  const others = existingOnDate
    .filter((s) => s.id !== excludeId)
    .map((s) => ({
      start: timeToMinutes(s.startTime),
      end: timeToMinutes(s.endTime),
    }));

  const dur = Math.max(15, Math.min(360, durationMinutes || 50));
  const prefStartMins = timeToMinutes(preferredStartTime || '08:30');
  const lunchStart = 12 * 60;
  const lunchEnd = 13 * 60;

  const fitsCleanly = (candStart: number, candEnd: number): boolean => {
    if (candEnd > 21 * 60) return false;
    return !others.some((o) => isRangeOverlapping(candStart, candEnd, o.start, o.end));
  };

  // If 50-min standard duration and preferred start aligns before/at standard periods, try standard periods first
  if (dur === 50) {
    for (const p of STANDARD_PERIODS) {
      const pStart = timeToMinutes(p.start);
      const pEnd = timeToMinutes(p.end);
      if (pStart >= prefStartMins && fitsCleanly(pStart, pEnd)) {
        return {
          startTime: p.start,
          endTime: p.end,
          periodLabel: p.label,
          conflictShifted: pStart !== prefStartMins && others.length > 0,
        };
      }
    }
  }

  // Otherwise scan in 10-minute increments starting from preferred time (respecting lunch 12:00-13:00 when starting during school day)
  let cursor = Math.max(7 * 60, prefStartMins);
  let shifted = false;
  while (cursor + dur <= 21 * 60) {
    // Skip lunch break 12:00-13:00 if crossing into it during daytime auto-scheduling
    if (cursor < lunchEnd && cursor + dur > lunchStart && prefStartMins < lunchEnd) {
      cursor = lunchEnd;
      shifted = true;
      continue;
    }
    if (fitsCleanly(cursor, cursor + dur)) {
      const st = minutesToTime(cursor);
      const et = minutesToTime(cursor + dur);
      return {
        startTime: st,
        endTime: et,
        periodLabel: resolvePeriodLabel(st, et),
        conflictShifted: shifted || cursor !== prefStartMins,
      };
    }
    const blocking = others.find((o) => isRangeOverlapping(cursor, cursor + dur, o.start, o.end));
    cursor = blocking ? Math.max(cursor + 10, blocking.end) : cursor + 10;
    shifted = true;
  }

  const fallbackEnd = minutesToTime(Math.min(23 * 60 + 50, prefStartMins + dur));
  return {
    startTime: minutesToTime(prefStartMins),
    endTime: fallbackEnd,
    periodLabel: resolvePeriodLabel(minutesToTime(prefStartMins), fallbackEnd),
    conflictShifted: false,
  };
}

const detectFileType = (fileName: string, mime?: string): 'pdf' | 'image' | 'docx' | 'other' => {
  const l = fileName.toLowerCase();
  if (l.endsWith('.pdf') || mime?.includes('pdf')) return 'pdf';
  if (l.endsWith('.png') || l.endsWith('.jpg') || l.endsWith('.jpeg') || l.endsWith('.webp') || mime?.startsWith('image/')) {
    return 'image';
  }
  if (l.endsWith('.docx') || l.endsWith('.doc') || mime?.includes('word') || mime?.includes('officedocument')) {
    return 'docx';
  }
  return 'other';
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const HomeworkCalendarView: React.FC<HomeworkCalendarViewProps> = ({
  currentUser,
  assignmentTasks,
  homeworkList,
  teachingSchedules = [],
  knownClassrooms = [],
  onAddTeachingSchedule,
  onUpdateTeachingSchedule,
  onDeleteTeachingSchedule,
  onGoToSubmitTask,
  onSubmitHomework,
  onUpdateHomework,
  onAwardStars,
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewDate, setViewDate] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [agendaMode, setAgendaMode] = useState<'all' | 'selected_day'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted'>('all');
  const [termFilter, setTermFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  // Multi-Room Daily Teaching Schedule Builder State
  interface DayScheduleDraftRow {
    draftId: string;
    existingId?: string;
    createdAt?: string;
    targetClass: string;
    subject: string;
    topic: string;
    durationMinutes: number;
    autoTime: boolean;
    startTime: string;
    note: string;
  }

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [builderDate, setBuilderDate] = useState<string>(todayKey);
  const [builderTerm, setBuilderTerm] = useState<string>(() => deriveAcademicTerm(todayKey));
  const [builderDefaultSubject, setBuilderDefaultSubject] = useState<string>(
    currentUser.teachingSubject || 'วิทยาการคำนวณ'
  );
  const [builderRepeatWeeks, setBuilderRepeatWeeks] = useState<number>(0);
  const [dayRows, setDayRows] = useState<DayScheduleDraftRow[]>([]);
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [activeScheduleModal, setActiveScheduleModal] = useState<TeachingSchedule | null>(null);
  const [deleteScheduleTarget, setDeleteScheduleTarget] = useState<TeachingSchedule | null>(null);

  // Direct Assignment & Submission Modal State (opens when clicking an assignment on the calendar)
  const [activeModalTaskId, setActiveModalTaskId] = useState<string | null>(null);
  const [modalFormMode, setModalFormMode] = useState<'create' | 'edit'>('create');
  const [editingHomeworkId, setEditingHomeworkId] = useState<string | null>(null);
  const [submitTitle, setSubmitTitle] = useState('');
  const [submitDescription, setSubmitDescription] = useState('');
  const [submitLink, setSubmitLink] = useState('');
  const [attachedFileName, setAttachedFileName] = useState('');
  const [attachedFileData, setAttachedFileData] = useState('');
  const [attachedFileType, setAttachedFileType] = useState('');
  const [attachedFileSize, setAttachedFileSize] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [linkViewerTarget, setLinkViewerTarget] = useState<{
    isOpen: boolean;
    title: string;
    url?: string;
    attachmentName?: string;
    attachmentData?: string;
    attachmentType?: string;
  }>({ isOpen: false, title: '' });

  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';

  // Tasks visible in calendar: all assigned tasks for teacher, class-matched tasks for student
  const baseRoleTasks = useMemo(() => {
    if (isTeacher) return assignmentTasks;
    return assignmentTasks.filter((task) => isClassMatching(currentUser.classRoom, task.targetClass));
  }, [assignmentTasks, currentUser.classRoom, isTeacher]);

  // Teaching schedules visible to user
  const baseRoleSchedules = useMemo(() => {
    if (isTeacher) return teachingSchedules;
    return teachingSchedules.filter((s) => isClassMatching(currentUser.classRoom, s.targetClass));
  }, [teachingSchedules, currentUser.classRoom, isTeacher]);

  // Available academic terms & classes for teacher teaching calendar filtering
  const availableTerms = useMemo(() => {
    const set = new Set<string>(getDefaultAcademicTerms().slice(0, 2));
    baseRoleTasks.forEach((task) => {
      const term = (task.academicTerm || '').trim() || deriveAcademicTerm(task.dueDate || task.createdAt);
      if (term) set.add(term);
    });
    baseRoleSchedules.forEach((s) => {
      if (s.academicTerm?.trim()) set.add(s.academicTerm.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [baseRoleTasks, baseRoleSchedules]);

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    baseRoleTasks.forEach((task) => {
      if (task.targetClass?.trim()) set.add(task.targetClass.trim());
    });
    baseRoleSchedules.forEach((s) => {
      if (s.targetClass?.trim()) set.add(s.targetClass.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [baseRoleTasks, baseRoleSchedules]);

  const classroomPickerOptions = useMemo(() => {
    const set = new Set<string>([
      ...DEFAULT_CLASSROOM_SUGGESTIONS,
      ...knownClassrooms.filter((c) => c && c.trim() && c !== 'ทุกห้อง'),
      ...availableClasses.filter((c) => c && c !== 'ทุกห้อง'),
      ...(currentUser.teachingClasses || []).filter((c) => c && c !== 'ทุกห้อง'),
    ]);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [knownClassrooms, availableClasses, currentUser.teachingClasses]);

  const visibleTasks = useMemo(() => {
    return baseRoleTasks.filter((task) => {
      if (isTeacher && termFilter !== 'all') {
        const taskTerm = (task.academicTerm || '').trim() || deriveAcademicTerm(task.dueDate || task.createdAt);
        if (taskTerm !== termFilter) return false;
      }
      if (isTeacher && classFilter !== 'all') {
        if ((task.targetClass || '').trim() !== classFilter) return false;
      }
      return true;
    });
  }, [baseRoleTasks, isTeacher, termFilter, classFilter]);

  const visibleSchedules = useMemo(() => {
    return baseRoleSchedules
      .filter((sched) => {
        if (isTeacher && termFilter !== 'all' && sched.academicTerm !== termFilter) return false;
        if (isTeacher && classFilter !== 'all' && sched.targetClass.trim() !== classFilter) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [baseRoleSchedules, isTeacher, termFilter, classFilter]);

  const schedulesByDateKey = useMemo(() => {
    const map = new Map<string, TeachingSchedule[]>();
    for (const s of visibleSchedules) {
      const key = s.date;
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(s);
      map.set(key, list);
    }
    return map;
  }, [visibleSchedules]);

  // All submissions grouped by taskId (used by teachers in the separate task modal)
  const submissionsByTaskId = useMemo(() => {
    const map = new Map<string, Homework[]>();
    for (const hw of homeworkList) {
      if (!hw.taskId) continue;
      const list = map.get(hw.taskId) || [];
      list.push(hw);
      map.set(hw.taskId, list);
    }
    return map;
  }, [homeworkList]);

  // Student's submissions indexed by taskId
  const mySubmissionsByTaskId = useMemo(() => {
    const map = new Map<string, Homework>();
    for (const hw of homeworkList) {
      if (hw.studentId === currentUser.id && hw.taskId) {
        const prev = map.get(hw.taskId);
        if (!prev) map.set(hw.taskId, hw);
      }
    }
    return map;
  }, [homeworkList, currentUser.id]);

  // Enriched tasks with parsed date, deadline lock & submission status
  const enrichedTasks = useMemo(() => {
    return visibleTasks
      .map((task) => {
        const parsedDue = parseAssignmentDate(task.dueDate);
        const parsedCreated = parseAssignmentDate(task.createdAt);
        const effectiveDate = parsedDue || parsedCreated;
        const dateKey = effectiveDate ? toDateKey(effectiveDate) : null;
        const timeLabel = formatThaiTimeDisplay(task.dueDate);
        const academicTerm = (task.academicTerm || '').trim() || deriveAcademicTerm(task.dueDate || task.createdAt);
        const submission = !isTeacher ? mySubmissionsByTaskId.get(task.id) || null : null;
        const taskSubmissions = submissionsByTaskId.get(task.id) || [];
        const isSubmitted = Boolean(submission);
        const isExpired = isAssignmentExpired(task.dueDate);
        const isOverdue = Boolean(!isTeacher && !isSubmitted && isExpired);

        return {
          task,
          academicTerm,
          parsedDue,
          effectiveDate,
          dateKey,
          timeLabel,
          submission,
          taskSubmissions,
          isSubmitted,
          isExpired,
          isOverdue,
        };
      })
      .sort((a, b) => {
        if (a.effectiveDate && b.effectiveDate) {
          return a.effectiveDate.getTime() - b.effectiveDate.getTime();
        }
        if (a.effectiveDate) return -1;
        if (b.effectiveDate) return 1;
        return 0;
      });
  }, [visibleTasks, mySubmissionsByTaskId, submissionsByTaskId, isTeacher]);

  const activeModalItem = useMemo(() => {
    if (!activeModalTaskId) return null;
    return enrichedTasks.find((item) => item.task.id === activeModalTaskId) || null;
  }, [activeModalTaskId, enrichedTasks]);

  // Group enriched tasks by dateKey for fast calendar lookup
  const tasksByDateKey = useMemo(() => {
    const map = new Map<string, typeof enrichedTasks>();
    for (const item of enrichedTasks) {
      if (!item.dateKey) continue;
      const list = map.get(item.dateKey) || [];
      list.push(item);
      map.set(item.dateKey, list);
    }
    return map;
  }, [enrichedTasks]);

  // Distinct months that have tasks or teaching schedules
  const activeMonths = useMemo(() => {
    const monthMap = new Map<string, { year: number; month: number; count: number; pendingCount: number }>();
    for (const item of enrichedTasks) {
      if (!item.effectiveDate) continue;
      const y = item.effectiveDate.getFullYear();
      const m = item.effectiveDate.getMonth();
      const key = `${y}-${m}`;
      const prev = monthMap.get(key) || { year: y, month: m, count: 0, pendingCount: 0 };
      prev.count += 1;
      if (!item.isSubmitted) prev.pendingCount += 1;
      monthMap.set(key, prev);
    }
    for (const sched of visibleSchedules) {
      const parsed = parseAssignmentDate(sched.date);
      if (!parsed) continue;
      const y = parsed.getFullYear();
      const m = parsed.getMonth();
      const key = `${y}-${m}`;
      const prev = monthMap.get(key) || { year: y, month: m, count: 0, pendingCount: 0 };
      prev.count += 1;
      monthMap.set(key, prev);
    }
    return Array.from(monthMap.values()).sort((a, b) => a.year - b.year || a.month - b.month);
  }, [enrichedTasks, visibleSchedules]);

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  // Build active Monday–Friday 5 equal-column week for Time-Aligned Weekly View
  const weekDays = useMemo<CalendarPdfCell[]>(() => {
    const anchor = parseAssignmentDate(selectedDateKey) || viewDate || today;
    const dow = anchor.getDay();
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + mondayOffset);
    return ([1, 2, 3, 4, 5] as const).map((wd, idx) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      return {
        date: d,
        key: toDateKey(d),
        isCurrentMonth: d.getMonth() === currentMonth && d.getFullYear() === currentYear,
        weekday: wd,
      };
    });
  }, [selectedDateKey, viewDate, today, currentMonth, currentYear]);

  // Dynamic timeline hour span covering all specified teaching times in the active week (08:00 - 17:00 default)
  const weeklyTimeBounds = useMemo(() => {
    let minHour = 8;
    let maxHour = 17;
    weekDays.forEach((cell) => {
      const daySchedules = schedulesByDateKey.get(cell.key) || [];
      daySchedules.forEach((s) => {
        const sMin = timeToMinutes(s.startTime);
        const eMin = timeToMinutes(s.endTime);
        minHour = Math.min(minHour, Math.floor(sMin / 60));
        maxHour = Math.max(maxHour, Math.ceil(eMin / 60));
      });
    });
    return {
      startHour: Math.max(6, minHour),
      endHour: Math.min(22, Math.max(minHour + 4, maxHour)),
    };
  }, [weekDays, schedulesByDateKey]);

  const weeklyHoursList = useMemo(() => {
    const hours: number[] = [];
    for (let h = weeklyTimeBounds.startHour; h < weeklyTimeBounds.endHour; h++) {
      hours.push(h);
    }
    return hours;
  }, [weeklyTimeBounds]);

  // Compute exact horizontal coordinates & vertical overlap lanes for schedules in a weekday row
  const getHorizontalPositionedDaySchedules = (daySchedules: TeachingSchedule[]) => {
    const sorted = daySchedules
      .slice()
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    const originMins = weeklyTimeBounds.startHour * 60;
    const totalSpanMins = Math.max(60, (weeklyTimeBounds.endHour - weeklyTimeBounds.startHour) * 60);

    interface HorizontalPositioned {
      sched: TeachingSchedule;
      startMin: number;
      endMin: number;
      lane: number;
      laneCount: number;
      leftPct: number;
      widthPct: number;
    }

    const items: HorizontalPositioned[] = sorted.map((sched) => {
      const startMin = timeToMinutes(sched.startTime);
      const endMin = Math.max(startMin + 25, timeToMinutes(sched.endTime));
      const clampedStart = Math.max(originMins, startMin);
      const clampedEnd = Math.min(weeklyTimeBounds.endHour * 60, Math.max(clampedStart + 25, endMin));
      return {
        sched,
        startMin,
        endMin,
        lane: 0,
        laneCount: 1,
        leftPct: ((clampedStart - originMins) / totalSpanMins) * 100,
        widthPct: Math.max(5.5, ((clampedEnd - clampedStart) / totalSpanMins) * 100),
      };
    });

    // Assign vertical sub-lanes when two classes overlap horizontally
    const laneEnds: number[] = [];
    items.forEach((item) => {
      let placedLane = laneEnds.findIndex((endM) => endM <= item.startMin);
      if (placedLane === -1) {
        placedLane = laneEnds.length;
        laneEnds.push(item.endMin);
      } else {
        laneEnds[placedLane] = item.endMin;
      }
      item.lane = placedLane;
    });

    const maxLanesInDay = Math.max(1, laneEnds.length);
    items.forEach((item) => {
      item.laneCount = maxLanesInDay;
    });

    return { items, maxLanesInDay };
  };

  const weeklyTotalStats = useMemo(() => {
    let count = 0;
    let totalMinutes = 0;
    weekDays.forEach((cell) => {
      const list = schedulesByDateKey.get(cell.key) || [];
      count += list.length;
      list.forEach((s) => {
        totalMinutes += Math.max(30, timeToMinutes(s.endTime) - timeToMinutes(s.startTime));
      });
    });
    const hoursNum = totalMinutes / 60;
    const hoursLabel = Number.isInteger(hoursNum) ? String(hoursNum) : hoursNum.toFixed(1);
    return { count, totalMinutes, hoursLabel };
  }, [weekDays, schedulesByDateKey]);

  const studentTodayDigest = useMemo(() => {
    const todaySchedules = (schedulesByDateKey.get(todayKey) || [])
      .slice()
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const pendingTasks = enrichedTasks
      .filter((t) => !t.isSubmitted && !t.isExpired)
      .slice(0, 3);
    const total = enrichedTasks.length;
    const submitted = enrichedTasks.filter((t) => t.isSubmitted).length;
    const completionPct = total > 0 ? Math.round((submitted / total) * 100) : 0;
    return { todaySchedules, pendingTasks, total, submitted, completionPct };
  }, [schedulesByDateKey, todayKey, enrichedTasks]);

  const stats = useMemo(() => {
    const total = enrichedTasks.length;
    if (isTeacher) {
      const expired = enrichedTasks.filter((t) => t.isExpired).length;
      const active = total - expired;
      return { total, submitted: active, pending: expired, scheduleCount: visibleSchedules.length };
    }
    const submitted = enrichedTasks.filter((t) => t.isSubmitted).length;
    const pending = total - submitted;
    return { total, submitted, pending, scheduleCount: visibleSchedules.length };
  }, [enrichedTasks, isTeacher, visibleSchedules.length]);

  const filteredAgendaTasks = useMemo(() => {
    return enrichedTasks.filter((item) => {
      if (agendaMode === 'selected_day' && item.dateKey !== selectedDateKey) return false;
      if (isTeacher) {
        if (statusFilter === 'pending' && item.isExpired) return false;
        if (statusFilter === 'submitted' && !item.isExpired) return false;
        return true;
      }
      if (statusFilter === 'pending' && item.isSubmitted) return false;
      if (statusFilter === 'submitted' && !item.isSubmitted) return false;
      return true;
    });
  }, [enrichedTasks, agendaMode, selectedDateKey, statusFilter, isTeacher]);

  const filteredAgendaSchedules = useMemo(() => {
    if (agendaMode === 'selected_day') {
      return visibleSchedules.filter((s) => s.date === selectedDateKey);
    }
    return visibleSchedules;
  }, [visibleSchedules, agendaMode, selectedDateKey]);

  // Live computed non-overlapping schedule slots for every row in Daily Builder
  const resolvedDayRows = useMemo(() => {
    // 1. Collect all manual rows first so auto rows never collide with them
    const manualIntervals: { draftId: string; start: number; end: number }[] = [];
    dayRows.forEach((row) => {
      if (!row.autoTime) {
        const s = timeToMinutes(row.startTime || '08:30');
        const d = Math.max(15, Math.min(360, row.durationMinutes || 50));
        manualIntervals.push({ draftId: row.draftId, start: s, end: Math.min(23 * 60 + 50, s + d) });
      }
    });

    const occupied: { startTime: string; endTime: string; id: string }[] = manualIntervals.map((m) => ({
      id: m.draftId,
      startTime: minutesToTime(m.start),
      endTime: minutesToTime(m.end),
    }));

    return dayRows.map((row) => {
      const dur = Math.max(15, Math.min(360, row.durationMinutes || 50));
      if (!row.autoTime) {
        const s = timeToMinutes(row.startTime || '08:30');
        const e = Math.min(23 * 60 + 50, s + dur);
        const st = minutesToTime(s);
        const et = minutesToTime(e);
        const hasOverlap = manualIntervals.some(
          (other) => other.draftId !== row.draftId && isRangeOverlapping(s, e, other.start, other.end)
        );
        return {
          ...row,
          computedStart: st,
          computedEnd: et,
          periodLabel: resolvePeriodLabel(st, et),
          hasOverlap,
        };
      }

      const syntheticOccupied: TeachingSchedule[] = occupied.map((o) => ({
        id: o.id,
        teacherId: currentUser.id,
        teacherName: currentUser.name || '',
        subject: '',
        targetClass: '',
        date: builderDate,
        startTime: o.startTime,
        endTime: o.endTime,
        academicTerm: builderTerm,
        createdAt: '',
        updatedAt: '',
      }));

      const slot = computeAutoTimeSlot(syntheticOccupied, dur, '08:30');
      occupied.push({ id: row.draftId, startTime: slot.startTime, endTime: slot.endTime });

      return {
        ...row,
        computedStart: slot.startTime,
        computedEnd: slot.endTime,
        periodLabel: slot.periodLabel,
        hasOverlap: false,
      };
    });
  }, [dayRows, builderDate, builderTerm, currentUser.id, currentUser.name]);

  const hasBuilderOverlap = useMemo(
    () => resolvedDayRows.some((r) => r.hasOverlap),
    [resolvedDayRows]
  );

  const handlePrevPeriod = () => {
    const anchor = parseAssignmentDate(selectedDateKey) || viewDate || today;
    const prevWeekDate = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - 7);
    setSelectedDateKey(toDateKey(prevWeekDate));
    setViewDate(new Date(prevWeekDate.getFullYear(), prevWeekDate.getMonth(), 1));
  };

  const handleNextPeriod = () => {
    const anchor = parseAssignmentDate(selectedDateKey) || viewDate || today;
    const nextWeekDate = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + 7);
    setSelectedDateKey(toDateKey(nextWeekDate));
    setViewDate(new Date(nextWeekDate.getFullYear(), nextWeekDate.getMonth(), 1));
  };

  const handleGoToday = () => {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDateKey(todayKey);
  };

  const handleSelectDay = (dateKey: string, dateObj: Date) => {
    setSelectedDateKey(dateKey);
    if (dateObj.getMonth() !== currentMonth || dateObj.getFullYear() !== currentYear) {
      setViewDate(new Date(dateObj.getFullYear(), dateObj.getMonth(), 1));
    }
    setAgendaMode('selected_day');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportTeachingCalendarToPdf({
        mode: 'week',
        teacherName: currentUser.name || 'คุณครู',
        isTeacher,
        termLabel: termFilter === 'all' ? 'ทุกภาคเรียน' : termFilter,
        classLabel: classFilter === 'all' ? (isTeacher ? 'ทุกห้องเรียน' : currentUser.classRoom || 'ทุกห้อง') : classFilter,
        currentYear,
        currentMonth,
        weekDays,
        schedulesByDateKey,
        tasksByDateKey,
        startHour: weeklyTimeBounds.startHour,
        endHour: weeklyTimeBounds.endHour,
      });
      showToast('ส่งออกปฏิทินการสอน PDF เรียบร้อยแล้ว');
    } catch (err) {
      console.error('Export PDF error:', err);
      showToast('ไม่สามารถส่งออกไฟล์ PDF ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const buildDraftRowsForDate = (targetKey: string, fallbackSubject: string): DayScheduleDraftRow[] => {
    const existingForDay = baseRoleSchedules
      .filter((s) => s.date === targetKey)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (existingForDay.length > 0) {
      return existingForDay.map((s) => ({
        draftId: `draft-${s.id}`,
        existingId: s.id,
        createdAt: s.createdAt,
        targetClass: s.targetClass,
        subject: s.subject,
        topic: s.topic || '',
        durationMinutes:
          s.durationMinutes ||
          Math.max(30, timeToMinutes(s.endTime) - timeToMinutes(s.startTime)),
        autoTime: Boolean(s.autoArranged),
        startTime: s.startTime || '08:30',
        note: s.note || '',
      }));
    }

    return [
      {
        draftId: `draft-new-${Date.now()}`,
        targetClass: classFilter !== 'all' ? classFilter : '',
        subject: fallbackSubject,
        topic: '',
        durationMinutes: 50,
        autoTime: true,
        startTime: '08:30',
        note: '',
      },
    ];
  };

  const openAddScheduleModal = (targetDateKey?: string) => {
    const dKey = targetDateKey || selectedDateKey || todayKey;
    const defaultSubj = currentUser.teachingSubject || 'วิทยาการคำนวณ';
    setBuilderDate(dKey);
    setBuilderTerm(termFilter !== 'all' ? termFilter : deriveAcademicTerm(dKey));
    setBuilderDefaultSubject(defaultSubj);
    setBuilderRepeatWeeks(0);
    setDayRows(buildDraftRowsForDate(dKey, defaultSubj));
    setBuilderError(null);
    setIsScheduleModalOpen(true);
  };

  const openEditScheduleModal = (sched: TeachingSchedule) => {
    setActiveScheduleModal(null);
    openAddScheduleModal(sched.date);
  };

  const handleBuilderDateChange = (newDate: string) => {
    setBuilderDate(newDate);
    setBuilderTerm(deriveAcademicTerm(newDate));
    setBuilderError(null);
    const unsavedCustomRows = dayRows.filter((r) => !r.existingId && (r.targetClass.trim() !== '' || r.topic.trim() !== ''));
    const existingForNewDate = baseRoleSchedules
      .filter((s) => s.date === newDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((s) => ({
        draftId: `draft-${s.id}`,
        existingId: s.id,
        createdAt: s.createdAt,
        targetClass: s.targetClass,
        subject: s.subject,
        topic: s.topic || '',
        durationMinutes:
          s.durationMinutes ||
          Math.max(30, timeToMinutes(s.endTime) - timeToMinutes(s.startTime)),
        autoTime: Boolean(s.autoArranged),
        startTime: s.startTime || '08:30',
        note: s.note || '',
      }));

    if (existingForNewDate.length > 0 || unsavedCustomRows.length > 0) {
      setDayRows([...existingForNewDate, ...unsavedCustomRows]);
    } else {
      setDayRows(buildDraftRowsForDate(newDate, builderDefaultSubject));
    }
  };

  const handleAddSingleBuilderRow = () => {
    setBuilderError(null);
    setDayRows((prev) => [
      ...prev,
      {
        draftId: `draft-new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        targetClass: '',
        subject: builderDefaultSubject || currentUser.teachingSubject || 'วิทยาการคำนวณ',
        topic: prev[prev.length - 1]?.topic || '',
        durationMinutes: prev[prev.length - 1]?.durationMinutes || 50,
        autoTime: true,
        startTime: '08:30',
        note: '',
      },
    ]);
  };

  const handleAddMultipleRoomsToBuilder = (rooms: string[]) => {
    if (rooms.length === 0) return;
    setBuilderError(null);
    setDayRows((prev) => {
      // Remove untouched blank placeholder row if it exists
      const cleaned = prev.filter(
        (r) => r.existingId || r.targetClass.trim() !== '' || r.topic.trim() !== ''
      );
      const baseTopic = cleaned[cleaned.length - 1]?.topic || '';
      const baseSubject = builderDefaultSubject || currentUser.teachingSubject || 'วิทยาการคำนวณ';
      const newRows: DayScheduleDraftRow[] = rooms.map((rm, idx) => ({
        draftId: `draft-batch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        targetClass: rm,
        subject: baseSubject,
        topic: baseTopic,
        durationMinutes: 50,
        autoTime: true,
        startTime: '08:30',
        note: '',
      }));
      return [...cleaned, ...newRows];
    });
  };

  const handleDuplicateBuilderRow = (row: DayScheduleDraftRow) => {
    setBuilderError(null);
    setDayRows((prev) => {
      const idx = prev.findIndex((r) => r.draftId === row.draftId);
      const clone: DayScheduleDraftRow = {
        draftId: `draft-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        targetClass: '',
        subject: row.subject,
        topic: row.topic,
        durationMinutes: row.durationMinutes,
        autoTime: true,
        startTime: '08:30',
        note: row.note,
      };
      if (idx === -1) return [...prev, clone];
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
  };

  const handleMoveBuilderRow = (draftId: string, dir: -1 | 1) => {
    setDayRows((prev) => {
      const idx = prev.findIndex((r) => r.draftId === draftId);
      if (idx < 0) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleUpdateBuilderRow = (draftId: string, patch: Partial<DayScheduleDraftRow>) => {
    setBuilderError(null);
    setDayRows((prev) =>
      prev.map((r) => (r.draftId === draftId ? { ...r, ...patch } : r))
    );
  };

  const handleRemoveBuilderRow = (draftId: string) => {
    setBuilderError(null);
    setDayRows((prev) => prev.filter((r) => r.draftId !== draftId));
  };

  const handleAutoArrangeBuilderRows = () => {
    setBuilderError(null);
    setDayRows((prev) => prev.map((r) => ({ ...r, autoTime: true })));
  };

  const handleSaveDayBuilder = (e: React.FormEvent) => {
    e.preventDefault();
    setBuilderError(null);

    if (!builderDate) {
      setBuilderError('กรุณาเลือกวันที่สอน');
      return;
    }

    const existingOnDate = baseRoleSchedules.filter((s) => s.date === builderDate);

    // If user cleared all rows on an existing date, delete them all cleanly
    if (resolvedDayRows.length === 0) {
      if (existingOnDate.length > 0 && onDeleteTeachingSchedule) {
        existingOnDate.forEach((s) => onDeleteTeachingSchedule(s.id));
        showToast(`ลบคาบสอนวันที่ ${formatThaiDateDisplay(builderDate)} ทั้งหมดแล้ว`);
        setIsScheduleModalOpen(false);
        return;
      }
      setBuilderError('กรุณาเพิ่มอย่างน้อย 1 ห้องเรียน/คาบสอน');
      return;
    }

    const missingRoom = resolvedDayRows.find((r) => !r.targetClass.trim());
    if (missingRoom) {
      setBuilderError('กรุณาเลือกห้อง / ชั้นเรียนที่สอนให้ครบทุกคาบ (หรือลบแถวที่ไม่ใช้)');
      return;
    }
    const missingSubj = resolvedDayRows.find((r) => !r.subject.trim());
    if (missingSubj) {
      setBuilderError('กรุณาระบุรายวิชาที่สอนให้ครบทุกคาบ');
      return;
    }

    const nowIso = new Date().toISOString();
    const keptExistingIds = new Set<string>();

    // Delete any existing rows removed in the builder
    existingOnDate.forEach((ex) => {
      if (!resolvedDayRows.some((r) => r.existingId === ex.id)) {
        onDeleteTeachingSchedule?.(ex.id);
      }
    });

    // Save updates and new creations
    resolvedDayRows.forEach((row, idx) => {
      const cleanTerm = builderTerm.trim() || deriveAcademicTerm(builderDate);
      if (row.existingId) {
        keptExistingIds.add(row.existingId);
        const orig = existingOnDate.find((s) => s.id === row.existingId);
        if (orig && onUpdateTeachingSchedule) {
          onUpdateTeachingSchedule({
            ...orig,
            subject: row.subject.trim(),
            topic: row.topic.trim(),
            targetClass: row.targetClass.trim(),
            date: builderDate,
            startTime: row.computedStart,
            endTime: row.computedEnd,
            durationMinutes: row.durationMinutes,
            periodLabel: row.periodLabel,
            academicTerm: cleanTerm,
            autoArranged: row.autoTime,
            note: row.note.trim(),
            updatedAt: nowIso,
          });
        }
      } else if (onAddTeachingSchedule) {
        const created: TeachingSchedule = {
          id: `teach-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          teacherId: currentUser.id,
          teacherName: currentUser.name || 'คุณครู',
          subject: row.subject.trim(),
          topic: row.topic.trim(),
          targetClass: row.targetClass.trim(),
          date: builderDate,
          startTime: row.computedStart,
          endTime: row.computedEnd,
          durationMinutes: row.durationMinutes,
          periodLabel: row.periodLabel,
          academicTerm: cleanTerm,
          autoArranged: row.autoTime,
          note: row.note.trim(),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        onAddTeachingSchedule(created);
      }
    });

    // Optional Repeat Weekly forward (for +1 / +2 / +4 weeks)
    let repeatedCount = 0;
    if (builderRepeatWeeks > 0 && onAddTeachingSchedule) {
      const baseAnchor = parseAssignmentDate(builderDate);
      if (baseAnchor) {
        for (let w = 1; w <= builderRepeatWeeks; w++) {
          const targetDateObj = new Date(
            baseAnchor.getFullYear(),
            baseAnchor.getMonth(),
            baseAnchor.getDate() + w * 7
          );
          const targetKey = toDateKey(targetDateObj);
          const cleanTerm = builderTerm.trim() || deriveAcademicTerm(targetKey);
          const existingOnFuture = baseRoleSchedules.filter((s) => s.date === targetKey);

          resolvedDayRows.forEach((row, idx) => {
            const alreadySame = existingOnFuture.some(
              (ex) =>
                ex.startTime === row.computedStart &&
                ex.targetClass.trim() === row.targetClass.trim() &&
                ex.subject.trim() === row.subject.trim()
            );
            if (!alreadySame) {
              repeatedCount += 1;
              onAddTeachingSchedule({
                id: `teach-${Date.now()}-w${w}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
                teacherId: currentUser.id,
                teacherName: currentUser.name || 'คุณครู',
                subject: row.subject.trim(),
                topic: row.topic.trim(),
                targetClass: row.targetClass.trim(),
                date: targetKey,
                startTime: row.computedStart,
                endTime: row.computedEnd,
                durationMinutes: row.durationMinutes,
                periodLabel: row.periodLabel,
                academicTerm: cleanTerm,
                autoArranged: row.autoTime,
                note: row.note.trim(),
                createdAt: nowIso,
                updatedAt: nowIso,
              });
            }
          });
        }
      }
    }

    const parsedDate = parseAssignmentDate(builderDate);
    if (parsedDate) {
      setViewDate(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1));
      setSelectedDateKey(builderDate);
      setAgendaMode('selected_day');
    }

    showToast(
      repeatedCount > 0
        ? `บันทึกตารางสอนวันที่ ${formatThaiDateDisplay(builderDate)} และทำซ้ำอีก ${repeatedCount} คาบเรียบร้อยแล้ว`
        : `บันทึกตารางสอนวันที่ ${formatThaiDateDisplay(builderDate)} จำนวน ${resolvedDayRows.length} คาบเรียบร้อยแล้ว`
    );
    setIsScheduleModalOpen(false);
  };

  const handleCopyWeekToNextWeek = () => {
    if (!onAddTeachingSchedule) return;
    let added = 0;
    const nowIso = new Date().toISOString();
    weekDays.forEach((cell) => {
      const dayList = schedulesByDateKey.get(cell.key) || [];
      if (dayList.length === 0) return;
      const nextDateObj = new Date(
        cell.date.getFullYear(),
        cell.date.getMonth(),
        cell.date.getDate() + 7
      );
      const nextKey = toDateKey(nextDateObj);
      const existingNext = baseRoleSchedules.filter((s) => s.date === nextKey);

      dayList.forEach((sched, idx) => {
        const duplicate = existingNext.some(
          (ex) =>
            ex.startTime === sched.startTime &&
            ex.targetClass.trim() === sched.targetClass.trim() &&
            ex.subject.trim() === sched.subject.trim()
        );
        if (!duplicate) {
          added += 1;
          onAddTeachingSchedule({
            ...sched,
            id: `teach-${Date.now()}-copy-${cell.weekday}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            date: nextKey,
            academicTerm: sched.academicTerm || deriveAcademicTerm(nextKey),
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      });
    });

    if (added > 0 && weekDays[0]) {
      const nextMon = new Date(
        weekDays[0].date.getFullYear(),
        weekDays[0].date.getMonth(),
        weekDays[0].date.getDate() + 7
      );
      setSelectedDateKey(toDateKey(nextMon));
      setViewDate(new Date(nextMon.getFullYear(), nextMon.getMonth(), 1));
      showToast(`คัดลอกตารางสอนทั้งสัปดาห์ไปสัปดาห์ถัดไป (+${added} คาบ) เรียบร้อยแล้ว`);
    } else {
      showToast('สัปดาห์ถัดไปมีคาบสอนชุดนี้ครบแล้ว หรือยังไม่มีคาบสอนในสัปดาห์นี้');
    }
  };

  const handleAutoArrangeDaySchedules = (dateKey: string) => {
    if (!onUpdateTeachingSchedule) return;
    const dayItems = (schedulesByDateKey.get(dateKey) || [])
      .slice()
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (dayItems.length === 0) return;

    const assigned: TeachingSchedule[] = [];
    const nowIso = new Date().toISOString();
    dayItems.forEach((item) => {
      const dur =
        item.durationMinutes ||
        Math.max(30, timeToMinutes(item.endTime) - timeToMinutes(item.startTime));
      const slot = computeAutoTimeSlot(assigned, dur, '08:30', item.id);
      const updated: TeachingSchedule = {
        ...item,
        startTime: slot.startTime,
        endTime: slot.endTime,
        durationMinutes: dur,
        periodLabel: slot.periodLabel,
        autoArranged: true,
        updatedAt: nowIso,
      };
      assigned.push(updated);
      onUpdateTeachingSchedule(updated);
    });
    showToast(`จัดเรียงเวลาสอนวันที่ ${formatThaiDateDisplay(dateKey)} ใหม่ทั้งหมด (${assigned.length} คาบ) เรียบร้อยแล้ว`);
  };

  const handleOpenTaskModal = (task: AssignmentTask, existingSub?: Homework | null) => {
    setActiveModalTaskId(task.id);
    if (existingSub && !isAssignmentExpired(task.dueDate)) {
      setModalFormMode('edit');
      setEditingHomeworkId(existingSub.id);
      setSubmitTitle(existingSub.title);
      setSubmitDescription(existingSub.description || '');
      setSubmitLink(existingSub.link || '');
      setAttachedFileName(existingSub.attachedFileName || '');
      setAttachedFileData(existingSub.attachedFileData || '');
      setAttachedFileType(existingSub.attachedFileType || '');
      setAttachedFileSize(existingSub.attachedFileSize || '');
    } else {
      setModalFormMode('create');
      setEditingHomeworkId(null);
      setSubmitTitle(`ส่งผลงาน: ${task.title}`);
      setSubmitDescription('');
      setSubmitLink('');
      setAttachedFileName('');
      setAttachedFileData('');
      setAttachedFileType('');
      setAttachedFileSize('');
    }
  };

  const handleSwitchToNewSubmission = (task: AssignmentTask) => {
    setModalFormMode('create');
    setEditingHomeworkId(null);
    setSubmitTitle(`ส่งผลงาน: ${task.title}`);
    setSubmitDescription('');
    setSubmitLink('');
    setAttachedFileName('');
    setAttachedFileData('');
    setAttachedFileType('');
    setAttachedFileSize('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const type = detectFileType(file.name, file.type);
      const size = formatBytes(file.size);
      setAttachedFileName(file.name);
      setAttachedFileType(type);
      setAttachedFileSize(size);

      try {
        if (file.type.startsWith('image/')) {
          const compressed = await compressImageFile(file);
          setAttachedFileData(compressed);
        } else {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setAttachedFileData(reader.result);
            }
          };
          reader.readAsDataURL(file);
        }
      } catch (err) {
        console.warn('Calendar modal file processing notice:', err);
      }
    }
  };

  const handleModalSubmitHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalItem || !submitTitle.trim()) return;

    const { task, submission } = activeModalItem;
    if (isAssignmentExpired(task.dueDate)) {
      showToast('เลยกำหนดวันและเวลาส่งงานแล้ว ไม่สามารถส่งหรือแก้ไขได้จนกว่าคุณครูจะแก้ไขวันเวลา');
      return;
    }

    if (modalFormMode === 'edit' && editingHomeworkId && submission && onUpdateHomework) {
      const nextStatus = submission.status === 'needs_fix' ? 'pending' : submission.status;
      const updated: Homework = {
        ...submission,
        title: submitTitle.trim(),
        description: submitDescription.trim() || 'ส่งการบ้านเรียบร้อยครับ/ค่ะ',
        link: submitLink.trim(),
        attachedFileName: attachedFileName || (submitLink.trim() ? 'ผลงาน_ลิงก์แนบ.url' : undefined),
        attachedFileData: attachedFileData || undefined,
        attachedFileType: attachedFileType || (attachedFileName ? detectFileType(attachedFileName) : undefined),
        attachedFileSize: attachedFileSize || undefined,
        status: nextStatus,
        updatedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
      };
      onUpdateHomework(updated);
      triggerFestiveConfetti();
      showToast('อัปเดตงานที่ส่งเรียบร้อยแล้ว');
      setActiveModalTaskId(null);
      return;
    }

    if (!onSubmitHomework) {
      setActiveModalTaskId(null);
      onGoToSubmitTask(task);
      return;
    }

    const newHw: Homework = {
      id: 'hw-' + Date.now(),
      taskId: task.id,
      teacherId: task.teacherId,
      title: submitTitle.trim(),
      subject: task.subject || 'วิทยาศาสตร์และเทคโนโลยี',
      description: submitDescription.trim() || 'ส่งการบ้านเรียบร้อยครับ/ค่ะ',
      link: submitLink.trim(),
      attachedFileName: attachedFileName || (submitLink.trim() ? 'ผลงาน_ลิงก์แนบ.url' : undefined),
      attachedFileData: attachedFileData || undefined,
      attachedFileType: attachedFileType || (attachedFileName ? detectFileType(attachedFileName) : undefined),
      attachedFileSize: attachedFileSize || undefined,
      submittedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
      updatedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentClass: currentUser.classRoom,
      studentNo: currentUser.studentNo,
      studentAvatar: currentUser.avatar,
      status: 'pending',
      maxScore: task.maxScore || 10,
      earnedStars: task.rewardStars || 50,
    };

    onSubmitHomework(newHw);
    onAwardStars?.(task.rewardStars || 50, `ส่งชิ้นงาน: ${submitTitle.trim()} (+${task.rewardStars || 50} ดาว)`);
    triggerFestiveConfetti();
    showToast('ส่งงานเรียบร้อยแล้ว');
    setActiveModalTaskId(null);
  };

  const selectedDateLabel = useMemo(() => {
    return formatThaiDateDisplay(selectedDateKey);
  }, [selectedDateKey]);

  return (
    <div className="space-y-6">
      {/* Header Banner + Summary Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
              <CalendarDays className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                {isTeacher ? 'ปฏิทินการสอนและภาระงานรายเทอม' : 'ปฏิทินการบ้าน'}
              </h2>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                {isTeacher
                  ? 'เลือกดูปฏิทินการสอนแยกตามภาคเรียนและชั้นเรียนที่สั่งการบ้าน · กดที่รายการในปฏิทินเพื่อเปิดหน้าต่างดูข้อมูลการบ้านที่สั่ง'
                  : `รายการงานและกำหนดส่งทั้งหมดของห้อง ${currentUser.classRoom} · กดที่ชื่อวิชาหรือการบ้านบนปฏิทินเพื่อเปิดหน้าต่างส่งงานได้ทันที`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shadow-2xs disabled:opacity-60"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin text-red-700" />
              ) : (
                <FileDown className="w-4 h-4 text-red-700" />
              )}
              <span>{isExportingPdf ? 'กำลังสร้าง PDF...' : 'ส่งออก PDF'}</span>
            </button>

            {isTeacher && onAddTeachingSchedule && (
              <button
                type="button"
                onClick={() => openAddScheduleModal(selectedDateKey)}
                className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มวันที่สอน</span>
              </button>
            )}

            <div className="grid grid-cols-4 divide-x divide-slate-200 border border-slate-200 rounded-xl bg-slate-50/70 shrink-0">
              <div className="px-3 sm:px-4 py-2 text-center">
                <div className="text-[11px] font-medium text-indigo-700">คาบสอน</div>
                <div className="text-base sm:text-lg font-bold text-indigo-700 tabular-nums">{stats.scheduleCount}</div>
              </div>
              <div className="px-3 sm:px-4 py-2 text-center">
                <div className="text-[11px] font-medium text-slate-500">งานทั้งหมด</div>
                <div className="text-base sm:text-lg font-bold text-slate-900 tabular-nums">{stats.total}</div>
              </div>
              <div className="px-3 sm:px-4 py-2 text-center">
                <div className="text-[11px] font-medium text-red-700">
                  {isTeacher ? 'ครบกำหนด' : 'ยังไม่ส่ง'}
                </div>
                <div className="text-base sm:text-lg font-bold text-red-700 tabular-nums">{stats.pending}</div>
              </div>
              <div className="px-3 sm:px-4 py-2 text-center">
                <div className="text-[11px] font-medium text-emerald-700">
                  {isTeacher ? 'เปิดรับส่ง' : 'ส่งแล้ว'}
                </div>
                <div className="text-base sm:text-lg font-bold text-emerald-700 tabular-nums">{stats.submitted}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Teacher & Calendar Dropdown Navigation Bar */}
        {(isTeacher || activeMonths.length > 0) && (
          <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
            {isTeacher && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  ภาคเรียน (เทอม)
                </label>
                <ModernSelect
                  size="sm"
                  value={termFilter}
                  onChange={(val) => {
                    setTermFilter(val);
                    if (val !== 'all') {
                      const firstSched = baseRoleSchedules.find((s) => s.academicTerm === val);
                      const firstTask = baseRoleTasks.find((t) => {
                        const tTerm =
                          (t.academicTerm || '').trim() ||
                          deriveAcademicTerm(t.dueDate || t.createdAt);
                        return tTerm === val;
                      });
                      const firstDate = firstSched
                        ? parseAssignmentDate(firstSched.date)
                        : firstTask
                        ? parseAssignmentDate(firstTask.dueDate || firstTask.createdAt)
                        : null;
                      if (firstDate) {
                        setViewDate(new Date(firstDate.getFullYear(), firstDate.getMonth(), 1));
                        setSelectedDateKey(toDateKey(firstDate));
                      }
                    }
                  }}
                  options={[
                    { value: 'all', label: 'ทุกภาคเรียน' },
                    ...availableTerms.map((term) => ({
                      value: term,
                      label: term,
                    })),
                  ]}
                  ariaLabel="เลือกภาคเรียน"
                />
              </div>
            )}

            {isTeacher && availableClasses.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  ชั้น / ห้องที่สอนและสั่งการบ้าน
                </label>
                <ModernSelect
                  size="sm"
                  value={classFilter}
                  onChange={setClassFilter}
                  options={[
                    { value: 'all', label: `ทุกชั้นเรียน (${availableClasses.length})` },
                    ...availableClasses.map((cls) => ({
                      value: cls,
                      label: cls,
                    })),
                  ]}
                  ariaLabel="เลือกชั้นที่สั่งการบ้าน"
                />
              </div>
            )}

            {activeMonths.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  ข้ามไปยังเดือนที่มีสอน / งานมอบหมาย
                </label>
                <ModernSelect
                  size="sm"
                  value={`${currentYear}-${currentMonth}`}
                  onChange={(val) => {
                    const [yStr, mStr] = val.split('-');
                    const y = Number(yStr);
                    const m = Number(mStr);
                    if (!Number.isNaN(y) && !Number.isNaN(m)) {
                      setViewDate(new Date(y, m, 1));
                      const firstSched = visibleSchedules.find((s) => {
                        const d = parseAssignmentDate(s.date);
                        return d && d.getFullYear() === y && d.getMonth() === m;
                      });
                      if (firstSched) {
                        setSelectedDateKey(firstSched.date);
                      } else {
                        setSelectedDateKey(toDateKey(new Date(y, m, 1)));
                      }
                    }
                  }}
                  placeholder="เลือกเดือนที่มีงาน..."
                  options={activeMonths.map((m) => ({
                    value: `${m.year}-${m.month}`,
                    label: formatThaiMonthShortYear(m.year, m.month),
                    meta:
                      !isTeacher && m.pendingCount > 0
                        ? `${m.count} รายการ · ค้าง ${m.pendingCount}`
                        : `${m.count} รายการ`,
                  }))}
                  ariaLabel="ข้ามไปยังเดือนที่มีงานมอบหมาย"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Two-Column Calendar (Mon–Fri Pastel) + Agenda Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Pastel Mon–Fri Teaching Calendar (Time-Aligned Weekly & Equal Mon–Fri Monthly) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
          {/* Calendar Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 tabular-nums">
                {weekDays.length === 5
                  ? `สัปดาห์ จ.–ศ. (${formatThaiDateDisplay(weekDays[0].key)} – ${formatThaiDateDisplay(weekDays[4].key)})`
                  : 'ตารางเรียนและตารางสอน (จันทร์–ศุกร์)'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {`เวลาเรียนอยู่ด้านบน · วันจันทร์–ศุกร์ด้านซ้าย (${weeklyTotalStats.count} คาบ · รวม ${weeklyTotalStats.hoursLabel} ชม.)`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isTeacher && weeklyTotalStats.count > 0 && onAddTeachingSchedule && (
                <button
                  type="button"
                  onClick={handleCopyWeekToNextWeek}
                  className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  title="คัดลอกคาบสอนทั้งหมดของสัปดาห์นี้ไปยังสัปดาห์ถัดไป (+7 วัน)"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">คัดลอกไปสัปดาห์หน้า</span>
                </button>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer transition-colors"
                  aria-label="สัปดาห์ก่อนหน้า"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleGoToday}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  สัปดาห์นี้
                </button>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer transition-colors"
                  aria-label="สัปดาห์ถัดไป"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Calendar Body: Weekly Time-on-Top / Mon–Fri Days-on-Left */}
          {(
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <div className="min-w-[820px]">
                {/* TOP HORIZONTAL TIME AXIS HEADER */}
                <div className="flex border-b border-slate-200 bg-slate-50">
                  <div className="w-40 sm:w-44 shrink-0 sticky left-0 z-20 bg-slate-50 border-r border-slate-200 px-3 py-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Clock className="w-4 h-4 text-red-700 shrink-0" />
                    <span>วัน / เวลา</span>
                  </div>
                  <div
                    className="flex-1 grid"
                    style={{
                      gridTemplateColumns: `repeat(${weeklyHoursList.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {weeklyHoursList.map((hour) => (
                      <div
                        key={hour}
                        className={`py-2.5 px-1 border-r last:border-r-0 border-slate-200 text-center ${
                          hour === 12 ? 'bg-slate-100/80' : ''
                        }`}
                      >
                        <div className="text-[11px] font-bold text-slate-800 tabular-nums">
                          {String(hour).padStart(2, '0')}:00
                        </div>
                        {hour === 12 && (
                          <div className="text-[9.5px] font-medium text-slate-500">พักเที่ยง</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5 EQUAL MONDAY–FRIDAY PASTEL ROWS (DAYS ON LEFT) */}
                <div className="divide-y divide-slate-200">
                  {weekDays.map((cell) => {
                    const theme = MON_TO_FRI_PASTEL_THEME[cell.weekday];
                    const isToday = cell.key === todayKey;
                    const isSelected = cell.key === selectedDateKey;
                    const dayTasks = tasksByDateKey.get(cell.key) || [];
                    const daySchedules = schedulesByDateKey.get(cell.key) || [];
                    const { items: positioned, maxLanesInDay } =
                      getHorizontalPositionedDaySchedules(daySchedules);
                    const rowHeightPx = Math.max(
                      MIN_DAY_ROW_HEIGHT_PX,
                      maxLanesInDay * LANE_HEIGHT_PX + 14
                    );

                    return (
                      <div key={cell.key} className="flex items-stretch">
                        {/* LEFT STICKY DAY CELL (Pastel Day Color + Cute Icon + Date + Tasks) */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectDay(cell.key, cell.date)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectDay(cell.key, cell.date);
                            }
                          }}
                          style={{
                            backgroundColor: theme.headerBg,
                            borderColor: theme.border,
                          }}
                          className={`w-40 sm:w-44 shrink-0 sticky left-0 z-10 border-r p-2.5 flex flex-col justify-between cursor-pointer transition-colors outline-none ${
                            isSelected ? 'ring-2 ring-inset ring-red-700' : ''
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <CuteWeekdayIcon weekday={cell.weekday} className="w-4 h-4 shrink-0" />
                                <span
                                  className="text-xs font-bold truncate"
                                  style={{ color: theme.accentText }}
                                >
                                  {theme.dayFull}
                                </span>
                              </div>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0 ${
                                  isToday ? 'bg-red-700 text-white' : ''
                                }`}
                                style={!isToday ? { color: theme.accentText } : undefined}
                              >
                                {cell.date.getDate()} {['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][cell.date.getMonth()]}
                              </span>
                            </div>

                            <div
                              className="mt-1 text-[10px] font-medium tabular-nums"
                              style={{ color: theme.mutedText }}
                            >
                              {daySchedules.length > 0 ? `${daySchedules.length} คาบสอน` : 'ว่าง'}
                              {dayTasks.length > 0 ? ` · งาน ${dayTasks.length}` : ''}
                            </div>
                          </div>

                          {dayTasks.length > 0 && (
                            <div className="mt-1.5 space-y-1">
                              {dayTasks.slice(0, 2).map((item) => (
                                <button
                                  key={item.task.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectDay(cell.key, cell.date);
                                    handleOpenTaskModal(item.task, item.submission);
                                  }}
                                  className="w-full px-1.5 py-0.5 rounded bg-white/90 hover:bg-white border border-red-200 text-left text-[10px] font-semibold text-red-900 truncate cursor-pointer flex items-center gap-1"
                                  title={`งาน: ${item.task.subject} - ${item.task.title}`}
                                >
                                  <Paperclip className="w-2.5 h-2.5 text-red-700 shrink-0" />
                                  <span className="truncate">
                                    {item.task.subject}
                                    {isTeacher && item.task.targetClass
                                      ? ` (${item.task.targetClass})`
                                      : ''}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* RIGHT HORIZONTAL TIMELINE TRACK */}
                        <div
                          onClick={() => {
                            handleSelectDay(cell.key, cell.date);
                            if (isTeacher && onAddTeachingSchedule && daySchedules.length === 0) {
                              openAddScheduleModal(cell.key);
                            }
                          }}
                          style={{
                            backgroundColor: theme.cellBg,
                            minHeight: `${rowHeightPx}px`,
                          }}
                          className={`flex-1 relative ${
                            isSelected ? 'ring-1 ring-inset ring-red-400/70' : ''
                          } ${isTeacher ? 'cursor-pointer' : ''}`}
                        >
                          {/* Vertical Hour & 30-min Guide Gridlines */}
                          <div
                            className="absolute inset-0 grid pointer-events-none"
                            style={{
                              gridTemplateColumns: `repeat(${weeklyHoursList.length}, minmax(0, 1fr))`,
                            }}
                          >
                            {weeklyHoursList.map((hour) => (
                              <div
                                key={hour}
                                className="border-r last:border-r-0 border-slate-200/70 relative h-full"
                                style={{
                                  backgroundColor:
                                    hour === 12 ? 'rgba(241, 245, 249, 0.55)' : undefined,
                                }}
                              >
                                <div
                                  className="absolute inset-y-0 left-1/2 border-l border-dashed border-slate-200/50"
                                  aria-hidden="true"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Empty Row Subtle Cue for Teachers */}
                          {isTeacher && positioned.length === 0 && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 hover:opacity-100 transition-opacity">
                              <span className="text-[11px] font-medium text-slate-400">
                                คลิกเพื่อเพิ่มคาบสอนวัน{theme.dayShort}
                              </span>
                            </div>
                          )}

                          {/* Horizontally Positioned Teaching Sessions */}
                          {positioned.map(({ sched, lane, laneCount, leftPct, widthPct }) => {
                            const laneH = (rowHeightPx - 12) / laneCount;
                            const topPx = 6 + lane * laneH + 2;
                            const blockH = Math.max(52, laneH - 4);

                            return (
                              <button
                                key={sched.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectDay(cell.key, cell.date);
                                  setActiveScheduleModal(sched);
                                }}
                                style={{
                                  left: `calc(${leftPct}% + 3px)`,
                                  width: `calc(${widthPct}% - 6px)`,
                                  top: `${topPx}px`,
                                  height: `${blockH}px`,
                                  backgroundColor: theme.cardBg,
                                  borderColor: theme.cardBorder,
                                  color: theme.accentText,
                                }}
                                className="absolute z-10 rounded-xl border px-2.5 py-1.5 text-left shadow-2xs hover:shadow-sm hover:brightness-98 transition-all cursor-pointer overflow-hidden flex flex-col justify-center"
                                title={`วิชา${sched.subject} (${sched.targetClass}) เวลา ${sched.startTime}–${sched.endTime} น.`}
                              >
                                <div className="flex items-center gap-1 min-w-0 w-full">
                                  <SubjectMiniIcon subject={sched.subject} className="w-3 h-3 shrink-0" />
                                  <span className="text-[10px] font-bold tabular-nums truncate">
                                    {sched.startTime}–{sched.endTime}
                                  </span>
                                </div>
                                <div className="text-[11px] font-bold truncate leading-tight mt-0.5 text-slate-900">
                                  {sched.targetClass} · {sched.subject}
                                </div>
                                {blockH >= 58 && sched.topic && (
                                  <div
                                    className="text-[10px] truncate mt-0.5 font-medium"
                                    style={{ color: theme.mutedText }}
                                  >
                                    {sched.topic}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Pastel Weekday Legend */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              {([1, 2, 3, 4, 5] as const).map((wd) => {
                const theme = MON_TO_FRI_PASTEL_THEME[wd];
                return (
                  <span key={wd} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-4 h-4 rounded-md border inline-flex items-center justify-center"
                      style={{ backgroundColor: theme.headerBg, borderColor: theme.cardBorder }}
                    >
                      <CuteWeekdayIcon weekday={wd} className="w-3 h-3" />
                    </span>
                    <span className="font-medium" style={{ color: theme.accentText }}>
                      {theme.dayShort}
                    </span>
                  </span>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-red-700" />
                <span>การบ้าน/งานมอบหมาย</span>
              </span>
              {!isTeacher && (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>ส่งแล้ว</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Teaching Schedule & Assignment Agenda Panel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col gap-3 pb-3 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                {agendaMode === 'selected_day'
                  ? `กำหนดการวันที่ ${selectedDateLabel}`
                  : 'ตารางสอนและภาระงานทั้งหมด'}
              </h3>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {filteredAgendaSchedules.length + filteredAgendaTasks.length} รายการ
              </span>
            </div>

            {/* Mode & Status Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setAgendaMode('all')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    agendaMode === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => setAgendaMode('selected_day')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    agendaMode === 'selected_day'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  เฉพาะวันที่เลือก
                </button>
              </div>

              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  ทุกสถานะ
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('pending')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    statusFilter === 'pending' ? 'bg-white text-red-700 shadow-2xs font-semibold' : 'text-slate-600'
                  }`}
                >
                  {isTeacher ? 'กำลังเปิดรับส่ง' : 'ยังไม่ส่ง'}
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('submitted')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    statusFilter === 'submitted' ? 'bg-white text-emerald-700 shadow-2xs font-semibold' : 'text-slate-600'
                  }`}
                >
                  {isTeacher ? 'ครบกำหนดแล้ว' : 'ส่งแล้ว'}
                </button>
              </div>
            </div>
          </div>

          {/* Student Today's Digest & Completion Progress (Student Only) */}
          {!isTeacher && (studentTodayDigest.total > 0 || studentTodayDigest.todaySchedules.length > 0) && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900">ภาพรวมวันนี้และความคืบหน้าส่งงาน</span>
                <span className="font-bold text-red-700 tabular-nums">
                  {studentTodayDigest.submitted}/{studentTodayDigest.total} งาน ({studentTodayDigest.completionPct}%)
                </span>
              </div>
              {studentTodayDigest.total > 0 && (
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${studentTodayDigest.completionPct}%` }}
                  />
                </div>
              )}
              {studentTodayDigest.todaySchedules.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="text-[11px] font-semibold text-indigo-800">
                    คาบเรียนวันนี้ ({formatThaiDateDisplay(todayKey)})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {studentTodayDigest.todaySchedules.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveScheduleModal(s)}
                        className="px-2 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-[11px] font-semibold text-slate-800 cursor-pointer tabular-nums inline-flex items-center gap-1"
                      >
                        <span className="text-indigo-700">{s.startTime}</span>
                        <span>·</span>
                        <span>{s.subject}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {studentTodayDigest.pendingTasks.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="text-[11px] font-semibold text-red-800">
                    งานที่ยังไม่ส่ง ({studentTodayDigest.pendingTasks.length} รายการถัดไป)
                  </div>
                  <div className="space-y-1">
                    {studentTodayDigest.pendingTasks.map((item) => (
                      <button
                        key={item.task.id}
                        type="button"
                        onClick={() => handleOpenTaskModal(item.task, item.submission)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50/70 border border-red-200/80 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <span className="text-[11px] font-semibold text-slate-800 truncate">
                          {item.task.subject} · {item.task.title}
                        </span>
                        <span className="text-[10px] font-bold text-red-700 shrink-0 tabular-nums">
                          ส่ง {formatThaiDateDisplay(item.task.dueDate)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Teaching Schedule Section inside Agenda */}
          {(filteredAgendaSchedules.length > 0 || (isTeacher && agendaMode === 'selected_day')) && (
            <div className="space-y-2.5 pb-3 border-b border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <GraduationCap className="w-4 h-4 text-indigo-700" />
                  <span>
                    ตารางสอน ({filteredAgendaSchedules.length} คาบ)
                  </span>
                </div>
                {isTeacher && (
                  <div className="flex items-center gap-1.5">
                    {agendaMode === 'selected_day' && filteredAgendaSchedules.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => handleAutoArrangeDaySchedules(selectedDateKey)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        title="เรียงเวลาสอนทั้งวันตั้งแต่ 08:30 น. โดยไม่ให้เวลาชนกัน"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>จัดเวลาวันนี้อัตโนมัติ</span>
                      </button>
                    )}
                    {onAddTeachingSchedule && (
                      <button
                        type="button"
                        onClick={() => openAddScheduleModal(selectedDateKey)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>
                          {filteredAgendaSchedules.length > 0 ? 'จัดการตารางวันนี้' : 'เพิ่มวันสอน'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {filteredAgendaSchedules.length === 0 ? (
                <div className="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-500 flex items-center justify-between gap-2">
                  <span>ยังไม่มีคาบสอนในวันที่เลือก</span>
                  {isTeacher && onAddTeachingSchedule && (
                    <button
                      type="button"
                      onClick={() => openAddScheduleModal(selectedDateKey)}
                      className="text-red-700 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                    >
                      + เพิ่มคาบสอนวันนี้
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {filteredAgendaSchedules.map((sched) => (
                    <div
                      key={sched.id}
                      onClick={() => setActiveScheduleModal(sched)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveScheduleModal(sched);
                        }
                      }}
                      className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 cursor-pointer transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-bold text-indigo-800 tabular-nums">
                            {sched.startTime}–{sched.endTime} น.
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-bold text-slate-900">ห้อง {sched.targetClass}</span>
                          {sched.periodLabel && (
                            <>
                              <span aria-hidden="true" className="text-slate-400">·</span>
                              <span className="text-[11px] text-slate-600">{sched.periodLabel}</span>
                            </>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {sched.subject}
                          {sched.topic ? ` — ${sched.topic}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                          <span>{formatThaiDateDisplay(sched.date)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sched.academicTerm}</span>
                          {sched.autoArranged && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-indigo-700 font-semibold">จัดเวลาอัตโนมัติ</span>
                            </>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-indigo-500 shrink-0 mt-1" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {filteredAgendaTasks.length === 0 ? (
            <div className="py-8 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <CalendarDays className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {agendaMode === 'selected_day'
                  ? `ไม่มีกำหนดส่งงานในวันที่ ${selectedDateLabel}`
                  : 'ยังไม่มีรายการงานที่ครูมอบหมาย'}
              </p>
              <p className="text-xs text-slate-500">
                {agendaMode === 'selected_day'
                  ? 'เลือกดูรายการงานทั้งหมด หรือคลิกวันที่อื่นในปฏิทิน'
                  : 'เมื่อคุณครูมอบหมายงานใหม่ รายการจะปรากฏในปฏิทินนี้ทันที'}
              </p>
              {agendaMode === 'selected_day' && visibleTasks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAgendaMode('all')}
                  className="mt-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  ดูงานทั้งหมด ({visibleTasks.length})
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
              {filteredAgendaTasks.map((item) => {
                const { task, submission, taskSubmissions, isSubmitted, isExpired, isOverdue } = item;
                const hasAttachment = Boolean(task.attachmentLink || task.attachmentData || task.attachmentName);
                const platform = hasAttachment ? detectPlatform(task.attachmentLink, task.attachmentName) : null;
                const normalizedUrl = task.attachmentLink ? normalizeExternalUrl(task.attachmentLink) : '';

                return (
                  <div
                    key={task.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5 hover:border-slate-300 transition-colors"
                  >
                    {/* Quiet unboxed metadata line */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-700">{task.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.targetClass}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600 tabular-nums">
                          เต็ม {task.maxScore} คะแนน
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                          isTeacher
                            ? isExpired
                              ? 'text-slate-600'
                              : 'text-emerald-700'
                            : isSubmitted
                            ? 'text-emerald-700'
                            : isOverdue
                            ? 'text-rose-700'
                            : 'text-red-700'
                        }`}
                      >
                        {isTeacher ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="tabular-nums">
                              ส่งแล้ว {taskSubmissions.length} ชิ้น
                              {isExpired ? ' · ครบกำหนด' : ''}
                            </span>
                          </>
                        ) : isSubmitted ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {submission?.status === 'reviewed' || submission?.status === 'graded'
                                ? `ตรวจแล้ว (${submission.teacherScore ?? submission.score ?? '-'}/${task.maxScore})`
                                : 'ส่งแล้ว · รอตรวจ'}
                            </span>
                          </>
                        ) : isOverdue ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>หมดเวลาส่ง</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>ยังไม่ส่ง</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Title & Description (Click title to open task modal) */}
                    <div>
                      <button
                        type="button"
                        onClick={() => handleOpenTaskModal(task, submission)}
                        className="text-left text-sm font-bold text-slate-900 hover:text-red-700 leading-snug cursor-pointer transition-colors"
                      >
                        {task.title}
                      </button>
                      {task.description && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>
                      )}
                    </div>

                    {/* Teacher & Due Date metadata */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                        <span>ครูผู้สอน: {task.authorTeacher}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                          isExpired ? 'text-rose-700' : 'text-red-700'
                        }`}
                      >
                        <CalendarDays className="w-3.5 h-3.5" />
                        <span>กำหนดส่ง: {formatThaiDateDisplay(task.dueDate)}</span>
                      </span>
                    </div>

                    {/* Actions Row */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {hasAttachment && platform ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setLinkViewerTarget({
                                isOpen: true,
                                title: task.title,
                                url: normalizedUrl || undefined,
                                attachmentName: task.attachmentName,
                                attachmentData: task.attachmentData,
                                attachmentType: task.attachmentType,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                          >
                            <FormalSymbolIcon symbol={platform.icon} className="w-3.5 h-3.5" />
                            <span>ดูเอกสารแนบ</span>
                            <Eye className="w-3 h-3 text-slate-500" />
                          </button>
                          {normalizedUrl && (
                            <a
                              href={normalizedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors"
                              title="เปิดลิงก์ในแท็บใหม่"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>คะแนนเต็ม {task.maxScore}</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenTaskModal(task, submission)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                          isTeacher
                            ? 'bg-slate-900 hover:bg-slate-800 text-white'
                            : isExpired && !isSubmitted
                            ? 'bg-slate-100 border border-slate-300 text-slate-600 hover:bg-slate-200'
                            : isSubmitted
                            ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                            : 'bg-red-700 hover:bg-red-800 text-white'
                        }`}
                      >
                        {isTeacher ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>เปิดดูรายละเอียดงาน</span>
                          </>
                        ) : isExpired && !isSubmitted ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>ดูงาน (หมดเวลาส่ง)</span>
                          </>
                        ) : isSubmitted ? (
                          <>
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>เปิดดูงานที่ส่ง</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>เปิดหน้าต่างส่งงาน</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODAL: DIRECT ASSIGNMENT & SUBMISSION WINDOW (คลิกงานจากปฏิทินเพื่อส่ง) */}
      {/* ===================================================================== */}
      {activeModalItem && (() => {
        const { task, academicTerm, submission, taskSubmissions, isSubmitted, isExpired } = activeModalItem;
        const normalizedTaskLink = task.attachmentLink ? normalizeExternalUrl(task.attachmentLink) : '';
        const hasTaskAttachment = Boolean(normalizedTaskLink || task.attachmentData || task.attachmentName);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-xl w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-red-700">{task.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800">สั่งให้ชั้น: {task.targetClass}</span>
                    <span aria-hidden="true">·</span>
                    <span>{academicTerm}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">เต็ม {task.maxScore} คะแนน</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug break-words">
                    {task.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="text-slate-500">ผู้สอน: {task.authorTeacher}</span>
                    {task.createdAt && (
                      <span className="text-slate-500">สั่งเมื่อ: {task.createdAt}</span>
                    )}
                    <span className={`font-semibold tabular-nums ${isExpired ? 'text-rose-700' : 'text-red-700'}`}>
                      กำหนดส่ง: {formatThaiDateDisplay(task.dueDate)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalTaskId(null)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-600 cursor-pointer shrink-0 transition-colors"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Structured Summary Strip for Assigned Homework Details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <div className="text-[11px] text-slate-500">ภาคเรียน</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{academicTerm}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">ชั้นเรียนที่สั่ง</div>
                  <div className="font-semibold text-red-700 mt-0.5">{task.targetClass || 'ทุกห้อง'}</div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-slate-500">คะแนนเต็ม</div>
                  <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">{task.maxScore} คะแนน</div>
                </div>
              </div>

              {/* Assignment Instructions & Teacher Materials */}
              {(task.description || hasTaskAttachment) && (
                <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  {task.description && (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {task.description}
                    </p>
                  )}
                  {hasTaskAttachment && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {normalizedTaskLink && (
                        <>
                          <a
                            href={normalizedTaskLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-lg border border-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-red-700" />
                            <span>เปิดสื่อ/ใบงาน</span>
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              setLinkViewerTarget({
                                isOpen: true,
                                title: task.title,
                                url: normalizedTaskLink,
                                attachmentName: task.attachmentName,
                                attachmentData: task.attachmentData,
                                attachmentType: task.attachmentType,
                              })
                            }
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>ดูในแอป</span>
                          </button>
                        </>
                      )}
                      {task.attachmentData && (
                        <a
                          href={task.attachmentData}
                          download={task.attachmentName || 'ใบงาน'}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-lg border border-emerald-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>ดาวน์โหลดไฟล์ ({task.attachmentName || 'ใบงาน'})</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Existing Submission Summary if student already submitted */}
              {isSubmitted && submission && (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        คุณส่งงานหัวข้อนี้แล้ว
                        {submission.status === 'reviewed' || submission.status === 'graded'
                          ? ` · ได้คะแนน ${submission.teacherScore ?? submission.score ?? '-'}/${task.maxScore}`
                          : ' · รอคุณครูตรวจ'}
                      </span>
                    </span>
                    <span className="text-[11px] text-emerald-700 tabular-nums">
                      ส่งเมื่อ {submission.submittedAt}
                    </span>
                  </div>
                  <div className="text-xs text-slate-800 font-semibold">{submission.title}</div>
                  {submission.description && (
                    <p className="text-xs text-slate-600">{submission.description}</p>
                  )}
                  {submission.teacherComment && (
                    <div className="text-xs text-emerald-900 bg-white/80 p-2 rounded-lg border border-emerald-200">
                      <span className="font-semibold">ความเห็นครู: </span>
                      &ldquo;{submission.teacherComment}&rdquo;
                    </div>
                  )}
                  {!isExpired && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenTaskModal(task, submission)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer border transition-colors ${
                          modalFormMode === 'edit'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>แก้ไขงานที่ส่ง</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchToNewSubmission(task)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer border transition-colors ${
                          modalFormMode === 'create'
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-white text-red-700 border-red-200 hover:bg-red-50'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>ส่งงานเพิ่มเติม</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Teacher Submissions Overview OR Student Deadline/Submission Form */}
              {isTeacher ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-800 tabular-nums">
                      จำนวนการส่งงานในหัวข้อนี้: <span className="text-red-700 font-bold">{taskSubmissions.length}</span> ชิ้น
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                        isExpired
                          ? 'bg-slate-200 text-slate-700 border-slate-300'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {isExpired ? 'ครบกำหนดส่งแล้ว' : 'กำลังเปิดรับส่งงาน'}
                    </span>
                  </div>

                  {taskSubmissions.length === 0 ? (
                    <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                      ยังไม่มีนักเรียนส่งงานในหัวข้อนี้
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {taskSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {sub.studentName}
                              {sub.studentClass ? ` · ${sub.studentClass}` : ''}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {sub.title} · ส่งเมื่อ {sub.submittedAt}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border shrink-0 tabular-nums ${
                              sub.status === 'reviewed' || sub.status === 'graded'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {sub.status === 'reviewed' || sub.status === 'graded'
                              ? `ตรวจแล้ว (${sub.teacherScore ?? sub.score ?? '-'}/${task.maxScore})`
                              : 'รอตรวจ'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setActiveModalTaskId(null)}
                      className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer"
                    >
                      ปิดหน้าต่าง
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModalTaskId(null);
                        onGoToSubmitTask(task);
                      }}
                      className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>ไปที่หน้าจัดการและตรวจงาน</span>
                    </button>
                  </div>
                </div>
              ) : isExpired ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3">
                    <Lock className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-sm font-bold">หมดเวลาส่งงานแล้ว</div>
                      <p className="text-xs text-rose-800 leading-relaxed">
                        งานชิ้นนี้เลยกำหนดวันและเวลาส่ง ({formatThaiDateDisplay(task.dueDate)}) แล้ว
                        จึงไม่สามารถส่งหรือแก้ไขงานได้อีก นอกจากคุณครูจะแก้ไขวันและเวลาส่งใหม่
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModalTaskId(null);
                        onGoToSubmitTask(task);
                      }}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>ดูบนบอร์ด Padlet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModalTaskId(null)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors"
                    >
                      ปิดหน้าต่าง
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleModalSubmitHomework} className="space-y-3.5 pt-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900">
                      {modalFormMode === 'edit' ? 'แก้ไขข้อมูลงานที่ส่ง' : 'ส่งการบ้านชิ้นนี้'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModalTaskId(null);
                        onGoToSubmitTask(task);
                      }}
                      className="text-xs font-semibold text-slate-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>ดูบนบอร์ด Padlet</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      หัวข้อ / ชื่องานที่ส่ง <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={submitTitle}
                      onChange={(e) => setSubmitTitle(e.target.value)}
                      placeholder="พิมพ์หัวข้อผลงานของคุณ..."
                      className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      คำอธิบาย / ข้อความประกอบผลงาน
                    </label>
                    <textarea
                      rows={3}
                      value={submitDescription}
                      onChange={(e) => setSubmitDescription(e.target.value)}
                      placeholder="อธิบายรายละเอียดผลงานหรือข้อความถึงคุณครู..."
                      className="w-full bg-slate-50 p-3 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-normal text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      แนบลิงก์ผลงาน (Google Drive / Canva / Docs / URL)
                    </label>
                    <div className="relative">
                      <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="url"
                        value={submitLink}
                        onChange={(e) => setSubmitLink(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs font-medium text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-700">
                        แนบไฟล์ผลงาน (PDF, JPG, PNG, DOCX)
                      </label>
                      {attachedFileName && (
                        <button
                          type="button"
                          onClick={() => {
                            setAttachedFileName('');
                            setAttachedFileData('');
                            setAttachedFileType('');
                            setAttachedFileSize('');
                          }}
                          className="text-[11px] font-semibold text-red-700 hover:text-red-900 flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3 h-3" /> ลบไฟล์แนบ
                        </button>
                      )}
                    </div>

                    {!attachedFileName ? (
                      <label className="bg-slate-50 hover:bg-slate-100 p-3.5 rounded-xl border border-dashed border-slate-300 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                        <Paperclip className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>เลือกไฟล์ชิ้นงาน...</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.doc,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                          <FileText className="w-4 h-4 text-red-700 shrink-0" />
                          <span className="truncate flex-1">{attachedFileName}</span>
                          {attachedFileSize && (
                            <span className="text-[11px] font-medium text-slate-500 shrink-0 tabular-nums">
                              {attachedFileSize}
                            </span>
                          )}
                        </div>
                        {(attachedFileType === 'image' || attachedFileName.match(/\.(jpg|jpeg|png|webp)$/i)) &&
                          attachedFileData && (
                            <div className="max-h-40 rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center p-1">
                              <img
                                src={attachedFileData}
                                alt="ตัวอย่างผลงาน"
                                className="max-h-36 w-auto object-contain rounded"
                              />
                            </div>
                          )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setActiveModalTaskId(null)}
                      className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {modalFormMode === 'edit' ? (
                        <>
                          <Save className="w-4 h-4" />
                          <span>บันทึกการแก้ไข</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>ส่งการบ้านขึ้นบอร์ด</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* MODAL: MULTI-ROOM DAILY TEACHING SCHEDULE BUILDER                     */}
      {/* ===================================================================== */}
      {isScheduleModalOpen && isTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveDayBuilder}
            className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full shadow-2xl flex flex-col max-h-[94vh] overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    จัดตารางวันที่สอนรายวัน (รองรับหลายห้องเรียน)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    เลือกวันที่แล้วเพิ่มห้องเรียนทั้งหมดที่สอนในวันนั้นได้พร้อมกัน ระบบจัดเวลาแต่ละคาบให้ไม่ซ้ำซ้อนโดยอัตโนมัติ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Workspace */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
              {builderError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{builderError}</span>
                </div>
              )}

              {/* Shared Day Setup Bar */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    วันที่สอน <span className="text-red-600">*</span>
                  </label>
                  <ModernDatePicker
                    value={builderDate}
                    onChange={handleBuilderDateChange}
                    ariaLabel="เลือกวันที่สอน"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    ภาคเรียน (เทอม)
                  </label>
                  <ModernSelect
                    value={builderTerm}
                    onChange={setBuilderTerm}
                    allowCustom
                    searchable
                    options={getDefaultAcademicTerms().map((t) => ({ value: t, label: t }))}
                    ariaLabel="เลือกภาคเรียน"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    รายวิชาหลักสำหรับแถวใหม่
                  </label>
                  <ModernSelect
                    value={builderDefaultSubject}
                    onChange={setBuilderDefaultSubject}
                    allowCustom
                    searchable
                    options={Array.from(
                      new Set([
                        ...DEFAULT_SUBJECT_SUGGESTIONS,
                        ...baseRoleSchedules.map((s) => s.subject).filter(Boolean),
                      ])
                    ).map((s) => ({ value: s, label: s }))}
                    ariaLabel="เลือกรายวิชาหลัก"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    ทำซ้ำสัปดาห์ถัดไป (วันเดียวกัน)
                  </label>
                  <ModernSelect
                    value={String(builderRepeatWeeks)}
                    onChange={(val) => setBuilderRepeatWeeks(Number(val) || 0)}
                    searchable={false}
                    options={[
                      { value: '0', label: 'เฉพาะวันที่เลือก' },
                      { value: '1', label: 'ทำซ้ำ +1 สัปดาห์' },
                      { value: '3', label: 'ทำซ้ำ +3 สัปดาห์ (1 เดือน)' },
                      { value: '7', label: 'ทำซ้ำ +7 สัปดาห์ (2 เดือน)' },
                    ]}
                    ariaLabel="ทำซ้ำตารางสอนรายสัปดาห์"
                  />
                </div>
              </div>

              {/* Multi-Room Quick Action Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="w-full sm:w-64">
                    <ModernMultiSelect
                      options={classroomPickerOptions.map((c) => ({
                        value: c,
                        label: `ห้อง ${c}`,
                      }))}
                      onApply={handleAddMultipleRoomsToBuilder}
                      placeholder="เลือกเพิ่มหลายห้องพร้อมกัน..."
                      applyLabel="เพิ่มเข้าตารางวันนี้"
                      allowCustom
                      customPlaceholder="ค้นหา หรือพิมพ์ห้องเรียน..."
                      ariaLabel="เลือกเพิ่มหลายห้องพร้อมกัน"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSingleBuilderRow}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่ม 1 คาบ</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoArrangeBuilderRows}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>จัดเวลาอัตโนมัติทุกคาบ</span>
                  </button>
                </div>
              </div>

              {hasBuilderOverlap && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    พบช่วงเวลาที่ระบุเองซ้อนทับกันในวันนี้ — กด &ldquo;จัดเวลาอัตโนมัติทุกคาบ&rdquo; เพื่อเรียงเวลาใหม่ให้ไม่ชนกัน
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoArrangeBuilderRows}
                    className="px-2.5 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold cursor-pointer whitespace-nowrap"
                  >
                    แก้เวลาชนอัตโนมัติ
                  </button>
                </div>
              )}

              {/* Daily Timetable Rows */}
              {resolvedDayRows.length === 0 ? (
                <div className="p-8 rounded-xl bg-white border border-dashed border-slate-300 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    ยังไม่มีคาบสอนในวันที่ {formatThaiDateDisplay(builderDate)}
                  </p>
                  <p className="text-xs text-slate-500">
                    ใช้ตัวเลือก &ldquo;เลือกเพิ่มหลายห้องพร้อมกัน&rdquo; หรือกด &ldquo;+ เพิ่ม 1 คาบ&rdquo; ด้านบน เพื่อเพิ่มห้องที่สอนในวันนี้
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {resolvedDayRows.map((row, idx) => (
                    <div
                      key={row.draftId}
                      className={`p-3.5 sm:p-4 rounded-xl bg-white border transition-colors space-y-3 ${
                        row.hasOverlap
                          ? 'border-amber-400 ring-1 ring-amber-300'
                          : 'border-slate-200'
                      }`}
                    >
                      {/* Row Top Header: Period + Auto Time Display + Reorder/Copy/Delete */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold tabular-nums">
                            ลำดับ {idx + 1}
                          </span>
                          <span
                            className={`text-xs sm:text-sm font-bold tabular-nums inline-flex items-center gap-1.5 ${
                              row.hasOverlap ? 'text-amber-800' : 'text-indigo-700'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {row.computedStart} – {row.computedEnd} น.
                            </span>
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {row.periodLabel} · {row.autoTime ? 'จัดเวลาอัตโนมัติ' : 'กำหนดเวลาเอง'}
                          </span>
                          {row.hasOverlap && (
                            <span className="text-[11px] font-bold text-amber-800">
                              · เวลาซ้อนทับ
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveBuilderRow(row.draftId, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                            title="เลื่อนขึ้นคาบก่อนหน้า"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveBuilderRow(row.draftId, 1)}
                            disabled={idx === resolvedDayRows.length - 1}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                            title="เลื่อนลงคาบถัดไป"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateBuilderRow(row)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            title="คัดลอกวิชานี้ไปเพิ่มอีกห้อง"
                          >
                            <Copy className="w-3 h-3" />
                            <span className="hidden sm:inline">คัดลอกเพิ่มห้อง</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBuilderRow(row.draftId)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            title="ลบคาบนี้ออก"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Row Fields Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            ห้อง / ชั้นเรียน <span className="text-red-600">*</span>
                          </label>
                          <ModernSelect
                            size="sm"
                            value={row.targetClass}
                            onChange={(val) =>
                              handleUpdateBuilderRow(row.draftId, { targetClass: val })
                            }
                            allowCustom
                            searchable
                            placeholder="เลือกห้องเรียน..."
                            customPlaceholder="พิมพ์ห้อง เช่น ม.2/3"
                            options={classroomPickerOptions.map((c) => ({
                              value: c,
                              label: c,
                            }))}
                            ariaLabel={`เลือกห้องเรียนคาบที่ ${idx + 1}`}
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            รายวิชา <span className="text-red-600">*</span>
                          </label>
                          <ModernSelect
                            size="sm"
                            value={row.subject}
                            onChange={(val) =>
                              handleUpdateBuilderRow(row.draftId, { subject: val })
                            }
                            allowCustom
                            searchable
                            placeholder="เลือกรายวิชา..."
                            options={Array.from(
                              new Set([
                                ...DEFAULT_SUBJECT_SUGGESTIONS,
                                ...baseRoleSchedules.map((s) => s.subject).filter(Boolean),
                              ])
                            ).map((s) => ({ value: s, label: s }))}
                            ariaLabel={`เลือกรายวิชาคาบที่ ${idx + 1}`}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            ระยะเวลา
                          </label>
                          <ModernSelect
                            size="sm"
                            value={String(row.durationMinutes)}
                            onChange={(val) =>
                              handleUpdateBuilderRow(row.draftId, {
                                durationMinutes: Math.max(15, Number(val) || 50),
                              })
                            }
                            searchable={false}
                            options={[
                              { value: '50', label: '50 นาที' },
                              { value: '60', label: '60 นาที' },
                              { value: '90', label: '90 นาที' },
                              { value: '100', label: '100 นาที (2 คาบ)' },
                              { value: '120', label: '120 นาที' },
                            ]}
                            ariaLabel={`เลือกระยะเวลาคาบที่ ${idx + 1}`}
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            การจัดเวลา
                          </label>
                          <div className="flex items-center gap-1.5">
                            <ModernSelect
                              size="sm"
                              value={row.autoTime ? 'auto' : 'manual'}
                              onChange={(val) =>
                                handleUpdateBuilderRow(row.draftId, {
                                  autoTime: val === 'auto',
                                  startTime: row.computedStart,
                                })
                              }
                              searchable={false}
                              options={[
                                { value: 'auto', label: 'จัดเวลาอัตโนมัติ' },
                                { value: 'manual', label: 'ระบุเวลาเอง' },
                              ]}
                              ariaLabel={`เลือกวิธีจัดเวลาคาบที่ ${idx + 1}`}
                            />
                            {!row.autoTime && (
                              <div className="w-32 shrink-0">
                                <ModernTimePicker
                                  value={row.startTime}
                                  onChange={(t) =>
                                    handleUpdateBuilderRow(row.draftId, { startTime: t })
                                  }
                                  ariaLabel={`เลือกเวลาเริ่มคาบที่ ${idx + 1}`}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Topic & Note Compact Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={row.topic}
                          onChange={(e) =>
                            handleUpdateBuilderRow(row.draftId, { topic: e.target.value })
                          }
                          placeholder="เรื่อง / เนื้อหาที่สอน (ไม่บังคับ)"
                          className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs"
                        />
                        <input
                          type="text"
                          value={row.note}
                          onChange={(e) =>
                            handleUpdateBuilderRow(row.draftId, { note: e.target.value })
                          }
                          placeholder="ห้องเรียน/ห้องปฏิบัติการ หรือหมายเหตุ (ไม่บังคับ)"
                          className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-600 tabular-nums">
                วันที่ <span className="font-bold text-slate-900">{formatThaiDateDisplay(builderDate)}</span> ·{' '}
                รวม <span className="font-bold text-red-700">{resolvedDayRows.length}</span> คาบเรียน
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกตารางสอนทั้งหมด ({resolvedDayRows.length} คาบ)</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: VIEW TEACHING SCHEDULE DETAIL                                  */}
      {/* ===================================================================== */}
      {activeScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                  <GraduationCap className="w-4 h-4" />
                  <span>{activeScheduleModal.periodLabel || 'ตารางสอน'}</span>
                  <span>·</span>
                  <span>{activeScheduleModal.academicTerm}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{activeScheduleModal.subject}</h3>
                {activeScheduleModal.topic && (
                  <p className="text-xs sm:text-sm text-slate-600">{activeScheduleModal.topic}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveScheduleModal(null)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <div className="text-[11px] text-slate-500">วันที่สอน</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {formatThaiDateDisplay(activeScheduleModal.date)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">เวลาสอน</div>
                <div className="font-bold text-indigo-700 mt-0.5 tabular-nums">
                  {activeScheduleModal.startTime} – {activeScheduleModal.endTime} น.
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">ห้อง / ชั้นเรียน</div>
                <div className="font-bold text-red-700 mt-0.5">
                  ห้อง {activeScheduleModal.targetClass}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">ผู้สอน</div>
                <div className="font-semibold text-slate-800 mt-0.5">
                  {activeScheduleModal.teacherName}
                </div>
              </div>
            </div>

            {activeScheduleModal.note && (
              <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200 text-xs text-slate-700">
                <span className="font-semibold text-indigo-900">หมายเหตุ: </span>
                {activeScheduleModal.note}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
              {isTeacher ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeScheduleModal;
                      setActiveScheduleModal(null);
                      setDeleteScheduleTarget(target);
                    }}
                    className="px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบคาบสอน</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditScheduleModal(activeScheduleModal)}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>แก้ไข / จัดเวลาใหม่</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveScheduleModal(null)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      ปิด
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveScheduleModal(null)}
                  className="ml-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteScheduleTarget)}
        title="ยืนยันการลบวันที่สอน"
        itemType="ตารางสอน"
        itemName={
          deleteScheduleTarget
            ? `${deleteScheduleTarget.subject} · ห้อง ${deleteScheduleTarget.targetClass} (${deleteScheduleTarget.startTime}–${deleteScheduleTarget.endTime} น.)`
            : undefined
        }
        description="ข้อมูลคาบสอนในวันและเวลานี้จะถูกลบออกจากปฏิทินการสอน"
        onConfirm={() => {
          if (deleteScheduleTarget && onDeleteTeachingSchedule) {
            onDeleteTeachingSchedule(deleteScheduleTarget.id);
            showToast('ลบข้อมูลวันที่สอนออกจากปฏิทินแล้ว');
            setDeleteScheduleTarget(null);
          }
        }}
        onClose={() => setDeleteScheduleTarget(null)}
      />

      {/* Attachment Viewer Modal */}
      {linkViewerTarget.isOpen && (
        <ContentLinkViewerModal
          isOpen={linkViewerTarget.isOpen}
          onClose={() => setLinkViewerTarget({ isOpen: false, title: '' })}
          title={linkViewerTarget.title}
          url={linkViewerTarget.url}
          attachmentName={linkViewerTarget.attachmentName}
          attachmentData={linkViewerTarget.attachmentData}
          attachmentType={linkViewerTarget.attachmentType}
        />
      )}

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
