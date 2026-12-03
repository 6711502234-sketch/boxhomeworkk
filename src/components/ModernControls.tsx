import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
} from 'lucide-react';

export interface ModernSelectOption {
  value: string;
  label: string;
  description?: string;
  meta?: string;
}

interface FloatingPosition {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

function computeFloatingPosition(
  triggerEl: HTMLElement | null,
  preferredWidth: number,
  estimatedHeight: number
): FloatingPosition {
  if (!triggerEl) {
    return { top: 0, left: 0, width: preferredWidth, openUpward: false };
  }
  const rect = triggerEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(Math.max(rect.width, preferredWidth), vw - 16);
  let left = rect.left;
  if (left + width > vw - 8) {
    left = Math.max(8, vw - width - 8);
  }
  const spaceBelow = vh - rect.bottom;
  const spaceAbove = rect.top;
  const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
  const top = openUpward
    ? Math.max(8, rect.top - estimatedHeight - 6)
    : Math.min(vh - 16, rect.bottom + 6);

  return { top, left, width, openUpward };
}

/* ============================================================================
   1. ModernSelect — International Scrollable Dropdown / Combobox
   ============================================================================ */
interface ModernSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ModernSelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  searchable?: boolean;
  allowCustom?: boolean;
  customPlaceholder?: string;
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md';
  ariaLabel?: string;
  className?: string;
  minPopoverWidth?: number;
}

export const ModernSelect: React.FC<ModernSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'เลือกรายการ...',
  icon,
  searchable,
  allowCustom = false,
  customPlaceholder = 'พิมพ์ค้นหา หรือกำหนดค่าเอง...',
  theme = 'light',
  size = 'md',
  ariaLabel,
  className = '',
  minPopoverWidth = 220,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<FloatingPosition>({
    top: 0,
    left: 0,
    width: 240,
    openUpward: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const showSearch = searchable ?? (allowCustom || options.length > 7);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.value} ${opt.description || ''} ${opt.meta || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  const updatePosition = () => {
    const estHeight = Math.min(320, (showSearch ? 56 : 16) + Math.max(options.length, 2) * 40 + 24);
    setPos(computeFloatingPosition(triggerRef.current, minPopoverWidth, estHeight));
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    const timer = setTimeout(() => {
      if (showSearch && searchInputRef.current) {
        searchInputRef.current.focus();
      }
      const activeEl = listRef.current?.querySelector('[data-selected="true"]');
      if (activeEl && 'scrollIntoView' in activeEl) {
        (activeEl as HTMLElement).scrollIntoView({ block: 'nearest' });
      }
    }, 20);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, options.length, showSearch]);

  const handleToggle = () => {
    if (!isOpen) {
      setQuery('');
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handlePick = (val: string) => {
    onChange(val);
    setIsOpen(false);
    setQuery('');
  };

  const isDark = theme === 'dark';
  const triggerSizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-3.5 py-2.5 text-xs sm:text-sm rounded-xl';

  const displayLabel = selectedOption?.label || (value ? value : placeholder);
  const hasValue = Boolean(selectedOption || value);

  const exactMatchesOption =
    query.trim() !== '' &&
    options.some(
      (o) =>
        o.value.toLowerCase() === query.trim().toLowerCase() ||
        o.label.toLowerCase() === query.trim().toLowerCase()
    );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`w-full flex items-center justify-between gap-2 text-left border transition-all cursor-pointer outline-none ${triggerSizeClass} ${
          isDark
            ? isOpen
              ? 'bg-zinc-950 border-red-500 text-white ring-1 ring-red-500/30'
              : 'bg-zinc-950/80 border-zinc-700 hover:border-zinc-500 text-white'
            : isOpen
            ? 'bg-white border-red-700 text-slate-900 ring-2 ring-red-700/10'
            : 'bg-slate-50 hover:bg-white border-slate-200 hover:border-slate-300 text-slate-800'
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {icon && <span className="shrink-0 opacity-75">{icon}</span>}
          <span
            className={`truncate font-medium ${
              hasValue
                ? isDark
                  ? 'text-white'
                  : 'text-slate-900'
                : isDark
                ? 'text-zinc-500'
                : 'text-slate-400'
            }`}
          >
            {displayLabel}
          </span>
          {selectedOption?.meta && (
            <span
              className={`hidden sm:inline text-[11px] font-medium shrink-0 tabular-nums ${
                isDark ? 'text-zinc-400' : 'text-slate-400'
              }`}
            >
              · {selectedOption.meta}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-red-700' : isDark ? 'text-zinc-400' : 'text-slate-400'
          }`}
        />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className={`rounded-xl border shadow-xl overflow-hidden animate-in fade-in duration-100 ${
              isDark
                ? 'bg-zinc-900 border-zinc-700 text-white ring-1 ring-black/40'
                : 'bg-white border-slate-200 text-slate-900 ring-1 ring-slate-950/5'
            }`}
          >
            {showSearch && (
              <div
                className={`p-2 border-b ${
                  isDark ? 'border-zinc-800 bg-zinc-950/60' : 'border-slate-100 bg-slate-50/70'
                }`}
              >
                <div className="relative flex items-center">
                  <Search
                    className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${
                      isDark ? 'text-zinc-500' : 'text-slate-400'
                    }`}
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && allowCustom && query.trim()) {
                        e.preventDefault();
                        handlePick(query.trim());
                      }
                    }}
                    placeholder={customPlaceholder}
                    className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs border outline-none ${
                      isDark
                        ? 'bg-zinc-900 border-zinc-700 focus:border-red-500 text-white placeholder:text-zinc-500'
                        : 'bg-white border-slate-200 focus:border-red-700 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>
                {allowCustom && query.trim() && !exactMatchesOption && (
                  <button
                    type="button"
                    onClick={() => handlePick(query.trim())}
                    className={`mt-1.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left flex items-center justify-between cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-red-700/90 hover:bg-red-700 text-white'
                        : 'bg-red-50 hover:bg-red-100 text-red-800'
                    }`}
                  >
                    <span className="truncate">ใช้ค่าที่พิมพ์: &ldquo;{query.trim()}&rdquo;</span>
                    <span className="text-[10px] opacity-80 shrink-0 ml-2">Enter</span>
                  </button>
                )}
              </div>
            )}

            <div
              ref={listRef}
              className="max-h-60 overflow-y-auto overscroll-contain p-1.5 space-y-0.5 scroll-smooth"
            >
              {filteredOptions.length === 0 ? (
                <div
                  className={`px-3 py-4 text-center text-xs ${
                    isDark ? 'text-zinc-400' : 'text-slate-500'
                  }`}
                >
                  {allowCustom
                    ? 'พิมพ์ค่าที่ต้องการด้านบนแล้วกด Enter'
                    : 'ไม่พบรายการที่ตรงกัน'}
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      data-selected={isSelected ? 'true' : 'false'}
                      onClick={() => handlePick(opt.value)}
                      className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? isDark
                            ? 'bg-red-700 text-white'
                            : 'bg-red-50 text-red-900'
                          : isDark
                          ? 'text-zinc-200 hover:bg-zinc-800'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-[13px] font-semibold truncate">
                          {opt.label}
                        </div>
                        {opt.description && (
                          <div
                            className={`text-[11px] truncate mt-0.5 ${
                              isSelected
                                ? isDark
                                  ? 'text-red-100'
                                  : 'text-red-700'
                                : isDark
                                ? 'text-zinc-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {opt.description}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {opt.meta && (
                          <span
                            className={`text-[11px] font-medium tabular-nums ${
                              isSelected
                                ? isDark
                                  ? 'text-red-100'
                                  : 'text-red-700'
                                : isDark
                                ? 'text-zinc-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {opt.meta}
                          </span>
                        )}
                        {isSelected && (
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isDark ? 'text-white' : 'text-red-700'
                            }`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

/* ============================================================================
   2. ModernTimePicker — International Dual-Column Scroll-Wheel Time Selector
   ============================================================================ */
interface ModernTimePickerProps {
  value: string; // HH:MM
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const TIME_QUICK_PRESETS = ['08:30', '12:00', '16:30', '20:00', '23:59'];

export const ModernTimePicker: React.FC<ModernTimePickerProps> = ({
  value,
  onChange,
  ariaLabel = 'เลือกเวลา',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<FloatingPosition>({
    top: 0,
    left: 0,
    width: 288,
    openUpward: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const hourListRef = useRef<HTMLDivElement>(null);
  const minuteListRef = useRef<HTMLDivElement>(null);

  const [parsedHour, parsedMinute] = useMemo(() => {
    const match = /^(\d{1,2}):(\d{2})$/.exec((value || '').trim());
    if (!match) return ['23', '59'];
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    return [String(h).padStart(2, '0'), String(m).padStart(2, '0')];
  }, [value]);

  const updatePosition = () => {
    setPos(computeFloatingPosition(triggerRef.current, 288, 320));
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const scrollSelectedToCenter = () => {
      const hEl = hourListRef.current?.querySelector(`[data-hour="${parsedHour}"]`) as HTMLElement | null;
      const mEl = minuteListRef.current?.querySelector(`[data-minute="${parsedMinute}"]`) as HTMLElement | null;
      if (hEl) hEl.scrollIntoView({ block: 'center' });
      if (mEl) mEl.scrollIntoView({ block: 'center' });
    };

    const timer = setTimeout(scrollSelectedToCenter, 20);

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) updatePosition();
          setIsOpen((prev) => !prev);
        }}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer outline-none ${
          isOpen
            ? 'bg-white border-red-700 text-slate-900 ring-2 ring-red-700/10'
            : 'bg-slate-50 hover:bg-white border-slate-300 hover:border-slate-400 text-slate-900'
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Clock className="w-4 h-4 text-red-700 shrink-0" />
          <span className="text-xs sm:text-sm font-bold font-mono tabular-nums text-slate-900">
            {parsedHour}:{parsedMinute}
          </span>
          <span className="text-xs font-medium text-slate-500">น.</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-red-700' : ''
          }`}
        />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: 288,
              zIndex: 9999,
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl ring-1 ring-slate-950/5 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-red-700" />
                <span className="text-xs font-bold text-slate-700">หมุนเลือกเวลา (24 ชม.)</span>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-red-700">
                {parsedHour}:{parsedMinute} น.
              </span>
            </div>

            {/* Dual Scroll-Wheel Columns */}
            <div className="grid grid-cols-2 divide-x divide-slate-100 bg-white">
              {/* Hour Column */}
              <div>
                <div className="py-1.5 text-center text-[11px] font-semibold text-slate-400 border-b border-slate-100">
                  ชั่วโมง
                </div>
                <div
                  ref={hourListRef}
                  className="h-44 overflow-y-auto overscroll-contain snap-y snap-mandatory p-1.5 space-y-0.5 scroll-smooth"
                >
                  {HOURS_24.map((h) => {
                    const active = h === parsedHour;
                    return (
                      <button
                        key={h}
                        type="button"
                        data-hour={h}
                        onClick={() => onChange(`${h}:${parsedMinute}`)}
                        className={`w-full py-1.5 rounded-lg text-sm font-mono tabular-nums snap-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-red-700 text-white font-bold shadow-2xs'
                            : 'text-slate-700 hover:bg-slate-100 font-medium'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Minute Column */}
              <div>
                <div className="py-1.5 text-center text-[11px] font-semibold text-slate-400 border-b border-slate-100">
                  นาที
                </div>
                <div
                  ref={minuteListRef}
                  className="h-44 overflow-y-auto overscroll-contain snap-y snap-mandatory p-1.5 space-y-0.5 scroll-smooth"
                >
                  {MINUTES_60.map((m) => {
                    const active = m === parsedMinute;
                    return (
                      <button
                        key={m}
                        type="button"
                        data-minute={m}
                        onClick={() => onChange(`${parsedHour}:${m}`)}
                        className={`w-full py-1.5 rounded-lg text-sm font-mono tabular-nums snap-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white font-bold shadow-2xs'
                            : 'text-slate-700 hover:bg-slate-100 font-medium'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Presets + Done */}
            <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {TIME_QUICK_PRESETS.map((preset) => {
                  const isActive = `${parsedHour}:${parsedMinute}` === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        onChange(preset);
                        setIsOpen(false);
                      }}
                      className={`px-1.5 py-1 rounded-md text-[11px] font-mono font-semibold tabular-nums cursor-pointer transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-red-100 text-red-800'
                          : 'text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0 transition-colors"
              >
                ตกลง
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

/* ============================================================================
   3. ModernDatePicker — International Dropdown Calendar Picker
   ============================================================================ */
interface ModernDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];
const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];
const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function toIsoDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const ModernDatePicker: React.FC<ModernDatePickerProps> = ({
  value,
  onChange,
  ariaLabel = 'เลือกวันที่',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const selectedDate = useMemo(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || '').trim());
    if (!match) return new Date();
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }, [value]);

  const [viewMonth, setViewMonth] = useState<Date>(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const [pos, setPos] = useState<FloatingPosition>({
    top: 0,
    left: 0,
    width: 300,
    openUpward: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    setPos(computeFloatingPosition(triggerRef.current, 300, 340));
  };

  useEffect(() => {
    if (!isOpen) return;
    setViewMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, selectedDate]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const total = firstDay + daysInMonth > 35 ? 42 : 35;

    const cells: { date: Date; iso: string; inMonth: boolean }[] = [];
    for (let i = 0; i < total; i++) {
      const d = new Date(year, month, 1 - firstDay + i);
      cells.push({
        date: d,
        iso: toIsoDateStr(d),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [viewMonth]);

  const todayIso = toIsoDateStr(new Date());
  const selectedIso = toIsoDateStr(selectedDate);
  const displayThaiDate = `${selectedDate.getDate()} ${
    THAI_MONTHS_SHORT[selectedDate.getMonth()]
  } ${selectedDate.getFullYear() + 543}`;

  const pickOffsetDays = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    onChange(toIsoDateStr(d));
    setIsOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) updatePosition();
          setIsOpen((prev) => !prev);
        }}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer outline-none ${
          isOpen
            ? 'bg-white border-red-700 text-slate-900 ring-2 ring-red-700/10'
            : 'bg-slate-50 hover:bg-white border-slate-300 hover:border-slate-400 text-slate-900'
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Calendar className="w-4 h-4 text-red-700 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold tabular-nums truncate text-slate-900">
            {displayThaiDate}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-red-700' : ''
          }`}
        />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: 300,
              zIndex: 9999,
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl ring-1 ring-slate-950/5 overflow-hidden"
          >
            {/* Calendar Month Header */}
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                }
                className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 text-slate-600 cursor-pointer transition-colors"
                aria-label="เดือนก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums">
                {THAI_MONTHS_FULL[viewMonth.getMonth()]} {viewMonth.getFullYear() + 543}
              </span>
              <button
                type="button"
                onClick={() =>
                  setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                }
                className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 text-slate-600 cursor-pointer transition-colors"
                aria-label="เดือนถัดไป"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header + Grid */}
            <div className="p-3">
              <div className="grid grid-cols-7 mb-1">
                {WEEKDAYS.map((w, idx) => (
                  <div
                    key={w}
                    className={`text-center text-[11px] font-semibold py-1 ${
                      idx === 0 || idx === 6 ? 'text-red-700' : 'text-slate-400'
                    }`}
                  >
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {calendarCells.map((cell) => {
                  const isSel = cell.iso === selectedIso;
                  const isTod = cell.iso === todayIso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => {
                        onChange(cell.iso);
                        setIsOpen(false);
                      }}
                      className={`h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-red-700 text-white font-bold shadow-2xs'
                          : isTod
                          ? 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-300 hover:bg-red-100'
                          : cell.inMonth
                          ? 'text-slate-800 hover:bg-slate-100'
                          : 'text-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {cell.date.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Quick Relative Offsets */}
            <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => pickOffsetDays(0)}
                className="px-2 py-1 rounded-md font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                วันนี้
              </button>
              <div className="flex items-center gap-1">
                {[3, 7, 14].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => pickOffsetDays(d)}
                    className="px-2 py-1 rounded-md font-semibold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                  >
                    +{d} วัน
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

/* ============================================================================
   4. ModernMultiSelect — Multi-Checkbox Dropdown for Batch Classroom Selection
   ============================================================================ */
interface ModernMultiSelectProps {
  options: ModernSelectOption[];
  onApply: (selectedValues: string[]) => void;
  placeholder?: string;
  applyLabel?: string;
  allowCustom?: boolean;
  customPlaceholder?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
  className?: string;
  minPopoverWidth?: number;
}

export const ModernMultiSelect: React.FC<ModernMultiSelectProps> = ({
  options,
  onApply,
  placeholder = 'เลือกหลายรายการ...',
  applyLabel = 'เพิ่มที่เลือก',
  allowCustom = false,
  customPlaceholder = 'ค้นหา หรือพิมพ์เพิ่มเอง...',
  size = 'sm',
  ariaLabel,
  className = '',
  minPopoverWidth = 260,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [customExtras, setCustomExtras] = useState<ModernSelectOption[]>([]);
  const [pos, setPos] = useState<FloatingPosition>({
    top: 0,
    left: 0,
    width: 260,
    openUpward: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const mergedOptions = useMemo(() => {
    const map = new Map<string, ModernSelectOption>();
    options.forEach((o) => map.set(o.value, o));
    customExtras.forEach((o) => {
      if (!map.has(o.value)) map.set(o.value, o);
    });
    return Array.from(map.values());
  }, [options, customExtras]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mergedOptions;
    return mergedOptions.filter((opt) =>
      `${opt.label} ${opt.value} ${opt.description || ''}`.toLowerCase().includes(q)
    );
  }, [mergedOptions, query]);

  const updatePosition = () => {
    setPos(computeFloatingPosition(triggerRef.current, minPopoverWidth, 340));
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  const toggleVal = (val: string) => {
    setSelected((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleAddCustom = () => {
    const clean = query.trim();
    if (!clean) return;
    if (!mergedOptions.some((o) => o.value.toLowerCase() === clean.toLowerCase())) {
      setCustomExtras((prev) => [...prev, { value: clean, label: clean }]);
    }
    setSelected((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setQuery('');
  };

  const handleConfirm = () => {
    if (selected.length === 0) {
      setIsOpen(false);
      return;
    }
    onApply(selected);
    setSelected([]);
    setQuery('');
    setIsOpen(false);
  };

  const triggerSizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-3.5 py-2.5 text-xs sm:text-sm rounded-xl';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) {
            updatePosition();
            setIsOpen(true);
          } else {
            setIsOpen(false);
          }
        }}
        aria-label={ariaLabel || placeholder}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 text-left border transition-all cursor-pointer outline-none ${triggerSizeClass} ${
          isOpen
            ? 'bg-white border-red-700 text-slate-900 ring-2 ring-red-700/10'
            : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
        } ${className}`}
      >
        <span className="truncate font-semibold text-slate-800">{placeholder}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-red-700' : ''
          }`}
        />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl ring-1 ring-slate-950/5 overflow-hidden"
          >
            <div className="p-2 border-b border-slate-100 bg-slate-50/80 space-y-1.5">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && allowCustom && query.trim()) {
                      e.preventDefault();
                      handleAddCustom();
                    }
                  }}
                  placeholder={customPlaceholder}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs border border-slate-200 focus:border-red-700 bg-white outline-none text-slate-900"
                />
              </div>
              {allowCustom &&
                query.trim() &&
                !mergedOptions.some(
                  (o) => o.value.toLowerCase() === query.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    onClick={handleAddCustom}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left bg-red-50 hover:bg-red-100 text-red-800 cursor-pointer"
                  >
                    + เพิ่มห้อง &ldquo;{query.trim()}&rdquo;
                  </button>
                )}
            </div>

            <div className="max-h-52 overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
              {filteredOptions.map((opt) => {
                const isChecked = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleVal(opt.value)}
                    className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                      isChecked
                        ? 'bg-red-50 text-red-900 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isChecked
                            ? 'bg-red-700 border-red-700 text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" />}
                      </span>
                      <span className="truncate">{opt.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelected([])}
                className="px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                ล้าง ({selected.length})
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={selected.length === 0}
                className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
              >
                {applyLabel} ({selected.length})
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

