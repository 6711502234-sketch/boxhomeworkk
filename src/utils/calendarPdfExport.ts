import { jsPDF } from 'jspdf';
import { AssignmentTask, TeachingSchedule } from '../types';
import { formatThaiDateDisplay, formatThaiMonthYear } from './thaiDate';

export interface PastelWeekdayStyle {
  dayIndex: 1 | 2 | 3 | 4 | 5;
  dayShort: string;
  dayFull: string;
  colorName: string;
  headerBg: string;
  cellBg: string;
  cardBg: string;
  cardHoverBg: string;
  border: string;
  cardBorder: string;
  accentText: string;
  mutedText: string;
  dotHex: string;
  iconBg: string;
}

export const MON_TO_FRI_PASTEL_THEME: Record<1 | 2 | 3 | 4 | 5, PastelWeekdayStyle> = {
  1: {
    dayIndex: 1,
    dayShort: 'จันทร์',
    dayFull: 'วันจันทร์',
    colorName: 'เหลืองพาสเทล',
    headerBg: '#FEF3C7',
    cellBg: '#FFFDF2',
    cardBg: '#FEF9C3',
    cardHoverBg: '#FEF08A',
    border: '#FDE68A',
    cardBorder: '#FCD34D',
    accentText: '#854D0E',
    mutedText: '#A16207',
    dotHex: '#F59E0B',
    iconBg: '#FEF08A',
  },
  2: {
    dayIndex: 2,
    dayShort: 'อังคาร',
    dayFull: 'วันอังคาร',
    colorName: 'ชมพูพาสเทล',
    headerBg: '#FCE7F3',
    cellBg: '#FFF7FA',
    cardBg: '#FCE7F3',
    cardHoverBg: '#FBCFE8',
    border: '#FBCFE8',
    cardBorder: '#F9A8D4',
    accentText: '#9D174D',
    mutedText: '#BE185D',
    dotHex: '#EC4899',
    iconBg: '#FBCFE8',
  },
  3: {
    dayIndex: 3,
    dayShort: 'พุธ',
    dayFull: 'วันพุธ',
    colorName: 'เขียวพาสเทล',
    headerBg: '#DCFCE7',
    cellBg: '#F4FDF7',
    cardBg: '#DCFCE7',
    cardHoverBg: '#BBF7D0',
    border: '#BBF7D0',
    cardBorder: '#86EFAC',
    accentText: '#166534',
    mutedText: '#15803D',
    dotHex: '#22C55E',
    iconBg: '#BBF7D0',
  },
  4: {
    dayIndex: 4,
    dayShort: 'พฤหัสบดี',
    dayFull: 'วันพฤหัสบดี',
    colorName: 'ส้มพาสเทล',
    headerBg: '#FFEDD5',
    cellBg: '#FFF9F2',
    cardBg: '#FFEDD5',
    cardHoverBg: '#FED7AA',
    border: '#FED7AA',
    cardBorder: '#FDBA74',
    accentText: '#9A3412',
    mutedText: '#C2410C',
    dotHex: '#F97316',
    iconBg: '#FED7AA',
  },
  5: {
    dayIndex: 5,
    dayShort: 'ศุกร์',
    dayFull: 'วันศุกร์',
    colorName: 'ฟ้าพาสเทล',
    headerBg: '#E0F2FE',
    cellBg: '#F4FAFF',
    cardBg: '#E0F2FE',
    cardHoverBg: '#BAE6FD',
    border: '#BAE6FD',
    cardBorder: '#7DD3FC',
    accentText: '#075985',
    mutedText: '#0369A1',
    dotHex: '#0EA5E9',
    iconBg: '#BAE6FD',
  },
};

export interface CalendarPdfCell {
  date: Date;
  key: string;
  isCurrentMonth: boolean;
  weekday: 1 | 2 | 3 | 4 | 5;
}

export interface ExportCalendarPdfParams {
  mode?: 'week';
  teacherName: string;
  isTeacher: boolean;
  termLabel: string;
  classLabel: string;
  currentYear: number;
  currentMonth: number;
  weekDays: CalendarPdfCell[];
  schedulesByDateKey: Map<string, TeachingSchedule[]>;
  tasksByDateKey: Map<string, { task: AssignmentTask; timeLabel?: string }[]>;
  startHour: number;
  endHour: number;
}

function parseTimeToMins(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return 8 * 60 + 30;
  return Math.min(23, Math.max(0, Number(m[1]))) * 60 + Math.min(59, Math.max(0, Number(m[2])));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return cut + '…';
}

function drawCuteWeekdayIconOnCanvas(
  ctx: CanvasRenderingContext2D,
  dayIndex: 1 | 2 | 3 | 4 | 5,
  cx: number,
  cy: number,
  size: number,
  strokeColor: string,
  fillColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = fillColor;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (dayIndex === 1) {
    // Crescent moon + tiny star (Monday)
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.44, Math.PI * 0.3, Math.PI * 1.65);
    ctx.quadraticCurveTo(size * 0.08, -size * 0.08, size * 0.25, size * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(size * 0.35, -size * 0.3, size * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = strokeColor;
    ctx.fill();
  } else if (dayIndex === 2) {
    // 5-petal blossom (Tuesday)
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = Math.cos(ang) * size * 0.25;
      const py = Math.sin(ang) * size * 0.25;
      ctx.beginPath();
      ctx.arc(px, py, size * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = strokeColor;
    ctx.fill();
  } else if (dayIndex === 3) {
    // Sprout / leaf (Wednesday)
    ctx.beginPath();
    ctx.moveTo(0, size * 0.42);
    ctx.lineTo(0, -size * 0.05);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-size * 0.22, -size * 0.12, size * 0.24, size * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(size * 0.22, -size * 0.18, size * 0.24, size * 0.14, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (dayIndex === 4) {
    // Warm sun (Thursday)
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * size * 0.35, Math.sin(ang) * size * 0.35);
      ctx.lineTo(Math.cos(ang) * size * 0.46, Math.sin(ang) * size * 0.46);
      ctx.stroke();
    }
  } else {
    // Fluffy cloud (Friday)
    ctx.beginPath();
    ctx.arc(-size * 0.2, size * 0.06, size * 0.2, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(0, -size * 0.12, size * 0.24, Math.PI, Math.PI * 1.95);
    ctx.arc(size * 0.24, size * 0.06, size * 0.18, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export async function exportTeachingCalendarToPdf(params: ExportCalendarPdfParams): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check resolves late
    }
  }

  const width = 2480;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot initialize PDF canvas');
  }

  const fontFamily = "'IBM Plex Sans Thai', 'Plus Jakarta Sans', 'Sarabun', sans-serif";

  // Page backdrop
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const marginX = 76;
  const marginY = 66;
  const contentW = width - marginX * 2;

  // Soft header container
  const headerH = 148;
  drawRoundedRect(ctx, marginX, marginY, contentW, headerH, 24);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Accent emblem block
  drawRoundedRect(ctx, marginX + 28, marginY + 30, 88, 88, 20);
  ctx.fillStyle = '#FEF2F2';
  ctx.fill();
  ctx.strokeStyle = '#FECACA';
  ctx.stroke();

  // Simple calendar glyph inside emblem
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, marginX + 49, marginY + 52, 46, 44, 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(marginX + 49, marginY + 68);
  ctx.lineTo(marginX + 95, marginY + 68);
  ctx.stroke();

  // Title & Subtitles
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 40px ${fontFamily}`;
  const mainTitle = params.isTeacher
    ? 'ตารางสอนประจำสัปดาห์ (จันทร์ – ศุกร์)'
    : 'ตารางเรียนและงานประจำสัปดาห์ (จันทร์ – ศุกร์)';
  ctx.fillText(mainTitle, marginX + 140, marginY + 54);

  const rangeText =
    params.weekDays.length === 5
      ? `ช่วงวันที่ ${formatThaiDateDisplay(params.weekDays[0].key)} – ${formatThaiDateDisplay(params.weekDays[4].key)}`
      : formatThaiMonthYear(params.currentYear, params.currentMonth);

  ctx.fillStyle = '#475569';
  ctx.font = `500 25px ${fontFamily}`;
  const metaLine = [
    `${params.isTeacher ? 'ผู้สอน' : 'ผู้เรียน'}: ${params.teacherName}`,
    rangeText,
    `ภาคเรียน: ${params.termLabel}`,
    `ห้องเรียน: ${params.classLabel}`,
  ].join('  ·  ');
  ctx.fillText(truncateTextToWidth(ctx, metaLine, contentW - 430), marginX + 140, marginY + 102);

  // Pastel color swatch legend in header right
  const legendStartX = width - marginX - 310;
  ctx.font = `600 20px ${fontFamily}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('สีพาสเทลประจำวัน (จ.–ศ.)', legendStartX, marginY + 46);
  ([1, 2, 3, 4, 5] as const).forEach((d, idx) => {
    const theme = MON_TO_FRI_PASTEL_THEME[d];
    const sx = legendStartX + idx * 58;
    const sy = marginY + 86;
    drawRoundedRect(ctx, sx, sy, 48, 32, 10);
    ctx.fillStyle = theme.headerBg;
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = theme.accentText;
    ctx.font = `700 18px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.'][idx], sx + 24, sy + 17);
  });
  ctx.textAlign = 'left';

  const bodyTop = marginY + headerH + 28;
  const footerH = 44;
  const gridH = height - marginY - footerH - bodyTop;

  // WEEKLY TIME-ON-TOP, MON-FRI DAYS-ON-LEFT PASTEL TIMETABLE
  {
    const dayColW = 310;
    const timelineW = contentW - dayColW;
    const timeHeaderH = 82;
    const rowsBodyH = gridH - timeHeaderH;
    const rowH = rowsBodyH / 5;

    const totalHours = Math.max(1, params.endHour - params.startHour);
    const pxPerHour = timelineW / totalHours;
    const startMinsOrigin = params.startHour * 60;

    // Outer table frame
    drawRoundedRect(ctx, marginX, bodyTop, contentW, gridH, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top-left corner header ("วัน / เวลา")
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(marginX + 2, bodyTop + 2, dayColW - 2, timeHeaderH - 2);
    ctx.fillStyle = '#334155';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('วัน (จ.–ศ.) / เวลา', marginX + dayColW / 2, bodyTop + timeHeaderH / 2);

    // Top horizontal time axis headers & vertical gridlines
    for (let h = params.startHour; h <= params.endHour; h++) {
      const x = marginX + dayColW + (h - params.startHour) * pxPerHour;
      if (h < params.endHour) {
        // Highlight lunch hour header slightly
        ctx.fillStyle = h === 12 ? '#F1F5F9' : '#F8FAFC';
        ctx.fillRect(x, bodyTop + 2, pxPerHour - (h === params.endHour - 1 ? 2 : 0), timeHeaderH - 2);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E293B';
        ctx.font = `700 22px ${fontFamily}`;
        ctx.fillText(
          `${String(h).padStart(2, '0')}:00`,
          x + pxPerHour / 2,
          bodyTop + (h === 12 ? 28 : timeHeaderH / 2)
        );
        if (h === 12) {
          ctx.fillStyle = '#64748B';
          ctx.font = `600 17px ${fontFamily}`;
          ctx.fillText('พักเที่ยง', x + pxPerHour / 2, bodyTop + 56);
        }
      }

      // Vertical hour divider through header and body
      ctx.strokeStyle = h === params.startHour ? '#CBD5E1' : '#E2E8F0';
      ctx.lineWidth = h === params.startHour ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, bodyTop);
      ctx.lineTo(x, bodyTop + gridH);
      ctx.stroke();

      // 30-min vertical dashed guide
      if (h < params.endHour) {
        const midX = x + pxPerHour * 0.5;
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(midX, bodyTop + timeHeaderH);
        ctx.lineTo(midX, bodyTop + gridH);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Header bottom divider
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, bodyTop + timeHeaderH);
    ctx.lineTo(marginX + contentW, bodyTop + timeHeaderH);
    ctx.stroke();

    // 5 Equal Monday-Friday Pastel Rows (Days on Left)
    params.weekDays.forEach((cell, idx) => {
      const theme = MON_TO_FRI_PASTEL_THEME[cell.weekday];
      const ry = bodyTop + timeHeaderH + idx * rowH;

      // Left weekday pastel header box
      ctx.fillStyle = theme.headerBg;
      ctx.fillRect(marginX + 2, ry + 1, dayColW - 3, rowH - (idx === 4 ? 3 : 2));

      // Right horizontal timeline pastel track
      ctx.fillStyle = theme.cellBg;
      ctx.fillRect(marginX + dayColW + 1, ry + 1, timelineW - 3, rowH - (idx === 4 ? 3 : 2));

      // Subtle lunch band across timeline row
      if (params.startHour <= 12 && params.endHour >= 13) {
        const lunchX = marginX + dayColW + (12 - params.startHour) * pxPerHour;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
        ctx.fillRect(lunchX, ry + 1, pxPerHour, rowH - 2);
      }

      // Row divider
      if (idx > 0) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(marginX, ry);
        ctx.lineTo(marginX + contentW, ry);
        ctx.stroke();
      }

      // Cute weekday icon + Day name + Date + Homework count
      drawCuteWeekdayIconOnCanvas(
        ctx,
        cell.weekday,
        marginX + 42,
        ry + 44,
        28,
        theme.accentText,
        theme.iconBg
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = theme.accentText;
      ctx.font = `700 28px ${fontFamily}`;
      ctx.fillText(theme.dayFull, marginX + 74, ry + 44);

      ctx.fillStyle = theme.mutedText;
      ctx.font = `600 21px ${fontFamily}`;
      ctx.fillText(formatThaiDateDisplay(cell.key), marginX + 26, ry + 92);

      const daySchedules = (params.schedulesByDateKey.get(cell.key) || [])
        .slice()
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      const dayTasks = params.tasksByDateKey.get(cell.key) || [];

      ctx.fillStyle = '#475569';
      ctx.font = `600 19px ${fontFamily}`;
      const summaryTxt = [
        daySchedules.length > 0 ? `${daySchedules.length} คาบสอน` : 'ไม่มีคาบสอน',
        dayTasks.length > 0 ? `งาน ${dayTasks.length}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      ctx.fillText(summaryTxt, marginX + 26, ry + 128);

      if (dayTasks.length > 0) {
        drawRoundedRect(ctx, marginX + 24, ry + 150, dayColW - 48, 36, 9);
        ctx.fillStyle = '#FEF2F2';
        ctx.fill();
        ctx.strokeStyle = '#FECACA';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#991B1B';
        ctx.font = `600 17px ${fontFamily}`;
        ctx.fillText(
          truncateTextToWidth(ctx, `งาน: ${dayTasks[0].task.subject} (${dayTasks[0].task.targetClass})`, dayColW - 64),
          marginX + 34,
          ry + 168
        );
      }

      // Compute vertical sub-lanes for concurrent classes on the same day
      const items = daySchedules.map((sched) => {
        const sMin = parseTimeToMins(sched.startTime);
        const eMin = Math.max(sMin + 30, parseTimeToMins(sched.endTime));
        return { sched, sMin, eMin, lane: 0, laneCount: 1 };
      });
      const laneEnds: number[] = [];
      items.forEach((it) => {
        let laneIdx = laneEnds.findIndex((endM) => endM <= it.sMin);
        if (laneIdx === -1) {
          laneIdx = laneEnds.length;
          laneEnds.push(it.eMin);
        } else {
          laneEnds[laneIdx] = it.eMin;
        }
        it.lane = laneIdx;
      });
      items.forEach((it) => {
        const concurrent = items.filter((o) => it.sMin < o.eMin && o.sMin < it.eMin);
        it.laneCount = Math.max(...concurrent.map((c) => c.lane), 0) + 1;
      });

      // Draw Teaching Schedule blocks horizontally by startTime & endTime
      items.forEach(({ sched, sMin, eMin, lane, laneCount }) => {
        const leftPx =
          marginX + dayColW + Math.max(0, ((sMin - startMinsOrigin) / 60) * pxPerHour) + 4;
        const rawW = ((eMin - sMin) / 60) * pxPerHour - 8;
        const cardW = Math.max(76, Math.min(marginX + contentW - leftPx - 4, rawW));
        const usableRowH = rowH - 16;
        const laneH = usableRowH / laneCount;
        const topPx = ry + 8 + lane * laneH + 2;
        const cardH = Math.max(48, laneH - 4);

        drawRoundedRect(ctx, leftPx, topPx, cardW, cardH, 14);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = theme.mutedText;
        ctx.font = `700 18px ${fontFamily}`;
        ctx.fillText(
          truncateTextToWidth(ctx, `${sched.startTime}–${sched.endTime} น.`, cardW - 20),
          leftPx + 12,
          topPx + 22
        );

        ctx.fillStyle = theme.accentText;
        ctx.font = `700 22px ${fontFamily}`;
        ctx.fillText(
          truncateTextToWidth(ctx, `${sched.targetClass} · ${sched.subject}`, cardW - 20),
          leftPx + 12,
          topPx + 50
        );

        if (cardH >= 88 && sched.topic) {
          ctx.fillStyle = '#334155';
          ctx.font = `500 18px ${fontFamily}`;
          ctx.fillText(
            truncateTextToWidth(ctx, sched.topic, cardW - 20),
            leftPx + 12,
            topPx + 78
          );
        }
      });
    });
  }

  // Quiet Footer
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = `500 20px ${fontFamily}`;
  ctx.fillText(
    `สร้างเอกสารเมื่อ ${new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}`,
    marginX,
    height - 32
  );
  ctx.textAlign = 'right';
  ctx.fillText('ปฏิทินการสอน จันทร์–ศุกร์ (เรียงตรงตามเวลาที่สอน)', width - marginX, height - 32);

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 297, 210);

  const safePeriod =
    params.weekDays.length === 5
      ? `${params.weekDays[0].key}_to_${params.weekDays[4].key}`
      : `${params.currentYear}-${String(params.currentMonth + 1).padStart(2, '0')}`;
  const fileName = `teaching_calendar_mon_fri_${safePeriod}.pdf`;
  pdf.save(fileName);
  return fileName;
}
