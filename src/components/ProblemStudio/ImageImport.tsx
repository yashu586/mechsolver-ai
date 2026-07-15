import React, { useState, useRef, useEffect } from 'react';
import { Upload, RotateCw, ZoomIn, Maximize, Contrast, Trash2, Image as ImageIcon } from 'lucide-react';

interface ImageImportProps {
  imageSrc: string | null;
  setImageSrc: (src: string | null) => void;
}

export const ImageImport: React.FC<ImageImportProps> = ({ imageSrc, setImageSrc }) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [contrast, setContrast] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle drag and drop files
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      loadImage(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadImage(file);
    }
  };

  const loadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImageSrc(event.target.result as string);
        setZoom(1);
        setRotation(0);
        setContrast(100);
        setPan({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  // Clipboard paste listener
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1) {
            const blob = items[i].getAsFile();
            if (blob) {
              loadImage(blob);
            }
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Pan image dragging logic
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imageSrc) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setContrast(100);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 flex flex-col h-[520px]">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Problem Image Workspace</h3>
        </div>
        {imageSrc && (
          <button
            onClick={() => setImageSrc(null)}
            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/30 transition-colors"
            title="Remove Image"
          >
            <Trash2 className="w-4.5 h-4.5" />
          </button>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/png, image/jpeg, image/jpg, image/webp"
        className="hidden"
      />

      {!imageSrc ? (
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 border-2 border-dashed border-slate-800 hover:border-indigo-500 rounded-xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-colors space-y-3 bg-slate-950/40"
        >
          <div className="p-4 bg-indigo-500/10 rounded-full text-indigo-400 border border-indigo-500/20">
            <Upload className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-200">Drag & Drop problem image here</p>
            <p className="text-xs text-slate-500">Supports PNG, JPG, WebP or Ctrl+V clipboard paste</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
          {/* Main viewport canvas */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className={`flex-1 relative overflow-hidden bg-black rounded-xl border border-slate-800 cursor-move select-none`}
          >
            <img
              src={imageSrc}
              alt="Imported Textbook Problem"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                filter: `contrast(${contrast}%)`,
                transition: isDragging ? 'none' : 'transform 0.15s ease-out'
              }}
              className="max-h-full max-w-full absolute inset-0 m-auto pointer-events-none object-contain"
            />

            {/* Instruction tooltip overlay */}
            <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded bg-black/60 backdrop-blur-md text-[10px] text-slate-400 font-bold border border-slate-800">
              DRAG TO PAN • SCROLL TO ZOOM
            </div>
          </div>

          {/* Edit Slider Toolbar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 no-print">
            <div className="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
              <ZoomIn className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.1"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
              <RotateCw className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="range"
                min="-180"
                max="180"
                value={rotation}
                onChange={(e) => setRotation(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
              <Contrast className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="range"
                min="50"
                max="200"
                value={contrast}
                onChange={(e) => setContrast(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            <button
              onClick={handleReset}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition-colors flex items-center justify-center gap-1"
            >
              <Maximize className="w-3.5 h-3.5" />
              Reset View
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
