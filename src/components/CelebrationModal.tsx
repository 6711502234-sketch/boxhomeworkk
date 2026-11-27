import React from 'react';
import { Star, X } from 'lucide-react';
import { FormalSymbolIcon } from './DoodleIcons';

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  starAmount?: number;
  icon?: string;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  starAmount,
  icon = 'award',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-6 md:p-8 max-w-md w-full relative animate-in zoom-in-95 duration-200 text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mb-4">
          <FormalSymbolIcon symbol={icon} className="w-8 h-8 text-red-700" />
        </div>

        {starAmount && (
          <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 font-semibold text-xs px-3 py-1 rounded-full border border-amber-200 mb-3 tabular-nums">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
            <span>รับรางวัล +{starAmount} ดาวสะสม</span>
          </div>
        )}

        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
          {title}
        </h3>

        <p className="text-sm font-medium text-slate-600 mb-6 px-2">
          {message}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold text-sm rounded-xl cursor-pointer shadow-sm transition-colors"
        >
          รับทราบและดำเนินการต่อ
        </button>
      </div>
    </div>
  );
};
