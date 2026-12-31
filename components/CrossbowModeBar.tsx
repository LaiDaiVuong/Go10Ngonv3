import React from 'react';

export type CrossbowMode = 'stage_training' | 'click_speed' | 'bubble_hunt';

export interface CrossbowModeOption {
  id: CrossbowMode;
  label: string;
}

export const CROSSBOW_MODE_OPTIONS: CrossbowModeOption[] = [
  { id: 'stage_training', label: 'Luyện Bấm Chuột' },
  { id: 'click_speed', label: 'Bắn Bia Tốc Độ' },
  { id: 'bubble_hunt', label: 'Bắn Bong Bóng' },
];

interface CrossbowModeSwitcherProps {
  activeMode: CrossbowMode;
  onSelectMode: (mode: CrossbowMode) => void;
}

export const CrossbowModeSwitcher: React.FC<CrossbowModeSwitcherProps> = ({
  activeMode,
  onSelectMode,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Chọn chế độ chơi Nỏ Xạ Thủ"
      className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-900/95 border border-white/10 mb-5"
    >
      {CROSSBOW_MODE_OPTIONS.map((opt) => {
        const isActive = activeMode === opt.id;
        const activeClasses =
          opt.id === 'stage_training'
            ? 'bg-emerald-400 text-slate-950 shadow-sm'
            : opt.id === 'click_speed'
            ? 'bg-amber-400 text-slate-950 shadow-sm'
            : 'bg-cyan-400 text-slate-950 shadow-sm';

        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectMode(opt.id)}
            className={`px-2 py-2 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap truncate cursor-pointer ${
              isActive
                ? activeClasses
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
