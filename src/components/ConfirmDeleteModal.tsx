import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title?: string;
  itemName?: string;
  itemType?: string;
  description?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title = 'ยืนยันการลบโพสต์',
  itemName,
  itemType = 'โพสต์',
  description = 'เมื่อลบแล้ว รายการนี้และข้อมูลที่เกี่ยวข้องจะถูกนำออกจากระบบทันที ไม่สามารถกู้คืนได้',
  onConfirm,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div 
        className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5 text-red-700">
            <div className="p-2 bg-red-50 rounded-xl border border-red-200">
              <AlertTriangle className="w-5 h-5 text-red-700" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer transition-colors"
            aria-label="ปิด"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Content Body */}
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            คุณแน่ใจหรือไม่ว่าต้องการลบ{itemType}นี้?
          </p>

          {itemName && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-xs font-medium text-slate-500 block mb-0.5">ชื่อรายการที่จะลบ:</span>
              <span className="text-sm font-bold text-slate-900 line-clamp-2">&ldquo;{itemName}&rdquo;</span>
            </div>
          )}

          <p className="text-xs font-medium text-red-800 bg-red-50 p-3 rounded-xl border border-red-200">
            {description}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 cursor-pointer transition-colors"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>ยืนยันลบ{itemType}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
