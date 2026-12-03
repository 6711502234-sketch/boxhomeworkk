import { jsPDF } from 'jspdf';
import {
  AssignmentTask,
  AssessmentPlan,
  Homework,
  StudentAssessmentRecord,
  StudentRecord,
  SubjectScore,
  TeachingSchedule,
  UserProfile,
} from '../types';
import { formatThaiDateDisplay } from './thaiDate';

export interface AdminOverviewStudentRow {
  id: string;
  name: string;
  studentNo: string;
  studentIdCode: string;
  classRoom: string;
  hwTotal: number;
  hwGraded: number;
  scoreCount: number;
  avgScorePct: number;
  latestAssessLevel: string;
  statusLabel: string;
}

export interface ExportSystemSummaryPdfParams {
  adminName: string;
  adminUsername: string;
  classFilter?: string;
  users: UserProfile[];
  students: StudentRecord[];
  overviewStudents: AdminOverviewStudentRow[];
  tasks: AssignmentTask[];
  homeworks: Homework[];
  subjectScores: SubjectScore[];
  assessmentPlans: AssessmentPlan[];
  studentAssessments: StudentAssessmentRecord[];
  teachingSchedules: TeachingSchedule[];
}

const PAGE_W = 1654; // A4 Portrait at ~200 DPI
const PAGE_H = 2339;
const MARGIN_X = 72;
const MARGIN_TOP = 64;
const MARGIN_BOTTOM = 76;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FONT_FAMILY = "'IBM Plex Sans Thai', 'Plus Jakarta Sans', 'Sarabun', sans-serif";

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

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  const safe = String(text ?? '');
  if (!safe) return '';
  if (ctx.measureText(safe).width <= maxW) return safe;
  let cut = safe;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > maxW) {
    cut = cut.slice(0, -1);
  }
  return cut + '…';
}

function parseTimeToMins(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

interface PageContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export async function exportSystemSummaryToPdf(
  params: ExportSystemSummaryPdfParams
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue safely
    }
  }

  const pages: PageContext[] = [];
  let currentY = MARGIN_TOP;

  const createPage = (isFirstPage: boolean): PageContext => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot initialize PDF canvas');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.textBaseline = 'middle';

    if (!isFirstPage) {
      // Running header on subsequent pages
      ctx.fillStyle = '#64748B';
      ctx.font = `600 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.fillText('รายงานสรุปข้อมูลภาพรวมทั้งระบบ · JoyJourney', MARGIN_X, MARGIN_TOP - 16);
      ctx.textAlign = 'right';
      ctx.fillText(
        params.classFilter ? `ห้องเรียน: ${params.classFilter}` : 'ทุกห้องเรียน',
        PAGE_W - MARGIN_X,
        MARGIN_TOP - 16
      );
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, MARGIN_TOP + 8);
      ctx.lineTo(PAGE_W - MARGIN_X, MARGIN_TOP + 8);
      ctx.stroke();
      currentY = MARGIN_TOP + 28;
    } else {
      currentY = MARGIN_TOP;
    }

    const pageObj = { canvas, ctx };
    pages.push(pageObj);
    return pageObj;
  };

  let active = createPage(true);

  const ensureSpace = (neededHeight: number) => {
    if (currentY + neededHeight > PAGE_H - MARGIN_BOTTOM) {
      active = createPage(false);
    }
  };

  const drawSectionHeading = (numLabel: string, title: string, subtitle?: string) => {
    ensureSpace(88);
    const { ctx } = active;
    drawRoundedRect(ctx, MARGIN_X, currentY, CONTENT_W, 56, 12);
    ctx.fillStyle = '#FEF2F2';
    ctx.fill();
    ctx.strokeStyle = '#FECACA';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent badge
    drawRoundedRect(ctx, MARGIN_X + 14, currentY + 11, 76, 34, 8);
    ctx.fillStyle = '#B91C1C';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 20px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(numLabel, MARGIN_X + 52, currentY + 28);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 26px ${FONT_FAMILY}`;
    ctx.fillText(title, MARGIN_X + 106, currentY + 28);

    if (subtitle) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748B';
      ctx.font = `500 20px ${FONT_FAMILY}`;
      ctx.fillText(truncateText(ctx, subtitle, 560), PAGE_W - MARGIN_X - 18, currentY + 28);
      ctx.textAlign = 'left';
    }
    currentY += 72;
  };

  interface TableColumn {
    label: string;
    width: number;
    align?: 'left' | 'center' | 'right';
  }

  const drawTable = (
    columns: TableColumn[],
    rows: { cells: string[]; highlightCol?: number; highlightColor?: string }[],
    emptyMessage: string
  ) => {
    const headerH = 44;
    const rowH = 40;

    const drawHeader = () => {
      const { ctx } = active;
      drawRoundedRect(ctx, MARGIN_X, currentY, CONTENT_W, headerH, 8);
      ctx.fillStyle = '#1E293B';
      ctx.fill();

      let x = MARGIN_X;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 19px ${FONT_FAMILY}`;
      columns.forEach((col) => {
        ctx.textAlign = col.align || 'left';
        const tx =
          col.align === 'center'
            ? x + col.width / 2
            : col.align === 'right'
            ? x + col.width - 12
            : x + 12;
        ctx.fillText(truncateText(ctx, col.label, col.width - 20), tx, currentY + headerH / 2);
        x += col.width;
      });
      ctx.textAlign = 'left';
      currentY += headerH;
    };

    if (rows.length === 0) {
      ensureSpace(headerH + 54);
      drawHeader();
      const { ctx } = active;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(MARGIN_X, currentY, CONTENT_W, 48);
      ctx.strokeStyle = '#E2E8F0';
      ctx.strokeRect(MARGIN_X, currentY, CONTENT_W, 48);
      ctx.fillStyle = '#64748B';
      ctx.font = `500 19px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText(emptyMessage, MARGIN_X + CONTENT_W / 2, currentY + 24);
      ctx.textAlign = 'left';
      currentY += 66;
      return;
    }

    ensureSpace(headerH + rowH);
    drawHeader();

    rows.forEach((row, idx) => {
      if (currentY + rowH > PAGE_H - MARGIN_BOTTOM) {
        active = createPage(false);
        drawHeader();
      }
      const { ctx } = active;
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(MARGIN_X, currentY, CONTENT_W, rowH);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, currentY + rowH);
      ctx.lineTo(MARGIN_X + CONTENT_W, currentY + rowH);
      ctx.stroke();

      let x = MARGIN_X;
      columns.forEach((col, cIdx) => {
        ctx.textAlign = col.align || 'left';
        const isHi = row.highlightCol === cIdx && row.highlightColor;
        ctx.fillStyle = isHi ? row.highlightColor! : cIdx === 1 ? '#0F172A' : '#334155';
        ctx.font = `${isHi || cIdx === 1 ? 600 : 500} 18px ${FONT_FAMILY}`;
        const tx =
          col.align === 'center'
            ? x + col.width / 2
            : col.align === 'right'
            ? x + col.width - 12
            : x + 12;
        ctx.fillText(
          truncateText(ctx, row.cells[cIdx] ?? '-', col.width - 20),
          tx,
          currentY + rowH / 2
        );
        x += col.width;
      });
      ctx.textAlign = 'left';
      currentY += rowH;
    });

    currentY += 24;
  };

  // =========================================================================
  // FILTER DATA BY OPTIONAL CLASSROOM
  // =========================================================================
  const filterQ = (params.classFilter || '').trim().toLowerCase();
  const matchClass = (cls?: string) => {
    if (!filterQ || filterQ === 'all' || filterQ === 'ทุกห้อง' || filterQ === 'ทุกห้องเรียน') {
      return true;
    }
    return (cls || '').toLowerCase().includes(filterQ);
  };

  const filteredTasks = params.tasks.filter(
    (t) =>
      !filterQ ||
      t.targetClass === 'ทุกห้อง' ||
      t.targetClass === 'ทุกห้องเรียน' ||
      matchClass(t.targetClass)
  );
  const filteredHomeworks = params.homeworks.filter((h) => matchClass(h.studentClass));
  const filteredScores = params.subjectScores.filter((s) => matchClass(s.studentClass));
  const filteredPlans = params.assessmentPlans.filter(
    (p) => !filterQ || p.targetClass === 'ทุกห้อง' || matchClass(p.targetClass)
  );
  const filteredAssessments = params.studentAssessments.filter((a) => matchClass(a.studentClass));
  const filteredSchedules = params.teachingSchedules
    .filter((s) => matchClass(s.targetClass))
    .slice()
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

  // =========================================================================
  // PAGE 1 COVER / REPORT HEADER
  // =========================================================================
  {
    const { ctx } = active;
    const bannerH = 156;
    drawRoundedRect(ctx, MARGIN_X, currentY, CONTENT_W, bannerH, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    // Red left accent stripe inside banner
    drawRoundedRect(ctx, MARGIN_X + 20, currentY + 24, 10, bannerH - 48, 5);
    ctx.fillStyle = '#DC2626';
    ctx.fill();

    ctx.fillStyle = '#F87171';
    ctx.font = `700 20px ${FONT_FAMILY}`;
    ctx.fillText('JOYJOURNEY WORKSPACE · EXECUTIVE SYSTEM REPORT', MARGIN_X + 48, currentY + 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 38px ${FONT_FAMILY}`;
    ctx.fillText('รายงานสรุปข้อมูลภาพรวมทั้งระบบ', MARGIN_X + 48, currentY + 86);

    const dateThai = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });
    const scopeLabel = params.classFilter ? `ห้องเรียน: ${params.classFilter}` : 'ขอบเขต: ทุกห้องเรียนทั้งระบบ';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 21px ${FONT_FAMILY}`;
    ctx.fillText(
      truncateText(
        ctx,
        `${scopeLabel}   |   วันที่ออกรายงาน: ${dateThai}   |   ผู้จัดทำ: ${params.adminName} (${params.adminUsername})`,
        CONTENT_W - 76
      ),
      MARGIN_X + 48,
      currentY + 126
    );
    currentY += bannerH + 28;
  }

  // =========================================================================
  // SECTION 1: EXECUTIVE SYSTEM KPIs
  // =========================================================================
  {
    drawSectionHeading(
      'ส่วนที่ 1',
      'สรุปภาพรวมระบบและตัวชี้วัดหลัก (System Overview)',
      `ข้อมูล ณ ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.`
    );

    const studentUsers = params.users.filter((u) => u.role === 'student').length;
    const teacherUsers = params.users.filter((u) => u.role === 'teacher').length;
    const adminUsers = params.users.filter((u) => u.role === 'admin').length;

    const gradedHw = filteredHomeworks.filter((h) => h.status === 'graded');
    const hwPassed = gradedHw.filter((h) => (h.score || 0) >= (h.maxScore || 10) * 0.6).length;
    const hwGradedPct =
      filteredHomeworks.length > 0 ? Math.round((gradedHw.length / filteredHomeworks.length) * 100) : 0;
    const hwPassPct = gradedHw.length > 0 ? Math.round((hwPassed / gradedHw.length) * 100) : 0;

    const avgScorePct =
      filteredScores.length > 0
        ? Math.round(
            filteredScores.reduce((sum, s) => sum + (s.score / (s.maxScore || 1)) * 100, 0) /
              filteredScores.length
          )
        : 0;

    const assessPassCount = filteredAssessments.filter((a) => a.passed).length;
    const assessPassPct =
      filteredAssessments.length > 0
        ? Math.round((assessPassCount / filteredAssessments.length) * 100)
        : 0;

    const totalTeachMinutes = filteredSchedules.reduce((sum, s) => {
      const dur = s.durationMinutes ?? Math.max(30, parseTimeToMins(s.endTime) - parseTimeToMins(s.startTime));
      return sum + dur;
    }, 0);
    const totalTeachHours = (totalTeachMinutes / 60).toFixed(1);

    const cards = [
      {
        label: 'ผู้ใช้งานทั้งหมด',
        value: `${params.users.length} คน`,
        sub: `นร. ${studentUsers} · ครู ${teacherUsers} · แอดมิน ${adminUsers}`,
        accent: '#0284C7',
        bg: '#F0F9FF',
        border: '#BAE6FD',
      },
      {
        label: 'ชิ้นงานที่มอบหมาย',
        value: `${filteredTasks.length} ชิ้น`,
        sub: 'ภาระงานและการบ้านที่เปิดรับ',
        accent: '#D97706',
        bg: '#FFFBEB',
        border: '#FDE68A',
      },
      {
        label: 'การส่งการบ้าน',
        value: `${filteredHomeworks.length} งาน`,
        sub: `ตรวจแล้ว ${gradedHw.length} (${hwGradedPct}%) · ผ่าน ${hwPassPct}%`,
        accent: '#059669',
        bg: '#ECFDF5',
        border: '#A7F3D0',
      },
      {
        label: 'ปฏิทินการสอน (จ.–ศ.)',
        value: `${filteredSchedules.length} คาบ`,
        sub: `รวมเวลาสอน ${totalTeachHours} ชั่วโมง`,
        accent: '#4F46E5',
        bg: '#EEF2FF',
        border: '#C7D2FE',
      },
      {
        label: 'คะแนนเก็บรายวิชา',
        value: `${filteredScores.length} รายการ`,
        sub: `คะแนนเฉลี่ยทั้งกลุ่ม ${avgScorePct}%`,
        accent: '#B91C1C',
        bg: '#FEF2F2',
        border: '#FECACA',
      },
      {
        label: 'ประเมินนักเรียน (K/P/A)',
        value: `${filteredAssessments.length} คน`,
        sub: `${filteredPlans.length} แผน · ผ่านเกณฑ์ ${assessPassCount} (${assessPassPct}%)`,
        accent: '#0F766E',
        bg: '#F0FDFA',
        border: '#99F6E4',
      },
    ];

    ensureSpace(260);
    const { ctx } = active;
    const cols = 3;
    const gap = 18;
    const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
    const cardH = 112;

    cards.forEach((c, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const x = MARGIN_X + col * (cardW + gap);
      const y = currentY + row * (cardH + gap);

      drawRoundedRect(ctx, x, y, cardW, cardH, 14);
      ctx.fillStyle = c.bg;
      ctx.fill();
      ctx.strokeStyle = c.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = `600 20px ${FONT_FAMILY}`;
      ctx.fillText(c.label, x + 20, y + 28);

      ctx.fillStyle = c.accent;
      ctx.font = `700 32px ${FONT_FAMILY}`;
      ctx.fillText(c.value, x + 20, y + 64);

      ctx.fillStyle = '#334155';
      ctx.font = `500 17px ${FONT_FAMILY}`;
      ctx.fillText(truncateText(ctx, c.sub, cardW - 36), x + 20, y + 94);
    });

    currentY += 2 * (cardH + gap) + 12;
  }

  // =========================================================================
  // SECTION 2: STUDENT ACHIEVEMENT ROSTER OVERVIEW
  // =========================================================================
  drawSectionHeading(
    'ส่วนที่ 2',
    'สรุปผลสัมฤทธิ์นักเรียนรายบุคคล (แยกตามชั้นและห้อง)',
    `จำนวน ${params.overviewStudents.length} คน`
  );
  drawTable(
    [
      { label: 'ลำดับ', width: 70, align: 'center' },
      { label: 'ชื่อ - นามสกุล นักเรียน', width: 390, align: 'left' },
      { label: 'ห้อง / เลขที่', width: 170, align: 'center' },
      { label: 'การบ้าน (ตรวจแล้ว)', width: 220, align: 'center' },
      { label: 'คะแนนเฉลี่ย', width: 220, align: 'center' },
      { label: 'ผลประเมิน K/P/A', width: 220, align: 'center' },
      { label: 'สถานะรวม', width: 220, align: 'center' },
    ],
    params.overviewStudents.map((st, idx) => ({
      cells: [
        String(idx + 1),
        st.name,
        `${st.classRoom} (${st.studentNo})`,
        `${st.hwTotal} งาน (${st.hwGraded} ตรวจแล้ว)`,
        `${st.avgScorePct}% (${st.scoreCount} รายการ)`,
        st.latestAssessLevel,
        st.statusLabel,
      ],
      highlightCol: 6,
      highlightColor:
        st.statusLabel === 'ดีเยี่ยม'
          ? '#047857'
          : st.statusLabel === 'ผ่านเกณฑ์'
          ? '#334155'
          : '#B45309',
    })),
    'ไม่พบข้อมูลนักเรียนในขอบเขตที่เลือก'
  );

  // =========================================================================
  // SECTION 3: ASSIGNMENT TASKS & HOMEWORK SUBMISSIONS SUMMARY
  // =========================================================================
  drawSectionHeading(
    'ส่วนที่ 3',
    'สรุปชิ้นงานที่มอบหมายและสถานะการส่งการบ้าน',
    `ชิ้นงาน ${filteredTasks.length} ชิ้น · ส่งแล้ว ${filteredHomeworks.length} งาน`
  );
  drawTable(
    [
      { label: 'ลำดับ', width: 70, align: 'center' },
      { label: 'ชื่อชิ้นงาน / ภาระงาน', width: 470, align: 'left' },
      { label: 'รายวิชา', width: 230, align: 'left' },
      { label: 'ห้องเป้าหมาย', width: 180, align: 'center' },
      { label: 'กำหนดส่ง', width: 220, align: 'center' },
      { label: 'เต็ม', width: 120, align: 'center' },
      { label: 'ส่งแล้ว / ตรวจแล้ว', width: 220, align: 'center' },
    ],
    filteredTasks.map((task, idx) => {
      const subs = filteredHomeworks.filter(
        (h) => h.taskId === task.id || h.title === task.title
      );
      const gradedSubs = subs.filter((h) => h.status === 'graded').length;
      return {
        cells: [
          String(idx + 1),
          task.title,
          task.subject || '-',
          task.targetClass || 'ทุกห้อง',
          formatThaiDateDisplay(task.dueDate),
          String(task.maxScore || 10),
          `${subs.length} / ${gradedSubs} งาน`,
        ],
      };
    }),
    'ยังไม่มีชิ้นงานที่มอบหมายในระบบ'
  );

  // =========================================================================
  // SECTION 4: SUBJECT SCORES SUMMARY
  // =========================================================================
  drawSectionHeading(
    'ส่วนที่ 4',
    'สรุปคะแนนเก็บรายวิชาแยกตามห้องเรียน',
    `บันทึกแล้ว ${filteredScores.length} รายการ`
  );
  const sortedScores = filteredScores
    .slice()
    .sort((a, b) => a.studentClass.localeCompare(b.studentClass, 'th') || a.studentName.localeCompare(b.studentName, 'th'));

  drawTable(
    [
      { label: 'ลำดับ', width: 70, align: 'center' },
      { label: 'ชื่อ - นามสกุล นักเรียน', width: 350, align: 'left' },
      { label: 'ห้อง / เลขที่', width: 170, align: 'center' },
      { label: 'รายวิชา', width: 250, align: 'left' },
      { label: 'รายการคะแนน', width: 370, align: 'left' },
      { label: 'คะแนนที่ได้', width: 160, align: 'center' },
      { label: 'ร้อยละ', width: 140, align: 'center' },
    ],
    sortedScores.map((s, idx) => {
      const pct = Math.round((s.score / (s.maxScore || 1)) * 100);
      return {
        cells: [
          String(idx + 1),
          s.studentName,
          `${s.studentClass} (${s.studentNo || '-'})`,
          s.subject,
          s.title,
          `${s.score} / ${s.maxScore}`,
          `${pct}%`,
        ],
        highlightCol: 6,
        highlightColor: pct >= 80 ? '#047857' : pct >= 60 ? '#0369A1' : '#B91C1C',
      };
    }),
    'ยังไม่มีข้อมูลคะแนนเก็บรายวิชา'
  );

  // =========================================================================
  // SECTION 5: STUDENT ASSESSMENTS (K / P / A) PLANS & EVALUATIONS BY CLASS
  // =========================================================================
  const l4 = filteredAssessments.filter((a) => a.overallLevel === 'ดีมาก').length;
  const l3 = filteredAssessments.filter((a) => a.overallLevel === 'ดี').length;
  const l2 = filteredAssessments.filter((a) => a.overallLevel === 'ผ่าน').length;
  const l1 = filteredAssessments.filter((a) => a.overallLevel === 'ไม่ผ่าน').length;

  drawSectionHeading(
    'ส่วนที่ 5',
    'แผนการจัดการเรียนรู้และผลประเมินนักเรียน (K / P / A)',
    `ดีมาก ${l4} · ดี ${l3} · ผ่าน ${l2} · ไม่ผ่าน ${l1}`
  );

  // 5A: Assessment Plans table
  drawTable(
    [
      { label: 'ลำดับ', width: 70, align: 'center' },
      { label: 'หน่วยการเรียนรู้ / เรื่อง', width: 410, align: 'left' },
      { label: 'ห้องเรียน / วิชา', width: 230, align: 'left' },
      { label: 'ตัวชี้วัด K (ความรู้)', width: 260, align: 'left' },
      { label: 'ตัวชี้วัด P (ทักษะ)', width: 270, align: 'left' },
      { label: 'ตัวชี้วัด A (คุณลักษณะ)', width: 270, align: 'left' },
    ],
    filteredPlans.map((plan, idx) => ({
      cells: [
        String(idx + 1),
        `${plan.unitName ? plan.unitName + ' · ' : ''}${plan.lessonTopic || plan.planTitle}`,
        `${plan.targetClass} · ${plan.subject}`,
        plan.objectiveK || `${plan.knowledgeCriteria?.length || 0} เกณฑ์ด้าน K`,
        plan.objectiveP || `${plan.skillCriteria.length} เกณฑ์ด้าน P`,
        plan.objectiveA || `${plan.affectiveCriteria.length} เกณฑ์ด้าน A`,
      ],
    })),
    'ยังไม่มีแผนประเมิน K/P/A ในระบบ'
  );

  // 5B: Student Assessments grouped by classroom
  const sortedAssessments = filteredAssessments
    .slice()
    .sort((a, b) => a.studentClass.localeCompare(b.studentClass, 'th') || a.studentName.localeCompare(b.studentName, 'th'));

  drawTable(
    [
      { label: 'ลำดับ', width: 70, align: 'center' },
      { label: 'ชื่อ - นามสกุล นักเรียน', width: 370, align: 'left' },
      { label: 'ห้อง / เลขที่', width: 170, align: 'center' },
      { label: 'ด้าน K (ความรู้)', width: 190, align: 'center' },
      { label: 'ด้าน P (ทักษะ)', width: 190, align: 'center' },
      { label: 'ด้าน A (คุณลักษณะ)', width: 200, align: 'center' },
      { label: 'ระดับคุณภาพ', width: 160, align: 'center' },
      { label: 'ผล', width: 160, align: 'center' },
    ],
    sortedAssessments.map((a, idx) => ({
      cells: [
        String(idx + 1),
        a.studentName,
        `${a.studentClass} (${a.studentNo || '-'})`,
        `${a.knowledgeTotal ?? 0} / ${a.knowledgeMax ?? 0}`,
        `${a.skillTotal} / ${a.skillMax}`,
        `${a.affectiveTotal} / ${a.affectiveMax}`,
        a.overallLevel,
        a.passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์',
      ],
      highlightCol: 7,
      highlightColor: a.passed ? '#047857' : '#B91C1C',
    })),
    'ยังไม่มีผลประเมินนักเรียนด้าน K/P/A'
  );

  // =========================================================================
  // SECTION 6: TEACHING CALENDAR SCHEDULES SUMMARY (MON–FRI)
  // =========================================================================
  drawSectionHeading(
    'ส่วนที่ 6',
    'สรุปปฏิทินการสอน (วันจันทร์ – วันศุกร์)',
    `ทั้งหมด ${filteredSchedules.length} คาบสอน`
  );
  drawTable(
    [
      { label: 'ลำดับ', width: 70, align: 'center' },
      { label: 'วันที่สอน', width: 210, align: 'left' },
      { label: 'เวลาที่สอน', width: 190, align: 'center' },
      { label: 'ห้องเรียน', width: 160, align: 'center' },
      { label: 'รายวิชา / หัวข้อที่สอน', width: 510, align: 'left' },
      { label: 'ครูผู้สอน', width: 230, align: 'left' },
      { label: 'ภาคเรียน', width: 140, align: 'center' },
    ],
    filteredSchedules.map((sch, idx) => ({
      cells: [
        String(idx + 1),
        formatThaiDateDisplay(sch.date),
        `${sch.startTime}–${sch.endTime} น.`,
        sch.targetClass,
        sch.topic ? `${sch.subject} (${sch.topic})` : sch.subject,
        sch.teacherName,
        sch.academicTerm || '-',
      ],
    })),
    'ยังไม่มีรายการตารางสอนในปฏิทิน'
  );

  // =========================================================================
  // ADD FOOTER WITH PAGE NUMBERS TO ALL GENERATED PAGES
  // =========================================================================
  const totalPages = pages.length;
  const generatedLabel = `สร้างเอกสารเมื่อ ${new Date().toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })}`;

  pages.forEach((p, idx) => {
    const { ctx } = p;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, PAGE_H - 54);
    ctx.lineTo(PAGE_W - MARGIN_X, PAGE_H - 54);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `500 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${generatedLabel} · JoyJourney Workspace`, MARGIN_X, PAGE_H - 30);

    ctx.textAlign = 'right';
    ctx.font = `600 18px ${FONT_FAMILY}`;
    ctx.fillText(`หน้า ${idx + 1} / ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 30);
    ctx.textAlign = 'left';
  });

  // =========================================================================
  // COMPILE MULTI-PAGE A4 PORTRAIT PDF & SAVE
  // =========================================================================
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  pages.forEach((p, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = p.canvas.toDataURL('image/png', 1.0);
    pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `รายงานสรุปทั้งระบบ_JoyJourney_${dateTag}.pdf`;
  pdf.save(fileName);
  return fileName;
}
