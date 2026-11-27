import React, { useState } from 'react';
import { UserProfile, StickerAchievement } from '../types';
import { triggerStarBurst } from '../utils/confetti';
import { Award, Lock, Sparkles, Star, CheckCircle2, Shield, Info, X } from 'lucide-react';
import { FormalSymbolIcon } from './DoodleIcons';

interface StickerAlbumViewProps {
  currentUser: UserProfile;
  stickers: StickerAchievement[];
}

export const StickerAlbumView: React.FC<StickerAlbumViewProps> = ({
  currentUser,
  stickers,
}) => {
  const [inspectSticker, setInspectSticker] = useState<StickerAchievement | null>(null);

  const unlockedCount = stickers.filter((s) => s.isUnlocked).length;

  // Compute Rank based on stars
  const getRankInfo = (stars: number) => {
    if (stars >= 250) {
      return {
        level: 5,
        title: 'แชมป์เปี้ยน JoyJourney (Level MAX)',
        nextGoal: 300,
        color: 'from-amber-500 to-red-700',
      };
    }
    if (stars >= 180) {
      return {
        level: 4,
        title: 'ยอดนักเรียนดีเด่น (Level 4)',
        nextGoal: 250,
        color: 'from-red-600 to-red-800',
      };
    }
    if (stars >= 100) {
      return {
        level: 3,
        title: 'นักประดิษฐ์สร้างสรรค์ (Level 3)',
        nextGoal: 180,
        color: 'from-sky-500 to-blue-600',
      };
    }
    if (stars >= 50) {
      return {
        level: 2,
        title: 'ผู้เรียนขยันหมั่นเพียร (Level 2)',
        nextGoal: 100,
        color: 'from-emerald-500 to-teal-600',
      };
    }
    return {
      level: 1,
      title: 'ผู้เริ่มต้นการเรียนรู้ (Level 1)',
      nextGoal: 50,
      color: 'from-amber-400 to-amber-600',
    };
  };

  const rank = getRankInfo(currentUser.totalStars);
  const progressPercent = Math.min(100, Math.round((currentUser.totalStars / rank.nextGoal) * 100));

  const handleStickerClick = (sticker: StickerAchievement) => {
    setInspectSticker(sticker);
    if (sticker.isUnlocked) {
      triggerStarBurst();
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner & Total Stars Showcase */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-7 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Stars Display Box */}
          <div className="md:col-span-5 bg-slate-50 p-5 rounded-xl border border-slate-200 text-center">
            <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-900 font-semibold text-xs px-3 py-1 rounded-md border border-amber-200 mb-2">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>ยอดรวมดาวสะสมของคุณ</span>
            </div>

            <div className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight my-1 tabular-nums">
              {currentUser.totalStars}{' '}
              <span className="text-lg font-semibold text-amber-600">ดวง</span>
            </div>

            <p className="text-xs font-medium text-slate-500">
              ได้รับจากการส่งงาน (+50), แบบทดสอบ (+10..130) และมุมสะท้อนคิด (+20)
            </p>
          </div>

          {/* Level Progress */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  สถานะระดับความสำเร็จ
                </span>
                <h3 className="text-lg md:text-xl font-bold text-slate-900 mt-0.5">
                  {rank.title}
                </h3>
              </div>
              <span className="text-xs font-semibold bg-red-50 text-red-700 px-3 py-1 rounded-lg border border-red-200 tabular-nums">
                ปลดล็อกแล้ว {unlockedCount}/6 เหรียญตรา
              </span>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5 tabular-nums">
                <span>ความคืบหน้าระดับถัดไป</span>
                <span>
                  {currentUser.totalStars} / {rank.nextGoal} ดาว ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full border border-slate-200 overflow-hidden">
                <div
                  className="h-full bg-red-700 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Honor Sticker Board */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-200 mb-6 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-red-700" />
            </div>
            <div>
              <h3 className="text-lg md:text-xl font-bold text-slate-900">
                บอร์ดเกียรติยศ 6 เหรียญตรา (Honor Album)
              </h3>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                คลิกที่เหรียญตราเพื่อดูเงื่อนไขการปลดล็อกและรายละเอียดความสำเร็จ
              </p>
            </div>
          </div>
          <div className="bg-amber-50 text-amber-900 text-xs font-semibold px-3 py-1.5 rounded-xl border border-amber-200 shrink-0">
            สะสมให้ครบทั้ง 6 รายการเพื่อรับเกียรติบัตรสูงสุด
          </div>
        </div>

        {/* 6 Stickers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stickers.map((sticker, idx) => {
            return (
              <div
                key={sticker.id}
                onClick={() => handleStickerClick(sticker)}
                className={`p-5 rounded-xl border transition-all cursor-pointer relative group ${
                  sticker.isUnlocked
                    ? 'bg-white border-slate-200 shadow-xs hover:border-red-300 hover:shadow-md'
                    : 'bg-slate-50/70 border-dashed border-slate-300 opacity-75 hover:opacity-100'
                }`}
              >
                {/* Stamp Number Pin */}
                <div className="absolute top-3 right-3 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-600 tabular-nums">
                  #{idx + 1}
                </div>

                <div className="flex items-center gap-3.5 mb-3">
                  <div
                    className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                      sticker.isUnlocked
                        ? `bg-linear-to-br ${sticker.color} border-slate-200 shadow-2xs`
                        : 'bg-slate-200 border-slate-300 text-slate-400'
                    }`}
                  >
                    {sticker.isUnlocked ? (
                      <FormalSymbolIcon symbol={sticker.icon} className="w-7 h-7 text-slate-800" />
                    ) : (
                      <Lock className="w-5 h-5 text-slate-400" />
                    )}
                  </div>

                  <div className="min-w-0 pr-6">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
                      {sticker.name}
                    </div>
                    <h4 className="text-base font-bold text-slate-900 leading-tight truncate">
                      {sticker.thaiTitle}
                    </h4>
                    {sticker.isUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> ปลดล็อกแล้ว
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 mt-1">
                        <Lock className="w-3.5 h-3.5" /> ยังไม่ปลดล็อก
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 mb-3 line-clamp-2">
                  {sticker.description}
                </p>

                <div className="text-[11px] font-medium p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-red-700 shrink-0" />
                  <span className="truncate">เงื่อนไข: {sticker.condition}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inspect Sticker Modal */}
      {inspectSticker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-7 max-w-md w-full relative shadow-xl text-center">
            <button
              type="button"
              onClick={() => setInspectSticker(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div
              className={`w-20 h-20 mx-auto rounded-2xl border flex items-center justify-center shadow-sm mb-4 ${
                inspectSticker.isUnlocked
                  ? `bg-linear-to-br ${inspectSticker.color} border-slate-200`
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              {inspectSticker.isUnlocked ? (
                <FormalSymbolIcon symbol={inspectSticker.icon} className="w-9 h-9 text-slate-800" />
              ) : (
                <Lock className="w-7 h-7 text-slate-400" />
              )}
            </div>

            <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
              {inspectSticker.name}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2 mt-0.5">
              {inspectSticker.thaiTitle}
            </h3>

            <p className="text-sm text-slate-600 mb-5 px-2">
              {inspectSticker.description}
            </p>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left text-xs space-y-2 mb-6">
              <div>
                <span className="font-bold text-slate-800">เงื่อนไขการรับ:</span>{' '}
                <span className="text-slate-600">{inspectSticker.condition}</span>
              </div>
              <div>
                <span className="font-bold text-slate-800">สถานะ:</span>{' '}
                {inspectSticker.isUnlocked ? (
                  <span className="text-emerald-700 font-semibold">
                    ปลดล็อกสำเร็จแล้ว ({inspectSticker.unlockedAt || 'วันนี้'})
                  </span>
                ) : (
                  <span className="text-rose-600 font-semibold">
                    ยังไม่สำเร็จ (ทำภารกิจเพื่อปลดล็อก)
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInspectSticker(null)}
              className="w-full py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl cursor-pointer transition-colors shadow-xs"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
