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

/**
 * Parse Thai or ISO date strings (e.g. "2026-11-30", "15 ก.ย. 2569", "30/03/2569")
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

export function formatThaiDateDisplay(raw?: string): string {
  if (!raw || !raw.trim()) return 'ไม่ได้ระบุกำหนดส่ง';
  const parsed = parseAssignmentDate(raw);
  if (!parsed) return raw;
  return `${parsed.getDate()} ${THAI_MONTH_SHORT[parsed.getMonth()]} ${parsed.getFullYear() + 543}`;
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
