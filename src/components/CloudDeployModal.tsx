import React, { useState, useEffect } from 'react';
import appletConfig from '../../firebase-applet-config.json';
import { testConnection, firestoreDatabaseId } from '../firebase';
import {
  DoodleCloud,
  DoodleCheck,
  DoodleSparkles,
  DoodleShield,
  DoodleRocket,
  DoodleClose,
  DoodleLink,
} from './DoodleIcons';
import {
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Database,
  GitBranch,
  KeyRound,
} from 'lucide-react';

interface CloudDeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  onManualSyncAll?: () => Promise<void>;
  counts?: {
    tasks: number;
    homeworks: number;
    evaluations: number;
    reflections: number;
    students: number;
    exams: number;
    lessons: number;
  };
}

export const CloudDeployModal: React.FC<CloudDeployModalProps> = ({
  isOpen,
  onClose,
  onManualSyncAll,
  counts,
}) => {
  const [activeTab, setActiveTab] = useState<'firebase' | 'oauth' | 'github'>('firebase');
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://localhost:3000';
  const currentHostname =
    typeof window !== 'undefined' ? window.location.hostname : 'localhost';

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    testConnection().then((ok) => {
      if (mounted) setIsConnected(ok);
    });
    return () => {
      mounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    setSyncSuccessMsg('');
    try {
      const ok = await testConnection();
      setIsConnected(ok);
      if (onManualSyncAll) {
        await onManualSyncAll();
      }
      setSyncSuccessMsg('ซิงก์ข้อมูลทั้งหมดขึ้น Cloud Firestore สำเร็จเรียบร้อยแล้ว!');
    } catch (e) {
      console.warn('Manual sync error:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  const envBlock = `VITE_FIREBASE_API_KEY="${appletConfig.apiKey}"
VITE_FIREBASE_AUTH_DOMAIN="${appletConfig.authDomain}"
VITE_FIREBASE_PROJECT_ID="${appletConfig.projectId}"
VITE_FIREBASE_DATABASE_ID="${firestoreDatabaseId || appletConfig.firestoreDatabaseId}"
VITE_FIREBASE_STORAGE_BUCKET="${appletConfig.storageBucket}"
VITE_FIREBASE_MSG_SENDER_ID="${appletConfig.messagingSenderId}"
VITE_FIREBASE_APP_ID="${appletConfig.appId}"
VITE_GOOGLE_OAUTH_CLIENT_ID="${appletConfig.oAuthClientId}"`;

  const gitCommands = `git init
git add .
git commit -m "Initial commit: JoyJourney with Firebase Firestore"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/joyjourney-classroom.git
git push -u origin main`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <DoodleCloud className="w-6 h-6 text-red-700" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                ศูนย์เชื่อมต่อระบบคลาวด์ (Firebase &amp; GitHub)
              </h2>
              <p className="text-xs font-medium text-slate-500">
                จัดการฐานข้อมูล Cloud Firestore • ตั้งค่า Google OAuth • ซิงก์โค้ดขึ้น GitHub
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
            title="ปิดหน้าต่าง"
          >
            <DoodleClose className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-slate-100/70 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('firebase')}
            className={`py-2 px-3 rounded-xl border font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'firebase'
                ? 'bg-red-700 text-white border-red-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>1. ฐานข้อมูล Firebase</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('oauth')}
            className={`py-2 px-3 rounded-xl border font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'oauth'
                ? 'bg-red-700 text-white border-red-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>2. ตั้งค่า Google OAuth</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('github')}
            className={`py-2 px-3 rounded-xl border font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'github'
                ? 'bg-red-700 text-white border-red-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <GitBranch className="w-4 h-4 shrink-0" />
            <span>3. เชื่อมต่อ GitHub</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'firebase' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
                    <DoodleCheck className="w-5 h-5 text-emerald-700" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">
                        สถานะ Cloud Firestore:
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          isConnected === false
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {isConnected === null
                          ? 'กำลังตรวจสอบ...'
                          : isConnected
                          ? 'เชื่อมต่อออนไลน์พร้อมใช้งาน'
                          : 'โหมดออฟไลน์สำรอง'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600 mt-1">
                      Project ID: <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">{appletConfig.projectId}</code>
                    </p>
                    <p className="text-xs font-medium text-slate-600 mt-0.5">
                      Database ID:{' '}
                      <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                        {firestoreDatabaseId || appletConfig.firestoreDatabaseId}
                      </code>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSyncNow}
                  disabled={isSyncing}
                  className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'กำลังซิงก์ข้อมูล...' : 'ซิงก์ข้อมูลขึ้น Cloud ตอนนี้'}</span>
                </button>
              </div>

              {syncSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
                  <DoodleSparkles className="w-4 h-4 shrink-0" />
                  <span>{syncSuccessMsg}</span>
                </div>
              )}

              {counts && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <div className="text-xs font-medium text-slate-500">งานที่มอบหมาย</div>
                    <div className="text-xl font-bold text-slate-900 tabular-nums">{counts.tasks}</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <div className="text-xs font-medium text-slate-500">การบ้านที่ส่ง</div>
                    <div className="text-xl font-bold text-slate-900 tabular-nums">{counts.homeworks}</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <div className="text-xs font-medium text-slate-500">รายชื่อนักเรียน</div>
                    <div className="text-xl font-bold text-slate-900 tabular-nums">{counts.students}</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <div className="text-xs font-medium text-slate-500">ผลสะท้อนคิด</div>
                    <div className="text-xl font-bold text-slate-900 tabular-nums">{counts.evaluations}</div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <DoodleShield className="w-4 h-4 text-red-700" />
                  <span>ลิงก์จัดการฐานข้อมูล Firebase Console โดยตรง</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://console.firebase.google.com/project/${appletConfig.projectId}/firestore/databases/${firestoreDatabaseId || appletConfig.firestoreDatabaseId}/data`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                  >
                    <span>เปิดดูตารางข้อมูล Firestore</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://console.firebase.google.com/project/${appletConfig.projectId}/authentication/users`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                  >
                    <span>จัดการผู้ใช้ Firebase Auth</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'oauth' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">
                  วิธีตั้งค่า JavaScript Origin ใน Google Cloud Console
                </h3>
                <p className="text-xs font-medium text-slate-700 leading-relaxed">
                  ระบบใช้การยืนยันตัวตนผ่าน <strong>บัญชี Google (Google Sign-In)</strong> เท่านั้น
                  หากต้องการให้ป๊อปอัป Google OAuth เปิดได้บนโดเมนของคุณ ให้เพิ่มโดเมนตาม 2 ขั้นตอนด้านล่างนี้:
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-xs sm:text-sm text-slate-900">
                  ขั้นตอนที่ 1: เพิ่มโดเมนใน Firebase Console &rarr; Authentication &rarr; Settings &rarr; Authorized domains
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-800 break-all">
                    {currentHostname}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(currentHostname, 'auth-domain')}
                    className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl font-semibold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    {copiedId === 'auth-domain' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedId === 'auth-domain' ? 'คัดลอกแล้ว' : 'คัดลอกโดเมน'}</span>
                  </button>
                </div>
                <a
                  href={`https://console.firebase.google.com/project/${appletConfig.projectId}/authentication/settings`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                >
                  <span>ไปที่หน้า Firebase Authorized Domains</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-xs sm:text-sm text-slate-900">
                  ขั้นตอนที่ 2: เพิ่ม URL ใน Google Cloud Console &rarr; Credentials &rarr; OAuth 2.0 Client IDs &rarr; Authorized JavaScript origins
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-800 break-all">
                    {currentOrigin}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(currentOrigin, 'js-origin')}
                    className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl font-semibold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    {copiedId === 'js-origin' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedId === 'js-origin' ? 'คัดลอกแล้ว' : 'คัดลอก Origin'}</span>
                  </button>
                </div>
                <a
                  href={`https://console.cloud.google.com/apis/credentials?project=${appletConfig.projectId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors"
                >
                  <span>ไปที่หน้า Google Cloud Console Credentials</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {activeTab === 'github' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <DoodleRocket className="w-4 h-4 text-red-700" />
                  <span>วิธีซิงก์โค้ดขึ้น GitHub และนำไป Deploy ใช้งานจริง (Vercel / Netlify)</span>
                </h3>
                <ol className="list-decimal list-inside text-xs font-medium text-slate-700 space-y-1.5">
                  <li>
                    เลือกเมนู <strong>Export to GitHub</strong> หรือดาวน์โหลดไฟล์โปรเจกต์เพื่อรันคำสั่ง Git ด้านล่าง
                  </li>
                  <li>
                    นำ Repository บน GitHub ไปเชื่อมต่อกับ <strong>Vercel</strong> หรือ <strong>Netlify</strong>
                  </li>
                  <li>
                    คัดลอกค่า <strong>Environment Variables (.env)</strong> ด้านล่างไปวางในหน้าตั้งค่าโปรเจกต์แล้วกด Deploy
                  </li>
                </ol>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <DoodleLink className="w-4 h-4 text-slate-600" />
                    <span>ค่า Environment Variables (.env)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(envBlock, 'env-block')}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg font-semibold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedId === 'env-block' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'env-block' ? 'คัดลอกแล้ว' : 'คัดลอก .env'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl font-mono text-[11px] overflow-x-auto leading-relaxed">
                  {envBlock}
                </pre>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    คำสั่ง Git สำหรับอัปโหลดขึ้น GitHub Repository
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(gitCommands, 'git-cmd')}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg font-semibold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedId === 'git-cmd' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'git-cmd' ? 'คัดลอกแล้ว' : 'คัดลอกคำสั่ง Git'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-white border border-slate-200 text-slate-800 rounded-xl font-mono text-[11px] overflow-x-auto leading-relaxed">
                  {gitCommands}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            ข้อมูลถูกบันทึกและซิงก์แบบ Real-time กับ Cloud Firestore
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm cursor-pointer transition-colors"
          >
            เสร็จสิ้น
          </button>
        </div>
      </div>
    </div>
  );
};
