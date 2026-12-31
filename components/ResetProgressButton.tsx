import React, { useEffect, useState } from 'react';

interface ResetProgressButtonProps {
  onReset: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

const ResetProgressButton: React.FC<ResetProgressButtonProps> = ({
  onReset,
  disabled = false,
  label = 'Reset',
  className = '',
}) => {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => {
      setConfirming(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  useEffect(() => {
    if (disabled && confirming) {
      setConfirming(false);
    }
  }, [disabled, confirming]);

  if (confirming && !disabled) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-lg bg-rose-950/90 border border-rose-400/50 px-2 py-1 shrink-0 ${className}`}
        role="group"
        aria-label="Xác nhận đặt lại tiến trình màn chơi"
      >
        <span className="text-[11px] font-bold text-rose-200 whitespace-nowrap pl-1">
          Reset màn?
        </span>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            onReset();
          }}
          className="px-2.5 py-1 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Xác nhận
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Hủy
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setConfirming(true)}
      title={disabled ? 'Chưa có tiến trình màn chơi' : 'Đặt lại tiến trình màn chơi từ đầu'}
      aria-label="Đặt lại tiến trình màn chơi từ đầu"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
        disabled
          ? 'bg-slate-900/60 border-white/10 text-slate-500 opacity-50 cursor-not-allowed'
          : 'bg-slate-900/90 hover:bg-rose-950/80 border-white/15 hover:border-rose-400/50 text-slate-300 hover:text-rose-200 cursor-pointer'
      } ${className}`}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
      </svg>
      <span>{label}</span>
    </button>
  );
};

export default ResetProgressButton;
