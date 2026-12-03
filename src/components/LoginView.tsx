import React, { useState, useEffect } from 'react';
import { UserProfile, UserRole, StudentRecord } from '../types';
import { triggerFestiveConfetti } from '../utils/confetti';
import { GoogleIcon } from './GoogleIcon';
import { ModernSelect } from './ModernControls';
import { safeGetItem, safeSetItem } from '../utils/storage';
import { auth, googleProvider, signInWithPopup, getRedirectResult } from '../firebase';
import {
  saveUserProfileToFirestore,
  saveStudentRecordToFirestore,
  findExistingUserInFirestore,
  normalizeIdentity,
} from '../services/firebaseSync';
import { parseThaiName, saveStudentRegistration } from '../services/googleSheetsService';
import appletConfig from '../../firebase-applet-config.json';
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
  GraduationCap,
  UserCheck,
  Plus,
  X,
  ArrowRight,
  ArrowLeft,
  LogOut,
  CheckCircle,
  User,
  Phone,
  Building2,
  Hash,
  Layers,
  Save,
} from 'lucide-react';

interface LoginViewProps {
  onLogin: (user: UserProfile) => void;
  onGoogleSignIn?: () => void | Promise<void>;
  initialRole?: UserRole;
  studentRecords?: StudentRecord[];
  registeredUsers?: UserProfile[];
  onRegisterStudent?: (record: StudentRecord, user: UserProfile) => void;
  onOpenCloudModal?: () => void;
}

interface PendingGoogleUser {
  email: string;
  name?: string;
  photoURL?: string;
  uid?: string;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onGoogleSignIn,
  initialRole = 'student',
  studentRecords = [],
  registeredUsers = [],
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<PendingGoogleUser | null>(null);
  const [onboardingStep, setOnboardingStep] = useState<'role' | 'details'>('role');
  const [regName, setRegName] = useState<string>('');
  const [regStudentNo, setRegStudentNo] = useState<string>('');
  const [regGradeLevel, setRegGradeLevel] = useState<string>('');
  const [regRoom, setRegRoom] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regSchoolName, setRegSchoolName] = useState<string>('');
  const [, setRememberedVersion] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  // Google Account Chooser Modal State (Fallback สำหรับหน้าพรีวิวที่บล็อก Popup หรือโดเมน GitHub)
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState<boolean>(false);
  const [googlePickerEmail, setGooglePickerEmail] = useState<string>('');
  const [googlePickerName, setGooglePickerName] = useState<string>('');
  const [showCustomEmailInput, setShowCustomEmailInput] = useState<boolean>(false);
  const [isUnauthorizedDomain, setIsUnauthorizedDomain] = useState<boolean>(false);
  const [copiedDomain, setCopiedDomain] = useState<boolean>(false);
  const [showDomainTip, setShowDomainTip] = useState<boolean>(false);

  const isAuthBridgeMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('google_auth_bridge') === '1';
  const currentHostname =
    typeof window !== 'undefined' ? window.location.hostname : 'localhost';

  /** ดึงรายชื่อบัญชีที่เคยเข้าสู่ระบบเฉพาะบนอุปกรณ์/เบราว์เซอร์เครื่องนี้ */
  const getDeviceGoogleAccounts = (): UserProfile[] => {
    const deviceList = safeGetItem<UserProfile[]>('hw_box_device_google_accounts', []);
    const lastGoogle = safeGetItem<UserProfile | null>('hw_box_saved_google_user', null);
    const map = new Map<string, UserProfile>();

    const addIfValid = (u?: UserProfile | null) => {
      if (!u || !u.name || !u.role || !u.googleEmail) return;
      const cleanEmail = u.googleEmail.trim().toLowerCase();
      const expectedGoogleId = `google-${cleanEmail.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
      if (u.id !== expectedGoogleId) return;
      map.set(expectedGoogleId, { ...u, id: expectedGoogleId, googleEmail: cleanEmail });
    };

    if (Array.isArray(deviceList)) deviceList.forEach(addIfValid);
    addIfValid(lastGoogle);
    return Array.from(map.values());
  };

  const saveDeviceGoogleAccount = (profile: UserProfile) => {
    if (!profile.googleEmail) return;
    const current = getDeviceGoogleAccounts();
    const cleanEmail = profile.googleEmail.trim().toLowerCase();
    const filtered = current.filter(
      (u) => u.googleEmail?.trim().toLowerCase() !== cleanEmail
    );
    safeSetItem('hw_box_device_google_accounts', [profile, ...filtered]);
  };

  const removeDeviceGoogleAccount = (emailToRemove: string) => {
    const clean = emailToRemove.trim().toLowerCase();
    const current = getDeviceGoogleAccounts().filter(
      (u) => u.googleEmail?.trim().toLowerCase() !== clean
    );
    safeSetItem('hw_box_device_google_accounts', current);
    const lastGoogle = safeGetItem<UserProfile | null>('hw_box_saved_google_user', null);
    if (lastGoogle?.googleEmail?.trim().toLowerCase() === clean) {
      safeSetItem('hw_box_saved_google_user', current[0] || null);
    }
    if (current.length === 0) {
      setShowCustomEmailInput(true);
    }
    setRememberedVersion((v) => v + 1);
  };

  /** ดึงรายชื่อบัญชีทั้งหมดที่เคยเข้าสู่ระบบไว้แล้ว (รวมทั้งจาก Cloud Firestore และในเครื่อง เพื่อตรวจสอบบทบาทซ้ำ) */
  const getCombinedRegisteredUsers = (): UserProfile[] => {
    const localSavedList = safeGetItem<UserProfile[]>('hw_box_registered_users', []);
    const lastGoogle = safeGetItem<UserProfile | null>('hw_box_saved_google_user', null);
    const map = new Map<string, UserProfile>();

    const addIfValid = (u?: UserProfile | null) => {
      if (!u || !u.name || !u.role) return;
      if (u.id === 'std-01' && u.name === 'เด็กชายสมชาย สายวิทย์' && !u.googleEmail) return;
      if (u.googleEmail) {
        const expectedGoogleId = `google-${u.googleEmail.trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '-')}`;
        if (u.id.startsWith('std-') || u.id.startsWith('tch-') || (u.id.startsWith('google-') && u.id !== expectedGoogleId)) {
          return;
        }
      }
      map.set(u.id, u);
    };

    registeredUsers.forEach(addIfValid);
    if (Array.isArray(localSavedList)) localSavedList.forEach(addIfValid);
    addIfValid(lastGoogle);

    return Array.from(map.values());
  };

  const persistRegisteredUserLocally = (profile: UserProfile) => {
    const current = getCombinedRegisteredUsers();
    const normName = normalizeIdentity(profile.name);
    const normEmail = normalizeIdentity(profile.googleEmail || profile.usernameOrEmail);
    const filtered = current.filter((u) => {
      if (u.id === profile.id) return false;
      const uEmail = normalizeIdentity(u.googleEmail || u.usernameOrEmail);
      if (normEmail) {
        return uEmail !== normEmail;
      }
      return !(!uEmail && normName && normalizeIdentity(u.name) === normName);
    });
    safeSetItem('hw_box_registered_users', [profile, ...filtered]);
  };

  const getRoleLabel = (r: UserRole) =>
    r === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : r === 'teacher' ? 'คุณครูผู้สอน' : 'นักเรียน';

  /** ตรวจสอบบัญชี Google หลังเข้าสู่ระบบ: หากเคยใช้งานแล้วเข้าสู่ระบบทันที หากเป็นบัญชีใหม่ให้ไปเลือกบทบาท */
  const handleGoogleSuccess = async (googleUser: PendingGoogleUser) => {
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = googleUser.email.trim().toLowerCase();
    const emailPrefix = cleanEmail.split('@')[0];
    const cleanEmailId = cleanEmail.replace(/[^a-zA-Z0-9_-]/g, '-');

    try {
      const localUsers = [
        ...getCombinedRegisteredUsers(),
        ...getDeviceGoogleAccounts(),
      ];
      const existingAccount = await findExistingUserInFirestore({
        uid: googleUser.uid,
        email: cleanEmail,
        localUsers,
      });

      if (existingAccount && existingAccount.role) {
        const userEffectiveRole = existingAccount.role;

        const restoredProfile: UserProfile = {
          ...existingAccount,
          id: `google-${cleanEmailId}`,
          name: existingAccount.name?.trim() || googleUser.name?.trim() || emailPrefix,
          avatar:
            existingAccount.avatar && !existingAccount.avatar.startsWith('http')
              ? existingAccount.avatar
              : googleUser.photoURL || existingAccount.avatar,
          googleEmail: cleanEmail,
          usernameOrEmail: cleanEmail,
          role: userEffectiveRole,
        };

        await saveUserProfileToFirestore(restoredProfile).catch(() => {});
        safeSetItem('hw_box_saved_google_user', restoredProfile);
        safeSetItem('hw_box_user', restoredProfile);
        safeSetItem('hw_box_logged_in', 'true');
        saveDeviceGoogleAccount(restoredProfile);
        persistRegisteredUserLocally(restoredProfile);

        if (userEffectiveRole === 'student') {
          const { firstName, lastName } = parseThaiName(restoredProfile.name);
          saveStudentRegistration({
            id: restoredProfile.id,
            registeredAt: new Date().toLocaleString('th-TH'),
            firstName,
            lastName,
            fullName: restoredProfile.name,
            studentNo: restoredProfile.studentNo || '01',
            studentIdCode: restoredProfile.studentIdCode || `STD-${emailPrefix.slice(0, 6).toUpperCase()}`,
            classRoom: restoredProfile.classRoom,
          });
        }

        setSuccessMessage(`เข้าสู่ระบบสำเร็จ ยินดีต้อนรับ ${restoredProfile.name} (${getRoleLabel(userEffectiveRole)})`);
        triggerFestiveConfetti();
        setIsLoading(false);
        onLogin(restoredProfile);
        return;
      }
    } catch (e) {
      console.warn('Firestore profile lookup notice:', e);
    }

    // บัญชีใหม่ที่ยังไม่เคยกำหนดบทบาทมาก่อน -> แสดงหน้าเลือกบทบาทหลังเข้าสู่ระบบ
    setPendingGoogleUser({
      email: cleanEmail,
      name: googleUser.name?.trim() || emailPrefix,
      photoURL: googleUser.photoURL,
      uid: googleUser.uid,
    });
    setSelectedRole('student');
    setOnboardingStep('role');
    setRegName(googleUser.name?.trim() || '');
    setRegStudentNo('');
    setRegGradeLevel('');
    setRegRoom('');
    setRegPhone('');
    setRegSchoolName('');
    setIsLoading(false);
  };

  const buildClassRoomString = (grade: string, room: string, role: UserRole): string => {
    const g = grade.trim();
    const r = room.trim();
    if (g && r) {
      if (r.includes('/') || r.startsWith(g)) return r;
      if (r.startsWith('ห้อง')) return `${g} ${r}`;
      return `${g}/${r}`;
    }
    if (r) return r.startsWith('ห้อง') ? r : `ห้อง ${r}`;
    if (g) return g;
    if (role === 'admin') return 'ส่วนกลาง (Admin)';
    if (role === 'teacher') return 'ทุกห้อง';
    return 'ห้อง 1';
  };

  /** ขั้นตอนที่ 1 -> ไปยังหน้าต่างกรอกข้อมูลส่วนตัวหลังเลือกบทบาท */
  const handleProceedToProfileForm = (chosenRole: UserRole) => {
    if (!pendingGoogleUser) return;
    setErrorMessage('');
    const cleanEmail = pendingGoogleUser.email.trim().toLowerCase();

    if (!regName.trim()) {
      setRegName(pendingGoogleUser.name?.trim() || cleanEmail.split('@')[0]);
    }
    setOnboardingStep('details');
  };

  /** ขั้นตอนที่ 2: บันทึกข้อมูลส่วนตัวทั้งหมดและเข้าสู่ระบบเพื่อใช้งานทันที */
  const handleConfirmNewUserRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleUser) return;
    setErrorMessage('');
    setSuccessMessage('');

    const chosenRole = selectedRole;
    const cleanEmail = pendingGoogleUser.email.trim().toLowerCase();
    const emailPrefix = cleanEmail.split('@')[0];
    const cleanEmailId = cleanEmail.replace(/[^a-zA-Z0-9_-]/g, '-');

    const cleanName = regName.trim();
    const cleanNo = regStudentNo.trim();
    const cleanGrade = regGradeLevel.trim();
    const cleanRoom = regRoom.trim();
    const cleanPhone = regPhone.trim();
    const cleanSchool = regSchoolName.trim();

    if (!cleanName) {
      setErrorMessage('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (chosenRole === 'student' && !cleanNo) {
      setErrorMessage('กรุณากรอกเลขที่');
      return;
    }
    if (chosenRole === 'student' && (!cleanGrade || !cleanRoom)) {
      setErrorMessage('กรุณากรอกชั้นและห้องเรียน');
      return;
    }
    if (!cleanPhone) {
      setErrorMessage('กรุณากรอกเบอร์โทรศัพท์');
      return;
    }
    if (!cleanSchool) {
      setErrorMessage('กรุณากรอกชื่อโรงเรียน');
      return;
    }

    setIsLoading(true);
    const profileDocId = `google-${cleanEmailId}`;
    const existingRecord = studentRecords.find(
      (s) => s.id === profileDocId || (pendingGoogleUser.uid && s.id === pendingGoogleUser.uid)
    );

    const isAdmin = chosenRole === 'admin';
    const isTeacher = chosenRole === 'teacher';
    const resolvedClassRoom = buildClassRoomString(cleanGrade, cleanRoom, chosenRole);

    const userProfile: UserProfile = {
      id: profileDocId,
      name: cleanName,
      role: chosenRole,
      onboardingCompleted: true,
      classRoom: resolvedClassRoom,
      gradeLevel: cleanGrade || undefined,
      room: cleanRoom || undefined,
      studentNo: cleanNo || (isAdmin ? 'Admin' : isTeacher ? '-' : '01'),
      phone: cleanPhone,
      schoolName: cleanSchool,
      studentIdCode:
        isAdmin || isTeacher
          ? undefined
          : existingRecord?.studentIdCode || `STD-${emailPrefix.slice(0, 6).toUpperCase()}`,
      teacherIdCode: isTeacher ? `TCH-${emailPrefix.slice(0, 5).toUpperCase()}` : undefined,
      subjectDepartment: isAdmin
        ? 'กลุ่มบริหารงานวิชาการและวัดผล'
        : isTeacher
        ? 'กลุ่มสาระการเรียนรู้'
        : undefined,
      avatar:
        pendingGoogleUser.photoURL ||
        (isAdmin ? 'admin-shield' : isTeacher ? 'teacher-female-glasses' : 'student-boy-glasses'),
      totalStars: isAdmin ? 999 : isTeacher ? 0 : (existingRecord?.totalStars ?? 100),
      unlockedStickers: isAdmin
        ? ['all']
        : isTeacher
        ? []
        : existingRecord?.unlockedStickers || ['first-step'],
      googleEmail: cleanEmail,
      usernameOrEmail: cleanEmail,
    };

    try {
      await saveUserProfileToFirestore(userProfile).catch((err) =>
        console.warn('Firestore sync warning:', err)
      );

      safeSetItem('hw_box_saved_google_user', userProfile);
      safeSetItem('hw_box_user', userProfile);
      safeSetItem('hw_box_logged_in', 'true');
      saveDeviceGoogleAccount(userProfile);
      persistRegisteredUserLocally(userProfile);

      if (chosenRole === 'student') {
        const newStudentRecord: StudentRecord = {
          id: userProfile.id,
          name: userProfile.name,
          classRoom: userProfile.classRoom,
          studentNo: userProfile.studentNo,
          studentIdCode: userProfile.studentIdCode || `STD-${emailPrefix.slice(0, 6).toUpperCase()}`,
          avatar: userProfile.avatar,
          totalStars: userProfile.totalStars,
          unlockedStickers: userProfile.unlockedStickers,
          awardedBadges: existingRecord?.awardedBadges || [],
          homeworkCount: existingRecord?.homeworkCount || 0,
          quizScores: existingRecord?.quizScores || {},
        };
        await saveStudentRecordToFirestore(newStudentRecord).catch(() => {});

        const { firstName, lastName } = parseThaiName(userProfile.name);
        saveStudentRegistration({
          id: userProfile.id,
          registeredAt: new Date().toLocaleString('th-TH'),
          firstName,
          lastName,
          fullName: userProfile.name,
          studentNo: userProfile.studentNo || '01',
          studentIdCode: userProfile.studentIdCode || `STD-${emailPrefix.slice(0, 6).toUpperCase()}`,
          classRoom: userProfile.classRoom,
        });
      }

      setSuccessMessage(`ยินดีต้อนรับ ${userProfile.name} (${getRoleLabel(chosenRole)})`);
      triggerFestiveConfetti();
      setPendingGoogleUser(null);
      onLogin(userProfile);
    } catch (err) {
      console.warn('Login storage warning:', err);
      setPendingGoogleUser(null);
      onLogin(userProfile);
    } finally {
      setIsLoading(false);
    }
  };

  // รองรับกรณีกลับมาจากหน้า Redirect บนมือถือหรือแท็บเล็ต และรับข้อมูลจากหน้าต่าง Google Auth Bridge
  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user?.email) {
          if (isAuthBridgeMode && window.opener) {
            window.opener.postMessage(
              {
                type: 'TASKHUB_GOOGLE_AUTH_SUCCESS',
                user: {
                  email: result.user.email,
                  name: result.user.displayName || undefined,
                  photoURL: result.user.photoURL || undefined,
                  uid: result.user.uid,
                },
              },
              '*'
            );
            window.close();
            return;
          }
          setIsLoading(true);
          handleGoogleSuccess({
            email: result.user.email,
            name: result.user.displayName || undefined,
            photoURL: result.user.photoURL || undefined,
            uid: result.user.uid,
          });
        }
      })
      .catch(() => {});

    const handleBridgeMessage = (event: MessageEvent) => {
      if (event.data?.type === 'TASKHUB_GOOGLE_AUTH_SUCCESS' && event.data?.user?.email) {
        setIsGooglePickerOpen(false);
        setIsLoading(true);
        handleGoogleSuccess(event.data.user);
      }
    };
    window.addEventListener('message', handleBridgeMessage);
    return () => window.removeEventListener('message', handleBridgeMessage);
  }, []);

  /** ปุ่มหลัก: เข้าสู่ระบบด้วย Google */
  const handleRealGoogleSignIn = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (onGoogleSignIn) {
      try {
        setIsLoading(true);
        await onGoogleSignIn();
      } catch (err: any) {
        console.warn('Google sign-in notice:', err);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;

      if (fbUser?.email) {
        if (isAuthBridgeMode && window.opener) {
          window.opener.postMessage(
            {
              type: 'TASKHUB_GOOGLE_AUTH_SUCCESS',
              user: {
                email: fbUser.email,
                name: fbUser.displayName || undefined,
                photoURL: fbUser.photoURL || undefined,
                uid: fbUser.uid,
              },
            },
            '*'
          );
          window.close();
          return;
        }
        await handleGoogleSuccess({
          email: fbUser.email,
          name: fbUser.displayName || undefined,
          photoURL: fbUser.photoURL || undefined,
          uid: fbUser.uid,
        });
        return;
      }
      throw new Error('บัญชี Google นี้ไม่มีอีเมลที่ใช้งานได้');
    } catch (err: any) {
      console.warn('Firebase signInWithPopup notice:', err?.code || err);
      setIsLoading(false);

      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        return;
      }

      if (err?.code === 'auth/unauthorized-domain') {
        setIsUnauthorizedDomain(true);
      }

      const deviceGoogleAccounts = getDeviceGoogleAccounts();
      setShowCustomEmailInput(deviceGoogleAccounts.length === 0);
      setGooglePickerEmail('');
      setGooglePickerName('');
      setIsGooglePickerOpen(true);
    }
  };

  const handleGooglePickerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = googlePickerEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('กรุณากรอกอีเมลให้ถูกต้อง (เช่น example@gmail.com)');
      return;
    }
    setIsGooglePickerOpen(false);
    setIsLoading(true);
    await handleGoogleSuccess({
      email: cleanEmail,
      name: googlePickerName.trim() || undefined,
    });
  };

  const roleCards: {
    id: UserRole;
    title: string;
    description: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'student',
      title: 'นักเรียน / ผู้เรียน',
      description: 'ส่งงานตามหัวข้อที่ได้รับมอบหมายและติดตามกำหนดส่งบนปฏิทินการบ้าน',
      Icon: GraduationCap,
    },
    {
      id: 'teacher',
      title: 'คุณครู / ผู้สอน',
      description: 'มอบหมายงาน ตรวจการบ้าน จัดทำแบบทดสอบ และบันทึกผลการประเมิน',
      Icon: UserCheck,
    },
    {
      id: 'admin',
      title: 'ผู้ดูแลระบบ (Admin)',
      description: 'จัดการข้อมูลผู้ใช้งาน กำหนดสิทธิ์ และตรวจสอบภาพรวมขององค์กร',
      Icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between gap-10 relative overflow-hidden font-['IBM_Plex_Sans_Thai','Plus_Jakarta_Sans',sans-serif]">
      {/* Subtle Crimson Atmospheric Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 14% 16%, rgba(185, 28, 28, 0.36), transparent 50%), radial-gradient(circle at 86% 84%, rgba(153, 27, 27, 0.2), transparent 45%)',
        }}
      />

      {/* Brand Identity */}
      <header className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-700 text-white flex items-center justify-center font-bold text-xl tracking-tight shrink-0">
            J
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight leading-none text-white">
              Joy<span className="text-red-500">Journey</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              Assessment &amp; Submission Workspace
            </div>
          </div>
        </div>
      </header>

      {/* Main Centered Showcase & Google Sign-In */}
      <main className="relative z-10 max-w-5xl w-full mx-auto flex-1 flex items-center">
        {!pendingGoogleUser ? (
          <div className="max-w-xl w-full space-y-7">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-red-400">
                <span className="w-5 h-px bg-red-500" />
                <span>Enterprise &amp; Education</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.18] text-white [text-wrap:balance]">
                แพลตฟอร์มส่งงานและประเมินผลสำหรับองค์กร
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
                บริหารจัดการชิ้นงาน กำหนดส่งบนปฏิทิน และตรวจประเมินผู้เรียนอย่างเป็นระบบในพื้นที่ทำงานเดียว
              </p>
            </div>

            {errorMessage && (
              <div className="p-4 bg-red-950/60 border border-red-800/80 text-red-100 rounded-xl text-xs sm:text-sm font-medium space-y-2.5 max-w-md">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                    <span className="leading-relaxed">{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMessage('')}
                    className="text-red-300 hover:text-white p-1 cursor-pointer rounded-lg hover:bg-red-900/60 transition-colors shrink-0"
                    title="ปิดการแจ้งเตือน"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-red-800/70 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setShowCustomEmailInput(true);
                      setIsGooglePickerOpen(true);
                    }}
                    className="px-3 py-1.5 bg-zinc-900 border border-red-700/70 hover:bg-zinc-800 text-red-200 rounded-lg cursor-pointer font-semibold transition-colors whitespace-nowrap"
                  >
                    เลือกบัญชี Google บนอุปกรณ์นี้
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem('hw_box_saved_google_user');
                      localStorage.removeItem('hw_box_logged_in');
                      localStorage.removeItem('hw_box_user');
                      setErrorMessage('');
                      setSuccessMessage('ล้างข้อมูลเซสชันเก่าในเครื่องเรียบร้อยแล้ว กรุณากดเข้าสู่ระบบใหม่อีกครั้ง');
                      setTimeout(() => setSuccessMessage(''), 4500);
                    }}
                    className="px-3 py-1.5 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 rounded-lg cursor-pointer font-semibold transition-colors whitespace-nowrap"
                  >
                    ล้างเซสชันเก่าในเครื่อง
                  </button>
                </div>
              </div>
            )}

            {successMessage && (
              <div className="p-3.5 bg-emerald-950/60 border border-emerald-800 text-emerald-100 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 max-w-md">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{successMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSuccessMessage('')}
                  className="text-emerald-300 hover:text-white p-1 cursor-pointer rounded-lg hover:bg-emerald-900/50 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="pt-1 max-w-sm">
              <button
                type="button"
                onClick={handleRealGoogleSignIn}
                disabled={isLoading}
                className="w-full h-13 px-5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm sm:text-base font-semibold flex items-center justify-between cursor-pointer shadow-lg shadow-red-950/40 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shrink-0">
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-red-700" />
                  ) : (
                    <GoogleIcon className="w-4 h-4" />
                  )}
                </span>
                <span>
                  {isLoading ? 'กำลังเชื่อมต่อกับ Google...' : 'เข้าสู่ระบบด้วยบัญชี Google'}
                </span>
                <ArrowRight className="w-4 h-4 text-white/85 shrink-0" />
              </button>
            </div>
          </div>
        ) : onboardingStep === 'role' ? (
          <div className="max-w-lg w-full space-y-6 bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="space-y-1.5">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-red-400">
                ขั้นตอนที่ 1 จาก 2 · เลือกบทบาท
              </span>
              <h2 className="text-2xl font-bold text-white tracking-tight">
                เลือกบทบาทเพื่อใช้งานระบบ
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                ลงชื่อเข้าใช้ด้วย Google สำเร็จ กรุณาเลือกบทบาทของคุณก่อนกรอกข้อมูลส่วนตัว
              </p>
            </div>

            {/* Authenticated Google User Banner */}
            <div className="p-3.5 rounded-xl border border-zinc-800 bg-zinc-950/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-red-700 text-white font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                  {pendingGoogleUser.photoURL ? (
                    <img
                      src={pendingGoogleUser.photoURL}
                      alt={pendingGoogleUser.name || pendingGoogleUser.email}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    (pendingGoogleUser.name || pendingGoogleUser.email).charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">
                    {pendingGoogleUser.name || pendingGoogleUser.email}
                  </div>
                  <div className="text-xs text-zinc-400 truncate">
                    {pendingGoogleUser.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingGoogleUser(null);
                  setOnboardingStep('role');
                  setErrorMessage('');
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg flex items-center gap-1 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>เปลี่ยนบัญชี</span>
              </button>
            </div>

            {errorMessage && (
              <div className="p-3.5 bg-red-950/60 border border-red-800 text-red-100 rounded-xl text-xs sm:text-sm font-medium flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  className="text-red-300 hover:text-white p-1 cursor-pointer rounded-lg hover:bg-red-900/50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Role Option Cards */}
            <div className="space-y-2.5">
              {roleCards.map((item) => {
                const RoleIcon = item.Icon;
                const isActive = selectedRole === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(item.id);
                      setErrorMessage('');
                    }}
                    className={`w-full p-4 rounded-xl border text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                      isActive
                        ? 'border-red-500 bg-red-950/35 ring-1 ring-red-500'
                        : 'border-zinc-800 bg-zinc-950/50 hover:border-zinc-700 hover:bg-zinc-900'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-red-700 text-white'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      <RoleIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">
                          {item.title}
                        </span>
                        {isActive && (
                          <CheckCircle className="w-4 h-4 text-red-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleProceedToProfileForm(selectedRole)}
              className="w-full h-12 px-5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>ถัดไป — กรอกข้อมูลส่วนตัว</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="max-w-xl w-full space-y-5 bg-zinc-900/85 border border-zinc-800 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-block text-xs font-semibold uppercase tracking-wider text-red-400">
                  ขั้นตอนที่ 2 จาก 2 · ข้อมูลผู้ใช้งาน
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  กรอกข้อมูลส่วนตัว ({getRoleLabel(selectedRole)})
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  กรุณากรอกข้อมูลให้ครบถ้วนแล้วกดบันทึกเพื่อเข้าใช้งานระบบทันที (สามารถเพิ่ม แก้ไข หรือลบข้อมูลภายหลังได้)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOnboardingStep('role');
                  setErrorMessage('');
                }}
                className="px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-950/70 hover:bg-zinc-800 border border-zinc-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>ย้อนกลับ</span>
              </button>
            </div>

            {errorMessage && (
              <div className="p-3.5 bg-red-950/60 border border-red-800 text-red-100 rounded-xl text-xs sm:text-sm font-medium flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  className="text-red-300 hover:text-white p-1 cursor-pointer rounded-lg hover:bg-red-900/50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleConfirmNewUserRole} className="space-y-4">
              {/* ชื่อ-นามสกุล */}
              <div>
                <label className="block text-xs font-semibold text-zinc-200 mb-1.5">
                  ชื่อ-นามสกุล <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="กรอกชื่อ-นามสกุลจริง เช่น เด็กชายสมชาย สายวิทย์"
                    className="w-full bg-zinc-950/80 pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-700 focus:border-red-500 focus:bg-zinc-950 focus:outline-none text-sm text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>

              {/* เลขที่ / ชั้น / ห้อง */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    เลขที่ {selectedRole === 'student' && <span className="text-red-400">*</span>}
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required={selectedRole === 'student'}
                      value={regStudentNo}
                      onChange={(e) => setRegStudentNo(e.target.value)}
                      placeholder={selectedRole === 'student' ? 'เช่น 12' : 'เช่น 01 (ถ้ามี)'}
                      className="w-full bg-zinc-950/80 pl-10 pr-3 py-2.5 rounded-xl border border-zinc-700 focus:border-red-500 focus:bg-zinc-950 focus:outline-none text-sm text-white placeholder:text-zinc-500 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    ชั้น {selectedRole === 'student' && <span className="text-red-400">*</span>}
                  </label>
                  <ModernSelect
                    theme="dark"
                    value={regGradeLevel}
                    onChange={setRegGradeLevel}
                    allowCustom
                    searchable
                    placeholder="เลือกชั้น เช่น ม.2"
                    customPlaceholder="ค้นหาหรือพิมพ์ชั้นเรียน..."
                    icon={<Layers className="w-4 h-4 text-zinc-400" />}
                    options={['ป.4', 'ป.5', 'ป.6', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'].map(
                      (g) => ({ value: g, label: g })
                    )}
                    ariaLabel="เลือกชั้นเรียน"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    ห้อง {selectedRole === 'student' && <span className="text-red-400">*</span>}
                  </label>
                  <ModernSelect
                    theme="dark"
                    value={regRoom}
                    onChange={setRegRoom}
                    allowCustom
                    searchable
                    placeholder="เลือกห้อง เช่น 1"
                    customPlaceholder="ค้นหาหรือพิมพ์เลขห้อง..."
                    options={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((r) => ({
                      value: r,
                      label: `ห้อง ${r}`,
                    }))}
                    ariaLabel="เลือกห้องเรียน"
                  />
                </div>
              </div>

              {/* เบอร์โทร / โรงเรียน */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    เบอร์โทร <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="เช่น 08X-XXX-XXXX"
                      className="w-full bg-zinc-950/80 pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-700 focus:border-red-500 focus:bg-zinc-950 focus:outline-none text-sm text-white placeholder:text-zinc-500 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    โรงเรียน <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={regSchoolName}
                      onChange={(e) => setRegSchoolName(e.target.value)}
                      placeholder="ระบุชื่อโรงเรียน / หน่วยงาน"
                      className="w-full bg-zinc-950/80 pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-700 focus:border-red-500 focus:bg-zinc-950 focus:outline-none text-sm text-white placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 px-5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>กำลังบันทึกและเข้าสู่ระบบ...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>บันทึกและเข้าสู่ระบบ</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Minimal Institutional Footer */}
      <footer className="relative z-10 max-w-5xl w-full mx-auto pt-6 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400">
        <span>รองรับบัญชี Google และอีเมลองค์กร · จำการใช้งานอัตโนมัติ</span>
        <span className="text-zinc-300 font-medium">Single Sign-On</span>
      </footer>

      {/* หน้าต่างลงชื่อเข้าใช้ด้วย Google Fallback (รองรับทุกแพลตฟอร์มเมื่อ Popup ถูกจำกัด) */}
      {isGooglePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-[420px] w-full shadow-xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <GoogleIcon className="w-5 h-5 shrink-0" />
                <span className="text-sm font-semibold text-slate-700">ลงชื่อเข้าใช้ด้วย Google</span>
              </div>
              <button
                type="button"
                onClick={() => setIsGooglePickerOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 text-sm cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <div className="text-center space-y-1">
                <h3 className="text-xl font-bold text-slate-900">
                  {showCustomEmailInput ? 'ลงชื่อเข้าใช้' : 'เลือกบัญชี'}
                </h3>
                <p className="text-sm text-slate-600">
                  เพื่อเข้าใช้งาน <span className="font-semibold text-slate-900">JoyJourney</span>
                </p>
              </div>

              {(() => {
                const googleAccounts = getDeviceGoogleAccounts();
                return (
                  <div className="space-y-3">
                    {googleAccounts.length > 0 && !showCustomEmailInput && (
                      <div className="divide-y divide-slate-200 border-y border-slate-200 max-h-60 overflow-y-auto">
                        {googleAccounts.map((acc) => (
                          <div
                            key={acc.id}
                            className="py-3 px-2 hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={async () => {
                                setIsGooglePickerOpen(false);
                                setIsLoading(true);
                                await handleGoogleSuccess({
                                  email: acc.googleEmail!,
                                  name: acc.name,
                                  photoURL: acc.avatar?.startsWith('http') ? acc.avatar : undefined,
                                });
                              }}
                              className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                            >
                              <div className="w-9 h-9 rounded-lg bg-red-700 text-white font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                                {acc.avatar?.startsWith('http') ? (
                                  <img
                                    src={acc.avatar}
                                    alt={acc.name}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  (acc.name || acc.googleEmail || 'G').charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium text-slate-900 truncate">
                                  {acc.name}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {acc.googleEmail}
                                </div>
                              </div>
                              <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                                {acc.role === 'admin' ? 'Admin' : acc.role === 'teacher' ? 'คุณครู' : 'นักเรียน'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDeviceGoogleAccount(acc.googleEmail!)}
                              title="ลบบัญชีนี้ออกจากตัวเลือกบนเครื่องนี้"
                              className="p-1.5 text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => setShowCustomEmailInput(true)}
                          className="w-full py-3.5 px-2 hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                            <Plus className="w-4 h-4" />
                          </div>
                          <span>ใช้บัญชีอื่น</span>
                        </button>
                      </div>
                    )}

                    {(showCustomEmailInput || googleAccounts.length === 0) && (
                      <form onSubmit={handleGooglePickerSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            อีเมลบัญชี Google ของคุณ <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            autoFocus
                            value={googlePickerEmail}
                            onChange={(e) => setGooglePickerEmail(e.target.value)}
                            placeholder="เช่น example@gmail.com"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:border-red-600 focus:bg-white outline-none text-sm text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            ชื่อที่แสดง (เว้นว่างเพื่อใช้ชื่อตามบัญชีที่เคยบันทึกไว้ได้)
                          </label>
                          <input
                            type="text"
                            value={googlePickerName}
                            onChange={(e) => setGooglePickerName(e.target.value)}
                            placeholder="ระบุชื่อ-นามสกุลที่ต้องการแสดง"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:border-red-600 focus:bg-white outline-none text-sm text-slate-900"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          {googleAccounts.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setShowCustomEmailInput(false)}
                              className="px-4 py-2 text-slate-700 hover:bg-slate-100 font-semibold text-sm rounded-xl cursor-pointer transition-colors"
                            >
                              ย้อนกลับ
                            </button>
                          ) : (
                            <div />
                          )}
                          <button
                            type="submit"
                            className="px-6 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl cursor-pointer transition-colors"
                          >
                            ถัดไป
                          </button>
                        </div>
                      </form>
                    )}

                    {/* ตัวเลือกเสริมสำหรับโดเมนที่ยังไม่ได้รับอนุญาต */}
                    {isUnauthorizedDomain && (
                      <div className="pt-3 border-t border-slate-200 space-y-2">
                        <button
                          type="button"
                          onClick={() => setShowDomainTip((v) => !v)}
                          className="w-full text-[11px] text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span>ตั้งค่าให้โดเมน {currentHostname} เปิดป๊อปอัปตรง</span>
                          {showDomainTip ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        {showDomainTip && (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-slate-700 space-y-2">
                            <p className="leading-relaxed">
                              คัดลอกโดเมนด้านล่างไปเพิ่มใน <strong>Firebase Console &rarr; Authentication &rarr; Settings &rarr; Authorized domains</strong>:
                            </p>
                            <div className="flex items-center gap-1.5">
                              <code className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-[11px] truncate">
                                {currentHostname}
                              </code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(currentHostname).catch(() => {});
                                  setCopiedDomain(true);
                                  setTimeout(() => setCopiedDomain(false), 2000);
                                }}
                                className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                {copiedDomain ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedDomain ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                              </button>
                            </div>
                            <a
                              href={`https://console.firebase.google.com/project/${appletConfig.projectId}/authentication/settings`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline"
                            >
                              <span>เปิดหน้าตั้งค่า Firebase Authorized Domains</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
