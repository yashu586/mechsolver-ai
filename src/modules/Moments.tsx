import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { 
  Trash2, Copy, Undo, Redo, ZoomIn, ZoomOut, Maximize, 
  RotateCcw, Plus, HelpCircle, Target
} from 'lucide-react';

export interface MomentForceObject {
  id: string;
  name: string;
  x: number; // m
  y: number; // m
  magnitude: number; // N
  angle: number; // degrees
}

export interface CoupleObject {
  id: string;
  name: string;
  x: number; // m
  y: number; // m
  magnitude: number; // N*m
  direction: 'cw' | 'ccw';
}

export interface MomentDistLoad {
  id: string;
  name: string;
  x1: number;
  x2: number;
  y: number;
  w1: number;
  w2: number;
  type: 'udl' | 'uvl';
}

export interface SecondaryPivot {
  id: string;
  name: string;
  x: number;
  y: number;
}

export const Moments: React.FC = () => {
  // Pre-load default system with a pivot, a force, and a couple
  const initialPivot = { x: 0, y: 0 };
  const initialForces: MomentForceObject[] = [
    { id: 'mf1', name: 'Force A', x: 4, y: 3, magnitude: 60, angle: 45 }
  ];
  const initialCouples: CoupleObject[] = [
    { id: 'c1', name: 'Couple M', x: -2, y: 2, magnitude: 50, direction: 'ccw' }
  ];

  const initialDistLoads: MomentDistLoad[] = [];
  const initialSecondaryPivots: SecondaryPivot[] = [];

  const [pivot, setPivot] = useState(initialPivot);
  const [forces, setForces] = useState<MomentForceObject[]>(initialForces);
  const [couples, setCouples] = useState<CoupleObject[]>(initialCouples);
  const [distLoads, setDistLoads] = useState<MomentDistLoad[]>(initialDistLoads);
  const [secondaryPivots, setSecondaryPivots] = useState<SecondaryPivot[]>(initialSecondaryPivots);
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<'pivot' | 'force' | 'couple' | 'distLoad' | 'secondaryPivot' | null>(null);

  // History stack
  const [history, setHistory] = useState<Array<{ 
    pivot: typeof initialPivot; 
    forces: MomentForceObject[]; 
    couples: CoupleObject[];
    distLoads: MomentDistLoad[];
    secondaryPivots: SecondaryPivot[];
  }>>([
    { 
      pivot: initialPivot, 
      forces: initialForces, 
      couples: initialCouples,
      distLoads: initialDistLoads,
      secondaryPivots: initialSecondaryPivots
    }
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Canvas View
  const [pan, setPan] = useState({ x: 300, y: 200 });
  const [zoom, setZoom] = useState(1.8);
  const baseScale = 15;

  const [snapEnabled, setSnapEnabled] = useState(true);
  const snapVal = 1; // snap to 1m
  const [showLabels, setShowLabels] = useState(true);
  const [toolMode, setToolMode] = useState<'select' | 'pan'>('select');

  // Dragging states
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  const [dragTarget, setDragTarget] = useState<{ id: string; type: 'pivot' | 'force-pos' | 'force-rot' | 'couple-pos' | 'dist-pos' | 'dist-end' | 'secondary-pos' } | null>(null);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [dragStartPivotState, setDragStartPivotState] = useState<typeof initialPivot | null>(null);
  const [dragStartForceState, setDragStartForceState] = useState<MomentForceObject | null>(null);
  const [dragStartCoupleState, setDragStartCoupleState] = useState<CoupleObject | null>(null);
  const [dragStartDistState, setDragStartDistState] = useState<MomentDistLoad | null>(null);
  const [dragStartSecondaryState, setDragStartSecondaryState] = useState<SecondaryPivot | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // History push
  const pushState = (
    newPivot: typeof pivot, 
    newForces: MomentForceObject[], 
    newCouples: CoupleObject[],
    newDistLoads: MomentDistLoad[] = distLoads,
    newSecondaryPivots: SecondaryPivot[] = secondaryPivots
  ) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, { 
      pivot: newPivot, 
      forces: newForces, 
      couples: newCouples,
      distLoads: newDistLoads,
      secondaryPivots: newSecondaryPivots
    }]);
    setHistoryIndex(updatedHistory.length);
    setPivot(newPivot);
    setForces(newForces);
    setCouples(newCouples);
    setDistLoads(newDistLoads);
    setSecondaryPivots(newSecondaryPivots);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setPivot(prev.pivot);
      setForces(prev.forces);
      setCouples(prev.couples);
      setDistLoads(prev.distLoads);
      setSecondaryPivots(prev.secondaryPivots);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setPivot(next.pivot);
      setForces(next.forces);
      setCouples(next.couples);
      setDistLoads(next.distLoads);
      setSecondaryPivots(next.secondaryPivots);
    }
  };

  // Keyboard delete support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && selectedType) {
        e.preventDefault();
        if (selectedType === 'force') {
          const next = forces.filter(f => f.id !== selectedId);
          pushState(pivot, next, couples, distLoads, secondaryPivots);
          setSelectedId(null);
          setSelectedType(null);
        } else if (selectedType === 'couple') {
          const next = couples.filter(c => c.id !== selectedId);
          pushState(pivot, forces, next, distLoads, secondaryPivots);
          setSelectedId(null);
          setSelectedType(null);
        } else if (selectedType === 'distLoad') {
          const next = distLoads.filter(d => d.id !== selectedId);
          pushState(pivot, forces, couples, next, secondaryPivots);
          setSelectedId(null);
          setSelectedType(null);
        } else if (selectedType === 'secondaryPivot') {
          const next = secondaryPivots.filter(p => p.id !== selectedId);
          pushState(pivot, forces, couples, distLoads, next);
          setSelectedId(null);
          setSelectedType(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [forces, couples, distLoads, secondaryPivots, pivot, selectedId, selectedType, historyIndex, history]);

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
  }, [pan]);

  const handleResetView = () => {
    setPan({ x: 300, y: 200 });
    setZoom(1.8);
  };

  const handleFitAll = () => {
    let minX = pivot.x, maxX = pivot.x, minY = pivot.y, maxY = pivot.y;
    forces.forEach(f => {
      if (f.x < minX) minX = f.x;
      if (f.x > maxX) maxX = f.x;
      if (f.y < minY) minY = f.y;
      if (f.y > maxY) maxY = f.y;
    });
    couples.forEach(c => {
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    });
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
    const snapX = snapEnabled ? Math.round(worldX / snapVal) * snapVal : parseFloat(worldX.toFixed(1));
    const snapY = snapEnabled ? Math.round(worldY / snapVal) * snapVal : parseFloat(worldY.toFixed(1));

    const newId = `f-${Math.random().toString(36).substring(2, 6)}`;
    const newForce: MomentForceObject = {
      id: newId,
      name: `Force ${forces.length + 1}`,
      x: snapX,
      y: snapY,
      magnitude: 80,
      angle: 60
    };
    pushState(pivot, [...forces, newForce], couples);
    setSelectedId(newId);
    setSelectedType('force');
  };

  const handleAddCouple = () => {
    const scale = zoom * baseScale;
    const worldX = (300 - pan.x) / scale;
    const worldY = (pan.y - 200) / scale;
    const snapX = snapEnabled ? Math.round(worldX / snapVal) * snapVal : parseFloat(worldX.toFixed(1));
    const snapY = snapEnabled ? Math.round(worldY / snapVal) * snapVal : parseFloat(worldY.toFixed(1));

    const newId = `c-${Math.random().toString(36).substring(2, 6)}`;
    const newCouple: CoupleObject = {
      id: newId,
      name: `Couple ${couples.length + 1}`,
      x: snapX,
      y: snapY,
      magnitude: 40,
      direction: 'ccw'
    };
    pushState(pivot, forces, [...couples, newCouple]);
    setSelectedId(newId);
    setSelectedType('couple');
  };

  const handleAddDistLoad = (type: 'udl' | 'uvl') => {
    const scale = zoom * baseScale;
    const worldX = (300 - pan.x) / scale;
    const worldY = (pan.y - 200) / scale;
    const snapX = snapEnabled ? Math.round(worldX / snapVal) * snapVal : parseFloat(worldX.toFixed(1));
    const snapY = snapEnabled ? Math.round(worldY / snapVal) * snapVal : parseFloat(worldY.toFixed(1));

    const newId = `dl-${Math.random().toString(36).substring(2, 6)}`;
    const newDist: MomentDistLoad = {
      id: newId,
      name: `${type.toUpperCase()} ${distLoads.length + 1}`,
      x1: snapX,
      x2: snapX + 4,
      y: snapY,
      w1: 20,
      w2: type === 'udl' ? 20 : 40,
      type
    };
    pushState(pivot, forces, couples, [...distLoads, newDist], secondaryPivots);
    setSelectedId(newId);
    setSelectedType('distLoad');
  };

  const handleAddSecondaryPivot = () => {
    const scale = zoom * baseScale;
    const worldX = (300 - pan.x) / scale;
    const worldY = (pan.y - 200) / scale;
    const snapX = snapEnabled ? Math.round(worldX / snapVal) * snapVal : parseFloat(worldX.toFixed(1));
    const snapY = snapEnabled ? Math.round(worldY / snapVal) * snapVal : parseFloat(worldY.toFixed(1));

    const newId = `sp-${Math.random().toString(36).substring(2, 6)}`;
    const newSec: SecondaryPivot = {
      id: newId,
      name: `Point ${secondaryPivots.length + 1}`,
      x: snapX,
      y: snapY
    };
    pushState(pivot, forces, couples, distLoads, [...secondaryPivots, newSec]);
    setSelectedId(newId);
    setSelectedType('secondaryPivot');
  };

  // Drag start/move/end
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
      setSelectedType(null);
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
      const mouseWorldY = (pan.y - clientY) / activeScale;

      const dx = mouseWorldX - dragStartPos.x;
      const dy = mouseWorldY - dragStartPos.y;

      if (dragTarget.type === 'pivot' && dragStartPivotState) {
        let nx = dragStartPivotState.x + dx;
        let ny = dragStartPivotState.y + dy;
        if (snapEnabled) {
          nx = Math.round(nx / snapVal) * snapVal;
          ny = Math.round(ny / snapVal) * snapVal;
        }
        setPivot({ x: nx, y: ny });
      } else if (dragTarget.type === 'force-pos' && dragStartForceState) {
        let nx = dragStartForceState.x + dx;
        let ny = dragStartForceState.y + dy;
        if (snapEnabled) {
          nx = Math.round(nx / snapVal) * snapVal;
          ny = Math.round(ny / snapVal) * snapVal;
        }
        setForces(prev => prev.map(f => f.id === dragTarget.id ? { ...f, x: nx, y: ny } : f));
      } else if (dragTarget.type === 'force-rot' && dragStartForceState) {
        const targetForce = forces.find(f => f.id === dragTarget.id);
        if (targetForce) {
          const fdx = mouseWorldX - targetForce.x;
          const fdy = mouseWorldY - targetForce.y;
          let angleDeg = (Math.atan2(fdy, fdx) * 180) / Math.PI;
          if (angleDeg < 0) angleDeg += 360;
          if (snapEnabled) {
            angleDeg = Math.round(angleDeg / 15) * 15;
          } else {
            angleDeg = Math.round(angleDeg);
          }
          if (angleDeg >= 360) angleDeg -= 360;
          setForces(prev => prev.map(f => f.id === dragTarget.id ? { ...f, angle: angleDeg } : f));
        }
      } else if (dragTarget.type === 'couple-pos' && dragStartCoupleState) {
        let nx = dragStartCoupleState.x + dx;
        let ny = dragStartCoupleState.y + dy;
        if (snapEnabled) {
          nx = Math.round(nx / snapVal) * snapVal;
          ny = Math.round(ny / snapVal) * snapVal;
        }
        setCouples(prev => prev.map(c => c.id === dragTarget.id ? { ...c, x: nx, y: ny } : c));
      } else if (dragTarget.type === 'dist-pos' && dragStartDistState) {
        let nx1 = dragStartDistState.x1 + dx;
        let nx2 = dragStartDistState.x2 + dx;
        let ny = dragStartDistState.y + dy;
        if (snapEnabled) {
          nx1 = Math.round(nx1 / snapVal) * snapVal;
          nx2 = Math.round(nx2 / snapVal) * snapVal;
          ny = Math.round(ny / snapVal) * snapVal;
        }
        setDistLoads(prev => prev.map(d => d.id === dragTarget.id ? { ...d, x1: nx1, x2: nx2, y: ny } : d));
      } else if (dragTarget.type === 'dist-end' && dragStartDistState) {
        let nx2 = dragStartDistState.x2 + dx;
        if (snapEnabled) {
          nx2 = Math.round(nx2 / snapVal) * snapVal;
        }
        if (nx2 < dragStartDistState.x1 + 1) nx2 = dragStartDistState.x1 + 1;
        setDistLoads(prev => prev.map(d => d.id === dragTarget.id ? { ...d, x2: nx2 } : d));
      } else if (dragTarget.type === 'secondary-pos' && dragStartSecondaryState) {
        let nx = dragStartSecondaryState.x + dx;
        let ny = dragStartSecondaryState.y + dy;
        if (snapEnabled) {
          nx = Math.round(nx / snapVal) * snapVal;
          ny = Math.round(ny / snapVal) * snapVal;
        }
        setSecondaryPivots(prev => prev.map(p => p.id === dragTarget.id ? { ...p, x: nx, y: ny } : p));
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (dragTarget) {
      setDragTarget(null);
      setDragStartPivotState(null);
      setDragStartForceState(null);
      setDragStartCoupleState(null);
      setDragStartDistState(null);
      setDragStartSecondaryState(null);
      pushState(pivot, forces, couples, distLoads, secondaryPivots);
    }
  };

  const startDrag = (
    e: React.MouseEvent, 
    id: string, 
    type: 'pivot' | 'force-pos' | 'force-rot' | 'couple-pos' | 'dist-pos' | 'dist-end' | 'secondary-pos'
  ) => {
    e.stopPropagation();
    if (type === 'pivot') {
      setSelectedId('pivot');
      setSelectedType('pivot');
      setDragStartPivotState({ ...pivot });
    } else if (type.startsWith('force')) {
      setSelectedId(id);
      setSelectedType('force');
      const targetForce = forces.find(f => f.id === id);
      if (targetForce) setDragStartForceState({ ...targetForce });
    } else if (type === 'couple-pos') {
      setSelectedId(id);
      setSelectedType('couple');
      const targetCouple = couples.find(c => c.id === id);
      if (targetCouple) setDragStartCoupleState({ ...targetCouple });
    } else if (type.startsWith('dist')) {
      setSelectedId(id);
      setSelectedType('distLoad');
      const targetDist = distLoads.find(d => d.id === id);
      if (targetDist) setDragStartDistState({ ...targetDist });
    } else if (type === 'secondary-pos') {
      setSelectedId(id);
      setSelectedType('secondaryPivot');
      const targetSec = secondaryPivots.find(p => p.id === id);
      if (targetSec) setDragStartSecondaryState({ ...targetSec });
    }

    setDragTarget({ id, type });
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const activeScale = zoom * baseScale;
    const mouseWorldX = (clientX - pan.x) / activeScale;
    const mouseWorldY = (pan.y - clientY) / activeScale;
    setDragStartPos({ x: mouseWorldX, y: mouseWorldY });
  };
  const updateSelectedForce = (fields: Partial<MomentForceObject>) => {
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
    pushState(pivot, updated, couples, distLoads, secondaryPivots);
  };

  const updateSelectedCouple = (fields: Partial<CoupleObject>) => {
    if (!selectedId) return;
    const updated = couples.map(c => {
      if (c.id === selectedId) {
        let merged = { ...c, ...fields };
        if (merged.magnitude < 0.1) merged.magnitude = 0.1;
        return merged;
      }
      return c;
    });
    pushState(pivot, forces, updated, distLoads, secondaryPivots);
  };

  const updateSelectedDistLoad = (fields: Partial<MomentDistLoad>) => {
    if (!selectedId) return;
    const updated = distLoads.map(d => {
      if (d.id === selectedId) {
        let merged = { ...d, ...fields };
        if (merged.x2 < merged.x1 + 1) merged.x2 = merged.x1 + 1;
        return merged;
      }
      return d;
    });
    pushState(pivot, forces, couples, updated, secondaryPivots);
  };

  const updateSelectedSecondaryPivot = (fields: Partial<SecondaryPivot>) => {
    if (!selectedId) return;
    const updated = secondaryPivots.map(p => {
      if (p.id === selectedId) {
        return { ...p, ...fields };
      }
      return p;
    });
    pushState(pivot, forces, couples, distLoads, updated);
  };

  const handleDuplicate = () => {
    if (!selectedId || !selectedType) return;
    if (selectedType === 'force') {
      const target = forces.find(f => f.id === selectedId);
      if (!target) return;
      const copy: MomentForceObject = {
        ...target,
        id: `f-${Math.random().toString(36).substring(2, 6)}`,
        name: `${target.name} (Copy)`,
        x: target.x + 2,
        y: target.y + 2
      };
      pushState(pivot, [...forces, copy], couples, distLoads, secondaryPivots);
      setSelectedId(copy.id);
    } else if (selectedType === 'couple') {
      const target = couples.find(c => c.id === selectedId);
      if (!target) return;
      const copy: CoupleObject = {
        ...target,
        id: `c-${Math.random().toString(36).substring(2, 6)}`,
        name: `${target.name} (Copy)`,
        x: target.x + 2,
        y: target.y + 2
      };
      pushState(pivot, forces, [...couples, copy], distLoads, secondaryPivots);
      setSelectedId(copy.id);
    } else if (selectedType === 'distLoad') {
      const target = distLoads.find(d => d.id === selectedId);
      if (!target) return;
      const copy: MomentDistLoad = {
        ...target,
        id: `dl-${Math.random().toString(36).substring(2, 6)}`,
        name: `${target.name} (Copy)`,
        x1: target.x1 + 1,
        x2: target.x2 + 1,
        y: target.y + 1
      };
      pushState(pivot, forces, couples, [...distLoads, copy], secondaryPivots);
      setSelectedId(copy.id);
    } else if (selectedType === 'secondaryPivot') {
      const target = secondaryPivots.find(p => p.id === selectedId);
      if (!target) return;
      const copy: SecondaryPivot = {
        ...target,
        id: `sp-${Math.random().toString(36).substring(2, 6)}`,
        name: `${target.name} (Copy)`,
        x: target.x + 1.5,
        y: target.y + 1.5
      };
      pushState(pivot, forces, couples, distLoads, [...secondaryPivots, copy]);
      setSelectedId(copy.id);
    }
  };

  const handleDelete = () => {
    if (!selectedId || !selectedType) return;
    if (selectedType === 'force') {
      const next = forces.filter(f => f.id !== selectedId);
      pushState(pivot, next, couples, distLoads, secondaryPivots);
    } else if (selectedType === 'couple') {
      const next = couples.filter(c => c.id !== selectedId);
      pushState(pivot, forces, next, distLoads, secondaryPivots);
    } else if (selectedType === 'distLoad') {
      const next = distLoads.filter(d => d.id !== selectedId);
      pushState(pivot, forces, couples, next, secondaryPivots);
    } else if (selectedType === 'secondaryPivot') {
      const next = secondaryPivots.filter(p => p.id !== selectedId);
      pushState(pivot, forces, couples, distLoads, next);
    }
    setSelectedId(null);
    setSelectedType(null);
  };

  const handleReset = () => {
    pushState(initialPivot, initialForces, initialCouples, [], []);
    setSelectedId(null);
    setSelectedType(null);
    handleResetView();
  };

  const handleTryExample = () => {
    const exPivot = { x: 0, y: 0 };
    const exForces = [
      { id: 'mf1', name: 'Force A', x: 5, y: 2, magnitude: 100, angle: 90 },
      { id: 'mf2', name: 'Force B', x: 2, y: -4, magnitude: 80, angle: 30 }
    ];
    const exCouples = [
      { id: 'c1', name: 'Couple M', x: -3, y: 3, magnitude: 60, direction: 'ccw' as const }
    ];
    const exDists = [
      { id: 'exdl1', name: 'UDL 1', x1: -8, x2: -4, y: 2, w1: 30, w2: 30, type: 'udl' as const }
    ];
    const exSecs = [
      { id: 'exsp1', name: 'Point P', x: 4, y: 3 }
    ];
    pushState(exPivot, exForces, exCouples, exDists, exSecs);
    setSelectedId(null);
    setSelectedType(null);
    handleFitAll();
  };

  // Calculations
  // Calculations
  const calculatedMoments = useMemo(() => {
    const forceCalcs = forces.map(f => {
      const rx = f.x - pivot.x;
      const ry = f.y - pivot.y;
      const rad = (f.angle * Math.PI) / 180;
      const fx = f.magnitude * Math.cos(rad);
      const fy = f.magnitude * Math.sin(rad);
      
      const moment = rx * fy - ry * fx;
      const dPerp = f.magnitude > 0 ? Math.abs(moment) / f.magnitude : 0;
      
      return {
        ...f,
        rx,
        ry,
        fx,
        fy,
        moment,
        dPerp
      };
    });

    const coupleCalcs = couples.map(c => {
      const val = c.magnitude * (c.direction === 'ccw' ? 1 : -1);
      return {
        ...c,
        moment: val
      };
    });

    const distCalcs = distLoads.map(dl => {
      const len = dl.x2 - dl.x1;
      const totalF = ((dl.w1 + dl.w2) / 2) * len;
      const centroidOffset = dl.type === 'udl'
        ? len / 2
        : (len / 3) * ((dl.w1 + 2 * dl.w2) / (dl.w1 + dl.w2));
      const xEq = dl.x1 + centroidOffset;
      const yEq = dl.y;
      
      const fx = 0;
      const fy = -totalF;
      
      const rx = xEq - pivot.x;
      const ry = yEq - pivot.y;
      
      const moment = rx * fy - ry * fx;
      const dPerp = Math.abs(rx);

      return {
        ...dl,
        xEq,
        yEq,
        totalF,
        fx,
        fy,
        rx,
        ry,
        moment,
        dPerp
      };
    });

    const netForcesMoment = forceCalcs.reduce((sum, f) => sum + f.moment, 0);
    const netCouplesMoment = coupleCalcs.reduce((sum, c) => sum + c.moment, 0);
    const netDistsMoment = distCalcs.reduce((sum, d) => sum + d.moment, 0);
    const netMoment = netForcesMoment + netCouplesMoment + netDistsMoment;

    const secondaryPivotCalcs = secondaryPivots.map(sp => {
      const fMoments = forceCalcs.reduce((sum, f) => {
        const rx = f.x - sp.x;
        const ry = f.y - sp.y;
        return sum + (rx * f.fy - ry * f.fx);
      }, 0);
      const cMoments = coupleCalcs.reduce((sum, c) => sum + c.moment, 0);
      const dMoments = distCalcs.reduce((sum, d) => {
        const rx = d.xEq - sp.x;
        const ry = d.yEq - sp.y;
        return sum + (rx * d.fy - ry * d.fx);
      }, 0);
      const totalMoment = fMoments + cMoments + dMoments;
      return {
        ...sp,
        totalMoment,
        isCcw: totalMoment >= 0
      };
    });

    return {
      forceCalcs,
      coupleCalcs,
      distCalcs,
      netForcesMoment,
      netCouplesMoment,
      netDistsMoment,
      netMoment,
      isCcw: netMoment >= 0,
      secondaryPivotCalcs
    };
  }, [forces, couples, distLoads, secondaryPivots, pivot]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - MOMENTS SOLVER REPORT\n`;
    text += `======================================\n`;
    text += `PIVOT CENTER COORDS: (${pivot.x.toFixed(2)}, ${pivot.y.toFixed(2)}) m\n\n`;

    text += `INPUT FORCES:\n`;
    calculatedMoments.forceCalcs.forEach((f, idx) => {
      text += `- Force ${idx + 1}: Name = ${f.name}, Mag = ${f.magnitude} N, Angle = ${f.angle}°, Pos = (${f.x}, ${f.y}) m\n`;
      text += `  Rx, Ry to Pivot = (${f.rx.toFixed(2)}, ${f.ry.toFixed(2)}) m\n`;
      text += `  Fx, Fy Components = (${f.fx.toFixed(2)}, ${f.fy.toFixed(2)}) N\n`;
      text += `  Moment contribution: M = Rx * Fy - Ry * Fx = ${f.moment.toFixed(2)} N*m\n`;
      text += `  Perpendicular Distance d_perp = ${f.dPerp.toFixed(2)} m\n`;
    });

    if (calculatedMoments.distCalcs.length > 0) {
      text += `\nINPUT DISTRIBUTED LOADS (UDL/UVL):\n`;
      calculatedMoments.distCalcs.forEach((dl, idx) => {
        text += `- Load ${idx + 1}: Name = ${dl.name}, Type = ${dl.type.toUpperCase()}, Span = ${dl.x1}m to ${dl.x2}m (y = ${dl.y}m)\n`;
        text += `  Intensities: w1 = ${dl.w1} N/m, w2 = ${dl.w2} N/m\n`;
        text += `  Equivalent Point Force = ${dl.totalF.toFixed(2)} N acting at x_eq = ${dl.xEq.toFixed(2)}m\n`;
        text += `  Moment about Pivot = ${dl.moment.toFixed(2)} N*m (d_perp = ${dl.dPerp.toFixed(2)} m)\n`;
      });
    }

    if (calculatedMoments.coupleCalcs.length > 0) {
      text += `\nINPUT COUPLES / CONCENTRATED MOMENTS:\n`;
      calculatedMoments.coupleCalcs.forEach((c, idx) => {
        text += `- Couple ${idx + 1}: Name = ${c.name}, Mag = ${c.magnitude} N*m, Dir = ${c.direction.toUpperCase()} (${c.moment > 0 ? '+' : '-'} contribution)\n`;
      });
    }

    if (calculatedMoments.secondaryPivotCalcs.length > 0) {
      text += `\nNET MOMENTS ABOUT SECONDARY POINTS:\n`;
      calculatedMoments.secondaryPivotCalcs.forEach((sp) => {
        text += `- ${sp.name} at (${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}): Net Moment = ${sp.totalMoment.toFixed(2)} N*m (${sp.isCcw ? 'CCW' : 'CW'})\n`;
      });
    }

    text += `\nSUMMARY:\n`;
    text += `- Sum of Moments from Point Forces: ${calculatedMoments.netForcesMoment.toFixed(2)} N*m\n`;
    text += `- Sum of Moments from Distributed Loads: ${calculatedMoments.netDistsMoment.toFixed(2)} N*m\n`;
    text += `- Sum of Concentrated Couples: ${calculatedMoments.netCouplesMoment.toFixed(2)} N*m\n`;
    text += `- Net Moment about Pivot: ${calculatedMoments.netMoment.toFixed(2)} N*m (${calculatedMoments.isCcw ? 'Counter-Clockwise CCW' : 'Clockwise CW'})\n`;
    return text;
  }, [pivot, calculatedMoments]);

  // Grid Lines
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

  // Diagram SVG UI
  const activeScale = zoom * baseScale;
  const diagramUI = (
    <div className="w-full space-y-4">
      {/* Controls header */}
      <div className="flex flex-wrap items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-xl text-xs gap-2 shadow-sm">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setToolMode('select')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              toolMode === 'select'
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55'
            }`}
          >
            Select/Drag
          </button>
          <button
            onClick={() => setToolMode('pan')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              toolMode === 'pan'
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55'
            }`}
          >
            Pan Canvas
          </button>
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

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-1">
            <button onClick={() => setZoom(z => Math.min(10, z * 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Zoom In"><ZoomIn className="w-4 h-4" /></button>
            <button onClick={() => setZoom(z => Math.max(0.5, z / 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Zoom Out"><ZoomOut className="w-4 h-4" /></button>
            <button onClick={handleFitAll} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Fit Content"><Maximize className="w-4 h-4" /></button>
            <button onClick={handleResetView} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Reset View"><RotateCcw className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {/* SVG Container */}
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
          <defs>
            <marker id="arrow-force" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
            </marker>
          </defs>

          {/* Grid lines */}
          {gridLines.lines}
          {gridLines.labels}

          {/* Pivot Moment Centre */}
          {(() => {
            const px = pan.x + pivot.x * activeScale;
            const py = pan.y - pivot.y * activeScale;
            const isSelected = selectedId === 'pivot';
            return (
              <g>
                <circle
                  cx={px} cy={py} r="14"
                  fill="rgba(245, 158, 11, 0.15)"
                  stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3,2"
                />
                <circle
                  cx={px} cy={py} r="5"
                  className={`cursor-move stroke-white stroke-2 ${
                    isSelected ? 'fill-indigo-65' : 'fill-amber-500'
                  }`}
                  onMouseDown={(e) => startDrag(e, 'pivot', 'pivot')}
                />
                <text
                  x={px + 10} y={py - 10}
                  fontSize="10" fontWeight="bold"
                  className="fill-amber-600 dark:fill-amber-400 font-sans"
                >
                  Pivot O ({pivot.x}, {pivot.y})
                </text>
              </g>
            );
          })()}

          {/* Draw Force Vectors & Line of action / perpendicular distance */}
          {calculatedMoments.forceCalcs.map((f) => {
            const sx = pan.x + f.x * activeScale;
            const sy = pan.y - f.y * activeScale;

            const rad = (f.angle * Math.PI) / 180;
            const visualLen = 60;
            const ex = sx + visualLen * Math.cos(rad);
            const ey = sy - visualLen * Math.sin(rad);

            const isSelected = f.id === selectedId;

            // --- Perpendicular Distance math points ---
            const rx = f.x - pivot.x;
            const ry = f.y - pivot.y;
            const proj = rx * Math.cos(rad) + ry * Math.sin(rad);
            // Foot of perpendicular C
            const cxWorld = f.x - proj * Math.cos(rad);
            const cyWorld = f.y - proj * Math.sin(rad);
            const cx = pan.x + cxWorld * activeScale;
            const cy = pan.y - cyWorld * activeScale;

            const px = pan.x + pivot.x * activeScale;
            const py = pan.y - pivot.y * activeScale;

            // Line of Action extension bounds
            const extX1 = sx - 300 * Math.cos(rad);
            const extY1 = sy + 300 * Math.sin(rad);
            const extX2 = sx + 300 * Math.cos(rad);
            const extY2 = sy - 300 * Math.sin(rad);

            // Right Angle Square Marker
            let rightAnglePointsStr = '';
            if (isSelected && f.dPerp > 0.1) {
              const vx = px - cx;
              const vy = py - cy;
              const lenV = Math.sqrt(vx*vx + vy*vy);
              const ux = Math.cos(rad);
              const uy = -Math.sin(rad); // invert Y for SVG drawing

              if (lenV > 5) {
                const hux = vx / lenV;
                const huy = vy / lenV;
                const size = 10; // pixels
                // Points in screen pixels
                const p1x = cx + size * ux;
                const p1y = cy + size * uy;
                const p2x = cx + size * ux + size * hux;
                const p2y = cy + size * uy + size * huy;
                const p3x = cx + size * hux;
                const p3y = cy + size * huy;
                rightAnglePointsStr = `${cx},${cy} ${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y}`;
              }
            }

            return (
              <g key={f.id}>
                {/* Visual line of action and perpendicular distance line */}
                {isSelected && (
                  <>
                    {/* Line of Action */}
                    <line
                      x1={extX1} y1={extY1} x2={extX2} y2={extY2}
                      stroke="#94a3b8" strokeWidth="1" strokeDasharray="4,4"
                      opacity="0.7"
                    />
                    {/* Perpendicular Line */}
                    <line
                      x1={px} y1={py} x2={cx} y2={cy}
                      stroke="#f59e0b" strokeWidth="2" strokeDasharray="3,3"
                    />
                    {/* Right angle polygon indicator */}
                    {rightAnglePointsStr && (
                      <polygon
                        points={rightAnglePointsStr}
                        fill="none" stroke="#f59e0b" strokeWidth="1"
                        opacity="0.8"
                      />
                    )}
                    {/* dPerp Text label */}
                    <rect
                      x={(px + cx) / 2 - 25}
                      y={(py + cy) / 2 - 8}
                      width="50" height="15" rx="3"
                      fill="rgba(245, 158, 11, 0.9)"
                    />
                    <text
                      x={(px + cx) / 2}
                      y={(py + cy) / 2 + 3}
                      fontSize="9" fontWeight="bold" fill="#fff"
                      textAnchor="middle" className="font-mono"
                    >
                      d⊥={f.dPerp.toFixed(2)}m
                    </text>
                  </>
                )}

                {/* Force Arrow Line */}
                <line
                  x1={sx} y1={sy} x2={ex} y2={ey}
                  stroke={isSelected ? '#4f46e5' : '#6366f1'}
                  strokeWidth={isSelected ? 4.5 : 3}
                  markerEnd="url(#arrow-force)"
                  className="cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); setSelectedId(f.id); setSelectedType('force'); }}
                />

                {/* Force origin blue drag handle */}
                <circle
                  cx={sx} cy={sy} r="6"
                  className={`cursor-move stroke-white stroke-2 ${
                    isSelected ? 'fill-amber-500' : 'fill-blue-500'
                  }`}
                  onMouseDown={(e) => startDrag(e, f.id, 'force-pos')}
                />

                {/* Force tip green rotate handle */}
                {isSelected && (
                  <circle
                    cx={ex} cy={ey} r="5"
                    className="fill-emerald-500 stroke-white stroke-2 cursor-alias"
                    onMouseDown={(e) => startDrag(e, f.id, 'force-rot')}
                  />
                )}

                {/* Force Name tag */}
                {showLabels && (
                  <text
                    x={ex + 8 * Math.cos(rad)}
                    y={ey - 8 * Math.sin(rad) + 3}
                    fontSize="10" fontWeight="bold"
                    className="fill-slate-700 dark:fill-slate-300 font-sans"
                    textAnchor={Math.cos(rad) >= 0 ? 'start' : 'end'}
                  >
                    {f.name} ({f.magnitude} N)
                  </text>
                )}
              </g>
            );
          })}

          {/* Couples rendering */}
          {calculatedMoments.coupleCalcs.map((c) => {
            const cx = pan.x + c.x * activeScale;
            const cy = pan.y - c.y * activeScale;
            const isSelected = selectedId === c.id;

            // Draw couple curved arrow (circle arc)
            const rCircle = 22;
            const startAngle = 30;
            const endAngle = 320;
            const radStart = (startAngle * Math.PI) / 180;
            const radEnd = (endAngle * Math.PI) / 180;
            
            const x1 = cx + rCircle * Math.cos(radStart);
            const y1 = cy - rCircle * Math.sin(radStart);
            const x2 = cx + rCircle * Math.cos(radEnd);
            const y2 = cy - rCircle * Math.sin(radEnd);

            const isCCW = c.direction === 'ccw';
            
            // Path syntax for arc: A rx ry x-axis-rotation large-arc-flag sweep-flag x y
            // sweep-flag: 1 for CCW? Wait, in screen coordinate (y down), sweep 0 or 1 is opposite.
            // Let's draw CCW path (curves up from right)
            const pathStr = isCCW
              ? `M ${x1} ${y1} A ${rCircle} ${rCircle} 0 1 0 ${x2} ${y2}`
              : `M ${x2} ${y2} A ${rCircle} ${rCircle} 0 1 0 ${x1} ${y1}`;

            // Arrow head tip at end of arc path
            const arrowHeadAngle = isCCW ? endAngle + 90 : startAngle - 90;
            const arrowRad = (arrowHeadAngle * Math.PI) / 180;
            const tipX = isCCW ? x2 : x1;
            const tipY = isCCW ? y2 : y1;
            const tipEx = tipX + 8 * Math.cos(arrowRad);
            const tipEy = tipY - 8 * Math.sin(arrowRad);

            return (
              <g key={c.id}>
                {/* Arc path */}
                <path
                  d={pathStr}
                  fill="none"
                  stroke={isSelected ? '#c084fc' : '#a855f7'}
                  strokeWidth="2.5"
                  className="cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); setSelectedId(c.id); setSelectedType('couple'); }}
                />
                
                {/* Simple arrowhead triangle */}
                <polygon
                  points={`${tipX},${tipY} ${tipEx + 3 * Math.sin(arrowRad)},${tipEy + 3 * Math.cos(arrowRad)} ${tipEx - 3 * Math.sin(arrowRad)},${tipEy - 3 * Math.cos(arrowRad)}`}
                  fill={isSelected ? '#c084fc' : '#a855f7'}
                />

                {/* Center dot to drag couple */}
                <circle
                  cx={cx} cy={cy} r="5"
                  className={`cursor-move stroke-white stroke-2 ${
                    isSelected ? 'fill-amber-500' : 'fill-purple-500'
                  }`}
                  onMouseDown={(e) => startDrag(e, c.id, 'couple-pos')}
                  onClick={(e) => { e.stopPropagation(); setSelectedId(c.id); setSelectedType('couple'); }}
                />

                {/* Couple label */}
                {showLabels && (
                  <text
                    x={cx} y={cy - 28}
                    fontSize="9" fontWeight="bold"
                    className="fill-purple-600 dark:fill-purple-400 font-sans"
                    textAnchor="middle"
                  >
                    {c.name} ({c.magnitude} N·m {c.direction.toUpperCase()})
                  </text>
                )}
              </g>
            );
          })}

          {/* Shaded beam bar (Rigid Body) */}
          <line
            x1={pan.x - 15 * activeScale}
            y1={pan.y}
            x2={pan.x + 15 * activeScale}
            y2={pan.y}
            stroke="#64748b"
            strokeWidth="8"
            opacity="0.35"
            strokeLinecap="round"
          />

          {/* Distributed Loads rendering */}
          {calculatedMoments.distCalcs.map((dl) => {
            const sx1 = pan.x + dl.x1 * activeScale;
            const sx2 = pan.x + dl.x2 * activeScale;
            const sy = pan.y - dl.y * activeScale;
            const h1 = dl.w1 * 0.8;
            const h2 = dl.w2 * 0.8;
            const isSelected = selectedId === dl.id;

            // Draw 5 internal vertical arrows pointing down
            const numArrows = 5;
            const arrows: React.ReactNode[] = [];
            for (let i = 0; i < numArrows; i++) {
              const t = i / (numArrows - 1);
              const ax = sx1 + t * (sx2 - sx1);
              const ah = h1 + t * (h2 - h1);
              arrows.push(
                <line
                  key={i}
                  x1={ax} y1={sy - ah} x2={ax} y2={sy}
                  stroke={isSelected ? '#818cf8' : '#cbd5e1'} strokeWidth="1"
                  markerEnd="url(#arrow-force)"
                  opacity="0.65"
                />
              );
            }

            // Equivalent point force coords
            const eqX = pan.x + dl.xEq * activeScale;
            const eqY = sy;
            const eqEx = eqX;
            const eqEy = eqY + 45;

            return (
              <g key={dl.id} className="cursor-pointer" onClick={(e) => { e.stopPropagation(); setSelectedId(dl.id); setSelectedType('distLoad'); }}>
                {/* Distributed load area shaded polygon */}
                <polygon
                  points={`${sx1},${sy} ${sx2},${sy} ${sx2},${sy - h2} ${sx1},${sy - h1}`}
                  fill={isSelected ? 'rgba(99, 102, 241, 0.22)' : 'rgba(99, 102, 241, 0.12)'}
                  stroke={isSelected ? '#4f46e5' : '#6366f1'}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                
                {/* Tiny arrows */}
                {arrows}

                {/* Dashed equivalent point force vector */}
                {isSelected && (
                  <g>
                    <line
                      x1={eqX} y1={eqY} x2={eqEx} y2={eqEy}
                      stroke="#ef4444" strokeWidth="2.5" strokeDasharray="3,3"
                      markerEnd="url(#arrow-force)"
                    />
                    <circle cx={eqX} cy={eqY} r="4" fill="#ef4444" />
                    <text
                      x={eqX + 6} y={eqEy - 5}
                      fontSize="9.5" fontWeight="black"
                      className="fill-rose-600 dark:fill-rose-455 font-sans"
                    >
                      F_eq = {dl.totalF.toFixed(1)} N @ {dl.xEq.toFixed(1)}m
                    </text>
                  </g>
                )}

                {/* Left drag handle */}
                <circle
                  cx={sx1} cy={sy} r="6"
                  className={`cursor-move stroke-white stroke-2 ${
                    isSelected ? 'fill-amber-500' : 'fill-blue-500'
                  }`}
                  onMouseDown={(e) => startDrag(e, dl.id, 'dist-pos')}
                />

                {/* Right drag handle (resizer) */}
                <circle
                  cx={sx2} cy={sy} r="6"
                  className={`cursor-col-resize stroke-white stroke-2 ${
                    isSelected ? 'fill-emerald-500' : 'fill-teal-500'
                  }`}
                  onMouseDown={(e) => startDrag(e, dl.id, 'dist-end')}
                />

                {/* Load label */}
                {showLabels && (
                  <text
                    x={(sx1 + sx2) / 2} y={sy - Math.max(h1, h2) - 8}
                    fontSize="9.5" fontWeight="bold"
                    className="fill-indigo-600 dark:fill-indigo-400 font-sans"
                    textAnchor="middle"
                  >
                    {dl.name} ({dl.w1 === dl.w2 ? `${dl.w1} N/m` : `${dl.w1}-${dl.w2} N/m`})
                  </text>
                )}
              </g>
            );
          })}

          {/* Secondary Pivots rendering */}
          {calculatedMoments.secondaryPivotCalcs.map((sp) => {
            const cx = pan.x + sp.x * activeScale;
            const cy = pan.y - sp.y * activeScale;
            const isSelected = selectedId === sp.id;

            return (
              <g
                key={sp.id}
                className="cursor-move"
                onMouseDown={(e) => startDrag(e, sp.id, 'secondary-pos')}
                onClick={(e) => { e.stopPropagation(); setSelectedId(sp.id); setSelectedType('secondaryPivot'); }}
              >
                <circle
                  cx={cx} cy={cy} r="9"
                  fill="rgba(16, 185, 129, 0.15)"
                  stroke={isSelected ? '#10b981' : '#34d399'}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                <circle cx={cx} cy={cy} r="3" fill="#10b981" />
                <line x1={cx - 14} y1={cy} x2={cx + 14} y2={cy} stroke="#10b981" strokeWidth="1.2" />
                <line x1={cx} y1={cy - 14} x2={cx} y2={cy + 14} stroke="#10b981" strokeWidth="1.2" />
                
                {showLabels && (
                  <text
                    x={cx + 12} y={cy - 6}
                    fontSize="9" fontWeight="bold"
                    className="fill-emerald-600 dark:fill-emerald-400 font-sans font-mono"
                  >
                    {sp.name} ({sp.x}, {sp.y})
                  </text>
                )}
              </g>
            );
          })}

          {/* Net Resultant Moment Curved Direction Indicator */}
          {Math.abs(calculatedMoments.netMoment) > 0.05 && (
            (() => {
              const px = pan.x + pivot.x * activeScale;
              const py = pan.y - pivot.y * activeScale;
              const rDir = 32;
              const isNetCcw = calculatedMoments.isCcw;
              
              const arcStartX = px + rDir;
              const arcStartY = py;
              const arcEndX = px;
              const arcEndY = py - (isNetCcw ? rDir : -rDir);
              
              const sweepFlag = isNetCcw ? 0 : 1;
              const pathStr = `M ${arcStartX} ${arcStartY} A ${rDir} ${rDir} 0 0 ${sweepFlag} ${arcEndX} ${arcEndY}`;

              return (
                <g opacity="0.85">
                  <path
                    d={pathStr}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="3.5"
                    markerEnd="url(#arrow-force)"
                  />
                  <text
                    x={px + rDir / 2} y={py + (isNetCcw ? -rDir - 5 : rDir + 12)}
                    fontSize="9.5" fontWeight="black"
                    className="fill-amber-600 dark:fill-amber-400 font-sans"
                    textAnchor="middle"
                  >
                    ΣM = {calculatedMoments.netMoment.toFixed(1)} N·m
                  </text>
                </g>
              );
            })()
          )}
        </svg>

        <div className="absolute bottom-3 left-3 bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800 text-[10px] text-slate-500 font-mono shadow-sm pointer-events-none">
          Drag <span className="text-amber-500 font-bold">Orange dot</span> to move Pivot O | Drag <span className="text-blue-500 font-bold">Blue/Purple dots</span> to move objects
        </div>
      </div>
    </div>
  );

  // Result card UI
  const resultUI = (
    <div className="space-y-4">
      {/* CCW or CW Indicator */}
      <div className={`p-4 rounded-xl border text-center ${
        calculatedMoments.netMoment >= 0
          ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-400'
          : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-450'
      }`}>
        <span className="block text-xs font-bold uppercase tracking-wider">Net Rotational Tendency</span>
        <span className="text-xl font-black block mt-1 font-mono">
          M_net = {calculatedMoments.netMoment.toFixed(1)} N·m ({calculatedMoments.isCcw ? 'CCW / Counter-Clockwise' : 'CW / Clockwise'})
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
          <span className="block text-xs font-semibold text-slate-400">Sum of Force Moments</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
            {calculatedMoments.netForcesMoment.toFixed(1)} <span className="text-xs font-normal text-slate-400">N·m</span>
          </span>
        </div>
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
          <span className="block text-xs font-semibold text-slate-400">Sum of Applied Couples</span>
          <span className="text-2xl font-black text-purple-600 dark:text-purple-400 block mt-1 font-mono">
            {calculatedMoments.netCouplesMoment.toFixed(1)} <span className="text-xs font-normal text-slate-400">N·m</span>
          </span>
        </div>
      </div>
    </div>
  );

  // Solution walkthrough (Varignon's breakdown)
  const solutionUI = (
    <div className="space-y-4">
      {/* Table list of forces and moments */}
      <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/20">
              <th className="py-2.5 px-3">Object Name</th>
              <th className="py-2.5 px-3">Position (r_x, r_y)</th>
              <th className="py-2.5 px-3">Force (Fx, Fy)</th>
              <th className="py-2.5 px-3">Perp Dist (d⊥)</th>
              <th className="py-2.5 px-3">Moment (N·m)</th>
            </tr>
          </thead>
          <tbody>
            {/* Forces */}
            {calculatedMoments.forceCalcs.map(f => (
              <tr
                key={f.id}
                onClick={() => { setSelectedId(f.id); setSelectedType('force'); }}
                className={`border-b border-slate-100 dark:border-slate-850/50 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 cursor-pointer ${
                  selectedId === f.id ? 'bg-indigo-50/20 dark:bg-indigo-950/10 font-medium' : ''
                }`}
              >
                <td className="py-2.5 px-3 font-semibold text-slate-700 dark:text-slate-300">{f.name} (Force)</td>
                <td className="py-2.5 px-3 font-mono">{f.rx.toFixed(1)}, {f.ry.toFixed(1)} m</td>
                <td className="py-2.5 px-3 font-mono">{f.fx.toFixed(1)}, {f.fy.toFixed(1)} N</td>
                <td className="py-2.5 px-3 font-mono">{f.dPerp.toFixed(2)} m</td>
                <td className={`py-2.5 px-3 font-mono ${f.moment >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {f.moment.toFixed(1)} N·m
                </td>
              </tr>
            ))}

            {/* Couples */}
            {calculatedMoments.coupleCalcs.map(c => (
              <tr
                key={c.id}
                onClick={() => { setSelectedId(c.id); setSelectedType('couple'); }}
                className={`border-b border-slate-100 dark:border-slate-850/50 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 cursor-pointer ${
                  selectedId === c.id ? 'bg-indigo-50/20 dark:bg-indigo-950/10 font-medium' : ''
                }`}
              >
                <td className="py-2.5 px-3 font-semibold text-purple-700 dark:text-purple-400">{c.name} (Couple)</td>
                <td className="py-2.5 px-3">-</td>
                <td className="py-2.5 px-3">-</td>
                <td className="py-2.5 px-3">-</td>
                <td className={`py-2.5 px-3 font-mono ${c.moment >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {c.moment.toFixed(1)} N·m
                </td>
              </tr>
            ))}

            {/* Total Row */}
            <tr className="bg-slate-50 dark:bg-slate-900/50 font-bold border-t-2 border-slate-200 dark:border-slate-800">
              <td colSpan={4} className="py-2.5 px-3 text-slate-550 uppercase tracking-wider text-[10px]">Net Net Moment (ΣM_O)</td>
              <td className={`py-2.5 px-3 font-mono ${calculatedMoments.netMoment >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {calculatedMoments.netMoment.toFixed(1)} N·m
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* KaTeX breakdown */}
      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-4 text-xs">
        <span className="block font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px]">
          Varignon's Theorem & Vector Calculations
        </span>

        <p className="text-slate-500">
          The moment of each force is computed vectorially about Pivot <Latex formula={String.raw`O(${pivot.x}, ${pivot.y})`} />:
          <Latex formula={String.raw`M_{O,i} = r_{ix}F_{iy} - r_{iy}F_{ix} \quad \text{or} \quad M = \pm F \cdot d_\perp`} block />
        </p>

        {calculatedMoments.forceCalcs.map((f) => (
          <div key={f.id} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
            <span className="block font-semibold text-slate-700 dark:text-slate-300">{f.name}:</span>
            <div>Position vector: <Latex formula={String.raw`\vec{r} = (${f.x} - ${pivot.x})\hat{i} + (${f.y} - ${pivot.y})\hat{j} = ${f.rx.toFixed(1)}\hat{i} + ${f.ry.toFixed(1)}\hat{j}`} /></div>
            <div>Force components: <Latex formula={String.raw`\vec{F} = ${f.fx.toFixed(1)}\hat{i} + ${f.fy.toFixed(1)}\hat{j}`} /></div>
            <div>Cross Product: <Latex formula={String.raw`M = (${f.rx.toFixed(1)})(${f.fy.toFixed(1)}) - (${f.ry.toFixed(1)})(${f.fx.toFixed(1)}) = ${f.moment.toFixed(2)} \text{ N}\cdot\text{m}`} /></div>
            <div>Perpendicular distance: <Latex formula={String.raw`d_\perp = \frac{|${f.moment.toFixed(2)}|}{${f.magnitude}} = ${f.dPerp.toFixed(2)} \text{ m}`} /></div>
          </div>
        ))}

        {calculatedMoments.distCalcs.map((dl) => (
          <div key={dl.id} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
            <span className="block font-semibold text-sky-600 dark:text-sky-400">{dl.name} ({dl.type.toUpperCase()}):</span>
            <div>Span length: <Latex formula={String.raw`L = ${dl.x2} - ${dl.x1} = ${(dl.x2 - dl.x1).toFixed(1)} \text{ m}`} /></div>
            <div>Equivalent Point Force: <Latex formula={String.raw`F_{\text{eq}} = \frac{w_1 + w_2}{2} L = \frac{${dl.w1} + ${dl.w2}}{2} (${(dl.x2 - dl.x1).toFixed(1)}) = ${dl.totalF.toFixed(1)} \text{ N}`} /></div>
            <div>Centroid X: <Latex formula={dl.type === 'udl'
              ? String.raw`x_{\text{eq}} = \frac{x_1 + x_2}{2} = \frac{${dl.x1} + ${dl.x2}}{2} = ${dl.xEq.toFixed(2)} \text{ m}`
              : String.raw`x_{\text{eq}} = x_1 + \frac{L}{3}\left(\frac{w_1 + 2w_2}{w_1 + w_2}\right) = ${dl.x1} + \frac{${(dl.x2 - dl.x1).toFixed(1)}}{3}\left(\frac{${dl.w1} + 2\cdot${dl.w2}}{${dl.w1} + ${dl.w2}}\right) = ${dl.xEq.toFixed(2)} \text{ m}`}
            /></div>
            <div>Moment about Pivot: <Latex formula={String.raw`M = (x_{\text{eq}} - x_O)F_{\text{eq},y} = (${dl.xEq.toFixed(2)} - ${pivot.x})(-${dl.totalF.toFixed(1)}) = ${dl.moment.toFixed(2)} \text{ N}\cdot\text{m}`} /></div>
          </div>
        ))}

        {calculatedMoments.secondaryPivotCalcs.map((sp) => (
          <div key={sp.id} className="p-3 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-250 dark:border-emerald-900 rounded-lg space-y-1">
            <span className="block font-semibold text-emerald-600 dark:text-emerald-450">Moment about Secondary Point {sp.name} at ({sp.x}, {sp.y}):</span>
            <Latex formula={String.raw`\Sigma M_{${sp.name}} = ${sp.totalMoment.toFixed(2)} \text{ N}\cdot\text{m} \quad \left(\text{${sp.isCcw ? 'CCW' : 'CW'}}\right)`} block />
          </div>
        ))}

        <div className="pt-2 border-t border-slate-200 dark:border-slate-850">
          <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">Summing Net Systems:</span>
          <Latex formula={String.raw`M_{\text{net}} = \Sigma M_{\text{forces}} + \Sigma M_{\text{distributed}} + \Sigma M_{\text{couples}}`} block />
          <Latex formula={String.raw`M_{\text{net}} = ${calculatedMoments.netForcesMoment.toFixed(1)} + (${calculatedMoments.netDistsMoment.toFixed(1)}) + (${calculatedMoments.netCouplesMoment.toFixed(1)}) = ${calculatedMoments.netMoment.toFixed(1)} \text{ N}\cdot\text{m}`} block />
        </div>
      </div>
    </div>
  );

  const theoryUI = (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>
        The <strong>Moment of a Force</strong> (or Torque) measures the tendency of a force to cause a body to rotate about a specific point or axis (the moment centre).
      </p>
      <p>
        <strong>Vector Formulation:</strong> In 2D, the moment vector is normal to the page and computed using the cross product:
      </p>
      <Latex formula={String.raw`\vec{M}_O = \vec{r} \times \vec{F} = (r_x F_y - r_y F_x)\hat{k}`} block />
      <p>
        Where r is the position vector from Pivot O to the force's application point, and F is the force vector.
      </p>
      <p>
        <strong>Varignon's Theorem:</strong> States that the moment of any coplanar force system about a point is equal to the algebraic sum of the moments of the individual force components about that same point.
      </p>
      <p>
        <strong>Pure Couples:</strong> A couple is formed by two parallel forces that are equal in magnitude, opposite in direction, and do not share a line of action. It produces a pure rotation of magnitude $C = F \cdot d$, which is constant regardless of the reference moment centre.
      </p>
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">Moment About Pivot:</span>
        <Latex formula={String.raw`M_O = r_x F_y - r_y F_x`} />
        <br />
        <Latex formula={String.raw`M = \pm F \cdot d_{\perp}`} />
      </div>
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">Position Vector:</span>
        <Latex formula={String.raw`r_x = x_{\text{force}} - x_{\text{pivot}}, \quad r_y = y_{\text{force}} - y_{\text{pivot}}`} />
      </div>
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-400 font-semibold mb-1">Sign Convention:</span>
        <div>Counter-Clockwise (CCW): <Latex formula={String.raw`+`} /> (Positive)</div>
        <div>Clockwise (CW): <Latex formula={String.raw`-`} /> (Negative)</div>
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Moments"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={diagramUI}
      solution={solutionUI}
      result={resultUI}
      onReset={handleReset}
      exportContent={exportContent}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.moments?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.moments?.map((app) => (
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
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Objects Panel</h3>
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={handleAddForce}
              className="flex items-center gap-0.5 px-2 py-1 text-[10px] bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg transition-colors font-semibold"
              title="Add Force Vector"
            >
              <Plus className="w-3 h-3" />
              Force
            </button>
            <button
              onClick={handleAddCouple}
              className="flex items-center gap-0.5 px-2 py-1 text-[10px] bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-semibold"
              title="Add Couple Moment"
            >
              <Plus className="w-3 h-3" />
              Couple
            </button>
            <button
              onClick={() => handleAddDistLoad('udl')}
              className="flex items-center gap-0.5 px-2 py-1 text-[10px] bg-sky-600 hover:bg-sky-700 text-white rounded-lg transition-colors font-semibold"
              title="Add Uniformly Distributed Load"
            >
              <Plus className="w-3 h-3" />
              UDL
            </button>
            <button
              onClick={() => handleAddDistLoad('uvl')}
              className="flex items-center gap-0.5 px-2 py-1 text-[10px] bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors font-semibold"
              title="Add Uniformly Varying Load"
            >
              <Plus className="w-3 h-3" />
              UVL
            </button>
            <button
              onClick={handleAddSecondaryPivot}
              className="flex items-center gap-0.5 px-2 py-1 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors font-semibold"
              title="Add Moment Point Target"
            >
              <Plus className="w-3 h-3" />
              +Point
            </button>
          </div>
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
            className="py-1 px-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 font-semibold transition-colors flex items-center justify-center text-slate-600 dark:text-slate-400"
          >
            Reset
          </button>
        </div>

        {/* Elements list */}
        <div className="space-y-1.5 max-h-[170px] overflow-y-auto pr-1">
          {/* Pivot listing */}
          <div
            onClick={() => { setSelectedId('pivot'); setSelectedType('pivot'); }}
            className={`p-2 rounded-lg border text-left cursor-pointer transition-colors text-xs ${
              selectedId === 'pivot'
                ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                : 'bg-white dark:bg-slate-900 border-slate-250/60 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-bold">Pivot Center O</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
              Coordinates: ({pivot.x.toFixed(1)}, {pivot.y.toFixed(1)}) m
            </div>
          </div>

          {/* Forces listing */}
          {forces.map(f => {
            const isSelected = selectedId === f.id;
            return (
              <div
                key={f.id}
                onClick={() => { setSelectedId(f.id); setSelectedType('force'); }}
                className={`p-2 rounded-lg border text-left cursor-pointer transition-colors text-xs ${
                  isSelected
                    ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200'
                    : 'bg-white dark:bg-slate-900 border-slate-200/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">{f.name}</span>
                  <div className="flex gap-1">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedId(f.id); setSelectedType('force'); handleDuplicate(); }} className="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400"><Copy className="w-3 h-3" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setSelectedId(f.id); setSelectedType('force'); handleDelete(); }} className="p-0.5 hover:bg-red-50 dark:hover:bg-red-950/20 rounded text-slate-400"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-400 font-mono">
                  <div>F = {f.magnitude} N @ {f.angle}°</div>
                  <div>At ({f.x.toFixed(1)}, {f.y.toFixed(1)})m</div>
                </div>
              </div>
            );
          })}

          {/* Couples listing */}
          {couples.map(c => {
            const isSelected = selectedId === c.id;
            return (
              <div
                key={c.id}
                onClick={() => { setSelectedId(c.id); setSelectedType('couple'); }}
                className={`p-2 rounded-lg border text-left cursor-pointer transition-colors text-xs ${
                  isSelected
                    ? 'bg-purple-50/40 dark:bg-purple-950/20 border-purple-200'
                    : 'bg-white dark:bg-slate-900 border-slate-200/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-purple-700 dark:text-purple-400">{c.name}</span>
                  <div className="flex gap-1">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedId(c.id); setSelectedType('couple'); handleDuplicate(); }} className="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400"><Copy className="w-3 h-3" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setSelectedId(c.id); setSelectedType('couple'); handleDelete(); }} className="p-0.5 hover:bg-red-50 dark:hover:bg-red-950/20 rounded text-slate-400"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-400 font-mono">
                  <div>M = {c.magnitude} N·m</div>
                  <div>Dir: {c.direction.toUpperCase()}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected properties editing */}
        {selectedId ? (
          (() => {
            if (selectedId === 'pivot') {
              return (
                <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-2 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">Pivot Coordinates</span>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">X (m)</label>
                      <input 
                        type="number" step="0.5" value={pivot.x}
                        onChange={(e) => { const val = parseFloat(e.target.value) || 0; setPivot(p => ({ ...p, x: val })); pushState({ ...pivot, x: val }, forces, couples); }}
                        className="w-full px-2 py-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">Y (m)</label>
                      <input 
                        type="number" step="0.5" value={pivot.y}
                        onChange={(e) => { const val = parseFloat(e.target.value) || 0; setPivot(p => ({ ...p, y: val })); pushState({ ...pivot, y: val }, forces, couples); }}
                        className="w-full px-2 py-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            if (selectedType === 'force') {
              const force = forces.find(f => f.id === selectedId);
              if (!force) return null;
              return (
                <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-2.5 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">Edit Force Vector</span>
                  <div>
                    <label className="block text-[10px] text-slate-500">Label Name</label>
                    <input 
                      type="text" value={force.name} onChange={(e) => updateSelectedForce({ name: e.target.value })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">Magnitude (N)</label>
                      <input 
                        type="number" min="0.1" step="5" value={force.magnitude}
                        onChange={(e) => updateSelectedForce({ magnitude: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Angle (θ°)</label>
                      <input 
                        type="number" min="0" max="360" step="5" value={force.angle}
                        onChange={(e) => updateSelectedForce({ angle: Math.max(0, Math.min(360, parseFloat(e.target.value) || 0)) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">Position X (m)</label>
                      <input 
                        type="number" step="0.5" value={force.x}
                        onChange={(e) => updateSelectedForce({ x: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Position Y (m)</label>
                      <input 
                        type="number" step="0.5" value={force.y}
                        onChange={(e) => updateSelectedForce({ y: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            if (selectedType === 'couple') {
              const couple = couples.find(c => c.id === selectedId);
              if (!couple) return null;
              return (
                <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-2.5 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">Edit Couple Moment</span>
                  <div>
                    <label className="block text-[10px] text-slate-500">Label Name</label>
                    <input 
                      type="text" value={couple.name} onChange={(e) => updateSelectedCouple({ name: e.target.value })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">Moment (N·m)</label>
                      <input 
                        type="number" min="0.1" step="5" value={couple.magnitude}
                        onChange={(e) => updateSelectedCouple({ magnitude: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Direction</label>
                      <select 
                        value={couple.direction} onChange={(e) => updateSelectedCouple({ direction: e.target.value as 'cw' | 'ccw' })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none font-sans text-xs h-7"
                      >
                        <option value="ccw">CCW (Positive)</option>
                        <option value="cw">CW (Negative)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">Position X (m)</label>
                      <input 
                        type="number" step="0.5" value={couple.x}
                        onChange={(e) => updateSelectedCouple({ x: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Position Y (m)</label>
                      <input 
                        type="number" step="0.5" value={couple.y}
                        onChange={(e) => updateSelectedCouple({ y: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            if (selectedType === 'distLoad') {
              const dl = distLoads.find(d => d.id === selectedId);
              if (!dl) return null;
              return (
                <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-2.5 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">
                    Edit Distributed Load ({dl.type.toUpperCase()})
                  </span>
                  <div>
                    <label className="block text-[10px] text-slate-500">Label Name</label>
                    <input 
                      type="text" value={dl.name} onChange={(e) => updateSelectedDistLoad({ name: e.target.value })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">w1 (N/m)</label>
                      <input 
                        type="number" min="0" step="5" value={dl.w1}
                        onChange={(e) => updateSelectedDistLoad({ w1: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">w2 (N/m)</label>
                      <input 
                        type="number" min="0" step="5" value={dl.w2}
                        onChange={(e) => updateSelectedDistLoad({ w2: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">Start X (m)</label>
                      <input 
                        type="number" step="0.5" value={dl.x1}
                        onChange={(e) => updateSelectedDistLoad({ x1: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">End X (m)</label>
                      <input 
                        type="number" step="0.5" value={dl.x2}
                        onChange={(e) => updateSelectedDistLoad({ x2: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-mono">Y position (m)</label>
                    <input 
                      type="number" step="0.5" value={dl.y}
                      onChange={(e) => updateSelectedDistLoad({ y: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>
                </div>
              );
            }

            if (selectedType === 'secondaryPivot') {
              const sp = secondaryPivots.find(p => p.id === selectedId);
              if (!sp) return null;
              return (
                <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl space-y-2.5 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">
                    Edit Moment Center Point
                  </span>
                  <div>
                    <label className="block text-[10px] text-slate-500">Label Name</label>
                    <input 
                      type="text" value={sp.name} onChange={(e) => updateSelectedSecondaryPivot({ name: e.target.value })}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <label className="block text-[10px] text-slate-500">Coord X (m)</label>
                      <input 
                        type="number" step="0.5" value={sp.x}
                        onChange={(e) => updateSelectedSecondaryPivot({ x: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Coord Y (m)</label>
                      <input 
                        type="number" step="0.5" value={sp.y}
                        onChange={(e) => updateSelectedSecondaryPivot({ y: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            return null;
          })()
        ) : (
          <div className="p-3 bg-slate-100/50 dark:bg-slate-950/50 rounded-xl border border-slate-200/40 dark:border-slate-900/50 text-[11px] text-slate-400 text-center flex flex-col items-center justify-center gap-1.5 min-h-[120px]">
            <HelpCircle className="w-5 h-5 text-slate-300 dark:text-slate-700" />
            <div>
              <span className="font-semibold block text-slate-550">No Element Selected</span>
              <span>Click on any Force, Couple, UDL/UVL, Point, or Pivot on the canvas or panel to edit properties.</span>
            </div>
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
