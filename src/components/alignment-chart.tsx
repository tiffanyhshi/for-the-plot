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
          "relative aspect-square bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border-2 transition-all",
          disabled
            ? "border-gray-200 dark:border-gray-600"
            : "border-gray-300 dark:border-gray-500 hover:border-purple-400 dark:hover:border-purple-500",
          !disabled && "cursor-crosshair",
        )}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Quadrant Labels */}
        <div className="absolute top-3 left-3 text-xs font-medium text-gray-600 dark:text-gray-400 pointer-events-none">
          📚 Structured
        </div>
        <div className="absolute top-3 right-3 text-xs font-medium text-gray-600 dark:text-gray-400 pointer-events-none">
          🎨 Creative
        </div>
        <div className="absolute bottom-3 left-3 text-xs font-medium text-gray-600 dark:text-gray-400 pointer-events-none">
          🏠 Introverted
        </div>
        <div className="absolute bottom-3 right-3 text-xs font-medium text-gray-600 dark:text-gray-400 pointer-events-none">
          🎉 Extroverted
        </div>

        {/* Grid Lines */}
        <div className="absolute top-0 left-1/2 w-px h-full bg-gray-300 dark:bg-gray-600 pointer-events-none"></div>
        <div className="absolute top-1/2 left-0 w-full h-px bg-gray-300 dark:bg-gray-600 pointer-events-none"></div>

        {/* Axis Labels */}
        <div className="absolute -bottom-6 left-0 text-xs text-gray-500 dark:text-gray-400">
          -10
        </div>
        <div className="absolute -bottom-6 right-0 text-xs text-gray-500 dark:text-gray-400">
          +10
        </div>
        <div className="absolute -left-8 top-0 text-xs text-gray-500 dark:text-gray-400">
          +10
        </div>
        <div className="absolute -left-8 bottom-0 text-xs text-gray-500 dark:text-gray-400">
          -10
        </div>

        {/* Existing Points */}
        {points.map((point, index) => (
          <div
            key={index}
            className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full shadow-lg border-2 border-white dark:border-gray-800 z-10"
            style={{
              left: `${coordinateToPixel(point.x)}%`,
              top: `${coordinateToPixel(point.y, true)}%`,
              backgroundColor: point.user
                ? `hsl(${(point.user.id.charCodeAt(0) * 137) % 360}, 70%, 50%)`
                : "#8b5cf6",
            }}
            title={point.user?.name || `Point ${index + 1}`}
          />
        ))}

        {/* Selected Point */}
        {selectedPoint && (
          <div
            className="absolute w-5 h-5 -ml-2.5 -mt-2.5 bg-purple-500 rounded-full shadow-lg border-3 border-white dark:border-gray-800 z-20 animate-pulse"
            style={{
              left: `${coordinateToPixel(selectedPoint.x)}%`,
              top: `${coordinateToPixel(selectedPoint.y, true)}%`,
            }}
          />
        )}

        {/* Hover Point */}
        {hoverPoint && !disabled && !selectedPoint && (
          <div
            className="absolute w-3 h-3 -ml-1.5 -mt-1.5 bg-purple-400 rounded-full opacity-60 z-10 pointer-events-none"
            style={{
              left: `${coordinateToPixel(hoverPoint.x)}%`,
              top: `${coordinateToPixel(hoverPoint.y, true)}%`,
            }}
          />
        )}
      </div>

      {/* Coordinate Display */}
      {(hoverPoint || selectedPoint) && (
        <div className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          {selectedPoint ? (
            <span className="font-medium">
              Selected: ({selectedPoint.x.toFixed(1)},{" "}
              {selectedPoint.y.toFixed(1)})
            </span>
          ) : (
            <span>
              ({hoverPoint?.x.toFixed(1)}, {hoverPoint?.y.toFixed(1)})
            </span>
          )}
        </div>
      )}
    </div>
  );
}
