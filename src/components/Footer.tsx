import React from 'react';
import { Calculator } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-12 px-4 transition-colors duration-200 mt-auto">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x divide-slate-200 dark:divide-slate-800">
        
        {/* Section 1 */}
        <div className="space-y-3 md:pr-8 flex flex-col justify-start">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-600 rounded-lg text-white shadow-md shadow-indigo-600/25">
              <Calculator className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg text-slate-900 dark:text-white">
              MechSolver AI
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
            Interactive Engineering Mechanics Learning Platform
          </p>
        </div>

        {/* Section 2 */}
        <div className="space-y-2 pt-6 md:pt-0 md:pl-8 md:pr-8 flex flex-col justify-start border-t md:border-t-0 border-slate-200 dark:border-slate-800">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Developed by
          </span>
          <h4 className="text-base font-extrabold text-amber-600 dark:text-amber-400">
            YASHWANTH H K
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            PES University Student
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            PES University, Bengaluru
          </p>
        </div>

        {/* Section 3 */}
        <div className="space-y-2 pt-6 md:pt-0 md:pl-8 flex flex-col justify-start border-t md:border-t-0 border-slate-200 dark:border-slate-800">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Inspired by
          </span>
          <h4 className="text-base font-extrabold text-amber-600 dark:text-amber-400">
            VISHWAS sir
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium mt-2">
            Inspired by Engineering Mechanics learning at PES University.
          </p>
        </div>

      </div>

      <div className="max-w-6xl mx-auto border-t border-slate-200 dark:border-slate-800 mt-10 pt-6 text-center text-xs text-slate-400 dark:text-slate-500">
        &copy; {new Date().getFullYear()} MechSolver AI. All rights reserved.
      </div>
    </footer>
  );
};
