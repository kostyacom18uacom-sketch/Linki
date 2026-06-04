/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface BannerPreviewProps {
  html: string;
  format: '1:1' | '4:5' | '16:9';
  isLoading: boolean;
  inspectorMode: boolean;
  onElementSelect: (id: string, tag: string) => void;
}

export default function BannerPreview({ html, format, isLoading, inspectorMode, onElementSelect }: BannerPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isValid, setIsValid] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    setIsUpdating(true);
    const timer = setTimeout(() => setIsUpdating(false), 300);
    return () => clearTimeout(timer);
  }, [html]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'ELEMENT_SELECTED') {
        onElementSelect(event.data.id, event.data.tag);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onElementSelect]);

  // Basic HTML Validation
  useEffect(() => {
    const div = document.createElement('div');
    div.innerHTML = html;
    // Simple check: if div innerHTML matches html after parsing (ignoring subtle differences), it's likely okay
    // For now, we trust the browser's parser to handle most things, 
    // but we can reject if there are obvious unclosed tags or structural weirdness if needed.
    setIsValid(true); 
  }, [html]);

  useEffect(() => {
    if (!iframeRef.current || !isValid) return;

    const doc = iframeRef.current.contentDocument;
    if (!doc) return;

    const fullContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600&family=Inter:wght@400;600&display=swap" rel="stylesheet">
          <style>
            body { 
              margin: 0; 
              padding: 0; 
              overflow: hidden; 
              font-family: 'Inter', system-ui, sans-serif;
              background: transparent;
            }
            .mono { font-family: 'JetBrains Mono', monospace; }
            ::-webkit-scrollbar { display: none; }
            
            /* Inspector Styles */
            .inspector-outline {
              outline: 1px solid #6fc2ff !important;
              background: rgba(111, 194, 255, 0.1) !important;
              cursor: crosshair !important;
            }
            #inspector-badge {
              position: fixed;
              z-index: 9999;
              background: #383838;
              color: white;
              font-size: 10px;
              padding: 2px 4px;
              border-radius: 2px;
              pointer-events: none;
              font-family: monospace;
              display: none;
            }
          </style>
        </head>
        <body>
          <div id="content-mount">${html}</div>
          <div id="inspector-badge"></div>

          <script>
            const inspectorBadge = document.getElementById('inspector-badge');
            let inspectorActive = ${inspectorMode};

            document.body.addEventListener('mousemove', (e) => {
              if (!inspectorActive) return;
              
              const el = document.elementFromPoint(e.clientX, e.clientY);
              const target = el?.closest('[data-id]') || el;
              
              document.querySelectorAll('.inspector-outline').forEach(n => n.classList.remove('inspector-outline'));
              
              if (target && target !== document.body && target !== document.documentElement) {
                target.classList.add('inspector-outline');
                inspectorBadge.style.display = 'block';
                inspectorBadge.style.left = (e.clientX + 10) + 'px';
                inspectorBadge.style.top = (e.clientY + 10) + 'px';
                inspectorBadge.textContent = target.tagName.toLowerCase() + (target.id ? '#' + target.id : '') + (target.dataset.id ? '[' + target.dataset.id + ']' : '');
              } else {
                inspectorBadge.style.display = 'none';
              }
            });

            document.body.addEventListener('click', (e) => {
              if (!inspectorActive) return;
              e.preventDefault();
              e.stopPropagation();
              
              const el = document.elementFromPoint(e.clientX, e.clientY);
              const target = el?.closest('[data-id]') || el;
              
              if (target && target.dataset.id) {
                window.parent.postMessage({
                  type: 'ELEMENT_SELECTED',
                  id: target.dataset.id,
                  tag: target.tagName.toLowerCase()
                }, '*');
              }
            }, true);
          </script>
        </body>
      </html>
    `;

    doc.open();
    doc.write(fullContent);
    doc.close();
  }, [html, isValid, inspectorMode]);

  const getDimensions = () => {
    switch (format) {
      case "1:1": return "aspect-square w-full max-w-[600px]";
      case "4:5": return "aspect-[4/5] h-full max-h-[700px]";
      case "16:9": return "aspect-[16/9] w-full max-w-[900px]";
      default: return "aspect-square w-full max-w-[600px]";
    }
  };

  return (
    <div className={`${getDimensions()} bg-frost-white border-2 border-charcoal-ink shadow-duck relative overflow-hidden group transition-all duration-300 ${isUpdating ? 'blur-sm scale-[0.98]' : 'blur-0 scale-100'}`}>
      {isLoading && (
        <div className="absolute inset-0 bg-ice-wash/50 animate-pulse z-20 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-sky-crayon border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      
      <iframe
        ref={iframeRef}
        title="Banner Preview"
        className={`w-full h-full border-none ${inspectorMode ? 'pointer-events-auto' : 'pointer-events-none'}`}
        sandbox="allow-scripts"
      />

      {!isValid && (
        <div className="absolute inset-0 bg-red-50/90 backdrop-blur-sm z-30 flex items-center justify-center p-8 text-center">
          <p className="text-sm font-bold text-red-600 uppercase tracking-widest">
            Код містить помилки розмітки.<br/>Прев'ю тимчасово заморожено.
          </p>
        </div>
      )}
    </div>
  );
}
