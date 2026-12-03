import React, { useState, useMemo, useCallback } from 'react';
import {
  UserProfile,
  UserRole,
  StudentRecord,
  AssignmentTask,
  Homework,
  HomeworkStatus,
  SubjectScore,
  AssessmentPlan,
  StudentAssessmentRecord,
  TeachingSchedule,
} from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { ModernDatePicker, ModernSelect, ModernTimePicker } from './ModernControls';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import { exportSystemSummaryToPdf } from '../utils/adminReportPdfExport';
import {
  toIsoInputDate,
  extractInputTime,
  combineDateAndTime,
  formatThaiDateDisplay,
  getRelativeDateTimeInputValue,
  isAssignmentExpired,
} from '../utils/thaiDate';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  Users,
  Shield,
  BookOpen,
  FileText,
  Download,
  Printer,
  CheckCircle,
  Clock,
  Filter,
  Eye,
  EyeOff,
  X,
  BarChart3,
  Lock,
  User,
  CheckSquare,
  GraduationCap,
  Phone,
  Building,
  Mail,
  Layers,
  LogIn,
  ClipboardCheck,
  CalendarDays,
  Loader2,
} from 'lucide-react';

export const ThaiGarudaEmblem: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg
    viewBox="0 0 100 100"
    fill="currentColor"
    className={className}
    aria-label="ตราครุฑพ่าห์"
  >
    <g fill="currentColor">
      <path d="M50 3 L53 13 L57 14 L54 17 L58 23 L52 24 L50 27 L48 24 L42 23 L46 17 L43 14 L47 13 Z" />
      <circle cx="50" cy="30" r="4.5" />
      <path d="M48 31 L52 31 L50 37 Z" />
      <path d="M43 35 C41 42 44 48 50 48 C56 48 59 42 57 35 C54 36 46 36 43 35 Z" />
      <path d="M43 36 C37 32 29 22 19 20 C21 26 26 34 31 38 C23 35 14 32 7 34 C11 40 19 46 28 48 C19 47 11 48 5 52 C11 56 21 58 32 57 C23 59 15 64 11 70 C19 70 28 66 37 62 C37 56 40 45 44 42 Z" />
      <path d="M57 36 C63 32 71 22 81 20 C79 26 74 34 69 38 C77 35 86 32 93 34 C89 40 81 46 72 48 C81 47 89 48 95 52 C89 56 79 58 68 57 C77 59 85 64 89 70 C81 70 72 66 63 62 C63 56 60 45 56 42 Z" />
      <path d="M45 49 L55 49 L57 58 L43 58 Z" />
      <path d="M42 59 L58 59 L50 67 Z" />
      <path d="M43 62 C40 68 36 74 33 80 C36 82 40 82 43 78 C44 74 46 68 47 64 Z" />
      <path d="M57 62 C60 68 64 74 67 80 C64 82 60 82 57 78 C56 74 54 68 53 64 Z" />
      <path d="M47 67 L53 67 L55 86 C52 90 48 90 45 86 Z" />
      <path d="M43 70 L41 85 C44 86 46 86 47 84 Z" />
      <path d="M57 70 L59 85 C56 86 54 86 53 84 Z" />
      <path d="M31 80 C29 84 32 87 36 85 C37 83 35 81 33 80 Z" />
      <path d="M69 80 C71 84 68 87 64 85 C63 83 65 81 67 80 Z" />
    </g>
  </svg>
);

export type AdminTab =
  | 'dashboard'
  | 'users'
  | 'tasks'
  | 'homework'
  | 'assessments'
  | 'reports'
  | 'profile';

interface AdminViewProps {
  currentUser: UserProfile;
  studentRecords: StudentRecord[];
  registeredUsers: UserProfile[];
  assignmentTasks: AssignmentTask[];
  homeworkList: Homework[];
  subjectScores?: SubjectScore[];
  assessmentPlans?: AssessmentPlan[];
  studentAssessments?: StudentAssessmentRecord[];
  teachingSchedules?: TeachingSchedule[];
  onUpdateUserProfile?: (profile: UserProfile) => void;
  onAddHomework?: (hw: Homework) => void;
  onUpdateHomework?: (hw: Homework) => void;
  onDeleteHomework?: (id: string) => void;
  onAddUser?: (user: UserProfile) => void;
  onUpdateUser?: (user: UserProfile) => void;
  onDeleteUser?: (userId: string) => void;
  onUpdateUserRole?: (userId: string, newRole: UserRole) => void;
  onAddTask?: (task: AssignmentTask) => void;
  onUpdateTask?: (task: AssignmentTask) => void;
  onDeleteTask?: (taskId: string) => void;
  onDeleteAssessmentPlan?: (planId: string) => void;
  onDeleteStudentAssessment?: (recordId: string) => void;
  onDeleteSubjectScore?: (scoreId: string) => void;
  onSwitchUser?: (newUser: UserProfile) => void;
  currentSubTab?: AdminTab;
  onSelectSubTab?: (tab: AdminTab) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  studentRecords,
  registeredUsers,
  assignmentTasks,
  homeworkList,
  subjectScores = [],
  assessmentPlans = [],
  studentAssessments = [],
  teachingSchedules = [],
  onUpdateUserProfile,
  onAddHomework,
  onUpdateHomework,
  onDeleteHomework,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onUpdateUserRole,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onDeleteAssessmentPlan,
  onDeleteStudentAssessment,
  onDeleteSubjectScore,
  onSwitchUser,
  currentSubTab,
  onSelectSubTab,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(currentSubTab || 'dashboard');
  const [toastMessage, setToastMessage] = useState<string>('');

  React.useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab]);

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    if (onSelectSubTab) onSelectSubTab(tab);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // =================================================================
  // 1. ADMIN PROFILE STATE
  // =================================================================
  const [profileName, setProfileName] = useState(currentUser.name || 'ผู้ดูแลระบบ JoyJourney');
  const [profileUsername, setProfileUsername] = useState(
    currentUser.usernameOrEmail || (currentUser.googleEmail ? currentUser.googleEmail.split('@')[0] : 'admin')
  );
  const [profileEmail, setProfileEmail] = useState(
    currentUser.googleEmail || '6711502234@chandra.ac.th'
  );
  const [profileDepartment, setProfileDepartment] = useState(
    currentUser.department || currentUser.subjectDepartment || 'กลุ่มบริหารงานวิชาการและเทคโนโลยี'
  );
  const [profilePhone, setProfilePhone] = useState(currentUser.phone || '02-123-4567');
  const [profilePassword, setProfilePassword] = useState(currentUser.password || 'admin123');
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [profileAvatar, setProfileAvatar] = useState(currentUser.avatar || 'admin-shield');

  const avatarOptions = [
    'admin-shield',
    'admin-exec',
    'admin-award',
    'teacher-female-glasses',
    'teacher-male-tie',
    'teacher-science-lab',
    'teacher-owl-wise',
    'teacher-star-mentor',
    'student-boy-glasses',
    'student-girl-ponytail',
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      showToast('กรุณาระบุชื่อผู้ดูแลระบบ');
      return;
    }
    const updated: UserProfile = {
      ...currentUser,
      name: profileName.trim(),
      usernameOrEmail: profileUsername.trim(),
      googleEmail: profileEmail.trim(),
      department: profileDepartment.trim(),
      phone: profilePhone.trim(),
      password: profilePassword.trim(),
      avatar: profileAvatar,
    };
    if (onUpdateUserProfile) onUpdateUserProfile(updated);
    triggerStarBurst();
    showToast('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
  };

  // =================================================================
  // 2. HOMEWORK SUBMISSIONS CRUD + SEARCH
  // =================================================================
  const [homeworkSearch, setHomeworkSearch] = useState('');
  const [homeworkStatusFilter, setHomeworkStatusFilter] = useState<string>('all');
  const [isHwModalOpen, setIsHwModalOpen] = useState(false);
  const [editingHw, setEditingHw] = useState<Homework | null>(null);

  const [hwStudentName, setHwStudentName] = useState('');
  const [hwClass, setHwClass] = useState('ม.2/1');
  const [hwStudentNo, setHwStudentNo] = useState('1');
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubject, setHwSubject] = useState('วิทยาศาสตร์');
  const [hwScore, setHwScore] = useState<number>(10);
  const [hwMaxScore, setHwMaxScore] = useState<number>(10);
  const [hwStatus, setHwStatus] = useState<HomeworkStatus>('graded');
  const [hwFeedback, setHwFeedback] = useState('');
  const [hwLink, setHwLink] = useState('');

  const filteredHomeworks = useMemo(() => {
    return homeworkList.filter((hw) => {
      const matchSearch =
        hw.studentName.toLowerCase().includes(homeworkSearch.toLowerCase()) ||
        hw.title.toLowerCase().includes(homeworkSearch.toLowerCase()) ||
        hw.studentClass.toLowerCase().includes(homeworkSearch.toLowerCase()) ||
        (hw.subject && hw.subject.toLowerCase().includes(homeworkSearch.toLowerCase()));
      const matchStatus =
        homeworkStatusFilter === 'all' || hw.status === homeworkStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [homeworkList, homeworkSearch, homeworkStatusFilter]);

  const openAddHomework = () => {
    setEditingHw(null);
    setHwStudentName('');
    setHwClass('ม.2/1');
    setHwStudentNo('1');
    setHwTitle('');
    setHwSubject('วิทยาศาสตร์');
    setHwScore(10);
    setHwMaxScore(10);
    setHwStatus('graded');
    setHwFeedback('ทำได้ดีมาก มีความตั้งใจ');
    setHwLink('');
    setIsHwModalOpen(true);
  };

  const openEditHomework = (hw: Homework) => {
    setEditingHw(hw);
    setHwStudentName(hw.studentName);
    setHwClass(hw.studentClass);
    setHwStudentNo(hw.studentNo || '1');
    setHwTitle(hw.title);
    setHwSubject(hw.subject || 'วิทยาศาสตร์');
    setHwScore(hw.score ?? 10);
    setHwMaxScore(hw.maxScore ?? 10);
    setHwStatus(hw.status);
    setHwFeedback(hw.teacherFeedback || '');
    setHwLink(hw.linkUrl || '');
    setIsHwModalOpen(true);
  };

  const handleSaveHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwStudentName.trim() || !hwTitle.trim()) return;

    if (editingHw) {
      const updated: Homework = {
        ...editingHw,
        studentName: hwStudentName.trim(),
        studentClass: hwClass.trim(),
        studentNo: hwStudentNo.trim(),
        title: hwTitle.trim(),
        subject: hwSubject.trim(),
        score: hwScore,
        maxScore: hwMaxScore,
        status: hwStatus,
        teacherFeedback: hwFeedback.trim(),
        teacherComment: hwFeedback.trim(),
        feedback: hwFeedback.trim(),
        linkUrl: hwLink.trim() || undefined,
        updatedAt: new Date().toLocaleDateString('th-TH'),
      };
      if (onUpdateHomework) onUpdateHomework(updated);
      showToast('แก้ไขข้อมูลการส่งการบ้านสำเร็จ');
    } else {
      const newHw: Homework = {
        id: 'hw-' + Date.now(),
        studentId: 'std-' + Date.now(),
        studentName: hwStudentName.trim(),
        studentClass: hwClass.trim(),
        studentNo: hwStudentNo.trim(),
        studentAvatar: 'student-boy-glasses',
        title: hwTitle.trim(),
        subject: hwSubject.trim(),
        description: hwFeedback.trim() || hwTitle.trim(),
        link: hwLink.trim() || '',
        score: hwScore,
        maxScore: hwMaxScore,
        status: hwStatus,
        submittedAt: new Date().toLocaleDateString('th-TH'),
        updatedAt: new Date().toLocaleDateString('th-TH'),
        teacherFeedback: hwFeedback.trim(),
        teacherComment: hwFeedback.trim(),
        feedback: hwFeedback.trim(),
        linkUrl: hwLink.trim() || undefined,
        earnedStars: 0,
      };
      if (onAddHomework) onAddHomework(newHw);
      showToast('เพิ่มรายการส่งการบ้านเรียบร้อย');
    }
    setIsHwModalOpen(false);
  };

  // =================================================================
  // 3. USER MANAGEMENT & ROLE PERMISSION CRUD + SEARCH
  // =================================================================
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  const [formUserName, setFormUserName] = useState('');
  const [formUserEmail, setFormUserEmail] = useState('');
  const [formUserPassword, setFormUserPassword] = useState('123456');
  const [formUserRole, setFormUserRole] = useState<UserRole>('student');
  const [formUserClass, setFormUserClass] = useState('ม.2/1');
  const [formUserGradeLevel, setFormUserGradeLevel] = useState('ม.2');
  const [formUserRoom, setFormUserRoom] = useState('1');
  const [formUserNo, setFormUserNo] = useState('1');
  const [formUserPhone, setFormUserPhone] = useState('');
  const [formUserSchoolName, setFormUserSchoolName] = useState('');
  const [formUserAvatar, setFormUserAvatar] = useState('student-boy-glasses');

  const allUsersList = useMemo(() => {
    const map = new Map<string, UserProfile>();
    if (registeredUsers && registeredUsers.length > 0) {
      registeredUsers.forEach((u) => map.set(u.id, u));
    }
    studentRecords.forEach((std) => {
      if (!map.has(std.id)) {
        map.set(std.id, {
          id: std.id,
          name: std.name,
          role: 'student',
          classRoom: std.classRoom,
          studentNo: std.studentNo,
          studentIdCode: std.studentIdCode,
          avatar: std.avatar,
          totalStars: std.totalStars,
          unlockedStickers: std.unlockedStickers,
        });
      }
    });
    if (!map.has(currentUser.id)) {
      map.set(currentUser.id, currentUser);
    }
    return Array.from(map.values());
  }, [registeredUsers, studentRecords, currentUser]);

  const filteredUsers = useMemo(() => {
    return allUsersList.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.googleEmail && u.googleEmail.toLowerCase().includes(userSearch.toLowerCase())) ||
        (u.usernameOrEmail && u.usernameOrEmail.toLowerCase().includes(userSearch.toLowerCase())) ||
        u.classRoom.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.role.toLowerCase().includes(userSearch.toLowerCase());
      const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      return matchSearch && matchRole;
    });
  }, [allUsersList, userSearch, userRoleFilter]);

  const openAddUser = () => {
    setEditingUser(null);
    setFormUserName('');
    setFormUserEmail('');
    setFormUserPassword('123456');
    setFormUserRole('student');
    setFormUserClass('ม.2/1');
    setFormUserGradeLevel('ม.2');
    setFormUserRoom('1');
    setFormUserNo('1');
    setFormUserPhone('');
    setFormUserSchoolName('');
    setFormUserAvatar('student-boy-glasses');
    setIsUserModalOpen(true);
  };

  const openEditUser = (user: UserProfile) => {
    setEditingUser(user);
    setFormUserName(user.name);
    setFormUserEmail(user.googleEmail || user.usernameOrEmail || '');
    setFormUserPassword(user.password || '123456');
    setFormUserRole(user.role);
    setFormUserClass(user.classRoom || 'ม.2/1');
    let parsedGrade = user.gradeLevel || '';
    let parsedRoom = user.room || '';
    if (!parsedGrade && !parsedRoom && user.classRoom && user.classRoom.includes('/')) {
      const [g, ...rest] = user.classRoom.split('/');
      parsedGrade = g.trim();
      parsedRoom = rest.join('/').trim();
    }
    setFormUserGradeLevel(parsedGrade);
    setFormUserRoom(parsedRoom);
    setFormUserNo(user.studentNo || '1');
    setFormUserPhone(user.phone || '');
    setFormUserSchoolName(user.schoolName || '');
    setFormUserAvatar(user.avatar || 'student-boy-glasses');
    setIsUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUserName.trim()) return;

    const cleanGrade = formUserGradeLevel.trim();
    const cleanRoom = formUserRoom.trim();
    const derivedClassRoom =
      cleanGrade && cleanRoom
        ? cleanRoom.includes('/') || cleanRoom.startsWith(cleanGrade)
          ? cleanRoom
          : `${cleanGrade}/${cleanRoom}`
        : formUserClass.trim() || (cleanRoom ? `ห้อง ${cleanRoom}` : cleanGrade) || 'ม.2/1';

    if (editingUser) {
      const updated: UserProfile = {
        ...editingUser,
        name: formUserName.trim(),
        googleEmail: formUserEmail.trim(),
        usernameOrEmail: formUserEmail.trim(),
        password: formUserPassword.trim(),
        role: formUserRole,
        classRoom: derivedClassRoom,
        gradeLevel: cleanGrade,
        room: cleanRoom,
        studentNo: formUserNo.trim(),
        phone: formUserPhone.trim(),
        schoolName: formUserSchoolName.trim(),
        avatar: formUserAvatar,
        onboardingCompleted: true,
      };
      if (onUpdateUser) onUpdateUser(updated);
      if (onUpdateUserRole && editingUser.role !== formUserRole) {
        onUpdateUserRole(editingUser.id, formUserRole);
      }
      showToast('แก้ไขข้อมูลผู้ใช้เรียบร้อย');
    } else {
      const newId = `user-${Date.now()}`;
      const newUser: UserProfile = {
        id: newId,
        name: formUserName.trim(),
        googleEmail: formUserEmail.trim(),
        usernameOrEmail: formUserEmail.trim(),
        password: formUserPassword.trim(),
        role: formUserRole,
        classRoom: derivedClassRoom,
        gradeLevel: cleanGrade,
        room: cleanRoom,
        studentNo: formUserNo.trim(),
        phone: formUserPhone.trim(),
        schoolName: formUserSchoolName.trim(),
        avatar: formUserAvatar,
        totalStars: 0,
        unlockedStickers: ['first-step'],
        onboardingCompleted: true,
      };
      if (onAddUser) onAddUser(newUser);
      showToast('เพิ่มผู้ใช้งานสำเร็จ');
    }
    setIsUserModalOpen(false);
  };

  // =================================================================
  // 4. ASSIGNMENT TASKS (ชิ้นงาน) CRUD + SEARCH
  // =================================================================
  const [taskSearch, setTaskSearch] = useState('');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<AssignmentTask | null>(null);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('วิทยาศาสตร์');
  const [taskTargetClass, setTaskTargetClass] = useState('ทุกห้อง');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDueDate, setTaskDueDate] = useState(() => getRelativeDateTimeInputValue(7, '23:59'));
  const [taskMaxScore, setTaskMaxScore] = useState<number>(10);

  const filteredTasks = useMemo(() => {
    return assignmentTasks.filter((t) => {
      return (
        t.title.toLowerCase().includes(taskSearch.toLowerCase()) ||
        t.subject.toLowerCase().includes(taskSearch.toLowerCase()) ||
        t.targetClass.toLowerCase().includes(taskSearch.toLowerCase()) ||
        t.description.toLowerCase().includes(taskSearch.toLowerCase())
      );
    });
  }, [assignmentTasks, taskSearch]);

  const openAddTask = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskSubject('วิทยาศาสตร์');
    setTaskTargetClass('ทุกห้อง');
    setTaskDesc('');
    setTaskDueDate(getRelativeDateTimeInputValue(7, '23:59'));
    setTaskMaxScore(10);
    setIsTaskModalOpen(true);
  };

  const openEditTask = (t: AssignmentTask) => {
    setEditingTask(t);
    setTaskTitle(t.title);
    setTaskSubject(t.subject);
    setTaskTargetClass(t.targetClass);
    setTaskDesc(t.description);
    setTaskDueDate(combineDateAndTime(toIsoInputDate(t.dueDate), extractInputTime(t.dueDate, '23:59')));
    setTaskMaxScore(t.maxScore || 10);
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    if (editingTask) {
      const updated: AssignmentTask = {
        ...editingTask,
        title: taskTitle.trim(),
        subject: taskSubject.trim(),
        targetClass: taskTargetClass.trim(),
        description: taskDesc.trim(),
        dueDate: taskDueDate.trim() || getRelativeDateTimeInputValue(7, '23:59'),
        maxScore: taskMaxScore,
        updatedAt: new Date().toLocaleDateString('th-TH'),
      };
      if (onUpdateTask) onUpdateTask(updated);
      showToast('แก้ไขข้อมูลชิ้นงานเรียบร้อย');
    } else {
      const newTask: AssignmentTask = {
        id: 'task-' + Date.now(),
        title: taskTitle.trim(),
        subject: taskSubject.trim(),
        targetClass: taskTargetClass.trim(),
        description: taskDesc.trim(),
        dueDate: taskDueDate.trim() || getRelativeDateTimeInputValue(7, '23:59'),
        rewardStars: 0,
        maxScore: taskMaxScore,
        createdAt: new Date().toLocaleDateString('th-TH'),
        authorTeacher: currentUser.name,
        teacherId: currentUser.id,
      };
      if (onAddTask) onAddTask(newTask);
      showToast('เพิ่มชิ้นงานใหม่สำเร็จ');
    }
    setIsTaskModalOpen(false);
  };

  // =================================================================
  // 5. ADMIN STUDENT ASSESSMENTS (K/P/A) & SUBJECT SCORES + REPORTS
  // =================================================================
  const [adminAssessSubTab, setAdminAssessSubTab] = useState<'kpa' | 'scores'>('kpa');
  const [adminAssessClassFilter, setAdminAssessClassFilter] = useState<string>('');
  const [adminAssessSearch, setAdminAssessSearch] = useState<string>('');

  const [reportType, setReportType] = useState<'overview' | 'homework' | 'scores' | 'assessments'>('overview');
  const [reportClassFilter, setReportClassFilter] = useState<string>('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const adminUsername =
    currentUser.usernameOrEmail ||
    (currentUser.googleEmail ? currentUser.googleEmail.split('@')[0] : 'admin');

  const isClassMatched = useCallback(
    (targetClass?: string) => {
      const q = (reportClassFilter || '').trim().toLowerCase();
      if (!q || q === 'all' || q === 'ทุกห้อง' || q === 'ทุกห้องเรียน') return true;
      if (!targetClass) return false;
      return targetClass.toLowerCase().includes(q);
    },
    [reportClassFilter]
  );

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    studentRecords.forEach((s) => s.classRoom && set.add(s.classRoom));
    homeworkList.forEach((h) => h.studentClass && set.add(h.studentClass));
    subjectScores.forEach((s) => s.studentClass && set.add(s.studentClass));
    studentAssessments.forEach((a) => a.studentClass && set.add(a.studentClass));
    registeredUsers
      .filter((u) => u.role === 'student' && u.classRoom)
      .forEach((u) => set.add(u.classRoom));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [studentRecords, homeworkList, subjectScores, studentAssessments, registeredUsers]);

  const overviewStudents = useMemo(() => {
    const filtered = studentRecords.filter((s) => isClassMatched(s.classRoom));
    return filtered.map((s) => {
      const myHws = homeworkList.filter(
        (h) =>
          (h.studentId && h.studentId === s.id) ||
          (h.studentName && h.studentName.toLowerCase() === s.name.toLowerCase())
      );
      const gradedHws = myHws.filter((h) => h.status === 'graded');
      const passedHws = gradedHws.filter((h) => (h.score || 0) >= (h.maxScore || 10) * 0.6);

      const myScores = subjectScores.filter(
        (sc) =>
          (sc.studentId && sc.studentId === s.id) ||
          (sc.studentName && sc.studentName.toLowerCase() === s.name.toLowerCase())
      );
      const avgScorePct =
        myScores.length > 0
          ? Math.round(
              myScores.reduce((sum, sc) => sum + (sc.score / (sc.maxScore || 1)) * 100, 0) /
                myScores.length
            )
          : 0;

      const myAssess = studentAssessments.filter(
        (a) =>
          (a.studentId && a.studentId === s.id) ||
          (a.studentName && a.studentName.toLowerCase() === s.name.toLowerCase())
      );
      const latestAssess = myAssess[0];

      const isTop =
        (avgScorePct >= 80 || myScores.length === 0) &&
        gradedHws.length > 0 &&
        passedHws.length === gradedHws.length;
      const isPass =
        (avgScorePct >= 60 || myScores.length === 0) &&
        passedHws.length >= gradedHws.length * 0.6;
      const statusLabel = isTop ? 'ดีเยี่ยม' : isPass ? 'ผ่านเกณฑ์' : 'ควรติดตาม';

      return {
        id: s.id,
        name: s.name,
        studentNo: s.studentNo || '-',
        studentIdCode: s.studentIdCode || '-',
        classRoom: s.classRoom || '-',
        avatar: s.avatar,
        hwTotal: myHws.length,
        hwGraded: gradedHws.length,
        scoreCount: myScores.length,
        avgScorePct,
        assessCount: myAssess.length,
        latestAssessLevel: latestAssess ? latestAssess.overallLevel : '-',
        statusLabel,
      };
    });
  }, [studentRecords, isClassMatched, homeworkList, subjectScores, studentAssessments]);

  const reportStats = useMemo(() => {
    if (reportType === 'overview') {
      const fHw = homeworkList.filter((h) => isClassMatched(h.studentClass));
      const fScores = subjectScores.filter((s) => isClassMatched(s.studentClass));
      const fAssess = studentAssessments.filter((a) => isClassMatched(a.studentClass));
      const fStudents = studentRecords.filter((s) => isClassMatched(s.classRoom));

      const gradedHw = fHw.filter((h) => h.status === 'graded');
      const hwPass = gradedHw.filter((h) => (h.score || 0) >= (h.maxScore || 10) * 0.6).length;
      const hwGradedPct = fHw.length > 0 ? Math.round((gradedHw.length / fHw.length) * 100) : 100;
      const hwPassPct = gradedHw.length > 0 ? Math.round((hwPass / gradedHw.length) * 100) : 100;

      const scorePass = fScores.filter((s) => s.score >= (s.maxScore || 1) * 0.6).length;
      const scorePassPct = fScores.length > 0 ? Math.round((scorePass / fScores.length) * 100) : 100;
      const avgScorePct =
        fScores.length > 0
          ? Math.round(
              fScores.reduce((sum, s) => sum + (s.score / (s.maxScore || 1)) * 100, 0) / fScores.length
            )
          : 0;

      const assessPass = fAssess.filter((a) => a.passed).length;
      const assessPassPct = fAssess.length > 0 ? Math.round((assessPass / fAssess.length) * 100) : 100;
      const overallPassPct = Math.round((hwPassPct + scorePassPct + assessPassPct) / 3);

      return {
        total: fHw.length + fScores.length + fAssess.length,
        avg: `คะแนนเก็บ ${avgScorePct}% · การบ้านผ่าน ${hwPassPct}%`,
        passedPct: overallPassPct,
        title: 'ภาพรวมการส่งงาน คะแนนรายวิชา และการประเมิน K/P/A',
        code: '๐๐',
        overview: {
          totalStudents: fStudents.length,
          totalHw: fHw.length,
          gradedHwCount: gradedHw.length,
          hwGradedPct,
          hwPassPct,
          totalScores: fScores.length,
          scorePassPct,
          avgScorePct,
          totalAssess: fAssess.length,
          assessPassPct,
        },
      };
    } else if (reportType === 'homework') {
      const filtered = homeworkList.filter((h) => isClassMatched(h.studentClass));
      const graded = filtered.filter((h) => h.status === 'graded');
      const totalScore = graded.reduce((sum, h) => sum + (h.score || 0), 0);
      const avgScore = graded.length > 0 ? (totalScore / graded.length).toFixed(1) : '0';
      const passed = graded.filter((h) => (h.score || 0) >= (h.maxScore || 10) * 0.6).length;
      return {
        total: filtered.length,
        avg: `${avgScore} คะแนน`,
        passedPct: graded.length > 0 ? Math.round((passed / graded.length) * 100) : 100,
        title: 'รายการส่งการบ้านและชิ้นงาน',
        code: '๐๑',
        overview: undefined,
      };
    } else if (reportType === 'scores') {
      const filtered = subjectScores.filter((s) => isClassMatched(s.studentClass));
      const avgPct =
        filtered.length > 0
          ? Math.round(
              filtered.reduce((sum, s) => sum + (s.score / (s.maxScore || 1)) * 100, 0) / filtered.length
            )
          : 0;
      const passed = filtered.filter((s) => s.score >= (s.maxScore || 1) * 0.6).length;
      return {
        total: filtered.length,
        avg: `${avgPct}%`,
        passedPct: filtered.length > 0 ? Math.round((passed / filtered.length) * 100) : 100,
        title: 'คะแนนเก็บรายวิชาแยกตามชั้นและห้อง',
        code: '๐๒',
        overview: undefined,
      };
    } else {
      const filtered = studentAssessments.filter((a) => isClassMatched(a.studentClass));
      const passed = filtered.filter((a) => a.passed).length;
      const passPct = filtered.length > 0 ? Math.round((passed / filtered.length) * 100) : 100;
      return {
        total: filtered.length,
        avg: `ผ่าน ${passed}/${filtered.length} คน`,
        passedPct: passPct,
        title: 'ผลการประเมินนักเรียนด้าน K / P / A',
        code: '๐๓',
        overview: undefined,
      };
    }
  }, [reportType, isClassMatched, homeworkList, subjectScores, studentAssessments, studentRecords]);

  const currentChartBars = useMemo(() => {
    if (reportType === 'overview') {
      const o = reportStats.overview;
      if (!o) return [];
      return [
        {
          id: 'hw_graded',
          shortLabel: 'ตรวจการบ้าน',
          value: o.hwGradedPct,
          displayValue: `${o.hwGradedPct}%`,
          barColor: 'bg-emerald-500',
          note: `${o.gradedHwCount}/${o.totalHw} งาน`,
        },
        {
          id: 'hw_pass',
          shortLabel: 'การบ้านผ่าน',
          value: o.hwPassPct,
          displayValue: `${o.hwPassPct}%`,
          barColor: 'bg-teal-500',
          note: 'เกณฑ์ ≥60%',
        },
        {
          id: 'score_avg',
          shortLabel: 'คะแนนเก็บเฉลี่ย',
          value: o.avgScorePct || 100,
          displayValue: `${o.avgScorePct}%`,
          barColor: 'bg-blue-500',
          note: `${o.totalScores} รายการ`,
        },
        {
          id: 'assess_pass',
          shortLabel: 'ประเมิน K/P/A ผ่าน',
          value: o.assessPassPct,
          displayValue: `${o.assessPassPct}%`,
          barColor: 'bg-red-600',
          note: `${o.totalAssess} รายการ`,
        },
      ];
    } else if (reportType === 'homework') {
      const filtered = homeworkList.filter((h) => isClassMatched(h.studentClass));
      const total = filtered.length || 1;
      const graded = filtered.filter((h) => h.status === 'graded').length;
      const pending = filtered.length - graded;
      const passed = filtered.filter((h) => (h.score || 0) >= (h.maxScore || 10) * 0.6).length;
      return [
        { id: 'hw_total', shortLabel: 'ส่งงานทั้งหมด', value: 100, displayValue: `${filtered.length} งาน`, barColor: 'bg-slate-800', note: '100%' },
        { id: 'hw_graded', shortLabel: 'ตรวจแล้ว', value: Math.round((graded / total) * 100), displayValue: `${Math.round((graded / total) * 100)}%`, barColor: 'bg-emerald-500', note: `${graded} งาน` },
        { id: 'hw_pass', shortLabel: 'ผ่านเกณฑ์', value: Math.round((passed / total) * 100), displayValue: `${Math.round((passed / total) * 100)}%`, barColor: 'bg-teal-500', note: `${passed} งาน` },
        { id: 'hw_pending', shortLabel: 'รอตรวจ', value: Math.round((pending / total) * 100), displayValue: `${Math.round((pending / total) * 100)}%`, barColor: 'bg-amber-500', note: `${pending} งาน` },
      ];
    } else if (reportType === 'scores') {
      const filtered = subjectScores.filter((s) => isClassMatched(s.studentClass));
      const total = filtered.length || 1;
      const high = filtered.filter((s) => s.score >= (s.maxScore || 1) * 0.8).length;
      const mid = filtered.filter((s) => s.score >= (s.maxScore || 1) * 0.6 && s.score < (s.maxScore || 1) * 0.8).length;
      const low = filtered.filter((s) => s.score < (s.maxScore || 1) * 0.6).length;
      return [
        { id: 'sc_total', shortLabel: 'บันทึกแล้ว', value: 100, displayValue: `${filtered.length} รายการ`, barColor: 'bg-slate-800', note: 'ทั้งหมด' },
        { id: 'sc_high', shortLabel: 'ดีเยี่ยม (≥80%)', value: Math.round((high / total) * 100), displayValue: `${Math.round((high / total) * 100)}%`, barColor: 'bg-emerald-500', note: `${high} คน` },
        { id: 'sc_mid', shortLabel: 'ปานกลาง (60-79%)', value: Math.round((mid / total) * 100), displayValue: `${Math.round((mid / total) * 100)}%`, barColor: 'bg-blue-500', note: `${mid} คน` },
        { id: 'sc_low', shortLabel: 'ควรเสริม (<60%)', value: Math.round((low / total) * 100), displayValue: `${Math.round((low / total) * 100)}%`, barColor: 'bg-rose-500', note: `${low} คน` },
      ];
    } else {
      const filtered = studentAssessments.filter((a) => isClassMatched(a.studentClass));
      const total = filtered.length || 1;
      const l4 = filtered.filter((a) => a.overallLevel === 'ดีมาก').length;
      const l3 = filtered.filter((a) => a.overallLevel === 'ดี').length;
      const l2 = filtered.filter((a) => a.overallLevel === 'ผ่าน').length;
      const l1 = filtered.filter((a) => a.overallLevel === 'ไม่ผ่าน').length;
      return [
        { id: 'as_4', shortLabel: 'ดีมาก', value: Math.round((l4 / total) * 100), displayValue: `${Math.round((l4 / total) * 100)}%`, barColor: 'bg-emerald-500', note: `${l4} คน` },
        { id: 'as_3', shortLabel: 'ดี', value: Math.round((l3 / total) * 100), displayValue: `${Math.round((l3 / total) * 100)}%`, barColor: 'bg-blue-500', note: `${l3} คน` },
        { id: 'as_2', shortLabel: 'ผ่าน', value: Math.round((l2 / total) * 100), displayValue: `${Math.round((l2 / total) * 100)}%`, barColor: 'bg-amber-400', note: `${l2} คน` },
        { id: 'as_1', shortLabel: 'ไม่ผ่าน', value: Math.round((l1 / total) * 100), displayValue: `${Math.round((l1 / total) * 100)}%`, barColor: 'bg-rose-500', note: `${l1} คน` },
      ];
    }
  }, [reportType, reportStats.overview, homeworkList, subjectScores, studentAssessments, isClassMatched]);

  const downloadCSV = (
    filename: string,
    headers: string[],
    rows: (string | number)[][],
    metaRows?: (string | number)[][]
  ) => {
    const metaLines = metaRows
      ? metaRows.map((r) => r.map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`).join(','))
      : [];
    const dataLines = [
      headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
      ...rows.map((r) => r.map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`).join(',')),
    ];
    const csvContent =
      '\uFEFF' + (metaLines.length > 0 ? metaLines.join('\r\n') + '\r\n' : '') + dataLines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerStarBurst();
    showToast(`ดาวน์โหลดไฟล์ ${filename}.csv สำเร็จ`);
  };

  const handleExportCSV = () => {
    const timestamp = new Date().toISOString().slice(0, 10);
    const dateThai = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });
    const classLabel = reportClassFilter.trim() ? reportClassFilter : 'ทุกห้องเรียน';

    const metaRows: (string | number)[][] = [
      ['รายงานสรุประบบ JoyJourney'],
      ['หัวข้อรายงาน', reportStats.title],
      ['ห้องเรียนที่เลือก', classLabel],
      ['วันที่ออกรายงาน', dateThai],
      ['ผู้จัดทำรายงาน', currentUser.name],
      ['ชื่อผู้ใช้', adminUsername],
      [],
    ];

    if (reportType === 'overview') {
      const headers = [
        'ลำดับ',
        'ชื่อ - นามสกุล นักเรียน',
        'ห้องเรียน',
        'เลขที่',
        'ส่งการบ้าน (งาน)',
        'ตรวจแล้ว (งาน)',
        'คะแนนรายวิชาที่บันทึก (รายการ)',
        'คะแนนเฉลี่ย (%)',
        'การประเมิน K/P/A ล่าสุด',
        'ผลการประเมิน',
      ];
      const rows = overviewStudents.map((st, i) => [
        i + 1,
        st.name,
        st.classRoom,
        st.studentNo,
        st.hwTotal,
        st.hwGraded,
        st.scoreCount,
        `${st.avgScorePct}%`,
        st.latestAssessLevel,
        st.statusLabel,
      ]);
      downloadCSV(`รายงานภาพรวมระบบ_${timestamp}`, headers, rows, metaRows);
    } else if (reportType === 'homework') {
      const filtered = homeworkList.filter((h) => isClassMatched(h.studentClass));
      const headers = ['ลำดับ', 'ชื่อนักเรียน', 'ชั้นเรียน', 'เลขที่', 'ชิ้นงาน/การบ้าน', 'วิชา', 'คะแนน', 'คะแนนเต็ม', 'สถานะ', 'วันที่ส่ง', 'ความเห็นครู'];
      const rows = filtered.map((h, i) => [
        i + 1,
        h.studentName,
        h.studentClass,
        h.studentNo || '-',
        h.title,
        h.subject || '-',
        h.score ?? '-',
        h.maxScore ?? '-',
        h.status === 'graded' ? 'ตรวจแล้ว' : 'รอตรวจ',
        h.submittedAt,
        h.teacherFeedback || '-',
      ]);
      downloadCSV(`รายงานการส่งการบ้าน_${timestamp}`, headers, rows, metaRows);
    } else if (reportType === 'scores') {
      const filtered = subjectScores.filter((s) => isClassMatched(s.studentClass));
      const headers = ['ลำดับ', 'ชื่อนักเรียน', 'ห้องเรียน', 'เลขที่', 'วิชา', 'รายการคะแนน', 'คะแนนที่ได้', 'คะแนนเต็ม', 'ร้อยละ'];
      const rows = filtered.map((s, i) => [
        i + 1,
        s.studentName,
        s.studentClass,
        s.studentNo || '-',
        s.subject,
        s.title,
        s.score,
        s.maxScore,
        `${Math.round((s.score / (s.maxScore || 1)) * 100)}%`,
      ]);
      downloadCSV(`รายงานคะแนนเก็บรายวิชา_${timestamp}`, headers, rows, metaRows);
    } else {
      const filtered = studentAssessments.filter((a) => isClassMatched(a.studentClass));
      const headers = ['ลำดับ', 'ชื่อนักเรียน', 'ห้องเรียน', 'เลขที่', 'คะแนน K', 'คะแนน P', 'คะแนน A', 'ระดับคุณภาพ', 'ผลประเมิน'];
      const rows = filtered.map((a, i) => [
        i + 1,
        a.studentName,
        a.studentClass,
        a.studentNo || '-',
        `${a.knowledgeTotal ?? 0}/${a.knowledgeMax ?? 0}`,
        `${a.skillTotal}/${a.skillMax}`,
        `${a.affectiveTotal}/${a.affectiveMax}`,
        a.overallLevel,
        a.passed ? 'ผ่าน' : 'ไม่ผ่าน',
      ]);
      downloadCSV(`รายงานประเมินนักเรียน_KPA_${timestamp}`, headers, rows, metaRows);
    }
  };

  const handleExportWordDoc = () => {
    const timestamp = new Date().toISOString().slice(0, 10);
    const dateThai = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });
    const classLabel = reportClassFilter.trim() ? reportClassFilter : 'ทุกห้องเรียน';

    let tableHeaders = '';
    let tableRows = '';

    if (reportType === 'overview') {
      tableHeaders = `<tr>
        <th>ลำดับ</th>
        <th>ชื่อ - นามสกุล นักเรียน</th>
        <th>ห้อง / เลขที่</th>
        <th>การบ้าน (ตรวจแล้ว)</th>
        <th>คะแนนรายวิชาเฉลี่ย</th>
        <th>ผลประเมิน K/P/A</th>
        <th>สรุปผล</th>
      </tr>`;
      tableRows = overviewStudents
        .map(
          (st, i) => `<tr>
            <td class="text-center">${i + 1}</td>
            <td class="bold">${st.name}</td>
            <td class="text-center">${st.classRoom} (${st.studentNo})</td>
            <td class="text-center">${st.hwTotal} งาน (ตรวจแล้ว ${st.hwGraded})</td>
            <td class="text-center bold">${st.avgScorePct}%</td>
            <td class="text-center">${st.latestAssessLevel}</td>
            <td class="text-center bold">${st.statusLabel}</td>
          </tr>`
        )
        .join('');
    } else if (reportType === 'homework') {
      const filtered = homeworkList.filter((h) => isClassMatched(h.studentClass));
      tableHeaders = `<tr><th>ลำดับ</th><th>ชื่อนักเรียน</th><th>ห้อง/เลขที่</th><th>ชิ้นงาน</th><th>คะแนน</th><th>สถานะ</th></tr>`;
      tableRows = filtered
        .map(
          (h, i) => `<tr>
            <td class="text-center">${i + 1}</td>
            <td class="bold">${h.studentName}</td>
            <td class="text-center">${h.studentClass} (${h.studentNo || '-'})</td>
            <td>${h.title}</td>
            <td class="text-center bold">${h.score ?? '-'} / ${h.maxScore ?? 10}</td>
            <td class="text-center">${h.status === 'graded' ? 'ตรวจแล้ว' : 'รอตรวจ'}</td>
          </tr>`
        )
        .join('');
    } else if (reportType === 'scores') {
      const filtered = subjectScores.filter((s) => isClassMatched(s.studentClass));
      tableHeaders = `<tr><th>ลำดับ</th><th>ชื่อนักเรียน</th><th>ห้อง</th><th>รายวิชา</th><th>หัวข้อ</th><th>คะแนน</th></tr>`;
      tableRows = filtered
        .map(
          (s, i) => `<tr>
            <td class="text-center">${i + 1}</td>
            <td class="bold">${s.studentName}</td>
            <td class="text-center">${s.studentClass}</td>
            <td>${s.subject}</td>
            <td>${s.title}</td>
            <td class="text-center bold">${s.score} / ${s.maxScore}</td>
          </tr>`
        )
        .join('');
    } else {
      const filtered = studentAssessments.filter((a) => isClassMatched(a.studentClass));
      tableHeaders = `<tr><th>ลำดับ</th><th>ชื่อนักเรียน</th><th>ห้อง</th><th>ด้าน K</th><th>ด้าน P</th><th>ด้าน A</th><th>ผลประเมิน</th></tr>`;
      tableRows = filtered
        .map(
          (a, i) => `<tr>
            <td class="text-center">${i + 1}</td>
            <td class="bold">${a.studentName}</td>
            <td class="text-center">${a.studentClass}</td>
            <td class="text-center">${a.knowledgeTotal ?? 0}/${a.knowledgeMax ?? 0}</td>
            <td class="text-center">${a.skillTotal}/${a.skillMax}</td>
            <td class="text-center">${a.affectiveTotal}/${a.affectiveMax}</td>
            <td class="text-center bold">${a.overallLevel}</td>
          </tr>`
        )
        .join('');
    }

    const htmlContent = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <title>รายงาน_${reportType}_${timestamp}</title>
  <style>
    body { font-family: 'TH Sarabun New', Tahoma, sans-serif; font-size: 16pt; color: #000; }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .text-center { text-align: center; }
    table { width: 100%; border-collapse: collapse; margin-top: 10pt; }
    th, td { border: 1pt solid #000; padding: 5pt 6pt; font-size: 14pt; }
    th { background-color: #f3f4f6; }
  </style>
</head>
<body>
  <div class="center bold" style="font-size: 20pt;">บันทึกข้อความ</div>
  <p><b>เรื่อง:</b> รายงานสรุป${reportStats.title} · <b>ห้องเรียน:</b> ${classLabel} · <b>วันที่:</b> ${dateThai}</p>
  <p><b>ผู้จัดทำ:</b> ${currentUser.name} (${adminUsername})</p>
  <table>
    <thead>${tableHeaders}</thead>
    <tbody>${tableRows}</tbody>
  </table>
</body>
</html>`;

    const blob = new Blob(['\uFEFF' + htmlContent], { type: 'application/msword;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `รายงาน_${reportType}_${timestamp}.doc`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerStarBurst();
    showToast(`ส่งออกเอกสารรายงาน_${reportType}_${timestamp}.doc สำเร็จ`);
  };

  const handleExportFullSystemPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const fileName = await exportSystemSummaryToPdf({
        adminName: currentUser.name,
        adminUsername,
        classFilter: reportClassFilter.trim() || undefined,
        users: allUsersList,
        students: studentRecords,
        overviewStudents,
        tasks: assignmentTasks,
        homeworks: homeworkList,
        subjectScores,
        assessmentPlans,
        studentAssessments,
        teachingSchedules,
      });
      triggerStarBurst();
      showToast(`ส่งออกไฟล์ PDF (${fileName}) สำเร็จ`);
    } catch (err) {
      console.error('PDF export error:', err);
      showToast('เกิดข้อผิดพลาดในการสร้างไฟล์ PDF กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Classroom-separated data memos for Admin Assessments & Scores tab
  const adminAssessmentClasses = useMemo(() => {
    const set = new Set<string>(availableClasses);
    assessmentPlans.forEach((p) => p.targetClass && p.targetClass !== 'ทุกห้อง' && set.add(p.targetClass));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [availableClasses, assessmentPlans]);

  const groupedKpaByClass = useMemo(() => {
    const q = adminAssessSearch.trim().toLowerCase();
    const targetRooms = adminAssessClassFilter
      ? adminAssessmentClasses.filter((c) => c === adminAssessClassFilter)
      : adminAssessmentClasses;

    return targetRooms
      .map((room) => {
        const roomPlans = assessmentPlans.filter((p) => {
          const matchRoom = p.targetClass === room || p.targetClass === 'ทุกห้อง';
          if (!matchRoom) return false;
          if (!q) return true;
          return (
            (p.unitName || '').toLowerCase().includes(q) ||
            (p.lessonTopic || '').toLowerCase().includes(q) ||
            p.planTitle.toLowerCase().includes(q) ||
            p.subject.toLowerCase().includes(q)
          );
        });
        const roomEvaluations = studentAssessments
          .filter((a) => {
            if (a.studentClass !== room) return false;
            if (!q) return true;
            return (
              a.studentName.toLowerCase().includes(q) ||
              a.overallLevel.toLowerCase().includes(q) ||
              (a.teacherNote || '').toLowerCase().includes(q)
            );
          })
          .sort((a, b) => Number(a.studentNo || 0) - Number(b.studentNo || 0));
        return { room, plans: roomPlans, evaluations: roomEvaluations };
      })
      .filter((g) => g.plans.length > 0 || g.evaluations.length > 0 || adminAssessClassFilter === g.room);
  }, [adminAssessClassFilter, adminAssessSearch, adminAssessmentClasses, assessmentPlans, studentAssessments]);

  const groupedScoresByClass = useMemo(() => {
    const q = adminAssessSearch.trim().toLowerCase();
    const targetRooms = adminAssessClassFilter
      ? adminAssessmentClasses.filter((c) => c === adminAssessClassFilter)
      : adminAssessmentClasses;

    return targetRooms
      .map((room) => {
        const scores = subjectScores
          .filter((s) => {
            if (s.studentClass !== room) return false;
            if (!q) return true;
            return (
              s.studentName.toLowerCase().includes(q) ||
              s.subject.toLowerCase().includes(q) ||
              s.title.toLowerCase().includes(q)
            );
          })
          .sort((a, b) => Number(a.studentNo || 0) - Number(b.studentNo || 0));
        return { room, scores };
      })
      .filter((g) => g.scores.length > 0 || adminAssessClassFilter === g.room);
  }, [adminAssessClassFilter, adminAssessSearch, adminAssessmentClasses, subjectScores]);

  // =================================================================
  // 6. DASHBOARD KPI METRICS (ACTIVE MODULES ONLY)
  // =================================================================
  const kpis = useMemo(() => {
    const totalUsers = allUsersList.length;
    const studentCount = allUsersList.filter((u) => u.role === 'student').length;
    const teacherCount = allUsersList.filter((u) => u.role === 'teacher').length;
    const adminCount = allUsersList.filter((u) => u.role === 'admin').length;

    const totalHomeworks = homeworkList.length;
    const gradedHomeworks = homeworkList.filter((h) => h.status === 'graded').length;
    const pendingHomeworks = totalHomeworks - gradedHomeworks;
    const hwGradedPercent =
      totalHomeworks > 0 ? Math.round((gradedHomeworks / totalHomeworks) * 100) : 0;

    return {
      totalUsers,
      studentCount,
      teacherCount,
      adminCount,
      totalHomeworks,
      gradedHomeworks,
      pendingHomeworks,
      hwGradedPercent,
      activeTasks: assignmentTasks.length,
      subjectScoreCount: subjectScores.length,
      assessmentPlanCount: assessmentPlans.length,
      teachingScheduleCount: teachingSchedules.length,
    };
  }, [
    allUsersList,
    homeworkList,
    assignmentTasks.length,
    subjectScores.length,
    assessmentPlans.length,
    teachingSchedules.length,
  ]);

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-slate-900 text-white border border-slate-700 px-5 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* =========================================================
          TAB 1: DASHBOARD OVERVIEW (ภาพรวมระบบ)
          ========================================================= */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Key Metric KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">ผู้ใช้ทั้งหมด</span>
                <Users className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {kpis.totalUsers} <span className="text-xs font-medium text-slate-500">คน</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1 tabular-nums">
                นร. {kpis.studentCount} · ครู {kpis.teacherCount} · แอดมิน {kpis.adminCount}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">การส่งการบ้าน</span>
                <BookOpen className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums">
                {kpis.totalHomeworks} <span className="text-xs font-medium text-slate-500">งาน</span>
              </div>
              <div className="text-[11px] font-medium text-emerald-700 mt-1 tabular-nums">
                ตรวจแล้ว {kpis.gradedHomeworks} ({kpis.hwGradedPercent}%)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">ชิ้นงานเปิดรับ</span>
                <Layers className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {kpis.activeTasks} <span className="text-xs font-medium text-slate-500">ชิ้น</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1">ภาระงานที่มอบหมาย</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">ตารางสอน</span>
                <CalendarDays className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-700 tabular-nums">
                {kpis.teachingScheduleCount}{' '}
                <span className="text-xs font-medium text-slate-500">คาบ</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1">ปฏิทินการสอน จ.–ศ.</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">คะแนนรายวิชา</span>
                <GraduationCap className="w-4 h-4 text-red-700" />
              </div>
              <div className="text-2xl font-bold text-red-700 tabular-nums">
                {kpis.subjectScoreCount}{' '}
                <span className="text-xs font-medium text-slate-500">รายการ</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1">บันทึกคะแนนเก็บ</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">แผนประเมิน K/P/A</span>
                <ClipboardCheck className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-2xl font-bold text-teal-700 tabular-nums">
                {kpis.assessmentPlanCount}{' '}
                <span className="text-xs font-medium text-slate-500">แผน</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1">
                บันทึกผล {studentAssessments.length} รายการ
              </div>
            </div>
          </div>

          {/* Progress & Classroom Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-600" />
                <span>อัตราการตรวจการบ้านและชิ้นงาน</span>
              </h2>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <span>การบ้านที่ตรวจแล้ว</span>
                    <span className="tabular-nums">
                      {kpis.gradedHomeworks} / {kpis.totalHomeworks} งาน ({kpis.hwGradedPercent}%)
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 border border-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                      style={{ width: `${kpis.hwGradedPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>
                  รอตรวจ: <strong className="text-red-700 tabular-nums">{kpis.pendingHomeworks} งาน</strong>
                </span>
                <span>
                  จำนวนนักเรียนในระบบ: <strong className="text-slate-900 tabular-nums">{kpis.studentCount} คน</strong>
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-red-700" />
                <span className="tabular-nums">ห้องเรียนที่มีข้อมูลในระบบ ({availableClasses.length} ห้อง)</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {availableClasses.map((cls) => {
                  const studentCount = studentRecords.filter((s) => s.classRoom === cls).length;
                  return (
                    <span
                      key={cls}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 tabular-nums"
                    >
                      {cls} ({studentCount} คน)
                    </span>
                  );
                })}
                {availableClasses.length === 0 && (
                  <span className="text-xs text-slate-500 font-medium">ยังไม่มีข้อมูลห้องเรียน</span>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTabChange('users')}
                  className="flex-1 min-w-[140px] py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>จัดการผู้ใช้</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('assessments')}
                  className="flex-1 min-w-[150px] py-2.5 px-3 bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  <span>ประเมิน K/P/A & คะแนน</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportFullSystemPdf}
                  disabled={isExportingPdf}
                  className="flex-1 min-w-[150px] py-2.5 px-3 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Download className="w-4 h-4 shrink-0" />
                  )}
                  <span>{isExportingPdf ? 'กำลังสร้าง PDF...' : 'ส่งออก PDF ทั้งระบบ'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Recent Submissions */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-600" />
              <span>รายการส่งการบ้านล่าสุด</span>
            </h2>
            <div className="divide-y divide-slate-200">
              {homeworkList.slice(0, 5).map((hw) => (
                <div key={hw.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">
                        {hw.studentName} ({hw.studentClass})
                      </div>
                      <div className="text-slate-500 font-medium">
                        {hw.title} · {hw.submittedAt}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-semibold border text-[11px] tabular-nums shrink-0 ${
                      hw.status === 'graded'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {hw.status === 'graded' ? `ตรวจแล้ว (${hw.score}/${hw.maxScore})` : 'รอตรวจ'}
                  </span>
                </div>
              ))}
              {homeworkList.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-500 font-medium">
                  ยังไม่มีรายการส่งการบ้าน
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 2: ADMIN PROFILE (ตั้งค่าระบบและโปรไฟล์)
          ========================================================= */}
      {activeTab === 'profile' && (
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
                <Shield className="w-7 h-7 text-red-700" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">ข้อมูลส่วนตัวผู้ดูแลระบบ</h2>
                <p className="text-xs font-medium text-slate-500">
                  ปรับปรุงข้อมูลบัญชี ชื่อผู้ใช้ รหัสผ่าน และการติดต่อ
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                เลือกรูปโปรไฟล์
              </label>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {avatarOptions.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setProfileAvatar(av)}
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center text-xl cursor-pointer transition-all ${
                      profileAvatar === av
                        ? 'border-red-700 bg-red-50 ring-2 ring-red-200 scale-105'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <AvatarDisplay avatar={av} className="w-8 h-8" />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่อ-สกุล ที่แสดง <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่อผู้ใช้ <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Shield className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={profileUsername}
                    onChange={(e) => setProfileUsername(e.target.value)}
                    className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium font-mono text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  อีเมลผู้ดูแลระบบ
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium font-mono text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  รหัสผ่านเข้าสู่ระบบ <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showProfilePassword ? 'text' : 'password'}
                    value={profilePassword}
                    onChange={(e) => setProfilePassword(e.target.value)}
                    className="w-full bg-slate-50 pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm font-medium font-mono text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowProfilePassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                  >
                    {showProfilePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">กลุ่มสาระ / ฝ่ายงาน</label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={profileDepartment}
                    onChange={(e) => setProfileDepartment(e.target.value)}
                    className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">เบอร์โทรศัพท์ติดต่อ</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <button
                type="submit"
                className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <CheckCircle className="w-5 h-5" />
                <span>บันทึกข้อมูลส่วนตัว</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          TAB 3: USERS & ROLE PERMISSION MANAGEMENT
          ========================================================= */}
      {activeTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-red-700" />
                <span>จัดการผู้ใช้งานและกำหนดสิทธิ์</span>
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                เพิ่ม ลบ แก้ไข ค้นหา สลับสิทธิ์ และเข้าสู่บัญชีนักเรียนหรือคุณครูได้โดยตรง
              </p>
            </div>
            <button
              type="button"
              onClick={openAddUser}
              className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มผู้ใช้งาน</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="ค้นหาชื่อผู้ใช้, อีเมล, ชั้นเรียน หรือบทบาท..."
                className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1">
              {['all', 'student', 'teacher', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setUserRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    userRoleFilter === r
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {r === 'all' ? 'ทั้งหมด' : r === 'student' ? 'นักเรียน' : r === 'teacher' ? 'คุณครู' : 'แอดมิน'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">ผู้ใช้งาน</th>
                  <th className="p-3">บัญชี / อีเมล</th>
                  <th className="p-3">ห้องเรียน</th>
                  <th className="p-3">กำหนดสิทธิ์</th>
                  <th className="p-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 flex items-center gap-2.5">
                      <AvatarDisplay avatar={u.avatar} className="w-8 h-8" />
                      <div>
                        <div className="font-bold text-slate-900">{u.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{u.id}</div>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-slate-600">
                      {u.googleEmail || u.usernameOrEmail || '-'}
                    </td>
                    <td className="p-3 text-slate-700">
                      <div>
                        {u.classRoom || '-'} {u.studentNo && u.studentNo !== '-' ? `(เลขที่ ${u.studentNo})` : ''}
                      </div>
                      {(u.schoolName || u.phone) && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {[u.schoolName, u.phone].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <select
                        value={u.role}
                        onChange={(e) => {
                          const newR = e.target.value as UserRole;
                          if (onUpdateUserRole) onUpdateUserRole(u.id, newR);
                          showToast(`เปลี่ยนสิทธิ์ของ ${u.name} เป็น ${newR}`);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                          u.role === 'admin'
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : u.role === 'teacher'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-sky-50 text-sky-800 border-sky-200'
                        }`}
                      >
                        <option value="student">นักเรียน (Student)</option>
                        <option value="teacher">คุณครู (Teacher)</option>
                        <option value="admin">ผู้ดูแล (Admin)</option>
                      </select>
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      {onSwitchUser && u.id !== currentUser.id && (
                        <button
                          type="button"
                          onClick={() => onSwitchUser(u)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          title={`เข้าใช้งานในชื่อ ${u.name}`}
                        >
                          <LogIn className="w-3 h-3" />
                          <span>เข้าสู่บัญชี</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditUser(u)}
                        className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                        title="แก้ไขข้อมูลผู้ใช้"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onDeleteUser) onDeleteUser(u.id);
                          showToast(`ลบผู้ใช้ ${u.name} เรียบร้อย`);
                        }}
                        className="p-1.5 bg-white hover:bg-red-50 text-red-700 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                        title="ลบผู้ใช้"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500 font-medium">
                      ไม่พบข้อมูลผู้ใช้งานที่ค้นหา
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 4: HOMEWORK SUBMISSIONS CRUD + SEARCH
          ========================================================= */}
      {activeTab === 'homework' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-600" />
                <span>จัดการข้อมูลการส่งการบ้าน</span>
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                เพิ่ม ลบ แก้ไข ค้นหา และตรวจให้คะแนนการส่งการบ้านของนักเรียน
              </p>
            </div>
            <button
              type="button"
              onClick={openAddHomework}
              className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายการส่งการบ้าน</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={homeworkSearch}
                onChange={(e) => setHomeworkSearch(e.target.value)}
                placeholder="ค้นหาชื่อนักเรียน, หัวข้องาน, หรือห้องเรียน..."
                className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {['all', 'graded', 'pending'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setHomeworkStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    homeworkStatusFilter === st
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {st === 'all' ? 'ทั้งหมด' : st === 'graded' ? 'ตรวจแล้ว' : 'รอตรวจ'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">นักเรียน</th>
                  <th className="p-3">ชิ้นงาน/การบ้าน</th>
                  <th className="p-3">ห้อง/เลขที่</th>
                  <th className="p-3">คะแนน</th>
                  <th className="p-3">สถานะ</th>
                  <th className="p-3">ความเห็นครู</th>
                  <th className="p-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {filteredHomeworks.map((hw) => (
                  <tr key={hw.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{hw.studentName}</div>
                      <div className="text-[11px] text-slate-500">{hw.submittedAt}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{hw.title}</div>
                      <div className="text-[11px] text-slate-500">{hw.subject}</div>
                    </td>
                    <td className="p-3 text-slate-700">
                      {hw.studentClass} เลขที่ {hw.studentNo || '-'}
                    </td>
                    <td className="p-3 font-mono font-bold text-emerald-700 tabular-nums">
                      {hw.score !== undefined ? `${hw.score}/${hw.maxScore || 10}` : '-'}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          hw.status === 'graded'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {hw.status === 'graded' ? 'ตรวจแล้ว' : 'รอตรวจ'}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 max-w-xs truncate">
                      {hw.teacherFeedback || '-'}
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditHomework(hw)}
                        className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                        title="แก้ไข / ให้คะแนน"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onDeleteHomework) onDeleteHomework(hw.id);
                          showToast('ลบรายการการบ้านเรียบร้อย');
                        }}
                        className="p-1.5 bg-white hover:bg-red-50 text-red-700 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                        title="ลบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHomeworks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-500 font-medium">
                      ไม่พบข้อมูลการส่งการบ้าน
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 5: ASSIGNMENT TASKS (ชิ้นงานที่มอบหมาย)
          ========================================================= */}
      {activeTab === 'tasks' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-red-700" />
                <span>จัดการชิ้นงานและภาระงาน</span>
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                เพิ่ม ลบ แก้ไข ค้นหา ภาระงานที่เปิดรับและกำหนดส่ง
              </p>
            </div>
            <button
              type="button"
              onClick={openAddTask}
              className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มชิ้นงานใหม่</span>
            </button>
          </div>

          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              placeholder="ค้นหาชิ้นงาน, วิชา, ห้องเรียน..."
              className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:bg-white focus:border-red-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredTasks.map((t) => (
              <div
                key={t.id}
                className="p-4 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl transition-colors space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2.5 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-md text-[11px] font-semibold mr-2">
                      {t.subject}
                    </span>
                    <span className="px-2.5 py-0.5 bg-white border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold">
                      ห้อง: {t.targetClass}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-1.5">{t.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditTask(t)}
                      className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onDeleteTask) onDeleteTask(t.id);
                        showToast('ลบชิ้นงานเรียบร้อย');
                      }}
                      className="p-1.5 bg-white hover:bg-red-50 text-red-700 rounded-lg border border-slate-300 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 font-medium">{t.description}</p>

                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    กำหนดส่ง:{' '}
                    <strong className={isAssignmentExpired(t.dueDate) ? 'text-rose-700' : 'text-slate-800'}>
                      {formatThaiDateDisplay(t.dueDate)}
                    </strong>
                    {isAssignmentExpired(t.dueDate) && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-rose-700 font-semibold">
                        <Lock className="w-3 h-3" /> หมดเวลาส่ง
                      </span>
                    )}
                  </span>
                  <span className="text-slate-700 font-semibold tabular-nums">
                    คะแนนเต็ม {t.maxScore || 10} คะแนน
                  </span>
                </div>
              </div>
            ))}
            {filteredTasks.length === 0 && (
              <div className="col-span-2 text-center py-8 text-xs text-slate-500 font-medium">
                ไม่พบชิ้นงานที่ค้นหา
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 5B: ADMIN STUDENT ASSESSMENTS & SCORES (ประเมินนักเรียนและคะแนน แยกตามห้อง)
          ========================================================= */}
      {activeTab === 'assessments' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-red-700" />
                <span>ประเมินนักเรียน (K/P/A) และคะแนนเก็บรายวิชา</span>
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                แสดงผลแยกตามชั้นและห้องเรียนอย่างชัดเจน ไม่ปะปนกันระหว่างห้อง
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdminAssessSubTab('kpa')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  adminAssessSubTab === 'kpa'
                    ? 'bg-red-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                ผลประเมิน K / P / A ({studentAssessments.length})
              </button>
              <button
                type="button"
                onClick={() => setAdminAssessSubTab('scores')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  adminAssessSubTab === 'scores'
                    ? 'bg-red-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                คะแนนเก็บรายวิชา ({subjectScores.length})
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="sm:col-span-5">
              <ModernSelect
                size="sm"
                value={adminAssessClassFilter || 'all'}
                onChange={(val) => setAdminAssessClassFilter(val === 'all' ? '' : val)}
                options={[
                  { value: 'all', label: 'แสดงแยกทีละห้อง (ทุกห้องเรียน)' },
                  ...adminAssessmentClasses.map((c) => ({ value: c, label: `ห้อง ${c}` })),
                ]}
                ariaLabel="เลือกห้องเรียนสำหรับประเมินนักเรียนและคะแนน"
              />
            </div>
            <div className="sm:col-span-7 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={adminAssessSearch}
                onChange={(e) => setAdminAssessSearch(e.target.value)}
                placeholder="ค้นหาชื่อนักเรียน, หน่วยการเรียนรู้, เรื่อง, รายวิชา..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:border-red-700 outline-none"
              />
            </div>
          </div>

          {adminAssessSubTab === 'kpa' && (
            <div className="space-y-6">
              {groupedKpaByClass.map((group) => {
                const passedCount = group.evaluations.filter((e) => e.passed).length;
                return (
                  <div
                    key={group.room}
                    className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-2xs"
                  >
                    <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-red-400" />
                        <span className="font-bold text-sm">ห้องเรียน {group.room}</span>
                      </div>
                      <div className="text-xs text-slate-300 font-medium tabular-nums">
                        แผนประเมิน {group.plans.length} แผน · บันทึกผล {group.evaluations.length} รายการ (ผ่าน{' '}
                        {passedCount} คน)
                      </div>
                    </div>

                    <div className="p-4 space-y-4">
                      {group.plans.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {group.plans.map((plan) => (
                            <div
                              key={plan.id}
                              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-[11px] font-semibold text-red-700">
                                    {plan.subject} · {plan.academicTerm}
                                  </div>
                                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                                    {plan.unitName ? `${plan.unitName}: ` : ''}
                                    {plan.lessonTopic || plan.planTitle}
                                  </div>
                                </div>
                                {onDeleteAssessmentPlan && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteAssessmentPlan(plan.id);
                                      showToast('ลบแผนประเมินเรียบร้อยแล้ว');
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                                    title="ลบแผนประเมินนี้"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="grid grid-cols-1 gap-1 text-[11px] text-slate-600 pt-1 border-t border-slate-200/80">
                                <div>
                                  <strong className="text-slate-800">ด้าน K:</strong>{' '}
                                  {plan.objectiveK || `เกณฑ์ความรู้ ${plan.knowledgeCriteria?.length || 0} ข้อ`}
                                </div>
                                <div>
                                  <strong className="text-slate-800">ด้าน P:</strong>{' '}
                                  {plan.objectiveP || `เกณฑ์ทักษะ ${plan.skillCriteria.length} ข้อ`}
                                </div>
                                <div>
                                  <strong className="text-slate-800">ด้าน A:</strong>{' '}
                                  {plan.objectiveA || `เกณฑ์คุณลักษณะ ${plan.affectiveCriteria.length} ข้อ`}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                            <tr>
                              <th className="p-2.5 text-center w-14">เลขที่</th>
                              <th className="p-2.5">ชื่อ - นามสกุล นักเรียน</th>
                              <th className="p-2.5 text-center">ด้าน K</th>
                              <th className="p-2.5 text-center">ด้าน P</th>
                              <th className="p-2.5 text-center">ด้าน A</th>
                              <th className="p-2.5 text-center">ระดับคุณภาพ</th>
                              <th className="p-2.5 text-center">สรุปผล</th>
                              <th className="p-2.5 text-center w-16">จัดการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 font-medium bg-white">
                            {group.evaluations.map((ev) => (
                              <tr key={ev.id} className="hover:bg-slate-50">
                                <td className="p-2.5 text-center tabular-nums text-slate-500">
                                  {ev.studentNo || '-'}
                                </td>
                                <td className="p-2.5 font-semibold text-slate-900">
                                  <div>{ev.studentName}</div>
                                  {ev.teacherNote && (
                                    <div className="text-[11px] font-normal text-slate-500">
                                      {ev.teacherNote}
                                    </div>
                                  )}
                                </td>
                                <td className="p-2.5 text-center tabular-nums">
                                  {ev.knowledgeTotal ?? 0}/{ev.knowledgeMax ?? 0}
                                </td>
                                <td className="p-2.5 text-center tabular-nums">
                                  {ev.skillTotal}/{ev.skillMax}
                                </td>
                                <td className="p-2.5 text-center tabular-nums">
                                  {ev.affectiveTotal}/{ev.affectiveMax}
                                </td>
                                <td className="p-2.5 text-center font-semibold text-slate-800">
                                  {ev.overallLevel}
                                </td>
                                <td className="p-2.5 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                      ev.passed
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : 'bg-rose-50 text-rose-800 border-rose-200'
                                    }`}
                                  >
                                    {ev.passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์'}
                                  </span>
                                </td>
                                <td className="p-2.5 text-center">
                                  {onDeleteStudentAssessment && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteStudentAssessment(ev.id);
                                        showToast('ลบรายการประเมินนักเรียนแล้ว');
                                      }}
                                      className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                                      title="ลบผลการประเมิน"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                            {group.evaluations.length === 0 && (
                              <tr>
                                <td colSpan={8} className="p-5 text-center text-slate-500">
                                  ยังไม่มีผลการประเมิน K/P/A สำหรับห้อง {group.room}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })}

              {groupedKpaByClass.length === 0 && (
                <div className="text-center py-10 text-xs text-slate-500 font-medium border border-dashed border-slate-300 rounded-2xl">
                  ยังไม่มีข้อมูลแผนการจัดการเรียนรู้หรือผลการประเมินนักเรียน
                </div>
              )}
            </div>
          )}

          {adminAssessSubTab === 'scores' && (
            <div className="space-y-6">
              {groupedScoresByClass.map((group) => {
                const roomAvg =
                  group.scores.length > 0
                    ? Math.round(
                        group.scores.reduce((sum, s) => sum + (s.score / (s.maxScore || 1)) * 100, 0) /
                          group.scores.length
                      )
                    : 0;
                return (
                  <div
                    key={group.room}
                    className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-2xs"
                  >
                    <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-red-400" />
                        <span className="font-bold text-sm">ห้องเรียน {group.room}</span>
                      </div>
                      <div className="text-xs text-slate-300 font-medium tabular-nums">
                        {group.scores.length} รายการ · ค่าเฉลี่ยห้อง {roomAvg}%
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                          <tr>
                            <th className="p-2.5 text-center w-14">เลขที่</th>
                            <th className="p-2.5">ชื่อ - นามสกุล นักเรียน</th>
                            <th className="p-2.5">รายวิชา</th>
                            <th className="p-2.5">หัวข้อคะแนน</th>
                            <th className="p-2.5 text-center">คะแนนที่ได้</th>
                            <th className="p-2.5 text-center">ร้อยละ</th>
                            <th className="p-2.5 text-center w-16">จัดการ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-medium bg-white">
                          {group.scores.map((sc) => {
                            const pct = Math.round((sc.score / (sc.maxScore || 1)) * 100);
                            return (
                              <tr key={sc.id} className="hover:bg-slate-50">
                                <td className="p-2.5 text-center tabular-nums text-slate-500">
                                  {sc.studentNo || '-'}
                                </td>
                                <td className="p-2.5 font-semibold text-slate-900">{sc.studentName}</td>
                                <td className="p-2.5 text-slate-700">{sc.subject}</td>
                                <td className="p-2.5 text-slate-800">{sc.title}</td>
                                <td className="p-2.5 text-center font-bold text-emerald-700 tabular-nums">
                                  {sc.score} / {sc.maxScore}
                                </td>
                                <td className="p-2.5 text-center tabular-nums font-semibold">
                                  {pct}%
                                </td>
                                <td className="p-2.5 text-center">
                                  {onDeleteSubjectScore && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteSubjectScore(sc.id);
                                        showToast('ลบรายการคะแนนเก็บแล้ว');
                                      }}
                                      className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                                      title="ลบรายการคะแนน"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                          {group.scores.length === 0 && (
                            <tr>
                              <td colSpan={7} className="p-5 text-center text-slate-500">
                                ยังไม่มีข้อมูลคะแนนเก็บสำหรับห้อง {group.room}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}

              {groupedScoresByClass.length === 0 && (
                <div className="text-center py-10 text-xs text-slate-500 font-medium border border-dashed border-slate-300 rounded-2xl">
                  ยังไม่มีข้อมูลคะแนนเก็บรายวิชาในระบบ
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 6: REPORTS (ออกรายงานสรุป)
          ========================================================= */}
      {activeTab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <Printer className="w-5 h-5 text-red-700" />
                <span>ออกรายงานสรุปข้อมูลทั้งระบบ</span>
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                ส่งออกรายงานสรุปภาพรวมทั้งหมดเป็น PDF (รวมผู้ใช้ ชิ้นงาน การบ้าน ตารางสอน คะแนน และประเมิน K/P/A) หรือ CSV / Word
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>ดาวน์โหลด CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportWordDoc}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                <span>ส่งออก Word (.doc)</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(true)}
                className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                <span>ดูตัวอย่างสรุปทั้งระบบ</span>
              </button>
              <button
                type="button"
                onClick={handleExportFullSystemPdf}
                disabled={isExportingPdf}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isExportingPdf ? 'กำลังสร้าง PDF...' : 'ส่งออก PDF (สรุปทั้งระบบ)'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: 'overview', label: '1. ภาพรวมทั้งหมด', count: homeworkList.length + subjectScores.length + studentAssessments.length },
              { id: 'homework', label: '2. รายการส่งการบ้าน', count: homeworkList.length },
              { id: 'scores', label: '3. คะแนนเก็บรายวิชา', count: subjectScores.length },
              { id: 'assessments', label: '4. ผลประเมิน K/P/A', count: studentAssessments.length },
            ].map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setReportType(rep.id as 'overview' | 'homework' | 'scores' | 'assessments')}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                  reportType === rep.id
                    ? 'bg-red-700 text-white border-red-800 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold leading-snug">{rep.label}</div>
                <div
                  className={`text-[11px] font-medium mt-1 tabular-nums ${
                    reportType === rep.id ? 'text-red-100' : 'text-slate-500'
                  }`}
                >
                  {rep.count} รายการ
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-red-700 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 shrink-0">กรองตามห้องเรียน:</span>
              <div className="w-full sm:w-56">
                <ModernSelect
                  size="sm"
                  value={reportClassFilter || 'all'}
                  onChange={(val) => setReportClassFilter(val === 'all' ? '' : val)}
                  options={[
                    { value: 'all', label: 'ทุกห้องเรียน' },
                    ...availableClasses.map((c) => ({ value: c, label: c })),
                  ]}
                  ariaLabel="กรองรายงานตามห้องเรียน"
                />
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              พบข้อมูล {reportType === 'overview' ? overviewStudents.length : reportStats.total} รายการ
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-800">
                {reportType === 'overview' && (
                  <tr>
                    <th className="p-3 text-center w-12">ลำดับ</th>
                    <th className="p-3">ชื่อ - นามสกุล นักเรียน</th>
                    <th className="p-3 text-center">ห้อง/เลขที่</th>
                    <th className="p-3 text-center">การบ้าน (ตรวจแล้ว)</th>
                    <th className="p-3 text-center">คะแนนเก็บเฉลี่ย</th>
                    <th className="p-3 text-center">ประเมิน K/P/A</th>
                    <th className="p-3 text-center">สรุปผล</th>
                  </tr>
                )}
                {reportType === 'homework' && (
                  <tr>
                    <th className="p-3 text-center w-12">ลำดับ</th>
                    <th className="p-3">ชื่อ - นามสกุล นักเรียน</th>
                    <th className="p-3 text-center">ห้อง/เลขที่</th>
                    <th className="p-3">ชิ้นงาน / การบ้าน</th>
                    <th className="p-3 text-center">วิชา</th>
                    <th className="p-3 text-center">คะแนน</th>
                    <th className="p-3 text-center">สถานะ</th>
                  </tr>
                )}
                {reportType === 'scores' && (
                  <tr>
                    <th className="p-3 text-center w-12">ลำดับ</th>
                    <th className="p-3">ชื่อ - นามสกุล นักเรียน</th>
                    <th className="p-3 text-center">ห้อง/เลขที่</th>
                    <th className="p-3">วิชา</th>
                    <th className="p-3">หัวข้อคะแนน</th>
                    <th className="p-3 text-center">คะแนนที่ได้</th>
                  </tr>
                )}
                {reportType === 'assessments' && (
                  <tr>
                    <th className="p-3 text-center w-12">ลำดับ</th>
                    <th className="p-3">ชื่อ - นามสกุล นักเรียน</th>
                    <th className="p-3 text-center">ห้องเรียน</th>
                    <th className="p-3 text-center">ด้าน K</th>
                    <th className="p-3 text-center">ด้าน P</th>
                    <th className="p-3 text-center">ด้าน A</th>
                    <th className="p-3 text-center">ระดับคุณภาพ</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium bg-white">
                {reportType === 'overview' &&
                  overviewStudents.map((st, i) => (
                    <tr key={st.id || i} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 text-center font-mono tabular-nums text-slate-500">{i + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 flex items-center gap-2">
                        <AvatarDisplay avatar={st.avatar} className="w-6 h-6 inline-block" />
                        <span>{st.name}</span>
                      </td>
                      <td className="p-3 text-center text-slate-700 tabular-nums">
                        {st.classRoom} ({st.studentNo})
                      </td>
                      <td className="p-3 text-center tabular-nums">
                        {st.hwTotal} งาน ({st.hwGraded} ตรวจแล้ว)
                      </td>
                      <td className="p-3 text-center tabular-nums font-semibold">
                        {st.avgScorePct}% ({st.scoreCount} รายการ)
                      </td>
                      <td className="p-3 text-center">{st.latestAssessLevel}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            st.statusLabel === 'ดีเยี่ยม'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : st.statusLabel === 'ผ่านเกณฑ์'
                              ? 'bg-slate-100 text-slate-800 border-slate-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {st.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}

                {reportType === 'homework' &&
                  homeworkList
                    .filter((h) => isClassMatched(h.studentClass))
                    .map((h, i) => (
                      <tr key={h.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 text-center font-mono tabular-nums text-slate-500">{i + 1}</td>
                        <td className="p-3 font-semibold text-slate-900">{h.studentName}</td>
                        <td className="p-3 text-center text-slate-700 tabular-nums">
                          {h.studentClass} ({h.studentNo || '-'})
                        </td>
                        <td className="p-3 text-slate-800">{h.title}</td>
                        <td className="p-3 text-center text-slate-600">{h.subject || '-'}</td>
                        <td className="p-3 text-center font-semibold text-emerald-700 tabular-nums">
                          {h.score ?? '-'} / {h.maxScore ?? 10}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              h.status === 'graded'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {h.status === 'graded' ? 'ตรวจแล้ว' : 'รอตรวจ'}
                          </span>
                        </td>
                      </tr>
                    ))}

                {reportType === 'scores' &&
                  subjectScores
                    .filter((s) => isClassMatched(s.studentClass))
                    .map((s, i) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 text-center font-mono tabular-nums text-slate-500">{i + 1}</td>
                        <td className="p-3 font-semibold text-slate-900">{s.studentName}</td>
                        <td className="p-3 text-center text-slate-700 tabular-nums">
                          {s.studentClass} ({s.studentNo || '-'})
                        </td>
                        <td className="p-3 text-slate-700">{s.subject}</td>
                        <td className="p-3 text-slate-800">{s.title}</td>
                        <td className="p-3 text-center font-semibold text-emerald-700 tabular-nums">
                          {s.score} / {s.maxScore}
                        </td>
                      </tr>
                    ))}

                {reportType === 'assessments' &&
                  studentAssessments
                    .filter((a) => isClassMatched(a.studentClass))
                    .map((a, i) => (
                      <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 text-center font-mono tabular-nums text-slate-500">{i + 1}</td>
                        <td className="p-3 font-semibold text-slate-900">{a.studentName}</td>
                        <td className="p-3 text-center text-slate-700">{a.studentClass}</td>
                        <td className="p-3 text-center tabular-nums">
                          {a.knowledgeTotal ?? 0} / {a.knowledgeMax ?? 0}
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          {a.skillTotal} / {a.skillMax}
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          {a.affectiveTotal} / {a.affectiveMax}
                        </td>
                        <td className="p-3 text-center font-semibold text-slate-900">
                          {a.overallLevel}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {/* Bar Chart Summary */}
          <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-red-700" />
              <span>แผนภูมิแท่งสรุปผล</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              {currentChartBars.map((bar) => (
                <div key={bar.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>{bar.shortLabel}</span>
                    <span className="tabular-nums text-slate-900">{bar.displayValue}</span>
                  </div>
                  <div className="w-full h-2.5 bg-white border border-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bar.barColor}`}
                      style={{ width: `${Math.max(4, Math.min(100, bar.value))}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">{bar.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          PRINTABLE FULL-SYSTEM SUMMARY PREVIEW MODAL
          ========================================================= */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-5xl w-full p-6 border border-slate-200 shadow-xl my-6 max-h-[92vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 mb-5 print:hidden">
              <h3 className="font-bold text-base sm:text-lg text-slate-900">
                ตัวอย่างรายงานสรุปข้อมูลภาพรวมทั้งระบบ
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportFullSystemPdf}
                  disabled={isExportingPdf}
                  className="px-4 py-1.5 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isExportingPdf ? 'กำลังสร้าง PDF...' : 'ดาวน์โหลด PDF ทั้งระบบ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>สั่งพิมพ์</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-6 text-slate-950 text-sm">
              <div className="text-center space-y-1">
                <div className="flex justify-center">
                  <ThaiGarudaEmblem className="w-14 h-14 text-slate-950" />
                </div>
                <h1 className="text-xl font-bold">รายงานสรุปข้อมูลภาพรวมทั้งระบบ</h1>
              </div>

              <div className="border-b-2 border-slate-900 pb-3 text-xs sm:text-sm space-y-1">
                <div>
                  <b>ขอบเขตข้อมูล:</b> {reportClassFilter || 'ทุกห้องเรียนทั้งระบบ'} · <b>วันที่:</b>{' '}
                  {new Date().toLocaleDateString('th-TH', { dateStyle: 'long' })}
                </div>
                <div>
                  <b>ผู้จัดทำ:</b> {currentUser.name} ({adminUsername})
                </div>
              </div>

              {/* Executive KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-600">ผู้ใช้งานทั้งหมด</div>
                  <div className="font-bold text-base tabular-nums">
                    {kpis.totalUsers} คน (นร. {kpis.studentCount} · ครู {kpis.teacherCount})
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-600">ชิ้นงาน & การส่งการบ้าน</div>
                  <div className="font-bold text-base tabular-nums">
                    {kpis.activeTasks} ชิ้นงาน · {kpis.totalHomeworks} ส่งแล้ว ({kpis.hwGradedPercent}%)
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-600">ตารางสอน · คะแนน · K/P/A</div>
                  <div className="font-bold text-base tabular-nums">
                    {kpis.teachingScheduleCount} คาบ · {kpis.subjectScoreCount} คะแนน · {studentAssessments.length} ประเมิน
                  </div>
                </div>
              </div>

              {/* Overview Students Table */}
              <div>
                <h4 className="font-bold text-sm mb-2">
                  สรุปผลสัมฤทธิ์นักเรียนรายบุคคล ({overviewStudents.length} คน)
                </h4>
                <div className="overflow-x-auto border border-slate-300 rounded-xl">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 font-bold">
                      <tr>
                        <th className="p-2 text-center">ลำดับ</th>
                        <th className="p-2 text-left">ชื่อ - นามสกุล</th>
                        <th className="p-2 text-center">ห้อง/เลขที่</th>
                        <th className="p-2 text-center">การบ้าน</th>
                        <th className="p-2 text-center">คะแนนเฉลี่ย</th>
                        <th className="p-2 text-center">K/P/A</th>
                        <th className="p-2 text-center">สถานะ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {overviewStudents.map((st, idx) => (
                        <tr key={st.id || idx}>
                          <td className="p-2 text-center tabular-nums">{idx + 1}</td>
                          <td className="p-2 font-semibold">{st.name}</td>
                          <td className="p-2 text-center tabular-nums">
                            {st.classRoom} ({st.studentNo})
                          </td>
                          <td className="p-2 text-center tabular-nums">
                            {st.hwTotal} งาน ({st.hwGraded} ตรวจแล้ว)
                          </td>
                          <td className="p-2 text-center tabular-nums">{st.avgScorePct}%</td>
                          <td className="p-2 text-center">{st.latestAssessLevel}</td>
                          <td className="p-2 text-center font-semibold">{st.statusLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODALS: HOMEWORK / USER / TASK
          ========================================================= */}
      {isHwModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveHomework}
            className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100">
              {editingHw ? 'แก้ไขข้อมูลการส่งการบ้าน' : 'เพิ่มรายการส่งการบ้านใหม่'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อนักเรียน *</label>
                <input
                  type="text"
                  value={hwStudentName}
                  onChange={(e) => setHwStudentName(e.target.value)}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ชั้นเรียน</label>
                  <input
                    type="text"
                    value={hwClass}
                    onChange={(e) => setHwClass(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เลขที่</label>
                  <input
                    type="text"
                    value={hwStudentNo}
                    onChange={(e) => setHwStudentNo(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ชิ้นงาน/หัวข้องาน *</label>
                <input
                  type="text"
                  value={hwTitle}
                  onChange={(e) => setHwTitle(e.target.value)}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">คะแนน</label>
                  <input
                    type="number"
                    value={hwScore}
                    onChange={(e) => setHwScore(Number(e.target.value))}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เต็ม</label>
                  <input
                    type="number"
                    value={hwMaxScore}
                    onChange={(e) => setHwMaxScore(Number(e.target.value))}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">สถานะ</label>
                  <ModernSelect
                    size="sm"
                    value={hwStatus}
                    onChange={(val) => setHwStatus(val as HomeworkStatus)}
                    searchable={false}
                    options={[
                      { value: 'graded', label: 'ตรวจแล้ว' },
                      { value: 'pending', label: 'รอตรวจ' },
                    ]}
                    ariaLabel="เลือกสถานะการตรวจ"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ความเห็นครู</label>
                <textarea
                  value={hwFeedback}
                  onChange={(e) => setHwFeedback(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsHwModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl shadow-xs cursor-pointer transition-colors"
              >
                บันทึกการบ้าน
              </button>
            </div>
          </form>
        </div>
      )}

      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUser}
            className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100">
              {editingUser ? 'แก้ไขข้อมูลผู้ใช้งาน' : 'เพิ่มผู้ใช้งานใหม่'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อ-สกุล *</label>
                <input
                  type="text"
                  value={formUserName}
                  onChange={(e) => setFormUserName(e.target.value)}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">อีเมล / ชื่อผู้ใช้</label>
                  <input
                    type="text"
                    value={formUserEmail}
                    onChange={(e) => setFormUserEmail(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">รหัสผ่าน</label>
                  <input
                    type="text"
                    value={formUserPassword}
                    onChange={(e) => setFormUserPassword(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium font-mono text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">สิทธิ์</label>
                  <ModernSelect
                    size="sm"
                    value={formUserRole}
                    onChange={(val) => setFormUserRole(val as UserRole)}
                    searchable={false}
                    options={[
                      { value: 'student', label: 'นักเรียน' },
                      { value: 'teacher', label: 'คุณครู' },
                      { value: 'admin', label: 'ผู้ดูแลระบบ' },
                    ]}
                    ariaLabel="เลือกสิทธิ์ผู้ใช้งาน"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ชั้น</label>
                  <input
                    type="text"
                    value={formUserGradeLevel}
                    onChange={(e) => setFormUserGradeLevel(e.target.value)}
                    placeholder="เช่น ม.2"
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ห้อง</label>
                  <input
                    type="text"
                    value={formUserRoom}
                    onChange={(e) => setFormUserRoom(e.target.value)}
                    placeholder="เช่น 1"
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เลขที่</label>
                  <input
                    type="text"
                    value={formUserNo}
                    onChange={(e) => setFormUserNo(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900 tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เบอร์โทร</label>
                  <input
                    type="tel"
                    value={formUserPhone}
                    onChange={(e) => setFormUserPhone(e.target.value)}
                    placeholder="เช่น 081-234-5678"
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">โรงเรียน</label>
                  <input
                    type="text"
                    value={formUserSchoolName}
                    onChange={(e) => setFormUserSchoolName(e.target.value)}
                    placeholder="ระบุชื่อโรงเรียน/องค์กร"
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl shadow-xs cursor-pointer transition-colors"
              >
                บันทึกผู้ใช้
              </button>
            </div>
          </form>
        </div>
      )}

      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTask}
            className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100">
              {editingTask ? 'แก้ไขชิ้นงาน/ภาระงาน' : 'เพิ่มชิ้นงาน/ภาระงานใหม่'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อชิ้นงาน *</label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">วิชา</label>
                  <input
                    type="text"
                    value={taskSubject}
                    onChange={(e) => setTaskSubject(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">กลุ่มเป้าหมาย (ห้อง)</label>
                  <input
                    type="text"
                    value={taskTargetClass}
                    onChange={(e) => setTaskTargetClass(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">คำอธิบายงาน</label>
                <textarea
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">วันกำหนดส่ง</label>
                  <ModernDatePicker
                    value={toIsoInputDate(taskDueDate)}
                    onChange={(isoDate) =>
                      setTaskDueDate(combineDateAndTime(isoDate, extractInputTime(taskDueDate, '23:59')))
                    }
                    ariaLabel="เลือกวันกำหนดส่ง"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เวลาสิ้นสุด</label>
                  <ModernTimePicker
                    value={extractInputTime(taskDueDate, '23:59')}
                    onChange={(timeStr) =>
                      setTaskDueDate(combineDateAndTime(toIsoInputDate(taskDueDate), timeStr))
                    }
                    ariaLabel="เลือกเวลาสิ้นสุด"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">คะแนนเต็ม</label>
                  <input
                    type="number"
                    value={taskMaxScore}
                    onChange={(e) => setTaskMaxScore(Number(e.target.value))}
                    className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 outline-none text-xs font-medium text-slate-900 tabular-nums"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl shadow-xs cursor-pointer transition-colors"
              >
                บันทึกชิ้นงาน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
