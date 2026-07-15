import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { 
  Trash2, Copy, Undo, Redo, ZoomIn, ZoomOut, Maximize, 
  Layers, Plus, RotateCcw, AlertTriangle, HelpCircle
} from 'lucide-react';

// Canvas Object interface
export interface CanvasObject {
  id: string;
  type: 
    | 'rectangle' 
    | 'square' 
    | 'triangle' 
    | 'circle' 
    | 'semicircle' 
    | 'quartercircle' 
    | 'circularsector'
    | 'trapezium' 
    | 't-section' 
    | 'i-section' 
    | 'l-section' 
    | 'c-section';
  name: string;
  mode: 'solid' | 'hole';
  x: number; // world x (cm)
  y: number; // world y (cm)
  rotation: number; // degrees
  width?: number;
  height?: number;
  radius?: number;
  topBase?: number;
  botBase?: number;
  flangeW?: number;
  flangeT?: number;
  webH?: number;
  webT?: number;
  topFlangeW?: number;
  topFlangeT?: number;
  botFlangeW?: number;
  botFlangeT?: number;
  thickness?: number;
}

interface Point2D {
  x: number;
  y: number;
}

interface CentroidResult {
  area: number;
  xLocal: number;
  yLocal: number;
}

// Bounding box corners in local coords
export function getShapeWorldCorners(shape: CanvasObject): Point2D[] {
  let localCorners: Point2D[] = [];
  
  switch (shape.type) {
    case 'rectangle': {
      const w = shape.width || 10;
      const h = shape.height || 6;
      localCorners = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h }
      ];
      break;
    }
    case 'square': {
      const s = shape.width || 8;
      localCorners = [
        { x: 0, y: 0 },
        { x: s, y: 0 },
        { x: s, y: s },
        { x: 0, y: s }
      ];
      break;
    }
    case 'triangle': {
      const b = shape.width || 10;
      const h = shape.height || 6;
      localCorners = [
        { x: 0, y: 0 },
        { x: b, y: 0 },
        { x: 0, y: h }
      ];
      break;
    }
    case 'circle': {
      const r = shape.radius || 5;
      localCorners = [
        { x: -r, y: -r },
        { x: r, y: -r },
        { x: r, y: r },
        { x: -r, y: r }
      ];
      break;
    }
    case 'semicircle': {
      const r = shape.radius || 5;
      localCorners = [
        { x: -r, y: 0 },
        { x: r, y: 0 },
        { x: r, y: r },
        { x: -r, y: r }
      ];
      break;
    }
    case 'quartercircle': {
      const r = shape.radius || 5;
      localCorners = [
        { x: 0, y: 0 },
        { x: r, y: 0 },
        { x: r, y: r },
        { x: 0, y: r }
      ];
      break;
    }
    case 'circularsector': {
      const r = shape.radius || 5;
      const theta = shape.topBase || 60;
      const alpha = (theta / 2) * Math.PI / 180;
      const halfW = r * Math.sin(alpha);
      localCorners = [
        { x: -halfW, y: 0 },
        { x: halfW, y: 0 },
        { x: halfW, y: r },
        { x: -halfW, y: r }
      ];
      break;
    }
    case 'trapezium': {
      const b = shape.botBase || 12;
      const a = shape.topBase || 6;
      const h = shape.height || 8;
      localCorners = [
        { x: 0, y: 0 },
        { x: b, y: 0 },
        { x: (b - a) / 2 + a, y: h },
        { x: (b - a) / 2, y: h }
      ];
      break;
    }
    case 't-section': {
      const fw = shape.flangeW || 12;
      const ft = shape.flangeT || 2;
      const wh = shape.webH || 10;
      localCorners = [
        { x: -fw / 2, y: 0 },
        { x: fw / 2, y: 0 },
        { x: fw / 2, y: wh + ft },
        { x: -fw / 2, y: wh + ft }
      ];
      break;
    }
    case 'i-section': {
      const tfw = shape.topFlangeW || 12;
      const tft = shape.topFlangeT || 2;
      const wh = shape.webH || 10;
      const bfw = shape.botFlangeW || 12;
      const bft = shape.botFlangeT || 2;
      const maxW = Math.max(tfw, bfw);
      localCorners = [
        { x: -maxW / 2, y: 0 },
        { x: maxW / 2, y: 0 },
        { x: maxW / 2, y: bft + wh + tft },
        { x: -maxW / 2, y: bft + wh + tft }
      ];
      break;
    }
    case 'l-section': {
      const w = shape.width || 10;
      const h = shape.height || 10;
      localCorners = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h }
      ];
      break;
    }
    case 'c-section': {
      const w = shape.width || 10;
      const h = shape.height || 10;
      localCorners = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h }
      ];
      break;
    }
  }
  
  const rad = (shape.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  
  return localCorners.map(p => ({
    x: shape.x + p.x * cos - p.y * sin,
    y: shape.y + p.x * sin + p.y * cos
  }));
}

// Calculate area & local centroids
export function calculateLocalCentroid(shape: CanvasObject): CentroidResult {
  switch (shape.type) {
    case 'rectangle': {
      const w = shape.width || 10;
      const h = shape.height || 6;
      return {
        area: w * h,
        xLocal: w / 2,
        yLocal: h / 2,
      };
    }
    case 'square': {
      const s = shape.width || 8;
      return {
        area: s * s,
        xLocal: s / 2,
        yLocal: s / 2,
      };
    }
    case 'triangle': {
      const b = shape.width || 10;
      const h = shape.height || 6;
      return {
        area: 0.5 * b * h,
        xLocal: b / 3,
        yLocal: h / 3,
      };
    }
    case 'circle': {
      const r = shape.radius || 5;
      return {
        area: Math.PI * r * r,
        xLocal: 0,
        yLocal: 0,
      };
    }
    case 'semicircle': {
      const r = shape.radius || 5;
      return {
        area: 0.5 * Math.PI * r * r,
        xLocal: 0,
        yLocal: (4 * r) / (3 * Math.PI),
      };
    }
    case 'quartercircle': {
      const r = shape.radius || 5;
      return {
        area: 0.25 * Math.PI * r * r,
        xLocal: (4 * r) / (3 * Math.PI),
        yLocal: (4 * r) / (3 * Math.PI),
      };
    }
    case 'circularsector': {
      const r = shape.radius || 5;
      const theta = shape.topBase || 60;
      const alpha = (theta / 2) * Math.PI / 180;
      const area = r * r * alpha;
      const xLocal = 0;
      const yLocal = alpha > 0 ? (2 * r * Math.sin(alpha)) / (3 * alpha) : 0;
      return {
        area,
        xLocal,
        yLocal,
      };
    }
    case 'trapezium': {
      const b = shape.botBase || 12;
      const a = shape.topBase || 6;
      const h = shape.height || 8;
      return {
        area: 0.5 * (a + b) * h,
        xLocal: b / 2,
        yLocal: (h * (2 * a + b)) / (3 * (a + b)),
      };
    }
    case 't-section': {
      const fw = shape.flangeW || 12;
      const ft = shape.flangeT || 2;
      const wh = shape.webH || 10;
      const wt = shape.webT || 2;
      const Aw = wt * wh;
      const Af = fw * ft;
      const yw = wh / 2;
      const yf = wh + ft / 2;
      return {
        area: Aw + Af,
        xLocal: 0,
        yLocal: (Aw * yw + Af * yf) / (Aw + Af),
      };
    }
    case 'i-section': {
      const tfw = shape.topFlangeW || 12;
      const tft = shape.topFlangeT || 2;
      const wh = shape.webH || 10;
      const wt = shape.webT || 2;
      const bfw = shape.botFlangeW || 12;
      const bft = shape.botFlangeT || 2;
      const Abf = bfw * bft;
      const Aw = wt * wh;
      const Atf = tfw * tft;
      const ybf = bft / 2;
      const yw = bft + wh / 2;
      const ytf = bft + wh + tft / 2;
      return {
        area: Abf + Aw + Atf,
        xLocal: 0,
        yLocal: (Abf * ybf + Aw * yw + Atf * ytf) / (Abf + Aw + Atf),
      };
    }
    case 'l-section': {
      const w = shape.width || 10;
      const h = shape.height || 10;
      const t = shape.thickness || 2;
      const Av = t * h;
      const Ah = (w - t) * t;
      return {
        area: Av + Ah,
        xLocal: (Av * (t / 2) + Ah * ((w + t) / 2)) / (Av + Ah),
        yLocal: (Av * (h / 2) + Ah * (t / 2)) / (Av + Ah),
      };
    }
    case 'c-section': {
      const w = shape.width || 10;
      const h = shape.height || 10;
      const t = shape.thickness || 2;
      const Av = t * h;
      const Aflanges = 2 * (w - t) * t;
      return {
        area: Av + Aflanges,
        xLocal: (Av * (t / 2) + Aflanges * ((w + t) / 2)) / (Av + Aflanges),
        yLocal: h / 2,
      };
    }
  }
}

export const Centroid: React.FC = () => {
  // Initial Shapes State - pre-loads a classic composite shape: rectangle with triangle and circular hole
  const initialShapes: CanvasObject[] = [
    {
      id: 'rect-1',
      type: 'rectangle',
      name: 'Rect 1',
      mode: 'solid',
      x: 0,
      y: 0,
      rotation: 0,
      width: 12,
      height: 8
    },
    {
      id: 'tri-1',
      type: 'triangle',
      name: 'Tri 1',
      mode: 'solid',
      x: 12,
      y: 0,
      rotation: 0,
      width: 6,
      height: 8
    },
    {
      id: 'hole-1',
      type: 'circle',
      name: 'Hole 1',
      mode: 'hole',
      x: 6,
      y: 4,
      rotation: 0,
      radius: 2
    }
  ];

  const [shapes, setShapes] = useState<CanvasObject[]>(initialShapes);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  // History tracking for undo/redo
  const [history, setHistory] = useState<CanvasObject[][]>([initialShapes]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // View state
  const [pan, setPan] = useState({ x: 200, y: 260 });
  const [zoom, setZoom] = useState(2.5);
  const [toolMode, setToolMode] = useState<'select' | 'pan'>('select');
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  
  const baseScale = 5; // Pixels per unit at zoom = 1.0
  const snapVal = 1;   // Grid snapping size in world units
  
  // Panning & dragging helper states
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggedObjectId, setDraggedObjectId] = useState<string | null>(null);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [dragStartObjectPos, setDragStartObjectPos] = useState({ x: 0, y: 0 });

  // Handle undo/redo state pushing
  const pushState = (newShapes: CanvasObject[]) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    setHistory([...nextHistory, newShapes]);
    setHistoryIndex(nextHistory.length);
    setShapes(newShapes);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setShapes(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setShapes(history[historyIndex + 1]);
    }
  };

  // Keyboard support (Delete & Shortcuts)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }
      
      // Delete shape
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        const newShapes = shapes.filter(s => s.id !== selectedId);
        pushState(newShapes);
        setSelectedId(null);
      }
      
      // Undo (Ctrl+Z)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
      
      // Redo (Ctrl+Y)
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shapes, selectedId, historyIndex, history]);

  // Zoom by mouse wheel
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

  // Reset view
  const handleResetView = () => {
    setPan({ x: 200, y: 260 });
    setZoom(2.5);
  };

  // Fit View
  const handleFitAll = () => {
    if (shapes.length === 0) {
      handleResetView();
      return;
    }
    
    let wXMin = Infinity;
    let wXMax = -Infinity;
    let wYMin = Infinity;
    let wYMax = -Infinity;
    
    shapes.forEach(shape => {
      const corners = getShapeWorldCorners(shape);
      corners.forEach(p => {
        if (p.x < wXMin) wXMin = p.x;
        if (p.x > wXMax) wXMax = p.x;
        if (p.y < wYMin) wYMin = p.y;
        if (p.y > wYMax) wYMax = p.y;
      });
    });
    
    const W = wXMax - wXMin;
    const H = wYMax - wYMin;
    
    if (W <= 0 || H <= 0) {
      handleResetView();
      return;
    }
    
    // Fit area sizes
    const scaleW = 450 / W;
    const scaleH = 260 / H;
    const newScale = Math.min(scaleW, scaleH);
    const newZoom = Math.min(10, Math.max(0.5, newScale / baseScale));
    
    const activeScale = newZoom * baseScale;
    const wXMid = (wXMin + wXMax) / 2;
    const wYMid = (wYMin + wYMax) / 2;
    
    setPan({
      x: 300 - wXMid * activeScale,
      y: 200 + wYMid * activeScale
    });
    setZoom(newZoom);
  };

  // Add a shape in the center of the current view
  const handleAddShape = (type: CanvasObject['type']) => {
    const scale = zoom * baseScale;
    const worldCenterX = (300 - pan.x) / scale;
    const worldCenterY = (pan.y - 200) / scale;
    
    // Snap to grid
    const posX = snapEnabled ? Math.round(worldCenterX / snapVal) * snapVal : parseFloat(worldCenterX.toFixed(1));
    const posY = snapEnabled ? Math.round(worldCenterY / snapVal) * snapVal : parseFloat(worldCenterY.toFixed(1));
    
    const newId = `${type}-${Math.random().toString(36).substring(2, 6)}`;
    const newShape: CanvasObject = {
      id: newId,
      type,
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${shapes.filter(s => s.type === type).length + 1}`,
      mode: 'solid',
      x: posX,
      y: posY,
      rotation: 0
    };
    
    // Setup default parameters
    switch (type) {
      case 'rectangle':
        newShape.width = 10;
        newShape.height = 6;
        break;
      case 'square':
        newShape.width = 8;
        newShape.height = 8;
        break;
      case 'triangle':
        newShape.width = 10;
        newShape.height = 6;
        break;
      case 'circle':
      case 'semicircle':
      case 'quartercircle':
        newShape.radius = 5;
        break;
      case 'circularsector':
        newShape.radius = 5;
        newShape.topBase = 60;
        break;
      case 'trapezium':
        newShape.botBase = 12;
        newShape.topBase = 6;
        newShape.height = 8;
        break;
      case 't-section':
        newShape.flangeW = 12;
        newShape.flangeT = 2;
        newShape.webH = 10;
        newShape.webT = 2;
        break;
      case 'i-section':
        newShape.topFlangeW = 12;
        newShape.topFlangeT = 2;
        newShape.webH = 10;
        newShape.webT = 2;
        newShape.botFlangeW = 12;
        newShape.botFlangeT = 2;
        break;
      case 'l-section':
      case 'c-section':
        newShape.width = 10;
        newShape.height = 10;
        newShape.thickness = 2;
        break;
    }
    
    const newShapes = [...shapes, newShape];
    pushState(newShapes);
    setSelectedId(newId);
  };

  // Mouse pan handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const isRightClick = e.button === 2;
    const isMiddleClick = e.button === 1;
    const isLeftClick = e.button === 0;
    
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    
    if (isRightClick || isMiddleClick || toolMode === 'pan') {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
    } else if (isLeftClick) {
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
    } else if (draggedObjectId) {
      const activeScale = zoom * baseScale;
      const mouseWorldX = (clientX - pan.x) / activeScale;
      const mouseWorldY = (pan.y - clientY) / activeScale;
      
      const deltaX = mouseWorldX - dragStartPos.x;
      const deltaY = mouseWorldY - dragStartPos.y;
      
      let targetX = dragStartObjectPos.x + deltaX;
      let targetY = dragStartObjectPos.y + deltaY;
      
      if (snapEnabled) {
        targetX = Math.round(targetX / snapVal) * snapVal;
        targetY = Math.round(targetY / snapVal) * snapVal;
      } else {
        targetX = parseFloat(targetX.toFixed(1));
        targetY = parseFloat(targetY.toFixed(1));
      }
      
      setShapes(prev => prev.map(s => {
        if (s.id === draggedObjectId) {
          return { ...s, x: targetX, y: targetY };
        }
        return s;
      }));
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (draggedObjectId) {
      setDraggedObjectId(null);
      pushState(shapes);
    }
  };

  const handleShapeMouseDown = (e: React.MouseEvent, shape: CanvasObject) => {
    const isLeftClick = e.button === 0;
    if (isLeftClick && toolMode === 'select') {
      e.stopPropagation();
      setSelectedId(shape.id);
      setDraggedObjectId(shape.id);
      
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;
      
      const activeScale = zoom * baseScale;
      const mouseWorldX = (clientX - pan.x) / activeScale;
      const mouseWorldY = (pan.y - clientY) / activeScale;
      
      setDragStartPos({ x: mouseWorldX, y: mouseWorldY });
      setDragStartObjectPos({ x: shape.x, y: shape.y });
    }
  };

  // Property editing change handlers
  const updateSelectedShape = (fields: Partial<CanvasObject>) => {
    if (!selectedId) return;
    const newShapes = shapes.map(s => {
      if (s.id === selectedId) {
        const merged = { ...s, ...fields };
        
        // Bounds checking/validations on specific geometries
        if (merged.thickness !== undefined && merged.width !== undefined && merged.height !== undefined) {
          // L and C sections thickness must be strictly less than width & height
          merged.thickness = Math.max(0.1, Math.min(merged.thickness, Math.min(merged.width, merged.height) - 0.2));
        }
        if (merged.webT !== undefined && merged.flangeW !== undefined) {
          // T-section web thickness must be strictly less than flange width
          merged.webT = Math.max(0.1, Math.min(merged.webT, merged.flangeW - 0.2));
        }
        if (merged.webT !== undefined && merged.topFlangeW !== undefined && merged.botFlangeW !== undefined) {
          // I-section web thickness must be strictly less than flange widths
          merged.webT = Math.max(0.1, Math.min(merged.webT, Math.min(merged.topFlangeW, merged.botFlangeW) - 0.2));
        }
        
        return merged;
      }
      return s;
    });
    pushState(newShapes);
  };

  const handleDuplicate = () => {
    if (!selectedId) return;
    const shapeToCopy = shapes.find(s => s.id === selectedId);
    if (!shapeToCopy) return;
    
    const duplicated: CanvasObject = {
      ...shapeToCopy,
      id: `${shapeToCopy.type}-${Math.random().toString(36).substring(2, 6)}`,
      name: `${shapeToCopy.name} (Copy)`,
      x: shapeToCopy.x + 2,
      y: shapeToCopy.y + 2,
    };
    
    const newShapes = [...shapes, duplicated];
    pushState(newShapes);
    setSelectedId(duplicated.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedId) return;
    const newShapes = shapes.filter(s => s.id !== selectedId);
    pushState(newShapes);
    setSelectedId(null);
  };

  const handleReset = () => {
    pushState(initialShapes);
    setSelectedId(null);
    handleResetView();
  };

  // --- Dynamic Grid Lines Renderer ---
  const gridLinesMemo = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const labels: React.ReactNode[] = [];
    
    const scale = zoom * baseScale;
    const gridSpacing = 5; // cm/meters
    
    const minX = Math.floor((0 - pan.x) / scale);
    const maxX = Math.ceil((600 - pan.x) / scale);
    const minY = Math.floor((pan.y - 400) / scale);
    const maxY = Math.ceil((pan.y - 0) / scale);
    
    const startX = Math.floor(minX / gridSpacing) * gridSpacing;
    const endX = Math.ceil(maxX / gridSpacing) * gridSpacing;
    
    for (let wx = startX; wx <= endX; wx += gridSpacing) {
      const sx = pan.x + wx * scale;
      const isAxis = wx === 0;
      const isMajor = wx % 10 === 0;
      
      lines.push(
        <line
          key={`grid-x-${wx}`}
          x1={sx}
          y1={0}
          x2={sx}
          y2={400}
          stroke={isAxis ? '#6366f1' : isMajor ? 'var(--color-slate-200, #e2e8f0)' : 'var(--color-slate-100, #f1f5f9)'}
          strokeWidth={isAxis ? 2 : isMajor ? 1 : 0.5}
          style={{ opacity: isAxis ? 0.9 : 0.4 }}
          className={isAxis ? 'dark:stroke-indigo-500' : isMajor ? 'dark:stroke-slate-800' : 'dark:stroke-slate-900'}
        />
      );
      
      if (wx % 10 === 0 && !isAxis) {
        labels.push(
          <text
            key={`label-x-${wx}`}
            x={sx}
            y={pan.y + 14}
            fontSize="9"
            className="fill-slate-400 font-sans"
            textAnchor="middle"
          >
            {wx}
          </text>
        );
      }
    }
    
    const startY = Math.floor(minY / gridSpacing) * gridSpacing;
    const endY = Math.ceil(maxY / gridSpacing) * gridSpacing;
    
    for (let wy = startY; wy <= endY; wy += gridSpacing) {
      const sy = pan.y - wy * scale;
      const isAxis = wy === 0;
      const isMajor = wy % 10 === 0;
      
      lines.push(
        <line
          key={`grid-y-${wy}`}
          x1={0}
          y1={sy}
          x2={600}
          y2={sy}
          stroke={isAxis ? '#6366f1' : isMajor ? 'var(--color-slate-200, #e2e8f0)' : 'var(--color-slate-100, #f1f5f9)'}
          strokeWidth={isAxis ? 2 : isMajor ? 1 : 0.5}
          style={{ opacity: isAxis ? 0.9 : 0.4 }}
          className={isAxis ? 'dark:stroke-indigo-500' : isMajor ? 'dark:stroke-slate-800' : 'dark:stroke-slate-900'}
        />
      );
      
      if (wy % 10 === 0 && !isAxis) {
        labels.push(
          <text
            key={`label-y-${wy}`}
            x={pan.x - 10}
            y={sy + 3}
            fontSize="9"
            className="fill-slate-400 font-sans"
            textAnchor="end"
          >
            {wy}
          </text>
        );
      }
    }
    
    return { lines, labels };
  }, [pan, zoom]);

  // --- Calculations Engine ---
  const calculations = useMemo(() => {
    let totalArea = 0;
    let sumAx = 0;
    let sumAy = 0;
    const shapeCalcs: Array<{
      id: string;
      name: string;
      type: string;
      mode: 'solid' | 'hole';
      area: number;
      localCentroid: CentroidResult;
      xWorld: number;
      yWorld: number;
      ax: number;
      ay: number;
      refText: string;
    }> = [];
    
    let hasGeometryError = false;
    let geometryErrorMessage = '';
    
    shapes.forEach(shape => {
      const result = calculateLocalCentroid(shape);
      const isHole = shape.mode === 'hole';
      const signedArea = isHole ? -result.area : result.area;
      
      // Calculate world coordinates of local centroid accounting for rotation
      const rad = (shape.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      
      const xWorld = shape.x + result.xLocal * cos - result.yLocal * sin;
      const yWorld = shape.y + result.xLocal * sin + result.yLocal * cos;
      
      const ax = signedArea * xWorld;
      const ay = signedArea * yWorld;
      
      totalArea += signedArea;
      sumAx += ax;
      sumAy += ay;
      
      // Set reference point explanation text
      let refText = 'Bottom-Left';
      switch (shape.type) {
        case 'circle': refText = 'Center'; break;
        case 'semicircle': refText = 'Bottom Edge Center'; break;
        case 't-section': refText = 'Web Bottom Center'; break;
        case 'i-section': refText = 'Bottom Flange Center'; break;
        case 'c-section': refText = 'Web Bottom Left'; break;
      }
      
      // Validate inputs
      if (result.area <= 0 || isNaN(result.area) || !isFinite(result.area)) {
        hasGeometryError = true;
        geometryErrorMessage = `Invalid dimensions for ${shape.name}`;
      }
      
      shapeCalcs.push({
        id: shape.id,
        name: shape.name,
        type: shape.type,
        mode: shape.mode,
        area: signedArea,
        localCentroid: result,
        xWorld,
        yWorld,
        ax,
        ay,
        refText
      });
    });
    
    let xBar = 0;
    let yBar = 0;
    
    if (Math.abs(totalArea) < 1e-4) {
      xBar = 0;
      yBar = 0;
      hasGeometryError = true;
      geometryErrorMessage = shapes.length > 0 
        ? 'Total signed area is zero. Cannot compute centroid.' 
        : 'Canvas is empty. Add shapes from left panel.';
    } else {
      xBar = sumAx / totalArea;
      yBar = sumAy / totalArea;
    }
    
    if (isNaN(xBar) || !isFinite(xBar) || isNaN(yBar) || !isFinite(yBar)) {
      xBar = 0;
      yBar = 0;
      hasGeometryError = true;
      geometryErrorMessage = 'Internal computation error (NaN / Infinity).';
    }
    
    return {
      totalArea,
      sumAx,
      sumAy,
      xBar,
      yBar,
      shapeCalcs,
      hasGeometryError,
      geometryErrorMessage
    };
  }, [shapes]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - COMPOSITE CENTROID REPORT\n`;
    text += `==========================================\n\n`;
    text += `SHAPES LIST:\n`;
    calculations.shapeCalcs.forEach((sc, idx) => {
      text += `${idx + 1}. ${sc.name} (${sc.type.toUpperCase()}, Mode: ${sc.mode})\n`;
      text += `   - Area (A): ${sc.area.toFixed(2)} cm²\n`;
      text += `   - Centroid World Coords: x = ${sc.xWorld.toFixed(2)} cm, y = ${sc.yWorld.toFixed(2)} cm\n`;
      text += `   - A * x: ${sc.ax.toFixed(2)} cm³\n`;
      text += `   - A * y: ${sc.ay.toFixed(2)} cm³\n`;
    });
    text += `\nCOMPOSITE TOTALS:\n`;
    text += `- Total Area (ΣA): ${calculations.totalArea.toFixed(2)} cm²\n`;
    text += `- Sum of A*x (ΣAx): ${calculations.sumAx.toFixed(2)} cm³\n`;
    text += `- Sum of A*y (ΣAy): ${calculations.sumAy.toFixed(2)} cm³\n`;
    text += `\nCOMPOSITE CENTROID (x̄, ȳ):\n`;
    text += `- x̄ = ΣAx / ΣA = ${calculations.xBar.toFixed(2)} cm\n`;
    text += `- ȳ = ΣAy / ΣA = ${calculations.yBar.toFixed(2)} cm\n`;
    return text;
  }, [calculations]);

  // --- Dynamic SVG Paths Builder ---
  const renderShapePath = (shape: CanvasObject, scale: number) => {
    switch (shape.type) {
      case 'rectangle': {
        const w = (shape.width || 10) * scale;
        const h = (shape.height || 6) * scale;
        return <path d={`M 0 0 L ${w} 0 L ${w} ${-h} L 0 ${-h} Z`} />;
      }
      case 'square': {
        const s = (shape.width || 8) * scale;
        return <path d={`M 0 0 L ${s} 0 L ${s} ${-s} L 0 ${-s} Z`} />;
      }
      case 'triangle': {
        const b = (shape.width || 10) * scale;
        const h = (shape.height || 6) * scale;
        return <path d={`M 0 0 L ${b} 0 L 0 ${-h} Z`} />;
      }
      case 'circle': {
        const r = (shape.radius || 5) * scale;
        return <circle cx="0" cy="0" r={r} />;
      }
      case 'semicircle': {
        const r = (shape.radius || 5) * scale;
        return <path d={`M ${-r} 0 L ${r} 0 A ${r} ${r} 0 0 0 ${-r} 0 Z`} />;
      }
      case 'quartercircle': {
        const r = (shape.radius || 5) * scale;
        return <path d={`M 0 0 L ${r} 0 A ${r} ${r} 0 0 0 0 ${-r} Z`} />;
      }
      case 'circularsector': {
        const r = (shape.radius || 5) * scale;
        const theta = shape.topBase || 60;
        const alpha = (theta / 2) * Math.PI / 180;
        const x1 = r * Math.sin(alpha);
        const y1 = -r * Math.cos(alpha);
        const x2 = -r * Math.sin(alpha);
        const y2 = -r * Math.cos(alpha);
        const largeArcFlag = theta > 180 ? 1 : 0;
        return (
          <path d={`M 0 0 L ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 0 ${x2} ${y2} Z`} />
        );
      }
      case 'trapezium': {
        const b = (shape.botBase || 12) * scale;
        const a = (shape.topBase || 6) * scale;
        const h = (shape.height || 8) * scale;
        return (
          <path d={`M 0 0 L ${b} 0 L ${((b + a) / 2)} ${-h} L ${((b - a) / 2)} ${-h} Z`} />
        );
      }
      case 't-section': {
        const fw = (shape.flangeW || 12) * scale;
        const ft = (shape.flangeT || 2) * scale;
        const wh = (shape.webH || 10) * scale;
        const wt = (shape.webT || 2) * scale;
        return (
          <path 
            d={`M ${-wt / 2} 0 
                L ${wt / 2} 0 
                L ${wt / 2} ${-wh} 
                L ${fw / 2} ${-wh} 
                L ${fw / 2} ${-(wh + ft)} 
                L ${-fw / 2} ${-(wh + ft)} 
                L ${-fw / 2} ${-wh} 
                L ${-wt / 2} ${-wh} Z`} 
          />
        );
      }
      case 'i-section': {
        const tfw = (shape.topFlangeW || 12) * scale;
        const tft = (shape.topFlangeT || 2) * scale;
        const wh = (shape.webH || 10) * scale;
        const wt = (shape.webT || 2) * scale;
        const bfw = (shape.botFlangeW || 12) * scale;
        const bft = (shape.botFlangeT || 2) * scale;
        return (
          <path 
            d={`M ${-bfw / 2} 0 
                L ${bfw / 2} 0 
                L ${bfw / 2} ${-bft} 
                L ${wt / 2} ${-bft} 
                L ${wt / 2} ${-(bft + wh)} 
                L ${tfw / 2} ${-(bft + wh)} 
                L ${tfw / 2} ${-(bft + wh + tft)} 
                L ${-tfw / 2} ${-(bft + wh + tft)} 
                L ${-tfw / 2} ${-(bft + wh)} 
                L ${-wt / 2} ${-(bft + wh)} 
                L ${-wt / 2} ${-bft} 
                L ${-bfw / 2} ${-bft} Z`} 
          />
        );
      }
      case 'l-section': {
        const w = (shape.width || 10) * scale;
        const h = (shape.height || 10) * scale;
        const t = (shape.thickness || 2) * scale;
        return (
          <path d={`M 0 0 L ${w} 0 L ${w} ${-t} L ${t} ${-t} L ${t} ${-h} L 0 ${-h} Z`} />
        );
      }
      case 'c-section': {
        const w = (shape.width || 10) * scale;
        const h = (shape.height || 10) * scale;
        const t = (shape.thickness || 2) * scale;
        return (
          <path 
            d={`M 0 0 
                L ${w} 0 
                L ${w} ${-t} 
                L ${t} ${-t} 
                L ${t} ${-(h - t)} 
                L ${w} ${-(h - t)} 
                L ${w} ${-h} 
                L 0 ${-h} Z`} 
          />
        );
      }
    }
  };

  // --- Step-by-Step Derivation Steps Table ---
  const solutionUI = (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
      <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <Layers className="w-5 h-5 text-indigo-500" />
        Composite Centroid Step-by-Step Table
      </h3>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <th className="py-3 px-2">Part</th>
              <th className="py-3 px-2">Shape</th>
              <th className="py-3 px-2">Ref Point</th>
              <th className="py-3 px-2">Area (<Latex formula="A_i" />)</th>
              <th className="py-3 px-2"><Latex formula="x_i" /> (cm)</th>
              <th className="py-3 px-2"><Latex formula="y_i" /> (cm)</th>
              <th className="py-3 px-2"><Latex formula="A_i x_i" /> (cm³)</th>
              <th className="py-3 px-2"><Latex formula="A_i y_i" /> (cm³)</th>
            </tr>
          </thead>
          <tbody>
            {calculations.shapeCalcs.map((item, idx) => (
              <tr 
                key={item.id} 
                onClick={() => setSelectedId(item.id)}
                className={`border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-850/50 cursor-pointer transition-colors ${
                  selectedId === item.id ? 'bg-indigo-50/30 dark:bg-indigo-950/20' : ''
                }`}
              >
                <td className="py-3 px-2 font-medium">{idx + 1}</td>
                <td className="py-3 px-2">
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    item.mode === 'hole' 
                      ? 'bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400' 
                      : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                  }`}>
                    {item.name} ({item.mode})
                  </span>
                </td>
                <td className="py-3 px-2 text-slate-500">{item.refText}</td>
                <td className="py-3 px-2 font-mono">{item.area.toFixed(2)}</td>
                <td className="py-3 px-2 font-mono">{item.xWorld.toFixed(2)}</td>
                <td className="py-3 px-2 font-mono">{item.yWorld.toFixed(2)}</td>
                <td className="py-3 px-2 font-mono">{(item.area * item.xWorld).toFixed(2)}</td>
                <td className="py-3 px-2 font-mono">{(item.area * item.yWorld).toFixed(2)}</td>
              </tr>
            ))}
            
            {/* Summary Row */}
            <tr className="bg-slate-50 dark:bg-slate-900/50 font-bold border-t-2 border-slate-200 dark:border-slate-800">
              <td colSpan={3} className="py-3 px-2 text-slate-500 uppercase tracking-wider text-[10px]">Total Sums (<Latex formula={String.raw`\Sigma`} />)</td>
              <td className="py-3 px-2 font-mono">{calculations.totalArea.toFixed(2)}</td>
              <td className="py-3 px-2">-</td>
              <td className="py-3 px-2">-</td>
              <td className="py-3 px-2 font-mono">{calculations.sumAx.toFixed(2)}</td>
              <td className="py-3 px-2 font-mono">{calculations.sumAy.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {!calculations.hasGeometryError && (
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Formula Substitution</span>
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 space-y-3 font-mono text-sm">
            <div>
              <span className="text-slate-400 mr-2 font-sans block">X-Bar:</span>
              <Latex 
                formula={String.raw`\bar{x} = \frac{\Sigma A_i x_i}{\Sigma A_i} = \frac{${calculations.sumAx.toFixed(2)}}{${calculations.totalArea.toFixed(2)}} = ${calculations.xBar.toFixed(3)} \text{ cm}`} 
                block 
              />
            </div>
            <div>
              <span className="text-slate-400 mr-2 font-sans block">Y-Bar:</span>
              <Latex 
                formula={String.raw`\bar{y} = \frac{\Sigma A_i y_i}{\Sigma A_i} = \frac{${calculations.sumAy.toFixed(2)}}{${calculations.totalArea.toFixed(2)}} = ${calculations.yBar.toFixed(3)} \text{ cm}`} 
                block 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // --- Final Results Card ---
  const resultUI = (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        Composite Centroid Answer
      </h3>
      
      {calculations.hasGeometryError ? (
        <div className="flex items-start gap-2.5 p-4 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 rounded-xl border border-amber-100 dark:border-amber-900/50">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-sm">Calculation Halted</span>
            <span className="text-xs">{calculations.geometryErrorMessage}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-400">X-Bar (<Latex formula={String.raw`\bar{x}`} />)</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
                {calculations.xBar.toFixed(2)} <span className="text-xs font-normal text-slate-400">cm</span>
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-400">Y-Bar (<Latex formula={String.raw`\bar{y}`} />)</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
                {calculations.yBar.toFixed(2)} <span className="text-xs font-normal text-slate-400">cm</span>
              </span>
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-900 text-xs text-center font-mono text-slate-505">
            Total Signed Area: {calculations.totalArea.toFixed(2)} cm²
          </div>
        </div>
      )}
    </div>
  );

  // --- Dynamic SVG Diagram Canvas ---
  const activeScale = zoom * baseScale;
  
  // World calculations coordinates for composite marker
  const compositeCentroidMarker = !calculations.hasGeometryError && (
    <g>
      {/* Dashed axes projections to main axes */}
      <line 
        x1={pan.x + calculations.xBar * activeScale} 
        y1={pan.y - calculations.yBar * activeScale} 
        x2={pan.x + calculations.xBar * activeScale} 
        y2={pan.y} 
        stroke="#ef4444" 
        strokeWidth="1.5" 
        strokeDasharray="4,4" 
      />
      <line 
        x1={pan.x + calculations.xBar * activeScale} 
        y1={pan.y - calculations.yBar * activeScale} 
        x2={pan.x} 
        y2={pan.y - calculations.yBar * activeScale} 
        stroke="#ef4444" 
        strokeWidth="1.5" 
        strokeDasharray="4,4" 
      />
      
      {/* Target Marker */}
      <g transform={`translate(${pan.x + calculations.xBar * activeScale}, ${pan.y - calculations.yBar * activeScale})`}>
        <circle cx="0" cy="0" r="10" fill="none" stroke="#ef4444" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="4" fill="none" stroke="#ef4444" strokeWidth="1.5" />
        <line x1="-15" y1="0" x2="15" y2="0" stroke="#ef4444" strokeWidth="1.5" />
        <line x1="0" y1="-15" x2="0" y2="15" stroke="#ef4444" strokeWidth="1.5" />
        
        {/* Label box */}
        <rect x="12" y="-22" width="70" height="15" rx="3" fill="rgba(239, 68, 68, 0.9)" />
        <text x="16" y="-12" fill="#fff" fontSize="8" fontWeight="bold" fontFamily="monospace">
          C:({calculations.xBar.toFixed(1)}, {calculations.yBar.toFixed(1)})
        </text>
      </g>
      
      {/* Projections coordinate indicators */}
      <text 
        x={pan.x + calculations.xBar * activeScale} 
        y={pan.y + 12} 
        fontSize="8" 
        fontWeight="bold" 
        fill="#b91c1c" 
        textAnchor="middle"
        className="font-sans"
      >
        X̅={calculations.xBar.toFixed(1)}
      </text>
      <text 
        x={pan.x - 8} 
        y={pan.y - calculations.yBar * activeScale + 3} 
        fontSize="8" 
        fontWeight="bold" 
        fill="#b91c1c" 
        textAnchor="end"
        className="font-sans"
      >
        Y̅={calculations.yBar.toFixed(1)}
      </text>
    </g>
  );

  const diagramUI = (
    <div className="w-full space-y-4">
      {/* Canvas Controls Header */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-xl text-xs">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setToolMode('select')}
            className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors ${
              toolMode === 'select'
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Select/Drag
          </button>
          <button
            onClick={() => setToolMode('pan')}
            className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors ${
              toolMode === 'pan'
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Pan
          </button>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Snap */}
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-500">
            <input 
              type="checkbox" 
              checked={snapEnabled} 
              onChange={(e) => setSnapEnabled(e.target.checked)} 
              className="accent-indigo-55"
            />
            <span>Snap Grid</span>
          </label>

          {/* Labels */}
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-500">
            <input 
              type="checkbox" 
              checked={showLabels} 
              onChange={(e) => setShowLabels(e.target.checked)} 
              className="accent-indigo-55"
            />
            <span>Labels</span>
          </label>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          {/* View control buttons */}
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setZoom(z => Math.min(10, z * 1.25))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" 
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setZoom(z => Math.max(0.5, z / 1.25))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" 
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button 
              onClick={handleFitAll}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" 
              title="Fit Objects"
            >
              <Maximize className="w-4 h-4" />
            </button>
            <button 
              onClick={handleResetView}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" 
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive SVG */}
      <svg
        ref={svgRef}
        viewBox="0 0 600 400"
        className="w-full bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner overflow-hidden cursor-crosshair select-none focus:outline-none"
        tabIndex={0}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Dynamic Grid lines */}
        {gridLinesMemo.lines}
        {gridLinesMemo.labels}
        
        {/* Render all Shapes */}
        {shapes.map((shape) => {
          const isSelected = shape.id === selectedId;
          const isHole = shape.mode === 'hole';
          
          const result = calculateLocalCentroid(shape);
          const rad = (shape.rotation * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          
          // Local centroid coordinates in screen space
          const sx = pan.x + (shape.x + result.xLocal * cos - result.yLocal * sin) * activeScale;
          const sy = pan.y - (shape.y + result.xLocal * sin + result.yLocal * cos) * activeScale;
          
          return (
            <g key={shape.id}>
              {/* Rotated & Translated shape graphics */}
              <g 
                transform={`translate(${pan.x + shape.x * activeScale}, ${pan.y - shape.y * activeScale}) rotate(${-shape.rotation})`}
                onMouseDown={(e) => handleShapeMouseDown(e, shape)}
                className="cursor-pointer transition-all duration-75"
              >
                <g
                  fill={isHole ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.22)'}
                  stroke={isSelected ? '#6366f1' : isHole ? '#ef4444' : '#3b82f6'}
                  strokeWidth={isSelected ? 3 : 2}
                  strokeDasharray={isHole ? '4,4' : undefined}
                >
                  {renderShapePath(shape, activeScale)}
                </g>
                
                {/* Local Centroid Dot */}
                <circle 
                  cx={result.xLocal * activeScale} 
                  cy={-result.yLocal * activeScale} 
                  r="3.5" 
                  fill={isHole ? '#ef4444' : '#3b82f6'} 
                  stroke="#fff" 
                  strokeWidth="1" 
                />
                
                {/* Selected shape's reference point dot */}
                {isSelected && (
                  <g>
                    <circle cx="0" cy="0" r="5" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
                    <text x="6" y="8" fill="#10b981" fontSize="8" fontWeight="bold">Ref</text>
                  </g>
                )}
              </g>
              
              {/* Text label drawn in screen coordinates to avoid scaling/rotation flips */}
              {showLabels && (
                <text
                  x={sx}
                  y={sy - 7}
                  fontSize="9"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                  textAnchor="middle"
                  className="fill-slate-500 select-none pointer-events-none drop-shadow-sm bg-white"
                >
                  {shape.name}
                </text>
              )}
            </g>
          );
        })}
        
        {/* Composite Centroid Crosshair */}
        {compositeCentroidMarker}
      </svg>
      
      <div className="flex justify-between text-[10px] text-slate-400 px-1 font-mono">
        <span>Mouse Wheel: Zoom | Middle/Right Drag: Pan</span>
        <span>Green Dot: Selected Shape Rotation/Position Reference Point</span>
      </div>
    </div>
  );

  // --- Theory UI ---
  const theoryUI = (
    <>
      <p>
        The <strong>Centroid</strong> (<Latex formula={String.raw`C`} />) of a 2D plane area represents its geometric center. For homogeneous plates of uniform thickness, the centroid coincides perfectly with the physical Center of Gravity (COG).
      </p>
      <p>
        <strong>Composite Area Method:</strong> When a shape consists of multiple standard geometries (rectangles, triangles, circles) or has cut-out sections (holes), we compute its coordinates analytically by dividing it into simpler regions:
      </p>
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl space-y-2">
        <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Sign Convention for Cut-outs</span>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          - <strong>Solid areas</strong> are added to the sum as positive values (<Latex formula={String.raw`+A_i`} />).
          <br />
          - <strong>Holes / Cut-out regions</strong> are treated as negative values (<Latex formula={String.raw`-A_i`} />), effectively subtracting their moments of area from the system.
        </p>
      </div>
      <p>
        <strong>Formulas:</strong> Bounded centroids project projections on $(x, y)$ axes:
        <Latex formula={String.raw`\bar{x} = \frac{\sum A_i x_i}{\sum A_i} \quad \text{and} \quad \bar{y} = \frac{\sum A_i y_i}{\sum A_i}`} block />
      </p>
    </>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
        <span className="block text-xs font-semibold text-slate-400">Basic Shape Centroids:</span>
        <div className="space-y-2 mt-1.5 font-mono">
          <div>Rectangle / Square: <Latex formula={String.raw`\bar{x} = b/2, \quad \bar{y} = h/2`} /></div>
          <div>Triangle (Right): <Latex formula={String.raw`\bar{x} = b/3, \quad \bar{y} = h/3`} /></div>
          <div>Circle (Center): <Latex formula={String.raw`\bar{x} = 0, \quad \bar{y} = 0`} /></div>
          <div>Semicircle: <Latex formula={String.raw`\bar{x} = 0, \quad \bar{y} = \frac{4r}{3\pi}`} /></div>
          <div>Quarter Circle: <Latex formula={String.raw`\bar{x} = \bar{y} = \frac{4r}{3\pi}`} /></div>
          <div>Trapezium: <Latex formula={String.raw`\bar{y} = \frac{h(2a + b)}{3(a + b)}`} /></div>
        </div>
      </div>
      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
        <span className="block text-xs font-semibold text-slate-400">Coordinate Transform (Rotation by \(\theta\)):</span>
        <Latex formula={String.raw`x_i = X_{\text{pos}} + \bar{x}_{\text{local}}\cos\theta - \bar{y}_{\text{local}}\sin\theta`} block />
        <Latex formula={String.raw`y_i = Y_{\text{pos}} + \bar{x}_{\text{local}}\sin\theta + \bar{y}_{\text{local}}\cos\theta`} block />
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Centroid"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={diagramUI}
      solution={solutionUI}
      result={resultUI}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.centroid?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.centroid?.map((app) => (
            <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{app.description}</p>
            </div>
          ))}
        </div>
      }
      onTryExample={handleFitAll}
      onReset={handleReset}
      exportContent={exportContent}
    >
      {/* Left Panel Content: Add Shapes list & Selected shape parameters */}
      <div className="space-y-5">
        {/* Undo Redo controls */}
        <div className="flex gap-2">
          <button
            onClick={handleUndo}
            disabled={historyIndex === 0}
            className="flex-grow flex items-center justify-center gap-1 text-xs py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-40 text-slate-600 dark:text-slate-400 transition-colors"
          >
            <Undo className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIndex === history.length - 1}
            className="flex-grow flex items-center justify-center gap-1 text-xs py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-40 text-slate-600 dark:text-slate-400 transition-colors"
          >
            <Redo className="w-3.5 h-3.5" /> Redo
          </button>
        </div>

        {/* Bounding box list shapes adding */}
        <div className="border border-slate-100 dark:border-slate-850 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 space-y-2">
          <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Add Geometry Shapes</span>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button 
              onClick={() => handleAddShape('rectangle')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Rectangle
            </button>
            <button 
              onClick={() => handleAddShape('square')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Square
            </button>
            <button 
              onClick={() => handleAddShape('triangle')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Triangle
            </button>
            <button 
              onClick={() => handleAddShape('circle')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Circle
            </button>
            <button 
              onClick={() => handleAddShape('semicircle')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Semicircle
            </button>
            <button 
              onClick={() => handleAddShape('quartercircle')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Quarter Circle
            </button>
            <button 
              onClick={() => handleAddShape('circularsector')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Circular Sector
            </button>
            <button 
              onClick={() => handleAddShape('trapezium')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left font-sans"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> Trapezium
            </button>
            <button 
              onClick={() => handleAddShape('t-section')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left font-sans"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> T-Section
            </button>
            <button 
              onClick={() => handleAddShape('i-section')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left font-sans"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> I-Section
            </button>
            <button 
              onClick={() => handleAddShape('l-section')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left font-sans"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> L-Section
            </button>
            <button 
              onClick={() => handleAddShape('c-section')}
              className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg hover:border-indigo-500 transition-colors text-left font-sans"
            >
              <Plus className="w-3 h-3 text-indigo-500" /> C-Section
            </button>
          </div>
        </div>

        {/* Properties Editor Panel */}
        {selectedId ? (
          (() => {
            const shape = shapes.find(s => s.id === selectedId);
            if (!shape) return null;
            return (
              <div className="border-t border-slate-200 dark:border-slate-850 pt-4 space-y-4 animate-in slide-in-from-bottom-2 duration-150">
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Edit {shape.name}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={handleDuplicate}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-slate-500 dark:text-slate-400 transition-colors"
                      title="Duplicate"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleDeleteSelected}
                      className="p-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/50 rounded-lg text-red-600 dark:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Name & Mode */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Name</label>
                    <input 
                      type="text" 
                      value={shape.name} 
                      onChange={(e) => updateSelectedShape({ name: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Area Mode</label>
                    <div className="flex rounded-lg border border-slate-200 dark:border-slate-850 overflow-hidden text-xs">
                      <button
                        onClick={() => updateSelectedShape({ mode: 'solid' })}
                        className={`flex-grow py-1 px-1.5 text-center font-semibold transition-colors ${
                          shape.mode === 'solid' 
                            ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' 
                            : 'bg-white dark:bg-slate-900 text-slate-400'
                        }`}
                      >
                        Solid
                      </button>
                      <button
                        onClick={() => updateSelectedShape({ mode: 'hole' })}
                        className={`flex-grow py-1 px-1.5 text-center font-semibold transition-colors ${
                          shape.mode === 'hole' 
                            ? 'bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400' 
                            : 'bg-white dark:bg-slate-900 text-slate-400'
                        }`}
                      >
                        Hole
                      </button>
                    </div>
                  </div>
                </div>

                {/* Placement position & Rotation */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Pos X (cm)</label>
                    <input 
                      type="number" 
                      step="0.5"
                      value={shape.x} 
                      onChange={(e) => updateSelectedShape({ x: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Pos Y (cm)</label>
                    <input 
                      type="number" 
                      step="0.5"
                      value={shape.y} 
                      onChange={(e) => updateSelectedShape({ y: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Rotate (°)</label>
                    <input 
                      type="number" 
                      value={shape.rotation} 
                      min="0"
                      max="360"
                      onChange={(e) => updateSelectedShape({ rotation: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Custom dimensions editor based on shape type */}
                <div className="space-y-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-850">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Dimensions (cm)</span>
                  
                  {/* Rectangle / Triangle */}
                  {(shape.type === 'rectangle' || shape.type === 'triangle') && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">Width (b)</label>
                        <input 
                          type="number" 
                          min="0.1" 
                          step="0.5"
                          value={shape.width} 
                          onChange={(e) => updateSelectedShape({ width: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                          className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">Height (h)</label>
                        <input 
                          type="number" 
                          min="0.1" 
                          step="0.5"
                          value={shape.height} 
                          onChange={(e) => updateSelectedShape({ height: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                          className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Square */}
                  {shape.type === 'square' && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1">Side Length (s)</label>
                      <input 
                        type="number" 
                        min="0.1" 
                        step="0.5"
                        value={shape.width} 
                        onChange={(e) => {
                          const val = Math.max(0.1, parseFloat(e.target.value) || 0.1);
                          updateSelectedShape({ width: val, height: val });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Circle / Semicircle / Quarter Circle / Circular Sector */}
                  {(shape.type === 'circle' || shape.type === 'semicircle' || shape.type === 'quartercircle' || shape.type === 'circularsector') && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1">Radius (r)</label>
                      <input 
                        type="number" 
                        min="0.1" 
                        step="0.5"
                        value={shape.radius} 
                        onChange={(e) => updateSelectedShape({ radius: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  )}

                  {shape.type === 'circularsector' && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1">Sector Angle (θ°)</label>
                      <input 
                        type="number" 
                        min="5" 
                        max="360" 
                        step="5"
                        value={shape.topBase || 60} 
                        onChange={(e) => updateSelectedShape({ topBase: Math.max(5, Math.min(360, parseFloat(e.target.value) || 5)) })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Trapezium */}
                  {shape.type === 'trapezium' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Bottom Base (b)</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.botBase} 
                            onChange={(e) => updateSelectedShape({ botBase: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Top Base (a)</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.topBase} 
                            onChange={(e) => updateSelectedShape({ topBase: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">Height (h)</label>
                        <input 
                          type="number" 
                          min="0.1" 
                          step="0.5"
                          value={shape.height} 
                          onChange={(e) => updateSelectedShape({ height: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                          className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* T-Section */}
                  {shape.type === 't-section' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Flange Width</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.flangeW} 
                            onChange={(e) => updateSelectedShape({ flangeW: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Flange Thick</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.flangeT} 
                            onChange={(e) => updateSelectedShape({ flangeT: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Web Height</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.webH} 
                            onChange={(e) => updateSelectedShape({ webH: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Web Thick</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.webT} 
                            onChange={(e) => updateSelectedShape({ webT: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* I-Section */}
                  {shape.type === 'i-section' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Top Flange W</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.topFlangeW} 
                            onChange={(e) => updateSelectedShape({ topFlangeW: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Top Flange T</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.topFlangeT} 
                            onChange={(e) => updateSelectedShape({ topFlangeT: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Bot Flange W</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.botFlangeW} 
                            onChange={(e) => updateSelectedShape({ botFlangeW: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Bot Flange T</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.botFlangeT} 
                            onChange={(e) => updateSelectedShape({ botFlangeT: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Web Height</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.webH} 
                            onChange={(e) => updateSelectedShape({ webH: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Web Thick</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.webT} 
                            onChange={(e) => updateSelectedShape({ webT: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* L and C Section */}
                  {(shape.type === 'l-section' || shape.type === 'c-section') && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Width (w)</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.width} 
                            onChange={(e) => updateSelectedShape({ width: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Height (h)</label>
                          <input 
                            type="number" 
                            min="0.1" 
                            step="0.5"
                            value={shape.height} 
                            onChange={(e) => updateSelectedShape({ height: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">Thickness (t)</label>
                        <input 
                          type="number" 
                          min="0.1" 
                          step="0.2"
                          value={shape.thickness} 
                          onChange={(e) => updateSelectedShape({ thickness: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                          className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="p-4 bg-slate-100/50 dark:bg-slate-950/50 rounded-xl border border-slate-200/40 dark:border-slate-900/50 text-xs text-slate-400 text-center flex flex-col items-center justify-center gap-2 min-h-[140px]">
            <HelpCircle className="w-6 h-6 text-slate-300 dark:text-slate-700" />
            <div>
              <span className="font-semibold block text-slate-500 dark:text-slate-400">No Object Selected</span>
              <span>Click on any shape on the canvas to edit its properties, drag its handles, or duplicate it.</span>
            </div>
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
