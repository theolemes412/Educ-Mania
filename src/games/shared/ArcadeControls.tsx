import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCw } from 'lucide-react';

interface DpadProps {
  onDir: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onRelease?: (dir: 'up' | 'down' | 'left' | 'right') => void;
  horizontalOnly?: boolean;
  verticalOnly?: boolean;
  compact?: boolean;
}

export const TouchDpad: React.FC<DpadProps> = ({
  onDir,
  onRelease,
  horizontalOnly,
  verticalOnly,
  compact,
}) => {
  const sz = compact ? 'w-11 h-11' : 'w-12 h-12';
  const btnCls = `${sz} flex items-center justify-center rounded-xl bg-slate-800/90 text-white border border-slate-600 border-b-4 border-b-slate-950 active:translate-y-0.5 select-none touch-none cursor-pointer`;

  const bind = (dir: 'up' | 'down' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onDir(dir);
    },
    onPointerUp: () => onRelease?.(dir),
    onPointerLeave: () => onRelease?.(dir),
    onPointerCancel: () => onRelease?.(dir),
  });

  if (horizontalOnly) {
    return (
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Esquerda" className={btnCls} {...bind('left')}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button type="button" aria-label="Direita" className={btnCls} {...bind('right')}>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  if (verticalOnly) {
    return (
      <div className="flex flex-col items-center gap-2">
        <button type="button" aria-label="Subir" className={btnCls} {...bind('up')}>
          <ArrowUp className="w-5 h-5" />
        </button>
        <button type="button" aria-label="Descer" className={btnCls} {...bind('down')}>
          <ArrowDown className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-1.5 w-fit">
      <div />
      <button type="button" aria-label="Cima" className={btnCls} {...bind('up')}>
        <ArrowUp className="w-5 h-5" />
      </button>
      <div />
      <button type="button" aria-label="Esquerda" className={btnCls} {...bind('left')}>
        <ArrowLeft className="w-5 h-5" />
      </button>
      <button type="button" aria-label="Baixo" className={btnCls} {...bind('down')}>
        <ArrowDown className="w-5 h-5" />
      </button>
      <button type="button" aria-label="Direita" className={btnCls} {...bind('right')}>
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
};

interface ActionBtnProps {
  label: string;
  onPress: () => void;
  onRelease?: () => void;
  color?: string;
  icon?: 'rotate' | 'none';
}

export const TouchActionButton: React.FC<ActionBtnProps> = ({
  label,
  onPress,
  onRelease,
  color = 'bg-amber-500 border-b-amber-700 text-slate-950',
  icon = 'none',
}) => (
  <button
    type="button"
    onPointerDown={(e) => {
      e.preventDefault();
      onPress();
    }}
    onPointerUp={() => onRelease?.()}
    onPointerLeave={() => onRelease?.()}
    onPointerCancel={() => onRelease?.()}
    className={`px-5 h-12 rounded-xl font-display font-bold text-sm border-b-4 active:translate-y-0.5 select-none touch-none flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${color}`}
  >
    {icon === 'rotate' && <RotateCw className="w-4 h-4" />}
    {label}
  </button>
);
