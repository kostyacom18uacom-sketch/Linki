/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from 'motion/react';
import { X, Key, Save } from 'lucide-react';
import { useState } from 'react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  onSave: (key: string) => void;
}

export default function SettingsModal({ isOpen, onClose, apiKey, onSave }: SettingsModalProps) {
  const [localKey, setLocalKey] = useState(apiKey);

  const handleSave = () => {
    onSave(localKey);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal-ink/40 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-md bg-frost-white border-2 border-charcoal-ink rounded-[2px] shadow-duck overflow-hidden"
          >
            <div className="p-4 border-b-2 border-charcoal-ink bg-sky-crayon flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
                <Key size={14} />
                API Settings
              </h3>
              <button onClick={onClose} className="hover:rotate-90 transition-transform">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-pencil-gray">Gemini API Key</label>
                <div className="relative">
                   <input
                    type="password"
                    value={localKey}
                    onChange={(e) => setLocalKey(e.target.value)}
                    placeholder="Enter your API Key..."
                    className="w-full p-3 border-2 border-charcoal-ink rounded-[2px] bg-cream-paper font-mono text-sm focus:outline-none focus:border-sky-crayon transition-colors"
                  />
                </div>
                <p className="text-[10px] text-pencil-gray leading-tight">
                  Your key is saved locally in your browser. It is used to call the Gemini API for banner generation.
                </p>
              </div>

              <button 
                onClick={handleSave}
                className="duck-button-primary w-full flex items-center justify-center gap-2 uppercase text-xs font-bold py-3"
              >
                <Save size={16} />
                Save Settings
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
