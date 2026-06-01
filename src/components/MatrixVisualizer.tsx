import React, { useState, useRef, useEffect } from 'react';
import { SolverStep } from '../types';
import { ZoomIn, ZoomOut, RotateCcw, HelpCircle, AlertCircle } from 'lucide-react';

interface MatrixVisualizerProps {
  step: SolverStep;
}

export const MatrixVisualizer: React.FC<MatrixVisualizerProps> = ({ step }) => {
  const { matrix, matrixLabels, starredZeros = [], crossedZeros = [], markedRows = [], markedCols = [], highlightedCells = [] } = step;
  const N = matrix.length;

  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset viewport when matrix size changes or new step is loaded
  useEffect(() => {
    // Reset to center
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, [N]);

  // Handle Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Left click only
    setIsDragging(true);
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const x = e.clientX - dragStart.current.x;
    const y = e.clientY - dragStart.current.y;
    setPan({ x, y });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const zoomIn = () => setScale(s => Math.min(2.5, s + 0.15));
  const zoomOut = () => setScale(s => Math.max(0.5, s - 0.15));
  const resetTransform = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  // Helper: check if row is covered in standard Step 3 (not marked, since support is non-marked rows and marked columns)
  const isRowCovered = (rIdx: number) => {
    if (!markedRows) return false;
    // Support contains non-marked rows
    if (markedRows.length > 0) {
      return !markedRows[rIdx]; 
    }
    return false;
  };

  // Helper: check if col is covered (marked columns)
  const isColCovered = (cIdx: number) => {
    if (!markedCols) return false;
    // Support contains marked columns
    if (markedCols.length > 0) {
      return markedCols[cIdx];
    }
    return false;
  };

  const isStarred = (r: number, c: number) => {
    return starredZeros.some(([sr, sc]) => sr === r && sc === c);
  };

  const isCrossed = (r: number, c: number) => {
    return crossedZeros.some(([cr, cc]) => cr === r && cc === c);
  };

  const isHighlighted = (r: number, c: number) => {
    return highlightedCells.some(([hr, hc]) => hr === r && hc === c);
  };

  // Get Cell visual attributes
  const getCellClasses = (r: number, c: number, val: number) => {
    const rowCov = isRowCovered(r);
    const colCov = isColCovered(c);
    const starred = isStarred(r, c);
    const crossed = isCrossed(r, c);
    const high = isHighlighted(r, c);

    let bgClass = "bg-white border-zinc-200 text-zinc-800";
    let textClass = "font-semibold";

    if (val === 0) {
      bgClass = "bg-zinc-50 border-zinc-300 text-zinc-900 font-bold";
    }

    if (starred) {
      bgClass = "bg-zinc-900 border-zinc-900 text-white shadow-xs rounded-xs";
      textClass = "font-black scale-105";
    } else if (crossed) {
      bgClass = "bg-red-50 border-red-200 text-red-500 font-bold";
      textClass = "font-medium opacity-70 line-through decoration-red-500 decoration-2";
    } else if (high) {
      bgClass = "bg-amber-100 border-amber-400 text-amber-950 ring-1 ring-amber-300 animate-pulse";
    } else {
      // Background blends when row/col covered (König's theorem lines)
      if (rowCov && colCov) {
        bgClass = "bg-red-100/70 border-red-300 text-red-900"; // Intersection
      } else if (rowCov || colCov) {
        bgClass = "bg-red-50/50 border-red-100/50 text-red-700/80"; // Single covered
      }
    }

    return { bgClass, textClass };
  };

  return (
    <div className="relative border border-zinc-200 rounded bg-white shadow-xs overflow-hidden select-none flex-1 flex flex-col min-h-[460px]" id="matrix-visualizer-panel">
      {/* Visualizer header metrics */}
      <div className="flex justify-between items-center bg-zinc-900 px-6 py-3 border-b border-zinc-800 shrink-0 z-10 no-print">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
          <span className="text-zinc-300 font-sans text-[10px] font-bold uppercase tracking-widest">Matrice d'Analyse</span>
          {step.totalCostBound !== undefined && step.totalCostBound > 0 && (
            <span className="ml-3 text-[10px] font-mono font-bold bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded border border-zinc-700">
              Estimation actuelle = {step.totalCostBound}
            </span>
          )}
        </div>

        {/* Viewport controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={zoomOut}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition-colors shadow-xs cursor-pointer"
            title="Zoom arrière"
          >
            <ZoomOut size={13} />
          </button>
          <span className="text-zinc-400 text-[10px] font-mono w-10 text-center font-bold">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={zoomIn}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition-colors shadow-xs cursor-pointer"
            title="Zoom avant"
          >
            <ZoomIn size={13} />
          </button>
          <button
            onClick={resetTransform}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition-colors shadow-xs ml-1 cursor-pointer"
            title="Réinitialiser l'affichage"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Grid stage view */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`flex-1 relative overflow-hidden flex items-center justify-center p-8 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ background: 'radial-gradient(circle at center, #fdfdfd 0%, #f4f4f5 100%)' }}
      >
        <div
          className="transition-transform duration-75 select-none"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Main Matrix Grid */}
          <div className="flex flex-col gap-2 p-6 bg-white border border-zinc-200 rounded shadow-2xl relative">
            
            {/* Column custom print indicators (+ / - markings for König) */}
            <div className="flex gap-2 items-center">
              <div className="w-14 shrink-0"></div> {/* corner */}
              {matrixLabels.cols.map((col, cIdx) => {
                const isMarked = markedCols && markedCols[cIdx];
                return (
                  <div
                    key={`mark-col-${cIdx}`}
                    className={`w-14 text-center font-mono font-bold text-xs py-0.5 rounded transition-all ${
                      isMarked ? 'text-red-500 bg-red-50 border border-red-200 scale-105' : 'text-transparent'
                    }`}
                  >
                    +
                  </div>
                );
              })}
            </div>

            {/* Column Headers */}
            <div className="flex gap-2 items-center">
              <div className="w-14 h-14 flex items-center justify-center font-bold text-[10px] text-zinc-400 font-mono border border-transparent uppercase">
                REF
              </div>
              {matrixLabels.cols.map((col, cIdx) => {
                const colCov = isColCovered(cIdx);
                return (
                  <div
                    key={`v-col-${cIdx}`}
                    className={`w-14 h-14 flex items-center justify-center font-mono font-bold text-sm rounded transition-all border ${
                      colCov 
                        ? 'bg-red-500 text-white border-red-500 scale-105 shadow-md shadow-red-500/10' 
                        : 'bg-zinc-50 border-zinc-200 text-zinc-500'
                    }`}
                  >
                    {col}
                  </div>
                );
              })}
            </div>

            {/* Matrix Data Rows */}
            {matrix.map((rowArr, rIdx) => {
              const rowCov = isRowCovered(rIdx);
              const isRowMarked = markedRows && markedRows[rIdx];

              return (
                <div key={`v-row-wrapper-${rIdx}`} className="flex gap-2 items-center relative">
                  
                  {/* Row Header */}
                  <div
                    className={`w-14 h-14 shrink-0 flex items-center justify-center font-sans font-bold text-sm rounded transition-all border ${
                      rowCov 
                        ? 'bg-red-500 text-white border-red-500 scale-105 shadow-md shadow-red-500/10' 
                        : 'bg-zinc-50 border-zinc-200 text-zinc-500'
                    }`}
                  >
                    {matrixLabels.rows[rIdx]}
                  </div>

                  {/* Cell grid elements */}
                  {rowArr.map((val, cIdx) => {
                    const { bgClass, textClass } = getCellClasses(rIdx, cIdx, val);
                    const starred = isStarred(rIdx, cIdx);
                    
                    return (
                      <div
                        key={`val-cell-${rIdx}-${cIdx}`}
                        className={`w-14 h-14 flex flex-col justify-center items-center rounded border text-sm transition-all duration-150 font-mono relative overflow-hidden ${bgClass} ${textClass}`}
                      >
                        {/* Star/Encadré border overlays */}
                        {starred && (
                          <div className="absolute inset-0.5 border border-white/20 rounded pointer-events-none"></div>
                        )}
                        {/* Numeric adjusted value */}
                        <span>{val}</span>
                      </div>
                    );
                  })}

                  {/* Row custom mark indicator (+ sign) */}
                  {isRowMarked && (
                    <div className="w-8 shrink-0 pl-2 text-red-500 font-mono font-bold text-xs animate-bounce">
                      +
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Legend panel */}
      <div className="bg-zinc-50 px-6 py-4 flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-zinc-500 border-t border-zinc-200 no-print">
        <span className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 bg-white border border-zinc-200 rounded"></span>
          Valeur ajustée (Cij)
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 bg-zinc-900 text-white rounded text-[9px] font-mono font-bold text-center leading-4">0</span>
          Zéro optimal (Encadré)
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 bg-red-50 border border-red-200 text-red-500 line-through rounded text-center leading-4 font-mono font-bold">0</span>
          Zéro incompatible (Barré)
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 bg-red-50/50 border border-red-100/50 rounded relative">
            <span className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-red-500/30 -translate-x-1/2"></span>
          </span>
          Rayé une fois (Couverture)
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 bg-red-100/70 border border-red-300 rounded relative">
            <span className="absolute left-0 right-0 top-1/2 h-0.5 bg-red-500/30 -translate-y-1/2"></span>
            <span className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-red-500/30 -translate-x-1/2"></span>
          </span>
          Intersection (double couverture)
        </span>
        {step.uncoveredMin !== undefined && (
          <span className="flex items-center gap-1.5 text-amber-600 ml-auto font-bold uppercase tracking-wider text-[10px]">
            <AlertCircle size={13} />
            Min non couvert = {step.uncoveredMin}
          </span>
        )}
      </div>
    </div>
  );
};
