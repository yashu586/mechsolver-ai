import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { 
  Trash2, Copy, Undo, Redo, ZoomIn, ZoomOut, Maximize, 
  RotateCcw, Plus, Info
} from 'lucide-react';

export interface ForceObject {
  id: string;
  name: string;
  x: number; // m
  y: number; // m
  magnitude: number; // N
  angle: number; // degrees
}

export const Forces: React.FC = () => {
  // Initial pre-loaded forces
  const initialForces: ForceObject[] = [
    { id: 'f1', name: 'Force 1', x: 0, y: 0, magnitude: 120, angle: 45 },
    { id: 'f2', name: 'Force 2', x: 0, y: 0, magnitude: 80, angle: 135 },
    { id: 'f3', name: 'Force 3', x: 0, y: 0, magnitude: 100, angle: 300 }
  ];

  const [forces, setForces] = useState<ForceObject[]>(initialForces);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Undo/Redo History
  const [history, setHistory] = useState<ForceObject[][]>([initialForces]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // View state
  const [pan, setPan] = useState({ x: 300, y: 200 });
  const [zoom, setZoom] = useState(1.8);
  const [pulseActive, setPulseActive] = useState(false);
  const baseScale = 15; // 1 unit = 15px

  // Toolbar toggles
  const [snapEnabled, setSnapEnabled] = useState(true);
  const snapVal = 1; // snap to 1m
  const [showLabels, setShowLabels] = useState(true);
  const [showComponents, setShowComponents] = useState(true);
  const [toolMode, setToolMode] = useState<'select' | 'pan'>('select');
  const [displayMode, setDisplayMode] = useState<'concurrent' | 'polygon'>('concurrent');

  // Dragging states
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggedForceId, setDraggedForceId] = useState<string | null>(null);
  const [dragMode, setDragMode] = useState<'position' | 'rotate' | null>(null);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [dragStartForceState, setDragStartForceState] = useState<ForceObject | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // History management
  const pushState = (newForces: ForceObject[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, newForces]);
    setHistoryIndex(updatedHistory.length);
    setForces(newForces);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setForces(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setForces(history[historyIndex + 1]);
    }
  };

  // Keyboard delete support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        const next = forces.filter(f => f.id !== selectedId);
        pushState(next);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [forces, selectedId, historyIndex, history]);

  // Pulse effect trigger when resultant forces change
  useEffect(() => {
    setPulseActive(true);
    const timer = setTimeout(() => setPulseActive(false), 800);
    return () => clearTimeout(timer);
  }, [forces]);

  // Mouse wheel zoom
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      
      setZoom((z) => {
        const newZoom = Math.min(10, Math.max(0.5, z * zoomFactor));
        const scaleBefore = z * baseScale;
        const scaleAfter = newZoom * baseScale;
        const wX = (mouseX - pan.x) / scaleBefore;
        const wY = (pan.y - mouseY) / scaleBefore;
        
        setPan({
          x: mouseX - wX * scaleAfter,
          y: mouseY + wY * scaleAfter
        });
        return newZoom;
      });
    };
    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, [pan, baseScale]);

  const handleResetView = () => {
    setPan({ x: 300, y: 200 });
    setZoom(1.8);
  };

  const handleFitAll = () => {
    if (forces.length === 0) {
      handleResetView();
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    forces.forEach(f => {
      if (f.x < minX) minX = f.x;
      if (f.x > maxX) maxX = f.x;
      if (f.y < minY) minY = f.y;
      if (f.y > maxY) maxY = f.y;
    });
    // Add margin for vectors
    minX -= 5; maxX += 5; minY -= 5; maxY += 5;
    const W = maxX - minX;
    const H = maxY - minY;
    const scale = Math.min(500 / W, 300 / H);
    const newZoom = Math.min(10, Math.max(0.5, scale / baseScale));
    const activeScale = newZoom * baseScale;
    setPan({
      x: 300 - ((minX + maxX) / 2) * activeScale,
      y: 200 + ((minY + maxY) / 2) * activeScale
    });
    setZoom(newZoom);
  };

  const handleAddForce = () => {
    const scale = zoom * baseScale;
    const worldX = (300 - pan.x) / scale;
    const worldY = (pan.y - 200) / scale;
    const snappedX = snapEnabled ? Math.round(worldX / snapVal) * snapVal : parseFloat(worldX.toFixed(1));
    const snappedY = snapEnabled ? Math.round(worldY / snapVal) * snapVal : parseFloat(worldY.toFixed(1));

    const newId = `f-${Math.random().toString(36).substring(2, 6)}`;
    const newForce: ForceObject = {
      id: newId,
      name: `Force ${forces.length + 1}`,
      x: snappedX,
      y: snappedY,
      magnitude: 100,
      angle: 45
    };
    pushState([...forces, newForce]);
    setSelectedId(newId);
  };

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (e.button === 1 || e.button === 2 || toolMode === 'pan') {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
    } else if (e.button === 0) {
      setSelectedId(null);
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

    if (draggedForceId && dragStartForceState) {
      const activeScale = zoom * baseScale;
      const mouseWorldX = (clientX - pan.x) / activeScale;
      const mouseWorldY = (pan.y - clientY) / activeScale;

      const updated = forces.map(f => {
        if (f.id === draggedForceId) {
          if (dragMode === 'position') {
            const dx = mouseWorldX - dragStartPos.x;
            const dy = mouseWorldY - dragStartPos.y;
            let nx = dragStartForceState.x + dx;
            let ny = dragStartForceState.y + dy;
            if (snapEnabled) {
              nx = Math.round(nx / snapVal) * snapVal;
              ny = Math.round(ny / snapVal) * snapVal;
            } else {
              nx = parseFloat(nx.toFixed(1));
              ny = parseFloat(ny.toFixed(1));
            }
            return { ...f, x: nx, y: ny };
          } else if (dragMode === 'rotate') {
            const dx = mouseWorldX - f.x;
            const dy = mouseWorldY - f.y;
            let angleRad = Math.atan2(dy, dx);
            let angleDeg = (angleRad * 180) / Math.PI;
            if (angleDeg < 0) angleDeg += 360;
            // Snap to 15 deg increments if snap enabled
            if (snapEnabled) {
              angleDeg = Math.round(angleDeg / 15) * 15;
            } else {
              angleDeg = Math.round(angleDeg);
            }
            if (angleDeg >= 360) angleDeg -= 360;
            return { ...f, angle: angleDeg };
          }
        }
        return f;
      });
      setForces(updated);
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (draggedForceId) {
      setDraggedForceId(null);
      setDragMode(null);
      setDragStartForceState(null);
      pushState(forces);
    }
  };

  const startDrag = (e: React.MouseEvent, id: string, mode: 'position' | 'rotate') => {
    e.stopPropagation();
    setSelectedId(id);
    setDraggedForceId(id);
    setDragMode(mode);
    
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const activeScale = zoom * baseScale;
    const mouseWorldX = (clientX - pan.x) / activeScale;
    const mouseWorldY = (pan.y - clientY) / activeScale;

    setDragStartPos({ x: mouseWorldX, y: mouseWorldY });
    const targetForce = forces.find(f => f.id === id);
    if (targetForce) {
      setDragStartForceState({ ...targetForce });
    }
  };

  const updateSelectedForce = (fields: Partial<ForceObject>) => {
    if (!selectedId) return;
    const updated = forces.map(f => {
      if (f.id === selectedId) {
        let merged = { ...f, ...fields };
        if (merged.magnitude < 0.1) merged.magnitude = 0.1;
        if (merged.angle < 0) merged.angle = 0;
        if (merged.angle > 360) merged.angle = 360;
        return merged;
      }
      return f;
    });
    pushState(updated);
  };

  const handleDuplicate = () => {
    if (!selectedId) return;
    const target = forces.find(f => f.id === selectedId);
    if (!target) return;
    const copy: ForceObject = {
      ...target,
      id: `f-${Math.random().toString(36).substring(2, 6)}`,
      name: `${target.name} (Copy)`,
      x: target.x + 2,
      y: target.y + 2
    };
    pushState([...forces, copy]);
    setSelectedId(copy.id);
  };

  const handleDelete = () => {
    if (!selectedId) return;
    const next = forces.filter(f => f.id !== selectedId);
    pushState(next);
    setSelectedId(null);
  };

  const handleReset = () => {
    pushState(initialForces);
    setSelectedId(null);
    handleResetView();
  };

  const handleTryExample = () => {
    const example = [
      { id: 'f1', name: 'F1', x: 0, y: 0, magnitude: 150, angle: 30 },
      { id: 'f2', name: 'F2', x: 0, y: 0, magnitude: 100, angle: 120 },
      { id: 'f3', name: 'F3', x: 0, y: 0, magnitude: 200, angle: 250 }
    ];
    pushState(example);
    setSelectedId(null);
    handleFitAll();
  };

  // Math Calculations
  const resolvedForces = useMemo(() => {
    return forces.map(f => {
      const rad = (f.angle * Math.PI) / 180;
      const fx = f.magnitude * Math.cos(rad);
      const fy = f.magnitude * Math.sin(rad);
      return {
        ...f,
        fx,
        fy
      };
    });
  }, [forces]);

  const summation = useMemo(() => {
    const rx = resolvedForces.reduce((sum, f) => sum + f.fx, 0);
    const ry = resolvedForces.reduce((sum, f) => sum + f.fy, 0);
    const R = Math.sqrt(rx * rx + ry * ry);
    
    // Centroid of application points to draw resultant
    let avgX = 0;
    let avgY = 0;
    if (forces.length > 0) {
      avgX = forces.reduce((sum, f) => sum + f.x, 0) / forces.length;
      avgY = forces.reduce((sum, f) => sum + f.y, 0) / forces.length;
    }

    let theta = 0;
    if (R > 0.05) {
      theta = (Math.atan2(ry, rx) * 180) / Math.PI;
      if (theta < 0) theta += 360;
    }
    
    return {
      rx,
      ry,
      R,
      theta,
      avgX,
      avgY,
      isEquilibrium: R < 0.2
    };
  }, [resolvedForces, forces]);

  const activeScale = zoom * baseScale;

  const getScreenCoords = (wx: number, wy: number) => {
    return {
      x: pan.x + wx * activeScale,
      y: pan.y - wy * activeScale
    };
  };

  const polygonChain = useMemo(() => {
    const chain: any[] = [];
    let cx = 0;
    let cy = 0;
    resolvedForces.forEach(f => {
      const rad = (f.angle * Math.PI) / 180;
      const glink = f.magnitude / 10; // 10 N = 1 grid unit
      const dx = glink * Math.cos(rad);
      const dy = glink * Math.sin(rad);
      const nx = cx + dx;
      const ny = cy + dy;
      chain.push({
        id: f.id,
        name: f.name,
        magnitude: f.magnitude,
        angle: f.angle,
        sx: cx,
        sy: cy,
        ex: nx,
        ey: ny
      });
      cx = nx;
      cy = ny;
    });
    return { chain, endX: cx, endY: cy };
  }, [resolvedForces]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - FORCES RESOLUTION & RESULTANT REPORT\n`;
    text += `====================================================\n\n`;
    text += `INPUT FORCES:\n`;
    resolvedForces.forEach(f => {
      text += `- ${f.name}: Mag = ${f.magnitude} N, Angle = ${f.angle}°, Fx = ${f.fx.toFixed(2)} N, Fy = ${f.fy.toFixed(2)} N\n`;
    });
    text += `\nEQUILIBRIUM SUMMATIONS:\n`;
    text += `- Sum of X components (ΣFx) = ${summation.rx.toFixed(2)} N\n`;
    text += `- Sum of Y components (ΣFy) = ${summation.ry.toFixed(2)} N\n`;
    text += `\nRESULTANT VECTOR (R):\n`;
    text += `- Magnitude (R) = sqrt((ΣFx)^2 + (ΣFy)^2) = ${summation.R.toFixed(2)} N\n`;
    text += `- Direction (θ_R) = atan2(ΣFy, ΣFx) = ${summation.theta.toFixed(1)}°\n`;
    text += `\nEQUILIBRANT VECTOR (E = -R):\n`;
    text += `- Magnitude (E) = ${summation.R.toFixed(2)} N\n`;
    text += `- Direction (θ_E) = ${((summation.theta + 180) % 360).toFixed(1)}°\n`;
    text += `- Ex = ${(-summation.rx).toFixed(2)} N, Ey = ${(-summation.ry).toFixed(2)} N\n`;
    text += `\nStatus: ${summation.isEquilibrium ? 'SYSTEM IS IN STATIC EQUILIBRIUM' : 'SYSTEM IS NOT IN EQUILIBRIUM'}\n`;
    return text;
  }, [resolvedForces, summation]);

  // Grid background renderer
  const gridLines = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const labels: React.ReactNode[] = [];
    const scale = zoom * baseScale;
    const spacing = 5;

    const minX = Math.floor((0 - pan.x) / scale);
    const maxX = Math.ceil((600 - pan.x) / scale);
    const minY = Math.floor((pan.y - 400) / scale);
    const maxY = Math.ceil((pan.y - 0) / scale);

    const startX = Math.floor(minX / spacing) * spacing;
    const endX = Math.ceil(maxX / spacing) * spacing;

    for (let wx = startX; wx <= endX; wx += spacing) {
      const sx = pan.x + wx * scale;
      const isAxis = wx === 0;
      lines.push(
        <line
          key={`x-${wx}`}
          x1={sx} y1={0} x2={sx} y2={400}
          stroke={isAxis ? '#6366f1' : 'var(--color-slate-200, #e2e8f0)'}
          strokeWidth={isAxis ? 2 : 0.5}
          className={isAxis ? 'dark:stroke-indigo-500' : 'stroke-slate-200 dark:stroke-slate-800'}
          style={{ opacity: isAxis ? 0.9 : 0.4 }}
        />
      );
      if (wx % 10 === 0 && !isAxis) {
        labels.push(
          <text
            key={`lbl-x-${wx}`}
            x={sx} y={pan.y + 14}
            fontSize="9"
            className="fill-slate-400 font-sans select-none"
            textAnchor="middle"
          >
            {wx}
          </text>
        );
      }
    }

    const startY = Math.floor(minY / spacing) * spacing;
    const endY = Math.ceil(maxY / spacing) * spacing;

    for (let wy = startY; wy <= endY; wy += spacing) {
      const sy = pan.y - wy * scale;
      const isAxis = wy === 0;
      lines.push(
        <line
          key={`y-${wy}`}
          x1={0} y1={sy} x2={600} y2={sy}
          stroke={isAxis ? '#6366f1' : 'var(--color-slate-200, #e2e8f0)'}
          strokeWidth={isAxis ? 2 : 0.5}
          className={isAxis ? 'dark:stroke-indigo-500' : 'stroke-slate-200 dark:stroke-slate-800'}
          style={{ opacity: isAxis ? 0.9 : 0.4 }}
        />
      );
      if (wy % 10 === 0 && !isAxis) {
        labels.push(
          <text
            key={`lbl-y-${wy}`}
            x={pan.x - 10} y={sy + 3}
            fontSize="9"
            className="fill-slate-400 font-sans select-none"
            textAnchor="end"
          >
            {wy}
          </text>
        );
      }
    }

    return { lines, labels };
  }, [pan, zoom]);

  // Diagram rendering code
  const diagramUI = (
    <div className="w-full space-y-4">
      {/* Canvas Control Header */}
      <div className="flex flex-wrap items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-xl text-xs gap-2 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg">
            <button
              onClick={() => setToolMode('select')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                toolMode === 'select'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Select/Drag
            </button>
            <button
              onClick={() => setToolMode('pan')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                toolMode === 'pan'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Pan
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg">
            <button
              onClick={() => setDisplayMode('concurrent')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                displayMode === 'concurrent'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Concurrent View
            </button>
            <button
              onClick={() => setDisplayMode('polygon')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                displayMode === 'polygon'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Force Polygon (Head-to-Tail)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-500 dark:text-slate-400 font-medium">
            <input 
              type="checkbox"
              checked={snapEnabled}
              onChange={(e) => setSnapEnabled(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
            />
            <span>Snap Grid</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-500 dark:text-slate-400 font-medium">
            <input 
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
            />
            <span>Labels</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-500 dark:text-slate-400 font-medium">
            <input 
              type="checkbox"
              checked={showComponents}
              onChange={(e) => setShowComponents(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
            />
            <span>Components</span>
          </label>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-1">
            <button onClick={() => setZoom(z => Math.min(10, z * 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Zoom In"><ZoomIn className="w-4 h-4" /></button>
            <button onClick={() => setZoom(z => Math.max(0.5, z / 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Zoom Out"><ZoomOut className="w-4 h-4" /></button>
            <button onClick={handleFitAll} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Fit Content"><Maximize className="w-4 h-4" /></button>
            <button onClick={handleResetView} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Reset View"><RotateCcw className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox="0 0 600 400"
          className="w-full h-[400px] bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner overflow-hidden select-none focus:outline-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Arrowhead definitions */}
          <defs>
            <marker id="arrow-force" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366f1" />
            </marker>
            <marker id="arrow-component" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8" />
            </marker>
            <marker id="arrow-resultant" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
            </marker>
          </defs>

          {/* Grid lines */}
          {gridLines.lines}
          {gridLines.labels}

          {/* Draw origin indicator if in view */}
          <circle cx={pan.x} cy={pan.y} r="4" className="fill-indigo-600 dark:fill-indigo-400 stroke-white stroke-2" />

          {displayMode === 'concurrent' ? (
            <>
              {/* Draw Force Vectors */}
              {resolvedForces.map((f) => {
                const sx = pan.x + f.x * activeScale;
                const sy = pan.y - f.y * activeScale;

                const rad = (f.angle * Math.PI) / 180;
                // Visual length scales with magnitude (e.g. 50px base for 100N)
                const visualLen = Math.max(30, Math.min(120, f.magnitude * 0.5));
                const ex = sx + visualLen * Math.cos(rad);
                const ey = sy - visualLen * Math.sin(rad);

                const isSelected = f.id === selectedId;

                return (
                  <g key={f.id} className="group">
                    {/* Components */}
                    {showComponents && (
                      <>
                        <line
                          x1={sx} y1={sy} x2={ex} y2={sy}
                          stroke="#818cf8" strokeWidth="1.5" strokeDasharray="3,3"
                          markerEnd="url(#arrow-component)"
                          opacity="0.6"
                        />
                        <line
                          x1={ex} y1={sy} x2={ex} y2={ey}
                          stroke="#818cf8" strokeWidth="1.5" strokeDasharray="3,3"
                          opacity="0.6"
                        />
                      </>
                    )}

                    {/* Vector line */}
                    <line
                      x1={sx} y1={sy} x2={ex} y2={ey}
                      stroke={isSelected ? '#4f46e5' : '#6366f1'}
                      strokeWidth={isSelected ? 4 : 2.5}
                      markerEnd="url(#arrow-force)"
                      className="cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); setSelectedId(f.id); }}
                    />

                    {/* Force Name label */}
                    {showLabels && (
                      <text
                        x={(sx + ex) / 2}
                        y={(sy + ey) / 2 - 10}
                        fontSize="10"
                        fontWeight="bold"
                        textAnchor="middle"
                        className="fill-slate-700 dark:fill-slate-300 font-sans pointer-events-none drop-shadow-sm"
                      >
                        {f.name} ({f.magnitude} N, {f.angle}°)
                      </text>
                    )}

                    {/* Draggable Point of Application (Origin) */}
                    <circle
                      cx={sx} cy={sy} r="6"
                      className={`cursor-move stroke-white stroke-2 ${
                        isSelected ? 'fill-amber-500' : 'fill-blue-500 group-hover:fill-blue-600'
                      }`}
                      onMouseDown={(e) => startDrag(e, f.id, 'position')}
                    />

                    {/* Draggable Rotation handle at a fixed visual radius */}
                    {isSelected && (
                      <g>
                        {/* Dashed circular guide for rotation */}
                        <circle
                          cx={sx} cy={sy} r={visualLen}
                          fill="none" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2,4"
                          className="dark:stroke-slate-800"
                        />
                        <circle
                          cx={ex} cy={ey} r="5"
                          className="fill-emerald-500 cursor-alias stroke-white stroke-2 hover:fill-emerald-600"
                          onMouseDown={(e) => startDrag(e, f.id, 'rotate')}
                        />
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Render Resultant Vector */}
              {!summation.isEquilibrium && (
                <g>
                  {/* Draw starting from the mean position of force centroids */}
                  {(() => {
                    const rx = summation.rx;
                    const ry = summation.ry;
                    const sx = pan.x + summation.avgX * activeScale;
                    const sy = pan.y - summation.avgY * activeScale;

                    const rad = Math.atan2(ry, rx);
                    const visualLen = Math.max(35, Math.min(130, summation.R * 0.5));
                    const ex = sx + visualLen * Math.cos(rad);
                    const ey = sy - visualLen * Math.sin(rad);

                    return (
                      <g className={pulseActive ? 'animate-pulse transition-all duration-300 scale-105' : 'transition-all duration-300'}>
                        {/* Thick Resultant Arrow */}
                        <line
                          x1={sx} y1={sy} x2={ex} y2={ey}
                          stroke="#ef4444" strokeWidth="4"
                          markerEnd="url(#arrow-resultant)"
                          opacity="0.85"
                        />
                        <text
                          x={ex + 10 * Math.cos(rad)}
                          y={ey - 10 * Math.sin(rad) + 4}
                          fontSize="11"
                          fontWeight="bold"
                          className="fill-red-600 dark:fill-red-400 font-sans"
                          textAnchor={Math.cos(rad) >= 0 ? 'start' : 'end'}
                        >
                          R = {summation.R.toFixed(1)} N @ {summation.theta.toFixed(0)}°
                        </text>
                      </g>
                    );
                  })()}
                </g>
              )}
            </>
          ) : (
            <g>
              {/* Force Polygon (Head-to-Tail) Mode */}
              {polygonChain.chain.map((seg) => {
                const s = getScreenCoords(seg.sx, seg.sy);
                const e = getScreenCoords(seg.ex, seg.ey);
                return (
                  <g key={seg.id}>
                    <line
                      x1={s.x} y1={s.y} x2={e.x} y2={e.y}
                      stroke="#6366f1" strokeWidth="2.5"
                      markerEnd="url(#arrow-force)"
                    />
                    <text
                      x={(s.x + e.x) / 2} y={(s.y + e.y) / 2 - 6}
                      fontSize="9.5" fontWeight="bold"
                      className="fill-slate-700 dark:fill-slate-350"
                      textAnchor="middle"
                    >
                      {seg.name} ({seg.magnitude} N)
                    </text>
                  </g>
                );
              })}

              {/* Draw Resultant from (0,0) to final point in chain */}
              {Math.abs(summation.R) > 0.05 && (
                <g>
                  {(() => {
                    const s = getScreenCoords(0, 0);
                    const e = getScreenCoords(polygonChain.endX, polygonChain.endY);
                    const rx = summation.rx;
                    const ry = summation.ry;
                    const rad = Math.atan2(ry, rx);
                    return (
                      <g className={pulseActive ? 'animate-pulse transition-all duration-300' : 'transition-all duration-300'}>
                        {/* Resultant vector */}
                        <line
                          x1={s.x} y1={s.y} x2={e.x} y2={e.y}
                          stroke="#ef4444" strokeWidth="3.5"
                          markerEnd="url(#arrow-resultant)"
                        />
                        <text
                          x={e.x + 10 * Math.cos(rad)}
                          y={e.y - 10 * Math.sin(rad) + 4}
                          fontSize="10.5"
                          fontWeight="black"
                          className="fill-rose-600 dark:fill-rose-400 font-sans"
                          textAnchor={Math.cos(rad) >= 0 ? 'start' : 'end'}
                        >
                          R = {summation.R.toFixed(1)} N
                        </text>

                        {/* Equilibrant vector (opposite direction) */}
                        <line
                          x1={e.x} y1={e.y} x2={s.x} y2={s.y}
                          stroke="#10b981" strokeWidth="2.5" strokeDasharray="3,3"
                          markerEnd="url(#arrow-component)"
                        />
                        <text
                          x={(s.x + e.x) / 2} y={(s.y + e.y) / 2 + 14}
                          fontSize="10.5"
                          fontWeight="black"
                          className="fill-emerald-600 dark:fill-emerald-400 font-sans"
                          textAnchor="middle"
                        >
                          Equilibrant E = {summation.R.toFixed(1)} N @ {((summation.theta + 180) % 360).toFixed(0)}°
                        </text>
                      </g>
                    );
                  })()}
                </g>
              )}
            </g>
          )}
        </svg>

        {/* Canvas instruction label */}
        <div className="absolute bottom-3 left-3 bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800 text-[10px] text-slate-500 font-mono shadow-sm pointer-events-none">
          Drag <span className="text-blue-500 font-bold">Blue dot</span> to move | Drag <span className="text-emerald-500 font-bold">Green dot</span> to rotate
        </div>
      </div>
    </div>
  );

  // Result UI summary card
  const resultUI = (
    <div className="space-y-4">
      {/* Equilibrium Status Badge */}
      <div className={`p-4 rounded-xl border text-center ${
        summation.isEquilibrium
          ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-400'
          : 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-400'
      }`}>
        <span className="block text-xs font-bold uppercase tracking-wider">Equilibrium Status</span>
        <span className="text-xl font-black block mt-1">
          {summation.isEquilibrium ? '✓ SYSTEM IN EQUILIBRIUM' : '⚠ NET RESULTANT EXISTS'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
          <span className="block text-xs font-semibold text-slate-400 font-sans">Resultant magnitude (<Latex formula="R" />)</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
            {summation.R.toFixed(1)} <span className="text-xs font-normal text-slate-400">N</span>
          </span>
        </div>
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
          <span className="block text-xs font-semibold text-slate-400 font-sans">Resultant Angle (<Latex formula="\theta_R" />)</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
            {summation.theta.toFixed(1)}°
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs bg-slate-100 dark:bg-slate-900 p-3 rounded-xl font-mono text-slate-550">
        <div>ΣFx = {summation.rx.toFixed(1)} N</div>
        <div>ΣFy = {summation.ry.toFixed(1)} N</div>
      </div>
    </div>
  );

  // Math solution tab
  const solutionUI = (
    <div className="space-y-4">
      {/* Forces component calculations table */}
      <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/20">
              <th className="py-2.5 px-3">Force</th>
              <th className="py-2.5 px-3">Magnitude (F)</th>
              <th className="py-2.5 px-3">Angle (θ)</th>
              <th className="py-2.5 px-3">Fx = F cos(θ)</th>
              <th className="py-2.5 px-3">Fy = F sin(θ)</th>
            </tr>
          </thead>
          <tbody>
            {resolvedForces.map((f) => (
              <tr 
                key={f.id}
                onClick={() => setSelectedId(f.id)}
                className={`border-b border-slate-100 dark:border-slate-850/50 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 cursor-pointer ${
                  selectedId === f.id ? 'bg-indigo-50/20 dark:bg-indigo-950/10 font-medium' : ''
                }`}
              >
                <td className="py-2.5 px-3 font-semibold text-slate-700 dark:text-slate-300">{f.name}</td>
                <td className="py-2.5 px-3 font-mono">{f.magnitude.toFixed(1)} N</td>
                <td className="py-2.5 px-3 font-mono">{f.angle.toFixed(0)}°</td>
                <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">{f.fx.toFixed(1)} N</td>
                <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">{f.fy.toFixed(1)} N</td>
              </tr>
            ))}
            {/* Summation Row */}
            <tr className="bg-slate-50 dark:bg-slate-900/50 font-bold border-t-2 border-slate-200 dark:border-slate-800">
              <td colSpan={3} className="py-2.5 px-3 text-slate-500 uppercase tracking-wider text-[10px]">Net Resultants Sums (<Latex formula={String.raw`\Sigma`} />)</td>
              <td className="py-2.5 px-3 font-mono text-indigo-600 dark:text-indigo-400">{summation.rx.toFixed(1)} N</td>
              <td className="py-2.5 px-3 font-mono text-indigo-600 dark:text-indigo-400">{summation.ry.toFixed(1)} N</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* LaTeX equations detail */}
      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-3.5 text-xs">
        <span className="block font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px]">Analytical Solution Breakdown</span>
        
        <div>
          <span className="block text-slate-500 mb-1">1. Sum of components along horizontal (X) and vertical (Y) axes:</span>
          <Latex formula={String.raw`R_x = \Sigma F_{ix} = ${summation.rx.toFixed(2)} \text{ N}`} block />
          <Latex formula={String.raw`R_y = \Sigma F_{iy} = ${summation.ry.toFixed(2)} \text{ N}`} block />
        </div>

        <div>
          <span className="block text-slate-500 mb-1">2. Resultant Vector magnitude (<Latex formula="R = \sqrt{R_x^2 + R_y^2}" />):</span>
          <Latex formula={String.raw`R = \sqrt{(${summation.rx.toFixed(2)})^2 + (${summation.ry.toFixed(2)})^2} = ${summation.R.toFixed(2)} \text{ N}`} block />
        </div>

        <div>
          <span className="block text-slate-500 mb-1">3. Direction Angle relative to positive X-axis (<Latex formula="\theta_R = \text{atan2}(R_y, R_x)" />):</span>
          <Latex formula={String.raw`\theta_R = \text{atan2}(${summation.ry.toFixed(2)}, ${summation.rx.toFixed(2)}) = ${summation.theta.toFixed(1)}^\circ`} block />
        </div>
      </div>
    </div>
  );

  const theoryUI = (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>
        A <strong>Force</strong> represents a vector quantity that has both magnitude and direction. Concurrent forces intersect at a single common point of application, allowing them to be combined into a single <strong>Resultant Force Vector</strong>.
      </p>
      <p>
        <strong>Vector Decomposition:</strong> Any force vector F at an angle &theta; can be resolved into orthogonal components:
      </p>
      <Latex formula={String.raw`F_x = F \cdot \cos\theta \quad \text{and} \quad F_y = F \cdot \sin\theta`} block />
      <p>
        <strong>Equilibrium Condition:</strong> A particle is in static equilibrium if the vector sum of all forces acting upon it is zero:
      </p>
      <Latex formula={String.raw`\Sigma \vec{F} = \vec{R} = 0 \implies \Sigma F_x = 0 \quad \text{and} \quad \Sigma F_y = 0`} block />
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">Component Resolution:</span>
        <Latex formula={String.raw`F_x = F\cos\theta`} />
        <br />
        <Latex formula={String.raw`F_y = F\sin\theta`} />
      </div>
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">Resultant Force:</span>
        <Latex formula={String.raw`R_x = \sum F_{ix}, \quad R_y = \sum F_{iy}`} />
        <br />
        <Latex formula={String.raw`R = \sqrt{R_x^2 + R_y^2}`} />
        <br />
        <Latex formula={String.raw`\theta_R = \text{atan2}(R_y, R_x)`} />
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Forces"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={diagramUI}
      solution={solutionUI}
      result={resultUI}
      onReset={handleReset}
      exportContent={exportContent}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.forces?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.forces?.map((app) => (
            <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{app.description}</p>
            </div>
          ))}
        </div>
      }
      onTryExample={handleTryExample}
    >
      {/* Sidebar Controls Panel */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">Force Vectors List</h3>
          <button
            onClick={handleAddForce}
            className="flex items-center gap-1 px-2.5 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-sm font-semibold animate-pulse"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Force
          </button>
        </div>

        {/* History Action Buttons */}
        <div className="flex gap-2 text-xs">
          <button
            onClick={handleUndo}
            disabled={historyIndex === 0}
            className="flex-1 py-1 px-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-40 disabled:pointer-events-none font-semibold transition-colors flex items-center justify-center gap-1 text-slate-600 dark:text-slate-400"
          >
            <Undo className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className="flex-1 py-1 px-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-40 disabled:pointer-events-none font-semibold transition-colors flex items-center justify-center gap-1 text-slate-600 dark:text-slate-400"
          >
            <Redo className="w-3.5 h-3.5" />
            Redo
          </button>
          <button
            onClick={handleReset}
            className="py-1 px-2.5 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 font-semibold transition-colors flex items-center justify-center text-slate-600 dark:text-slate-400"
            title="Reset Workspace"
          >
            Reset
          </button>
        </div>

        {/* Scrollable list of forces */}
        <div className="space-y-2 max-h-[170px] overflow-y-auto pr-1">
          {forces.map((force) => {
            const isSelected = selectedId === force.id;
            return (
              <div
                key={force.id}
                onClick={() => setSelectedId(force.id)}
                className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{force.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedId(force.id); handleDuplicate(); }}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-600"
                      title="Duplicate"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedId(force.id); handleDelete(); }}
                      className="p-1 hover:bg-red-50 dark:hover:bg-red-950/40 rounded text-slate-400 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 font-mono">
                  <div>Mag: {force.magnitude} N</div>
                  <div>Angle: {force.angle}°</div>
                  <div>Pos: ({force.x.toFixed(1)}, {force.y.toFixed(1)}) m</div>
                </div>
              </div>
            );
          })}

          {forces.length === 0 && (
            <div className="text-center text-xs text-slate-400 py-6">
              No vectors. Click "Add Force" to add one!
            </div>
          )}
        </div>

        {/* Selected force properties panel */}
        {selectedId ? (
          (() => {
            const force = forces.find(f => f.id === selectedId);
            if (!force) return null;
            return (
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-3 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">
                  Edit Selected Properties
                </span>
                
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Label Name</label>
                    <input 
                      type="text" 
                      value={force.name} 
                      onChange={(e) => updateSelectedForce({ name: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Magnitude (N)</label>
                      <input 
                        type="number" 
                        min="1" 
                        step="5"
                        value={force.magnitude} 
                        onChange={(e) => updateSelectedForce({ magnitude: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Angle (θ°)</label>
                      <input 
                        type="number" 
                        min="0" 
                        max="360"
                        step="5"
                        value={force.angle} 
                        onChange={(e) => updateSelectedForce({ angle: Math.max(0, Math.min(360, parseFloat(e.target.value) || 0)) })}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Pos X (m)</label>
                      <input 
                        type="number" 
                        step="0.5"
                        value={force.x} 
                        onChange={(e) => updateSelectedForce({ x: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Pos Y (m)</label>
                      <input 
                        type="number" 
                        step="0.5"
                        value={force.y} 
                        onChange={(e) => updateSelectedForce({ y: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          <div className="p-3 bg-slate-100/50 dark:bg-slate-950/50 rounded-xl border border-slate-200/40 dark:border-slate-900/50 text-[11px] text-slate-400 text-center flex flex-col items-center justify-center gap-1.5 min-h-[120px]">
            <Info className="w-5 h-5 text-slate-300 dark:text-slate-700" />
            <div>
              <span className="font-semibold block text-slate-500">No Vector Selected</span>
              <span>Click on any force vector on the canvas or listed above to edit its coordinates, magnitude, or rotate it.</span>
            </div>
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
