import React from 'react';
import {
  Star,
  Sparkles,
  FileText,
  Lightbulb,
  Award,
  MessageSquare,
  BarChart3,
  Building2,
  GraduationCap,
  Zap,
  ShieldCheck,
  CheckCircle2,
  User,
  UserCheck,
  Cloud,
  Send,
  X,
  Link2,
  FlaskConical,
  Microscope,
  Compass,
  Magnet,
  Globe,
  Laptop,
  Ruler,
  Bot,
  Leaf,
  BatteryCharging,
  Sun,
  Dna,
  Satellite,
  Settings,
  Target,
  Crown,
  Clock,
  Palette,
  HeartHandshake,
  Car,
  Folder,
  Film,
  Image as ImageIcon,
  BookOpen,
  Package,
  Briefcase,
  Check,
  Shield,
  Anchor,
  Pin,
} from 'lucide-react';

export interface DoodleIconProps {
  className?: string;
  size?: number;
}

const makeFormalIcon = (
  IconComponent: React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>,
  defaultClass = 'w-5 h-5'
): React.FC<DoodleIconProps> => {
  return ({ className = defaultClass, size }) => (
    <IconComponent
      className={className}
      size={size}
      strokeWidth={2}
    />
  );
};

export const DoodleStar = makeFormalIcon(Star, 'w-5 h-5');
export const DoodleSparkles = makeFormalIcon(Sparkles, 'w-5 h-5');
export const DoodleHomework = makeFormalIcon(FileText, 'w-6 h-6');
export const DoodleQuizBulb = makeFormalIcon(Lightbulb, 'w-6 h-6');
export const DoodleTrophy = makeFormalIcon(Award, 'w-6 h-6');
export const DoodleReflectionChat = makeFormalIcon(MessageSquare, 'w-6 h-6');
export const DoodleChart = makeFormalIcon(BarChart3, 'w-6 h-6');
export const DoodleSchool = makeFormalIcon(Building2, 'w-5 h-5');
export const DoodleGradCap = makeFormalIcon(GraduationCap, 'w-5 h-5');
export const DoodleZap = makeFormalIcon(Zap, 'w-5 h-5');
export const DoodleShield = makeFormalIcon(ShieldCheck, 'w-5 h-5');
export const DoodleCheck = makeFormalIcon(CheckCircle2, 'w-5 h-5');
export const DoodleStudent = makeFormalIcon(GraduationCap, 'w-8 h-8');
export const DoodleTeacher = makeFormalIcon(UserCheck, 'w-8 h-8');
export const DoodleCloud = makeFormalIcon(Cloud, 'w-5 h-5');
export const DoodleRocket = makeFormalIcon(Send, 'w-5 h-5');
export const DoodleClose = makeFormalIcon(X, 'w-5 h-5');
export const DoodleLink = makeFormalIcon(Link2, 'w-5 h-5');

export const FORMAL_QUIZ_ICON_KEYS = [
  'flask',
  'zap',
  'settings',
  'microscope',
  'compass',
  'magnet',
  'lightbulb',
  'globe',
  'laptop',
  'ruler',
  'document',
  'send',
  'bot',
  'leaf',
  'battery',
  'sun',
  'dna',
  'satellite',
] as const;

const SYMBOL_MAP: Record<
  string,
  React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>
> = {
  // Semantic formal keys
  star: Star,
  sparkles: Sparkles,
  award: Award,
  trophy: Award,
  crown: Crown,
  target: Target,
  zap: Zap,
  settings: Settings,
  flask: FlaskConical,
  microscope: Microscope,
  compass: Compass,
  magnet: Magnet,
  lightbulb: Lightbulb,
  globe: Globe,
  laptop: Laptop,
  ruler: Ruler,
  document: FileText,
  send: Send,
  bot: Bot,
  leaf: Leaf,
  battery: BatteryCharging,
  sun: Sun,
  dna: Dna,
  satellite: Satellite,
  clock: Clock,
  palette: Palette,
  handshake: HeartHandshake,
  heart: HeartHandshake,
  car: Car,
  folder: Folder,
  film: Film,
  image: ImageIcon,
  book: BookOpen,
  package: Package,
  school: Building2,
  gradcap: GraduationCap,
  shield: ShieldCheck,
  'admin-shield': ShieldCheck,
  user: User,
  briefcase: Briefcase,
  chat: MessageSquare,
  chart: BarChart3,
  check: Check,
  anchor: Anchor,
  pin: Pin,

  // Legacy emoji mappings so stored Firestore records render as formal vector icons
  '⭐': Star,
  '🌟': Star,
  '✨': Sparkles,
  '💖': HeartHandshake,
  '⚡': Zap,
  '⚙️': Settings,
  '🧪': FlaskConical,
  '🔬': Microscope,
  '🔭': Compass,
  '🧲': Magnet,
  '💡': Lightbulb,
  '🌍': Globe,
  '💻': Laptop,
  '📐': Ruler,
  '📝': FileText,
  '🚀': Send,
  '🤖': Bot,
  '🌿': Leaf,
  '🔋': BatteryCharging,
  '☀️': Sun,
  '🧬': Dna,
  '🛰️': Satellite,
  '🎯': Target,
  '🏆': Award,
  '🎖️': Award,
  '👑': Crown,
  '⏰': Clock,
  '🎨': Palette,
  '🤝': HeartHandshake,
  '🎉': Award,
  '🚗': Car,
  '📁': Folder,
  '🎬': Film,
  '📄': FileText,
  '🖼️': ImageIcon,
  '🌐': Globe,
  '🛡️': Shield,
  '📚': BookOpen,
  '📦': Package,
  '🏫': Building2,
  '🎓': GraduationCap,
  '💬': MessageSquare,
  '📊': BarChart3,
  '⛵': Anchor,
  '🚤': Anchor,
  '🛶': Anchor,
  '🚢': Anchor,
  '🛥️': Anchor,
  '📌': Pin,
  '🔥': Zap,
};

export const FormalSymbolIcon: React.FC<{
  symbol?: string;
  className?: string;
  fallback?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = ({ symbol, className = 'w-5 h-5', fallback: Fallback = Award }) => {
  const IconComp = (symbol && SYMBOL_MAP[symbol]) || Fallback;
  return <IconComp className={className} strokeWidth={2} />;
};
