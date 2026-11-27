import React, { useState, useEffect } from 'react';
import { UserProfile, UserRole, StudentRecord } from '../types';
import { triggerFestiveConfetti } from '../utils/confetti';
import { GoogleIcon } from './GoogleIcon';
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
  Cloud,
  Plus,
  X,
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

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onGoogleSignIn,
  initialRole = 'student',
  studentRecords = [],
  registeredUsers = [],
  onOpenCloudModal,
}) => {
  const lastUser = safeGetItem<UserProfile | null>('hw_box_user', null);

  const [role, setRole] = useState<UserRole>(
    (lastUser?.role as UserRole) || initialRole
  );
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

  /** สร้างหรือดึงโปรไฟล์จากข้อมูลอีเมล Google ที่เข้าสู่ระบบจริงบน Cloud Firestore */
  const handleGoogleSuccess = async (googleUser: {
    email: string;
    name?: string;
    photoURL?: string;
    uid?: string;
  }) => {
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = googleUser.email.trim().toLowerCase();
    const emailPrefix = cleanEmail.split('@')[0];
    const cleanEmailId = cleanEmail.replace(/[^a-zA-Z0-9_-]/g, '-');

    try {
      const localUsers = getCombinedRegisteredUsers();
      const existingAccount = await findExistingUserInFirestore({
        uid: googleUser.uid,
        email: cleanEmail,
        localUsers,
      });

      // Strict RBAC: เมื่อพยายามเข้าสู่ระบบผู้ดูแลระบบ (Admin) ห้ามไม่ให้บัญชีครูหรือนักเรียนเข้าใช้งานโดยเด็ดขาด
      if (role === 'admin') {
        if (existingAccount && (existingAccount.role === 'teacher' || existingAccount.role === 'student')) {
          setErrorMessage(
            `บัญชี Google นี้ (${cleanEmail}) ลงทะเบียนเป็น "${existingAccount.role === 'teacher' ? 'คุณครู' : 'นักเรียน'}" ไว้แล้ว ไม่ได้รับอนุญาตให้เข้าสู่ระบบผู้ดูแลระบบ (Admin)`
          );
          setIsLoading(false);
          return;
        }

        const matchedNonAdmin = localUsers.find(
          (u) =>
            (u.role === 'teacher' || u.role === 'student') &&
            (u.googleEmail?.toLowerCase() === cleanEmail ||
              u.usernameOrEmail?.toLowerCase() === cleanEmail)
        );
        if (matchedNonAdmin) {
          setErrorMessage(
            `บัญชี Google นี้ (${cleanEmail}) ลงทะเบียนเป็น "${matchedNonAdmin.role === 'teacher' ? 'คุณครู' : 'นักเรียน'}" ไว้แล้ว ไม่ได้รับอนุญาตให้เข้าสู่ระบบผู้ดูแลระบบ (Admin)`
          );
          setIsLoading(false);
          return;
        }

        if (cleanEmail !== '6711502234@chandra.ac.th' && (!existingAccount || existingAccount.role !== 'admin')) {
          setErrorMessage(
            `บัญชี Google นี้ (${cleanEmail}) ไม่มีสิทธิ์ผู้ดูแลระบบ (Admin) กรุณาใช้บัญชี Google ที่ได้รับสิทธิ์ผู้ดูแลระบบเท่านั้น`
          );
          setIsLoading(false);
          return;
        }
      }

      if (existingAccount) {
        const userEffectiveRole = existingAccount.role;
        setRole(userEffectiveRole);

        const restoredProfile: UserProfile = {
          ...existingAccount,
          id: `google-${cleanEmailId}`,
          name: googleUser.name?.trim() || existingAccount.name || emailPrefix,
          avatar: googleUser.photoURL || existingAccount.avatar,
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

    // สร้างโปรไฟล์ใหม่ตามบทบาทและบัญชี Google ที่เข้าสู่ระบบ
    const profileDocId = `google-${cleanEmailId}`;
    const existingRecord = studentRecords.find(
      (s) => s.id === profileDocId || (googleUser.uid && s.id === googleUser.uid)
    );

    const isAdmin = role === 'admin';
    const isTeacher = role === 'teacher';
    const resolvedName =
      googleUser.name?.trim() ||
      (isAdmin ? 'ผู้ดูแลระบบ JoyJourney' : emailPrefix);

    const userProfile: UserProfile = {
      id: profileDocId,
      name: resolvedName,
      role,
      classRoom: isAdmin
        ? 'ส่วนกลาง (Admin)'
        : isTeacher
        ? 'ทุกห้อง'
        : existingRecord?.classRoom || 'ห้อง 1',
      gradeLevel: isAdmin || isTeacher ? undefined : 'ม.2',
      room: isAdmin || isTeacher ? undefined : '1',
      studentNo: isAdmin ? 'Admin' : isTeacher ? 'คุณครู' : existingRecord?.studentNo || '01',
      studentIdCode:
        isAdmin || isTeacher
          ? undefined
          : existingRecord?.studentIdCode || `STD-${emailPrefix.slice(0, 6).toUpperCase()}`,
      teacherIdCode: isTeacher ? `TCH-${emailPrefix.slice(0, 5).toUpperCase()}` : undefined,
      subjectDepartment: isAdmin
        ? 'กลุ่มบริหารงานวิชาการและวัดผล'
        : isTeacher
        ? 'วิทยาศาสตร์และเทคโนโลยี'
        : undefined,
      avatar:
        googleUser.photoURL ||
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

      if (role === 'student') {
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

      setSuccessMessage(`ยินดีต้อนรับ ${userProfile.name} (${cleanEmail})`);
      triggerFestiveConfetti();
      onLogin(userProfile);
    } catch (err) {
      console.warn('Login storage warning:', err);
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

  const roleConfig = {
    student: {
      title: 'เข้าสู่ระบบสำหรับนักเรียน',
      subtitle: 'ยืนยันตัวตนด้วยบัญชี Google เพื่อส่งงานและตรวจสอบกำหนดส่งในปฏิทินการบ้าน',
      badge: 'นักเรียน',
      Icon: GraduationCap,
      hint: 'สามารถตั้งค่าห้องเรียน เลขที่ และรูปโปรไฟล์เพิ่มเติมได้ในเมนู "ตั้งค่าส่วนตัว" หลังเข้าสู่ระบบ',
    },
    teacher: {
      title: 'เข้าสู่ระบบสำหรับคุณครูผู้สอน',
      subtitle: 'ยืนยันตัวตนด้วยบัญชี Google เพื่อมอบหมายงาน ตรวจการบ้าน และบันทึกผลการประเมิน',
      badge: 'คุณครู',
      Icon: UserCheck,
      hint: 'รองรับการจัดการชั้นเรียน แบบทดสอบ สมุดคะแนน และกระดานสนทนาแบบเรียลไทม์',
    },
    admin: {
      title: 'เข้าสู่ระบบผู้ดูแลระบบ (Admin)',
      subtitle: 'ยืนยันตัวตนด้วยบัญชี Google ที่มีสิทธิ์ผู้ดูแลระบบเพื่อจัดการข้อมูลและสิทธิ์ผู้ใช้งาน',
      badge: 'ADMIN',
      Icon: ShieldCheck,
      hint: 'สงวนสิทธิ์การเข้าใช้งานเฉพาะบัญชี Google ผู้ดูแลระบบที่ได้รับการอนุมัติเท่านั้น',
    },
  }[role];

  const ActiveRoleIcon = roleConfig.Icon;

  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-5 py-6 sm:py-8 bg-slate-50 font-['Sarabun','TH_Sarabun_New','Kanit',sans-serif]">
      <div className="w-full max-w-lg mx-auto">
        {/* Institutional Header */}
        <div className="text-center mb-6">
          <div className="inline-flex flex-col items-center">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-9 h-9 rounded-xl bg-red-700 text-white flex items-center justify-center font-bold text-lg shadow-xs">
                J
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                Joy<span className="text-red-700">Journey</span>
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
              ระบบสารสนเทศช่องทางส่งการบ้านและประเมินผลการเรียนรู้
            </p>
            <p className="mt-1.5 text-xs font-semibold text-red-700">
              สิทธิ์การใช้งาน 3 บทบาท · ผู้ดูแลระบบ (Admin) · ครูผู้สอน · นักเรียน
            </p>
          </div>
        </div>

        {/* Role Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-5">
          <button
            type="button"
            onClick={() => {
              setRole('student');
              setErrorMessage('');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-center gap-3 text-left ${
              role === 'student'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-red-300 hover:bg-red-50/40'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                role === 'student'
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold flex items-center gap-1.5">
                <span>สำหรับนักเรียน</span>
                {role === 'student' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </div>
              <div className={`text-xs truncate ${role === 'student' ? 'text-red-100' : 'text-slate-500'}`}>
                ส่งชิ้นงาน · แบบทดสอบ
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('teacher');
              setErrorMessage('');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-center gap-3 text-left ${
              role === 'teacher'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-red-300 hover:bg-red-50/40'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                role === 'teacher'
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold flex items-center gap-1.5">
                <span>สำหรับคุณครู</span>
                {role === 'teacher' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </div>
              <div className={`text-xs truncate ${role === 'teacher' ? 'text-red-100' : 'text-slate-500'}`}>
                สั่งงาน · ตรวจการบ้าน
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('admin');
              setErrorMessage('');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-center gap-3 text-left ${
              role === 'admin'
                ? 'bg-red-700 text-white border-red-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-red-300 hover:bg-red-50/40'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                role === 'admin'
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold flex items-center gap-1.5">
                <span>สำหรับ Admin</span>
                {role === 'admin' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </div>
              <div className={`text-xs truncate ${role === 'admin' ? 'text-red-100' : 'text-slate-500'}`}>
                ดูแลระบบ · กำหนดสิทธิ์
              </div>
            </div>
          </button>
        </div>

        {/* Main Google-Only Sign-In Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          {errorMessage && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm font-semibold space-y-2 animate-in fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  className="text-red-500 hover:text-red-800 p-1 cursor-pointer rounded-lg hover:bg-red-100 transition-colors"
                  title="ปิดการแจ้งเตือน"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-red-200 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage('');
                    setShowCustomEmailInput(true);
                    setIsGooglePickerOpen(true);
                  }}
                  className="px-3 py-1.5 bg-white border border-red-300 hover:bg-red-100 text-red-800 rounded-lg cursor-pointer font-semibold transition-colors"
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
                  className="px-3 py-1.5 bg-slate-100 border border-slate-300 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer font-semibold transition-colors"
                >
                  ล้างเซสชันเก่าในเครื่อง
                </button>
              </div>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessMessage('')}
                className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer rounded-lg hover:bg-emerald-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Selected Portal Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                <ActiveRoleIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {roleConfig.title}
                </h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5 leading-relaxed">
                  {roleConfig.subtitle}
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-md text-xs font-semibold shrink-0 ${
                role === 'admin'
                  ? 'bg-slate-900 text-white'
                  : 'bg-red-50 border border-red-200 text-red-800'
              }`}
            >
              {roleConfig.badge}
            </span>
          </div>

          {/* Role Guidance Box */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-600 leading-relaxed flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{roleConfig.hint}</span>
          </div>

          {/* Single Google Sign-In Button */}
          <button
            type="button"
            onClick={handleRealGoogleSignIn}
            disabled={isLoading}
            className="w-full py-3.5 px-5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-3 cursor-pointer shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-white" />
                <span>กำลังเชื่อมต่อกับ Google...</span>
              </>
            ) : (
              <>
                <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-2xs">
                  <GoogleIcon className="w-4 h-4" />
                </span>
                <span>เข้าสู่ระบบด้วย Google</span>
              </>
            )}
          </button>

          {/* Footer Meta & Cloud Settings */}
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              <span>รองรับบัญชี @gmail.com และบัญชีสถานศึกษา</span>
            </div>

            {onOpenCloudModal && (
              <button
                type="button"
                onClick={onOpenCloudModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>ตั้งค่า Firebase &amp; GitHub</span>
              </button>
            )}
          </div>
        </div>

        <div className="text-center mt-5 text-xs text-slate-500 font-medium">
          JoyJourney · ระบบสารสนเทศการเรียนรู้ (เชื่อมต่อฐานข้อมูล Cloud Firestore จริง)
        </div>
      </div>

      {/* หน้าต่างลงชื่อเข้าใช้ด้วย Google Fallback (รองรับทุกแพลตฟอร์มเมื่อ Popup ถูกจำกัด) */}
      {isGooglePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-[420px] w-full shadow-xl border border-slate-200 overflow-hidden font-sans">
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
                  เพื่อไปยัง <span className="font-semibold text-slate-900">JoyJourney</span> (
                  {role === 'admin' ? 'สำหรับ Admin' : role === 'teacher' ? 'สำหรับคุณครู' : 'สำหรับนักเรียน'})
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
                              <div className="w-9 h-9 rounded-full bg-red-700 text-white font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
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
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                                  acc.role === 'admin'
                                    ? 'bg-slate-900 border-slate-900 text-white'
                                    : acc.role === 'teacher'
                                    ? 'bg-red-50 border-red-200 text-red-800'
                                    : 'bg-sky-50 border-sky-200 text-sky-800'
                                }`}
                              >
                                {acc.role === 'admin' ? 'Admin' : acc.role === 'teacher' ? 'คุณครู' : 'นักเรียน'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDeviceGoogleAccount(acc.googleEmail!)}
                              title="ลบบัญชีนี้ออกจากตัวเลือกบนเครื่องนี้"
                              className="p-1.5 text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full cursor-pointer shrink-0"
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
                          <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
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
                            placeholder="เช่น example@gmail.com หรือ 6711502234@chandra.ac.th"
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
                            placeholder={
                              role === 'admin'
                                ? 'เช่น ผู้ดูแลระบบ JoyJourney'
                                : role === 'teacher'
                                ? 'เช่น คุณครูสมศรี'
                                : 'เช่น ด.ช. สมชาย'
                            }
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
