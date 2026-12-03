const THAI_MONTH_SHORT = [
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

const THAI_MONTH_FULL = [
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

const THAI_MONTH_TOKEN_MAP: Record<string, number> = {
  'ม.ค.': 0,
  'ม.ค': 0,
  'มกราคม': 0,
  'ก.พ.': 1,
  'ก.พ': 1,
  'กุมภาพันธ์': 1,
  'มี.ค.': 2,
  'มี.ค': 2,
  'มีนาคม': 2,
  'เม.ย.': 3,
  'เม.ย': 3,
  'เมษายน': 3,
  'พ.ค.': 4,
  'พ.ค': 4,
  'พฤษภาคม': 4,
  'มิ.ย.': 5,
  'มิ.ย': 5,
  'มิถุนายน': 5,
  'ก.ค.': 6,
  'ก.ค': 6,
  'กรกฎาคม': 6,
  'ส.ค.': 7,
  'ส.ค': 7,
  'สิงหาคม': 7,
  'ก.ย.': 8,
  'ก.ย': 8,
  'กันยายน': 8,
  'ต.ค.': 9,
  'ต.ค': 9,
  'ตุลาคม': 9,
  'พ.ย.': 10,
  'พ.ย': 10,
  'พฤศจิกายน': 10,
  'ธ.ค.': 11,
  'ธ.ค': 11,
  'ธันวาคม': 11,
};

function normalizeYear(rawYear: number): number {
  if (rawYear > 2400) return rawYear - 543;
  if (rawYear >= 50 && rawYear < 100) return rawYear + 2500 - 543;
  if (rawYear > 0 && rawYear < 50) return 2000 + rawYear;
  return rawYear;
}

function extractExplicitTime(raw: string): { hours: number; minutes: number } | null {
  const match = raw.match(/(?:T|\s|เวลา\s*)(\d{1,2})[:.](\d{2})(?:\s*น\.?)?/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return { hours, minutes };
}

/**
 * Parse Thai or ISO date strings (e.g. "2026-11-30", "2026-11-30T16:30", "15 ก.ย. 2569", "30/03/2569")
 * into a local Date (year, month, day at 00:00:00). Returns null if unparseable.
 */
export function parseAssignmentDate(raw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'ไม่มีกำหนด' || trimmed === '-') return null;

  // 1. ISO YYYY-MM-DD (optionally with time)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const year = normalizeYear(Number(isoMatch[1]));
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return new Date(year, month, day);
    }
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]) - 1;
    const year = normalizeYear(Number(slashMatch[3]));
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return new Date(year, month, day);
    }
  }

  // 3. Thai text date e.g. "15 ก.ย. 2569" or "30 มีนาคม 2569"
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    const dayNum = Number(parts[0]);
    if (!Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
      for (let i = 1; i < parts.length; i++) {
        const token = parts[i];
        if (token in THAI_MONTH_TOKEN_MAP) {
          const month = THAI_MONTH_TOKEN_MAP[token];
          const yearToken = parts[i + 1] ? Number(parts[i + 1].replace(/\D/g, '')) : NaN;
          const year = !Number.isNaN(yearToken) && yearToken > 0 ? normalizeYear(yearToken) : new Date().getFullYear();
          return new Date(year, month, dayNum);
        }
      }
    }
  }

  // 4. Native Date fallback
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  return null;
}

/**
 * Parse assignment deadline including time.
 * When no explicit time is provided (legacy date-only strings), defaults to 23:59:59.999 of that day.
 */
export function parseAssignmentDeadline(
  raw?: string
): { date: Date; hasExplicitTime: boolean } | null {
  const baseDate = parseAssignmentDate(raw);
  if (!baseDate || !raw) return null;

  const explicitTime = extractExplicitTime(raw.trim());
  if (explicitTime) {
    return {
      date: new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate(),
        explicitTime.hours,
        explicitTime.minutes,
        0,
        0
      ),
      hasExplicitTime: true,
    };
  }

  return {
    date: new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      23,
      59,
      59,
      999
    ),
    hasExplicitTime: false,
  };
}

/**
 * Returns true strictly after the assignment deadline date and time have passed.
 */
export function isAssignmentExpired(raw?: string, now: Date = new Date()): boolean {
  const parsed = parseAssignmentDeadline(raw);
  if (!parsed) return false;
  if (parsed.hasExplicitTime) {
    return now.getTime() >= parsed.date.getTime();
  }
  return now.getTime() > parsed.date.getTime();
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toIsoInputDate(raw?: string, fallbackOffsetDays = 7): string {
  const parsed = parseAssignmentDate(raw);
  if (parsed) return toDateKey(parsed);
  const d = new Date();
  d.setDate(d.getDate() + fallbackOffsetDays);
  return toDateKey(d);
}

export function extractInputTime(raw?: string, fallback = '23:59'): string {
  if (!raw) return fallback;
  const explicit = extractExplicitTime(raw.trim());
  if (!explicit) return fallback;
  return `${String(explicit.hours).padStart(2, '0')}:${String(explicit.minutes).padStart(2, '0')}`;
}

export function combineDateAndTime(dateStr: string, timeStr: string): string {
  const safeDate = toIsoInputDate(dateStr);
  const cleanTime = /^\d{2}:\d{2}$/.test(timeStr.trim()) ? timeStr.trim() : '23:59';
  return `${safeDate}T${cleanTime}`;
}

export function formatThaiTimeDisplay(raw?: string): string | null {
  if (!raw) return null;
  const explicit = extractExplicitTime(raw.trim());
  if (!explicit) return null;
  return `${String(explicit.hours).padStart(2, '0')}:${String(explicit.minutes).padStart(2, '0')} น.`;
}

export function formatThaiDateDisplay(raw?: string): string {
  if (!raw || !raw.trim()) return 'ไม่ได้ระบุกำหนดส่ง';
  const parsed = parseAssignmentDate(raw);
  if (!parsed) return raw;
  const datePart = `${parsed.getDate()} ${THAI_MONTH_SHORT[parsed.getMonth()]} ${parsed.getFullYear() + 543}`;
  const timePart = formatThaiTimeDisplay(raw);
  return timePart ? `${datePart} · ${timePart}` : datePart;
}

export function formatThaiMonthYear(year: number, monthZeroIndexed: number): string {
  return `${THAI_MONTH_FULL[monthZeroIndexed]} พ.ศ. ${year + 543}`;
}

export function formatThaiMonthShortYear(year: number, monthZeroIndexed: number): string {
  return `${THAI_MONTH_SHORT[monthZeroIndexed]} ${year + 543}`;
}

export function getRelativeDateInputValue(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateKey(d);
}

export function getRelativeDateTimeInputValue(offsetDays: number, timeStr = '23:59'): string {
  return combineDateAndTime(getRelativeDateInputValue(offsetDays), timeStr);
}

/**
 * Derive Thai academic semester label (e.g. "เทอม 1/2569", "เทอม 2/2569") from a date string.
 * Thai school year: May-Oct = Term 1, Nov-Apr = Term 2.
 */
export function deriveAcademicTerm(rawDate?: string): string {
  const parsed = parseAssignmentDate(rawDate) || new Date();
  const month = parsed.getMonth();
  const gregorianYear = parsed.getFullYear();
  if (month >= 4 && month <= 9) {
    return `เทอม 1/${gregorianYear + 543}`;
  }
  if (month >= 10) {
    return `เทอม 2/${gregorianYear + 543}`;
  }
  return `เทอม 2/${gregorianYear + 542}`;
}

export function getDefaultAcademicTerms(): string[] {
  const now = new Date();
  const currentBe = now.getFullYear() + 543;
  return [
    `เทอม 1/${currentBe}`,
    `เทอม 2/${currentBe}`,
    `ภาคฤดูร้อน/${currentBe}`,
    `เทอม 1/${currentBe + 1}`,
    `เทอม 2/${currentBe + 1}`,
  ];
}
