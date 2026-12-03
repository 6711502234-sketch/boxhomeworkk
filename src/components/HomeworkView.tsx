import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, Homework, HomeworkStatus, AssignmentTask, StudentRecord } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { FormalSymbolIcon } from './DoodleIcons';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { ModernDatePicker, ModernSelect, ModernTimePicker } from './ModernControls';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import {
  UploadCloud,
  FileText,
  Link as LinkIcon,
  PlusCircle,
  ExternalLink,
  Edit3,
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  X,
  Save,
  Trash2,
  Paperclip,
  Check,
  Sparkles,
  PackageCheck,
  MessageSquare,
  Filter,
  Award,
  UserCheck,
  Plus,
  BookOpen,
  Calendar,
  Layers,
  Send,
  Eye,
  CheckSquare,
  Users,
  UserX,
  FileCheck,
  Download,
  Image as ImageIcon,
  Copy,
  Globe,
  Smartphone,
  Laptop,
  ClipboardList,
  Edit2,
  Package,
  Lock,
} from 'lucide-react';
import {
  ContentLinkViewerModal,
  normalizeExternalUrl,
  detectPlatform,
  copyToClipboardSafely
} from './ContentLinkViewerModal';
import { compressImageFile } from '../utils/storage';
import { isClassMatching } from '../utils/classMatching';
import {
  toIsoInputDate,
  extractInputTime,
  combineDateAndTime,
  formatThaiDateDisplay,
  getRelativeDateInputValue,
  getRelativeDateTimeInputValue,
  isAssignmentExpired,
  deriveAcademicTerm,
  getDefaultAcademicTerms,
} from '../utils/thaiDate';

interface HomeworkViewProps {
  currentUser: UserProfile;
  homeworkList: Homework[];
  assignmentTasks: AssignmentTask[];
  studentRecords?: StudentRecord[];
  preselectedTask?: AssignmentTask | null;
  onClearPreselectedTask?: () => void;
  onCreateAssignmentTask?: (task: AssignmentTask) => void;
  onUpdateAssignmentTask?: (task: AssignmentTask) => void;
  onDeleteAssignmentTask?: (id: string) => void;
  onSubmitHomework: (homework: Homework) => void;
  onUpdateHomework: (updated: Homework) => void;
  onDeleteHomework: (id: string) => void;
  onAwardStars: (amount: number, reason: string) => void;
}

export const HomeworkView: React.FC<HomeworkViewProps> = ({
  currentUser,
  homeworkList,
  assignmentTasks = [],
  studentRecords = [],
  preselectedTask = null,
  onClearPreselectedTask,
  onCreateAssignmentTask,
  onUpdateAssignmentTask,
  onDeleteAssignmentTask,
  onSubmitHomework,
  onUpdateHomework,
  onDeleteHomework,
  onAwardStars,
}) => {
  const isTeacher = currentUser.role === 'teacher';

  // Sub-tab selection:
  // For Teacher: 'tasks' (ชิ้นงานที่โพสต์มอบหมาย) vs 'submissions' (ตรวจงานและกรอกคะแนน)
  // For Student: 'tasks' (ชิ้นงานที่ได้รับมอบหมาย - แสดงผลแบบ Padlet เรียงแนวตรง)
  const [activeSubTab, setActiveSubTab] = useState<'tasks' | 'submissions'>('tasks');
  const [padletSubmitTask, setPadletSubmitTask] = useState<AssignmentTask | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'reviewed' | 'needs_fix'>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [taskFilter, setTaskFilter] = useState<string>('all');

  // Inline Quick Score State for Teacher: { [homeworkId: string]: string | number }
  const [inlineScores, setInlineScores] = useState<Record<string, string>>({});
  const [savedFeedbackId, setSavedFeedbackId] = useState<string | null>(null);

  // --- Modal State: Task Submissions Roster & Inspector (For Teacher & Student) ---
  const [rosterModalTask, setRosterModalTask] = useState<AssignmentTask | null>(null);
  const [rosterSubTab, setRosterSubTab] = useState<'submitted' | 'pending'>('submitted');
  const [rosterSearch, setRosterSearch] = useState<string>('');

  // --- Modal State: Post/Edit Assignment Task (For Teacher) ---
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('วิทยาศาสตร์และเทคโนโลยี');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskTargetClass, setTaskTargetClass] = useState('ทุกห้อง');
  const [taskAcademicTerm, setTaskAcademicTerm] = useState(() => deriveAcademicTerm());
  const [taskMaxScore, setTaskMaxScore] = useState<number>(10);
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAttachmentName, setTaskAttachmentName] = useState('');
  const [taskAttachmentLink, setTaskAttachmentLink] = useState('');
  const [taskAttachmentData, setTaskAttachmentData] = useState<string>('');
  const [taskAttachmentType, setTaskAttachmentType] = useState<string>('');
  const [taskAttachmentSize, setTaskAttachmentSize] = useState<string>('');
  const [taskRewardStars, setTaskRewardStars] = useState<number>(50);

  // --- Student Submission Form State ---
  const [selectedTaskForSubmission, setSelectedTaskForSubmission] = useState<string>('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('วิทยาศาสตร์และเทคโนโลยี');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [attachedFileName, setAttachedFileName] = useState('');
  const [attachedFileData, setAttachedFileData] = useState<string>('');
  const [attachedFileType, setAttachedFileType] = useState<string>('');
  const [attachedFileSize, setAttachedFileSize] = useState<string>('');

  // --- Detail / Grading Modal State ---
  const [selectedHomework, setSelectedHomework] = useState<Homework | null>(null);
  const [editingHomeworkTarget, setEditingHomeworkTarget] = useState<Homework | null>(null);
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editSubject, setEditSubject] = useState('วิทยาศาสตร์และเทคโนโลยี');
  const [editDescription, setEditDescription] = useState('');
  const [editLink, setEditLink] = useState('');
  const [editAttachedFile, setEditAttachedFile] = useState('');
  const [editAttachedData, setEditAttachedData] = useState<string>('');
  const [editAttachedType, setEditAttachedType] = useState<string>('');
  const [editAttachedSize, setEditAttachedSize] = useState<string>('');

  // Helper function to detect file type from name or mime
  const detectFileType = (fileName: string, mime?: string): 'pdf' | 'image' | 'docx' | 'other' => {
    const l = fileName.toLowerCase();
    if (l.endsWith('.pdf') || mime?.includes('pdf')) return 'pdf';
    if (l.endsWith('.png') || l.endsWith('.jpg') || l.endsWith('.jpeg') || l.endsWith('.webp') || mime?.startsWith('image/')) return 'image';
    if (l.endsWith('.docx') || l.endsWith('.doc') || mime?.includes('word') || mime?.includes('officedocument')) return 'docx';
    return 'other';
  };

  // Filter visible tasks according to role and targeted classroom per requirement 4:
  // "4.ระบบจะจำการเข้าใช้งานจากการที่ครูระบุชั้นเรียนเท่านั้น เช่น หากครูไม่ได้ระบุชั้นเรียนที่นักเรียนอยู่นักเรียนคนอื่นจะไม่สามารถเห็นชิ้นงาน แบบทดสอบหรืออื่นๆได้"
  const visibleTasks = useMemo(() => {
    return assignmentTasks.filter((task) => {
      if (isTeacher) {
        if (classFilter === 'all') return true;
        return isClassMatching(classFilter, task.targetClass);
      }

      // For Student: Must match their classroom strictly
      return isClassMatching(currentUser.classRoom, task.targetClass);
    });
  }, [assignmentTasks, isTeacher, classFilter, currentUser.classRoom]);

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Teacher grading inputs in modal
  const [teacherScoreInput, setTeacherScoreInput] = useState<number>(10);
  const [teacherCommentInput, setTeacherCommentInput] = useState<string>('ทำงานได้ยอดเยี่ยม ชัดเจน ครบถ้วนตามตัวชี้วัด!');
  const [teacherStatusInput, setTeacherStatusInput] = useState<HomeworkStatus>('reviewed');
  const [bonusStarsInput, setBonusStarsInput] = useState<number>(10);

  // Deletion modal state
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
    type: 'task' | 'homework';
  } | null>(null);

  // Content Link Viewer Modal State (multi-platform accessibility)
  const [linkViewerTarget, setLinkViewerTarget] = useState<{
    isOpen: boolean;
    title: string;
    url?: string;
    attachmentName?: string;
    attachmentData?: string;
    attachmentType?: string;
  }>({
    isOpen: false,
    title: '',
  });

  // Global toast notification for link copying
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const handleOpenLinkViewer = (
    url?: string,
    title: string = '',
    attachmentName?: string,
    attachmentData?: string,
    attachmentType?: string
  ) => {
    setLinkViewerTarget({
      isOpen: true,
      url: url ? normalizeExternalUrl(url) : undefined,
      title,
      attachmentName,
      attachmentData,
      attachmentType,
    });
  };

  const handleCopyLink = async (url: string) => {
    const norm = normalizeExternalUrl(url);
    const ok = await copyToClipboardSafely(norm);
    if (ok) {
      setCopyToast('คัดลอกลิงก์สำเร็จแล้ว! สามารถนำไปเปิดใน Chrome, Safari หรือแอปใดก็ได้');
      setTimeout(() => setCopyToast(null), 3000);
    }
  };

  // --------------------------------------------------------------------------
  // Handlers for Teacher Assignment Tasks
  // --------------------------------------------------------------------------
  const handleOpenCreateTaskModal = () => {
    setEditingTaskId(null);
    setTaskTitle('');
    setTaskSubject('วิทยาศาสตร์และเทคโนโลยี');
    setTaskDescription('');
    const defaultDue = getRelativeDateTimeInputValue(7, '23:59');
    setTaskTargetClass('ทุกห้อง');
    setTaskAcademicTerm(deriveAcademicTerm(defaultDue));
    setTaskMaxScore(10);
    setTaskDueDate(defaultDue);
    setTaskAttachmentName('');
    setTaskAttachmentLink('');
    setTaskAttachmentData('');
    setTaskAttachmentType('');
    setTaskAttachmentSize('');
    setTaskRewardStars(50);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTaskModal = (task: AssignmentTask) => {
    setEditingTaskId(task.id);
    setTaskTitle(task.title);
    setTaskSubject(task.subject);
    setTaskDescription(task.description);
    setTaskTargetClass(task.targetClass);
    setTaskAcademicTerm(task.academicTerm || deriveAcademicTerm(task.dueDate || task.createdAt));
    setTaskMaxScore(task.maxScore);
    setTaskDueDate(combineDateAndTime(toIsoInputDate(task.dueDate), extractInputTime(task.dueDate, '23:59')));
    setTaskAttachmentName(task.attachmentName || '');
    setTaskAttachmentLink(task.attachmentLink || '');
    setTaskAttachmentData(task.attachmentData || '');
    setTaskAttachmentType(task.attachmentType || '');
    setTaskAttachmentSize(task.attachmentSize || '');
    setTaskRewardStars(task.rewardStars);
    setIsTaskModalOpen(true);
  };

  const handleTeacherTaskFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const type = detectFileType(file.name, file.type);
      const size = formatBytes(file.size);
      setTaskAttachmentName(file.name);
      setTaskAttachmentType(type);
      setTaskAttachmentSize(size);

      try {
        if (file.type.startsWith('image/')) {
          const compressed = await compressImageFile(file);
          setTaskAttachmentData(compressed);
        } else {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setTaskAttachmentData(reader.result);
            }
          };
          reader.readAsDataURL(file);
        }
      } catch (err) {
        console.warn('File processing notice:', err);
      }
    }
  };

  const handleSaveAssignmentTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    const cleanLink = taskAttachmentLink.trim() ? normalizeExternalUrl(taskAttachmentLink) : undefined;
    const cleanName = taskAttachmentName.trim() || (cleanLink ? 'สื่อการสอน / ลิงก์ใบงาน' : undefined);

    const effectiveDue = taskDueDate.trim() || getRelativeDateTimeInputValue(7, '23:59');
    const resolvedTerm = taskAcademicTerm.trim() || deriveAcademicTerm(effectiveDue);

    if (editingTaskId) {
      // Update existing task
      const existing = assignmentTasks.find((t) => t.id === editingTaskId);
      if (existing && onUpdateAssignmentTask) {
        const updated: AssignmentTask = {
          ...existing,
          title: taskTitle.trim(),
          subject: taskSubject.trim() || 'วิทยาศาสตร์และเทคโนโลยี',
          description: taskDescription.trim(),
          targetClass: taskTargetClass,
          academicTerm: resolvedTerm,
          maxScore: Number(taskMaxScore) || 10,
          dueDate: effectiveDue,
          attachmentName: cleanName,
          attachmentLink: cleanLink,
          attachmentData: taskAttachmentData || undefined,
          attachmentType: taskAttachmentType || (cleanName ? detectFileType(cleanName) : undefined),
          attachmentSize: taskAttachmentSize || undefined,
          rewardStars: Number(taskRewardStars) || 50,
        };
        onUpdateAssignmentTask(updated);
      }
    } else {
      // Create new task
      const newTask: AssignmentTask = {
        id: 'task-' + Date.now(),
        title: taskTitle.trim(),
        subject: taskSubject.trim() || 'วิทยาศาสตร์และเทคโนโลยี',
        description: taskDescription.trim(),
        targetClass: taskTargetClass,
        academicTerm: resolvedTerm,
        maxScore: Number(taskMaxScore) || 10,
        dueDate: effectiveDue,
        createdAt: new Date().toLocaleDateString('th-TH', { dateStyle: 'medium' }),
        authorTeacher: currentUser.name,
        teacherId: currentUser.id,
        attachmentName: cleanName,
        attachmentLink: cleanLink,
        attachmentData: taskAttachmentData || undefined,
        attachmentType: taskAttachmentType || (cleanName ? detectFileType(cleanName) : undefined),
        attachmentSize: taskAttachmentSize || undefined,
        rewardStars: Number(taskRewardStars) || 50,
      };
      if (onCreateAssignmentTask) {
        onCreateAssignmentTask(newTask);
      }
      triggerFestiveConfetti();
    }

    setIsTaskModalOpen(false);
  };

  const handleDeleteTask = (taskId: string) => {
    const task = assignmentTasks.find((t) => t.id === taskId);
    setDeleteTarget({
      id: taskId,
      title: task ? task.title : 'ชิ้นงานที่มอบหมาย',
      type: 'task',
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'task') {
      if (onDeleteAssignmentTask) {
        onDeleteAssignmentTask(deleteTarget.id);
      }
    } else if (deleteTarget.type === 'homework') {
      if (onDeleteHomework) {
        onDeleteHomework(deleteTarget.id);
      }
      if (selectedHomework?.id === deleteTarget.id) {
        setSelectedHomework(null);
      }
    }
    setDeleteTarget(null);
  };

  // --------------------------------------------------------------------------
  // Handlers for Student Submissions (Padlet Column Flow)
  // --------------------------------------------------------------------------
  const notifyDeadlineLocked = () => {
    setCopyToast('เลยกำหนดวันและเวลาส่งงานแล้ว ไม่สามารถส่งหรือแก้ไขได้จนกว่าคุณครูจะแก้ไขวันเวลา');
    setTimeout(() => setCopyToast(null), 4000);
  };

  const handleSelectTaskToSubmit = (task: AssignmentTask) => {
    if (!isTeacher && isAssignmentExpired(task.dueDate)) {
      notifyDeadlineLocked();
      return;
    }
    setSelectedTaskForSubmission(task.id);
    setTitle(`ส่งผลงาน: ${task.title}`);
    setSubject(task.subject);
    setDescription('');
    setLink('');
    setAttachedFileName('');
    setAttachedFileData('');
    setAttachedFileType('');
    setAttachedFileSize('');
    setActiveSubTab('tasks');
    setPadletSubmitTask(task);
  };

  useEffect(() => {
    if (preselectedTask) {
      if (!isTeacher && isAssignmentExpired(preselectedTask.dueDate)) {
        notifyDeadlineLocked();
        onClearPreselectedTask?.();
        return;
      }
      setSelectedTaskForSubmission(preselectedTask.id);
      setTitle(`ส่งผลงาน: ${preselectedTask.title}`);
      setSubject(preselectedTask.subject);
      setDescription('');
      setLink('');
      setAttachedFileName('');
      setAttachedFileData('');
      setAttachedFileType('');
      setAttachedFileSize('');
      setActiveSubTab('tasks');
      setPadletSubmitTask(preselectedTask);
      onClearPreselectedTask?.();
    }
  }, [preselectedTask, onClearPreselectedTask, isTeacher]);

  const handleStudentFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        console.warn('Student file upload processing notice:', err);
      }
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const matchedTask =
      padletSubmitTask ||
      assignmentTasks.find((t) => t.id === selectedTaskForSubmission) ||
      assignmentTasks.find((t) => isClassMatching(currentUser.classRoom, t.targetClass));

    if (!isTeacher && matchedTask && isAssignmentExpired(matchedTask.dueDate)) {
      notifyDeadlineLocked();
      setPadletSubmitTask(null);
      return;
    }

    const newHw: Homework = {
      id: 'hw-' + Date.now(),
      taskId: padletSubmitTask?.id || selectedTaskForSubmission || matchedTask?.id || undefined,
      teacherId: matchedTask?.teacherId,
      title: title.trim(),
      subject: subject.trim() || matchedTask?.subject || 'วิทยาศาสตร์และเทคโนโลยี',
      description: description.trim() || 'ส่งการบ้านเรียบร้อยครับ/ค่ะ',
      link: link.trim(),
      attachedFileName: attachedFileName || (link ? 'ผลงาน_ลิงก์แนบ.url' : undefined),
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
      maxScore: matchedTask?.maxScore || 10,
      earnedStars: matchedTask?.rewardStars || 50,
    };

    onSubmitHomework(newHw);
    onAwardStars(matchedTask?.rewardStars || 50, `ส่งชิ้นงาน: ${title} (+${matchedTask?.rewardStars || 50} ดาว)`);
    triggerFestiveConfetti();

    // Reset Form & Close Padlet Modal
    setTitle('');
    setDescription('');
    setLink('');
    setAttachedFileName('');
    setAttachedFileData('');
    setAttachedFileType('');
    setAttachedFileSize('');
    setSelectedTaskForSubmission('');
    setPadletSubmitTask(null);
    setCopyToast('ส่งงานขึ้นบอร์ด Padlet เรียบร้อยแล้ว');
    setTimeout(() => setCopyToast(null), 3000);
  };

  // --------------------------------------------------------------------------
  // Handlers for Teacher Score Entry (Direct Inline Input & Modal)
  // --------------------------------------------------------------------------
  const handleInlineScoreChange = (hwId: string, value: string) => {
    setInlineScores((prev) => ({
      ...prev,
      [hwId]: value,
    }));
  };

  const handleSaveInlineScore = (hw: Homework) => {
    const rawVal = inlineScores[hw.id];
    const scoreNum = rawVal !== undefined && rawVal !== '' ? Number(rawVal) : (hw.teacherScore ?? 10);
    const max = hw.maxScore || 10;
    const finalScore = Math.min(Math.max(0, scoreNum), max);

    const updated: Homework = {
      ...hw,
      teacherScore: finalScore,
      status: 'reviewed',
      teacherComment: hw.teacherComment || 'ครูตรวจและบันทึกคะแนนเรียบร้อยแล้ว ยอดเยี่ยมมาก!',
      updatedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
    };

    onUpdateHomework(updated);
    setSavedFeedbackId(hw.id);
    setTimeout(() => setSavedFeedbackId(null), 2500);
    triggerStarBurst();
  };

  const openDetailModal = (hw: Homework) => {
    setSelectedHomework(hw);
    setIsEditingModal(false);
    setEditTitle(hw.title);
    setEditDescription(hw.description);
    setEditLink(hw.link);
    setEditAttachedFile(hw.attachedFileName || '');
    setTeacherScoreInput(hw.teacherScore ?? (hw.maxScore || 10));
    setTeacherCommentInput(hw.teacherComment || 'ทำงานได้เรียบร้อย ถูกต้องตามหลักการและตัวชี้วัดยอดเยี่ยมมาก!');
    setTeacherStatusInput(hw.status === 'needs_fix' ? 'needs_fix' : 'reviewed');
    setBonusStarsInput(10);
  };

  const handleTeacherGradeHomework = () => {
    if (!selectedHomework) return;

    const updated: Homework = {
      ...selectedHomework,
      status: teacherStatusInput,
      teacherScore: Number(teacherScoreInput),
      teacherComment: teacherCommentInput.trim(),
      earnedStars: selectedHomework.earnedStars + (teacherStatusInput === 'reviewed' ? bonusStarsInput : 0),
      updatedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
    };

    onUpdateHomework(updated);
    setSelectedHomework(updated);
    triggerFestiveConfetti();
  };

  const handleSaveEditedHomework = () => {
    if (!selectedHomework || !editTitle.trim()) return;

    const updated: Homework = {
      ...selectedHomework,
      title: editTitle.trim(),
      description: editDescription.trim(),
      link: editLink.trim(),
      attachedFileName: editAttachedFile,
      updatedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
    };

    onUpdateHomework(updated);
    setSelectedHomework(updated);
    setIsEditingModal(false);
  };

  // --- Student Edit Submitted Homework Handlers ---
  const handleOpenEditSubmission = (hw: Homework) => {
    const parentTask = hw.taskId ? assignmentTasks.find((t) => t.id === hw.taskId) : undefined;
    if (!isTeacher && parentTask && isAssignmentExpired(parentTask.dueDate)) {
      notifyDeadlineLocked();
      return;
    }
    setEditingHomeworkTarget(hw);
    setEditTitle(hw.title);
    setEditSubject(hw.subject);
    setEditDescription(hw.description);
    setEditLink(hw.link || '');
    setEditAttachedFile(hw.attachedFileName || '');
    setEditAttachedData(hw.attachedFileData || '');
    setEditAttachedType(hw.attachedFileType || (hw.attachedFileName ? detectFileType(hw.attachedFileName) : ''));
    setEditAttachedSize(hw.attachedFileSize || '');
  };

  const handleEditSubmissionFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const type = detectFileType(file.name, file.type);
      const size = formatBytes(file.size);
      setEditAttachedFile(file.name);
      setEditAttachedType(type);
      setEditAttachedSize(size);

      try {
        if (file.type.startsWith('image/')) {
          const compressed = await compressImageFile(file);
          setEditAttachedData(compressed);
        } else {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setEditAttachedData(reader.result);
            }
          };
          reader.readAsDataURL(file);
        }
      } catch (err) {
        console.warn('Edit file upload notice:', err);
      }
    }
  };

  const handleSaveStudentEditedSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHomeworkTarget || !editTitle.trim()) return;

    const parentTask = editingHomeworkTarget.taskId
      ? assignmentTasks.find((t) => t.id === editingHomeworkTarget.taskId)
      : undefined;
    if (!isTeacher && parentTask && isAssignmentExpired(parentTask.dueDate)) {
      notifyDeadlineLocked();
      setEditingHomeworkTarget(null);
      return;
    }

    // If teacher had marked it as 'needs_fix', revert to 'pending' upon student re-submission
    const nextStatus = editingHomeworkTarget.status === 'needs_fix' ? 'pending' : editingHomeworkTarget.status;

    const updated: Homework = {
      ...editingHomeworkTarget,
      title: editTitle.trim(),
      subject: editSubject.trim() || editingHomeworkTarget.subject,
      description: editDescription.trim(),
      link: editLink.trim(),
      attachedFileName: editAttachedFile || (editLink.trim() ? 'ผลงาน_ลิงก์แนบ.url' : undefined),
      attachedFileData: editAttachedData || undefined,
      attachedFileType: editAttachedType || (editAttachedFile ? detectFileType(editAttachedFile) : undefined),
      attachedFileSize: editAttachedSize || undefined,
      status: nextStatus,
      updatedAt: new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
    };

    onUpdateHomework(updated);
    setEditingHomeworkTarget(null);
    triggerFestiveConfetti();
    setCopyToast('บันทึกการแก้ไขชิ้นงานเรียบร้อยแล้ว ข้อมูลได้รับการอัปเดตแล้ว');
    setTimeout(() => setCopyToast(null), 3500);
  };

  // Counts & Filter logic
  const pendingCount = homeworkList.filter((h) => h.status === 'pending').length;
  const reviewedCount = homeworkList.filter((h) => h.status === 'reviewed').length;
  const needsFixCount = homeworkList.filter((h) => h.status === 'needs_fix').length;

  const availableClasses = Array.from(
    new Set([
      ...homeworkList.map((h) => h.studentClass),
      ...studentRecords.map((s) => s.classRoom),
    ].filter(Boolean))
  ).sort();

  const filteredHomeworkList = homeworkList.filter((item) => {
    const matchSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.studentClass.toLowerCase().includes(searchQuery.toLowerCase());

    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchClass = classFilter === 'all' || item.studentClass === classFilter || item.studentClass.includes(classFilter);
    const matchTask = taskFilter === 'all' || item.taskId === taskFilter;

    return matchSearch && matchStatus && matchClass && (isTeacher ? true : item.studentId === currentUser.id);
  });

  const mySubmissions = homeworkList.filter((h) => h.studentId === currentUser.id);

  return (
    <div className="space-y-6">
      {/* Top Banner (Teacher Only - removed for student accounts per request) */}
      {isTeacher && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center shrink-0">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                    จัดการชิ้นงานที่มอบหมาย
                  </h2>
                  <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                    ครูผู้สอน
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-500 mt-1">
                  มอบหมายภาระงาน ใบงาน หรือโครงงาน ตรวจสอบการส่งงาน และบันทึกผลการประเมินนักเรียน
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenCreateTaskModal}
                className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มชิ้นงานใหม่</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Navigation: Teachers see both tabs; Students see ONLY "ชิ้นงานที่ได้รับมอบหมาย" */}
      {isTeacher ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveSubTab('tasks')}
            className={`px-4 py-2 rounded-xl font-semibold text-xs md:text-sm flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap ${
              activeSubTab === 'tasks'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>รายการชิ้นงานที่มอบหมาย</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-md font-bold tabular-nums ${
                activeSubTab === 'tasks' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {visibleTasks.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('submissions')}
            className={`px-4 py-2 rounded-xl font-semibold text-xs md:text-sm flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap ${
              activeSubTab === 'submissions'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>ตรวจการบ้าน & ประเมินผล</span>
            {pendingCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-md font-bold tabular-nums">
                {pendingCount} รอตรวจ
              </span>
            )}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                ชิ้นงานที่ได้รับมอบหมาย
              </h2>
              <p className="text-xs text-slate-500">
                บอร์ดส่งงานแบบ Padlet · ส่งงานภายใต้หัวข้อที่ครูมอบหมายเพื่อเรียงแสดงต่อกันเป็นแนวตรง
              </p>
            </div>
          </div>
          <div className="text-xs font-medium text-slate-600 tabular-nums">
            ทั้งหมด {visibleTasks.length} หัวข้อ · ส่งแล้ว {mySubmissions.length} ชิ้นงาน
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 1A: TEACHER ASSIGNMENT TASKS GRID */}
      {/* ========================================================================= */}
      {isTeacher && activeSubTab === 'tasks' && (
        <div className="space-y-4">
          {visibleTasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                ยังไม่มีชิ้นงานที่โพสต์มอบหมาย
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                กดปุ่มด้านบนเพื่อเริ่มโพสต์งานชิ้นแรก
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleTasks.map((task) => {
                const submissionsForTask = homeworkList.filter((h) => h.taskId === task.id);

                return (
                  <div
                    key={task.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between hover:border-slate-300 hover:shadow-md transition-all relative"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-red-700">{task.subject}</span>
                        <span className="tabular-nums">{task.targetClass} · เต็ม {task.maxScore} คะแนน</span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {task.title}
                      </h3>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {task.description}
                      </p>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" /> กำหนดส่ง:
                          </span>
                          <span className={`font-semibold tabular-nums ${isAssignmentExpired(task.dueDate) ? 'text-rose-700' : 'text-red-700'}`}>
                            {formatThaiDateDisplay(task.dueDate)}
                          </span>
                        </div>

                        {isAssignmentExpired(task.dueDate) && (
                          <div className="flex items-center justify-between gap-2 text-[11px] text-rose-700 font-semibold pt-1 border-t border-slate-200">
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3 shrink-0" />
                              <span>หมดเวลาส่งงานแล้ว (ปิดรับส่ง)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenEditTaskModal(task)}
                              className="text-red-700 hover:underline cursor-pointer whitespace-nowrap"
                            >
                              แก้ไขวันเวลา
                            </button>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <Award className="w-3.5 h-3.5 text-amber-500" /> คะแนนเต็ม:
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums">{task.maxScore} คะแนน</span>
                        </div>
                      </div>

                      {(task.attachmentLink || task.attachmentData || task.attachmentName) && (() => {
                        const platform = detectPlatform(task.attachmentLink, task.attachmentName);
                        const normalizedLink = task.attachmentLink ? normalizeExternalUrl(task.attachmentLink) : '';
                        return (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200 pb-1.5">
                              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                                <Paperclip className="w-3.5 h-3.5 text-red-700" />
                                <span>สื่อการสอน/ลิงก์เนื้อหาที่ครูแนบ:</span>
                              </span>
                              <span className="text-[11px] font-medium text-slate-500">{platform.name}</span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700">
                              <span className="truncate flex items-center gap-1.5" title={task.attachmentName || 'สื่อการสอนจากคุณครู'}>
                                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{task.attachmentName || 'ลิงก์สื่อการสอน/ใบงาน'}</span>
                              </span>
                              {task.attachmentSize && (
                                <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                                  ({task.attachmentSize})
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {normalizedLink && (
                                <>
                                  <a
                                    href={normalizedLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 min-w-[120px] px-2.5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                    <span>เปิดดูเนื้อหา</span>
                                  </a>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenLinkViewer(
                                        task.attachmentLink,
                                        task.title,
                                        task.attachmentName,
                                        task.attachmentData,
                                        task.attachmentType
                                      )
                                    }
                                    className="px-2.5 py-2 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-300 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                                    <span>ดูในแอป</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyLink(normalizedLink)}
                                    className="p-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-300 cursor-pointer transition-colors"
                                    title="คัดลอกลิงก์"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}

                              {task.attachmentData && (
                                <a
                                  href={task.attachmentData}
                                  download={task.attachmentName || 'ใบงานที่ครูมอบหมาย'}
                                  className="flex-1 min-w-[120px] px-2.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                                >
                                  <Download className="w-3.5 h-3.5 shrink-0" />
                                  <span>ดาวน์โหลดไฟล์</span>
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRosterModalTask(task);
                          setRosterSubTab('submitted');
                          setRosterSearch('');
                        }}
                        className="px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        title="คลิกเพื่อดูรายชื่อนักเรียนที่ส่งงานและเข้าไปดูผลงาน"
                      >
                        <Eye className="w-4 h-4" />
                        <span className="tabular-nums">ดูชิ้นงาน ({submissionsForTask.length} คนส่ง)</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditTaskModal(task)}
                          className="p-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-300 cursor-pointer transition-colors"
                          title="แก้ไขชิ้นงาน"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-2 bg-white hover:bg-red-50 text-red-700 rounded-xl border border-red-200 cursor-pointer transition-colors"
                          title="ลบชิ้นงาน"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 1B: STUDENT PADLET SHELF BOARD (เรียงส่งงานเป็นคอลัมน์แนวตรงต่อหัวข้อ) */}
      {/* ========================================================================= */}
      {!isTeacher && (
        <div className="space-y-4">
          {visibleTasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                ยังไม่มีชิ้นงานที่มอบหมายสำหรับชั้นเรียน {currentUser.classRoom || ''}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                เมื่อครูสร้างหัวข้อและมอบหมายงาน คอลัมน์สำหรับส่งงานแบบ Padlet จะปรากฏที่นี่โดยอัตโนมัติ
              </p>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row gap-5 md:overflow-x-auto pb-4 items-stretch md:items-start">
              {visibleTasks.map((task) => {
                const taskSubmissions = homeworkList.filter((h) => h.taskId === task.id);
                const myTaskSubmissionCount = taskSubmissions.filter((h) => h.studentId === currentUser.id).length;
                const isTaskExpired = isAssignmentExpired(task.dueDate);

                return (
                  <section
                    key={task.id}
                    className="w-full md:w-[370px] lg:w-[390px] shrink-0 bg-slate-100/80 rounded-2xl border border-slate-200 p-4 flex flex-col gap-3.5"
                  >
                    {/* Column Header: Teacher Assigned Topic */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-red-700">{task.subject}</span>
                        <span className="tabular-nums">{task.targetClass}</span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                            {task.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-500 pt-1 border-t border-slate-100 tabular-nums">
                        <span className={`font-semibold ${isTaskExpired ? 'text-rose-700' : 'text-red-700'}`}>
                          กำหนดส่ง: {formatThaiDateDisplay(task.dueDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>เต็ม {task.maxScore} คะแนน</span>
                        <span aria-hidden="true">·</span>
                        <span>ส่งแล้ว {taskSubmissions.length} งาน</span>
                      </div>

                      {/* Teacher Attachment Links/Files if present */}
                      {(task.attachmentLink || task.attachmentData || task.attachmentName) && (() => {
                        const normalizedLink = task.attachmentLink ? normalizeExternalUrl(task.attachmentLink) : '';
                        return (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {normalizedLink && (
                              <>
                                <a
                                  href={normalizedLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-[11px] rounded-lg border border-slate-200 inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                >
                                  <ExternalLink className="w-3 h-3 text-red-700 shrink-0" />
                                  <span>เปิดใบงาน/สื่อ</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenLinkViewer(
                                      task.attachmentLink,
                                      task.title,
                                      task.attachmentName,
                                      task.attachmentData,
                                      task.attachmentType
                                    )
                                  }
                                  className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] rounded-lg border border-slate-200 inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                >
                                  <Eye className="w-3 h-3 shrink-0" />
                                  <span>ดูในแอป</span>
                                </button>
                              </>
                            )}
                            {task.attachmentData && (
                              <a
                                href={task.attachmentData}
                                download={task.attachmentName || 'ใบงาน'}
                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] rounded-lg border border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                              >
                                <Download className="w-3 h-3 shrink-0" />
                                <span>ดาวน์โหลดไฟล์</span>
                              </a>
                            )}
                          </div>
                        );
                      })()}

                      {/* Padlet Column Primary Action or Locked Deadline Notice */}
                      {isTaskExpired ? (
                        <div className="space-y-2">
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 font-semibold flex items-start gap-2 leading-relaxed">
                            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              หมดเวลาส่งงานแล้ว ไม่สามารถส่งหรือแก้ไขได้ นอกจากคุณครูจะแก้ไขวันเวลาส่งใหม่
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled
                            className="w-full py-2.5 px-4 bg-slate-200 text-slate-500 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-not-allowed whitespace-nowrap"
                          >
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>ปิดรับส่งงานแล้ว</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSelectTaskToSubmit(task)}
                          className="w-full py-2.5 px-4 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4 shrink-0" />
                          <span>
                            {myTaskSubmissionCount > 0 ? 'ส่งงานเพิ่มเติมในหัวข้อนี้' : 'ส่งงานในหัวข้อนี้'}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Straight Vertical Column Stack of Submitted Works */}
                    <div className="flex flex-col gap-3">
                      {taskSubmissions.length === 0 ? (
                        <div className="bg-white/75 rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                          {isTaskExpired
                            ? 'หมดเวลาส่งงานสำหรับหัวข้อนี้แล้ว'
                            : 'ยังไม่มีผลงานในหัวข้อนี้ กดปุ่ม "ส่งงานในหัวข้อนี้" ด้านบนเพื่อเริ่มส่งงาน'}
                        </div>
                      ) : (
                        taskSubmissions.map((hw) => {
                          const isMyWork = hw.studentId === currentUser.id;
                          const isImage =
                            (hw.attachedFileType === 'image' ||
                              Boolean(hw.attachedFileName?.match(/\.(jpg|jpeg|png|webp)$/i))) &&
                            Boolean(hw.attachedFileData);

                          return (
                            <article
                              key={hw.id}
                              className={`bg-white rounded-xl border p-4 shadow-2xs space-y-2.5 transition-colors ${
                                isMyWork ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
                              }`}
                            >
                              {/* Post Author Header */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <AvatarDisplay avatar={hw.studentAvatar} className="w-8 h-8 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                                      <span className="truncate">{hw.studentName}</span>
                                      {isMyWork && (
                                        <span className="text-[10px] font-semibold text-red-700 shrink-0">
                                          · งานของฉัน
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate tabular-nums">
                                      {hw.studentClass}
                                      {hw.studentNo ? ` · เลขที่ ${hw.studentNo}` : ''}
                                      {` · ${hw.submittedAt}`}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Post Title & Description */}
                              <div>
                                <h4 className="text-sm font-bold text-slate-900 leading-snug break-words">
                                  {hw.title}
                                </h4>
                                {hw.description && (
                                  <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line break-words">
                                    {hw.description}
                                  </p>
                                )}
                              </div>

                              {/* Inline Image Preview (Padlet visual card feel) */}
                              {isImage && hw.attachedFileData && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenLinkViewer(
                                      undefined,
                                      hw.title,
                                      hw.attachedFileName,
                                      hw.attachedFileData,
                                      hw.attachedFileType
                                    )
                                  }
                                  className="block w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-50 cursor-pointer"
                                  title="คลิกเพื่อดูภาพขนาดเต็ม"
                                >
                                  <img
                                    src={hw.attachedFileData}
                                    alt={hw.title}
                                    className="w-full max-h-48 object-cover"
                                  />
                                </button>
                              )}

                              {/* Attached Link or File Row */}
                              {(hw.link || hw.attachedFileName) && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                                  {hw.link && (
                                    <>
                                      <a
                                        href={normalizeExternalUrl(hw.link)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-red-700 font-semibold rounded-lg border border-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                                      >
                                        <ExternalLink className="w-3 h-3 shrink-0" />
                                        <span>เปิดลิงก์งาน</span>
                                      </a>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenLinkViewer(hw.link, hw.title, hw.attachedFileName)}
                                        className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg border border-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                      >
                                        <Eye className="w-3 h-3 shrink-0" />
                                        <span>ดูตัวอย่าง</span>
                                      </button>
                                    </>
                                  )}
                                  {hw.attachedFileName && !isImage && (
                                    hw.attachedFileData ? (
                                      <a
                                        href={hw.attachedFileData}
                                        download={hw.attachedFileName}
                                        className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold rounded-lg border border-slate-200 inline-flex items-center gap-1 max-w-full"
                                      >
                                        <Download className="w-3 h-3 shrink-0 text-slate-500" />
                                        <span className="truncate max-w-[180px]">{hw.attachedFileName}</span>
                                      </a>
                                    ) : (
                                      <span className="px-2.5 py-1 bg-slate-50 text-slate-600 rounded-lg border border-slate-200 inline-flex items-center gap-1 max-w-full">
                                        <FileText className="w-3 h-3 shrink-0 text-slate-400" />
                                        <span className="truncate max-w-[180px]">{hw.attachedFileName}</span>
                                      </span>
                                    )
                                  )}
                                </div>
                              )}

                              {/* Teacher Comment (visible to the owner) */}
                              {isMyWork && hw.teacherComment && (
                                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                                  <span className="font-semibold">ความเห็นครู: </span>
                                  <span>&ldquo;{hw.teacherComment}&rdquo;</span>
                                </div>
                              )}

                              {/* Footer: Review Status + Owner Actions */}
                              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                                <div className="font-semibold flex items-center gap-1 tabular-nums">
                                  {hw.status === 'reviewed' ? (
                                    <span className="text-emerald-700 inline-flex items-center gap-1">
                                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>
                                        ตรวจแล้ว
                                        {isMyWork && hw.teacherScore !== undefined
                                          ? ` (${hw.teacherScore}/${hw.maxScore || task.maxScore})`
                                          : ''}
                                      </span>
                                    </span>
                                  ) : hw.status === 'needs_fix' ? (
                                    <span className="text-amber-700 inline-flex items-center gap-1">
                                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>รอแก้ไข</span>
                                    </span>
                                  ) : (
                                    <span className="text-slate-500 inline-flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5 shrink-0" />
                                      <span>รอครูตรวจ</span>
                                    </span>
                                  )}
                                </div>

                                {isMyWork && (
                                  isTaskExpired ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                                      <Lock className="w-3 h-3" />
                                      <span>ปิดรับการแก้ไข</span>
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditSubmission(hw)}
                                        className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-lg border border-slate-300 inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                        <span>แก้ไข</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteTarget({
                                            id: hw.id,
                                            title: hw.title,
                                            type: 'homework',
                                          })
                                        }
                                        className="p-1 bg-white hover:bg-red-50 text-red-700 rounded-lg border border-red-200 cursor-pointer transition-colors"
                                        title="ลบผลงานนี้"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )
                                )}
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: TEACHER SUBMISSIONS BOARD WITH DIRECT SCORE INPUT FIELDS */}
      {/* ========================================================================= */}
      {isTeacher && activeSubTab === 'submissions' && (
        <div className="space-y-4">
          {/* Teacher Metric Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div
              onClick={() => setStatusFilter('all')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                statusFilter === 'all'
                  ? 'bg-red-50 border-red-300 shadow-sm ring-1 ring-red-200'
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div className="text-xs font-semibold text-slate-600">ผลงานทั้งหมด</div>
              <div className="text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">{homeworkList.length} งาน</div>
            </div>

            <div
              onClick={() => setStatusFilter('pending')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                statusFilter === 'pending'
                  ? 'bg-sky-50 border-sky-300 shadow-sm ring-1 ring-sky-200'
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div className="text-xs font-semibold text-sky-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> รอการตรวจ
              </div>
              <div className="text-2xl font-bold text-sky-900 mt-0.5 tabular-nums">{pendingCount} งาน</div>
            </div>

            <div
              onClick={() => setStatusFilter('reviewed')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                statusFilter === 'reviewed'
                  ? 'bg-emerald-50 border-emerald-300 shadow-sm ring-1 ring-emerald-200'
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" /> ตรวจเรียบร้อย
              </div>
              <div className="text-2xl font-bold text-emerald-900 mt-0.5 tabular-nums">{reviewedCount} งาน</div>
            </div>

            <div
              onClick={() => setStatusFilter('needs_fix')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                statusFilter === 'needs_fix'
                  ? 'bg-amber-50 border-amber-300 shadow-sm ring-1 ring-amber-200'
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> ส่งกลับแก้ไข
              </div>
              <div className="text-2xl font-bold text-amber-900 mt-0.5 tabular-nums">{needsFixCount} งาน</div>
            </div>
          </div>

          {/* Filter Bar for Teacher */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่องาน หรือชื่อนักเรียน..."
                className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:border-red-600 focus:outline-none text-xs font-medium text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full md:w-auto md:min-w-[460px]">
              {/* Task filter */}
              <ModernSelect
                size="sm"
                value={taskFilter}
                onChange={setTaskFilter}
                searchable={assignmentTasks.length > 5}
                placeholder="ทุกชิ้นงานที่มอบหมาย"
                options={[
                  { value: 'all', label: 'ทุกชิ้นงานที่มอบหมาย' },
                  ...assignmentTasks.map((t) => ({
                    value: t.id,
                    label: t.title,
                    description: t.subject,
                  })),
                ]}
                ariaLabel="กรองตามชิ้นงานที่มอบหมาย"
              />

              {/* Class Filter */}
              <ModernSelect
                size="sm"
                value={classFilter}
                onChange={setClassFilter}
                searchable={availableClasses.length > 6}
                placeholder="ทุกห้องเรียน"
                options={[
                  { value: 'all', label: 'ทุกห้องเรียน' },
                  ...availableClasses.map((cls) => ({
                    value: cls,
                    label: cls,
                  })),
                ]}
                ariaLabel="กรองตามห้องเรียน"
              />

              {/* Status Filter */}
              <ModernSelect
                size="sm"
                value={statusFilter}
                onChange={(val) => setStatusFilter(val as 'all' | 'pending' | 'reviewed')}
                searchable={false}
                options={[
                  { value: 'all', label: 'สถานะ: ทั้งหมด' },
                  { value: 'pending', label: 'รอตรวจ' },
                  { value: 'reviewed', label: 'ตรวจแล้ว' },
                ]}
                ariaLabel="กรองตามสถานะการตรวจ"
              />
            </div>
          </div>

          {/* Teacher Submissions List with Inline Editable Score Input Fields */}
          {filteredHomeworkList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">ไม่พบรายการผลงานตามเงื่อนไขที่เลือก</h4>
              <p className="text-xs text-slate-500 mt-1">ลองเปลี่ยนคำค้นหาหรือรีเซ็ตตัวกรองสถานะ</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredHomeworkList.map((hw) => {
                const currentScoreVal =
                  inlineScores[hw.id] !== undefined
                    ? inlineScores[hw.id]
                    : hw.teacherScore !== undefined
                    ? hw.teacherScore
                    : '';
                const max = hw.maxScore || 10;
                const isSaved = savedFeedbackId === hw.id;

                return (
                  <div
                    key={hw.id}
                    className="bg-white hover:border-slate-300 rounded-2xl border border-slate-200 p-5 shadow-sm transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                  >
                    {/* Left: Info */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-red-50 text-red-800 border border-red-200">
                          {hw.subject}
                        </span>

                        {hw.status === 'reviewed' ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1 tabular-nums">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            ตรวจแล้ว: ได้ {hw.teacherScore ?? 10}/{max} คะแนน
                          </span>
                        ) : hw.status === 'needs_fix' ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> รอให้นักเรียนแก้ไข
                          </span>
                        ) : (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-sky-600" /> รอคุณครูตรวจ
                          </span>
                        )}

                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                          ส่งเมื่อ: {hw.submittedAt}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-slate-900">
                        {hw.title}
                      </h4>

                      <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
                        {hw.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                        <div className="bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200 flex items-center gap-2">
                          <AvatarDisplay avatar={hw.studentAvatar} className="w-6 h-6" />
                          <span>{hw.studentName} ({hw.studentClass})</span>
                        </div>

                        {hw.link && (
                          <a
                            href={hw.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-red-700 hover:underline flex items-center gap-1 bg-red-50 px-2.5 py-1 rounded-xl border border-red-200 font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> เปิดดูผลงาน/ลิงก์
                          </a>
                        )}

                        {hw.attachedFileName && (
                          hw.attachedFileData ? (
                            <a
                              href={hw.attachedFileData}
                              download={hw.attachedFileName}
                              className="text-slate-800 hover:text-slate-950 flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200 font-semibold transition-colors cursor-pointer"
                              title="คลิกเพื่อดาวน์โหลดไฟล์แนบ"
                            >
                              {hw.attachedFileType === 'image' || hw.attachedFileName.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                                <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                              ) : hw.attachedFileType === 'pdf' || hw.attachedFileName.toLowerCase().endsWith('.pdf') ? (
                                <FileText className="w-3.5 h-3.5 text-red-600" />
                              ) : (
                                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                              )}
                              <span className="truncate max-w-[140px]">{hw.attachedFileName}</span>
                              <Download className="w-3 h-3 text-slate-500" />
                            </a>
                          ) : (
                            <span className="text-slate-600 flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
                              <FileText className="w-3.5 h-3.5" /> {hw.attachedFileName}
                            </span>
                          )
                        )}
                      </div>

                      {/* Attached Image Thumbnail on Card */}
                      {(hw.attachedFileType === 'image' || hw.attachedFileName?.match(/\.(jpg|jpeg|png|webp)$/i)) && hw.attachedFileData && (
                        <div className="pt-1">
                          <img
                            src={hw.attachedFileData}
                            alt="ภาพตัวอย่าง"
                            className="max-h-24 w-auto rounded-lg border border-slate-200 object-contain bg-white"
                          />
                        </div>
                      )}

                      {/* Teacher Comment */}
                      {hw.teacherComment && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
                          <span className="font-semibold">คำติชมของครู:</span> "{hw.teacherComment}"
                        </div>
                      )}
                    </div>

                    {/* Right: Direct Editable Score Input Field & Actions */}
                    <div className="flex flex-col sm:flex-row lg:flex-col items-end sm:items-center lg:items-end gap-3 shrink-0 w-full lg:w-auto bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                      <div className="w-full">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1.5 tabular-nums">
                          กรอกคะแนน (คะแนนเต็ม {max}):
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            max={max}
                            step="0.5"
                            value={currentScoreVal}
                            onChange={(e) => handleInlineScoreChange(hw.id, e.target.value)}
                            placeholder={`0-${max}`}
                            className="w-20 px-2 py-1.5 bg-white border border-slate-300 rounded-xl text-center font-bold text-sm text-slate-900 focus:border-red-600 focus:outline-none tabular-nums"
                          />
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">/ {max}</span>
                          <button
                            type="button"
                            onClick={() => handleSaveInlineScore(hw)}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl cursor-pointer flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>บันทึก</span>
                          </button>
                        </div>
                        {isSaved && (
                          <span className="text-[11px] font-semibold text-emerald-700 mt-1 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> บันทึกคะแนนสำเร็จ
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => openDetailModal(hw)}
                          className="flex-1 px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <Eye className="w-4 h-4" />
                          <span>ตรวจละเอียด</span>
                        </button>
                        {isTeacher && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                id: hw.id,
                                title: `${hw.title} (${hw.studentName})`,
                                type: 'homework',
                              })
                            }
                            className="p-2 bg-white hover:bg-red-50 text-red-700 rounded-xl border border-red-200 cursor-pointer transition-colors shrink-0"
                            title="ลบผลงานนี้"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: STUDENT PADLET SUBMISSION MODAL (เปิดเมื่อกด + ส่งงานในหัวข้อนี้) */}
      {/* ========================================================================= */}
      {!isTeacher && padletSubmitTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-lg w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-red-700 tabular-nums">
                  {padletSubmitTask.subject} · กำหนดส่ง {formatThaiDateDisplay(padletSubmitTask.dueDate)}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 break-words">
                  ส่งงาน: {padletSubmitTask.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPadletSubmitTask(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-600 cursor-pointer shrink-0 transition-colors"
                title="ปิดหน้าต่าง"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {padletSubmitTask.description && (
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 text-xs text-slate-700 whitespace-pre-line">
                {padletSubmitTask.description}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  หัวข้อ / ชื่องานที่ส่ง <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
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
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="สรุปสาระสำคัญหรือคำอธิบายถึงคุณครูและเพื่อนร่วมชั้น..."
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
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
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
                      onChange={handleStudentFileUpload}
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
                  onClick={() => setPadletSubmitTask(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer transition-colors whitespace-nowrap"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>ส่งงานขึ้นบอร์ด</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: TEACHER POST / EDIT ASSIGNMENT TASK */}
      {/* ========================================================================= */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl w-full shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {editingTaskId ? 'แก้ไขชิ้นงานที่มอบหมาย' : 'มอบหมายชิ้นงานใหม่ให้นักเรียน'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignmentTask} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  หัวข้อ / ชื่อภาระงาน <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="เช่น ใบงานที่ 3: การประยุกต์ใช้กฎการอนุรักษ์พลังงาน..."
                  className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                />
              </div>

              {/* Subject & Target Class */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">วิชา / กลุ่มสาระ</label>
                  <input
                    type="text"
                    value={taskSubject}
                    onChange={(e) => setTaskSubject(e.target.value)}
                    className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                  />
                </div>

                <div className="sm:col-span-7">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      ห้องเรียนเป้าหมาย
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">
                      เลือกจากรายการหรือพิมพ์ระบุเองได้
                    </span>
                  </div>
                  <ModernSelect
                    value={taskTargetClass}
                    onChange={setTaskTargetClass}
                    allowCustom
                    searchable
                    placeholder="เลือกห้องเรียนเป้าหมาย..."
                    customPlaceholder="ค้นหาหรือพิมพ์ชื่อห้อง เช่น ม.2/1..."
                    options={Array.from(
                      new Set([
                        'ทุกห้อง',
                        'ห้อง 1',
                        'ห้อง 2',
                        'ห้อง 3',
                        'ห้อง 4',
                        'ห้อง 5',
                        'ห้อง 6',
                        'ห้อง 7',
                        'ห้อง 8',
                        ...availableClasses.filter((c) => c !== 'ทุกห้อง'),
                      ])
                    ).map((roomOpt) => ({
                      value: roomOpt,
                      label: roomOpt,
                    }))}
                    ariaLabel="เลือกห้องเรียนเป้าหมาย"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  คำสั่ง / คำชี้แจงและเกณฑ์การประเมิน
                </label>
                <textarea
                  rows={3}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="ระบุสิ่งที่ให้นักเรียนทำ รูปแบบการส่ง และเกณฑ์การให้คะแนน..."
                  className="w-full bg-slate-50 p-3 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-normal text-slate-800"
                />
              </div>

              {/* Max Score, Due Date & Scroll-Wheel Time */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      วันกำหนดส่ง (ปฏิทิน)
                    </label>
                    <ModernDatePicker
                      value={toIsoInputDate(taskDueDate)}
                      onChange={(isoDate) =>
                        setTaskDueDate(
                          combineDateAndTime(isoDate, extractInputTime(taskDueDate, '23:59'))
                        )
                      }
                      ariaLabel="เลือกวันกำหนดส่ง"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      เวลาสิ้นสุด (หมุนเลือก)
                    </label>
                    <ModernTimePicker
                      value={extractInputTime(taskDueDate, '23:59')}
                      onChange={(timeStr) =>
                        setTaskDueDate(combineDateAndTime(toIsoInputDate(taskDueDate), timeStr))
                      }
                      ariaLabel="เลือกเวลาสิ้นสุด"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      คะแนนเต็ม
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={taskMaxScore}
                      onChange={(e) => setTaskMaxScore(Number(e.target.value))}
                      className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-semibold text-center tabular-nums text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="text-slate-500 font-medium">กำหนดปิดรับส่งงานอัตโนมัติ</span>
                  <span className="text-red-700 font-bold tabular-nums">
                    {formatThaiDateDisplay(taskDueDate)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ภาคเรียน (เทอม) สำหรับปฏิทินการสอน
                  </label>
                  <ModernSelect
                    value={taskAcademicTerm}
                    onChange={setTaskAcademicTerm}
                    allowCustom
                    searchable
                    placeholder="เลือกภาคเรียน..."
                    customPlaceholder="ค้นหาหรือพิมพ์ภาคเรียน เช่น เทอม 1/2569..."
                    options={getDefaultAcademicTerms().map((term) => ({
                      value: term,
                      label: term,
                    }))}
                    ariaLabel="เลือกภาคเรียน"
                  />
                </div>
              </div>

              {/* Attachments (PDF, JPG, PNG, DOCX) & Link */}
              <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    แนบเอกสารใบงาน หรือวางลิงก์สื่อการสอน
                  </label>
                  {taskAttachmentName && (
                    <button
                      type="button"
                      onClick={() => {
                        setTaskAttachmentName('');
                        setTaskAttachmentData('');
                        setTaskAttachmentType('');
                        setTaskAttachmentSize('');
                      }}
                      className="text-[11px] font-semibold text-red-700 hover:text-red-800 flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" /> ล้างไฟล์
                    </button>
                  )}
                </div>

                {/* Symmetrical 2-Column Grid: Upload File (50%) & Paste Link (50%) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* File Upload Button */}
                  <label className="w-full min-h-[48px] h-12 bg-white hover:bg-slate-100 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-red-600 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                    <Paperclip className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="truncate max-w-[200px]">
                      {taskAttachmentName
                        ? `${taskAttachmentName} ${taskAttachmentSize ? `(${taskAttachmentSize})` : ''}`
                        : 'เลือกไฟล์แนบ (PDF / JPG / DOCX)...'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.doc,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleTeacherTaskFileUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Paste Link Input */}
                  <div className="relative w-full min-h-[48px] h-12">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                      <LinkIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="url"
                      value={taskAttachmentLink}
                      onChange={(e) => setTaskAttachmentLink(e.target.value)}
                      placeholder="หรือวางลิงก์ Google Drive, Canva..."
                      className="w-full h-full bg-white pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Preview for Teacher uploaded image */}
                {(taskAttachmentType === 'image' || taskAttachmentName.match(/\.(jpg|jpeg|png|webp)$/i)) && taskAttachmentData && (
                  <div className="max-h-32 rounded-lg overflow-hidden border border-slate-200 bg-white p-1 flex items-center justify-center">
                    <img src={taskAttachmentData} alt="ตัวอย่างสื่อการสอน" className="max-h-28 w-auto object-contain rounded" />
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                {editingTaskId && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsTaskModalOpen(false);
                      setDeleteTarget({
                        id: editingTaskId,
                        title: taskTitle,
                        type: 'task',
                      });
                    }}
                    className="mr-auto px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs rounded-xl border border-red-200 cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบโพสต์ชิ้นงานนี้</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer transition-colors whitespace-nowrap"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingTaskId ? 'บันทึกการแก้ไข' : 'ประกาศมอบหมายงาน'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: TEACHER TASK SUBMISSIONS ROSTER & STUDENT WORKS VIEWER */}
      {/* ========================================================================= */}
      {rosterModalTask && (() => {
        const task = rosterModalTask;
        const taskSubmissions = homeworkList.filter((h) => h.taskId === task.id);
        const submittedStudentIds = new Set(taskSubmissions.map((h) => h.studentId));
        
        // Target students in class
        const targetStudents = studentRecords.filter((s) => {
          if (task.targetClass === 'ทุกห้อง' || !task.targetClass) return true;
          if (s.classRoom === task.targetClass) return true;
          const sNum = (s.classRoom || '').replace(/[^0-9]/g, '');
          const tNum = (task.targetClass || '').replace(/[^0-9]/g, '');
          if (sNum && tNum && sNum === tNum) return true;
          return false;
        });

        const unsubmittedList = targetStudents.filter((s) => !submittedStudentIds.has(s.id));

        // Filtered submissions
        const filteredSubmissions = taskSubmissions.filter((h) => {
          if (!rosterSearch.trim()) return true;
          const q = rosterSearch.toLowerCase();
          return (
            h.studentName.toLowerCase().includes(q) ||
            h.title.toLowerCase().includes(q) ||
            (h.studentClass && h.studentClass.toLowerCase().includes(q))
          );
        });

        // Filtered unsubmitted
        const filteredUnsubmitted = unsubmittedList.filter((s) => {
          if (!rosterSearch.trim()) return true;
          const q = rosterSearch.toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            s.studentNo.includes(q) ||
            (s.studentIdCode && s.studentIdCode.toLowerCase().includes(q))
          );
        });

        const reviewedCount = taskSubmissions.filter((h) => h.status === 'reviewed').length;
        const pendingCount = taskSubmissions.filter((h) => h.status === 'pending').length;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-4xl w-full shadow-xl space-y-4 max-h-[92vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-4 gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold px-2.5 py-0.5 rounded-md bg-red-50 text-red-800 border border-red-200">
                      {task.subject}
                    </span>
                    <span className="font-medium px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                      ห้อง {task.targetClass}
                    </span>
                    <span className="font-medium text-slate-500">
                      กำหนดส่ง: {formatThaiDateDisplay(task.dueDate)}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      คะแนนเต็ม {task.maxScore} คะแนน
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                    รายชื่อนักเรียนและผลงาน: {task.title}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {task.description}
                  </p>
                  {(task.attachmentLink || task.attachmentData || task.attachmentName) && (() => {
                    const p = detectPlatform(task.attachmentLink, task.attachmentName);
                    const nLink = task.attachmentLink ? normalizeExternalUrl(task.attachmentLink) : '';
                    return (
                      <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="flex items-center gap-1.5 text-slate-700">
                          <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                          <span>สื่อการสอนที่แนบ:</span>
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${p.badgeBg} ${p.textColor} ${p.borderColor}`}>
                          <FormalSymbolIcon symbol={p.icon} className="w-3.5 h-3.5" />
                          <span>{p.name}</span>
                        </span>
                        {nLink && (
                          <>
                            <a
                              href={nLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-white bg-sky-600 hover:bg-sky-700 px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <ExternalLink className="w-3 h-3" /> เปิดลิงก์
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenLinkViewer(
                                  task.attachmentLink,
                                  task.title,
                                  task.attachmentName,
                                  task.attachmentData,
                                  task.attachmentType
                                )
                              }
                              className="bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-300 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <Eye className="w-3 h-3 text-slate-600" /> ดูในแอป
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyLink(nLink)}
                              className="bg-white hover:bg-slate-50 text-slate-700 p-1.5 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                              title="คัดลอกลิงก์"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        {task.attachmentData && (
                          <a
                            href={task.attachmentData}
                            download={task.attachmentName || 'ใบงาน'}
                            className="text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold cursor-pointer transition-colors whitespace-nowrap"
                          >
                            <Download className="w-3 h-3" /> ดาวน์โหลด ({task.attachmentName || 'ไฟล์'})
                          </a>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  onClick={() => setRosterModalTask(null)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-600 cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <div className="text-[11px] font-medium text-slate-500">ส่งแล้วทั้งหมด</div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{taskSubmissions.length} คน</div>
                </div>
                <div className="p-3 bg-sky-50 rounded-xl border border-sky-200 text-center">
                  <div className="text-[11px] font-medium text-sky-700">รอครูตรวจ & ให้คะแนน</div>
                  <div className="text-xl font-bold text-sky-900 tabular-nums mt-0.5">{pendingCount} คน</div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                  <div className="text-[11px] font-medium text-emerald-700">ตรวจแล้วเรียบร้อย</div>
                  <div className="text-xl font-bold text-emerald-900 tabular-nums mt-0.5">{reviewedCount} คน</div>
                </div>
                <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-center">
                  <div className="text-[11px] font-medium text-red-700">ยังไม่ส่งงาน</div>
                  <div className="text-xl font-bold text-red-900 tabular-nums mt-0.5">{unsubmittedList.length} คน</div>
                </div>
              </div>

              {/* Search & Tabs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRosterSubTab('submitted')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                      rosterSubTab === 'submitted'
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>นักเรียนที่ส่งผลงานแล้ว ({taskSubmissions.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRosterSubTab('pending')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                      rosterSubTab === 'pending'
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <UserX className="w-4 h-4" />
                    <span>ยังไม่ส่งงาน ({unsubmittedList.length})</span>
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="ค้นหาชื่อหรือเลขที่นักเรียน..."
                    className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-red-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* TAB CONTENT: SUBMITTED LIST */}
              {rosterSubTab === 'submitted' && (
                <div className="space-y-3">
                  {filteredSubmissions.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                      <p className="text-xs font-bold text-slate-700">ยังไม่มีนักเรียนส่งชิ้นงานนี้</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        เมื่อนักเรียนกดส่งงาน ผลงานและลิงก์จะปรากฏที่นี่เพื่อให้คุณครูเข้าไปดูและตรวจให้คะแนน
                      </p>
                    </div>
                  ) : (
                    filteredSubmissions.map((hw) => {
                      const max = hw.maxScore || task.maxScore || 10;
                      const currentScoreVal =
                        inlineScores[hw.id] !== undefined
                          ? inlineScores[hw.id]
                          : hw.teacherScore !== undefined
                          ? hw.teacherScore
                          : '';
                      const isSaved = savedFeedbackId === hw.id;

                      return (
                        <div
                          key={hw.id}
                          className="bg-white hover:bg-slate-50/60 p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors"
                        >
                          {/* Student & Work Info */}
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="shrink-0 pt-0.5">
                              <AvatarDisplay avatar={hw.studentAvatar} className="w-11 h-11" />
                            </div>

                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">
                                  {hw.studentName}
                                </span>
                                <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 rounded border border-slate-200 text-slate-700">
                                  {hw.studentClass}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  ส่งเมื่อ {hw.submittedAt}
                                </span>

                                {hw.status === 'reviewed' ? (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1 tabular-nums">
                                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                                    ตรวจแล้ว {hw.teacherScore ?? 10}/{max} คะแนน
                                  </span>
                                ) : hw.status === 'needs_fix' ? (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" /> ส่งกลับแก้ไข
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> รอคุณครูตรวจ
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-slate-700 line-clamp-2">
                                <span className="text-slate-500 font-medium">รายละเอียดที่ส่ง: </span>
                                {hw.description}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-medium">
                                {hw.link && (
                                  <a
                                    href={hw.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sky-700 hover:underline flex items-center gap-1 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200"
                                  >
                                    <ExternalLink className="w-3 h-3" /> เปิดผลงาน (ลิงก์/Drive)
                                  </a>
                                )}

                                {hw.attachedFileName && (
                                  <span className="text-slate-700 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                                    <FileText className="w-3 h-3" /> {hw.attachedFileName}
                                  </span>
                                )}
                              </div>

                              {hw.teacherComment && (
                                <div className="text-xs text-emerald-900 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                                  <span className="font-semibold">คำติชม: </span>"{hw.teacherComment}"
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Quick Score Box & View Work Button */}
                          <div className="flex flex-row md:flex-col items-center md:items-end gap-2.5 shrink-0 w-full md:w-auto bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <div className="flex items-center gap-1.5">
                              <label className="text-xs font-semibold text-slate-700">คะแนน:</label>
                              <input
                                type="number"
                                min="0"
                                max={max}
                                step="0.5"
                                value={currentScoreVal}
                                onChange={(e) => handleInlineScoreChange(hw.id, e.target.value)}
                                placeholder={`0-${max}`}
                                className="w-16 px-2 py-1 bg-white border border-slate-300 focus:border-red-600 focus:outline-none rounded-lg text-center font-bold text-xs tabular-nums text-slate-900"
                              />
                              <span className="text-xs font-medium text-slate-500 tabular-nums">/{max}</span>
                              <button
                                type="button"
                                onClick={() => handleSaveInlineScore(hw)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                              >
                                บันทึก
                              </button>
                            </div>

                            {isSaved && (
                              <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>บันทึกสำเร็จ</span>
                              </span>
                            )}

                            <div className="flex items-center gap-1.5 w-full">
                              <button
                                type="button"
                                onClick={() => {
                                  setRosterModalTask(null);
                                  openDetailModal(hw);
                                }}
                                className="flex-1 px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isTeacher ? 'ตรวจละเอียด' : 'ดูรายละเอียด'}</span>
                              </button>
                              {!isTeacher && hw.studentId === currentUser.id && !isAssignmentExpired(task.dueDate) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRosterModalTask(null);
                                    handleOpenEditSubmission(hw);
                                  }}
                                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer border border-slate-300 transition-colors whitespace-nowrap"
                                  title="แก้ไขชิ้นงานของฉัน"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>แก้ไขงาน</span>
                                </button>
                              )}
                              {isTeacher && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      id: hw.id,
                                      title: `${hw.title} (${hw.studentName})`,
                                      type: 'homework',
                                    })
                                  }
                                  className="p-1.5 bg-white hover:bg-red-50 text-red-700 rounded-xl border border-red-200 cursor-pointer transition-colors"
                                  title="ลบผลงานนี้"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB CONTENT: UN-SUBMITTED LIST */}
              {rosterSubTab === 'pending' && (
                <div className="space-y-2.5">
                  {filteredUnsubmitted.length === 0 ? (
                    <div className="p-8 text-center bg-emerald-50 rounded-xl border border-emerald-200">
                      <p className="text-sm font-bold text-emerald-900">นักเรียนทุกคนส่งชิ้นงานนี้ครบถ้วนแล้ว</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredUnsubmitted.map((std) => (
                        <div
                          key={std.id}
                          className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <AvatarDisplay avatar={std.avatar} className="w-10 h-10" />
                            <div>
                              <div className="text-xs font-bold text-slate-900">{std.name}</div>
                              <div className="text-[11px] font-medium text-slate-500">
                                {std.classRoom} · เลขที่ {std.studentNo} {std.studentIdCode ? `(${std.studentIdCode})` : ''}
                              </div>
                            </div>
                          </div>

                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200 shrink-0">
                            ยังไม่ส่งงาน
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Close button */}
              <div className="flex justify-end pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setRosterModalTask(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 3: TEACHER DETAILED GRADING & FEEDBACK MODAL */}
      {/* ========================================================================= */}
      {selectedHomework && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl w-full shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <AvatarDisplay avatar={selectedHomework.studentAvatar} className="w-12 h-12" />
                <div>
                  <h3 className="text-base md:text-lg font-bold text-slate-900">
                    ตรวจประเมินผลงานและกรอกคะแนนนักเรียน
                  </h3>
                  <span className="text-xs font-semibold text-slate-600">
                    นักเรียน: {selectedHomework.studentName} ({selectedHomework.studentClass})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHomework(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>

            {/* Submission Preview Card */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">
                  {selectedHomework.subject}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  ส่งเมื่อ: {selectedHomework.submittedAt}
                </span>
              </div>

              <h4 className="text-base font-bold text-slate-900">{selectedHomework.title}</h4>
              <p className="text-xs font-medium text-slate-600">{selectedHomework.description}</p>

              <div className="space-y-2 pt-1 text-xs font-semibold">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedHomework.link && (
                    <a
                      href={selectedHomework.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-red-700 hover:underline flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-300"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> เปิดผลงานที่ส่ง (URL)
                    </a>
                  )}

                  {selectedHomework.attachedFileName && (
                    selectedHomework.attachedFileData ? (
                      <a
                        href={selectedHomework.attachedFileData}
                        download={selectedHomework.attachedFileName}
                        className="bg-white hover:bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-300 flex items-center gap-2 text-slate-800 shadow-xs transition-colors"
                        title="คลิกเพื่อดาวน์โหลดไฟล์"
                      >
                        {selectedHomework.attachedFileType === 'image' || selectedHomework.attachedFileName.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                          <ImageIcon className="w-4 h-4 text-sky-600" />
                        ) : selectedHomework.attachedFileType === 'pdf' || selectedHomework.attachedFileName.toLowerCase().endsWith('.pdf') ? (
                          <FileText className="w-4 h-4 text-red-600" />
                        ) : (
                          <FileText className="w-4 h-4 text-indigo-600" />
                        )}
                        <span>{selectedHomework.attachedFileName}</span>
                        {selectedHomework.attachedFileSize && (
                          <span className="text-[11px] text-slate-500 font-normal">({selectedHomework.attachedFileSize})</span>
                        )}
                        <Download className="w-3.5 h-3.5 text-slate-500 ml-1" />
                      </a>
                    ) : (
                      <span className="bg-white px-3 py-1.5 rounded-xl border border-slate-300 flex items-center gap-1 text-slate-700">
                        <FileText className="w-3.5 h-3.5" /> {selectedHomework.attachedFileName}
                      </span>
                    )
                  )}
                </div>

                {/* Preview Image if attached */}
                {(selectedHomework.attachedFileType === 'image' || selectedHomework.attachedFileName?.match(/\.(jpg|jpeg|png|webp)$/i)) && selectedHomework.attachedFileData && (
                  <div className="mt-2 p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between pb-2 text-[11px] text-slate-600 border-b border-slate-200 mb-2">
                      <span className="flex items-center gap-1 font-bold text-slate-800">
                        <ImageIcon className="w-3.5 h-3.5 text-sky-600" /> ภาพถ่ายชิ้นงานที่นักเรียนส่ง
                      </span>
                      <a
                        href={selectedHomework.attachedFileData}
                        download={selectedHomework.attachedFileName || 'homework.png'}
                        className="text-red-700 hover:underline flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> ดาวน์โหลดภาพต้นฉบับ
                      </a>
                    </div>
                    <img
                      src={selectedHomework.attachedFileData}
                      alt="ภาพผลงานนักเรียน"
                      className="max-h-80 w-auto mx-auto rounded-lg object-contain"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Grading Form */}
            <div className="space-y-3.5 pt-1">
              {/* Score Input */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-red-700" />
                    <span>ช่องกรอกคะแนนที่ได้ของนักเรียน (คะแนนเต็ม {selectedHomework.maxScore || 10}):</span>
                  </label>
                  <div className="flex items-center gap-1">
                    {[10, 9, 8, 7].map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setTeacherScoreInput(sc)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 cursor-pointer tabular-nums transition-colors"
                      >
                        +{sc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max={selectedHomework.maxScore || 10}
                    step="0.5"
                    value={teacherScoreInput}
                    onChange={(e) => setTeacherScoreInput(Number(e.target.value))}
                    className="w-28 px-3 py-2 bg-slate-50 border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none rounded-xl text-center font-bold text-xl text-slate-900 tabular-nums"
                  />
                  <span className="text-sm font-semibold text-slate-600 tabular-nums">
                    / {selectedHomework.maxScore || 10} คะแนน
                  </span>
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">สถานะการตรวจ</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTeacherStatusInput('reviewed')}
                    className={`py-2.5 px-3 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      teacherStatusInput === 'reviewed'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-700" />
                    <span>ตรวจผ่านเรียบร้อย (มีคะแนน)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTeacherStatusInput('needs_fix')}
                    className={`py-2.5 px-3 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      teacherStatusInput === 'needs_fix'
                        ? 'bg-amber-50 border-amber-500 text-amber-800 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span>ส่งกลับให้นักเรียนแก้ไข</span>
                  </button>
                </div>
              </div>

              {/* Teacher Comment */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  คำติชม / ข้อเสนอแนะของคุณครู
                </label>
                <textarea
                  rows={3}
                  value={teacherCommentInput}
                  onChange={(e) => setTeacherCommentInput(e.target.value)}
                  placeholder="พิมพ์คำแนะนำ หรือสิ่งที่นักเรียนทำได้ดี..."
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs font-medium text-slate-900"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                {isTeacher && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteTarget({
                        id: selectedHomework.id,
                        title: `${selectedHomework.title} (${selectedHomework.studentName})`,
                        type: 'homework',
                      });
                    }}
                    className="mr-auto px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs rounded-xl border border-red-200 cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                    <span>ลบผลงานนี้</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedHomework(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer transition-colors"
                >
                  ปิด
                </button>
                <button
                  type="button"
                  onClick={handleTeacherGradeHomework}
                  className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs md:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกคะแนนและคำติชม</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: STUDENT EDIT SUBMITTED HOMEWORK MODAL */}
      {/* ========================================================================= */}
      {editingHomeworkTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 max-w-xl w-full shadow-xl relative max-h-[92vh] overflow-y-auto space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                    แก้ไขชิ้นงานที่ส่งไปแล้ว
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-600 mt-0.5">
                    <span>ผู้ส่ง: {editingHomeworkTarget.studentName}</span>
                    {editingHomeworkTarget.status === 'needs_fix' ? (
                      <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                        ครูแจ้งให้แก้ไข
                      </span>
                    ) : editingHomeworkTarget.status === 'reviewed' ? (
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums">
                        ตรวจแล้ว ({editingHomeworkTarget.teacherScore ?? 10}/{editingHomeworkTarget.maxScore || 10} คะแนน)
                      </span>
                    ) : (
                      <span className="bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                        รอตรวจ
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingHomeworkTarget(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer transition-colors"
                title="ปิดหน้าต่าง"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>

            {/* Teacher Feedback Banner if provided */}
            {editingHomeworkTarget.teacherComment && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-900">
                  <MessageSquare className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>คำแนะนำจากคุณครูที่ควรปรับปรุง:</span>
                </div>
                <p className="font-medium whitespace-pre-line break-words pl-5">
                  &ldquo;{editingHomeworkTarget.teacherComment}&rdquo;
                </p>
              </div>
            )}

            {/* Edit Form */}
            <form onSubmit={handleSaveStudentEditedSubmission} className="space-y-3.5">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  หัวข้อชิ้นงาน / ชื่อการบ้าน <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="พิมพ์หัวข้อชิ้นงาน..."
                  className="w-full bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs sm:text-sm font-medium text-slate-900"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  กลุ่มสาระ / รายวิชา
                </label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  placeholder="เช่น วิทยาศาสตร์และเทคโนโลยี"
                  className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs font-medium text-slate-900"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  คำอธิบายผลงาน / สรุปสิ่งที่ได้เรียนรู้:
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="อธิบายรายละเอียดผลงาน ขั้นตอนการทำ หรือสิ่งที่ได้เรียนรู้..."
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs font-medium text-slate-900"
                />
              </div>

              {/* Link */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    ลิงก์ผลงานที่ส่ง (Google Drive, Canva, Docs, YouTube ฯลฯ):
                  </label>
                  {editLink && (
                    <a
                      href={normalizeExternalUrl(editLink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-red-700 hover:underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> ทดสอบเปิดลิงก์
                    </a>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <LinkIcon className="w-4 h-4" />
                  </div>
                  <input
                    type="url"
                    value={editLink}
                    onChange={(e) => setEditLink(e.target.value)}
                    placeholder="https://drive.google.com/... หรือ https://canva.com/..."
                    className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 focus:bg-white focus:outline-none text-xs font-medium text-slate-900"
                  />
                </div>
              </div>

              {/* File Attachment */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    ไฟล์แนบผลงาน (PDF, JPG, PNG, DOCX):
                  </label>
                  {editAttachedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditAttachedFile('');
                        setEditAttachedData('');
                        setEditAttachedType('');
                        setEditAttachedSize('');
                      }}
                      className="text-[11px] font-semibold text-red-600 hover:text-red-800 flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" /> ลบไฟล์แนบนี้
                    </button>
                  )}
                </div>

                {!editAttachedFile ? (
                  <label className="bg-slate-50 hover:bg-slate-100 p-3.5 rounded-xl border-2 border-dashed border-slate-300 flex flex-col sm:flex-row items-center justify-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                    <Paperclip className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>คลิกเพื่อแนบไฟล์ผลงานใหม่ (PDF, JPG, PNG, DOCX)...</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.doc,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleEditSubmissionFileUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {editAttachedType === 'image' || editAttachedFile.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-bold border border-sky-200 shrink-0">
                            JPG / PNG
                          </span>
                        ) : editAttachedType === 'pdf' || editAttachedFile.toLowerCase().endsWith('.pdf') ? (
                          <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 text-[10px] font-bold border border-red-200 shrink-0">
                            PDF
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-200 shrink-0">
                            DOCX
                          </span>
                        )}
                        <span className="text-xs font-semibold text-slate-800 truncate">{editAttachedFile}</span>
                        {editAttachedSize && (
                          <span className="text-[11px] font-medium text-slate-500 shrink-0">({editAttachedSize})</span>
                        )}
                      </div>

                      <label className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer shrink-0">
                        เปลี่ยนไฟล์
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.doc,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={handleEditSubmissionFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Preview Image if image attached */}
                    {(editAttachedType === 'image' || editAttachedFile.match(/\.(jpg|jpeg|png|webp)$/i)) && editAttachedData && (
                      <div className="max-h-40 rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center p-1">
                        <img src={editAttachedData} alt="ภาพผลงานที่แนบ" className="max-h-36 w-auto object-contain rounded" />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Status info note */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>
                  เมื่อกดบันทึก ข้อมูลชิ้นงานจะอัปเดตทันที พร้อมบันทึกเวลาที่แก้ไขล่าสุด และหากคุณครูส่งกลับมาให้แก้ไข ระบบจะเปลี่ยนสถานะเป็นรอตรวจให้อัตโนมัติ
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingHomeworkTarget(null)}
                  className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกการแก้ไขชิ้นงาน</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Post & Homework Deletion */}
      <ConfirmDeleteModal
        isOpen={deleteTarget !== null}
        title={deleteTarget?.type === 'task' ? 'ยืนยันการลบโพสต์ชิ้นงาน' : 'ยืนยันการลบผลงานที่ส่ง'}
        itemName={deleteTarget?.title}
        itemType={deleteTarget?.type === 'task' ? 'โพสต์ชิ้นงานที่มอบหมาย' : 'ผลงานของนักเรียน'}
        description={
          deleteTarget?.type === 'task'
            ? 'เมื่อลบโพสต์ชิ้นงานนี้แล้ว นักเรียนจะไม่สามารถส่งงานนี้ได้อีก และข้อมูลการส่งงานของภาระงานนี้จะถูกนำออกจากระบบ'
            : 'เมื่อลบผลงานนี้แล้ว นักเรียนจะสามารถส่งผลงานใหม่ได้'
        }
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Universal Content Link Viewer Modal (Multi-Platform Accessible) */}
      <ContentLinkViewerModal
        isOpen={linkViewerTarget.isOpen}
        onClose={() => setLinkViewerTarget((prev) => ({ ...prev, isOpen: false }))}
        title={linkViewerTarget.title}
        url={linkViewerTarget.url}
        attachmentName={linkViewerTarget.attachmentName}
        attachmentData={linkViewerTarget.attachmentData}
        attachmentType={linkViewerTarget.attachmentType}
        onCopySuccess={(msg) => {
          setCopyToast(msg);
          setTimeout(() => setCopyToast(null), 3000);
        }}
      />

      {/* Floating Copy Feedback Toast */}
      {copyToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2 text-xs font-semibold">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{copyToast}</span>
        </div>
      )}
    </div>
  );
};
