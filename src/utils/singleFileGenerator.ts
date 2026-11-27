export const downloadStandaloneHtml = () => {
  const htmlContent = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JoyJourney</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&family=Kanit:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    html { font-size: 16px; }
    * { font-family: 'Sarabun', 'Kanit', system-ui, -apple-system, sans-serif; }
    body { background-color: #F8FAFC; color: #0F172A; font-size: 1rem; line-height: 1.6; }
  </style>
</head>
<body class="p-4 md:p-8 max-w-6xl mx-auto min-h-screen">
  <!-- Header -->
  <header class="bg-white border border-slate-200 rounded-2xl p-5 mb-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
    <div>
      <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center">
        <span>Joy</span>
        <span class="text-white bg-red-700 px-3 py-0.5 rounded-xl ml-1.5 shadow-2xs font-bold">Journey</span>
      </h1>
      <p class="text-xs text-slate-500 mt-1">ระบบส่งการบ้านและประเมินผลการเรียนรู้</p>
    </div>
    <div class="flex items-center gap-3">
      <div class="bg-slate-50 px-4 py-2 rounded-xl font-semibold text-slate-900 flex items-center gap-2 border border-slate-200 tabular-nums">
        <span class="text-amber-500">★</span>
        <span id="star-counter">100 ดาว</span>
      </div>
    </div>
  </header>

  <!-- Inline Notification Banner -->
  <div id="toast-banner" class="hidden mb-4 p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm font-semibold"></div>

  <!-- Navigation Tabs -->
  <div class="flex flex-wrap gap-2 mb-6 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
    <button onclick="switchTab('homework')" id="tab-homework" class="px-5 py-2.5 bg-red-700 text-white rounded-xl font-semibold text-sm cursor-pointer">เพิ่มชิ้นงาน</button>
    <button onclick="switchTab('quiz')" id="tab-quiz" class="px-5 py-2.5 bg-white text-slate-700 hover:bg-slate-50 rounded-xl font-semibold text-sm cursor-pointer">แบบทดสอบ</button>
    <button onclick="switchTab('scorebook')" id="tab-scorebook" class="px-5 py-2.5 bg-white text-slate-700 hover:bg-slate-50 rounded-xl font-semibold text-sm cursor-pointer">สมุดคะแนน</button>
    <button onclick="switchTab('reflection')" id="tab-reflection" class="px-5 py-2.5 bg-white text-slate-700 hover:bg-slate-50 rounded-xl font-semibold text-sm cursor-pointer">มุมสะท้อน</button>
  </div>

  <!-- Content Container -->
  <div id="tab-content" class="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
    <!-- Tab contents dynamically injected by script -->
  </div>

  <script>
    let userStars = 100;
    let currentTab = 'homework';

    function showBanner(msg) {
      const el = document.getElementById('toast-banner');
      if (!el) return;
      el.innerText = msg;
      el.classList.remove('hidden');
      setTimeout(() => { el.classList.add('hidden'); }, 4000);
    }

    const evalRatings = [
      { text: "1/5 ดาว (ควรปรับปรุง)" },
      { text: "2/5 ดาว (พอใช้)" },
      { text: "3/5 ดาว (ปานกลาง)" },
      { text: "4/5 ดาว (ดี)" },
      { text: "5/5 ดาว (ดีมาก)" }
    ];

    let selectedRating = 5;

    function renderHomework() {
      const container = document.getElementById('tab-content');
      container.innerHTML = \`
        <div class="space-y-6">
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <h2 class="text-lg font-bold text-slate-900">ส่งการบ้าน (Homework Submission)</h2>
            <p class="text-xs font-medium text-slate-500 mt-0.5">กรอกข้อมูลการบ้านเพื่อส่งงานและรับคะแนนดาวสะสม (+50 ดาว)</p>
          </div>
          <form onsubmit="submitHw(event)" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">ชื่องานการบ้าน *</label>
              <input id="hw-title" required class="w-full bg-slate-50 p-3 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-sm" placeholder="เช่น ใบงานที่ 1 ระบบพลังงานทดแทน" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">รายละเอียดการบ้าน</label>
              <textarea id="hw-desc" class="w-full bg-slate-50 p-3 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-sm" rows="3" placeholder="ระบุเนื้อหาหรือข้อความถึงผู้สอน..."></textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">แนบลิงก์ผลงาน</label>
              <input id="hw-link" type="url" class="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 focus:border-red-700 focus:bg-white focus:outline-none text-sm" placeholder="https://drive.google.com/..." />
            </div>
            <button type="submit" class="w-full py-3 bg-red-700 hover:bg-red-800 text-white rounded-xl font-semibold text-sm cursor-pointer transition-colors">
              ส่งการบ้านเข้าสู่ระบบ (+50 ดาว)
            </button>
          </form>
        </div>
      \`;
    }

    function submitHw(e) {
      e.preventDefault();
      userStars += 50;
      document.getElementById('star-counter').innerText = userStars + ' ดาว';
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      showBanner('ส่งการบ้านสำเร็จ ได้รับ +50 ดาวสะสมเรียบร้อยแล้ว');
      document.getElementById('hw-title').value = '';
      document.getElementById('hw-desc').value = '';
      document.getElementById('hw-link').value = '';
    }

    function renderReflection() {
      const container = document.getElementById('tab-content');
      container.innerHTML = \`
        <div class="space-y-6">
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <h2 class="text-lg font-bold text-slate-900">มุมสะท้อนความคิด (Reflection Corner)</h2>
            <p class="text-xs font-medium text-slate-500 mt-0.5">ข้อคิดเห็นของนักเรียนช่วยพัฒนาการจัดการเรียนการสอนให้มีประสิทธิภาพยิ่งขึ้น</p>
          </div>
          <div class="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <label class="block text-sm font-bold text-slate-800">ข้อ 1: ระดับความพึงพอใจต่อกิจกรรมการเรียนรู้ (1-5 ดาว)</label>
            <div class="flex items-center gap-2 py-2" id="star-group">
              \${[1,2,3,4,5].map(i => \`
                <button onclick="setRating(\${i})" class="w-11 h-11 text-xl rounded-xl border cursor-pointer \${i <= selectedRating ? 'bg-red-700 text-white border-red-700' : 'bg-white text-slate-400 border-slate-200'}">★</button>
              \`).join('')}
            </div>
            <div class="text-xs font-semibold text-slate-800 bg-white p-2.5 rounded-lg border border-slate-200 inline-block">
              \${evalRatings[selectedRating - 1].text}
            </div>
          </div>
          <div class="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <label class="block text-sm font-bold text-slate-800">ข้อ 2: สิ่งที่อยากให้ปรับปรุง</label>
            <textarea id="improve-text" class="w-full bg-white p-3 rounded-xl border border-slate-200 focus:border-red-700 focus:outline-none text-sm" rows="3" placeholder="ระบุข้อเสนอแนะเพื่อพัฒนาการเรียนรู้..."></textarea>
          </div>
          <div class="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <label class="block text-sm font-bold text-slate-800">ข้อ 3: ข้อเสนอแนะเพิ่มเติมถึงผู้สอน</label>
            <textarea id="recommend-text" class="w-full bg-white p-3 rounded-xl border border-slate-200 focus:border-red-700 focus:outline-none text-sm" rows="3" placeholder="ระบุข้อความถึงผู้สอน..."></textarea>
          </div>
          <button onclick="submitEvaluation()" class="w-full py-3.5 bg-red-700 hover:bg-red-800 text-white rounded-xl font-semibold text-sm cursor-pointer transition-colors">
            ส่งแบบประเมินสะท้อนคิด (+20 ดาว)
          </button>
        </div>
      \`;
    }

    function setRating(r) {
      selectedRating = r;
      renderReflection();
    }

    function submitEvaluation() {
      userStars += 20;
      document.getElementById('star-counter').innerText = userStars + ' ดาว';
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      showBanner('ส่งมุมสะท้อนสำเร็จ ได้รับ +20 ดาวสะสมเรียบร้อยแล้ว');
    }

    function switchTab(tab) {
      currentTab = tab;
      document.querySelectorAll('#tab-homework, #tab-quiz, #tab-scorebook, #tab-reflection').forEach(b => {
        b.className = 'px-5 py-2.5 bg-white text-slate-700 hover:bg-slate-50 rounded-xl font-semibold text-sm cursor-pointer';
      });
      document.getElementById('tab-' + tab).className = 'px-5 py-2.5 bg-red-700 text-white rounded-xl font-semibold text-sm cursor-pointer';
      if (tab === 'homework') renderHomework();
      else if (tab === 'reflection') renderReflection();
      else if (tab === 'quiz') {
        document.getElementById('tab-content').innerHTML = '<div class="text-center py-10 space-y-3"><h3 class="text-lg font-bold text-slate-900">ระบบแบบทดสอบออนไลน์</h3><p class="text-xs text-slate-600 font-medium">แบบทดสอบประจำรายวิชาพร้อมตรวจคำตอบและบันทึกคะแนนอัตโนมัติ</p><p class="text-xs text-red-700 font-semibold bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg inline-block">กรุณาใช้งานชุดข้อสอบฉบับเต็มบนแพลตฟอร์ม JoyJourney</p></div>';
      } else if (tab === 'scorebook') {
        document.getElementById('tab-content').innerHTML = '<div class="text-center py-10 space-y-3"><h3 class="text-lg font-bold text-slate-900">สมุดคะแนน &amp; เหรียญตราเกียรติยศ</h3><p class="text-xs text-slate-600 font-medium">บันทึกผลสอบ คะแนนการบ้าน และดาวสะสมของผู้เรียน</p></div>';
      }
    }

    // Init
    renderHomework();
  </script>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'JoyJourney_Single_File.html');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

