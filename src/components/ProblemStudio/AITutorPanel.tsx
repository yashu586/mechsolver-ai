import React, { useState } from 'react';
import { Send, Brain } from 'lucide-react';
import type { CanvasElement } from './DiagramEditor';

interface AITutorPanelProps {
  elements: CanvasElement[];
  topic: string;
}

export const AITutorPanel: React.FC<AITutorPanelProps> = ({ elements, topic }) => {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'tutor'; text: string }>>([
    { sender: 'tutor', text: `Hi! I'm your context-aware Mechanics AI Tutor. Ask me any conceptual question about your current configuration!` }
  ]);
  const [inputValue, setInputValue] = useState('');

  const getTutorAnswer = (query: string): string => {
    const supportsCount = elements.filter(el => ['pin', 'roller', 'fixed'].includes(el.type)).length;
    
    const lowerQuery = query.toLowerCase();

    if (lowerQuery.includes('reaction') || lowerQuery.includes('support')) {
      if (supportsCount === 0) {
        return "Your diagram currently has no support pins or rollers. Usually, rigid bodies need support constraints (like a pinned bracket or rolling beam support) to resist loads and maintain static equilibrium.";
      }
      return `I see you have placed ${supportsCount} supports in your active model. A pin joint restricts translation (yielding horizontal Rx and vertical Ry components), whereas a roller allows expansion parallel to the surface (exerting only 1 reaction perpendicular to contact).`;
    }

    if (lowerQuery.includes('friction') || lowerQuery.includes('slip')) {
      return "Friction always acts parallel to the contact surface and directly opposes the direction of relative sliding (or impending slip). It is bounded by the static friction law: f ≤ μs * Normal Force.";
    }

    if (lowerQuery.includes('moment') || lowerQuery.includes('why moments')) {
      return "Moments account for rotation. When solving equilibrium for a rigid body (not a point particle), horizontal and vertical force balance is not enough. We sum moments about a support point to eliminate its unknown forces and solve the remaining reactions.";
    }

    if (lowerQuery.includes('truss') || lowerQuery.includes('member')) {
      return "In perfect trusses, members are assumed pinned together at joints with external loads applied only at those joints. Consequently, members carry only axial compression (pushing) or tension (pulling), and no internal bending moments!";
    }

    return `For this ${topic.toUpperCase()} problem model containing ${elements.length} elements: always start by drawing the Free Body Diagram. Replace contacts with support reaction arrows, resolve force components, and apply the equilibrium sum formulas.`;
  };

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    setMessages(prev => [...prev, { sender: 'user', text }]);
    setInputValue('');

    setTimeout(() => {
      const answer = getTutorAnswer(text);
      setMessages(prev => [...prev, { sender: 'tutor', text: answer }]);
    }, 500);
  };

  const quickQuestions = [
    "Why are moments taken about a support?",
    "Explain reaction components for this support layout",
    "How does the friction direction limit sliding?",
    "Why is a truss member force axial only?"
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col h-[400px]">
      
      {/* Panel Header */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-3">
        <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400 border border-indigo-500/20">
          <Brain className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">Context-Aware AI Tutor</h4>
          <span className="text-[10px] text-slate-500">Refers to your current diagram objects list</span>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto space-y-3 p-1">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
              m.sender === 'user'
                ? 'bg-indigo-650 text-white rounded-br-none'
                : 'bg-slate-950 text-slate-350 border border-slate-805 rounded-bl-none'
            }`}>
              <p>{m.text}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick shortcuts */}
      <div className="flex gap-1.5 overflow-x-auto py-2 whitespace-nowrap scrollbar-none border-t border-slate-800 mt-2">
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            className="text-[9px] bg-slate-950 border border-slate-800 px-2 py-1 rounded-full text-slate-400 hover:text-indigo-400 hover:border-indigo-500 transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Inputs prompt */}
      <div className="flex gap-2 pt-2 border-t border-slate-800">
        <input
          type="text"
          placeholder="Ask a question about this diagram model..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend(inputValue);
          }}
          className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs focus:outline-none focus:border-indigo-500 text-slate-200"
        />
        <button
          onClick={() => handleSend(inputValue)}
          className="p-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>

    </div>
  );
};
