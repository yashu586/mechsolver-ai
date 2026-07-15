import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, AlertCircle, Cpu, ArrowLeft, RefreshCw, Sparkles, Layers, Printer, Copy, Check } from 'lucide-react';
import { modulesList } from './Navbar';

interface SolverLayoutProps {
  title: string;
  theory: React.ReactNode;
  formulas: React.ReactNode;
  children: React.ReactNode; // Solver inputs
  solution: React.ReactNode; // Solver step-by-step card
  diagram: React.ReactNode;  // Solver SVG diagram
  result: React.ReactNode;   // Solver final answer card
  mistakes: React.ReactNode;
  applications: React.ReactNode;
  onTryExample: () => void;
  onReset: () => void;
  exportContent?: string;
}

export const SolverLayout: React.FC<SolverLayoutProps> = ({
  title,
  theory,
  formulas,
  children,
  solution,
  diagram,
  result,
  mistakes,
  applications,
  onTryExample,
  onReset,
  exportContent,
}) => {
  const [activeTab, setActiveTab] = useState<'solver' | 'theory' | 'mistakes'>('solver');
  const [copied, setCopied] = useState(false);
  const { moduleId } = useParams<{ moduleId: string }>();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Breadcrumbs / Back button */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          
          <div className="hidden lg:flex items-center gap-1 text-xs text-slate-400">
            <span>Modules</span>
            <span>/</span>
            <span className="font-semibold text-slate-600 dark:text-slate-300">{title}</span>
          </div>
        </div>

        {/* Title Block */}
        <div className="mb-8 border-b border-slate-200 dark:border-slate-805 pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {title} Module
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Interactive mechanics problem solver, step-by-step visual calculations, and common conceptual mistakes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 transition-colors shadow-sm"
              title="Export as PDF / Print Page"
            >
              <Printer className="w-4 h-4" />
              <span>Export PDF</span>
            </button>
            <button
              onClick={() => {
                if (exportContent) {
                  navigator.clipboard.writeText(exportContent);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }
              }}
              disabled={!exportContent}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-md disabled:opacity-50 disabled:pointer-events-none"
              title="Copy solution steps to clipboard"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy Solution'}</span>
            </button>
          </div>
        </div>

        {/* Main Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Navigation (Module list) */}
          <div className="hidden lg:block lg:col-span-1 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 px-3">
              Engineering Modules
            </h3>
            <div className="space-y-1">
              {modulesList.map((m) => {
                const isActive = moduleId === m.id || (title.toLowerCase().includes(m.name.split('. ')[1].toLowerCase()));
                return (
                  <Link
                    key={m.id}
                    to={`/modules/${m.id}`}
                    className={`block px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.name}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Solver content container */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Tabs Header */}
            <div className="flex border-b border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setActiveTab('solver')}
                className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === 'solver'
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300'
                }`}
              >
                <Cpu className="w-4 h-4" />
                Interactive Solver
              </button>
              <button
                onClick={() => setActiveTab('theory')}
                className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === 'theory'
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                Theory & Formulas
              </button>
              <button
                onClick={() => setActiveTab('mistakes')}
                className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === 'mistakes'
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
                Applications & Pitfalls
              </button>
            </div>

            {/* Tab content */}
            <div className="pt-2 animate-in fade-in duration-200">
              {activeTab === 'solver' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {/* Left Column: Calculator Inputs */}
                  <div className="md:col-span-5 space-y-6">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                          Parameters
                        </h2>
                        <div className="flex gap-2">
                          <button
                            onClick={onTryExample}
                            title="Fill with standard sample values"
                            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Example
                          </button>
                          <button
                            onClick={onReset}
                            title="Reset all inputs"
                            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Reset
                          </button>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        {children}
                      </div>
                    </div>

                    {/* Final Answer inside parameters column (under the inputs) */}
                    {result}
                  </div>

                  {/* Right Column: Diagram and Step-by-Step Solution */}
                  <div className="md:col-span-7 space-y-6">
                    {/* SVG Diagram card */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col items-center">
                      <h3 className="w-full text-sm font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4 flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-indigo-500" />
                        Dynamic SVG Diagram
                      </h3>
                      <div className="w-full bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 p-4 flex items-center justify-center min-h-[300px]">
                        {diagram}
                      </div>
                    </div>

                    {/* Step-by-Step solution */}
                    {solution}
                  </div>
                </div>
              )}

              {activeTab === 'theory' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Theory text card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm space-y-6 leading-relaxed">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      Theory Overview
                    </h2>
                    <div className="text-slate-600 dark:text-slate-300 space-y-4">
                      {theory}
                    </div>
                  </div>

                  {/* Formulas summary card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm space-y-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      Key Mathematical Formulas
                    </h2>
                    <div className="space-y-4">
                      {formulas}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'mistakes' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Common mistakes card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm space-y-6">
                    <h2 className="text-xl font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                      <AlertCircle className="w-5 h-5" />
                      Common Student Pitfalls
                    </h2>
                    <div className="space-y-4">
                      {mistakes}
                    </div>
                  </div>

                  {/* Real-world applications card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm space-y-6">
                    <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                      <Sparkles className="w-5 h-5" />
                      Engineering Applications
                    </h2>
                    <div className="space-y-4 text-slate-600 dark:text-slate-300">
                      {applications}
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
