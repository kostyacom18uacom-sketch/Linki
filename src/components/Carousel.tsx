/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { SlideState } from '../types';

interface CarouselProps {
  slides: SlideState[];
  activeId: number;
  onSelect: (id: number) => void;
  onAdd: () => void;
  isExpanded: boolean;
  onToggle: () => void;
}

export default function Carousel({ slides, activeId, onSelect, onAdd, isExpanded, onToggle }: CarouselProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex flex-col items-center">
      <button 
        onClick={onToggle}
        className="mb-[-2px] px-4 py-1 border-2 border-b-0 border-charcoal-ink bg-frost-white rounded-t-[4px] shadow-sm flex items-center gap-2 hover:bg-ice-wash transition-colors group ripple-container"
      >
        <span className="text-[10px] font-bold tracking-widest uppercase text-pencil-gray group-hover:text-charcoal-ink">
          {isExpanded ? 'Hide Slides' : `${slides.length} Slides`}
        </span>
        {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      <motion.div 
        initial={false}
        animate={{ height: isExpanded ? 140 : 0 }}
        className="w-full bg-frost-white border-t-2 border-charcoal-ink overflow-hidden"
      >
        <div className="h-full flex items-center px-8 gap-4 overflow-x-auto no-scrollbar">
          <AnimatePresence mode="popLayout">
            {slides.map((slide) => (
              <motion.button
                key={slide.slideId}
                initial={{ opacity: 0, scale: 0.8, x: -20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.5 }}
                onClick={() => onSelect(slide.slideId)}
                className={`flex-shrink-0 w-32 aspect-video border-2 rounded-[2px] transition-all relative overflow-hidden group ripple-container
                  ${activeId === slide.slideId 
                    ? 'border-sky-crayon shadow-[0_0_0_2px_#6fc2ff, -4px 4px 0px 0px #383838]' 
                    : 'border-pencil-gray hover:border-charcoal-ink hover:translate-y-[-2px]'
                  }`}
              >
                <div className="absolute top-1 left-1 bg-charcoal-ink text-frost-white text-[10px] px-1 font-bold z-10">
                  {slide.slideId}
                </div>
                <div 
                  className="w-full h-full scale-50 origin-top-left overflow-hidden pointer-events-none opacity-40 bg-cream-paper"
                  dangerouslySetInnerHTML={{ __html: slide.htmlCode }}
                />
                {activeId === slide.slideId && (
                   <div className="absolute inset-x-0 bottom-0 h-1 bg-sky-crayon" />
                )}
              </motion.button>
            ))}
          </AnimatePresence>

          <button 
            onClick={onAdd}
            className="flex-shrink-0 w-12 h-12 border-2 border-dashed border-pencil-gray rounded-[2px] flex items-center justify-center text-pencil-gray hover:border-sky-crayon hover:text-sky-crayon transition-all ripple-container"
          >
            <Plus size={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
