import { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import type { MethodNote } from '@/types';

export default function AnalysisExplanation({ notes }: { notes: MethodNote[] }) {
  const [open, setOpen] = useState(false);
  if (!notes?.length) return null;

  return (
    <div className="mt-4 border border-blue-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors"
      >
        <HelpCircle className="h-4 w-4" />
        分析说明 {open ? <ChevronUp className="h-4 w-4 ml-auto" /> : <ChevronDown className="h-4 w-4 ml-auto" />}
      </button>
      {open && (
        <div className="p-4 space-y-4 bg-white">
          {notes.map((note, i) => (
            <div key={i} className="border-b border-gray-100 last:border-0 pb-3 last:pb-0">
              <p className="text-sm font-semibold text-gray-800">📖 分析方法：{note.method}</p>
              <p className="text-xs text-gray-500 mt-1 font-mono">📐 {note.formula}</p>
              <p className="text-xs text-gray-600 mt-2">💡 {note.meaning}</p>
              <p className="text-xs text-blue-700 mt-1 bg-blue-50 rounded px-2 py-1">✋ {note.suggestion}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
