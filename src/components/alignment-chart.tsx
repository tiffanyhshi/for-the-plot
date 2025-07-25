"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface AlignmentChartProps {
  onPointSelect?: (x: number, y: number) => void;
  selectedPoint?: { x: number; y: number } | null;
  points?: Array<{
    x: number;
    y: number;
    user?: { name?: string; image?: string; id: string };
  }>;
  disabled?: boolean;
  className?: string;
}

export function AlignmentChart({
  onPointSelect,
  selectedPoint,
  points = [],
  disabled = false,
  className,
}: AlignmentChartProps) {
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(
    null,
  );

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !onPointSelect) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 20 - 10; // Convert to -10 to +10
    const y = 10 - ((event.clientY - rect.top) / rect.height) * 20; // Convert to -10 to +10, flipped Y

    onPointSelect(Math.round(x * 10) / 10, Math.round(y * 10) / 10); // Round to 1 decimal
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 20 - 10;
    const y = 10 - ((event.clientY - rect.top) / rect.height) * 20;

    setHoverPoint({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  };

  const handleMouseLeave = () => {
    setHoverPoint(null);
  };

  // Convert coordinate to pixel position
  const coordinateToPixel = (coord: number, isY = false) => {
    const percent = ((coord + 10) / 20) * 100;
    return isY ? 100 - percent : percent; // Flip Y axis
  };

  return (
    <div className={cn("relative", className)}>
      {/* Chart Container */}
      <div
        className={cn(
          "relative aspect-square bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden",
          disabled 
            ? "cursor-default" 
            : "cursor-crosshair hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-lg transition-all duration-200"
        )}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Background grid */}
        <div className="absolute inset-0 opacity-30" style={{backgroundImage: "radial-gradient(circle, rgba(100, 116, 139, 0.15) 1px, transparent 1px)", backgroundSize: "20px 20px"}}></div>
        
        {/* Quadrant backgrounds */}
        <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20"></div>
        <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-gradient-to-bl from-purple-50/50 to-transparent dark:from-purple-950/20"></div>
        <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-gradient-to-tr from-green-50/50 to-transparent dark:from-green-950/20"></div>
        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-gradient-to-tl from-orange-50/50 to-transparent dark:from-orange-950/20"></div>

        {/* Quadrant Labels */}
        <div className="absolute top-4 left-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-lg">📚</span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Structured</span>
          </div>
        </div>
        <div className="absolute top-4 right-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-lg">🎨</span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Creative</span>
          </div>
        </div>
        <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-lg">🏠</span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Introverted</span>
          </div>
        </div>
        <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-lg">🎉</span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Extroverted</span>
          </div>
        </div>

        {/* Main axis lines */}
        <div className="absolute top-0 left-1/2 w-0.5 h-full bg-slate-300 dark:bg-slate-600 pointer-events-none"></div>
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-300 dark:bg-slate-600 pointer-events-none"></div>

        {/* Subtle grid lines */}
        {[-5, 5].map((value) => (
          <div key={`v-${value}`} className="absolute top-0 h-full w-px bg-slate-200 dark:bg-slate-700 pointer-events-none opacity-50" 
               style={{ left: `${coordinateToPixel(value)}%` }} />
        ))}
        {[-5, 5].map((value) => (
          <div key={`h-${value}`} className="absolute left-0 w-full h-px bg-slate-200 dark:bg-slate-700 pointer-events-none opacity-50" 
               style={{ top: `${coordinateToPixel(value, true)}%` }} />
        ))}

        {/* Axis Labels */}
        <div className="absolute -bottom-8 left-2 text-xs font-mono text-slate-400 dark:text-slate-500">
          -10
        </div>
        <div className="absolute -bottom-8 right-2 text-xs font-mono text-slate-400 dark:text-slate-500">
          +10
        </div>
        <div className="absolute -left-8 top-2 text-xs font-mono text-slate-400 dark:text-slate-500">
          +10
        </div>
        <div className="absolute -left-8 bottom-2 text-xs font-mono text-slate-400 dark:text-slate-500">
          -10
        </div>

        {/* Existing Points */}
        {points.map((point, index) => {
          const hue = point.user ? (point.user.id.charCodeAt(0) * 137) % 360 : 220;
          return (
            <div
              key={index}
                             className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full border-2 border-white dark:border-slate-900 shadow-md z-10 transition-transform hover:scale-125"
              style={{
                left: `${coordinateToPixel(point.x)}%`,
                top: `${coordinateToPixel(point.y, true)}%`,
                backgroundColor: `hsl(${hue}, 65%, 55%)`,
              }}
              title={point.user?.name || `Position (${point.x}, ${point.y})`}
            >
              {/* Glow effect */}
              <div 
                className="absolute inset-0 rounded-full opacity-30 blur-sm"
                style={{ backgroundColor: `hsl(${hue}, 65%, 55%)` }}
              />
            </div>
          );
        })}

        {/* Selected Point */}
        {selectedPoint && (
          <div
            className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white dark:border-slate-900 shadow-lg z-20 animate-pulse"
            style={{
              left: `${coordinateToPixel(selectedPoint.x)}%`,
              top: `${coordinateToPixel(selectedPoint.y, true)}%`,
              background: "linear-gradient(135deg, rgb(59 130 246) 0%, rgb(99 102 241) 100%)",
            }}
          >
            {/* Enhanced glow effect */}
            <div className="absolute inset-0 rounded-full bg-blue-500 opacity-40 blur-md scale-150" />
          </div>
        )}

        {/* Hover Point */}
        {hoverPoint && !disabled && !selectedPoint && (
          <div
            className="absolute w-2 h-2 -ml-1 -mt-1 bg-blue-400 dark:bg-blue-500 rounded-full opacity-60 z-10 pointer-events-none border border-white dark:border-slate-900"
            style={{
              left: `${coordinateToPixel(hoverPoint.x)}%`,
              top: `${coordinateToPixel(hoverPoint.y, true)}%`,
            }}
          />
        )}

        {/* Interactive overlay */}
        {!disabled && (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5 pointer-events-none opacity-0 hover:opacity-100 transition-opacity duration-300" />
        )}
      </div>

      {/* Coordinate Display */}
      {(hoverPoint || selectedPoint) && (
        <div className="mt-4 flex justify-center">
          {selectedPoint ? (
                         <div className="inline-flex items-center gap-2 bg-white dark:bg-slate-800 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="font-mono text-sm text-slate-700 dark:text-slate-300">
                ({selectedPoint.x.toFixed(1)}, {selectedPoint.y.toFixed(1)})
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-md">
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                ({hoverPoint?.x.toFixed(1)}, {hoverPoint?.y.toFixed(1)})
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
 