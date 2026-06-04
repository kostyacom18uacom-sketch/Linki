/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Editor } from '@monaco-editor/react';
import { Code, Download, Copy, Share2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

interface EditorPanelProps {
  html: string;
  onChange: (value: string) => void;
  onExportPng: () => void;
  isExporting: boolean;
  selectedElementId?: string;
}

export default function EditorPanel({ html, onChange, onExportPng, isExporting, selectedElementId }: EditorPanelProps) {
  const [localCode, setLocalCode] = useState(html);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const editorRef = useRef<any>(null);

  useEffect(() => {
    setLocalCode(html);
  }, [html]);

  useEffect(() => {
    if (editorRef.current && selectedElementId) {
      const model = editorRef.current.getModel();
      const searchTerm = `data-id="${selectedElementId}"`;
      const matches = model.findMatches(searchTerm, true, false, false, null, true);
      if (matches.length > 0) {
        const match = matches[0];
        editorRef.current.revealRangeInCenter(match.range);
        editorRef.current.setSelection(match.range);
      }
    }
  }, [selectedElementId]);

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
  };

  const validateAndSync = (value: string) => {
    setLocalCode(value);
    
    // Basic validation: count open and closed tags (very naive)
    const openTags = (value.match(/<[a-zA-Z]/g) || []).length;
    const closeTags = (value.match(/<\//g) || []).length;

    if (openTags !== closeTags) {
      setError("Код містить помилки розмітки. Прев'ю тимчасово заморожено, поки ви їх не виправите.");
    } else {
      setError(null);
      onChange(value);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(html);
    setSuccess("HTML скопійовано. Працюйте далі.");
    setTimeout(() => setSuccess(null), 3000);
  };

  const downloadHtml = () => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'banner.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-[380px] h-full border-l-2 border-charcoal-ink flex flex-col bg-cream-paper">
      <div className="p-4 border-b-2 border-charcoal-ink bg-frost-white flex items-center justify-between">
        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
          <Code size={14} className="text-sky-crayon" />
          Live Editor
        </h3>
        {error && <AlertTriangle size={14} className="text-red-500 animate-pulse" title={error} />}
        {success && <div className="text-[9px] font-bold text-green-600 flex items-center gap-1"><CheckCircle2 size={10} /> {success}</div>}
      </div>
      
      <div className="flex-1 overflow-hidden relative">
        <Editor
          height="100%"
          defaultLanguage="html"
          theme="vs-dark"
          value={localCode}
          onChange={(v) => validateAndSync(v || '')}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 12,
            fontFamily: 'JetBrains Mono',
            wordWrap: 'on',
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 16 }
          }}
        />
        {error && (
          <div className="absolute inset-x-0 bottom-0 bg-red-500 text-white p-4 text-[10px] font-bold uppercase leading-tight z-10 border-t-2 border-charcoal-ink">
            {error}
          </div>
        )}
      </div>

      <div className="p-6 bg-frost-white border-t-2 border-charcoal-ink space-y-4">
        <h4 className="text-[10px] font-black uppercase tracking-widest text-pencil-gray">Export & Actions</h4>
        
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={onExportPng}
            disabled={isExporting}
            className={`flex flex-col items-center justify-center p-3 border-2 border-charcoal-ink rounded-[2px] transition-all ripple-container
              ${isExporting ? 'opacity-50 cursor-wait' : 'hover:bg-ice-wash hover:scale-[1.02] active:scale-95'}
            `}
          >
             <Download size={18} className="mb-1" />
             <span className="text-[9px] font-bold">{isExporting ? 'EXPORTING...' : 'PNG (2K)'}</span>
          </button>
          <button 
            onClick={copyToClipboard}
            className="flex flex-col items-center justify-center p-3 border-2 border-charcoal-ink rounded-[2px] hover:bg-ice-wash transition-all hover:scale-[1.02] active:scale-95 ripple-container"
          >
             <Copy size={18} className="mb-1" />
             <span className="text-[9px] font-bold">COPY HTML</span>
          </button>
          <button 
            onClick={downloadHtml}
            className="flex flex-col items-center justify-center p-3 border-2 border-charcoal-ink rounded-[2px] hover:bg-ice-wash transition-all hover:scale-[1.02] active:scale-95 ripple-container"
          >
             <Download size={18} className="mb-1" />
             <span className="text-[9px] font-bold">DOWN HTML</span>
          </button>
          <button className="flex flex-col items-center justify-center p-3 border-2 border-charcoal-ink rounded-[2px] hover:bg-ice-wash bg-sky-crayon transition-all hover:scale-[1.02] active:scale-95 ripple-container">
             <Share2 size={18} className="mb-1" />
             <span className="text-[9px] font-bold">LINKEDIN</span>
          </button>
        </div>
      </div>
    </div>
  );
}
