import React, { useState, useMemo, useEffect, useRef } from 'react';
import { UserProfile, StudentRecord } from '../types';
import { AvatarDisplay } from './DoodleAvatars';
import { triggerFestiveConfetti, triggerStarBurst } from '../utils/confetti';
import { isClassMatching } from '../utils/classMatching';
import {
  Shuffle,
  Users,
  Trophy,
  Sparkles,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Flame,
  Award,
  Layers,
  CheckCircle,
  HelpCircle,
  Clock,
  Swords,
  Medal,
  ListOrdered,
  Plus,
  Trash2,
  Dice5,
  Check,
} from 'lucide-react';

interface StudentRosterItem {
  id: string;
  name: string;
  studentNo: string;
  classRoom: string;
  avatar?: string;
  totalStars?: number;
}

interface RandomizerViewProps {
  currentUser: UserProfile;
  studentRecords: StudentRecord[];
  onAwardStars?: (amount: number, reason: string) => void;
}

type RandomMode = 'single' | 'teams' | 'matchup' | 'rapid';

interface MatchupPair {
  round: number;
  playerA: StudentRosterItem;
  playerB: StudentRosterItem;
  winner?: 'A' | 'B' | null;
}

export const RandomizerView: React.FC<RandomizerViewProps> = ({
  currentUser,
  studentRecords,
  onAwardStars,
}) => {
  const isTeacher = currentUser.role === 'teacher';
  const isAdmin = currentUser.role === 'admin';

  // Available classes
  const availableClasses = useMemo(() => {
    const list = Array.from(new Set(studentRecords.map((s) => s.classRoom).filter(Boolean))).sort();
    return list.length > 0 ? list : ['ม.2/1', 'ม.2/2', 'ม.2/3'];
  }, [studentRecords]);

  // Selected class
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    if (currentUser.role === 'student' && currentUser.classRoom) {
      return currentUser.classRoom;
    }
    return availableClasses[0] || 'ม.2/1';
  });

  // Mode: single (สุ่มเดี่ยว), teams (แบ่งกลุ่มแข่ง), matchup (จับคู่ประลอง 1 ต่อ 1), rapid (หมุนเลขที่ต่อเนื่อง)
  const [mode, setMode] = useState<RandomMode>('single');

  // Custom range vs registered student records
  const [useCustomRange, setUseCustomRange] = useState<boolean>(false);
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(30);
  const [excludeNumbers, setExcludeNumbers] = useState<string>('');

  // Team options
  const [teamCount, setTeamCount] = useState<number>(2);

  // Sound toggle
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Active competition question or challenge topic
  const [challengeTopic, setChallengeTopic] = useState<string>(
    'ตอบคำถามเก็บคะแนน / แข่งขันนำเสนองานกลุ่ม (+20 ดาว)'
  );

  // Filter students based on class selection
  const classStudents = useMemo<StudentRosterItem[]>(() => {
    if (useCustomRange) {
      const start = Math.max(1, Number(rangeStart) || 1);
      const end = Math.max(start, Number(rangeEnd) || 30);
      const excluded = excludeNumbers
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => !isNaN(n));

      const list: StudentRosterItem[] = [];
      for (let i = start; i <= end; i++) {
        if (excluded.includes(i)) continue;
        list.push({
          id: `custom-no-${i}`,
          name: `นักเรียนเลขที่ ${i}`,
          studentNo: String(i),
          classRoom: selectedClass,
          avatar: 'student-boy-glasses',
        });
      }
      return list;
    }

    const filtered = studentRecords.filter((s) => isClassMatching(s.classRoom, selectedClass));
    if (filtered.length > 0) {
      return filtered
        .map((s) => ({
          id: s.id,
          name: s.name,
          studentNo: s.studentNo || '1',
          classRoom: s.classRoom,
          avatar: s.avatar,
          totalStars: s.totalStars,
        }))
        .sort((a, b) => Number(a.studentNo || 0) - Number(b.studentNo || 0));
    }

    // Fallback generate default 25 numbers
    const list: StudentRosterItem[] = [];
    for (let i = 1; i <= 25; i++) {
      list.push({
        id: `mock-${i}`,
        name: `นักเรียนเลขที่ ${i}`,
        studentNo: String(i),
        classRoom: selectedClass,
        avatar: i % 2 === 0 ? 'student-girl-glasses' : 'student-boy-glasses',
      });
    }
    return list;
  }, [studentRecords, selectedClass, useCustomRange, rangeStart, rangeEnd, excludeNumbers]);

  // Excluded IDs from current draw (prevent repeat in session)
  const [drawnIds, setDrawnIds] = useState<Set<string>>(new Set());
  const [allowRepeat, setAllowRepeat] = useState<boolean>(false);

  // Animation state
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [displayNumber, setDisplayNumber] = useState<string>('?');
  const [displayStudent, setDisplayStudent] = useState<StudentRosterItem | null>(null);

  // History of draws
  const [drawHistory, setDrawHistory] = useState<Array<{ student: StudentRosterItem; timestamp: string }>>([]);

  // Matchup pairs
  const [matchups, setMatchups] = useState<MatchupPair[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState<number>(0);

  // Teams list
  const [teams, setTeams] = useState<Array<{ name: string; color: string; members: StudentRosterItem[]; score: number }>>([]);

  // Inline notification banner (replaces alert())
  const [statusBanner, setStatusBanner] = useState<{ type: 'info' | 'success'; text: string } | null>(null);
  const toastTimerRef = useRef<any>(null);
  const showStatusBanner = (type: 'info' | 'success', text: string) => {
    setStatusBanner({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setStatusBanner(null), 4000);
  };

  const rollIntervalRef = useRef<any>(null);

  // Simple Web Audio API sound effects for rolling & winner
  const playSound = (type: 'tick' | 'win') => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'tick') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(350 + Math.random() * 200, ctx.currentTime);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } else {
        // Winner fanfare
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
        osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.3); // C6
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
      }
    } catch {
      // Audio autoplay restrictions
    }
  };

  // Remaining students for single roll
  const pool = useMemo(() => {
    if (allowRepeat) return classStudents;
    return classStudents.filter((s) => !drawnIds.has(s.id));
  }, [classStudents, drawnIds, allowRepeat]);

  // Execute single roll
  const handleStartRoll = () => {
    if (isRolling) return;
    if (pool.length === 0) {
      showStatusBanner('info', 'นักเรียนทุกคนถูกสุ่มครบแล้ว กรุณากดปุ่ม "เริ่มรอบใหม่" เพื่อรีเซ็ต');
      return;
    }

    setStatusBanner(null);
    setIsRolling(true);
    let counter = 0;
    const maxSteps = 24 + Math.floor(Math.random() * 8);

    if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);

    rollIntervalRef.current = setInterval(() => {
      counter++;
      const randomIdx = Math.floor(Math.random() * pool.length);
      const candidate = pool[randomIdx];
      setDisplayNumber(candidate.studentNo);
      setDisplayStudent(candidate);
      playSound('tick');

      if (counter >= maxSteps) {
        clearInterval(rollIntervalRef.current);
        setIsRolling(false);
        const finalCandidate = pool[randomIdx];
        setDisplayNumber(finalCandidate.studentNo);
        setDisplayStudent(finalCandidate);
        setDrawnIds((prev) => new Set([...prev, finalCandidate.id]));
        setDrawHistory((prev) => [
          {
            student: finalCandidate,
            timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          },
          ...prev,
        ]);
        playSound('win');
        triggerFestiveConfetti();
      }
    }, 80);
  };

  // Reset draws
  const handleResetDraws = () => {
    if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    setIsRolling(false);
    setDrawnIds(new Set());
    setDisplayNumber('?');
    setDisplayStudent(null);
    setDrawHistory([]);
  };

  // Award stars to currently drawn student
  const handleAwardStudent = (stars: number = 20) => {
    if (!displayStudent) return;
    if (onAwardStars) {
      onAwardStars(stars, `ชนะการสุ่มแข่งขันเลขที่ ${displayStudent.studentNo} (${displayStudent.name})`);
    }
    triggerStarBurst();
    showStatusBanner('success', `มอบดาวสะสม +${stars} ดาว ให้ ${displayStudent.name} (เลขที่ ${displayStudent.studentNo}) เรียบร้อยแล้ว`);
  };

  // Generate Matchups (1 vs 1)
  const handleGenerateMatchups = () => {
    const shuffled = [...classStudents].sort(() => Math.random() - 0.5);
    const pairs: MatchupPair[] = [];
    for (let i = 0; i < shuffled.length - 1; i += 2) {
      pairs.push({
        round: Math.floor(i / 2) + 1,
        playerA: shuffled[i],
        playerB: shuffled[i + 1],
      });
    }
    setMatchups(pairs);
    setCurrentMatchIndex(0);
    triggerFestiveConfetti();
  };

  // Generate Teams
  const handleGenerateTeams = () => {
    const shuffled = [...classStudents].sort(() => Math.random() - 0.5);
    const colors = [
      'bg-red-500 border-red-600',
      'bg-blue-500 border-blue-600',
      'bg-emerald-500 border-emerald-600',
      'bg-amber-500 border-amber-600',
      'bg-purple-500 border-purple-600',
      'bg-pink-500 border-pink-600',
    ];
    const teamNames = ['ทีมมังกรแดง', 'ทีมอินทรีฟ้า', 'ทีมเสือเขียว', 'ทีมสิงโตทอง', 'ทีมฟีนิกซ์ม่วง', 'ทีมเพกาซัส'];

    const newTeams = Array.from({ length: teamCount }, (_, idx) => ({
      name: teamNames[idx % teamNames.length],
      color: colors[idx % colors.length],
      members: [] as StudentRosterItem[],
      score: 0,
    }));

    shuffled.forEach((student, idx) => {
      newTeams[idx % teamCount].members.push(student);
    });

    setTeams(newTeams);
    triggerFestiveConfetti();
  };

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner - Institutional Crimson */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <Dice5 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                  2. สุ่มเลขที่แข่งขันตามที่ครูกำหนด
                </h2>
                <span className="bg-red-50 text-red-700 font-semibold text-xs px-2.5 py-0.5 rounded-md border border-red-200">
                  JoyJourney Arena
                </span>
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-1">
                สุ่มเลขที่นักเรียนเพื่อตอบคำถาม จับคู่ประลอง 1 ต่อ 1 หรือแบ่งทีมแข่งขันในห้องเรียนพร้อมให้คะแนนดาวสะสม
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-red-700" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              <span>{soundEnabled ? 'เปิดเสียง' : 'ปิดเสียง'}</span>
            </button>

            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 tabular-nums">
              <Users className="w-4 h-4 text-red-700" />
              <span>นักเรียนในระบบ: {classStudents.length} คน</span>
            </div>
          </div>
        </div>
      </div>

      {/* Inline Status Banner */}
      {statusBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs underline cursor-pointer shrink-0"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Mode Selector Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('single')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            mode === 'single'
              ? 'bg-red-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Shuffle className="w-4 h-4" />
          <span>สุ่มเดี่ยว (เลขที่ผู้โชคดี)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('matchup');
            if (matchups.length === 0) handleGenerateMatchups();
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            mode === 'matchup'
              ? 'bg-red-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>จับคู่ประลอง 1 vs 1</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('teams');
            if (teams.length === 0) handleGenerateTeams();
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            mode === 'teams'
              ? 'bg-red-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>แบ่งกลุ่มแข่งขัน (Team Battle)</span>
        </button>
      </div>

      {/* Classroom Filter & Settings Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-700">เลือกห้องเรียน:</span>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                handleResetDraws();
              }}
              className="bg-slate-50 text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 font-semibold text-xs sm:text-sm focus:border-red-700 focus:outline-none"
            >
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setUseCustomRange((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                useCustomRange
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {useCustomRange && <Check className="w-3.5 h-3.5" />}
              <span>กำหนดช่วงเลขที่เอง</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={allowRepeat}
                onChange={(e) => setAllowRepeat(e.target.checked)}
                className="rounded text-red-700 focus:ring-red-700"
              />
              <span>อนุญาตให้สุ่มซ้ำได้</span>
            </label>

            <button
              type="button"
              onClick={handleResetDraws}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>เริ่มรอบใหม่</span>
            </button>
          </div>
        </div>

        {/* Custom Range Configuration */}
        {useCustomRange && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-800">
            <div className="flex items-center gap-1.5">
              <span>ตั้งแต่เลขที่:</span>
              <input
                type="number"
                min="1"
                value={rangeStart}
                onChange={(e) => setRangeStart(Number(e.target.value))}
                className="w-16 px-2 py-1 bg-white rounded-lg border border-slate-200 text-center font-bold tabular-nums focus:border-red-700 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span>ถึงเลขที่:</span>
              <input
                type="number"
                min="1"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(Number(e.target.value))}
                className="w-16 px-2 py-1 bg-white rounded-lg border border-slate-200 text-center font-bold tabular-nums focus:border-red-700 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <span>ยกเว้นเลขที่ (คั่นด้วยจุลภาค):</span>
              <input
                type="text"
                placeholder="เช่น 5, 12, 19"
                value={excludeNumbers}
                onChange={(e) => setExcludeNumbers(e.target.value)}
                className="flex-1 px-2.5 py-1 bg-white rounded-lg border border-slate-200 font-semibold focus:border-red-700 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Challenge Topic Setting by Teacher */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            หัวข้อคำถาม / ภารกิจการแข่งขันที่ครูกำหนด:
          </label>
          <input
            type="text"
            value={challengeTopic}
            onChange={(e) => setChallengeTopic(e.target.value)}
            placeholder="พิมพ์โจทย์คำถาม หรือเงื่อนไขการแข่งขัน เช่น แข่งขันตอบคำถามบทเรียนเรื่องไฟฟ้า..."
            className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 focus:bg-white focus:border-red-700 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: SINGLE ROLL (สุ่มเลขที่เดี่ยว) */}
      {/* ========================================================================= */}
      {mode === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Main Stage */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm flex flex-col items-center justify-center text-center space-y-6 relative overflow-hidden">
            <div className="self-start text-xs font-semibold text-slate-500 tabular-nums">
              คงเหลือในกองสุ่ม: <strong className="text-red-700">{pool.length}</strong> / {classStudents.length} คน
            </div>

            {/* Giant Number Display Card */}
            <div className="w-full max-w-sm aspect-square max-h-[300px] bg-linear-to-br from-red-700 via-red-700 to-red-800 rounded-3xl border border-red-900 shadow-lg flex flex-col items-center justify-center p-6 text-white relative select-none">
              <div className="absolute top-3 right-4 flex items-center gap-1 text-[11px] font-semibold bg-white/15 px-2.5 py-0.5 rounded-md backdrop-blur-xs">
                <Flame className="w-3.5 h-3.5 text-amber-300" />
                <span>JoyJourney Roll</span>
              </div>

              <div className="text-xs uppercase font-bold tracking-widest text-red-100 mb-1">
                {isRolling ? 'กำลังหมุนสุ่ม...' : 'เลขที่ผู้โชคดี'}
              </div>

              <div
                className={`text-7xl sm:text-8xl md:text-9xl font-bold tracking-tight text-white drop-shadow-md my-2 tabular-nums transition-transform duration-75 ${
                  isRolling ? 'scale-110 animate-pulse' : 'scale-100'
                }`}
              >
                {displayNumber}
              </div>

              {displayStudent && !isRolling && (
                <div className="mt-2 text-center bg-white/15 px-4 py-1.5 rounded-xl border border-white/25 backdrop-blur-xs max-w-xs truncate">
                  <div className="text-sm font-bold text-white truncate">{displayStudent.name}</div>
                  <div className="text-[11px] font-medium text-red-100">{displayStudent.classRoom}</div>
                </div>
              )}
            </div>

            {/* Roll Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
              <button
                type="button"
                disabled={isRolling || pool.length === 0}
                onClick={handleStartRoll}
                className="w-full py-3.5 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold text-base md:text-lg rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <Dice5 className="w-5 h-5 animate-spin" style={{ animationDuration: isRolling ? '0.5s' : '0s' }} />
                <span>{isRolling ? 'กำลังสุ่ม...' : 'กดสุ่มเลขที่'}</span>
              </button>
            </div>

            {/* Quick Reward Buttons for Selected Student */}
            {displayStudent && !isRolling && (
              <div className="w-full max-w-md bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-red-700" />
                  <span>ให้รางวัลนักเรียนคนนี้:</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAwardStudent(10)}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-lg border border-slate-200 cursor-pointer shadow-2xs tabular-nums"
                  >
                    +10 ดาว
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAwardStudent(20)}
                    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold rounded-lg border border-amber-200 cursor-pointer shadow-2xs tabular-nums"
                  >
                    +20 ดาว
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAwardStudent(50)}
                    className="px-2.5 py-1 bg-red-700 hover:bg-red-800 text-white font-semibold rounded-lg cursor-pointer shadow-2xs tabular-nums"
                  >
                    +50 ดาว
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: History of Draws & Roster */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-red-700" />
                  <span>ประวัติที่สุ่มได้ในรอบนี้ ({drawHistory.length})</span>
                </h3>
                {drawHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDrawHistory([])}
                    className="text-[11px] text-slate-400 hover:text-red-700 cursor-pointer font-medium"
                  >
                    ล้างประวัติ
                  </button>
                )}
              </div>

              {drawHistory.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-medium">
                  ยังไม่มีการสุ่มเลขที่ กดปุ่ม "กดสุ่มเลขที่" เพื่อเริ่มการแข่งขัน
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {drawHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-red-700 text-white font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                          {item.student.studentNo}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {item.student.name}
                          </div>
                          <div className="text-[10px] text-slate-500">{item.timestamp}</div>
                        </div>
                      </div>

                      <span className="text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 tabular-nums">
                        อันดับ {drawHistory.length - idx}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Roster Indicator */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
              <div className="text-xs font-semibold text-slate-700 tabular-nums">รายชื่อเลขที่ทั้งหมดในห้อง ({classStudents.length}):</div>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                {classStudents.map((s) => {
                  const isDrawn = drawnIds.has(s.id);
                  return (
                    <span
                      key={s.id}
                      title={`${s.studentNo}: ${s.name}`}
                      className={`text-xs font-semibold px-2 py-1 rounded-lg border transition-all tabular-nums ${
                        isDrawn
                          ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-red-300'
                      }`}
                    >
                      {s.studentNo}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: MATCHUPS 1 vs 1 (จับคู่ประลอง) */}
      {/* ========================================================================= */}
      {mode === 'matchup' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Swords className="w-5 h-5 text-red-700" />
                <span>การจับคู่ประลอง 1 ต่อ 1 ({matchups.length} คู่แข่งขัน)</span>
              </h3>
              <p className="text-xs text-slate-500">
                สุ่มจับคู่นักเรียนเพื่อตอบคำถามชิงคะแนน หรือประลองความรู้รอบตัว
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateMatchups}
              className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>สุ่มจับคู่ใหม่ทั้งหมด</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matchups.map((pair, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 border-b border-slate-200 pb-2">
                  <span className="flex items-center gap-1 text-red-700">
                    <Medal className="w-4 h-4" />
                    <span>คู่ที่ {pair.round}</span>
                  </span>
                  <span className="bg-slate-50 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200 text-[10px] truncate max-w-[180px]">
                    {challengeTopic}
                  </span>
                </div>

                <div className="grid grid-cols-7 items-center gap-2">
                  {/* Player A */}
                  <div
                    className={`col-span-3 p-3 rounded-xl border text-center transition-all ${
                      pair.winner === 'A'
                        ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="w-9 h-9 mx-auto rounded-full bg-red-700 text-white font-bold text-sm flex items-center justify-center mb-1 tabular-nums">
                      {pair.playerA.studentNo}
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {pair.playerA.name}
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...matchups];
                          updated[idx].winner = 'A';
                          setMatchups(updated);
                          if (onAwardStars) onAwardStars(20, `ชนะคู่ประลองที่ ${pair.round}`);
                          triggerStarBurst();
                        }}
                        className="mt-2 w-full py-1 bg-white hover:bg-red-50 text-red-700 font-semibold text-[10px] rounded-lg border border-red-200 cursor-pointer transition-colors"
                      >
                        ชนะ (+20 ดาว)
                      </button>
                    )}
                  </div>

                  {/* VS Emblem */}
                  <div className="col-span-1 flex flex-col items-center justify-center">
                    <span className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                      VS
                    </span>
                  </div>

                  {/* Player B */}
                  <div
                    className={`col-span-3 p-3 rounded-xl border text-center transition-all ${
                      pair.winner === 'B'
                        ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="w-9 h-9 mx-auto rounded-full bg-slate-700 text-white font-bold text-sm flex items-center justify-center mb-1 tabular-nums">
                      {pair.playerB.studentNo}
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {pair.playerB.name}
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...matchups];
                          updated[idx].winner = 'B';
                          setMatchups(updated);
                          if (onAwardStars) onAwardStars(20, `ชนะคู่ประลองที่ ${pair.round}`);
                          triggerStarBurst();
                        }}
                        className="mt-2 w-full py-1 bg-white hover:bg-red-50 text-red-700 font-semibold text-[10px] rounded-lg border border-red-200 cursor-pointer transition-colors"
                      >
                        ชนะ (+20 ดาว)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 3: TEAMS (แบ่งกลุ่มแข่งขัน) */}
      {/* ========================================================================= */}
      {mode === 'teams' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">จำนวนกลุ่ม:</span>
              <div className="flex items-center gap-1">
                {[2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setTeamCount(num);
                    }}
                    className={`w-8 h-8 rounded-xl font-bold text-xs border cursor-pointer transition-colors tabular-nums ${
                      teamCount === num
                        ? 'bg-red-700 text-white border-red-700 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateTeams}
              className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>สุ่มแบ่งกลุ่มใหม่</span>
            </button>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-${Math.min(teamCount, 3)} gap-4`}>
            {teams.map((team, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className={`p-3 text-white font-bold text-sm flex items-center justify-between ${team.color}`}>
                    <span>{team.name}</span>
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-md tabular-nums">
                      {team.members.length} คน
                    </span>
                  </div>

                  <div className="p-3.5 space-y-1.5 max-h-72 overflow-y-auto">
                    {team.members.map((member) => (
                      <div
                        key={member.id}
                        className="p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center justify-center tabular-nums">
                            {member.studentNo}
                          </span>
                          <span className="font-semibold text-slate-900">{member.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {isTeacher && (
                  <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">คะแนนกลุ่ม: {team.score} แต้ม</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...teams];
                        updated[idx].score += 10;
                        setTeams(updated);
                        if (onAwardStars) {
                          onAwardStars(10, `ให้คะแนนดาวทีม ${team.name}`);
                        }
                        triggerStarBurst();
                      }}
                      className="px-2.5 py-1 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-lg shadow-2xs cursor-pointer transition-colors"
                    >
                      +10 แต้มดาว
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
