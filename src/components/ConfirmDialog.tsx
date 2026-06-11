import React from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'default';
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'default',
}) => {
  if (!isOpen) return null;

  const isDanger = variant === 'danger';

  return (
    <div 
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[70] flex items-center justify-center p-4" 
      onClick={onCancel}
    >
      <div 
        className="modal bg-white dark:bg-garden-900 w-full max-w-sm rounded-3xl shadow-2xl border border-garden-200 dark:border-garden-800 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-garden-100 dark:border-garden-800">
          <div className="flex items-center gap-2">
            {isDanger && <AlertTriangle className="w-5 h-5 text-red-500" />}
            <div className="font-semibold text-lg">{title}</div>
          </div>
          <button 
            onClick={onCancel} 
            className="p-2 -mr-2 text-garden-400 hover:text-garden-600 dark:hover:text-garden-300 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-garden-600 dark:text-garden-400 mb-6 leading-relaxed">{message}</p>

          <div className="flex gap-3">
            <button 
              onClick={onCancel} 
              className="flex-1 py-3 rounded-2xl font-medium text-sm border border-garden-200 dark:border-garden-700 hover:bg-garden-50 dark:hover:bg-garden-800 active:bg-garden-100 dark:active:bg-garden-950 transition"
            >
              {cancelText}
            </button>
            <button 
              onClick={onConfirm} 
              className={`flex-1 py-3 rounded-2xl font-semibold text-sm text-white transition active:scale-[0.985] ${isDanger 
                ? 'bg-red-600 hover:bg-red-700 active:bg-red-800' 
                : 'bg-garden-700 hover:bg-garden-800 active:bg-black'}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
