import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { 
  Trash2, Copy, Undo, Redo, ZoomIn, ZoomOut, 
  RotateCcw, HelpCircle
} from 'lucide-react';

export interface BeamLoad {
  id: string;
  type: 'point' | 'couple' | 'udl' | 'uvl';
  name: string;
  magnitude: number; // N or N/m
  magnitude2?: number; // N/m (w2 for UVL)
  x1: number; // start m
  x2?: number; // end m (for UDL/UVL)
  angle?: number; // degrees (270 = down, 90 = up, 0 = right, 180 = left)
  direction?: 'cw' | 'ccw'; // for couple
}

export type SupportConfig = 'simply-supported' | 'cantilever';

export const Equilibrium: React.FC = () => {
  const [supportType, setSupportType] = useState<SupportConfig>('simply-supported');
  const [beamL, setBeamL] = useState(10); // meters
  
  // Coordinates for supports
  const [pinX, setPinX] = useState(1); // Pin support pos (A)
  const [rollerX, setRollerX] = useState(9); // Roller support pos (B)
  const [fixedX, setFixedX] = useState(0); // Cantilever fixed support pos (A)

  const initialLoads: BeamLoad[] = [
    { id: 'l1', type: 'point', name: 'Point Load 1', magnitude: 120, x1: 4, angle: 270 },
    { id: 'l2', type: 'udl', name: 'UDL 1', magnitude: 20, x1: 5, x2: 8 }
  ];

  const [loads, setLoads] = useState<BeamLoad[]>(initialLoads);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Undo/Redo stack
  const [history, setHistory] = useState<Array<{ supportType: SupportConfig; beamL: number; pinX: number; rollerX: number; fixedX: number; loads: BeamLoad[] }>>([
    { supportType: 'simply-supported', beamL: 10, pinX: 1, rollerX: 9, fixedX: 0, loads: initialLoads }
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Canvas zoom/pan
  const [pan, setPan] = useState({ x: 100, y: 220 });
  const [zoom, setZoom] = useState(2.8);
  const baseScale = 15; // 1 unit = 15px

  // Display toggles
  const [snapEnabled, setSnapEnabled] = useState(true);
  const snapVal = 0.5; // snap to 0.5m
  const [fbdMode, setFbdMode] = useState(false);
  const showLabels = true;

  // Dragging states
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  const [dragTarget, setDragTarget] = useState<{ id: string; type: 'pin' | 'roller' | 'fixed' | 'load' | 'load-udl-end' } | null>(null);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  
  const [dragStartVal, setDragStartVal] = useState<number | null>(null);
  const [dragStartLoadState, setDragStartLoadState] = useState<BeamLoad | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // History pushes
  const pushState = (st: SupportConfig, bl: number, px: number, rx: number, fx: number, newLoads: BeamLoad[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, { supportType: st, beamL: bl, pinX: px, rollerX: rx, fixedX: fx, loads: newLoads }]);
    setHistoryIndex(updatedHistory.length);
    setSupportType(st);
    setBeamL(bl);
    setPinX(px);
    setRollerX(rx);
    setFixedX(fx);
    setLoads(newLoads);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setSupportType(prev.supportType);
      setBeamL(prev.beamL);
      setPinX(prev.pinX);
      setRollerX(prev.rollerX);
      setFixedX(prev.fixedX);
      setLoads(prev.loads);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setSupportType(next.supportType);
      setBeamL(next.beamL);
      setPinX(next.pinX);
      setRollerX(next.rollerX);
      setFixedX(next.fixedX);
      setLoads(next.loads);
    }
  };

  // Keyboard delete support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && selectedId !== 'pin' && selectedId !== 'roller' && selectedId !== 'fixed') {
        e.preventDefault();
        const next = loads.filter(l => l.id !== selectedId);
        pushState(supportType, beamL, pinX, rollerX, fixedX, next);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [loads, selectedId, supportType, beamL, pinX, rollerX, fixedX, historyIndex, history]);

  // Zoom wheel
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
  }, [pan]);

  const handleResetView = () => {
    setPan({ x: 100, y: 220 });
    setZoom(2.8);
  };

  const handleFitAll = () => {
    setPan({ x: 100, y: 220 });
    setZoom(38 / beamL); // dynamic fit
  };

  const handleAddPointLoad = () => {
    const newId = `l-${Math.random().toString(36).substring(2, 6)}`;
    const newLoad: BeamLoad = {
      id: newId,
      type: 'point',
      name: `Point Load ${loads.filter(l => l.type === 'point').length + 1}`,
      magnitude: 100,
      x1: beamL / 2,
      angle: 270
    };
    pushState(supportType, beamL, pinX, rollerX, fixedX, [...loads, newLoad]);
    setSelectedId(newId);
  };

  const handleAddCoupleLoad = () => {
    const newId = `l-${Math.random().toString(36).substring(2, 6)}`;
    const newLoad: BeamLoad = {
      id: newId,
      type: 'couple',
      name: `Couple M${loads.filter(l => l.type === 'couple').length + 1}`,
      magnitude: 50,
      x1: beamL / 2,
      direction: 'cw'
    };
    pushState(supportType, beamL, pinX, rollerX, fixedX, [...loads, newLoad]);
    setSelectedId(newId);
  };

  const handleAddUDLLoad = () => {
    const newId = `l-${Math.random().toString(36).substring(2, 6)}`;
    const newLoad: BeamLoad = {
      id: newId,
      type: 'udl',
      name: `UDL ${loads.filter(l => l.type === 'udl').length + 1}`,
      magnitude: 15,
      x1: Math.max(0, beamL / 2 - 2),
      x2: Math.min(beamL, beamL / 2 + 2)
    };
    pushState(supportType, beamL, pinX, rollerX, fixedX, [...loads, newLoad]);
    setSelectedId(newId);
  };

  const handleAddUVLLoad = () => {
    const newId = `l-${Math.random().toString(36).substring(2, 6)}`;
    const newLoad: BeamLoad = {
      id: newId,
      type: 'uvl',
      name: `UVL ${loads.filter(l => l.type === 'uvl').length + 1}`,
      magnitude: 10,
      magnitude2: 30,
      x1: Math.max(0, beamL / 2 - 2),
      x2: Math.min(beamL, beamL / 2 + 2)
    };
    pushState(supportType, beamL, pinX, rollerX, fixedX, [...loads, newLoad]);
    setSelectedId(newId);
  };

  // Drag start/move/end
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (e.button === 1 || e.button === 2) {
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

    if (dragTarget) {
      const activeScale = zoom * baseScale;
      const mouseWorldX = (clientX - pan.x) / activeScale;
      const dx = mouseWorldX - dragStartPos.x;

      if (dragTarget.type === 'pin' && dragStartVal !== null) {
        let nx = dragStartVal + dx;
        if (snapEnabled) nx = Math.round(nx / snapVal) * snapVal;
        setPinX(Math.max(0, Math.min(beamL, parseFloat(nx.toFixed(1)))));
      } else if (dragTarget.type === 'roller' && dragStartVal !== null) {
        let nx = dragStartVal + dx;
        if (snapEnabled) nx = Math.round(nx / snapVal) * snapVal;
        setRollerX(Math.max(0, Math.min(beamL, parseFloat(nx.toFixed(1)))));
      } else if (dragTarget.type === 'fixed' && dragStartVal !== null) {
        let nx = dragStartVal + dx;
        if (snapEnabled) nx = Math.round(nx / snapVal) * snapVal;
        setFixedX(Math.max(0, Math.min(beamL, parseFloat(nx.toFixed(1)))));
      } else if (dragTarget.type === 'load' && dragStartLoadState) {
        let nx = dragStartLoadState.x1 + dx;
        if (snapEnabled) nx = Math.round(nx / snapVal) * snapVal;
        nx = Math.max(0, Math.min(beamL, parseFloat(nx.toFixed(1))));

        setLoads(prev => prev.map(l => {
          if (l.id === dragTarget.id) {
            if ((l.type === 'udl' || l.type === 'uvl') && dragStartLoadState.x2 !== undefined) {
              const uLen = dragStartLoadState.x2 - dragStartLoadState.x1;
              let nx2 = nx + uLen;
              if (nx2 > beamL) {
                nx2 = beamL;
                nx = beamL - uLen;
              }
              return { ...l, x1: nx, x2: nx2 };
            }
            return { ...l, x1: nx };
          }
          return l;
        }));
      } else if (dragTarget.type === 'load-udl-end' && dragStartLoadState) {
        const startX = dragStartLoadState.x1;
        let nx = (dragStartLoadState.x2 || startX) + dx;
        if (snapEnabled) nx = Math.round(nx / snapVal) * snapVal;
        nx = Math.max(startX + 0.5, Math.min(beamL, parseFloat(nx.toFixed(1))));

        setLoads(prev => prev.map(l => l.id === dragTarget.id ? { ...l, x2: nx } : l));
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (dragTarget) {
      setDragTarget(null);
      setDragStartVal(null);
      setDragStartLoadState(null);
      pushState(supportType, beamL, pinX, rollerX, fixedX, loads);
    }
  };

  const startDrag = (e: React.MouseEvent, id: string, type: 'pin' | 'roller' | 'fixed' | 'load' | 'load-udl-end') => {
    e.stopPropagation();
    setSelectedId(id);
    setDragTarget({ id, type });
    
    if (type === 'pin') setDragStartVal(pinX);
    else if (type === 'roller') setDragStartVal(rollerX);
    else if (type === 'fixed') setDragStartVal(fixedX);
    else {
      const targetLoad = loads.find(l => l.id === id);
      if (targetLoad) setDragStartLoadState({ ...targetLoad });
    }

    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const activeScale = zoom * baseScale;
    const mouseWorldX = (clientX - pan.x) / activeScale;
    setDragStartPos({ x: mouseWorldX, y: 0 });
  };

  const updateSelectedLoad = (fields: Partial<BeamLoad>) => {
    if (!selectedId) return;
    const updated = loads.map(l => {
      if (l.id === selectedId) {
        let merged = { ...l, ...fields };
        if (merged.magnitude < 0.1) merged.magnitude = 0.1;
        if (merged.angle !== undefined && (merged.angle < 0 || merged.angle > 360)) merged.angle = 270;
        if (merged.x2 !== undefined && merged.x2 < merged.x1 + 0.1) merged.x2 = merged.x1 + 0.1;
        return merged;
      }
      return l;
    });
    pushState(supportType, beamL, pinX, rollerX, fixedX, updated);
  };

  const handleDuplicate = () => {
    if (!selectedId || selectedId === 'pin' || selectedId === 'roller' || selectedId === 'fixed') return;
    const target = loads.find(l => l.id === selectedId);
    if (!target) return;
    
    const copy: BeamLoad = {
      ...target,
      id: `l-${Math.random().toString(36).substring(2, 6)}`,
      name: `${target.name} (Copy)`,
      x1: Math.min(beamL, target.x1 + 1)
    };
    if ((target.type === 'udl' || target.type === 'uvl') && target.x2 !== undefined) {
      const len = target.x2 - target.x1;
      copy.x2 = Math.min(beamL, copy.x1 + len);
    }
    
    pushState(supportType, beamL, pinX, rollerX, fixedX, [...loads, copy]);
    setSelectedId(copy.id);
  };

  const handleDelete = () => {
    if (!selectedId || selectedId === 'pin' || selectedId === 'roller' || selectedId === 'fixed') return;
    const next = loads.filter(l => l.id !== selectedId);
    pushState(supportType, beamL, pinX, rollerX, fixedX, next);
    setSelectedId(null);
  };

  const handleReset = () => {
    pushState('simply-supported', 10, 1, 9, 0, initialLoads);
    setSelectedId(null);
    handleResetView();
  };

  const handleTryExample = () => {
    const exLoads = [
      { id: 'l1', type: 'point' as const, name: 'Point P', magnitude: 150, x1: 3, angle: 270 },
      { id: 'l2', type: 'udl' as const, name: 'UDL w', magnitude: 30, x1: 5, x2: 9 }
    ];
    pushState('simply-supported', 10, 0.5, 9.5, 0, exLoads);
    setSelectedId(null);
    handleFitAll();
  };

  // Math Calculations (Equilibrium solver)
  const mathModel = useMemo(() => {
    // Resolve all active loads
    const resolvedLoads = loads.map(l => {
      let f_x = 0;
      let f_y = 0;
      let moment = 0; // moment about left end x=0
      let eqText = '';
      let xEq = l.x1;
      let w1 = l.magnitude;
      let w2 = l.type === 'udl' ? l.magnitude : (l.magnitude2 ?? l.magnitude);

      if (l.type === 'point') {
        const rad = ((l.angle || 270) * Math.PI) / 180;
        f_x = l.magnitude * Math.cos(rad);
        f_y = l.magnitude * Math.sin(rad);
        moment = f_y * l.x1;
        eqText = `${l.name}: Force components Fx = ${f_x.toFixed(1)} N, Fy = ${f_y.toFixed(1)} N applied at x = ${l.x1}m.`;
      } else if (l.type === 'couple') {
        moment = l.magnitude * (l.direction === 'ccw' ? 1 : -1);
        eqText = `${l.name}: Pure applied moment M = ${moment.toFixed(1)} N·m (CCW is positive).`;
      } else if (l.type === 'udl' || l.type === 'uvl') {
        const x_end = l.x2 || (l.x1 + 1);
        const uLen = x_end - l.x1;
        const totalF = ((w1 + w2) / 2) * uLen;
        f_x = 0;
        f_y = -totalF;
        const centroidOffset = l.type === 'udl'
          ? uLen / 2
          : (uLen / 3) * ((w1 + 2 * w2) / (w1 + w2 || 1));
        xEq = l.x1 + centroidOffset;
        moment = f_y * xEq;
        eqText = `${l.name} (${l.type.toUpperCase()}): Equivalent point load F_eq = ${totalF.toFixed(1)} N acting at x = ${xEq.toFixed(2)}m.`;
      }

      return {
        ...l,
        fx: f_x,
        fy: f_y,
        xEq,
        w1,
        w2,
        moment,
        eqText
      };
    });

    const sumFx = resolvedLoads.reduce((sum, rl) => sum + rl.fx, 0);
    const sumFyLoads = resolvedLoads.reduce((sum, rl) => sum + rl.fy, 0);

    let rxA = 0;
    let ryA = 0;
    let ryB = 0;
    let rM_A = 0; // moment reaction for cantilever
    
    let isSingular = false;
    let statusText = '';
    const steps: string[] = [];

    if (supportType === 'simply-supported') {
      if (Math.abs(pinX - rollerX) < 0.1) {
        isSingular = true;
        statusText = 'Unstable support placement! Pin and Roller cannot be at the same location.';
      } else {
        // Horizontal force sum: R_Ax + sumFx = 0 => R_Ax = -sumFx
        rxA = -sumFx;

        // Take moments about Pin support A:
        const sumMLoadsA = resolvedLoads.reduce((sum, rl) => {
          if (rl.type === 'couple') return sum + rl.moment;
          return sum + rl.fy * (rl.xEq - pinX);
        }, 0);

        // Equation: R_By * (rollerX - pinX) + sumMLoadsA = 0
        ryB = -sumMLoadsA / (rollerX - pinX);

        // Sum Fy = 0 => R_Ay + R_By + sumFyLoads = 0 => R_Ay = -sumFyLoads - R_By
        ryA = -sumFyLoads - ryB;

        steps.push(
          String.raw`\Sigma F_x = 0 \implies R_{Ax} + \Sigma F_{ix} = 0`,
          String.raw`R_{Ax} = -(${sumFx.toFixed(1)}) = ${rxA.toFixed(2)} \text{ N}`,
          String.raw`\Sigma M_A = 0 \implies R_{By}(x_B - x_A) + \Sigma M_{\text{loads}, A} = 0`,
          String.raw`R_{By}(${rollerX.toFixed(1)} - ${pinX.toFixed(1)}) + (${sumMLoadsA.toFixed(1)}) = 0`,
          String.raw`R_{By} = \frac{${-sumMLoadsA.toFixed(1)}}{${(rollerX - pinX).toFixed(1)}} = ${ryB.toFixed(2)} \text{ N}`,
          String.raw`\Sigma F_y = 0 \implies R_{Ay} + R_{By} + \Sigma F_{iy} = 0`,
          String.raw`R_{Ay} = -(${sumFyLoads.toFixed(1)}) - (${ryB.toFixed(2)}) = ${ryA.toFixed(2)} \text{ N}`
        );
      }
    } else {
      // Cantilever beam. Fixed support at fixedX.
      // R_Ax + sumFx = 0 => R_Ax = -sumFx
      rxA = -sumFx;

      // R_Ay + sumFy = 0 => R_Ay = -sumFyLoads
      ryA = -sumFyLoads;

      // Reaction Moment M_A + sumMLoadsA = 0 => M_A = -sumMLoadsA
      const sumMLoadsFixed = resolvedLoads.reduce((sum, rl) => {
        if (rl.type === 'couple') return sum + rl.moment;
        return sum + rl.fy * (rl.xEq - fixedX);
      }, 0);

      rM_A = -sumMLoadsFixed;

      steps.push(
        String.raw`\Sigma F_x = 0 \implies R_{Ax} + \Sigma F_{ix} = 0`,
        String.raw`R_{Ax} = -(${sumFx.toFixed(1)}) = ${rxA.toFixed(2)} \text{ N}`,
        String.raw`\Sigma F_y = 0 \implies R_{Ay} + \Sigma F_{iy} = 0`,
        String.raw`R_{Ay} = -(${sumFyLoads.toFixed(1)}) = ${ryA.toFixed(2)} \text{ N}`,
        String.raw`\Sigma M_{\text{Fixed}} = 0 \implies M_A + \Sigma M_{\text{loads}, \text{Fixed}} = 0`,
        String.raw`M_A + (${sumMLoadsFixed.toFixed(1)}) = 0 \implies M_A = ${rM_A.toFixed(2)} \text{ N}\cdot\text{m}`
      );
    }

    const hasWarning = supportType === 'simply-supported' 
      ? (ryA < -0.1 || ryB < -0.1) 
      : (ryA < -0.1);

    return {
      resolvedLoads,
      rxA, ryA, ryB, rM_A,
      isSingular,
      statusText,
      steps,
      hasWarning,
      warningMsg: hasWarning ? 'Warning: Under this load, the beam is pulling off a support (negative normal reaction force detected!). Verify if your supports are anchored downwards.' : ''
    };
  }, [loads, supportType, pinX, rollerX, fixedX, beamL]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - BEAM EQUILIBRIUM SOLVER REPORT\n`;
    text += `==============================================\n`;
    text += `Support Type: ${supportType === 'simply-supported' ? 'Simply Supported Beam' : 'Cantilever Beam'}\n`;
    text += `Beam Length: ${beamL} m\n\n`;

    if (supportType === 'simply-supported') {
      text += `SUPPORTS:\n`;
      text += `- Pin Support (A) at: x = ${pinX} m\n`;
      text += `- Roller Support (B) at: x = ${rollerX} m\n\n`;
    } else {
      text += `SUPPORTS:\n`;
      text += `- Fixed Support (A) at: x = ${fixedX} m\n\n`;
    }

    text += `APPLIED LOADS:\n`;
    mathModel.resolvedLoads.forEach((l, idx) => {
      if (l.type === 'point') {
        text += `- Point Load ${idx + 1}: Name = ${l.name}, Mag = ${l.magnitude} N, Angle = ${l.angle}°, Pos = ${l.x1} m\n`;
      } else if (l.type === 'couple') {
        text += `- Concentrated Moment ${idx + 1}: Name = ${l.name}, Mag = ${l.magnitude} N*m, Dir = ${l.direction?.toUpperCase()}\n`;
      } else if (l.type === 'udl') {
        text += `- UDL ${idx + 1}: Name = ${l.name}, Mag = ${l.magnitude} N/m, Span = [${l.x1}, ${l.x2 || l.x1 + 1}] m\n`;
      } else if (l.type === 'uvl') {
        text += `- UVL ${idx + 1}: Name = ${l.name}, w1 = ${l.magnitude} N/m, w2 = ${l.magnitude2 ?? l.magnitude} N/m, Span = [${l.x1}, ${l.x2 || l.x1 + 1}] m\n`;
      }
    });

    text += `\nREACTION RESULTS:\n`;
    text += `- Horiz Reaction R_Ax: ${mathModel.rxA.toFixed(2)} N\n`;
    text += `- Vert Reaction R_Ay: ${mathModel.ryA.toFixed(2)} N\n`;
    if (supportType === 'simply-supported') {
      text += `- Vert Reaction R_By: ${mathModel.ryB.toFixed(2)} N\n`;
    } else {
      text += `- Reaction Moment M_A: ${mathModel.rM_A.toFixed(2)} N*m\n`;
    }

    if (mathModel.hasWarning) {
      text += `\nWARNINGS:\n`;
      text += `- ${mathModel.warningMsg}\n`;
    }

    return text;
  }, [supportType, beamL, pinX, rollerX, fixedX, mathModel]);

  // Dynamic Grid Lines
  const gridLines = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const labels: React.ReactNode[] = [];
    const scale = zoom * baseScale;
    
    // Draw vertical grid lines along the beam length
    for (let wx = 0; wx <= beamL; wx += 0.5) {
      const sx = pan.x + wx * scale;
      const isInteger = wx % 1 === 0;
      const isMajor = wx % 5 === 0;
      
      lines.push(
        <line
          key={`x-${wx}`}
          x1={sx} y1={50} x2={sx} y2={320}
          stroke={isMajor ? '#cbd5e1' : '#f1f5f9'}
          strokeWidth={isMajor ? 1.5 : 0.5}
          className="stroke-slate-200 dark:stroke-slate-900"
          opacity={isMajor ? 0.8 : 0.4}
        />
      );

      if (isInteger) {
        labels.push(
          <text
            key={`lbl-x-${wx}`}
            x={sx} y={235}
            fontSize="9"
            className="fill-slate-400 font-sans select-none"
            textAnchor="middle"
          >
            {wx}m
          </text>
        );
      }
    }

    return { lines, labels };
  }, [pan, zoom, beamL]);

  // Diagram rendering code
  const activeScale = zoom * baseScale;
  const diagramUI = (
    <div className="w-full space-y-4">
      {/* Header controls */}
      <div className="flex flex-wrap items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-xl text-xs gap-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-400">Beam Configuration:</span>
          <button
            onClick={() => { setSupportType('simply-supported'); pushState('simply-supported', beamL, pinX, rollerX, fixedX, loads); }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              supportType === 'simply-supported'
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55'
            }`}
          >
            Simply Supported
          </button>
          <button
            onClick={() => { setSupportType('cantilever'); pushState('cantilever', beamL, pinX, rollerX, fixedX, loads); }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              supportType === 'cantilever'
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55'
            }`}
          >
            Cantilever (Fixed)
          </button>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <button
            onClick={() => setFbdMode(!fbdMode)}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              fbdMode
                ? 'bg-red-50 text-red-650 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200/50'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-450'
            }`}
          >
            FBD Mode: {fbdMode ? 'ON' : 'OFF'}
          </button>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-500 font-medium">
            <input 
              type="checkbox"
              checked={snapEnabled}
              onChange={(e) => setSnapEnabled(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
            />
            <span>Snap 0.5m</span>
          </label>

          <div className="flex items-center gap-1">
            <button onClick={() => setZoom(z => Math.min(10, z * 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><ZoomIn className="w-4 h-4" /></button>
            <button onClick={() => setZoom(z => Math.max(0.5, z / 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><ZoomOut className="w-4 h-4" /></button>
            <button onClick={handleResetView} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><RotateCcw className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox="0 0 600 350"
          className="w-full h-[350px] bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner overflow-hidden select-none focus:outline-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onContextMenu={(e) => e.preventDefault()}
        >
          <defs>
            <marker id="arrow-down" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
            </marker>
            <marker id="arrow-reaction" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
          </defs>

          {/* Grid lines */}
          {gridLines.lines}
          {gridLines.labels}

          {/* Beam Rigidbody Bar */}
          {(() => {
            const bx = pan.x;
            const by = pan.y;
            const blen = beamL * activeScale;
            return (
              <rect
                x={bx} y={by - 6} width={blen} height="12" rx="3"
                className="fill-slate-300 stroke-slate-400 stroke-2 dark:fill-slate-800 dark:stroke-slate-700"
              />
            );
          })()}

          {/* Physical Supports rendering (hidden in FBD mode) */}
          {!fbdMode && (
            <>
              {supportType === 'simply-supported' ? (
                <>
                  {/* Pin Support O */}
                  {(() => {
                    const sx = pan.x + pinX * activeScale;
                    const sy = pan.y + 6;
                    return (
                      <g
                        className="cursor-move group"
                        onMouseDown={(e) => startDrag(e, 'pin', 'pin')}
                      >
                        <polygon
                          points={`${sx},${sy} ${sx - 10},${sy + 16} ${sx + 10},${sy + 16}`}
                          className={`stroke-2 ${
                            selectedId === 'pin' ? 'fill-indigo-100 stroke-indigo-600' : 'fill-slate-100 stroke-slate-500 group-hover:stroke-indigo-500'
                          }`}
                        />
                        {/* Horizontal base line */}
                        <line x1={sx - 14} y1={sy + 16} x2={sx + 14} y2={sy + 16} stroke="#475569" strokeWidth="2" />
                        <text x={sx} y={sy + 26} fontSize="8" fontWeight="bold" className="fill-slate-500" textAnchor="middle">A(Pin)</text>
                      </g>
                    );
                  })()}

                  {/* Roller Support B */}
                  {(() => {
                    const sx = pan.x + rollerX * activeScale;
                    const sy = pan.y + 6;
                    return (
                      <g
                        className="cursor-move group"
                        onMouseDown={(e) => startDrag(e, 'roller', 'roller')}
                      >
                        <circle
                          cx={sx} cy={sy + 8} r="8"
                          className={`stroke-2 ${
                            selectedId === 'roller' ? 'fill-indigo-100 stroke-indigo-600' : 'fill-slate-100 stroke-slate-500 group-hover:stroke-indigo-500'
                          }`}
                        />
                        {/* Roller rollers base */}
                        <line x1={sx - 12} y1={sy + 16} x2={sx + 12} y2={sy + 16} stroke="#475569" strokeWidth="2" />
                        <text x={sx} y={sy + 26} fontSize="8" fontWeight="bold" className="fill-slate-500" textAnchor="middle">B(Roller)</text>
                      </g>
                    );
                  })()}
                </>
              ) : (
                /* Cantilever support (Fixed box) */
                (() => {
                  const sx = pan.x + fixedX * activeScale;
                  const sy = pan.y - 18;
                  const isLeft = fixedX === 0;
                  return (
                    <g
                      className="cursor-move group"
                      onMouseDown={(e) => startDrag(e, 'fixed', 'fixed')}
                    >
                      <rect
                        x={isLeft ? sx - 15 : sx} y={sy} width="15" height="36"
                        className={`stroke-2 ${
                          selectedId === 'fixed' ? 'fill-indigo-100 stroke-indigo-600' : 'fill-slate-400 stroke-slate-600 group-hover:stroke-indigo-500'
                        }`}
                      />
                      {/* Hatching lines on wall */}
                      <path d={`M ${isLeft ? sx-15 : sx+15} ${sy} l 5 5 M ${isLeft ? sx-15 : sx+15} ${sy+10} l 5 5 M ${isLeft ? sx-15 : sx+15} ${sy+20} l 5 5`} stroke="#475569" strokeWidth="1.5" />
                      <text x={isLeft ? sx - 22 : sx + 22} y={sy + 20} fontSize="8" fontWeight="bold" className="fill-slate-500" textAnchor={isLeft ? 'end' : 'start'}>Fixed A</text>
                    </g>
                  );
                })()
              )}
            </>
          )}

          {/* SOLVED Reactions arrows in FBD mode */}
          {fbdMode && !mathModel.isSingular && (
            <g>
              {/* Reaction at A (Pin or Fixed) */}
              {(() => {
                const sx = pan.x + (supportType === 'simply-supported' ? pinX : fixedX) * activeScale;
                const sy = pan.y;

                return (
                  <g>
                    {/* Vertical reaction RyA */}
                    <line
                      x1={sx} y1={sy + (mathModel.ryA >= 0 ? 40 : -40)}
                      x2={sx} y2={sy + (mathModel.ryA >= 0 ? 6 : -6)}
                      stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-reaction)"
                    />
                    <text x={sx + 8} y={sy + (mathModel.ryA >= 0 ? 30 : -30)} fontSize="9" fontWeight="black" className="fill-emerald-600 dark:fill-emerald-400">
                      R_Ay = {mathModel.ryA.toFixed(1)} N
                    </text>

                    {/* Horizontal reaction RxA */}
                    {Math.abs(mathModel.rxA) > 0.1 && (
                      <g>
                        <line
                          x1={sx + (mathModel.rxA >= 0 ? -40 : 40)} y1={sy}
                          x2={sx + (mathModel.rxA >= 0 ? -6 : 6)} y2={sy}
                          stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-reaction)"
                        />
                        <text x={sx + (mathModel.rxA >= 0 ? -45 : 20)} y={sy - 10} fontSize="9" fontWeight="black" className="fill-emerald-600 dark:fill-emerald-400">
                          R_Ax = {mathModel.rxA.toFixed(1)} N
                        </text>
                      </g>
                    )}

                    {/* Reaction Moment M_A for cantilever */}
                    {supportType === 'cantilever' && Math.abs(mathModel.rM_A) > 0.1 && (
                      <g transform={`translate(${sx}, ${sy})`}>
                        <path d="M -15, -15 A 20,20 0 1,1 -15,15" fill="none" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-reaction)" />
                        <text x="-35" y="-22" fontSize="9" fontWeight="black" className="fill-emerald-600 dark:fill-emerald-400">
                          M_A = {mathModel.rM_A.toFixed(1)} N·m
                        </text>
                      </g>
                    )}
                  </g>
                );
              })()}

              {/* Reaction at B (Roller) */}
              {supportType === 'simply-supported' && (
                (() => {
                  const sx = pan.x + rollerX * activeScale;
                  const sy = pan.y;
                  return (
                    <g>
                      <line
                        x1={sx} y1={sy + (mathModel.ryB >= 0 ? 40 : -40)}
                        x2={sx} y2={sy + (mathModel.ryB >= 0 ? 6 : -6)}
                        stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-reaction)"
                      />
                      <text x={sx + 8} y={sy + (mathModel.ryB >= 0 ? 30 : -30)} fontSize="9" fontWeight="black" className="fill-emerald-600 dark:fill-emerald-400">
                        R_By = {mathModel.ryB.toFixed(1)} N
                      </text>
                    </g>
                  );
                })()
              )}
            </g>
          )}

          {/* Render Active Loads */}
          {mathModel.resolvedLoads.map((l) => {
            const isSelected = selectedId === l.id;
            
            if (l.type === 'point') {
              const sx = pan.x + l.x1 * activeScale;
              const sy = pan.y - 6;

              const rad = ((l.angle || 270) * Math.PI) / 180;
              const len = 45;
              // Vector pointing TO the application point
              const px = sx - len * Math.cos(rad);
              const py = sy + len * Math.sin(rad);

              return (
                <g key={l.id}>
                  {/* Point force arrow */}
                  <line
                    x1={px} y1={py} x2={sx} y2={sy}
                    stroke={isSelected ? '#c084fc' : '#ef4444'}
                    strokeWidth={isSelected ? 4.5 : 2.5}
                    markerEnd="url(#arrow-down)"
                    className="cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); setSelectedId(l.id); }}
                  />
                  {/* Draggable point of application handle */}
                  <circle
                    cx={sx} cy={sy} r="5.5"
                    className="fill-blue-500 stroke-white stroke-2 cursor-move"
                    onMouseDown={(e) => startDrag(e, l.id, 'load')}
                  />
                  {showLabels && (
                    <text
                      x={px} y={py - 6}
                      fontSize="9" fontWeight="bold"
                      className="fill-red-600 dark:fill-red-400 font-sans"
                      textAnchor="middle"
                    >
                      {l.name} ({l.magnitude} N)
                    </text>
                  )}
                </g>
              );
            }

            if (l.type === 'couple') {
              const sx = pan.x + l.x1 * activeScale;
              const sy = pan.y;

              const isCCW = l.direction === 'ccw';

              return (
                <g key={l.id}>
                  <path
                    d={isCCW ? `M ${sx-15},${sy-15} A 18,18 0 1,1 ${sx-15},${sy+15}` : `M ${sx-15},${sy+15} A 18,18 0 1,1 ${sx-15},${sy-15}`}
                    fill="none"
                    stroke={isSelected ? '#c084fc' : '#a855f7'}
                    strokeWidth="2.5"
                    markerEnd="url(#arrow-down)"
                    className="cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); setSelectedId(l.id); }}
                  />
                  <circle
                    cx={sx} cy={sy} r="5"
                    className="fill-blue-500 stroke-white stroke-2 cursor-move"
                    onMouseDown={(e) => startDrag(e, l.id, 'load')}
                  />
                  {showLabels && (
                    <text
                      x={sx} y={sy - 22}
                      fontSize="9" fontWeight="bold"
                      className="fill-purple-650 dark:fill-purple-400 font-sans text-center"
                      textAnchor="middle"
                    >
                      {l.name} ({l.magnitude} N·m)
                    </text>
                  )}
                </g>
              );
            }

            if (l.type === 'udl') {
              const sx = pan.x + l.x1 * activeScale;
              const ex = pan.x + (l.x2 || l.x1 + 2) * activeScale;
              const sy = pan.y - 12;

              const width = ex - sx;
              const height = 15;

              return (
                <g key={l.id}>
                  <rect
                    x={sx} y={sy - height} width={width} height={height}
                    fill="rgba(245, 158, 11, 0.15)"
                    stroke={isSelected ? '#c084fc' : '#f59e0b'}
                    strokeWidth={isSelected ? 2 : 1.5}
                    strokeDasharray="2,2"
                    className="cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); setSelectedId(l.id); }}
                  />
                  {Array.from({ length: Math.ceil(width / 15) }).map((_, idx) => {
                    const arrowX = sx + 8 + idx * 15;
                    if (arrowX >= ex) return null;
                    return (
                      <line
                        key={idx}
                        x1={arrowX} y1={sy - height} x2={arrowX} y2={sy - 1.5}
                        stroke="#f59e0b" strokeWidth="1"
                        markerEnd="url(#arrow-down)"
                      />
                    );
                  })}

                  {fbdMode && (
                    <g>
                      <line
                        x1={(sx + ex) / 2} y1={sy - height - 10}
                        x2={(sx + ex) / 2} y2={pan.y - 6}
                        stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="3,3"
                        markerEnd="url(#arrow-down)"
                      />
                      <text
                        x={(sx + ex) / 2} y={sy - height - 14}
                        fontSize="8.5" fontWeight="bold" className="fill-amber-600 dark:fill-amber-400 font-sans"
                        textAnchor="middle"
                      >
                        F_eq = {(l.magnitude * ((l.x2 || l.x1 + 2) - l.x1)).toFixed(0)} N
                      </text>
                    </g>
                  )}

                  <circle
                    cx={sx} cy={pan.y - 6} r="5"
                    className="fill-blue-500 stroke-white stroke-2 cursor-move"
                    onMouseDown={(e) => startDrag(e, l.id, 'load')}
                  />
                  <circle
                    cx={ex} cy={pan.y - 6} r="5"
                    className="fill-emerald-500 stroke-white stroke-2 cursor-move"
                    onMouseDown={(e) => startDrag(e, l.id, 'load-udl-end')}
                  />

                  {showLabels && (
                    <text
                      x={(sx + ex) / 2} y={sy - height - 4}
                      fontSize="9" fontWeight="bold"
                      className="fill-amber-600 dark:fill-amber-400 font-sans"
                      textAnchor="middle"
                    >
                      {l.name} ({l.magnitude} N/m)
                    </text>
                  )}
                </g>
              );
            }

            if (l.type === 'uvl') {
              const sx = pan.x + l.x1 * activeScale;
              const ex = pan.x + (l.x2 || l.x1 + 2) * activeScale;
              const sy = pan.y - 12;

              const w1 = l.magnitude;
              const w2 = l.magnitude2 ?? l.magnitude;
              const h1 = Math.max(4, Math.min(40, w1 * 0.6));
              const h2 = Math.max(4, Math.min(40, w2 * 0.6));
              const width = ex - sx;

              const xEq = l.xEq ?? l.x1;
              const totalF = l.fx !== undefined ? Math.abs(l.fy) : 0;

              return (
                <g key={l.id}>
                  <polygon
                    points={`${sx},${sy} ${ex},${sy} ${ex},${sy - h2} ${sx},${sy - h1}`}
                    fill="rgba(6, 182, 212, 0.15)"
                    stroke={isSelected ? '#c084fc' : '#06b6d4'}
                    strokeWidth={isSelected ? 2 : 1.5}
                    strokeDasharray="2,2"
                    className="cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); setSelectedId(l.id); }}
                  />

                  {Array.from({ length: Math.max(2, Math.ceil(width / 15)) }).map((_, idx) => {
                    const t = idx / (Math.max(2, Math.ceil(width / 15)) - 1);
                    const arrowX = sx + t * width;
                    const arrowHeight = h1 + t * (h2 - h1);
                    return (
                      <line
                        key={idx}
                        x1={arrowX} y1={sy - arrowHeight} x2={arrowX} y2={sy - 1.5}
                        stroke="#06b6d4" strokeWidth="1"
                        markerEnd="url(#arrow-down)"
                      />
                    );
                  })}

                  {fbdMode && (
                    <g>
                      <line
                        x1={pan.x + xEq * activeScale} y1={sy - Math.max(h1, h2) - 10}
                        x2={pan.x + xEq * activeScale} y2={pan.y - 6}
                        stroke="#ef4444" strokeWidth="2.5" strokeDasharray="3,3"
                        markerEnd="url(#arrow-down)"
                      />
                      <text
                        x={pan.x + xEq * activeScale} y={sy - Math.max(h1, h2) - 14}
                        fontSize="8.5" fontWeight="bold" className="fill-red-500 font-sans"
                        textAnchor="middle"
                      >
                        F_eq = {totalF.toFixed(0)} N
                      </text>
                    </g>
                  )}

                  <circle
                    cx={sx} cy={pan.y - 6} r="5"
                    className="fill-blue-500 stroke-white stroke-2 cursor-move"
                    onMouseDown={(e) => startDrag(e, l.id, 'load')}
                  />
                  <circle
                    cx={ex} cy={pan.y - 6} r="5"
                    className="fill-emerald-500 stroke-white stroke-2 cursor-move"
                    onMouseDown={(e) => startDrag(e, l.id, 'load-udl-end')}
                  />

                  {showLabels && (
                    <text
                      x={(sx + ex) / 2} y={sy - Math.max(h1, h2) - 4}
                      fontSize="9" fontWeight="bold"
                      className="fill-cyan-600 dark:fill-cyan-400 font-sans"
                      textAnchor="middle"
                    >
                      {l.name} ({w1}-{w2} N/m)
                    </text>
                  )}
                </g>
              );
            }

            return null;
          })}
        </svg>

        <div className="absolute bottom-3 left-3 bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800 text-[10px] text-slate-500 font-mono shadow-sm pointer-events-none">
          Drag <span className="text-blue-500 font-bold">Blue dot</span> to translate | Drag <span className="text-emerald-500 font-bold">Green dot</span> to resize UDL or move support B
        </div>
      </div>
    </div>
  );

  // Result reactions card
  const resultUI = (
    <div className="space-y-4 text-xs">
      {mathModel.isSingular ? (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 text-red-650 rounded-xl border border-red-200 font-bold text-center">
          {mathModel.statusText}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Reaction outputs */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase">Reaction R_Ax</span>
              <span className="text-lg font-black text-emerald-650 dark:text-emerald-400 block mt-1 font-mono">
                {mathModel.rxA.toFixed(1)} N
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase">Reaction R_Ay</span>
              <span className="text-lg font-black text-emerald-650 dark:text-emerald-400 block mt-1 font-mono">
                {mathModel.ryA.toFixed(1)} N
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase">
                {supportType === 'simply-supported' ? 'Reaction R_By' : 'Moment M_A'}
              </span>
              <span className="text-lg font-black text-emerald-650 dark:text-emerald-400 block mt-1 font-mono">
                {supportType === 'simply-supported' 
                  ? `${mathModel.ryB.toFixed(1)} N` 
                  : `${mathModel.rM_A.toFixed(1)} N·m`
                }
              </span>
            </div>
          </div>

          {/* Warning badge */}
          {mathModel.hasWarning && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-400 rounded-xl border border-amber-250/30 text-[11px] leading-relaxed">
              <strong>⚠ Reaction Alert:</strong> {mathModel.warningMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Step-by-step solution steps
  const solutionUI = (
    <div className="space-y-4">
      {/* List of active loads resolved */}
      <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/20">
              <th className="py-2.5 px-3">Load Details</th>
              <th className="py-2.5 px-3">Start Pos</th>
              <th className="py-2.5 px-3">Fx (N)</th>
              <th className="py-2.5 px-3">Fy (N)</th>
              <th className="py-2.5 px-3">Moment (N·m)</th>
            </tr>
          </thead>
          <tbody>
            {mathModel.resolvedLoads.map(rl => (
              <tr 
                key={rl.id}
                onClick={() => setSelectedId(rl.id)}
                className={`border-b border-slate-100 dark:border-slate-850/50 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 cursor-pointer ${
                  selectedId === rl.id ? 'bg-indigo-50/20 dark:bg-indigo-950/10 font-medium' : ''
                }`}
              >
                <td className="py-2.5 px-3">
                  <span className="font-bold text-slate-700 dark:text-slate-300 block">{rl.name}</span>
                  <span className="text-[10px] text-slate-400">{rl.type.toUpperCase()} load</span>
                </td>
                <td className="py-2.5 px-3 font-mono">{rl.x1}m</td>
                <td className="py-2.5 px-3 font-mono">{rl.fx.toFixed(1)}</td>
                <td className="py-2.5 px-3 font-mono">{rl.fy.toFixed(1)}</td>
                <td className="py-2.5 px-3 font-mono">{rl.moment.toFixed(1)}</td>
              </tr>
            ))}

            {/* Sums row */}
            <tr className="bg-slate-50 dark:bg-slate-900/50 font-bold border-t-2 border-slate-200 dark:border-slate-800">
              <td colSpan={2} className="py-2.5 px-3 text-[10px] text-slate-500 uppercase tracking-wider">Loads Sums (Σ)</td>
              <td className="py-2.5 px-3 font-mono">{mathModel.resolvedLoads.reduce((sum, rl) => sum + rl.fx, 0).toFixed(1)} N</td>
              <td className="py-2.5 px-3 font-mono">{mathModel.resolvedLoads.reduce((sum, rl) => sum + rl.fy, 0).toFixed(1)} N</td>
              <td className="py-2.5 px-3 font-mono">{mathModel.resolvedLoads.reduce((sum, rl) => sum + rl.moment, 0).toFixed(1)} N·m</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Equations system step-by-step breakdown */}
      {!mathModel.isSingular && (
        <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-3.5 text-xs">
          <span className="block font-bold text-slate-650 dark:text-slate-450 uppercase tracking-wider text-[10px]">
            Equilibrium Equations Solver Steps
          </span>

          <p className="text-slate-500">
            For 2D static equilibrium, we satisfy these three fundamental equations:
          </p>

          <div className="space-y-3 font-mono pt-1">
            {mathModel.steps.map((step, idx) => (
              <div key={idx} className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <Latex formula={step} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const theoryUI = (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>
        A body is in <strong>Static Equilibrium</strong> when the resultant of all forces and couples acting upon it is zero. This ensures the body remains at rest without accelerating translationally or rotationally.
      </p>
      <p>
        <strong>Equilibrium Equations in 2D:</strong>
      </p>
      <Latex formula={String.raw`\Sigma F_x = 0, \quad \Sigma F_y = 0, \quad \Sigma M_O = 0`} block />
      <p>
        Where $O$ is any reference pivot point.
      </p>
      <p>
        <strong>Types of Supports & Constraints:</strong>
        <br />
        - <strong>Roller:</strong> Restricts motion along one normal direction (1 vertical reaction $R_y$).
        <br />
        - <strong>Pin:</strong> Restricts translational movement in all directions (2 reactions $R_x, R_y$).
        <br />
        - <strong>Fixed:</strong> Restricts both translation and rotation (3 reactions: $R_x$, $R_y$, and reaction moment $M$).
      </p>
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">UDL Integration:</span>
        <div>Equivalent Force: <Latex formula="F_{\text{eq}} = w \cdot L_{\text{udl}}" /></div>
        <div>Centroid Position: <Latex formula="x_{\text{eq}} = (x_1 + x_2)/2" /></div>
      </div>
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">Equilibrium Conditions:</span>
        <Latex formula={String.raw`\sum F_x = R_{Ax} + \sum F_{ix} = 0`} block />
        <Latex formula={String.raw`\sum F_y = R_{Ay} + R_{By} + \sum F_{iy} = 0`} block />
        <Latex formula={String.raw`\sum M_A = R_{By}(x_B - x_A) + \sum M_{\text{loads}, A} = 0`} block />
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Equilibrium"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={diagramUI}
      solution={solutionUI}
      result={resultUI}
      onReset={handleReset}
      exportContent={exportContent}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.equilibrium?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.equilibrium?.map((app) => (
            <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{app.description}</p>
            </div>
          ))}
        </div>
      }
      onTryExample={handleTryExample}
    >
      {/* Sidebar Controls */}
      <div className="space-y-4 text-xs">
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Loads Control</h3>
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={handleAddPointLoad}
              className="px-2 py-1 text-[10px] bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-semibold"
            >
              +Point Load
            </button>
            <button
              onClick={handleAddUDLLoad}
              className="px-2 py-1 text-[10px] bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors font-semibold"
            >
              +UDL
            </button>
            <button
              onClick={handleAddUVLLoad}
              className="px-2 py-1 text-[10px] bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors font-semibold"
            >
              +UVL
            </button>
            <button
              onClick={handleAddCoupleLoad}
              className="px-2 py-1 text-[10px] bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-semibold"
            >
              +Couple
            </button>
          </div>
        </div>

        {/* History Action Buttons */}
        <div className="flex gap-2">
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
            className="py-1 px-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 font-semibold transition-colors flex items-center justify-center text-slate-600"
          >
            Reset
          </button>
        </div>

        {/* Beam length setting */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-900 space-y-2 font-mono">
          <div className="flex justify-between items-center">
            <span>Beam Length (L)</span>
            <input
              type="number" min="3" max="25" step="1"
              value={beamL}
              onChange={(e) => { const l = Math.max(3, parseFloat(e.target.value) || 3); pushState(supportType, l, Math.min(l, pinX), Math.min(l, rollerX), Math.min(l, fixedX), loads.map(item => ({ ...item, x1: Math.min(l, item.x1), x2: item.x2 ? Math.min(l, item.x2) : undefined }))); }}
              className="w-16 px-1.5 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-800 rounded text-center text-xs"
            />
          </div>
        </div>

        {/* Dynamic elements list */}
        <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
          {loads.map(load => {
            const isSelected = selectedId === load.id;
            return (
              <div
                key={load.id}
                onClick={() => setSelectedId(load.id)}
                className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200'
                    : 'bg-white dark:bg-slate-900 border-slate-200/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">{load.name}</span>
                  <div className="flex gap-1">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedId(load.id); handleDuplicate(); }} className="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400"><Copy className="w-3.5 h-3.5" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setSelectedId(load.id); handleDelete(); }} className="p-0.5 hover:bg-red-50 dark:hover:bg-red-950/20 rounded text-slate-400"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-400 font-mono">
                  <div>Mag: {load.magnitude} {load.type === 'udl' ? 'N/m' : load.type === 'couple' ? 'N·m' : 'N'}</div>
                  <div>Pos: {load.x1}m {load.type === 'udl' ? `- ${load.x2}m` : ''}</div>
                </div>
              </div>
            );
          })}

          {loads.length === 0 && (
            <div className="text-center text-slate-400 py-6 text-[11px]">
              No loads applied yet. Click add buttons above!
            </div>
          )}
        </div>

        {/* Selected load properties */}
        {selectedId ? (
          (() => {
            const load = loads.find(l => l.id === selectedId);
            if (!load) return null;
            return (
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-2.5">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">
                  Edit Load Settings
                </span>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Label Name</label>
                  <input
                    type="text" value={load.name}
                    onChange={(e) => updateSelectedLoad({ name: e.target.value })}
                    className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">
                      {load.type === 'udl' || load.type === 'uvl' ? 'Start w1 (N/m)' : load.type === 'couple' ? 'Moment (N·m)' : 'Magnitude (N)'}
                    </label>
                    <input
                      type="number" min="0" step="5" value={load.magnitude}
                      onChange={(e) => updateSelectedLoad({ magnitude: Math.max(0, parseFloat(e.target.value) || 0) })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>

                  {load.type === 'uvl' && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">End w2 (N/m)</label>
                      <input
                        type="number" min="0" step="5" value={load.magnitude2 ?? 30}
                        onChange={(e) => updateSelectedLoad({ magnitude2: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  )}

                  {load.type === 'point' && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">Angle (θ°)</label>
                      <input
                        type="number" min="0" max="360" step="15" value={load.angle || 270}
                        onChange={(e) => updateSelectedLoad({ angle: Math.max(0, Math.min(360, parseFloat(e.target.value) || 0)) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  )}

                  {load.type === 'couple' && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">Direction</label>
                      <select
                        value={load.direction}
                        onChange={(e) => updateSelectedLoad({ direction: e.target.value as 'cw' | 'ccw' })}
                        className="w-full px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none h-7"
                      >
                        <option value="cw">CW (-)</option>
                        <option value="ccw">CCW (+)</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">
                      {load.type === 'udl' || load.type === 'uvl' ? 'Start Pos (m)' : 'Position (m)'}
                    </label>
                    <input
                      type="number" step="0.5" value={load.x1}
                      onChange={(e) => updateSelectedLoad({ x1: Math.max(0, Math.min(beamL, parseFloat(e.target.value) || 0)) })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>

                  {(load.type === 'udl' || load.type === 'uvl') && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">End Pos (m)</label>
                      <input
                        type="number" step="0.5" value={load.x2 || load.x1 + 1}
                        onChange={(e) => updateSelectedLoad({ x2: Math.max(load.x1 + 0.1, Math.min(beamL, parseFloat(e.target.value) || load.x1 + 1)) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="p-3 bg-slate-100/50 dark:bg-slate-950/50 rounded-xl border border-slate-200/40 dark:border-slate-900/50 text-[11px] text-slate-400 text-center flex flex-col items-center justify-center gap-1.5 min-h-[120px]">
            <HelpCircle className="w-5 h-5 text-slate-300 dark:text-slate-700" />
            <div>
              <span className="font-semibold block text-slate-550">No Element Selected</span>
              <span>Click on any support roller/pin/fixed wall or load vector on the canvas to configure coordinates and solve equilibrium systems.</span>
            </div>
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
