import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './components/ThemeProvider';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// Pages
import { Home } from './pages/Home';
import { Handbook } from './pages/Handbook';
import { Practice } from './pages/Practice';
import { AIAssistant } from './pages/AIAssistant';
import { ProblemStudio } from './pages/ProblemStudio';

// Modules
import { Forces } from './modules/Forces';
import { Friction } from './modules/Friction';
import { Centroid } from './modules/Centroid';
import { CentreOfMass } from './modules/CentreOfMass';
import { Moments } from './modules/Moments';
import { Equilibrium } from './modules/Equilibrium';
import { Trusses } from './modules/Trusses';
import { Beams } from './modules/Beams';
import { StressStrain } from './modules/StressStrain';

function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
          <Navbar />
          
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/handbook" element={<Handbook />} />
              <Route path="/practice" element={<Practice />} />
              <Route path="/ai-assistant" element={<AIAssistant />} />
              <Route path="/problem-studio" element={<ProblemStudio />} />
              
              {/* Modules Solvers */}
              <Route path="/modules/forces" element={<Forces />} />
              <Route path="/modules/friction" element={<Friction />} />
              <Route path="/modules/centroid" element={<Centroid />} />
              <Route path="/modules/centre-of-mass" element={<CentreOfMass />} />
              <Route path="/modules/moments" element={<Moments />} />
              <Route path="/modules/equilibrium" element={<Equilibrium />} />
              <Route path="/modules/trusses" element={<Trusses />} />
              <Route path="/modules/beams" element={<Beams />} />
              <Route path="/modules/stress-strain" element={<StressStrain />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Footer />

          {/* Global print footer */}
          <div className="hidden print:block text-center py-6 border-t border-slate-300 text-[10px] text-slate-500 font-mono mt-8">
            MechSolver AI — Developed by YASHWANTH H K, PES University, Bengaluru. Inspired by VISHWAS sir.
          </div>
        </div>
      </HashRouter>
    </ThemeProvider>
  );
}

export default App;
