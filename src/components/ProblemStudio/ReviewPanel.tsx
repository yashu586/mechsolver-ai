import React, { useState } from 'react';
import { ShieldAlert, Key, CheckCircle, Info } from 'lucide-react';
import type { CanvasElement } from './DiagramEditor';

interface ReviewPanelProps {
  topic: string;
  setTopic: (t: string) => void;
  elements: CanvasElement[];
  setElements: React.Dispatch<React.SetStateAction<CanvasElement[]>>;
  confidence: number;
  warnings: string[];
  apiKey: string;
  setApiKey: (key: string) => void;
  onConfirm: () => void;
}

const topicsList = [
  { id: 'forces', name: 'forces - Vector Resolution & Resultants' },
  { id: 'friction', name: 'friction - Sliding, Tipping & Impending Slip' },
  { id: 'centroid', name: 'centroid - Geometric Centroids & composite sections' },
  { id: 'centre-of-mass', name: 'centre-of-mass - Density-based balance points' },
  { id: 'moments', name: 'moments - Lever Arms & Force Couple moments' },
  { id: 'equilibrium', name: 'equilibrium - Static Beam reactions & frames' },
  { id: 'trusses', name: 'trusses - Pin joints truss members force flow' },
  { id: 'beams', name: 'beams - Continuous beams, hinges, SFD/BMD' },
  { id: 'stress-strain', name: 'stress-strain - Axial & Thermal normal deformation' },
  { id: 'moment-of-inertia', name: 'Moment of Inertia / Radii of Gyration' }
];

export const ReviewPanel: React.FC<ReviewPanelProps> = ({
  topic,
  setTopic,
  elements,
  setElements,
  confidence,
  warnings,
  apiKey,
  setApiKey,
  onConfirm,
}) => {
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [localKey, setLocalKey] = useState(apiKey);

  const handleSaveKey = () => {
    setApiKey(localKey);
    setShowApiKeyModal(false);
  };

  const handleUpdateValue = (id: string, field: 'magnitude' | 'angle' | 'label', val: string | number) => {
    setElements(prev => prev.map(el => {
      if (el.id === id) {
        return {
          ...el,
          [field]: val
        };
      }
      return el;
    }));
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 select-none">
      
      {/* Classification Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-800 pb-4 gap-4">
        <div>
          <span className="block text-[10px] font-bold text-slate-455 uppercase tracking-widest">Topic & Classification Review</span>
          <div className="flex items-center gap-2 mt-1">
            <h3 className="text-lg font-black text-white capitalize">{topic.replace('-', ' ')} Model</h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
              confidence > 0.75 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              Confidence: {Math.round(confidence * 100)}%
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowApiKeyModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition-colors"
        >
          <Key className="w-3.5 h-3.5" />
          {apiKey ? 'API Key Configured' : 'Configure AI Provider'}
        </button>
      </div>

      {/* Warn message alerts */}
      {warnings.length > 0 && (
        <div className="bg-rose-950/15 border border-rose-950/40 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-rose-400 text-xs font-bold">
            <ShieldAlert className="w-4 h-4" />
            <span>Workspace Solver Validation Warnings</span>
          </div>
          <ul className="list-disc list-inside text-[11px] text-slate-400 space-y-1">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Inputs Review Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Topic Selector Override */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-indigo-400" />
            Solver Topic Focus
          </span>
          <p className="text-[11px] text-slate-500">
            Confirm the governing mechanics discipline. The solver models equations according to this choice.
          </p>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 border border-slate-800 bg-slate-900 rounded-lg text-xs text-slate-350 focus:outline-none"
          >
            {topicsList.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        {/* Variables Table List (2 cols) */}
        <div className="md:col-span-2 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
            Review Variables & Objects Table
          </span>
          
          <div className="overflow-x-auto max-h-[160px] rounded-lg border border-slate-800 bg-slate-900 text-xs">
            <table className="min-w-full divide-y divide-slate-800">
              <thead className="bg-slate-950/80">
                <tr className="text-slate-400">
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-wider text-[9px]">Object</th>
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-wider text-[9px]">Label</th>
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-wider text-[9px]">Magnitude</th>
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-wider text-[9px]">Angle (°)</th>
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-wider text-[9px]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {elements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-4 text-center text-slate-500 font-bold">
                      No parameters added yet. Use Diagram Editor.
                    </td>
                  </tr>
                ) : (
                  elements.map(el => (
                    <tr key={el.id} className="hover:bg-slate-850/50">
                      <td className="px-3 py-2 capitalize font-bold text-slate-300">{el.type}</td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={el.label || ''}
                          onChange={(e) => handleUpdateValue(el.id, 'label', e.target.value)}
                          className="w-16 px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded font-bold text-slate-200 text-center"
                        />
                      </td>
                      <td className="px-3 py-2">
                        {el.magnitude !== undefined ? (
                          <input
                            type="number"
                            value={el.magnitude}
                            onChange={(e) => handleUpdateValue(el.id, 'magnitude', parseFloat(e.target.value) || 0)}
                            className="w-20 px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded font-mono font-bold text-indigo-400 text-center"
                          />
                        ) : (
                          <span className="text-slate-500 font-bold">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {el.angle !== undefined ? (
                          <input
                            type="number"
                            value={el.angle}
                            onChange={(e) => handleUpdateValue(el.id, 'angle', parseInt(e.target.value) || 0)}
                            className="w-16 px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded font-mono text-slate-300 text-center"
                          />
                        ) : (
                          <span className="text-slate-500 font-bold">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          el.isUnknown ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}>
                          {el.isUnknown ? 'UNKNOWN' : 'KNOWN'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* API Key Modal Dialog */}
      {showApiKeyModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-indigo-400">
              <Key className="w-5 h-5" />
              <h4 className="font-extrabold text-white">Optional AI Provider Key</h4>
            </div>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              Input your personal Gemini API Key. MechSolver will interpret uploaded textbook problem diagrams and suggest initial engineering variables.
            </p>
            <blockquote className="border-l-2 border-indigo-500 pl-3 text-[10px] text-slate-500 italic">
              API keys are stored entirely in your local browser memory and never sent to our servers.
            </blockquote>

            <input
              type="password"
              placeholder="Enter Gemini API Key..."
              value={localKey}
              onChange={(e) => setLocalKey(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-805 rounded-xl text-xs focus:outline-none focus:border-indigo-500 text-slate-200"
            />

            <div className="flex gap-2 justify-end text-xs">
              <button
                onClick={() => setShowApiKeyModal(false)}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-750 text-slate-350 font-bold rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveKey}
                className="px-3.5 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-lg"
              >
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm CTA Footer */}
      <div className="flex justify-end pt-4 border-t border-slate-800">
        <button
          onClick={onConfirm}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 text-xs uppercase tracking-wider"
        >
          <CheckCircle className="w-4.5 h-4.5" />
          Confirm and Build Diagram
        </button>
      </div>

    </div>
  );
};
