import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from './ThemeProvider';
import { Sun, Moon, Menu, X, BookOpen, Calculator, Award, Sparkles } from 'lucide-react';

export const modulesList = [
  { id: 'forces', name: '1. Forces' },
  { id: 'friction', name: '2. Friction' },
  { id: 'centroid', name: '3. Centroid' },
  { id: 'centre-of-mass', name: '4. Centre of Mass' },
  { id: 'moments', name: '5. Moments' },
  { id: 'equilibrium', name: '6. Equilibrium' },
  { id: 'trusses', name: '7. Trusses' },
  { id: 'beams', name: '8. Beams' },
  { id: 'stress-strain', name: '9. Stress & Strain' },
];

export const Navbar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => setIsOpen(!isOpen);

  const isActive = (path: string) => location.pathname === path;
  const isModuleActive = () => location.pathname.startsWith('/modules/');

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="p-2 bg-indigo-600 rounded-lg text-white shadow-md shadow-indigo-600/20 group-hover:scale-105 transition-transform">
                <Calculator className="w-5 h-5" />
              </div>
              <span className="font-bold text-xl bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
                MechSolver AI
              </span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-4">
            <Link
              to="/"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/')
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              Home
            </Link>

            {/* Modules Dropdown */}
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                onBlur={() => setTimeout(() => setDropdownOpen(false), 200)}
                className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors ${
                  isModuleActive()
                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
                }`}
              >
                Solvers
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  {modulesList.map((m) => (
                    <Link
                      key={m.id}
                      to={`/modules/${m.id}`}
                      className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      {m.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/handbook"
              className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors ${
                isActive('/handbook')
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Handbook
            </Link>

            <Link
              to="/practice"
              className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors ${
                isActive('/practice')
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <Award className="w-4 h-4" />
              Practice
            </Link>

            <Link
              to="/ai-assistant"
              className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors ${
                isActive('/ai-assistant')
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              AI Assistant
            </Link>

            <Link
              to="/problem-studio"
              className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors ${
                isActive('/problem-studio')
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <BookOpen className="w-4 h-4 text-violet-500" />
              Problem Studio
            </Link>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Developer & Academic Credits (Desktop) */}
            <div className="hidden lg:flex flex-col text-[10px] text-right border-l border-slate-200 dark:border-slate-800 pl-4 ml-2 leading-tight">
              <div>
                <span className="text-slate-400 dark:text-slate-500">Developed by </span>
                <span className="font-bold text-amber-500 dark:text-amber-400">YASHWANTH H K</span>
              </div>
              <div className="text-slate-400 dark:text-slate-500 text-[9px]">
                PES University, Bengaluru
              </div>
              <div className="mt-0.5">
                <span className="text-slate-400 dark:text-slate-500">Inspired by </span>
                <span className="font-bold text-amber-500 dark:text-amber-400">VISHWAS sir</span>
              </div>
            </div>
          </div>

          {/* Mobile menu button & Theme Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={toggleMenu}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 pt-2 pb-3 space-y-1 sm:px-3">
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium ${
              isActive('/')
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Home
          </Link>
          <Link
            to="/handbook"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium flex items-center gap-2 ${
              isActive('/handbook')
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Handbook
          </Link>
          <Link
            to="/practice"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium flex items-center gap-2 ${
              isActive('/practice')
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Award className="w-4 h-4" />
            Practice
          </Link>
          <Link
            to="/ai-assistant"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium flex items-center gap-2 ${
              isActive('/ai-assistant')
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            AI Assistant
          </Link>
          <Link
            to="/problem-studio"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium flex items-center gap-2 ${
              isActive('/problem-studio')
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4 text-violet-500" />
            Problem Studio
          </Link>

          <div className="border-t border-slate-200 dark:border-slate-800 my-2 pt-2">
            <span className="block px-3 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Solvers Modules
            </span>
            <div className="grid grid-cols-2 gap-1 p-2">
              {modulesList.map((m) => (
                <Link
                  key={m.id}
                  to={`/modules/${m.id}`}
                  onClick={() => setIsOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-medium ${
                    location.pathname === `/modules/${m.id}`
                      ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.name.split('. ')[1]}
                </Link>
              ))}
            </div>
          </div>

          {/* Developer & Academic Credits (Mobile Fallback) */}
          <div className="border-t border-slate-200 dark:border-slate-800 mt-4 pt-4 px-3 pb-2 text-[11px] leading-relaxed space-y-2">
            <div>
              <span className="text-slate-400 dark:text-slate-500 block">Developed by</span>
              <span className="font-bold text-amber-500 dark:text-amber-400">YASHWANTH H K</span>
              <span className="text-slate-400 dark:text-slate-500 block">PES University, Bengaluru</span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 block">Inspired by</span>
              <span className="font-bold text-amber-500 dark:text-amber-400">VISHWAS sir</span>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
