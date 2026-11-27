import React from 'react';
import {
  User,
  GraduationCap,
  FlaskConical,
  Award,
  BookOpen,
  Palette,
  Compass,
  Cpu,
  Briefcase,
  ShieldCheck,
  Building2,
  Star,
  UserCheck,
  Microscope,
  Crown,
  Lightbulb,
  FileText,
  BarChart3,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  Zap,
} from 'lucide-react';

interface DoodleAvatarProps {
  className?: string;
  size?: number;
}

const makeFormalAvatar = (
  IconComp: React.ComponentType<{ className?: string; strokeWidth?: number }>,
  bgClass: string,
  iconColorClass: string,
  borderClass = 'border-slate-200'
): React.FC<DoodleAvatarProps> => {
  return ({ className = 'w-10 h-10', size }) => (
    <div
      className={`inline-flex items-center justify-center rounded-full border shrink-0 select-none ${bgClass} ${borderClass} ${iconColorClass} ${className}`}
      style={size ? { width: size, height: size } : undefined}
    >
      <IconComp className="w-[54%] h-[54%]" strokeWidth={2} />
    </div>
  );
};

// ---------------------------------------------------------------------------
// 1. Formal Student Emblem Avatars
// ---------------------------------------------------------------------------

export const AvatarStudentBoyGlasses = makeFormalAvatar(
  GraduationCap,
  'bg-red-50',
  'text-red-700',
  'border-red-200'
);
export const AvatarStudentGirlPonytail = makeFormalAvatar(
  BookOpen,
  'bg-slate-100',
  'text-slate-700',
  'border-slate-200'
);
export const AvatarStudentKidScientist = makeFormalAvatar(
  FlaskConical,
  'bg-emerald-50',
  'text-emerald-700',
  'border-emerald-200'
);
export const AvatarStudentBoyCap = makeFormalAvatar(
  Compass,
  'bg-sky-50',
  'text-sky-700',
  'border-sky-200'
);
export const AvatarStudentGirlShort = makeFormalAvatar(
  Star,
  'bg-amber-50',
  'text-amber-700',
  'border-amber-200'
);
export const AvatarStudentKidArtist = makeFormalAvatar(
  Palette,
  'bg-rose-50',
  'text-rose-700',
  'border-rose-200'
);
export const AvatarStudentCatDoodle = makeFormalAvatar(
  User,
  'bg-slate-100',
  'text-slate-700',
  'border-slate-200'
);
export const AvatarStudentDogDoodle = makeFormalAvatar(
  Award,
  'bg-amber-50',
  'text-amber-700',
  'border-amber-200'
);
export const AvatarStudentDinoDoodle = makeFormalAvatar(
  Microscope,
  'bg-emerald-50',
  'text-emerald-700',
  'border-emerald-200'
);
export const AvatarStudentRobotDoodle = makeFormalAvatar(
  Cpu,
  'bg-sky-50',
  'text-sky-700',
  'border-sky-200'
);
export const AvatarStudentAstronautDoodle = makeFormalAvatar(
  Lightbulb,
  'bg-indigo-50',
  'text-indigo-700',
  'border-indigo-200'
);
export const AvatarStudentBearDoodle = makeFormalAvatar(
  FileText,
  'bg-slate-100',
  'text-slate-700',
  'border-slate-200'
);

// ---------------------------------------------------------------------------
// 2. Formal Teacher & Admin Emblem Avatars
// ---------------------------------------------------------------------------

export const AvatarTeacherFemaleGlasses = makeFormalAvatar(
  UserCheck,
  'bg-red-50',
  'text-red-700',
  'border-red-200'
);
export const AvatarTeacherMaleTie = makeFormalAvatar(
  Briefcase,
  'bg-slate-100',
  'text-slate-800',
  'border-slate-300'
);
export const AvatarTeacherScienceLab = makeFormalAvatar(
  FlaskConical,
  'bg-emerald-50',
  'text-emerald-700',
  'border-emerald-200'
);
export const AvatarTeacherOwlWise = makeFormalAvatar(
  GraduationCap,
  'bg-indigo-50',
  'text-indigo-700',
  'border-indigo-200'
);
export const AvatarTeacherStarMentor = makeFormalAvatar(
  Award,
  'bg-amber-50',
  'text-amber-700',
  'border-amber-200'
);
export const AvatarTeacherCatMentor = makeFormalAvatar(
  BookOpen,
  'bg-slate-100',
  'text-slate-700',
  'border-slate-200'
);

export const AvatarAdminShield = makeFormalAvatar(
  ShieldCheck,
  'bg-slate-900',
  'text-white',
  'border-slate-800'
);

const AvatarSchool = makeFormalAvatar(Building2, 'bg-slate-100', 'text-slate-700', 'border-slate-200');
const AvatarCrown = makeFormalAvatar(Crown, 'bg-amber-50', 'text-amber-700', 'border-amber-200');
const AvatarChart = makeFormalAvatar(BarChart3, 'bg-slate-100', 'text-slate-700', 'border-slate-200');
const AvatarChat = makeFormalAvatar(MessageSquare, 'bg-red-50', 'text-red-700', 'border-red-200');
const AvatarCheck = makeFormalAvatar(CheckCircle2, 'bg-emerald-50', 'text-emerald-700', 'border-emerald-200');
const AvatarSparkle = makeFormalAvatar(Sparkles, 'bg-amber-50', 'text-amber-700', 'border-amber-200');
const AvatarZap = makeFormalAvatar(Zap, 'bg-amber-50', 'text-amber-700', 'border-amber-200');

// ---------------------------------------------------------------------------
// 3. Formal Avatar Catalog Definitions
// ---------------------------------------------------------------------------

export interface DoodleAvatarOption {
  id: string;
  name: string;
  description: string;
  component: React.FC<DoodleAvatarProps>;
  role: 'student' | 'teacher' | 'both';
  tags: string[];
}

export const STUDENT_DOODLE_AVATARS: DoodleAvatarOption[] = [
  {
    id: 'student-boy-glasses',
    name: 'ผู้เรียน (มาตรฐาน)',
    description: 'สัญลักษณ์ประจำตัวผู้เรียนทางการ',
    component: AvatarStudentBoyGlasses,
    role: 'student',
    tags: ['ผู้เรียน', 'มาตรฐาน'],
  },
  {
    id: 'student-girl-ponytail',
    name: 'สายการเรียนรู้',
    description: 'สัญลักษณ์หนังสือและวิชาการ',
    component: AvatarStudentGirlPonytail,
    role: 'student',
    tags: ['วิชาการ', 'การเรียนรู้'],
  },
  {
    id: 'student-kid-scientist',
    name: 'สายวิทยาศาสตร์',
    description: 'สัญลักษณ์การทดลองและวิจัย',
    component: AvatarStudentKidScientist,
    role: 'student',
    tags: ['วิทยาศาสตร์', 'ทดลอง'],
  },
  {
    id: 'student-boy-cap',
    name: 'นักสำรวจความรู้',
    description: 'สัญลักษณ์เข็มทิศแห่งการเรียนรู้',
    component: AvatarStudentBoyCap,
    role: 'student',
    tags: ['เข็มทิศ', 'ทักษะ'],
  },
  {
    id: 'student-girl-short',
    name: 'ผู้เรียนดีเด่น',
    description: 'สัญลักษณ์ดาวเกียรติยศ',
    component: AvatarStudentGirlShort,
    role: 'student',
    tags: ['ดีเด่น', 'ดาว'],
  },
  {
    id: 'student-kid-artist',
    name: 'สายศิลปะและการออกแบบ',
    description: 'สัญลักษณ์ความคิดสร้างสรรค์',
    component: AvatarStudentKidArtist,
    role: 'student',
    tags: ['ศิลปะ', 'ออกแบบ'],
  },
  {
    id: 'student-robot-doodle',
    name: 'สายเทคโนโลยี',
    description: 'สัญลักษณ์คอมพิวเตอร์และนวัตกรรม',
    component: AvatarStudentRobotDoodle,
    role: 'student',
    tags: ['เทคโนโลยี', 'คอมพิวเตอร์'],
  },
  {
    id: 'student-astronaut-doodle',
    name: 'นักคิดวิเคราะห์',
    description: 'สัญลักษณ์แนวคิดและนวัตกรรม',
    component: AvatarStudentAstronautDoodle,
    role: 'student',
    tags: ['ความคิด', 'นวัตกรรม'],
  },
  {
    id: 'student-cat-doodle',
    name: 'บัญชีผู้ใช้งานทั่วไป',
    description: 'สัญลักษณ์โปรไฟล์ผู้ใช้งาน',
    component: AvatarStudentCatDoodle,
    role: 'student',
    tags: ['ทั่วไป'],
  },
  {
    id: 'student-dog-doodle',
    name: 'ผู้รับรางวัล',
    description: 'สัญลักษณ์เหรียญตราความสำเร็จ',
    component: AvatarStudentDogDoodle,
    role: 'student',
    tags: ['รางวัล'],
  },
  {
    id: 'student-dino-doodle',
    name: 'ห้องปฏิบัติการ',
    description: 'สัญลักษณ์กล้องจุลทรรศน์',
    component: AvatarStudentDinoDoodle,
    role: 'student',
    tags: ['ปฏิบัติการ'],
  },
  {
    id: 'student-bear-doodle',
    name: 'ฝ่ายเอกสารและรายงาน',
    description: 'สัญลักษณ์งานเขียนและบันทึก',
    component: AvatarStudentBearDoodle,
    role: 'student',
    tags: ['รายงาน'],
  },
];

export const TEACHER_DOODLE_AVATARS: DoodleAvatarOption[] = [
  {
    id: 'teacher-female-glasses',
    name: 'อาจารย์ผู้สอน',
    description: 'สัญลักษณ์ประจำตัวผู้สอนทางการ',
    component: AvatarTeacherFemaleGlasses,
    role: 'teacher',
    tags: ['ผู้สอน', 'วิชาการ'],
  },
  {
    id: 'teacher-male-tie',
    name: 'ผู้บริหาร / อาจารย์',
    description: 'สัญลักษณ์ผู้บริหารจัดการชั้นเรียน',
    component: AvatarTeacherMaleTie,
    role: 'teacher',
    tags: ['บริหาร', 'ผู้สอน'],
  },
  {
    id: 'teacher-science-lab',
    name: 'กลุ่มสาระวิทยาศาสตร์',
    description: 'สัญลักษณ์ห้องปฏิบัติการวิทยาศาสตร์',
    component: AvatarTeacherScienceLab,
    role: 'teacher',
    tags: ['วิทยาศาสตร์'],
  },
  {
    id: 'teacher-owl-wise',
    name: 'ที่ปรึกษาทางวิชาการ',
    description: 'สัญลักษณ์บัณฑิตและความเชี่ยวชาญ',
    component: AvatarTeacherOwlWise,
    role: 'teacher',
    tags: ['วิชาการ'],
  },
  {
    id: 'teacher-star-mentor',
    name: 'ผู้ประเมินสมรรถนะ',
    description: 'สัญลักษณ์มาตรฐานการประเมินผล',
    component: AvatarTeacherStarMentor,
    role: 'teacher',
    tags: ['ประเมินผล'],
  },
  {
    id: 'teacher-cat-mentor',
    name: 'อาจารย์ประจำวิชา',
    description: 'สัญลักษณ์หลักสูตรและการสอน',
    component: AvatarTeacherCatMentor,
    role: 'teacher',
    tags: ['หลักสูตร'],
  },
];

export const ALL_DOODLE_AVATARS: DoodleAvatarOption[] = [
  ...STUDENT_DOODLE_AVATARS,
  ...TEACHER_DOODLE_AVATARS,
];

const AVATAR_MAP: Record<string, React.FC<DoodleAvatarProps>> = {
  // Student formal IDs
  'student-boy-glasses': AvatarStudentBoyGlasses,
  'student-girl-ponytail': AvatarStudentGirlPonytail,
  'student-girl-glasses': AvatarStudentGirlPonytail,
  'student-girl-hairband': AvatarStudentGirlShort,
  'student-kid-scientist': AvatarStudentKidScientist,
  'student-boy-cap': AvatarStudentBoyCap,
  'student-girl-short': AvatarStudentGirlShort,
  'student-kid-artist': AvatarStudentKidArtist,
  'student-cat-doodle': AvatarStudentCatDoodle,
  'student-dog-doodle': AvatarStudentDogDoodle,
  'student-dino-doodle': AvatarStudentDinoDoodle,
  'student-robot-doodle': AvatarStudentRobotDoodle,
  'student-astronaut-doodle': AvatarStudentAstronautDoodle,
  'student-bear-doodle': AvatarStudentBearDoodle,

  // Teacher & Admin formal IDs
  'teacher-female-glasses': AvatarTeacherFemaleGlasses,
  'teacher-male-tie': AvatarTeacherMaleTie,
  'teacher-science-lab': AvatarTeacherScienceLab,
  'teacher-owl-wise': AvatarTeacherOwlWise,
  'teacher-star-mentor': AvatarTeacherStarMentor,
  'teacher-cat-mentor': AvatarTeacherCatMentor,
  'admin-shield': AvatarAdminShield,
  'admin-exec': AvatarTeacherMaleTie,
  'admin-award': AvatarCrown,

  // Legacy emoji keys mapped to formal emblems (so stored records render formally)
  '🧑‍🎓': AvatarStudentBoyGlasses,
  '👦': AvatarStudentBoyGlasses,
  '👩‍🎓': AvatarStudentGirlPonytail,
  '👧': AvatarStudentGirlPonytail,
  '🦊': AvatarStudentKidArtist,
  '🐱': AvatarStudentCatDoodle,
  '🐶': AvatarStudentDogDoodle,
  '🐼': AvatarStudentBearDoodle,
  '🤖': AvatarStudentRobotDoodle,
  '🚀': AvatarStudentAstronautDoodle,
  '⭐': AvatarStudentGirlShort,
  '🌟': AvatarStudentGirlShort,
  '✨': AvatarSparkle,
  '🦁': AvatarStudentBoyCap,
  '🦉': AvatarTeacherOwlWise,
  '👾': AvatarStudentDinoDoodle,
  '👩‍🏫': AvatarTeacherFemaleGlasses,
  '👨‍🏫': AvatarTeacherMaleTie,
  '👨‍💼': AvatarTeacherMaleTie,
  '👩‍💼': AvatarTeacherFemaleGlasses,
  '👨‍💻': AvatarStudentRobotDoodle,
  '🔬': AvatarTeacherScienceLab,
  '📚': AvatarStudentGirlPonytail,
  '📝': AvatarStudentBearDoodle,
  '🎓': AvatarStudentBoyGlasses,
  '💖': AvatarChat,
  '💬': AvatarChat,
  '⚡': AvatarZap,
  '🎯': AvatarStudentAstronautDoodle,
  '💡': AvatarStudentAstronautDoodle,
  '🏆': AvatarTeacherStarMentor,
  '🎖️': AvatarTeacherStarMentor,
  '👑': AvatarCrown,
  '📊': AvatarChart,
  '🏫': AvatarSchool,
  '🛡️': AvatarAdminShield,
  '✅': AvatarCheck,
  '🎉': AvatarSparkle,
  '🔥': AvatarZap,
};

// ---------------------------------------------------------------------------
// 4. Universal AvatarDisplay Component
// ---------------------------------------------------------------------------

interface AvatarDisplayProps {
  avatar?: string;
  avatarId?: string;
  className?: string;
  size?: number | 'sm' | 'md' | 'lg' | string;
  altName?: string;
}

export const AvatarDisplay: React.FC<AvatarDisplayProps> = ({
  avatar,
  avatarId,
  className = 'w-10 h-10',
  size,
  altName = 'Avatar',
}) => {
  const effectiveAvatar = avatar || avatarId || 'student-boy-glasses';
  const numericSize =
    typeof size === 'number'
      ? size
      : size === 'sm'
      ? 32
      : size === 'md'
      ? 40
      : size === 'lg'
      ? 56
      : undefined;

  // Custom uploaded photo or Google account photoURL
  if (
    effectiveAvatar &&
    (effectiveAvatar.startsWith('data:image/') ||
      effectiveAvatar.startsWith('http://') ||
      effectiveAvatar.startsWith('https://') ||
      effectiveAvatar.startsWith('blob:'))
  ) {
    return (
      <img
        src={effectiveAvatar}
        alt={altName}
        referrerPolicy="no-referrer"
        className={`object-cover rounded-full border border-slate-200 select-none shadow-2xs bg-slate-100 shrink-0 ${className}`}
        style={numericSize ? { width: numericSize, height: numericSize } : undefined}
      />
    );
  }

  const Component = AVATAR_MAP[effectiveAvatar];
  if (Component) {
    return <Component className={className} size={numericSize} />;
  }

  // Clean formal fallback icon instead of raw emoji
  return (
    <div
      className={`inline-flex items-center justify-center bg-slate-100 border border-slate-200 text-slate-600 rounded-full select-none shadow-2xs shrink-0 ${className}`}
      style={numericSize ? { width: numericSize, height: numericSize } : undefined}
      title={altName}
    >
      <User className="w-[52%] h-[52%]" strokeWidth={2} />
    </div>
  );
};
