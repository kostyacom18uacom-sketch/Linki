/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { useStorageState } from './hooks/useStorageState';
import Toolbar from './components/Toolbar';
import SidePanel from './components/SidePanel';
import EditorPanel from './components/EditorPanel';
import Carousel from './components/Carousel';
import BannerPreview from './components/BannerPreview';
import SettingsModal from './components/SettingsModal';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ChatMessage } from './types';

export default function App() {
  const { state, addSlide, setActiveSlide, updateActiveSlide, undo, redo, setApiKey, toggleInspector, setSelectedElement } = useStorageState();
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [isCarouselExpanded, setIsCarouselExpanded] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [zoom] = useState(75);

  // Global Ripple Effect
  useEffect(() => {
    const handleRipple = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.ripple-container');
      if (target) {
        const ripple = document.createElement('span');
        const diameter = Math.max(target.clientWidth, target.clientHeight);
        const radius = diameter / 2;

        const rect = target.getBoundingClientRect();
        
        ripple.style.width = ripple.style.height = `${diameter}px`;
        ripple.style.left = `${e.clientX - rect.left - radius}px`;
        ripple.style.top = `${e.clientY - rect.top - radius}px`;
        ripple.classList.add('ripple-effect');

        const oldRipple = target.querySelector('.ripple-effect');
        if (oldRipple) oldRipple.remove();

        target.appendChild(ripple);
      }
    };

    window.addEventListener('mousedown', handleRipple);
    return () => window.removeEventListener('mousedown', handleRipple);
  }, []);

  const activeSlide = state.slides.find(s => s.slideId === state.activeSlideId) || state.slides[0];

  const handleExportPng = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/export-png', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html: activeSlide.htmlCode,
          format: activeSlide.format
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `banner-${activeSlide.slideId}-${activeSlide.format}.png`;
        a.click();
        URL.revokeObjectURL(url);
        
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6fc2ff', '#ffde00', '#383838', '#ffffff']
        });
      } else {
        console.error('Export failed');
      }
    } catch (e) {
      console.error('Export error', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendMessage = async (message: string) => {
    setIsSending(true);
    
    let fullMessage = message;
    if (state.selectedElement) {
      fullMessage = `User is focusing on the element with data-id="${state.selectedElement.id}". ${message}`;
    }

    // Optimistic UI update
    const newUserMsg: ChatMessage = { role: 'user', content: message, timestamp: Date.now() };
    const updatedHistory = [...activeSlide.chatHistory, newUserMsg];
    updateActiveSlide({ chatHistory: updatedHistory }, true);

    // Assemble all sources
    const allSources = [
      ...state.globalSources.filter(s => s.enabled),
      ...activeSlide.localSources.filter(s => s.enabled)
    ];

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: fullMessage,
          history: updatedHistory,
          apiKey: state.apiKey,
          slide1Html: activeSlide.slideId > 1 ? state.slides[0]?.htmlCode : null,
          sources: allSources
        })
      });

      const data = await response.json();
      if (response.ok) {
        const responseText = data.text;
        
        // Extract HTML code block
        const htmlMatch = responseText.match(/```html\s*([\s\S]*?)\s*```/);
        const htmlCode = htmlMatch ? htmlMatch[1].trim() : activeSlide.htmlCode;
        
        // Remove code block from chat response
        const cleanChat = responseText.replace(/```html[\s\S]*?```/, '').trim();

        const assistantMsg: ChatMessage = { role: 'assistant', content: cleanChat, timestamp: Date.now() };
        updateActiveSlide({ 
          chatHistory: [...updatedHistory, assistantMsg],
          htmlCode: htmlCode
        });
      } else {
        const errorMsg: ChatMessage = { role: 'assistant', content: `Error: ${data.error}`, timestamp: Date.now() };
        updateActiveSlide({ chatHistory: [...updatedHistory, errorMsg] });
      }
    } catch (e: any) {
       const errorMsg: ChatMessage = { role: 'assistant', content: `Network Error: ${e.message}`, timestamp: Date.now() };
       updateActiveSlide({ chatHistory: [...updatedHistory, errorMsg] });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-cream-paper selection:bg-sky-crayon selection:text-charcoal-ink">
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={state.apiKey}
        onSave={setApiKey}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Side Panel */}
        <motion.div 
          animate={{ width: sidebarWidth }}
          transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          className="h-full border-r-2 border-charcoal-ink shrink-0 overflow-hidden"
        >
          <SidePanel 
            width={sidebarWidth}
            chatHistory={activeSlide.chatHistory}
            globalSources={state.globalSources}
            localSources={activeSlide.localSources}
            onSendMessage={handleSendMessage}
            isSending={isSending}
            slideId={activeSlide.slideId}
            selectedElement={state.selectedElement}
            onClearSelection={() => setSelectedElement(undefined)}
            onAddSource={state.activeSlideId === 1 || true ? (s, g) => g ? state.addGlobalSource(s) : state.addLocalSource(s) : (s,g) => state.addLocalSource(s)}
            onRemoveSource={(id, g) => g ? state.removeGlobalSource(id) : state.removeLocalSource(id)}
            onToggleSource={(id, g) => g ? state.toggleGlobalSource(id) : state.toggleLocalSource(id)}
          />
        </motion.div>

        {/* Central Workspace */}
        <div className="flex-1 flex flex-col min-w-0 bg-chalk-gray">
          <Toolbar 
            format={activeSlide.format}
            onFormatChange={(f) => updateActiveSlide({ format: f })}
            onUndo={undo}
            onRedo={redo}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onToggleInspector={toggleInspector}
            inspectorMode={state.inspectorMode}
            canUndo={activeSlide.history.length > 0}
            canRedo={activeSlide.future.length > 0}
            zoom={zoom}
          />

          <div className="flex-1 relative flex items-center justify-center p-12 overflow-hidden bg-cream-paper">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.slideId}
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.05, y: -20 }}
                transition={{ duration: 0.4, ease: [0.6, 0.01, -0.05, 0.95] }}
                className="w-full h-full flex items-center justify-center"
              >
                <BannerPreview 
                  html={activeSlide.htmlCode}
                  format={activeSlide.format}
                  isLoading={isExporting}
                  inspectorMode={state.inspectorMode}
                  onElementSelect={(id, tag) => setSelectedElement({ id, tag })}
                />
                
                {/* Empty State Overlay */}
                {activeSlide.chatHistory.length === 0 && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.8 }}
                      className="bg-frost-white/90 backdrop-blur-sm border-2 border-charcoal-ink p-8 rounded-[2px] shadow-duck max-w-sm z-50 translate-y-32"
                    >
                      <Sparkles className="mx-auto mb-4 text-sky-crayon" />
                      <p className="text-sm font-bold leading-relaxed mb-4">
                        Тут буде ваш банер. Напишіть перший промпт у чаті зліва або просто перетягніть сюди файл. Почнемо з цього.
                      </p>
                      <div className="text-[10px] font-black uppercase tracking-widest text-pencil-gray">
                        Waiting for initial prompt...
                      </div>
                    </motion.div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Layout Dots Grid Decoration */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
              style={{ backgroundImage: 'radial-gradient(#383838 1px, transparent 1px)', backgroundSize: '24px 24px' }} 
            />
          </div>
        </div>

        {/* Right Inspector */}
        <EditorPanel 
          html={activeSlide.htmlCode} 
          onChange={(code) => updateActiveSlide({ htmlCode: code })}
          onExportPng={handleExportPng}
          isExporting={isExporting}
          selectedElementId={state.selectedElement?.id}
        />
      </div>

      {/* Bottom Carousel */}
      <Carousel 
        slides={state.slides}
        activeId={state.activeSlideId}
        onSelect={setActiveSlide}
        onAdd={addSlide}
        isExpanded={isCarouselExpanded}
        onToggle={() => setIsCarouselExpanded(!isCarouselExpanded)}
      />
    </div>
  );
}

