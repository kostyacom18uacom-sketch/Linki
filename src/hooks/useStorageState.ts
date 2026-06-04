/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { AppState, SlideState, SourceFile } from '../types';

const STORAGE_KEY = 'motherduck_banner_state';

const INITIAL_SLIDE: SlideState = {
  slideId: 1,
  format: "1:1",
  htmlCode: `
    <div class="w-full h-full bg-white flex flex-col items-center justify-center p-8 text-center border-4 border-[#383838]">
      <h1 class="text-4xl font-bold mb-4 text-[#383838]">Slide 1</h1>
      <p class="text-xl text-[#383838] opacity-60">Your dynamic banner starts here</p>
    </div>
  `,
  chatHistory: [],
  localSources: [],
  history: [],
  future: []
};

const INITIAL_STATE: AppState = {
  slides: [INITIAL_SLIDE],
  activeSlideId: 1,
  globalSources: [],
  apiKey: "",
  inspectorMode: false,
};

export function useStorageState() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Ensure legacy states get history arrays and apiKey
        parsed.slides = parsed.slides.map((s: any) => ({
          ...s,
          history: s.history || [],
          future: s.future || []
        }));
        if (parsed.apiKey === undefined) parsed.apiKey = "";
        return parsed;
      } catch (e) {
        console.error("Failed to parse state", e);
      }
    }
    return INITIAL_STATE;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const addSlide = () => {
    const newId = Math.max(...state.slides.map(s => s.slideId), 0) + 1;
    const newSlide: SlideState = {
      ...INITIAL_SLIDE,
      slideId: newId,
      history: [],
      future: []
    };
    setState(prev => ({
      ...prev,
      slides: [...prev.slides, newSlide],
      activeSlideId: newId
    }));
  };

  const setActiveSlide = (id: number) => {
    setState(prev => ({ ...prev, activeSlideId: id }));
  };

  const setApiKey = (key: string) => {
    setState(prev => ({ ...prev, apiKey: key }));
  };

  const updateActiveSlide = (updates: Partial<SlideState>, skipHistory = false) => {
    setState(prev => {
      const activeSlide = prev.slides.find(s => s.slideId === prev.activeSlideId);
      if (!activeSlide) return prev;

      let newHistory = activeSlide.history;
      let newFuture = activeSlide.future;

      if (updates.htmlCode && !skipHistory && updates.htmlCode !== activeSlide.htmlCode) {
        newHistory = [...activeSlide.history, activeSlide.htmlCode].slice(-50); // Limit history
        newFuture = [];
      }

      return {
        ...prev,
        slides: prev.slides.map(s => 
          s.slideId === prev.activeSlideId ? { 
            ...s, 
            ...updates, 
            history: newHistory,
            future: newFuture 
          } : s
        )
      };
    });
  };

  const undo = () => {
    setState(prev => {
      const activeSlide = prev.slides.find(s => s.slideId === prev.activeSlideId);
      if (!activeSlide || activeSlide.history.length === 0) return prev;

      const lastCode = activeSlide.history[activeSlide.history.length - 1];
      const remainingHistory = activeSlide.history.slice(0, -1);
      
      return {
        ...prev,
        slides: prev.slides.map(s => 
          s.slideId === prev.activeSlideId ? {
            ...s,
            htmlCode: lastCode,
            history: remainingHistory,
            future: [activeSlide.htmlCode, ...activeSlide.future]
          } : s
        )
      };
    });
  };

  const redo = () => {
    setState(prev => {
      const activeSlide = prev.slides.find(s => s.slideId === prev.activeSlideId);
      if (!activeSlide || activeSlide.future.length === 0) return prev;

      const nextCode = activeSlide.future[0];
      const remainingFuture = activeSlide.future.slice(1);

      return {
        ...prev,
        slides: prev.slides.map(s => 
          s.slideId === prev.activeSlideId ? {
            ...s,
            htmlCode: nextCode,
            history: [...activeSlide.history, activeSlide.htmlCode],
            future: remainingFuture
          } : s
        )
      };
    });
  };

  const addGlobalSource = (source: SourceFile) => {
    setState(prev => ({ 
      ...prev, 
      globalSources: [...prev.globalSources, source] 
    }));
  };

  const removeGlobalSource = (id: string) => {
    setState(prev => ({ 
      ...prev, 
      globalSources: prev.globalSources.filter(s => s.id !== id) 
    }));
  };

  const toggleGlobalSource = (id: string) => {
    setState(prev => ({
      ...prev,
      globalSources: prev.globalSources.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s)
    }));
  };

  const addLocalSource = (source: SourceFile) => {
    setState(prev => ({
      ...prev,
      slides: prev.slides.map(s => s.slideId === prev.activeSlideId ? { 
        ...s, 
        localSources: [...s.localSources, source] 
      } : s)
    }));
  };

  const removeLocalSource = (id: string) => {
    setState(prev => ({
      ...prev,
      slides: prev.slides.map(s => s.slideId === prev.activeSlideId ? { 
        ...s, 
        localSources: s.localSources.filter(src => src.id !== id) 
      } : s)
    }));
  };

  const toggleLocalSource = (id: string) => {
    setState(prev => ({
      ...prev,
      slides: prev.slides.map(s => s.slideId === prev.activeSlideId ? { 
        ...s, 
        localSources: s.localSources.map(src => src.id === id ? { ...src, enabled: !src.enabled } : src)
      } : s)
    }));
  };

  const toggleInspector = () => {
    setState(prev => ({ ...prev, inspectorMode: !prev.inspectorMode, selectedElement: undefined }));
  };

  const setSelectedElement = (element?: { id: string, tag: string }) => {
    setState(prev => ({ ...prev, selectedElement: element }));
  };

  return { state, addSlide, setActiveSlide, updateActiveSlide, undo, redo, setApiKey, addGlobalSource, removeGlobalSource, toggleGlobalSource, addLocalSource, removeLocalSource, toggleLocalSource, toggleInspector, setSelectedElement };
}
