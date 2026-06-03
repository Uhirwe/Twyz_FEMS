import { AlertTriangle, LogOut, X } from 'lucide-react';

const icons = {
  warning: AlertTriangle,
  logout: LogOut,
};

export default function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Yes, Continue',
  cancelText = 'Cancel',
  danger = false,
  variant = 'warning',
}) {
  if (!open) return null;

  const Icon = icons[variant] || AlertTriangle;
  const iconStyles =
    variant === 'logout'
      ? 'bg-slate-100 text-slate-700'
      : danger
        ? 'bg-red-50 text-red-600'
        : 'bg-flame-50 text-flame-600';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
        <div className="mb-4 flex items-start justify-between">
          <div className={`rounded-xl p-3 ${iconStyles}`}>
            <Icon className="h-6 w-6" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <h3 id="confirm-dialog-title" className="font-display text-lg font-bold text-slate-900">
          {title}
        </h3>
        <p id="confirm-dialog-message" className="mt-2 text-sm leading-relaxed text-slate-600">
          {message}
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 ${danger || variant === 'logout' ? 'btn-danger' : 'btn-primary'}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
