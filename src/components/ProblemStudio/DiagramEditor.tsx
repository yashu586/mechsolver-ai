import React, { useState, useRef } from 'react';
import { Layers, Trash2, Copy, Move, Compass, Sliders, CheckSquare, Plus, Undo, Redo, ZoomIn, ZoomOut, Maximize } from 'lucide-react';

export interface CanvasElement {
  id: string;
  type: 
    | 'particle' | 'rod' | 'rectangle' | 'triangle' | 'circle' | 'semicircle' | 'hole' 
    | 'force' | 'moment' | 'pin' | 'roller' | 'fixed' | 'hinge' | 'udl' | 'joint' | 'member';
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  angle?: number; // direction/rotation angle in degrees
  magnitude?: number;
  label?: string;
  isUnknown?: boolean;
  properties?: {
    mu_s?: number;
    E?: number;
    A?: number;
    L?: number;
    alpha?: number; // thermal coef
    dT?: number; // temp change
    mass?: number;
  };
  connectedTo?: string[]; // IDs of other elements (e.g. member connected to joints)
}

interface DiagramEditorProps {
  elements: CanvasElement[];
  setElements: React.Dispatch<React.SetStateAction<CanvasElement[]>>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}

export const DiagramEditor: React.FC<DiagramEditorProps> = ({
  elements,
  setElements,
  selectedId,
  setSelectedId,
}) => {
  const [tool, setTool] = useState<'select' | 'rod' | 'force' | 'support' | 'udl' | 'joint' | 'member' | 'shape'>('select');
  const [supportType, setSupportType] = useState<'pin' | 'roller' | 'fixed' | 'hinge'>('pin');
  const [shapeType, setShapeType] = useState<'rectangle' | 'triangle' | 'circle' | 'semicircle' | 'hole'>('rectangle');
  
  // Undo/Redo stacks
  const [undoStack, setUndoStack] = useState<CanvasElement[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasElement[][]>([]);
  
  // Canvas offset & scale
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  
  const svgRef = useRef<SVGSVGElement>(null);

  // Push state to undo stack
  const saveState = (newState: CanvasElement[]) => {
    setUndoStack(prev => [...prev, elements]);
    setRedoStack([]); // Clear redo
    setElements(newState);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack(prev => [...prev, elements]);
    setUndoStack(prev => prev.slice(0, -1));
    setElements(previous);
    setSelectedId(null);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack(prev => [...prev, elements]);
    setRedoStack(prev => prev.slice(0, -1));
    setElements(next);
    setSelectedId(null);
  };

  // Grid Snapping
  const snapToGrid = (val: number, step = 10) => {
    return Math.round(val / step) * step;
  };

  // Convert SVG client coords to canvas coordinates
  const getCanvasCoords = (e: React.MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / scale;
    const y = (e.clientY - rect.top - pan.y) / scale;
    return { x: snapToGrid(x), y: snapToGrid(y) };
  };

  // Add Element click handler
  const handleCanvasClick = (e: React.MouseEvent) => {
    // Avoid firing on drags
    if (dragStart) return;

    if (e.button === 1 || e.shiftKey) return; // Ignore middle click/panning modifier

    const coords = getCanvasCoords(e);
    
    if (tool === 'select') {
      // De-select if clicking empty canvas
      if (e.target === svgRef.current) {
        setSelectedId(null);
      }
      return;
    }

    let newEl: CanvasElement | null = null;
    const uid = Math.random().toString(36).substring(2, 9);

    switch (tool) {
      case 'joint':
        newEl = {
          id: uid,
          type: 'joint',
          x: coords.x,
          y: coords.y,
          label: `J${elements.filter(el => el.type === 'joint').length + 1}`
        };
        break;

      case 'rod':
        newEl = {
          id: uid,
          type: 'rod',
          x: coords.x,
          y: coords.y,
          width: 120,
          height: 15,
          angle: 0,
          label: `Beam ${elements.filter(el => el.type === 'rod').length + 1}`
        };
        break;

      case 'force':
        newEl = {
          id: uid,
          type: 'force',
          x: coords.x,
          y: coords.y,
          angle: 90, // points straight down
          magnitude: 10,
          unit: 'kN',
          label: `F${elements.filter(el => el.type === 'force').length + 1}`,
          isUnknown: false
        } as any;
        break;

      case 'support':
        newEl = {
          id: uid,
          type: supportType as any,
          x: coords.x,
          y: coords.y,
          angle: 0,
          label: `${supportType.toUpperCase()}`
        };
        break;

      case 'udl':
        newEl = {
          id: uid,
          type: 'udl',
          x: coords.x,
          y: coords.y,
          width: 150,
          magnitude: 5,
          label: `w`
        };
        break;

      case 'shape':
        newEl = {
          id: uid,
          type: shapeType,
          x: coords.x,
          y: coords.y,
          width: shapeType === 'rectangle' ? 100 : undefined,
          height: shapeType === 'rectangle' || shapeType === 'triangle' ? 60 : undefined,
          radius: shapeType === 'circle' || shapeType === 'semicircle' || shapeType === 'hole' ? 30 : undefined,
          label: `${shapeType.toUpperCase()}`
        };
        break;

      default:
        break;
    }

    if (newEl) {
      saveState([...elements, newEl]);
      setSelectedId(newEl.id);
      setTool('select'); // Switch tool back to select
    }
  };

  // Dragging & Panning handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    const coords = getCanvasCoords(e);
    
    // Middle click or space+drag panned viewport
    if (e.button === 1 || e.shiftKey || tool === 'select' && e.target === svgRef.current) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    if (tool === 'select' && selectedId) {
      const target = elements.find(el => el.id === selectedId);
      if (target) {
        setDragStart({ x: coords.x - target.x, y: coords.y - target.y });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const coords = getCanvasCoords(e);

    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
      return;
    }

    if (tool === 'select' && selectedId && dragStart) {
      const updated = elements.map(el => {
        if (el.id === selectedId) {
          return {
            ...el,
            x: coords.x - dragStart.x,
            y: coords.y - dragStart.y
          };
        }
        return el;
      });
      setElements(updated);
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (dragStart) {
      setUndoStack(prev => [...prev, elements]); // Save drag commit
      setDragStart(null);
    }
  };

  // Delete Selected Element
  const handleDeleteSelected = () => {
    if (!selectedId) return;
    saveState(elements.filter(el => el.id !== selectedId));
    setSelectedId(null);
  };

  // Duplicate Selected Element
  const handleDuplicateSelected = () => {
    if (!selectedId) return;
    const target = elements.find(el => el.id === selectedId);
    if (target) {
      const copy: CanvasElement = {
        ...target,
        id: Math.random().toString(36).substring(2, 9),
        x: target.x + 20,
        y: target.y + 20,
        label: `${target.label}_copy`
      };
      saveState([...elements, copy]);
      setSelectedId(copy.id);
    }
  };

  const handleClear = () => {
    if (confirm('Clear workspace?')) {
      saveState([]);
      setSelectedId(null);
    }
  };

  const selectedElement = elements.find(el => el.id === selectedId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[500px]">
      
      {/* Sidebar Tool selection */}
      <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between select-none space-y-4 overflow-y-auto max-h-[500px]">
        <div className="space-y-4">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Object Library & Tools
          </span>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button
              onClick={() => setTool('select')}
              className={`p-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tool === 'select' ? 'bg-indigo-600 text-white' : 'bg-slate-950 hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              Select / Move
            </button>
            <button
              onClick={() => setTool('force')}
              className={`p-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tool === 'force' ? 'bg-indigo-600 text-white' : 'bg-slate-950 hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Force Vector
            </button>
            <button
              onClick={() => setTool('rod')}
              className={`p-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tool === 'rod' ? 'bg-indigo-600 text-white' : 'bg-slate-950 hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Rigid Rod/Beam
            </button>
            <button
              onClick={() => setTool('udl')}
              className={`p-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tool === 'udl' ? 'bg-indigo-600 text-white' : 'bg-slate-950 hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              UDL load
            </button>
            <button
              onClick={() => setTool('support')}
              className={`p-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tool === 'support' ? 'bg-indigo-600 text-white' : 'bg-slate-950 hover:bg-slate-800 text-slate-400'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Support Support
            </button>
            <button
              onClick={() => setTool('shape')}
              className={`p-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tool === 'shape' ? 'bg-indigo-600 text-white' : 'bg-slate-950 hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Geom Shape
            </button>
          </div>

          {/* Subtool Config panels */}
          {tool === 'support' && (
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1.5 text-xs">
              <span className="block font-bold text-[9px] text-slate-450 uppercase tracking-widest">Support Category</span>
              {(['pin', 'roller', 'fixed', 'hinge'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setSupportType(type)}
                  className={`w-full py-1.5 px-2.5 rounded text-left font-bold transition-colors ${
                    supportType === type ? 'bg-indigo-600/20 text-indigo-400' : 'text-slate-400 hover:bg-slate-900'
                  }`}
                >
                  {type.toUpperCase()} Joint
                </button>
              ))}
            </div>
          )}

          {tool === 'shape' && (
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1.5 text-xs">
              <span className="block font-bold text-[9px] text-slate-450 uppercase tracking-widest">Shape Select</span>
              {(['rectangle', 'triangle', 'circle', 'semicircle', 'hole'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setShapeType(type)}
                  className={`w-full py-1.5 px-2.5 rounded text-left font-bold transition-colors ${
                    shapeType === type ? 'bg-indigo-600/20 text-indigo-400' : 'text-slate-400 hover:bg-slate-900'
                  }`}
                >
                  {type.toUpperCase()} area
                </button>
              ))}
            </div>
          )}

          {/* Selected object property editor */}
          {selectedElement && (
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-3 text-xs">
              <span className="block font-bold text-[9px] text-slate-500 uppercase tracking-widest">Object Property Editor</span>
              <div className="space-y-2">
                <div>
                  <label className="block text-slate-450 mb-1">Label/Name</label>
                  <input
                    type="text"
                    value={selectedElement.label || ''}
                    onChange={(e) => {
                      setElements(elements.map(el => el.id === selectedId ? { ...el, label: e.target.value } : el));
                    }}
                    className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                  />
                </div>

                {selectedElement.type === 'force' && (
                  <>
                    <div>
                      <label className="block text-slate-450 mb-1">Magnitude (kN / N)</label>
                      <input
                        type="number"
                        value={selectedElement.magnitude || 0}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, magnitude: parseFloat(e.target.value) || 0 } : el));
                        }}
                        className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-450 mb-1">Angle (degrees)</label>
                      <input
                        type="number"
                        value={selectedElement.angle || 0}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, angle: parseInt(e.target.value) || 0 } : el));
                        }}
                        className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        id="is-unknown-checkbox"
                        checked={selectedElement.isUnknown || false}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, isUnknown: e.target.checked } : el));
                        }}
                        className="accent-indigo-500 rounded"
                      />
                      <label htmlFor="is-unknown-checkbox" className="text-slate-400">Mark as Unknown reaction</label>
                    </div>
                  </>
                )}

                {selectedElement.type === 'udl' && (
                  <>
                    <div>
                      <label className="block text-slate-450 mb-1">Load Intensity (w, kN/m)</label>
                      <input
                        type="number"
                        value={selectedElement.magnitude || 0}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, magnitude: parseFloat(e.target.value) || 0 } : el));
                        }}
                        className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-450 mb-1">Span Length (m)</label>
                      <input
                        type="number"
                        value={selectedElement.width || 0}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, width: parseInt(e.target.value) || 0 } : el));
                        }}
                        className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Edit dimensions of shape */}
                {(selectedElement.type === 'rectangle' || selectedElement.type === 'triangle') && (
                  <>
                    <div>
                      <label className="block text-slate-450 mb-1">Width (m)</label>
                      <input
                        type="number"
                        value={selectedElement.width || 0}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, width: parseFloat(e.target.value) || 0 } : el));
                        }}
                        className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-450 mb-1">Height (m)</label>
                      <input
                        type="number"
                        value={selectedElement.height || 0}
                        onChange={(e) => {
                          setElements(elements.map(el => el.id === selectedId ? { ...el, height: parseFloat(e.target.value) || 0 } : el));
                        }}
                        className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200"
                      />
                    </div>
                  </>
                )}

                {(selectedElement.type === 'circle' || selectedElement.type === 'semicircle' || selectedElement.type === 'hole') && (
                  <div>
                    <label className="block text-slate-450 mb-1">Radius (r, m)</label>
                    <input
                      type="number"
                      value={selectedElement.radius || 0}
                      onChange={(e) => {
                        setElements(elements.map(el => el.id === selectedId ? { ...el, radius: parseFloat(e.target.value) || 0 } : el));
                      }}
                      className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200"
                    />
                  </div>
                )}
              </div>

              {/* Action buttons inside detail panel */}
              <div className="flex gap-1.5 mt-2">
                <button
                  onClick={handleDuplicateSelected}
                  className="flex-1 py-1 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded flex items-center justify-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Dup
                </button>
                <button
                  onClick={handleDeleteSelected}
                  className="flex-1 py-1 px-2.5 bg-rose-950/20 hover:bg-rose-900 text-rose-400 font-bold rounded border border-rose-900/50 flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Del
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Global actions */}
        <div className="space-y-2 border-t border-slate-800 pt-4 text-xs">
          <div className="flex gap-1.5">
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white rounded font-bold flex items-center justify-center"
            >
              <Undo className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white rounded font-bold flex items-center justify-center"
            >
              <Redo className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={handleClear}
            className="w-full py-2 bg-slate-950 hover:bg-rose-950/20 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-900/40 rounded-xl font-bold transition-all text-center"
          >
            Clear Workspace
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden flex flex-col justify-between">
        
        {/* Header grid display settings */}
        <div className="bg-slate-900/80 border-b border-slate-800 px-4 py-2 text-xs flex justify-between items-center text-slate-400 z-10">
          <span>Active tool: {tool.toUpperCase()}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setScale(prev => Math.min(prev + 0.1, 2.5))} className="p-1 rounded bg-slate-850 hover:bg-slate-800 text-slate-350"><ZoomIn className="w-3.5 h-3.5" /></button>
            <span>{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale(prev => Math.max(prev - 0.1, 0.5))} className="p-1 rounded bg-slate-850 hover:bg-slate-800 text-slate-350"><ZoomOut className="w-3.5 h-3.5" /></button>
            <button onClick={() => { setScale(1); setPan({x:0, y:0}); }} className="p-1 rounded bg-slate-850 hover:bg-slate-800 text-slate-350"><Maximize className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        {/* Vector SVG viewport */}
        <svg
          ref={svgRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleCanvasClick}
          className="flex-1 w-full bg-slate-950 cursor-crosshair"
        >
          {/* Grid Background */}
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(71,85,105,0.06)" strokeWidth="1" />
            </pattern>
            <pattern id="major-grid" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#grid)" />
              <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(71,85,105,0.18)" strokeWidth="1.5" />
            </pattern>
          </defs>
          
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
            {/* Infinite grid rectangle */}
            <rect x="-1000" y="-1000" width="4000" height="4000" fill="url(#major-grid)" pointerEvents="none" />
            
            {/* Origin indicator lines */}
            <line x1="-1000" y1="200" x2="3000" y2="200" stroke="rgba(99,102,241,0.2)" strokeWidth="1" strokeDasharray="3,3" />
            <line x1="200" y1="-1000" x2="200" y2="3000" stroke="rgba(99,102,241,0.2)" strokeWidth="1" strokeDasharray="3,3" />
            
            {/* RENDER USER CANVAS ELEMENTS */}
            {elements.map((el) => {
              const isSel = el.id === selectedId;
              const accentColor = isSel ? '#f59e0b' : '#6366f1';

              switch (el.type) {
                // RENDER GENERAL SHAPES
                case 'rectangle':
                case 'hole':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <rect
                        x={el.x}
                        y={el.y}
                        width={el.width || 80}
                        height={el.height || 40}
                        fill={el.type === 'hole' ? 'rgba(71,85,105,0.15)' : 'rgba(99,102,241,0.1)'}
                        stroke={accentColor}
                        strokeWidth="2"
                        strokeDasharray={el.type === 'hole' ? '4,4' : 'none'}
                        rx="1"
                      />
                      <text x={el.x + (el.width || 80)/2} y={el.y + (el.height || 40)/2} fill={accentColor} className="text-[10px] font-bold" textAnchor="middle" alignmentBaseline="middle">
                        {el.label}
                      </text>
                    </g>
                  );

                case 'circle':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <circle
                        cx={el.x}
                        cy={el.y}
                        r={el.radius || 30}
                        fill="rgba(99,102,241,0.1)"
                        stroke={accentColor}
                        strokeWidth="2"
                      />
                      <text x={el.x} y={el.y} fill={accentColor} className="text-[10px] font-bold" textAnchor="middle" alignmentBaseline="middle">
                        {el.label}
                      </text>
                    </g>
                  );

                // RENDER BEAM / ROD
                case 'rod':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <rect
                        x={el.x}
                        y={el.y - 6}
                        width={el.width || 120}
                        height={12}
                        fill="rgba(148,163,184,0.15)"
                        stroke={accentColor}
                        strokeWidth="2.5"
                        rx="2"
                      />
                      <text x={el.x + (el.width || 120)/2} y={el.y - 12} fill={accentColor} className="text-[10px] font-bold" textAnchor="middle">
                        {el.label}
                      </text>
                    </g>
                  );

                // RENDER FORCE VECTORS
                case 'force': {
                  const angleRad = ((el.angle || 90) * Math.PI) / 180;
                  const length = 50;
                  const dx = length * Math.cos(angleRad);
                  const dy = length * Math.sin(angleRad);
                  // Force vector points towards coordinate point
                  const startX = el.x - dx;
                  const startY = el.y - dy;

                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      {/* Arrow Line */}
                      <line
                        x1={startX}
                        y1={startY}
                        x2={el.x}
                        y2={el.y}
                        stroke={el.isUnknown ? '#eab308' : '#ef4444'}
                        strokeWidth="3.5"
                      />
                      {/* Arrow Head */}
                      <polygon
                        points={`${el.x},${el.y} ${el.x - 7 * Math.cos(angleRad - 0.5)},${el.y - 7 * Math.sin(angleRad - 0.5)} ${el.x - 7 * Math.cos(angleRad + 0.5)},${el.y - 7 * Math.sin(angleRad + 0.5)}`}
                        fill={el.isUnknown ? '#eab308' : '#ef4444'}
                      />
                      <text x={startX - 10} y={startY - 5} fill={el.isUnknown ? '#eab308' : '#ef4444'} className="text-[10px] font-bold font-mono">
                        {el.label || 'F'} ({el.isUnknown ? '?' : `${el.magnitude}kN`})
                      </text>
                    </g>
                  );
                }

                // RENDER UDL SPANS
                case 'udl':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <path
                        d={`M ${el.x} ${el.y - 8} Q ${el.x + 10} ${el.y - 18} ${el.x + 20} ${el.y - 8} Q ${el.x + 30} ${el.y - 18} ${el.x + 40} ${el.y - 8}`}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                      />
                      {/* Wavy line spacer */}
                      <line x1={el.x} y1={el.y - 6} x2={el.x + (el.width || 120)} y2={el.y - 6} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3,3" />
                      <text x={el.x + (el.width || 120)/2} y={el.y - 22} fill="#f59e0b" className="text-[9px] font-bold text-center">
                        {el.label}: {el.magnitude} kN/m
                      </text>
                    </g>
                  );

                // RENDER SUPPORTS
                case 'pin':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <polygon points={`${el.x},${el.y} ${el.x - 8},${el.y + 14} ${el.x + 8},${el.y + 14}`} fill="rgba(148,163,184,0.3)" stroke={accentColor} strokeWidth="2" />
                      <line x1={el.x - 12} y1={el.y + 14} x2={el.x + 12} y2={el.y + 14} stroke={accentColor} strokeWidth="2" />
                      <text x={el.x} y={el.y + 25} fill={accentColor} className="text-[8px] font-bold" textAnchor="middle">PIN</text>
                    </g>
                  );

                case 'roller':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <polygon points={`${el.x},${el.y} ${el.x - 7},${el.y + 10} ${el.x + 7},${el.y + 10}`} fill="rgba(148,163,184,0.3)" stroke={accentColor} strokeWidth="2" />
                      <circle cx={el.x - 4} cy={el.y + 13} r="3" fill="none" stroke={accentColor} strokeWidth="1.5" />
                      <circle cx={el.x + 4} cy={el.y + 13} r="3" fill="none" stroke={accentColor} strokeWidth="1.5" />
                      <line x1={el.x - 10} y1={el.y + 16} x2={el.x + 10} y2={el.y + 16} stroke={accentColor} strokeWidth="1.5" />
                      <text x={el.x} y={el.y + 25} fill={accentColor} className="text-[8px] font-bold" textAnchor="middle">ROLLER</text>
                    </g>
                  );

                case 'fixed':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <line x1={el.x} y1={el.y - 12} x2={el.x} y2={el.y + 12} stroke={accentColor} strokeWidth="3" />
                      <line x1={el.x} y1={el.y - 8} x2={el.x - 6} y2={el.y - 12} stroke={accentColor} strokeWidth="1" />
                      <line x1={el.x} y1={el.y} x2={el.x - 6} y2={el.y - 4} stroke={accentColor} strokeWidth="1" />
                      <line x1={el.x} y1={el.y + 8} x2={el.x - 6} y2={el.y + 4} stroke={accentColor} strokeWidth="1" />
                      <text x={el.x - 12} y={el.y + 4} fill={accentColor} className="text-[8px] font-bold" textAnchor="end">FIXED</text>
                    </g>
                  );

                case 'hinge':
                  return (
                    <g key={el.id} onClick={(e) => { e.stopPropagation(); setSelectedId(el.id); }} className="cursor-pointer">
                      <circle cx={el.x} cy={el.y} r="5" fill="#0f172a" stroke={accentColor} strokeWidth="2.5" />
                      <text x={el.x} y={el.y - 10} fill={accentColor} className="text-[8px] font-bold" textAnchor="middle">HINGE</text>
                    </g>
                  );

                default:
                  return null;
              }
            })}
          </g>
        </svg>

        {/* Floating grid tools footer */}
        <div className="bg-slate-900/80 border-t border-slate-800 px-4 py-2 text-xs flex justify-between text-slate-500 font-bold select-none z-10">
          <span>Coordinates snapped to grid</span>
          <span>SHIFT + DRAG TO PAN WORKSPACE</span>
        </div>
      </div>

    </div>
  );
};
