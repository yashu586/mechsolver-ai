import { useState, useEffect } from 'react';
import { generateProblem } from '../data/practiceProblems';
import type { PracticeProblem } from '../types';
import { Latex } from '../components/Latex';
import { Award, RefreshCw, Eye, EyeOff, Sparkles, BookOpen } from 'lucide-react';

const categories = [
  { id: 'forces', name: 'Forces' },
  { id: 'friction', name: 'Friction' },
  { id: 'centroid', name: 'Centroid' },
  { id: 'centre-of-mass', name: 'Centre of Mass' },
  { id: 'moments', name: 'Moments' },
  { id: 'equilibrium', name: 'Equilibrium' },
  { id: 'trusses', name: 'Trusses' },
  { id: 'beams', name: 'Beams' },
  { id: 'stress-strain', name: 'Stress & Strain' },
] as const;

export const Practice: React.FC = () => {
  const [selectedCat, setSelectedCat] = useState<typeof categories[number]['id']>('friction');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [problem, setProblem] = useState<PracticeProblem | null>(null);
  const [revealSolution, setRevealSolution] = useState(false);

  const handleGenerate = () => {
    setProblem(generateProblem(selectedCat, difficulty));
    setRevealSolution(false);
  };

  useEffect(() => {
    handleGenerate();
  }, [selectedCat, difficulty]);

  const renderPracticeVisualDiagram = (category: string) => {
    switch (category) {
      case 'forces':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <line x1="20" y1="90" x2="180" y2="90" stroke="#94a3b8" strokeWidth="1" strokeDasharray="4,4" />
            <line x1="100" y1="20" x2="100" y2="100" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
            {/* Force 1 */}
            <line x1="100" y1="90" x2="160" y2="50" stroke="#4f46e5" strokeWidth="2.5" />
            <polygon points="160,50 152,53 155,59" fill="#4f46e5" />
            <text x="145" y="42" fontSize="9" fill="#4f46e5" className="font-bold">F1</text>
            {/* Force 2 */}
            <line x1="100" y1="90" x2="50" y2="40" stroke="#ef4444" strokeWidth="2.5" />
            <polygon points="50,40 58,43 55,49" fill="#ef4444" />
            <text x="40" y="32" fontSize="9" fill="#ef4444" className="font-bold">F2</text>
            {/* Origin Point */}
            <circle cx="100" cy="90" r="4" fill="#1e293b" />
          </svg>
        );

      case 'friction':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <line x1="10" y1="90" x2="190" y2="90" stroke="#475569" strokeWidth="2" />
            {/* Block */}
            <rect x="60" y="50" width="80" height="40" fill="#3b82f6" stroke="#2563eb" strokeWidth="2" rx="3" />
            {/* Pull Force */}
            <line x1="140" y1="70" x2="185" y2="70" stroke="#ef4444" strokeWidth="3" />
            <polygon points="185,70 177,66 177,74" fill="#ef4444" />
            <text x="175" y="60" fontSize="9" fill="#ef4444" className="font-bold">F</text>
            {/* Friction Force */}
            <line x1="60" y1="85" x2="20" y2="85" stroke="#f59e0b" strokeWidth="2" />
            <polygon points="20,85 28,81 28,89" fill="#f59e0b" />
            <text x="25" y="77" fontSize="9" fill="#f59e0b" className="font-bold">f</text>
            <text x="100" y="75" fontSize="9" fill="#fff" className="font-bold" textAnchor="middle">m</text>
          </svg>
        );

      case 'centroid':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <rect x="40" y="20" width="120" height="80" fill="none" stroke="#6366f1" strokeWidth="2.5" />
            <circle cx="100" cy="60" r="22" fill="#94a3b8" fillOpacity="0.15" stroke="#475569" strokeWidth="1.5" strokeDasharray="3,3" />
            <line x1="100" y1="60" x2="122" y2="60" stroke="#475569" strokeWidth="1" />
            <text x="110" y="55" fontSize="8" fill="#475569">r</text>
            <circle cx="100" cy="60" r="3" fill="#ef4444" />
            <text x="108" y="72" fontSize="9" fill="#ef4444" className="font-bold">C</text>
          </svg>
        );

      case 'centre-of-mass':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            {/* Grid */}
            <line x1="20" y1="100" x2="180" y2="100" stroke="#94a3b8" strokeWidth="1" />
            <line x1="30" y1="10" x2="30" y2="110" stroke="#94a3b8" strokeWidth="1" />
            {/* Mass 1 */}
            <circle cx="30" cy="100" r="8" fill="#ec4899" />
            <text x="30" y="97" fontSize="7" fill="#fff" textAnchor="middle" className="font-bold">m1</text>
            {/* Mass 2 */}
            <circle cx="120" cy="100" r="10" fill="#f43f5e" />
            <text x="120" y="97" fontSize="7" fill="#fff" textAnchor="middle" className="font-bold">m2</text>
            {/* Mass 3 */}
            <circle cx="90" cy="40" r="7" fill="#10b981" />
            <text x="90" y="37" fontSize="7" fill="#fff" textAnchor="middle" className="font-bold">m3</text>
          </svg>
        );

      case 'moments':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <line x1="30" y1="60" x2="170" y2="60" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            {/* Pivot */}
            <polygon points="30,60 22,78 38,78" fill="#475569" />
            <circle cx="30" cy="60" r="3" fill="#fff" />
            <text x="30" y="90" fontSize="8" fill="#475569" textAnchor="middle">Pin O</text>
            {/* Force */}
            <line x1="150" y1="20" x2="150" y2="60" stroke="#ef4444" strokeWidth="2.5" />
            <polygon points="150,60 146,52 154,52" fill="#ef4444" />
            <text x="156" y="32" fontSize="9" fill="#ef4444" className="font-bold">F</text>
            <text x="90" y="52" fontSize="8" fill="#475569" textAnchor="middle">Distance L</text>
          </svg>
        );

      case 'equilibrium':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            {/* Fixed Wall */}
            <rect x="20" y="20" width="10" height="80" fill="#94a3b8" />
            <line x1="30" y1="60" x2="150" y2="60" stroke="#6366f1" strokeWidth="5" />
            {/* Load force inclined */}
            <line x1="150" y1="60" x2="185" y2="25" stroke="#ef4444" strokeWidth="2.5" />
            <polygon points="150,60 157,55 152,50" fill="#ef4444" />
            <text x="175" y="20" fontSize="8" fill="#ef4444" className="font-bold">P</text>
            <text x="90" y="50" fontSize="8" fill="#6366f1" textAnchor="middle">Cantilever</text>
          </svg>
        );

      case 'trusses':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <line x1="30" y1="80" x2="170" y2="80" stroke="#94a3b8" strokeWidth="2" />
            <line x1="30" y1="80" x2="100" y2="30" stroke="#94a3b8" strokeWidth="2" />
            <line x1="170" y1="80" x2="100" y2="30" stroke="#94a3b8" strokeWidth="2" />
            <line x1="100" y1="80" x2="100" y2="30" stroke="#94a3b8" strokeWidth="1.5" />
            {/* Joints */}
            <circle cx="30" cy="80" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
            <circle cx="100" cy="80" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
            <circle cx="170" cy="80" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
            <circle cx="100" cy="30" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
            {/* Load */}
            <line x1="100" y1="30" x2="100" y2="5" stroke="#ef4444" strokeWidth="2" />
            <polygon points="100,30 97,22 103,22" fill="#ef4444" />
          </svg>
        );

      case 'beams':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <rect x="30" y="60" width="140" height="8" fill="#475569" rx="1" />
            {/* Supports */}
            <polygon points="40,68 34,80 46,80" fill="#475569" />
            <circle cx="160" cy="74" r="5" fill="#475569" />
            {/* Load UDL wavy representation */}
            <path d="M 30 52 Q 40 45 50 52 Q 60 45 70 52 Q 80 45 90 52 Q 100 45 110 52 Q 120 45 130 52 Q 140 45 150 52 Q 160 45 170 52" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="100" y="38" fontSize="8" fill="#f59e0b" textAnchor="middle" className="font-bold">UDL w</text>
            {/* Point Load */}
            <line x1="100" y1="60" x2="100" y2="15" stroke="#ef4444" strokeWidth="2.5" />
            <polygon points="100,60 96,50 104,50" fill="#ef4444" />
            <text x="106" y="27" fontSize="8" fill="#ef4444" className="font-bold">P</text>
          </svg>
        );

      case 'stress-strain':
        return (
          <svg viewBox="0 0 200 120" className="w-full max-w-[280px] h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
            <rect x="40" y="45" width="120" height="30" fill="none" stroke="#475569" strokeWidth="2" />
            <line x1="30" y1="40" x2="30" y2="80" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2,2" />
            <line x1="170" y1="40" x2="170" y2="80" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2,2" />
            {/* Pull arrows */}
            <line x1="40" y1="60" x2="15" y2="60" stroke="#ef4444" strokeWidth="2" />
            <polygon points="15,60 22,56 22,64" fill="#ef4444" />
            <line x1="160" y1="60" x2="185" y2="60" stroke="#ef4444" strokeWidth="2" />
            <polygon points="185,60 178,56 178,64" fill="#ef4444" />
            <text x="10" y="52" fontSize="8" fill="#ef4444" className="font-bold">P</text>
            <text x="180" y="52" fontSize="8" fill="#ef4444" className="font-bold">P</text>
            <text x="100" y="70" fontSize="8" fill="#475569" textAnchor="middle">Area A, Length L</text>
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen py-20 transition-colors duration-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Header */}
        <div className="text-center space-y-4 mb-10">
          <div className="inline-flex p-3 bg-violet-50 dark:bg-violet-950/30 rounded-2xl text-violet-600 dark:text-violet-400">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Practice Problems Mode
          </h1>
          <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto text-sm leading-relaxed">
            Generate unlimited quiz problems with randomized values. Practice solving them by hand, then inspect the step-by-step mathematical derivation.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4 text-center">
            Select a Topic to Practice
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                className={`py-2 px-1 rounded-xl text-[10px] font-bold border transition-all text-center ${
                  selectedCat === c.id
                    ? 'bg-violet-600 border-violet-600 text-white shadow-md shadow-violet-600/10'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty Selector Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm mb-8 flex justify-between items-center">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">Select Difficulty</span>
          <div className="flex gap-2">
            {(['easy', 'medium', 'hard'] as const).map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficulty(diff)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                  difficulty === diff
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-600/10'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Active Problem Card */}
        {problem && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
              
              {/* Problem Title & Reload */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/30 px-2.5 py-1 rounded">
                    {categories.find((c) => c.id === problem.category)?.name}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1.5">
                    {problem.title}
                  </h2>
                </div>
                
                <button
                  onClick={handleGenerate}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-violet-600 transition-colors flex items-center gap-1.5 text-xs font-semibold"
                  title="Generate a new problem with different values"
                >
                  <RefreshCw className="w-4 h-4" />
                  New Values
                </button>
              </div>

              {/* Dynamic SVG layout generator and description side-by-side */}
              <div className="flex flex-col md:flex-row gap-6 items-center">
                {/* Description */}
                <div className="flex-1 space-y-4">
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                    {problem.description}
                  </p>

                  {/* Given Data Display */}
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl p-4">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                      Given Variables:
                    </span>
                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                      {Object.entries(problem.givenData).map(([key, val]) => (
                        <div key={key} className="text-sm">
                          <span className="text-slate-500 dark:text-slate-400">{key}:</span>{' '}
                          <span className="font-bold text-slate-800 dark:text-slate-200">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* SVG Visual diagram panel */}
                <div className="w-full md:w-auto flex flex-col items-center justify-center border border-slate-150 dark:border-slate-800 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Problem Configuration Diagram</span>
                  {renderPracticeVisualDiagram(problem.category)}
                </div>
              </div>

              {/* Solution Toggle Actions */}
              <div className="flex flex-col sm:flex-row gap-3 border-t border-slate-100 dark:border-slate-800 pt-6 justify-between items-center">
                <button
                  onClick={() => setRevealSolution(!revealSolution)}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all ${
                    revealSolution
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      : 'bg-violet-600 hover:bg-violet-700 text-white shadow-lg shadow-violet-600/10'
                  }`}
                >
                  {revealSolution ? (
                    <>
                      <EyeOff className="w-4 h-4" />
                      Hide Solution
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" />
                      Reveal Step-by-Step Solution
                    </>
                  )}
                </button>

                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
                  Try solving on paper first!
                </div>
              </div>

            </div>

            {/* Revealed Solution Card */}
            {revealSolution && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6 animate-in slide-in-from-top-4 duration-200">
                
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-violet-500" />
                  Detailed Mathematical Derivation
                </h3>

                <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-850">
                  {problem.steps.map((step, idx) => {
                    const isInstruction = step.includes(String.raw`\text{Step`);
                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-xl overflow-x-auto ${
                          isInstruction
                            ? 'bg-slate-50/50 dark:bg-slate-800/20 font-bold border-l-4 border-violet-500 text-slate-800 dark:text-slate-200'
                            : 'bg-slate-50 dark:bg-slate-950 font-mono text-sm pl-6'
                        }`}
                      >
                        <Latex formula={step} block={!isInstruction} />
                      </div>
                    );
                  })}
                </div>

                {/* Highlighted Final Answer */}
                <div className="border border-green-200 dark:border-green-900 bg-green-50/50 dark:bg-green-950/20 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="text-center sm:text-left">
                    <span className="text-[10px] font-bold tracking-wider text-green-600 dark:text-green-400 uppercase">
                      Final Evaluated Answer
                    </span>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Verify your results below:
                    </h4>
                  </div>
                  <div className="text-lg font-extrabold text-green-700 dark:text-green-400 bg-white dark:bg-slate-900 py-2 px-4 rounded-lg shadow-sm border border-green-100 dark:border-green-800">
                    <Latex formula={problem.finalAnswer} />
                  </div>
                </div>

              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
