/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BannerFormat } from '../types';
import { Undo, Redo, Maximize2, MoveHorizontal, Square, Settings, MousePointer2 } from 'lucide-react';

interface ToolbarProps {
  format: BannerFormat;
  onFormatChange: (f: BannerFormat) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSettings: () => void;
  onToggleInspector: () => void;
  inspectorMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
}

export default function Toolbar({ 
  format, 
  onFormatChange, 
  onUndo, 
  onRedo, 
  onOpenSettings, 
  onToggleInspector,
  inspectorMode,
  canUndo, 
  canRedo, 
  zoom 
}: ToolbarProps) {
  const formats: { label: string; value: BannerFormat; icon: any }[] = [
    { label: "1:1", value: "1:1", icon: Square },
    { label: "4:5", value: "4:5", icon: Maximize2 },
    { label: "16:9", value: "16:9", icon: MoveHorizontal },
  ];

  return (
    <div className="h-14 border-b-2 border-charcoal-ink bg-frost-white flex items-center justify-between px-6 z-10">
      <div className="flex items-center gap-4">
        <div className="flex border-2 border-charcoal-ink rounded-[2px] overflow-hidden">
          {formats.map((f) => (
            <button
              key={f.value}
              onClick={() => onFormatChange(f.value)}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold transition-colors ${
                format === f.value 
                  ? 'bg-sky-crayon text-charcoal-ink' 
                  : 'bg-frost-white text-pencil-gray hover:bg-ice-wash'
              } ${f.value !== "16:9" ? 'border-r-2 border-charcoal-ink' : ''}`}
            >
              <f.icon size={14} />
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-charcoal-ink opacity-60">
          <span>{zoom}%</span>
          <div className="w-24 h-1 bg-cream-paper border border-charcoal-ink rounded-full overflow-hidden">
            <div className="h-full bg-sky-crayon" style={{ width: `${zoom}%` }} />
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={onUndo}
            disabled={!canUndo}
            title="Скасувати останню зміну коду"
            className={`p-1.5 border-2 border-charcoal-ink rounded-[2px] bg-frost-white transition-all ripple-container
              ${canUndo ? 'hover:bg-ice-wash active:translate-y-0.5' : 'opacity-30 grayscale cursor-not-allowed'}
            `}
          >
            <Undo size={16} />
          </button>
          <button 
            onClick={onRedo}
            disabled={!canRedo}
            title="Повернути скасовану версію"
            className={`p-1.5 border-2 border-charcoal-ink rounded-[2px] bg-frost-white transition-all ripple-container
              ${canRedo ? 'hover:bg-ice-wash active:translate-y-0.5' : 'opacity-30 grayscale cursor-not-allowed'}
            `}
          >
            <Redo size={16} />
          </button>
          
          <div className="w-[2px] h-6 bg-charcoal-ink/10 mx-1" />

          <button 
            onClick={onOpenSettings}
            className="p-1.5 border-2 border-charcoal-ink rounded-[2px] bg-frost-white hover:bg-ice-wash active:translate-y-0.5 transition-all ripple-container"
            title="Settings"
          >
            <Settings size={16} />
          </button>

          <button 
            onClick={onToggleInspector}
            className={`p-1.5 border-2 border-charcoal-ink rounded-[2px] active:translate-y-0.5 transition-all ripple-container ${inspectorMode ? 'bg-sky-crayon' : 'bg-frost-white hover:bg-ice-wash'}`}
            title="Inspector Mode (Select elements to edit)"
          >
            <MousePointer2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
