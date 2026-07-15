import React, { useState, useMemo, useRef } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { Trash2, Copy, Plus, Undo, Redo, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

type SubTab = 'particles' | 'rod' | 'composite';

interface Particle {
  mass: number;
  x: number;
  y: number;
  z: number;
  enabled: boolean;
}

export const CentreOfMass: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('particles');

  const initialParticles: Particle[] = [
    { mass: 2, x: 1, y: 1, z: 0, enabled: true },
    { mass: 3, x: 4, y: 2, z: 0, enabled: true },
    { mass: 5, x: 2, y: 5, z: 0, enabled: true },
    { mass: 4, x: 6, y: 4, z: 0, enabled: false },
  ];

  // Particle inputs
  const [particles, setParticles] = useState<Particle[]>(initialParticles);

  // Rod inputs: linear density lambda(x) = A + B*x
  const [rodL, setRodL] = useState(4); // m
  const [densityA, setDensityA] = useState(2); // kg/m
  const [densityB, setDensityB] = useState(1.5); // kg/m²

  // Composite plate inputs
  const [rectM, setRectM] = useState(8); // kg
  const [rectW, setRectW] = useState(6); // m
  const [rectH, setRectH] = useState(4); // m
  const [triM, setTriM] = useState(4); // kg
  const [triW, setTriW] = useState(4); // m (base)
  const [triH, setTriH] = useState(3); // m (height)

  // Undo/Redo History
  const [history, setHistory] = useState<Particle[][]>([initialParticles]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // View state
  const [pan, setPan] = useState({ x: 60, y: 180 });
  const [zoom, setZoom] = useState(2.2);
  const baseScale = 15; // 1 unit = 15px
  const activeScale = zoom * baseScale;

  const [snapEnabled, setSnapEnabled] = useState(true);
  const snapVal = 0.5;
  const [showLabels, setShowLabels] = useState(true);

  // Dragging states
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [dragStartParticle, setDragStartParticle] = useState<Particle | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const toSvgX = (x: number) => pan.x + x * activeScale;
  const toSvgY = (y: number) => pan.y - y * activeScale;

  const pushState = (newParticles: Particle[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, newParticles]);
    setHistoryIndex(updatedHistory.length);
    setParticles(newParticles);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setParticles(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setParticles(history[historyIndex + 1]);
    }
  };

  const handleReset = () => {
    pushState(initialParticles);
    setRodL(4);
    setDensityA(2);
    setDensityB(1.5);
    setRectM(8);
    setRectW(6);
    setRectH(4);
    setTriM(4);
    setTriW(4);
    setTriH(3);
  };

  const handleTryExample = () => {
    if (subTab === 'particles') {
      pushState([
        { mass: 1, x: 0, y: 0, z: 0, enabled: true },
        { mass: 2, x: 3, y: 0, z: 0, enabled: true },
        { mass: 3, x: 0, y: 4, z: 0, enabled: true },
        { mass: 4, x: 2, y: 2, z: 0, enabled: false },
      ]);
    } else if (subTab === 'rod') {
      setRodL(6);
      setDensityA(3);
      setDensityB(2);
    } else {
      setRectM(10);
      setRectW(8);
      setRectH(6);
      setTriM(5);
      setTriW(6);
      setTriH(4);
    }
  };

  const handleAddParticle = () => {
    const newParticle: Particle = {
      mass: 2,
      x: 3,
      y: 3,
      z: 0,
      enabled: true
    };
    pushState([...particles, newParticle]);
  };

  const handleDuplicateParticle = (idx: number) => {
    const p = particles[idx];
    const newP: Particle = {
      ...p,
      x: p.x + 0.5,
      y: p.y + 0.5
    };
    pushState([...particles, newP]);
  };

  const handleDeleteParticle = (idx: number) => {
    const next = particles.filter((_, i) => i !== idx);
    pushState(next);
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (isPanning) {
      setPan({
        x: clientX - panStart.x,
        y: clientY - panStart.y
      });
      return;
    }

    if (draggedIdx !== null && dragStartParticle) {
      const mouseWorldX = (clientX - pan.x) / activeScale;
      const mouseWorldY = (pan.y - clientY) / activeScale;
      const dx = mouseWorldX - dragStartPos.x;
      const dy = mouseWorldY - dragStartPos.y;

      let nx = dragStartParticle.x + dx;
      let ny = dragStartParticle.y + dy;

      if (snapEnabled) {
        nx = Math.round(nx / snapVal) * snapVal;
        ny = Math.round(ny / snapVal) * snapVal;
      } else {
        nx = parseFloat(nx.toFixed(1));
        ny = parseFloat(ny.toFixed(1));
      }

      const next = [...particles];
      next[draggedIdx] = { ...next[draggedIdx], x: nx, y: ny };
      setParticles(next);
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (draggedIdx !== null) {
      setDraggedIdx(null);
      setDragStartParticle(null);
      pushState(particles);
    }
  };

  const startDragParticle = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation();
    setDraggedIdx(idx);
    const p = particles[idx];
    setDragStartParticle({ ...p });

    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    setDragStartPos({
      x: (clientX - pan.x) / activeScale,
      y: (pan.y - clientY) / activeScale
    });
  };

  // --- Calculations ---
  let totalMass = 0;
  let comX = 0;
  let comY = 0;
  let comZ = 0;
  let steps: string[] = [];
  let resultSummary = '';

  if (subTab === 'particles') {
    const active = particles.filter((p) => p.enabled);
    totalMass = active.reduce((sum, p) => sum + p.mass, 0);

    const sumMx = active.reduce((sum, p) => sum + p.mass * p.x, 0);
    const sumMy = active.reduce((sum, p) => sum + p.mass * p.y, 0);
    const sumMz = active.reduce((sum, p) => sum + p.mass * p.z, 0);

    comX = sumMx / totalMass;
    comY = sumMy / totalMass;
    comZ = sumMz / totalMass;

    steps = [
      String.raw`\text{Discrete Particles System: }`,
      String.raw`\text{Step 1: Calculate Total Mass } (M)`,
      String.raw`M = \Sigma m_i = ${active.map((p) => p.mass).join(' + ')} = ${totalMass.toFixed(2)} \text{ kg}`,
      String.raw`\text{Step 2: Calculate Weighted Sum of X-Coordinates } (\Sigma m_i x_i)`,
      String.raw`\Sigma m_i x_i = ${active.map((p) => `(${p.mass} \cdot ${p.x})`).join(' + ')} = ${sumMx.toFixed(2)} \text{ kg}\cdot\text{m}`,
      String.raw`\text{Step 3: Calculate Weighted Sum of Y-Coordinates } (\Sigma m_i y_i)`,
      String.raw`\Sigma m_i y_i = ${active.map((p) => `(${p.mass} \cdot ${p.y})`).join(' + ')} = ${sumMy.toFixed(2)} \text{ kg}\cdot\text{m}`,
      String.raw`\text{Step 4: Compute Centre of Mass Coordinates } (X_{\text{cm}}, Y_{\text{cm}})`,
      String.raw`X_{\text{cm}} = \frac{\Sigma m_i x_i}{M} = \frac{${sumMx.toFixed(2)}}{${totalMass.toFixed(2)}} = ${comX.toFixed(2)} \text{ m}`,
      String.raw`Y_{\text{cm}} = \frac{\Sigma m_i y_i}{M} = \frac{${sumMy.toFixed(2)}}{${totalMass.toFixed(2)}} = ${comY.toFixed(2)} \text{ m}`
    ];
    resultSummary = String.raw`(X_{\text{cm}}, Y_{\text{cm}}, Z_{\text{cm}}) = (${comX.toFixed(2)}, ${comY.toFixed(2)}, ${comZ.toFixed(2)}) \text{ m}`;
  } else if (subTab === 'rod') {
    // total mass = integral(A + Bx) = A*L + B*L^2/2
    totalMass = densityA * rodL + (densityB * rodL * rodL) / 2;
    // x_com numerator = integral(x * (A + Bx)) = A*L^2/2 + B*L^3/3
    const numerator = (densityA * rodL * rodL) / 2 + (densityB * rodL * rodL * rodL) / 3;
    comX = numerator / totalMass;
    comY = 0;
    comZ = 0;

    steps = [
      String.raw`\text{Continuous Rod: Length } L = ${rodL} \text{ m, linear mass density } \lambda(x) = ${densityA} + ${densityB}x`,
      String.raw`\text{Step 1: Calculate Total Mass } (M) \text{ by integration}`,
      String.raw`M = \int_0^L \lambda(x) dx = \int_0^L (${densityA} + ${densityB}x) dx = \left[ ${densityA}x + \frac{${densityB}}{2}x^2 \right]_0^{${rodL}}`,
      String.raw`M = ${densityA}(${rodL}) + \frac{${densityB}}{2}(${rodL})^2 = ${densityA * rodL} + ${(densityB * rodL * rodL / 2).toFixed(1)} = ${totalMass.toFixed(2)} \text{ kg}`,
      String.raw`\text{Step 2: Calculate first moment of mass about origin } (\int x \cdot dm)`,
      String.raw`\int_0^L x \cdot \lambda(x) dx = \int_0^L (${densityA}x + ${densityB}x^2) dx = \left[ \frac{${densityA}}{2}x^2 + \frac{${densityB}}{3}x^3 \right]_0^{${rodL}}`,
      String.raw`\text{Value} = \frac{${densityA}}{2}(${rodL})^2 + \frac{${densityB}}{3}(${rodL})^3 = ${(densityA * rodL * rodL / 2).toFixed(1)} + ${(densityB * rodL * rodL * rodL / 3).toFixed(1)} = ${numerator.toFixed(2)} \text{ kg}\cdot\text{m}`,
      String.raw`\text{Step 3: Calculate Centre of Mass } (X_{\text{cm}})`,
      String.raw`X_{\text{cm}} = \frac{\int x \, dm}{M} = \frac{${numerator.toFixed(2)}}{${totalMass.toFixed(2)}} = ${comX.toFixed(2)} \text{ m}`
    ];
    resultSummary = String.raw`X_{\text{cm}} = ${comX.toFixed(2)} \text{ m}, \quad Y_{\text{cm}} = 0.00 \text{ m}`;
  } else {
    // Composite plate (Rectangle + Triangle attached to its right side)
    totalMass = rectM + triM;
    const x1 = rectW / 2;
    const y1 = rectH / 2;
    
    // Triangle base is on the right. Centroid is x_rect + width_tri / 3, y = height_tri / 3
    const x2 = rectW + triW / 3;
    const y2 = triH / 3;

    comX = (rectM * x1 + triM * x2) / totalMass;
    comY = (rectM * y1 + triM * y2) / totalMass;

    steps = [
      String.raw`\text{Composite Plate: (1) Rectangular Plate and (2) Triangular Plate attached to its right}`,
      String.raw`\text{Step 1: Calculate Rectangle Properties}`,
      String.raw`m_1 = ${rectM} \text{ kg}, \quad x_1 = \frac{w_r}{2} = ${x1.toFixed(2)} \text{ m}, \quad y_1 = \frac{h_r}{2} = ${y1.toFixed(2)} \text{ m}`,
      String.raw`\text{Step 2: Calculate Triangle Properties}`,
      String.raw`m_2 = ${triM} \text{ kg}, \quad x_2 = w_r + \frac{w_t}{3} = ${rectW} + \frac{${triW}}{3} = ${x2.toFixed(2)} \text{ m}, \quad y_2 = \frac{h_t}{3} = \frac{${triH}}{3} = ${y2.toFixed(2)} \text{ m}`,
      String.raw`\text{Step 3: Calculate combined Centre of Mass}`,
      String.raw`M = m_1 + m_2 = ${rectM} + ${triM} = ${totalMass.toFixed(2)} \text{ kg}`,
      String.raw`X_{\text{cm}} = \frac{m_1 x_1 + m_2 x_2}{M} = \frac{(${rectM} \cdot ${x1.toFixed(2)}) + (${triM} \cdot ${x2.toFixed(2)})}{${totalMass.toFixed(2)}} = ${comX.toFixed(2)} \text{ m}`,
      String.raw`Y_{\text{cm}} = \frac{m_1 y_1 + m_2 y_2}{M} = \frac{(${rectM} \cdot ${y1.toFixed(2)}) + (${triM} \cdot ${y2.toFixed(2)})}{${totalMass.toFixed(2)}} = ${comY.toFixed(2)} \text{ m}`
    ];
    resultSummary = String.raw`(X_{\text{cm}}, Y_{\text{cm}}) = (${comX.toFixed(2)}, ${comY.toFixed(2)}) \text{ m}`;
  }

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - CENTRE OF MASS SOLVER REPORT\n`;
    text += `==============================================\n`;
    text += `Tab: ${subTab.toUpperCase()}\n\n`;

    if (subTab === 'particles') {
      text += `INPUT PARTICLES:\n`;
      particles.forEach((p, idx) => {
        text += `- Point ${idx + 1}: Mass = ${p.mass} kg, Coords = (${p.x}, ${p.y}, ${p.z}) m, Active = ${p.enabled ? 'YES' : 'NO'}\n`;
      });
      text += `\nRESULTS:\n`;
      text += `- Total Mass: ${totalMass.toFixed(2)} kg\n`;
      text += `- Centre of Mass (Xcm, Ycm, Zcm): (${comX.toFixed(2)}, ${comY.toFixed(2)}, ${comZ.toFixed(2)}) m\n`;
    } else if (subTab === 'rod') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Rod Length: ${rodL} m\n`;
      text += `- Linear Density: lambda(x) = ${densityA} + ${densityB} * x\n\n`;
      text += `RESULTS:\n`;
      text += `- Total Mass: ${totalMass.toFixed(2)} kg\n`;
      text += `- Centre of Mass Xcm: ${comX.toFixed(2)} m\n`;
    } else if (subTab === 'composite') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Rectangle: Mass = ${rectM} kg, Dimensions = ${rectW} x ${rectH} m\n`;
      text += `- Triangle: Mass = ${triM} kg, Dimensions = ${triW} x ${triH} m\n\n`;
      text += `RESULTS:\n`;
      text += `- Total Mass: ${totalMass.toFixed(2)} kg\n`;
      text += `- Composite Centre of Mass (Xcm, Ycm): (${comX.toFixed(2)}, ${comY.toFixed(2)}) m\n`;
    }
    return text;
  }, [subTab, particles, rodL, densityA, densityB, rectM, rectW, rectH, triM, triW, triH, totalMass, comX, comY, comZ]);

  // --- Theory UI ---
  const theoryUI = (
    <>
      <p>
        The <strong>Centre of Mass (COM)</strong> is the unique point in space where the weighted relative position of the distributed mass of a body sums to zero. In physics calculations, this is the point where force applied acts without causing rotation.
      </p>
      <p>
        <strong>Discrete Mass System:</strong> For a collection of points with masses <Latex formula="m_i" /> situated at positions <Latex formula="(x_i, y_i)" />:
        <Latex formula={String.raw`X_{\text{cm}} = \frac{\Sigma m_i x_i}{\Sigma m_i}`} block />
      </p>
      <p>
        <strong>Continuous Bodies (such as rods):</strong> When density varies along the length <Latex formula={String.raw`\lambda(x)`} />, the center of mass is solved using integration limits:
        <Latex formula={String.raw`X_{\text{cm}} = \frac{1}{M} \int x \cdot \lambda(x) dx`} block />
      </p>
    </>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
        <span className="block text-xs font-semibold text-slate-400">Particle Systems (2D/3D):</span>
        <Latex formula={String.raw`X_{\text{cm}} = \frac{\Sigma m_i x_i}{\Sigma m_i}`} block />
        <Latex formula={String.raw`Y_{\text{cm}} = \frac{\Sigma m_i y_i}{\Sigma m_i}`} block />
      </div>
      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
        <span className="block text-xs font-semibold text-slate-400">Continuous Body Integration:</span>
        <Latex formula={String.raw`M = \int_0^L \lambda(x) dx`} block />
        <Latex formula={String.raw`X_{\text{cm}} = \frac{1}{M} \int_0^L x \lambda(x) dx`} block />
      </div>
    </div>
  );

  // --- Common Mistakes UI ---
  const mistakesUI = (
    <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
      {commonMistakes['centre-of-mass']?.map((m) => (
        <li key={m.id} className="leading-relaxed">
          <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
        </li>
      ))}
    </ul>
  );

  // --- Applications UI ---
  const applicationsUI = (
    <div className="space-y-4">
      {realWorldApplications['centre-of-mass']?.map((app) => (
        <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{app.description}</p>
        </div>
      ))}
    </div>
  );

  // --- Dynamic SVG Diagram ---
  const drawDiagram = () => {
    if (subTab === 'particles') {
      const lines: React.ReactNode[] = [];
      const labels: React.ReactNode[] = [];
      const spacing = 5;
      const minX = Math.floor((0 - pan.x) / activeScale);
      const maxX = Math.ceil((600 - pan.x) / activeScale);
      const minY = Math.floor((pan.y - 400) / activeScale);
      const maxY = Math.ceil((pan.y - 0) / activeScale);

      const startX = Math.floor(minX / spacing) * spacing;
      const endX = Math.ceil(maxX / spacing) * spacing;

      for (let wx = startX; wx <= endX; wx += spacing) {
        const sx = pan.x + wx * activeScale;
        const isAxis = wx === 0;
        lines.push(
          <line
            key={`x-${wx}`}
            x1={sx} y1={0} x2={sx} y2={400}
            stroke={isAxis ? '#6366f1' : '#cbd5e1'}
            strokeWidth={isAxis ? 1.5 : 0.5}
            className={isAxis ? 'dark:stroke-indigo-500 stroke-slate-400' : 'stroke-slate-200 dark:stroke-slate-800/60'}
          />
        );
        if (wx % 5 === 0) {
          labels.push(
            <text key={`xl-${wx}`} x={sx} y={pan.y + 12} fontSize="9" className="fill-slate-400 font-mono" textAnchor="middle">
              {wx}
            </text>
          );
        }
      }

      const startY = Math.floor(minY / spacing) * spacing;
      const endY = Math.ceil(maxY / spacing) * spacing;

      for (let wy = startY; wy <= endY; wy += spacing) {
        const sy = pan.y - wy * activeScale;
        const isAxis = wy === 0;
        lines.push(
          <line
            key={`y-${wy}`}
            x1={0} y1={sy} x2={600} y2={sy}
            stroke={isAxis ? '#6366f1' : '#cbd5e1'}
            strokeWidth={isAxis ? 1.5 : 0.5}
            className={isAxis ? 'dark:stroke-indigo-500 stroke-slate-400' : 'stroke-slate-200 dark:stroke-slate-800/60'}
          />
        );
        if (wy % 5 === 0 && wy !== 0) {
          labels.push(
            <text key={`yl-${wy}`} x={pan.x - 8} y={sy + 3} fontSize="9" className="fill-slate-400 font-mono" textAnchor="end">
              {wy}
            </text>
          );
        }
      }

      return (
        <div className="w-full space-y-2">
          {/* Canvas Actions Bar */}
          <div className="flex items-center justify-between text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-lg shadow-sm">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-500">
                <input 
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(e) => setSnapEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Snap Grid</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-500">
                <input 
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Show Labels</span>
              </label>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setZoom(z => Math.min(10, z * 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Zoom In"><ZoomIn className="w-3.5 h-3.5" /></button>
              <button onClick={() => setZoom(z => Math.max(0.5, z / 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Zoom Out"><ZoomOut className="w-3.5 h-3.5" /></button>
              <button onClick={() => { setPan({ x: 60, y: 180 }); setZoom(2.2); }} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Reset View"><RotateCcw className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          <div className="relative">
            <svg
              ref={svgRef}
              viewBox="0 0 600 400"
              className="w-full h-[320px] bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner overflow-hidden select-none focus:outline-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onContextMenu={(e) => e.preventDefault()}
            >
              {lines}
              {labels}

              {/* Draw Axis origin dot */}
              <circle cx={pan.x} cy={pan.y} r="5" className="fill-indigo-600 dark:fill-indigo-400 stroke-white stroke-2" />

              {/* Draw Particles */}
              {particles.map((p, idx) => {
                if (!p.enabled) return null;
                const sx = toSvgX(p.x);
                const sy = toSvgY(p.y);
                const isDragged = idx === draggedIdx;
                const radius = Math.max(6, Math.min(18, p.mass * 1.5));
                return (
                  <g key={idx}>
                    <circle
                      cx={sx} cy={sy}
                      r={radius}
                      onMouseDown={(e) => startDragParticle(e, idx)}
                      className={`cursor-move stroke-white stroke-2 transition-colors ${
                        isDragged ? 'fill-amber-500' : 'fill-indigo-600 hover:fill-indigo-700 dark:fill-indigo-500'
                      }`}
                    />
                    {showLabels && (
                      <text
                        x={sx} y={sy - radius - 5}
                        fontSize="9.5"
                        fontWeight="bold"
                        textAnchor="middle"
                        className="fill-slate-700 dark:fill-slate-300 font-mono pointer-events-none"
                      >
                        m{idx + 1} ({p.mass}kg)
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Draw Center of Mass */}
              {totalMass > 0 && (
                <g>
                  <circle cx={toSvgX(comX)} cy={toSvgY(comY)} r="7" fill="none" stroke="#ef4444" strokeWidth="2" />
                  <line x1={toSvgX(comX) - 12} y1={toSvgY(comY)} x2={toSvgX(comX) + 12} y2={toSvgY(comY)} stroke="#ef4444" strokeWidth="2.5" />
                  <line x1={toSvgX(comX)} y1={toSvgY(comY) - 12} x2={toSvgX(comX)} y2={toSvgY(comY) + 12} stroke="#ef4444" strokeWidth="2.5" />
                  <text
                    x={toSvgX(comX) + 12} y={toSvgY(comY) - 8}
                    className="fill-red-650 dark:fill-red-400 font-sans font-black pointer-events-none"
                    fontSize="10"
                  >
                    COM ({comX.toFixed(2)}, {comY.toFixed(2)})
                  </text>
                </g>
              )}
            </svg>
            <div className="absolute bottom-2.5 left-2.5 bg-white/95 dark:bg-slate-900/95 px-2 py-1 rounded border border-slate-200/50 dark:border-slate-800 text-[9px] text-slate-500 font-mono shadow-sm pointer-events-none">
              Drag particles to move | Middle-drag to pan
            </div>
          </div>
        </div>
      );
    } else if (subTab === 'rod') {
      const size = 300;
      const padding = 35;
      const scale = (size - padding * 2) / rodL;
      const rodWidth = rodL * scale;
      const comPos = comX * scale + padding;

      return (
        <svg viewBox="0 0 300 150" className="w-full max-w-[340px] bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
          {/* Axis */}
          <line x1={padding} y1="90" x2={size - padding} y2="90" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1={padding} y1="30" x2={padding} y2="110" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2,2" className="dark:stroke-slate-800" />

          {/* Draw Rod (with linear gradient representing density change) */}
          <defs>
            <linearGradient id="rodGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c7d2fe" />
              <stop offset="100%" stopColor="#3730a3" />
            </linearGradient>
          </defs>
          <rect x={padding} y="60" width={rodWidth} height="20" fill="url(#rodGrad)" stroke="#4338ca" strokeWidth="2" rx="2" />

          {/* Origin Text */}
          <text x={padding} y="115" fill="#64748b" fontSize="9" textAnchor="middle" fontWeight="bold">x = 0</text>
          <text x={padding + rodWidth} y="115" fill="#64748b" fontSize="9" textAnchor="middle" fontWeight="bold">x = {rodL}m</text>

          {/* Draw COM marker */}
          <line x1={comPos} y1="50" x2={comPos} y2="90" stroke="#ef4444" strokeWidth="2" />
          <polygon points={`${comPos},90 ${comPos-4},82 ${comPos+4},82`} fill="#ef4444" />
          <text x={comPos} y="44" fill="#dc2626" fontSize="10" fontWeight="black" textAnchor="middle">
            COM = {comX.toFixed(2)}m
          </text>
        </svg>
      );
    } else {
      // Composite plate
      const size = 300;
      const padding = 35;
      const scaleX = (size - padding * 2) / (rectW + triW);
      const scaleY = (size - padding * 2) / Math.max(rectH, triH);
      const compositeScale = Math.min(scaleX, scaleY);

      const rW = rectW * compositeScale;
      const rH = rectH * compositeScale;
      const tW = triW * compositeScale;
      const tH = triH * compositeScale;

      const rCX = padding + rW / 2;
      const rCY = size - padding - rH / 2;

      const tCX = padding + rW + tW / 3;
      const tCY = size - padding - tH / 3;

      const cCX = padding + comX * compositeScale;
      const cCY = size - padding - comY * compositeScale;

      return (
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[280px] bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
          {/* Rectangle */}
          <rect x={padding} y={size - padding - rH} width={rW} height={rH} fill="#e2e8f0" className="dark:fill-slate-800" stroke="#475569" strokeWidth="2" />
          {/* Triangle */}
          <polygon points={`${padding + rW},${size - padding} ${padding + rW + tW},${size - padding} ${padding + rW},${size - padding - tH}`} fill="#cbd5e1" className="dark:fill-slate-700" stroke="#475569" strokeWidth="2" />

          {/* Centroid markers */}
          <circle cx={rCX} cy={rCY} r="4.5" className="fill-indigo-600 stroke-white stroke-2" />
          <circle cx={tCX} cy={tCY} r="4.5" className="fill-indigo-600 stroke-white stroke-2" />

          {/* Composite COM */}
          <g>
            <line x1={cCX - 8} y1={cCY} x2={cCX + 8} y2={cCY} stroke="#ef4444" strokeWidth="2" />
            <line x1={cCX} y1={cCY - 8} x2={cCX} y2={cCY + 8} stroke="#ef4444" strokeWidth="2" />
            <circle cx={cCX} cy={cCY} r="5" fill="none" stroke="#ef4444" strokeWidth="1.5" />
            <text x={cCX + 8} y={cCY - 8} fill="#dc2626" fontSize="10" fontWeight="black">COM ({comX.toFixed(2)}, {comY.toFixed(2)})</text>
          </g>
        </svg>
      );
    }
  };

  // --- Final Answer UI ---
  const resultUI = (
    <div className="bg-green-50/50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-2xl p-6 shadow-sm space-y-4">
      <span className="text-[10px] font-bold tracking-wider text-green-600 dark:text-green-400 uppercase">
        Final Answer
      </span>
      <div className="space-y-2 font-mono text-sm">
        <div className="flex justify-between items-center py-1 border-b border-green-150 dark:border-green-900/40">
          <span className="text-slate-500 dark:text-slate-400">Total Mass M:</span>
          <span className="font-bold text-green-700 dark:text-green-400">
            <Latex formula={String.raw`M = ${totalMass.toFixed(2)} \text{ kg}`} />
          </span>
        </div>
        <div className="flex justify-between items-center py-1">
          <span className="text-slate-500 dark:text-slate-400">COM Location:</span>
          <span className="font-bold text-green-700 dark:text-green-400">
            <Latex formula={resultSummary} />
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Centre of Mass"
      theory={theoryUI}
      formulas={formulasUI}
      solution={
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Centre of Mass Resolution
          </h3>
          <div className="space-y-3">
            {steps.map((step, idx) => (
              <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl overflow-x-auto">
                <Latex formula={step} block={!step.includes(String.raw`\text{`)} />
              </div>
            ))}
          </div>
        </div>
      }
      diagram={drawDiagram()}
      result={resultUI}
      mistakes={mistakesUI}
      applications={applicationsUI}
      onReset={handleReset}
      onTryExample={handleTryExample}
      exportContent={exportContent}
    >
      <div className="space-y-4">
        {/* Sub tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-850 pb-2">
          <button
            onClick={() => setSubTab('particles')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${
              subTab === 'particles'
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-650 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Particle System
          </button>
          <button
            onClick={() => setSubTab('rod')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${
              subTab === 'rod'
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-650 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Continuous Rod
          </button>
          <button
            onClick={() => setSubTab('composite')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${
              subTab === 'composite'
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-650 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Composite Plate
          </button>
        </div>

        {subTab === 'particles' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                onClick={handleAddParticle}
                className="flex items-center gap-1 px-2.5 py-1 text-xs bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg transition-colors font-semibold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Particle
              </button>
              <div className="flex gap-1.5 text-xs">
                <button
                  onClick={handleUndo}
                  disabled={historyIndex === 0}
                  className="px-2 py-1 border border-slate-200 dark:border-slate-800 rounded hover:bg-slate-100 disabled:opacity-40"
                >
                  <Undo className="w-3 h-3" />
                </button>
                <button
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  className="px-2 py-1 border border-slate-200 dark:border-slate-800 rounded hover:bg-slate-100 disabled:opacity-40"
                >
                  <Redo className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {particles.map((p, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border text-xs ${
                    p.enabled ? 'bg-slate-50/55 dark:bg-slate-900 border-slate-200 dark:border-slate-850' : 'opacity-50 border-transparent bg-slate-100/50'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        onChange={() => {
                          const next = [...particles];
                          next[idx].enabled = !next[idx].enabled;
                          pushState(next);
                        }}
                        className="rounded text-indigo-600 focus:ring-indigo-500"
                      />
                      Mass Point #{idx + 1}
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDuplicateParticle(idx)}
                        title="Duplicate Particle"
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteParticle(idx)}
                        title="Delete Particle"
                        disabled={particles.length <= 1}
                        className="p-1 hover:bg-red-50 hover:text-red-650 dark:hover:bg-red-950/20 rounded text-slate-500 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {p.enabled && (
                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-0.5">m (kg)</span>
                        <input
                          type="number"
                          min="0.1"
                          step="1"
                          value={p.mass || ''}
                          onChange={(e) => {
                            const next = [...particles];
                            next[idx].mass = Math.max(0.1, parseFloat(e.target.value) || 0.1);
                            pushState(next);
                          }}
                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-center"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-0.5">X coord</span>
                        <input
                          type="number"
                          step="0.5"
                          value={p.x || 0}
                          onChange={(e) => {
                            const next = [...particles];
                            next[idx].x = parseFloat(e.target.value) || 0;
                            pushState(next);
                          }}
                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-center"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-0.5">Y coord</span>
                        <input
                          type="number"
                          step="0.5"
                          value={p.y || 0}
                          onChange={(e) => {
                            const next = [...particles];
                            next[idx].y = parseFloat(e.target.value) || 0;
                            pushState(next);
                          }}
                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-center"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-0.5">Z coord</span>
                        <input
                          type="number"
                          step="0.5"
                          value={p.z || 0}
                          onChange={(e) => {
                            const next = [...particles];
                            next[idx].z = parseFloat(e.target.value) || 0;
                            pushState(next);
                          }}
                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-center"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {subTab === 'rod' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Rod Length (L in meters)</label>
              <input
                type="number"
                min="0.1"
                step="0.5"
                value={rodL || ''}
                onChange={(e) => setRodL(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg focus:outline-none"
              />
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl space-y-3">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Linear Density Coefficients (λ = A + Bx)</span>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Constant A (kg/m)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={densityA || 0}
                    onChange={(e) => setDensityA(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Linear Gradient B (kg/m²)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={densityB || 0}
                    onChange={(e) => setDensityB(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {subTab === 'composite' && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl space-y-3">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Part 1: Rectangular Block</span>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500">Mass (kg)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={rectM || ''}
                    onChange={(e) => setRectM(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Width (m)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={rectW || ''}
                    onChange={(e) => setRectW(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Height (m)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={rectH || ''}
                    onChange={(e) => setRectH(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 rounded"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl space-y-3">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Part 2: Triangular Wedge (Attached Right)</span>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500">Mass (kg)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={triM || ''}
                    onChange={(e) => setTriM(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Base Width (m)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={triW || ''}
                    onChange={(e) => setTriW(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Height (m)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={triH || ''}
                    onChange={(e) => setTriH(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 rounded"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
