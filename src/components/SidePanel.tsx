/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Files, User, Sparkles, Send, Loader2, Link, FileText, Image as ImageIcon, Trash2, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { ChatMessage, SourceFile } from '../types';
import React, { useState, useEffect, useCallback, useRef } from 'react';

interface SidePanelProps {
  chatHistory: ChatMessage[];
  globalSources: SourceFile[];
  localSources: SourceFile[];
  width: number;
  onSendMessage: (msg: string) => void;
  isSending: boolean;
  slideId: number;
  selectedElement?: { id: string; tag: string };
  onClearSelection: () => void;
  onAddSource: (source: SourceFile, isGlobal: boolean) => void;
  onRemoveSource: (id: string, isGlobal: boolean) => void;
  onToggleSource: (id: string, isGlobal: boolean) => void;
}

export default function SidePanel({ 
  chatHistory, 
  globalSources, 
  localSources, 
  width, 
  onSendMessage, 
  isSending, 
  slideId,
  selectedElement,
  onClearSelection,
  onAddSource,
  onRemoveSource,
  onToggleSource
}: SidePanelProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'sources'>('chat');
  const [input, setInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [isScraping, setIsScraping] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [globalExpanded, setGlobalExpanded] = useState(true);
  const [localExpanded, setLocalExpanded] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (slideId > 1) {
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [slideId]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isSending) return;
    onSendMessage(input);
    setInput("");
  };

  const handleFileUpload = useCallback(async (files: FileList | null, isGlobal: boolean) => {
    if (!files) return;
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isImage = file.type.startsWith('image/');
      const isText = file.type === 'text/plain' || file.name.endsWith('.md');
      
      if (!isImage && !isText) continue;

      const maxSize = isImage ? 3 * 1024 * 1024 : 1 * 1024 * 1024;
      if (file.size > maxSize) {
        alert(isImage 
          ? "Файл занадто великий. Максимум 3 МБ для фото. Стисніть його перед завантаженням." 
          : "Текстовий файл занадто великий. Максимум 1 МБ."
        );
        continue;
      }

      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = e.target?.result as string;
        const newSource: SourceFile = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: isImage ? 'image' : 'text',
          data: isImage ? data : '',
          content: isText ? data : '',
          enabled: true
        };
        onAddSource(newSource, isGlobal);
      };

      if (isImage) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    }
  }, [onAddSource]);

  const handleScrapeUrl = async () => {
    if (!urlInput.trim() || isScraping) return;
    setIsScraping(true);
    try {
      const response = await fetch('/api/scrape-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput })
      });
      const data = await response.json();
      if (data.status === 'success') {
        const newSource: SourceFile = {
          id: Math.random().toString(36).substr(2, 9),
          name: data.title || urlInput,
          type: 'link',
          data: '',
          url: urlInput,
          content: data.content,
          enabled: true
        };
        onAddSource(newSource, false); // Links are local by default
        setUrlInput("");
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert("Не вдалося зчитати вміст сайту.");
    } finally {
      setIsScraping(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files, activeTab === 'sources');
  };

  const renderSourceItem = (s: SourceFile, isGlobal: boolean) => {
    const Icon = s.type === 'image' ? ImageIcon : (s.type === 'link' ? Link : FileText);
    return (
      <div key={s.id} className="flex items-center gap-3 p-2 border-2 border-charcoal-ink bg-frost-white rounded-[2px] shadow-sm hover:shadow-duck transition-all group ripple-container">
        <input 
          type="checkbox" 
          checked={s.enabled} 
          onChange={() => onToggleSource(s.id, isGlobal)}
          className="w-4 h-4 accent-sky-crayon"
        />
        <Icon size={14} className="flex-shrink-0 text-pencil-gray" />
        <span className="flex-1 text-[10px] font-bold tracking-tight truncate uppercase" title={s.name}>
          {s.name}
        </span>
        <button 
          onClick={() => onRemoveSource(s.id, isGlobal)}
          className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-50 rounded transition-all"
        >
          <Trash2 size={12} />
        </button>
      </div>
    );
  };

  return (
    <div 
      className={`h-full border-r-2 border-charcoal-ink flex flex-col bg-cream-paper relative overflow-hidden transition-all ${isDragging ? 'ring-4 ring-inset ring-sky-crayon' : ''}`}
      style={{ width }}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {showToast && (
        <div className="absolute top-16 left-4 right-4 z-50 bg-sky-crayon border-2 border-charcoal-ink p-3 rounded-[2px] shadow-duck animate-in slide-in-from-top-4">
          <p className="text-[10px] font-bold leading-tight">
            Це тред для Слайда {slideId}. Я пам'ятаю стиль першого слайда та глобальні джерела. Напишіть промпт для нового екрана.
          </p>
        </div>
      )}

      <div className="flex border-b-2 border-charcoal-ink">
        <button 
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-3 border-r-2 border-charcoal-ink flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-tighter transition-colors ripple-container ${activeTab === 'chat' ? 'bg-frost-white' : 'text-pencil-gray hover:bg-ice-wash'}`}
        >
          <MessageSquare size={14} />
          Chat
        </button>
        <button 
          onClick={() => setActiveTab('sources')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-tighter transition-colors ripple-container ${activeTab === 'sources' ? 'bg-frost-white' : 'text-pencil-gray hover:bg-ice-wash'}`}
        >
          <Files size={14} />
          Sources ({globalSources.length + localSources.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {activeTab === 'chat' ? (
          <div className="p-4 space-y-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {chatHistory.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="h-full py-20 flex flex-col items-center justify-center opacity-30 text-center px-6"
                >
                  <Sparkles size={32} className="mb-4" />
                  <p className="text-xs font-bold uppercase tracking-widest leading-relaxed">
                    Start by typing a prompt to generate or edit your banner
                  </p>
                </motion.div>
              ) : (
                chatHistory.map((m, i) => (
                  <motion.div 
                    key={i + (m.timestamp || 0)} 
                    initial={{ opacity: 0, x: m.role === 'user' ? 20 : -20, y: 10 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ type: 'spring', damping: 20, stiffness: 100 }}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                     <div className={`
                       max-w-[85%] px-4 py-2 text-sm border-2 border-charcoal-ink rounded-[2px]
                       ${m.role === 'user' 
                         ? 'bg-sky-crayon shadow-[-4px 4px 0px 0px #383838]' 
                         : 'bg-frost-white shadow-[4px 4px 0px 0px #383838]'}
                     `}>
                       <p className="whitespace-pre-wrap">{m.content}</p>
                       <span className="text-[10px] mt-1 block opacity-50 font-bold uppercase">
                         {m.role === 'user' ? <User size={10} className="inline mr-1" /> : <Sparkles size={10} className="inline mr-1" />}
                         {m.role}
                       </span>
                     </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
            {isSending && (
              <div className="flex items-center gap-2 text-pencil-gray animate-pulse">
                <Loader2 size={14} className="animate-spin" />
                <span className="text-[10px] font-bold uppercase">Kostya is thinking...</span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-6">
            {/* Global Sources */}
            <div className="space-y-2">
              <button 
                onClick={() => setGlobalExpanded(!globalExpanded)}
                className="w-full flex items-center justify-between group"
              >
                <h4 className="text-[10px] font-black uppercase tracking-widest text-pencil-gray flex items-center gap-2">
                   Спільні джерела проекту
                   <span className="bg-pencil-gray/10 px-1.5 rounded-full">{globalSources.length}</span>
                </h4>
                {globalExpanded ? <ChevronUp size={12} className="text-pencil-gray" /> : <ChevronDown size={12} className="text-pencil-gray" />}
              </button>
              {globalExpanded && (
                <div className="space-y-2">
                  {globalSources.length === 0 ? (
                     <div className="p-4 border-2 border-dashed border-charcoal-ink/10 text-[9px] font-bold uppercase text-pencil-gray/50 text-center rounded-[2px]">
                        No global sources
                     </div>
                  ) : (
                    globalSources.map(s => renderSourceItem(s, true))
                  )}
                </div>
              )}
            </div>

            {/* Local Sources */}
            <div className="space-y-2">
              <button 
                onClick={() => setLocalExpanded(!localExpanded)}
                className="w-full flex items-center justify-between group"
              >
                <h4 className="text-[10px] font-black uppercase tracking-widest text-pencil-gray flex items-center gap-2">
                   Локальні джерела слайда ({slideId})
                   <span className="bg-pencil-gray/10 px-1.5 rounded-full">{localSources.length}</span>
                </h4>
                {localExpanded ? <ChevronUp size={12} className="text-pencil-gray" /> : <ChevronDown size={12} className="text-pencil-gray" />}
              </button>
              {localExpanded && (
                <div className="space-y-2">
                  {localSources.length === 0 ? (
                     <div className="p-4 border-2 border-dashed border-charcoal-ink/10 text-[9px] font-bold uppercase text-pencil-gray/50 text-center rounded-[2px]">
                        No local sources for this slide
                     </div>
                  ) : (
                    localSources.map(s => renderSourceItem(s, false))
                  )}
                </div>
              )}
            </div>

            {/* Source Addition UI */}
            <div className="pt-4 border-t-2 border-charcoal-ink/10 space-y-4">
               <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-2 border-2 border-charcoal-ink bg-frost-white rounded-[2px] text-[10px] font-bold uppercase hover:bg-ice-wash transition-all hover:scale-[1.02] ripple-container"
                  >
                    <Files size={14} />
                    Upload Files
                  </button>
                  <button 
                    onClick={() => {
                        if (fileInputRef.current) {
                            fileInputRef.current.dataset.global = "true";
                            fileInputRef.current.click();
                        }
                    }}
                    className="flex items-center justify-center gap-2 p-2 border-2 border-charcoal-ink bg-frost-white rounded-[2px] text-[10px] font-bold uppercase hover:bg-ice-wash transition-all hover:scale-[1.02] cursor-pointer ripple-container"
                  >
                    <User size={14} className="text-sky-crayon" />
                    Global Source
                  </button>
               </div>
               
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 className="hidden" 
                 multiple 
                 accept=".txt,.md,.png,.jpg,.jpeg"
                 onChange={(e) => {
                     const isGlobal = fileInputRef.current?.dataset.global === "true" || activeTab === 'sources';
                     handleFileUpload(e.target.files, isGlobal);
                     if (fileInputRef.current) fileInputRef.current.dataset.global = "false";
                 }} 
               />
               
               <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <input 
                      type="text" 
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="Paste URL..."
                      className="w-full p-2 pl-8 border-2 border-charcoal-ink rounded-[2px] text-[10px] font-bold uppercase focus:outline-none focus:border-sky-crayon"
                    />
                    <Link size={12} className="absolute left-3 top-2.5 text-pencil-gray" />
                  </div>
                  <button 
                    onClick={handleScrapeUrl}
                    disabled={isScraping || !urlInput.trim()}
                    className="duck-button-primary px-3 py-0 disabled:opacity-50 disabled:grayscale ripple-container"
                  >
                    {isScraping ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                  </button>
               </div>

               <p className="text-[9px] font-bold text-pencil-gray leading-tight uppercase opacity-60">
                 Перетягніть сюди файли (.txt, .md, .png, .jpg) або вставте посилання. Модель прочитає їх і врахує стиль.
               </p>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t-2 border-charcoal-ink bg-frost-white">
        {activeTab === 'chat' ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            {selectedElement && (
              <div className="flex items-center gap-2 mb-1">
                <div className="flex items-center gap-2 px-2 py-1 bg-sky-crayon text-[10px] font-black uppercase tracking-widest border-2 border-charcoal-ink rounded-[2px] animate-in fade-in slide-in-from-bottom-2">
                  <span>Виділено: {selectedElement.tag} ({selectedElement.id})</span>
                  <button type="button" onClick={onClearSelection} className="hover:text-white transition-colors">
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
            )}
            <textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Describe your banner changes..."
              className="w-full h-24 p-3 text-sm border-2 border-charcoal-ink rounded-[2px] focus:outline-none focus:ring-0 focus:border-sky-crayon transition-colors resize-none placeholder:opacity-40"
            />
            <button 
              type="submit"
              disabled={isSending || !input.trim()}
              className="duck-button-primary w-full text-xs uppercase font-bold py-3 hover:translate-x-1 hover:translate-y-[-1px] flex items-center justify-center gap-2 group disabled:opacity-50 disabled:grayscale disabled:translate-x-0 disabled:translate-y-0 ripple-container"
            >
              {isSending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} className="group-hover:translate-x-1 transition-transform" />
              )}
              Send Command
            </button>
          </form>
        ) : (
           <div className="flex items-center justify-center h-12 text-[10px] font-bold uppercase text-pencil-gray opacity-40 italic">
             Sources Panel
           </div>
        )}
      </div>
    </div>
  );
}
