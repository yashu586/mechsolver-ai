import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Compass, Award, ArrowRight, BookMarked, Sparkles } from 'lucide-react';
import { modulesList } from '../components/Navbar';
import { Latex } from '../components/Latex';

const moduleData = [
  {
    id: 'forces',
    desc: 'Resolve horizontal, vertical, and inclined concurrent force vectors, and calculate resultants.',
    eqPreview: String.raw`R = \sqrt{F_x^2 + F_y^2}`,
  },
  {
    id: 'friction',
    desc: 'Analyze blocks on horizontal surfaces or inclined planes under static, kinetic, or angular loads.',
    eqPreview: String.raw`f \le \mu_s N`,
  },
  {
    id: 'centroid',
    desc: 'Determine the geometric center of rectangles, triangles, circles, and composite shapes.',
    eqPreview: String.raw`\bar{x} = \frac{\Sigma A_i x_i}{\Sigma A_i}`,
  },
  {
    id: 'centre-of-mass',
    desc: 'Locate the center of mass for particle systems and continuous bodies with non-uniform density.',
    eqPreview: String.raw`X_{cm} = \frac{\Sigma m_i x_i}{\Sigma m_i}`,
  },
  {
    id: 'moments',
    desc: 'Calculate the torque, moments of forces about arbitrary points, and couple forces.',
    eqPreview: String.raw`M = F \cdot d`,
  },
  {
    id: 'equilibrium',
    desc: 'Solve structural equilibrium equations for reactions, cables, and support joints.',
    eqPreview: String.raw`\Sigma F_x = 0, \quad \Sigma M = 0`,
  },
  {
    id: 'trusses',
    desc: 'Analyze member forces in Warren, Pratt, and Howe trusses using Method of Joints.',
    eqPreview: String.raw`m = 2j - 3`,
  },
  {
    id: 'beams',
    desc: 'Compute support reactions and generate Shear Force and Bending Moment Diagrams.',
    eqPreview: String.raw`V = \frac{dM}{dx}`,
  },
  {
    id: 'stress-strain',
    desc: 'Calculate normal and shear stresses, strains, spring rates, and elastic deformations.',
    eqPreview: String.raw`\sigma = E \cdot \epsilon`,
  },
];

export const Home: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredModules = modulesList.filter((m) => {
    const desc = moduleData.find((d) => d.id === m.id)?.desc || '';
    return (
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      desc.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen transition-colors duration-200">
      
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white py-20 px-4 sm:px-6 lg:px-8 shadow-inner">
        {/* Abstract background grids */}
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        
        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold border border-indigo-500/20 backdrop-blur-sm">
            <Compass className="w-3.5 h-3.5" />
            Interactive Learning & Solver Platform
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
            Master Engineering Mechanics
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto font-light leading-relaxed">
            Solve academic homework, visualize force diagrams in real-time, search standard formulas, and practice with randomized step-by-step problem sets.
          </p>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 border-t border-slate-800">
            <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800/80">
              <span className="block text-3xl font-bold text-indigo-400">9</span>
              <span className="text-xs text-slate-400 uppercase tracking-wider">Interactive Solvers</span>
            </div>
            <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800/80">
              <span className="block text-3xl font-bold text-indigo-400">100%</span>
              <span className="text-xs text-slate-400 uppercase tracking-wider">Step-by-step math</span>
            </div>
            <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800/80">
              <span className="block text-3xl font-bold text-indigo-400">Active</span>
              <span className="text-xs text-slate-400 uppercase tracking-wider">SVG vector models</span>
            </div>
            <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800/80">
              <span className="block text-3xl font-bold text-indigo-400">Infinite</span>
              <span className="text-xs text-slate-400 uppercase tracking-wider">Practice Sets</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content Area */}
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        
        {/* Textbook Problem Studio Hero Card */}
        <Link
          to="/problem-studio"
          className="block p-8 bg-gradient-to-r from-slate-900 via-indigo-950/80 to-slate-950 rounded-3xl border border-indigo-500/20 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-550/5 transition-all group mb-8 overflow-hidden relative"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-indigo-500/15 transition-all"></div>
          
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10 text-left">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full text-indigo-400 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                New: Version 3.0 Textbook Workspace
              </div>
              <h2 className="text-2xl font-black text-white flex items-center gap-2">
                Textbook Problem Studio
                <ArrowRight className="w-5 h-5 text-indigo-400 group-hover:translate-x-1 transition-transform" />
              </h2>
              <p className="text-sm text-slate-355 leading-relaxed">
                Scan or sketch standard homework problem diagrams. MechSolver identifies coordinates, constructs physical Free Body Diagrams, writes substitutions, and resolves final reactions.
              </p>
            </div>
            <div className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs uppercase px-5 py-3 rounded-2xl tracking-wider shadow-lg shadow-indigo-650/20 group-hover:scale-102 transition-all">
              Launch Studio
            </div>
          </div>
        </Link>

        {/* Utility Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <Link
            to="/handbook"
            className="flex items-start gap-4 p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:shadow-lg hover:border-indigo-500 dark:hover:border-indigo-400 transition-all group"
          >
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 rounded-xl text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-1.5">
                Formula Handbook
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Browse our searchable index of structural and dynamic mechanics equations. Study worked examples, symbol listings, and unit definitions.
              </p>
            </div>
          </Link>

          <Link
            to="/practice"
            className="flex items-start gap-4 p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:shadow-lg hover:border-indigo-500 dark:hover:border-indigo-400 transition-all group"
          >
            <div className="p-4 bg-violet-50 dark:bg-violet-950/30 rounded-xl text-violet-600 dark:text-violet-400 group-hover:scale-105 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-1.5">
                Practice Problems Mode
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Test your knowledge by generating random quiz problems. Click to reveal complete step-by-step mathematical solutions.
              </p>
            </div>
          </Link>
        </div>

        {/* Modules search heading */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Interactive Solver Modules
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select a module to define structural parameters and view step-by-step mechanical resolutions.
            </p>
          </div>
          
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search modules..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 transition-shadow"
            />
          </div>
        </div>

        {/* Modules Grid */}
        {filteredModules.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredModules.map((m) => {
              const extra = moduleData.find((d) => d.id === m.id);
              return (
                <Link
                  key={m.id}
                  to={`/modules/${m.id}`}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 hover:shadow-lg hover:border-indigo-500 dark:hover:border-indigo-400 transition-all flex flex-col group h-full justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950/30 px-2.5 py-1 rounded-md">
                        Module
                      </span>
                      <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                    </div>
                    
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {m.name}
                      </h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                        {extra?.desc}
                      </p>
                    </div>
                  </div>

                  {extra?.eqPreview && (
                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-slate-400 dark:text-slate-500">Key equation:</span>
                      <span className="px-2 py-1 bg-slate-50 dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 rounded-md text-center overflow-x-auto max-w-[180px]">
                        <Latex formula={extra.eqPreview} />
                      </span>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Compass className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">
              No modules match your search query. Try another keyword.
            </p>
          </div>
        )}

        {/* PES University Credit */}
        <div className="mt-16 text-center border-t border-slate-200 dark:border-slate-800/80 pt-8 max-w-2xl mx-auto">
          <p className="text-xs text-slate-500 dark:text-slate-400 italic">
            Developed as an Engineering Mechanics learning platform inspired by coursework at PES University.
          </p>
        </div>
      </div>

    </div>
  );
};
