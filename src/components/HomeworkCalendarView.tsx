import React, { useMemo, useState } from 'react';
import { AssignmentTask, Homework, UserProfile } from '../types';
import { isClassMatching } from '../utils/classMatching';
import {
  formatThaiDateDisplay,
  formatThaiMonthShortYear,
  formatThaiMonthYear,
  parseAssignmentDate,
  toDateKey,
} from '../utils/thaiDate';
import {
  ContentLinkViewerModal,
  detectPlatform,
  normalizeExternalUrl,
} from './ContentLinkViewerModal';
import { FormalSymbolIcon } from './DoodleIcons';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Send,
  Paperclip,
  ExternalLink,
  BookOpen,
  UserCheck,
  Star,
  AlertCircle,
  Eye,
} from 'lucide-react';

interface HomeworkCalendarViewProps {
  currentUser: UserProfile;
  assignmentTasks: AssignmentTask[];
  homeworkList: Homework[];
  onGoToSubmitTask: (task: AssignmentTask) => void;
}

const WEEKDAY_HEADERS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export const HomeworkCalendarView: React.FC<HomeworkCalendarViewProps> = ({
  currentUser,
  assignmentTasks,
  homeworkList,
  onGoToSubmitTask,
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewDate, setViewDate] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [agendaMode, setAgendaMode] = useState<'all' | 'selected_day'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted'>('all');

  const [linkViewerTarget, setLinkViewerTarget] = useState<{
    isOpen: boolean;
    title: string;
    url?: string;
    attachmentName?: string;
    attachmentData?: string;
    attachmentType?: string;
  }>({ isOpen: false, title: '' });

  // Tasks matching student's classroom
  const studentTasks = useMemo(() => {
    return assignmentTasks.filter((task) => isClassMatching(currentUser.classRoom, task.targetClass));
  }, [assignmentTasks, currentUser.classRoom]);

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

  // Enriched tasks with parsed date & submission status
  const enrichedTasks = useMemo(() => {
    return studentTasks
      .map((task) => {
        const parsedDue = parseAssignmentDate(task.dueDate);
        const parsedCreated = parseAssignmentDate(task.createdAt);
        const effectiveDate = parsedDue || parsedCreated;
        const dateKey = effectiveDate ? toDateKey(effectiveDate) : null;
        const submission = mySubmissionsByTaskId.get(task.id) || null;
        const isSubmitted = Boolean(submission);
        const isOverdue = Boolean(parsedDue && !isSubmitted && parsedDue.getTime() < today.getTime());

        return {
          task,
          parsedDue,
          effectiveDate,
          dateKey,
          submission,
          isSubmitted,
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
  }, [studentTasks, mySubmissionsByTaskId, today]);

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

  // Distinct months that have tasks so student can jump straight to any month with homework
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
    return Array.from(monthMap.values()).sort((a, b) => a.year - b.year || a.month - b.month);
  }, [enrichedTasks]);

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  // Build 42-day (or 35-day) calendar grid starting on Sunday
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const startOffset = firstDayOfMonth.getDay(); // 0 = Sun
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

    const cells: { date: Date; key: string; isCurrentMonth: boolean }[] = [];
    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(currentYear, currentMonth, 1 - startOffset + i);
      cells.push({
        date: cellDate,
        key: toDateKey(cellDate),
        isCurrentMonth: cellDate.getMonth() === currentMonth,
      });
    }
    return cells;
  }, [currentYear, currentMonth]);

  const stats = useMemo(() => {
    const total = enrichedTasks.length;
    const submitted = enrichedTasks.filter((t) => t.isSubmitted).length;
    const pending = total - submitted;
    return { total, submitted, pending };
  }, [enrichedTasks]);

  const filteredAgendaTasks = useMemo(() => {
    return enrichedTasks.filter((item) => {
      if (agendaMode === 'selected_day' && item.dateKey !== selectedDateKey) return false;
      if (statusFilter === 'pending' && item.isSubmitted) return false;
      if (statusFilter === 'submitted' && !item.isSubmitted) return false;
      return true;
    });
  }, [enrichedTasks, agendaMode, selectedDateKey, statusFilter]);

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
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
                ปฏิทินการบ้าน
              </h2>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                รายการงานและกำหนดส่งทั้งหมดที่ครูมอบหมายให้ห้อง {currentUser.classRoom} จะแสดงในปฏิทินนี้โดยอัตโนมัติ
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 rounded-xl bg-slate-50/70 shrink-0">
            <div className="px-4 py-2.5 text-center">
              <div className="text-[11px] font-medium text-slate-500">งานทั้งหมด</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">{stats.total}</div>
            </div>
            <div className="px-4 py-2.5 text-center">
              <div className="text-[11px] font-medium text-red-700">ยังไม่ส่ง</div>
              <div className="text-lg font-bold text-red-700 tabular-nums">{stats.pending}</div>
            </div>
            <div className="px-4 py-2.5 text-center">
              <div className="text-[11px] font-medium text-emerald-700">ส่งแล้ว</div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums">{stats.submitted}</div>
            </div>
          </div>
        </div>

        {/* Quick Jump to Months With Assignments */}
        {activeMonths.length > 0 && (
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 shrink-0">เดือนที่มีงานมอบหมาย:</span>
            {activeMonths.map((m) => {
              const isViewing = m.year === currentYear && m.month === currentMonth;
              return (
                <button
                  key={`${m.year}-${m.month}`}
                  type="button"
                  onClick={() => setViewDate(new Date(m.year, m.month, 1))}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    isViewing
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {formatThaiMonthShortYear(m.year, m.month)} · {m.count} งาน
                  {m.pendingCount > 0 ? ` (ค้าง ${m.pendingCount})` : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Two-Column Calendar + Agenda Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Monthly Calendar Grid */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
          {/* Calendar Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tabular-nums">
              {formatThaiMonthYear(currentYear, currentMonth)}
            </h3>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer transition-colors"
                aria-label="เดือนก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleGoToday}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
              >
                วันนี้
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer transition-colors"
                aria-label="เดือนถัดไป"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {WEEKDAY_HEADERS.map((day, idx) => (
              <div
                key={day}
                className={`py-2 text-center text-xs font-semibold ${
                  idx === 0 || idx === 6 ? 'text-red-700' : 'text-slate-600'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells Grid */}
          <div className="grid grid-cols-7 border-l border-slate-200">
            {calendarDays.map((cell) => {
              const dayTasks = tasksByDateKey.get(cell.key) || [];
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedDateKey;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => handleSelectDay(cell.key, cell.date)}
                  className={`min-h-[78px] sm:min-h-[96px] p-1.5 border-r border-b border-slate-200 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-red-50/70 ring-1 ring-inset ring-red-700'
                      : cell.isCurrentMonth
                      ? 'bg-white hover:bg-slate-50'
                      : 'bg-slate-50/60 text-slate-400 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-semibold flex items-center justify-center tabular-nums ${
                        isToday
                          ? 'bg-red-700 text-white'
                          : cell.isCurrentMonth
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 mt-1 w-full overflow-hidden">
                    {dayTasks.slice(0, 2).map((item) => (
                      <div
                        key={item.task.id}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate flex items-center gap-1 ${
                          item.isSubmitted
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : item.isOverdue
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}
                        title={item.task.title}
                      >
                        {item.isSubmitted ? (
                          <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        ) : (
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                        )}
                        <span className="truncate">{item.task.title}</span>
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <div className="text-[10px] font-semibold text-slate-500 pl-1">
                        +{dayTasks.length - 2} งาน
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-red-700" />
              <span>กำหนดส่ง / ยังไม่ส่ง</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>ส่งงานเรียบร้อยแล้ว</span>
            </span>
          </div>
        </div>

        {/* RIGHT: Assignment Agenda & Action Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col gap-3 pb-3 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                {agendaMode === 'selected_day'
                  ? `งานวันที่ ${selectedDateLabel}`
                  : 'งานที่ได้รับมอบหมายทั้งหมด'}
              </h3>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {filteredAgendaTasks.length} รายการ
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
                  ยังไม่ส่ง
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('submitted')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    statusFilter === 'submitted' ? 'bg-white text-emerald-700 shadow-2xs font-semibold' : 'text-slate-600'
                  }`}
                >
                  ส่งแล้ว
                </button>
              </div>
            </div>
          </div>

          {filteredAgendaTasks.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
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
              {agendaMode === 'selected_day' && studentTasks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAgendaMode('all')}
                  className="mt-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  ดูงานทั้งหมด ({studentTasks.length})
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {filteredAgendaTasks.map((item) => {
                const { task, submission, isSubmitted, isOverdue } = item;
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
                        <span className="inline-flex items-center gap-1 text-slate-600 tabular-nums">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                          +{task.rewardStars} ดาว
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                          isSubmitted
                            ? 'text-emerald-700'
                            : isOverdue
                            ? 'text-rose-700'
                            : 'text-red-700'
                        }`}
                      >
                        {isSubmitted ? (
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
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>เลยกำหนดส่ง</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>ยังไม่ส่ง</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">
                        {task.title}
                      </h4>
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
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700 tabular-nums">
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
                        onClick={() => onGoToSubmitTask(task)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                          isSubmitted
                            ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                            : 'bg-red-700 hover:bg-red-800 text-white'
                        }`}
                      >
                        {isSubmitted ? (
                          <>
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>ดูงานที่ส่ง</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>ไปส่งงานชิ้นนี้</span>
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
    </div>
  );
};
