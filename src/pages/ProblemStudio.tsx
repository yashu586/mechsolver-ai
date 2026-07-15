import React, { useState, useEffect } from 'react';
import { ImageImport } from '../components/ProblemStudio/ImageImport';
import { DiagramEditor } from '../components/ProblemStudio/DiagramEditor';
import type { CanvasElement } from '../components/ProblemStudio/DiagramEditor';
import { ReviewPanel } from '../components/ProblemStudio/ReviewPanel';
import { solveProblem } from '../components/ProblemStudio/SolverEngine';
import type { SolverResult } from '../components/ProblemStudio/SolverEngine';
import { AITutorPanel } from '../components/ProblemStudio/AITutorPanel';
import { Latex } from '../components/Latex';
import { Sparkles, Printer, FolderOpen, Save, Layers, BookOpen } from 'lucide-react';

export const ProblemStudio: React.FC = () => {
  const [activeStep, setActiveStep] = useState<number>(1);
  
  // Textbook workspace states
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [topic, setTopic] = useState<string>('forces');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [confidence, setConfidence] = useState<number>(0.85);
  const [apiKey, setApiKey] = useState<string>(() => sessionStorage.getItem('gemini_api_key') || '');
  const [warnings, setWarnings] = useState<string[]>([]);
  
  // Solver results states
  const [solverResult, setSolverResult] = useState<SolverResult | null>(null);
  
  // Solving modes state
  const [solvingMode, setSolvingMode] = useState<'learn' | 'hint' | 'exam' | 'checkwork' | 'full'>('full');
  const [studentInputVal, setStudentInputVal] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [currentHintIndex, setCurrentHintIndex] = useState<number>(0);

  useEffect(() => {
    sessionStorage.setItem('gemini_api_key', apiKey);
    if (apiKey) {
      setConfidence(0.95);
    } else {
      setConfidence(0.85);
    }
  }, [apiKey]);

  // Solver triggers
  const handleSolve = () => {
    const res = solveProblem(topic, elements, difficulty);
    setSolverResult(res);
    setCurrentHintIndex(0);
    setFeedbackMsg('');
  };

  // Perform basic model validation
  useEffect(() => {
    const list: string[] = [];
    const forces = elements.filter(el => el.type === 'force');
    const supports = elements.filter(el => ['pin', 'roller', 'fixed'].includes(el.type));
    
    if (topic === 'forces' && forces.length === 0) {
      list.push('Please place at least one force vector in the Diagram Editor.');
    }
    if (topic === 'equilibrium' && supports.length === 0) {
      list.push('Requires support configurations (e.g. Pin & Roller) to solve equilibrium reactions.');
    }
    if (topic === 'beams' && !elements.find(el => el.type === 'rod')) {
      list.push('Requires a Rigid Rod/Beam element to define spans.');
    }
    if (elements.some(el => el.magnitude !== undefined && el.magnitude < 0)) {
      list.push('Identified negative parameter magnitudes. Ensure values are positive.');
    }

    setWarnings(list);
  }, [elements, topic]);

  // Save workspace JSON file
  const handleSaveWorkspace = () => {
    const payload = JSON.stringify({ topic, elements, difficulty });
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mechsolver_problem_${topic}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Load workspace JSON file
  const handleLoadWorkspace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          if (data.topic) setTopic(data.topic);
          if (data.elements) setElements(data.elements);
          if (data.difficulty) setDifficulty(data.difficulty);
          setActiveStep(3); // jump directly to diagram editor
        } catch (err) {
          alert('Invalid JSON file layout template.');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleVerifyAnswer = () => {
    if (!solverResult) return;
    const ansLower = studentInputVal.trim().toLowerCase();
    
    // Simple heuristic parser for answer checks
    if (ansLower.includes(solverResult.finalAnswer.toLowerCase()) || 
        solverResult.finalAnswer.toLowerCase().includes(ansLower) && ansLower.length > 2) {
      setFeedbackMsg('✅ Correct! Your calculated values match the solver output.');
    } else {
      setFeedbackMsg('❌ Value mismatch. Check your equations and coordinate moments.');
    }
  };

  const getHints = (): string[] => {
    switch (topic) {
      case 'forces':
        return [
          "Hint 1: Resolve each force into vertical (F*sin(θ)) and horizontal (F*cos(θ)) components.",
          "Hint 2: Pay close attention to directions! Leftward forces are negative in Fx.",
          "Hint 3: Use Pythagoras R = sqrt(Fx^2 + Fy^2) to compute magnitude."
        ];
      case 'friction':
        return [
          "Hint 1: Draw the normal force perpendicular to the surface baseline.",
          "Hint 2: Slip occurs only if applied pulling force F exceeds maximum limiting friction μs * N.",
          "Hint 3: Re-verify if normal force is altered by vertical pulling vectors."
        ];
      default:
        return [
          "Hint 1: Draw the Free Body Diagram replacing all supports with active reaction force vectors.",
          "Hint 2: Sum moments about a pivot support point to eliminate one unknown reaction.",
          "Hint 3: Apply orthogonal balance sum equations."
        ];
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen pt-20 pb-16 px-4 transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Main Header banner */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gradient-to-r from-indigo-900 to-indigo-950 p-6 rounded-2xl border border-slate-800 text-white shadow-xl gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400">
              <BookOpen className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black">Textbook Problem Studio</h1>
              <p className="text-xs text-slate-350">
                Model textbook questions, generate FBD schematics, and solve engineering diagrams step-by-step.
              </p>
            </div>
          </div>
          
          <div className="flex gap-2 no-print">
            <button
              onClick={handleSaveWorkspace}
              disabled={elements.length === 0}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700 disabled:opacity-40 transition-colors flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Save Workspace
            </button>
            <label className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors cursor-pointer flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5" />
              Load JSON
              <input type="file" onChange={handleLoadWorkspace} accept=".json" className="hidden" />
            </label>
          </div>
        </div>

        {/* Step Tracker layout tabs */}
        <div className="flex gap-1.5 overflow-x-auto whitespace-nowrap pb-1 no-print">
          {[
            { id: 1, name: '1. Import Image' },
            { id: 2, name: '2. Review & Classify' },
            { id: 3, name: '3. Diagram Editor' },
            { id: 4, name: '4. FBD & Equations' }
          ].map(step => (
            <button
              key={step.id}
              onClick={() => setActiveStep(step.id)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                activeStep === step.id
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-655 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {step.name}
            </button>
          ))}
        </div>

        {/* WORKSPACE SECTIONS */}
        <div className="space-y-6">
          
          {/* STEP 1: IMPORT PROBLEM IMAGE */}
          {activeStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                <ImageImport imageSrc={imageSrc} setImageSrc={setImageSrc} />
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">How to import:</h4>
                <p className="text-xs text-slate-550 dark:text-slate-400 leading-relaxed">
                  1. Drag and drop any textbook problem illustration file.
                  <br />
                  2. Crop the relevant coordinates focus area using zoom sliders.
                  <br />
                  3. Proceed to the classification and variables review step.
                </p>
                <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-150 dark:border-indigo-900 rounded-xl p-3 text-[11px] text-slate-600 dark:text-slate-400 leading-normal flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" />
                  <span>Configuring an optional API key enables structured object classification suggestions.</span>
                </div>
                {imageSrc && (
                  <button
                    onClick={() => setActiveStep(2)}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl shadow-md transition-colors text-xs uppercase"
                  >
                    Proceed to Review
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: REVIEW PANEL */}
          {activeStep === 2 && (
            <ReviewPanel
              topic={topic}
              setTopic={setTopic}
              elements={elements}
              setElements={setElements}
              confidence={confidence}
              warnings={warnings}
              apiKey={apiKey}
              setApiKey={setApiKey}
              onConfirm={() => setActiveStep(3)}
            />
          )}

          {/* STEP 3: INTERACTIVE DIAGRAM EDITOR */}
          {activeStep === 3 && (
            <div className="space-y-6">
              <DiagramEditor
                elements={elements}
                setElements={setElements}
                selectedId={selectedId}
                setSelectedId={setSelectedId}
              />
              <div className="flex justify-between items-center bg-slate-900 border border-slate-800 p-4 rounded-xl text-xs no-print">
                <span className="text-slate-400">Total canvas elements placed: {elements.length}</span>
                <button
                  onClick={() => {
                    handleSolve();
                    setActiveStep(4);
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md shadow-indigo-600/10 transition-colors"
                >
                  Generate FBD & Solve
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: SOLVER STAGE (FBD & EQUATIONS) */}
          {activeStep === 4 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: FBD Canvas & AI Tutor */}
              <div className="lg:col-span-1 space-y-6">
                
                {/* Isolated FBD display */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-450 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    Isolated Free Body Diagram
                  </h3>
                  
                  {solverResult && (
                    <div className="w-full h-44 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl p-2 flex items-center justify-center">
                      <svg viewBox="0 0 200 120" className="w-full h-full">
                        {/* Grid */}
                        <line x1="10" y1="90" x2="190" y2="90" stroke="#475569" strokeWidth="1.5" />
                        
                        {/* Display Rod body */}
                        {elements.find(el => el.type === 'rod') && (
                          <rect x="35" y="70" width="130" height="8" fill="rgba(99,102,241,0.08)" stroke="#6366f1" strokeWidth="1.5" rx="1" />
                        )}
                        
                        {/* Display FBD reaction arrows */}
                        {solverResult.fbdElements.map((el, idx) => {
                          if (el.type === 'force') {
                            const rad = ((el.angle || 0) * Math.PI) / 180;
                            const dx = 22 * Math.cos(rad);
                            const dy = 22 * Math.sin(rad);
                            return (
                              <g key={idx}>
                                <line x1={100 - dx} y1={74 - dy} x2={100} y2={74} stroke="#ef4444" strokeWidth="2" />
                                <polygon points="100,74 96,68 104,68" fill="#ef4444" transform={`rotate(${el.angle}, 100, 74)`} />
                                <text x={100 - dx} y={74 - dy - 4} fill="#ef4444" fontSize="7" className="font-mono">{el.label}</text>
                              </g>
                            );
                          }
                          return null;
                        })}
                      </svg>
                    </div>
                  )}
                </div>

                {/* AI Tutor dialog */}
                <AITutorPanel elements={elements} topic={topic} />
              </div>

              {/* Right Column: Steps Solution & Modes */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Solving modes selector toolbar */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex flex-wrap gap-2 items-center justify-between no-print">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tutor Learning Mode</span>
                  <div className="flex gap-1.5 text-xs">
                    {(['full', 'learn', 'hint', 'exam', 'checkwork'] as const).map(mode => (
                      <button
                        key={mode}
                        onClick={() => setSolvingMode(mode)}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                          solvingMode === mode
                            ? 'bg-indigo-650 text-white shadow-md'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-655 dark:text-slate-400 hover:bg-slate-200'
                        }`}
                      >
                        {mode.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* STEP-BY-STEP MATHEMATICAL CALCULATIONS */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <BookOpen className="w-5 h-5 text-indigo-500" />
                      Analytical Solver Console
                    </h3>
                    <button
                      onClick={() => window.print()}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-750 text-slate-350 border border-slate-750 transition-colors flex items-center gap-1 no-print"
                    >
                      <Printer className="w-4 h-4" />
                      Export Report
                    </button>
                  </div>

                  {solverResult && (
                    <div className="space-y-4">
                      
                      {/* FULL SOLUTION MODE */}
                      {solvingMode === 'full' && (
                        <div className="space-y-3.5">
                          {solverResult.steps.map((step, idx) => {
                            const isHeading = step.includes(String.raw`\text{Step`);
                            return (
                              <div
                                key={idx}
                                className={`p-4 rounded-xl overflow-x-auto ${
                                  isHeading
                                    ? 'bg-slate-50/50 dark:bg-slate-800/10 font-bold border-l-4 border-indigo-600 text-slate-800 dark:text-slate-200'
                                    : 'bg-slate-50 dark:bg-slate-950 font-mono text-sm pl-6'
                                }`}
                              >
                                <Latex formula={step} block={!isHeading} />
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* LEARN MODE (Engineering intuition comments) */}
                      {solvingMode === 'learn' && (
                        <div className="space-y-4">
                          <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-xl space-y-2">
                            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block">Tutor Intuition Note</span>
                            <p className="text-xs text-slate-655 dark:text-slate-400 leading-relaxed">
                              When solving vector forces, always resolve vectors relative to the standard Cartesian positive x-axis counterclockwise. This avoids sign mistakes when summing components.
                            </p>
                          </div>
                          
                          {/* Display basic steps */}
                          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl font-mono text-xs overflow-x-auto">
                            <Latex formula={solverResult.steps[0]} block />
                          </div>
                        </div>
                      )}

                      {/* HINT MODE (One hint at a time) */}
                      {solvingMode === 'hint' && (
                        <div className="space-y-4 text-xs leading-relaxed">
                          <div className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-800 rounded-xl">
                            <span className="block font-bold text-slate-400 uppercase tracking-wider text-[9px] mb-1.5">Incremental Hint Workspace</span>
                            <p className="font-bold text-slate-200">{getHints()[currentHintIndex]}</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              disabled={currentHintIndex === 0}
                              onClick={() => setCurrentHintIndex(p => p - 1)}
                              className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 disabled:opacity-40"
                            >
                              Prev Hint
                            </button>
                            <button
                              disabled={currentHintIndex === getHints().length - 1}
                              onClick={() => setCurrentHintIndex(p => p + 1)}
                              className="px-3 py-1.5 rounded bg-indigo-650 hover:bg-indigo-700 text-white disabled:opacity-40"
                            >
                              Next Hint
                            </button>
                          </div>
                        </div>
                      )}

                      {/* EXAM MODE (Student enters equations) */}
                      {solvingMode === 'exam' && (
                        <div className="space-y-4">
                          <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Exam Practice Panel</span>
                          <div className="space-y-2">
                            <label className="block text-xs text-slate-450">Enter evaluated resultant magnitude (or variables):</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                placeholder="E.g. R = 45 kN..."
                                value={studentInputVal}
                                onChange={(e) => setStudentInputVal(e.target.value)}
                                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none"
                              />
                              <button
                                onClick={handleVerifyAnswer}
                                className="px-4 py-1.5 bg-indigo-650 text-white font-bold rounded-xl"
                              >
                                Submit
                              </button>
                            </div>
                            {feedbackMsg && (
                              <p className="text-xs font-bold text-slate-305 mt-2">{feedbackMsg}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* CHECK-MY-WORK MODE */}
                      {solvingMode === 'checkwork' && (
                        <div className="space-y-4">
                          <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Compare Final Answers</span>
                          <div className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-850 rounded-xl font-mono text-xs overflow-x-auto">
                            <span className="block font-bold text-[9px] text-slate-500 uppercase tracking-widest mb-2">Evaluated Solver Answer:</span>
                            <Latex formula={solverResult.finalAnswer} block />
                          </div>
                        </div>
                      )}

                      {/* Final Result highlight */}
                      <div className="border border-green-200 dark:border-green-900 bg-green-50/50 dark:bg-green-950/20 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="text-center sm:text-left">
                          <span className="text-[10px] font-bold tracking-wider text-green-600 dark:text-green-400 uppercase">
                            Solved Output Solution
                          </span>
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Verify your final answers below:
                          </h4>
                        </div>
                        <div className="text-lg font-extrabold text-green-700 dark:text-green-400 bg-white dark:bg-slate-900 py-2 px-4 rounded-lg shadow-sm border border-green-100 dark:border-green-800">
                          <Latex formula={solverResult.finalAnswer} />
                        </div>
                      </div>

                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
