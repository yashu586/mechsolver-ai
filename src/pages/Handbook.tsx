import React, { useState, useEffect } from 'react';
import { formulaHandbook } from '../formulas/handbook';
import { Latex } from '../components/Latex';
import { Search, ChevronDown, ChevronUp, BookOpen, HelpCircle, Star, AlertCircle } from 'lucide-react';
import { modulesList } from '../components/Navbar';

export const Handbook: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Favorites state
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('fav_formulas') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('fav_formulas', JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const filteredFormulas = formulaHandbook.filter((f) => {
    const matchesSearch =
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.formula.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.symbols.some((s) => s.meaning.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'all'
        ? true
        : selectedCategory === 'favorites'
        ? favorites.includes(f.id)
        : f.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const renderFormulaHelperDiagram = (id: string) => {
    // Render inline mini SVG helper diagram depending on formula
    if (id.startsWith('forces')) {
      return (
        <svg viewBox="0 0 100 80" className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
          <line x1="15" y1="65" x2="85" y2="65" stroke="#94a3b8" strokeWidth="1" />
          <line x1="15" y1="15" x2="15" y2="65" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
          <line x1="15" y1="65" x2="65" y2="25" stroke="#ef4444" strokeWidth="2" />
          <polygon points="65,25 57,28 60,33" fill="#ef4444" />
          <path d="M 30 65 A 15 15 0 0 0 27 55" fill="none" stroke="#4f46e5" strokeWidth="1" />
          <text x="36" y="60" fontSize="7" fill="#4f46e5" fontWeight="bold">θ</text>
          <text x="50" y="32" fontSize="7" fill="#ef4444" fontWeight="bold">F</text>
        </svg>
      );
    }
    if (id.startsWith('friction')) {
      return (
        <svg viewBox="0 0 100 80" className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
          <line x1="10" y1="60" x2="90" y2="60" stroke="#94a3b8" strokeWidth="1" />
          <rect x="25" y="35" width="40" height="25" fill="#818cf8" stroke="#4f46e5" strokeWidth="1.5" />
          <line x1="45" y1="35" x2="45" y2="15" stroke="#10b981" strokeWidth="1.5" />
          <polygon points="45,15 42,21 48,21" fill="#10b981" />
          <line x1="25" y1="48" x2="10" y2="48" stroke="#eab308" strokeWidth="1.5" />
          <polygon points="10,48 16,45 16,51" fill="#eab308" />
          <text x="45" y="10" fontSize="7" fill="#10b981" fontWeight="bold" textAnchor="middle">N</text>
          <text x="5" y="52" fontSize="7" fill="#eab308" fontWeight="bold">f</text>
        </svg>
      );
    }
    if (id.startsWith('centroid') || id.startsWith('com')) {
      return (
        <svg viewBox="0 0 100 80" className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
          <rect x="20" y="20" width="50" height="40" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="45" cy="40" r="3" fill="#ef4444" />
          <line x1="10" y1="65" x2="85" y2="65" stroke="#475569" strokeWidth="1" />
          <line x1="15" y1="10" x2="15" y2="75" stroke="#475569" strokeWidth="1" />
          <text x="45" y="36" fontSize="7" fill="#ef4444" fontWeight="bold" textAnchor="middle">C</text>
        </svg>
      );
    }
    // Default fallback simple helper icon representation
    return (
      <svg viewBox="0 0 100 80" className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
        <rect x="20" y="15" width="60" height="50" fill="none" stroke="#a855f7" strokeWidth="1.5" rx="3" />
        <line x1="30" y1="40" x2="70" y2="40" stroke="#a855f7" strokeWidth="1.5" />
        <line x1="50" y1="25" x2="50" y2="55" stroke="#a855f7" strokeWidth="1.5" />
      </svg>
    );
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen py-20 transition-colors duration-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Header */}
        <div className="text-center space-y-4 mb-10">
          <div className="inline-flex p-3 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl text-indigo-600 dark:text-indigo-400">
            <BookOpen className="w-8 h-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Formula Handbook
          </h1>
          <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto text-sm leading-relaxed">
            A comprehensive reference library for first-year engineering mechanics. 
            Inspired by Engineering Mechanics coursework at PES University.
          </p>
        </div>

        {/* Search and Filters Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm mb-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search formulas by title, equation syntax, or symbols..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Topics
            </button>
            <button
              onClick={() => setSelectedCategory('favorites')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                selectedCategory === 'favorites'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/10'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              Bookmarked ({favorites.length})
            </button>
            {modulesList.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedCategory(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedCategory === m.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {m.name.split('. ')[1]}
              </button>
            ))}
          </div>
        </div>

        {/* Formulas List */}
        {filteredFormulas.length > 0 ? (
          <div className="space-y-6">
            {filteredFormulas.map((item) => {
              const isExpanded = expandedId === item.id;
              const isFav = favorites.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-200"
                >
                  
                  {/* Card Header (Visible Area) */}
                  <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <span className="inline-block text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
                        {modulesList.find((m) => m.id === item.category)?.name.split('. ')[1] || item.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                          {item.title}
                        </h3>
                        <button
                          onClick={(e) => toggleFavorite(item.id, e)}
                          className="p-1 text-slate-400 hover:text-amber-500 transition-colors"
                          title="Bookmark Formula"
                        >
                          <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.whenToUse}
                      </p>
                    </div>

                    {/* Formula Render Box */}
                    <div className="flex items-center gap-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 text-center min-w-[150px] max-w-[280px] overflow-x-auto flex justify-center">
                        <Latex formula={item.formula} block />
                      </div>
                      
                      <button
                        onClick={() => toggleExpand(item.id)}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
                        aria-label="Toggle details"
                      >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Card Details (Collapsible Area) */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 dark:border-slate-800 p-6 bg-slate-50/50 dark:bg-slate-900/30 space-y-6">
                      
                      {/* Grid Layout for details */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        
                        {/* Symbols and Diagram (2 cols) */}
                        <div className="md:col-span-2 space-y-4">
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
                              Symbol Reference Table
                            </h4>
                            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/50">
                                  <tr>
                                    <th className="px-4 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Symbol</th>
                                    <th className="px-4 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Meaning</th>
                                    <th className="px-4 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">SI Unit</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                  {item.symbols.map((sym, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-850">
                                      <td className="px-4 py-2 font-mono text-indigo-650 dark:text-indigo-400">
                                        <Latex formula={sym.symbol} />
                                      </td>
                                      <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{sym.meaning}</td>
                                      <td className="px-4 py-2 text-slate-500 dark:text-slate-450">{sym.unit}</td>
                                    </tr>
                                  ))}
                                  <tr className="bg-slate-50/40 dark:bg-slate-800/20">
                                    <td className="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">Output Result</td>
                                    <td className="px-4 py-2 text-slate-500">Result calculated in module</td>
                                    <td className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-400">{item.unit}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>

                        {/* Visual Helper (1 col) */}
                        <div className="flex flex-col items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Visual Helper</span>
                          {renderFormulaHelperDiagram(item.id)}
                        </div>
                      </div>

                      {/* Qualitative insights: Assumptions, applications, mistakes */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {item.assumptions && (
                          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                            <span className="block font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[9px] mb-1.5">Governing Assumptions</span>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.assumptions}</p>
                          </div>
                        )}
                        {item.applications && (
                          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                            <span className="block font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[9px] mb-1.5">Application Areas</span>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.applications}</p>
                          </div>
                        )}
                        {item.commonMistakes && (
                          <div className="p-4 bg-rose-50/20 dark:bg-rose-950/10 rounded-xl border border-rose-200 dark:border-rose-950/50 text-xs">
                            <span className="block font-bold text-rose-500 uppercase tracking-wider text-[9px] mb-1.5 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Common Mistakes
                            </span>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.commonMistakes}</p>
                          </div>
                        )}
                      </div>

                      {/* Worked Example */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4 text-indigo-500" />
                          Worked Study Example
                        </h4>
                        
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">Given Data: </span>
                          {item.example.given}
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
                          <div>
                            <span className="block text-xs text-slate-400 uppercase font-semibold mb-2">Step-by-Step Calculation:</span>
                            <div className="overflow-x-auto p-3 bg-slate-50 dark:bg-slate-950 rounded-lg">
                              <Latex formula={item.example.solution} block />
                            </div>
                          </div>

                          <div className="flex items-center justify-between p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-950 rounded-lg">
                            <span className="text-sm font-semibold text-indigo-900 dark:text-indigo-300">Final Answer:</span>
                            <span className="font-bold text-indigo-700 dark:text-indigo-400">
                              <Latex formula={item.example.result} />
                            </span>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">
              No formulas match your search terms or favorites filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
