"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface AlignmentChartProps {
  onPointSelect?: (x: number, y: number) => void;
  selectedPoint?: { x: number; y: number } | null;
  selectedColor?: string;
  points?: Array<{
    x: number;
    y: number;
    color: string;
    user?: { id: string; name?: string | null; color?: string | null };
  }>;
  disabled?: boolean;
  className?: string;
  dailyAxes?: {
    xNegativeLabel: string;
    xPositiveLabel: string;
    yNegativeLabel: string;
    yPositiveLabel: string;
  };
}

// Cinematic color palette
const COLORS = [
  "#6b7b6b", // sage-500
  "#b8a082", // stone-500
  "#8f9f8f", // sage-400
  "#d6c7ac", // stone-400
  "#556555", // sage-600
  "#9a8066", // stone-600
  "#b5c1b5", // sage-300
  "#ede4d3", // stone-300
];

export function AlignmentChart({
  onPointSelect,
  selectedPoint,
  selectedColor = COLORS[0],
  points = [],
  disabled = false,
  className,
  dailyAxes = {
    xNegativeLabel: "Structured",
    xPositiveLabel: "Creative",
    yNegativeLabel: "Introverted",
    yPositiveLabel: "Extroverted",
  },
}: AlignmentChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const handleChartClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !onPointSelect) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 20 - 10;
    const y = 10 - ((e.clientY - rect.top) / rect.height) * 20;

    onPointSelect(Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  };

  const getPointPosition = (x: number, y: number) => ({
    left: `${((x + 10) / 20) * 100}%`,
    bottom: `${((y + 10) / 20) * 100}%`,
  });

  return (
    <div className={cn("space-y-8", className)}>
      {/* Axis Labels */}
      <div className="space-y-6">
        {/* Top Label */}
        <div className="text-center">
          <span className="text-sm font-light text-muted-foreground tracking-wider uppercase">
            {dailyAxes.yPositiveLabel}
          </span>
        </div>

        {/* Chart Container */}
        <div className="relative">
          {/* Side Labels */}
          <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-full pr-6">
            <span className="text-sm font-light text-muted-foreground tracking-wider uppercase transform -rotate-90 block w-max origin-center">
              {dailyAxes.xNegativeLabel}
            </span>
          </div>
          <div className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-full pl-6">
            <span className="text-sm font-light text-muted-foreground tracking-wider uppercase transform rotate-90 block w-max origin-center">
              {dailyAxes.xPositiveLabel}
            </span>
          </div>

          {/* Chart Area */}
          <div
            className={cn(
              "relative aspect-square w-full max-w-lg mx-auto bg-stone-50 dark:bg-sage-950/50 border border-sage-200 dark:border-sage-700",
              !disabled && onPointSelect && "cursor-crosshair",
            )}
            onClick={handleChartClick}
            onMouseMove={(e) => {
              if (disabled) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 20 - 10;
              const y = 10 - ((e.clientY - rect.top) / rect.height) * 20;
              setHoveredPoint({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
            }}
            onMouseLeave={() => setHoveredPoint(null)}
          >
            {/* Grid Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {/* Vertical grid lines */}
              {[...Array(5)].map((_, i) => (
                <line
                  key={`v-${i}`}
                  x1={`${i * 25}%`}
                  y1="0%"
                  x2={`${i * 25}%`}
                  y2="100%"
                  stroke="rgb(181 195 181 / 0.3)"
                  strokeWidth="1"
                />
              ))}
              {/* Horizontal grid lines */}
              {[...Array(5)].map((_, i) => (
                <line
                  key={`h-${i}`}
                  x1="0%"
                  y1={`${i * 25}%`}
                  x2="100%"
                  y2={`${i * 25}%`}
                  stroke="rgb(181 195 181 / 0.3)"
                  strokeWidth="1"
                />
              ))}
              {/* Center axis lines - more prominent */}
              <line
                x1="50%"
                y1="0%"
                x2="50%"
                y2="100%"
                stroke="rgb(107 123 107 / 0.5)"
                strokeWidth="1"
              />
              <line
                x1="0%"
                y1="50%"
                x2="100%"
                y2="50%"
                stroke="rgb(107 123 107 / 0.5)"
                strokeWidth="1"
              />
            </svg>

            {/* Existing Points */}
            {points.map((point, index) => (
              <div
                key={index}
                className="absolute w-3 h-3 transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200 ease-cinematic hover:scale-125"
                style={{
                  ...getPointPosition(point.x, point.y),
                  backgroundColor: point.color,
                  boxShadow: `0 0 0 2px ${point.color}20`,
                }}
                title={point.user?.name || `Point at (${point.x}, ${point.y})`}
              />
            ))}

            {/* Selected Point */}
            {selectedPoint && (
              <div
                className="absolute w-4 h-4 border-2 border-stone-50 dark:border-sage-950 transform -translate-x-1/2 -translate-y-1/2 shadow-lg animate-fade-in"
                style={{
                  ...getPointPosition(selectedPoint.x, selectedPoint.y),
                  backgroundColor: selectedColor,
                  boxShadow: `0 0 0 3px ${selectedColor}40, 0 4px 12px ${selectedColor}30`,
                }}
              />
            )}

            {/* Hover Preview */}
            {hoveredPoint && !selectedPoint && !disabled && onPointSelect && (
              <div
                className="absolute w-3 h-3 border border-sage-400 dark:border-sage-300 bg-stone-50 dark:bg-sage-950 transform -translate-x-1/2 -translate-y-1/2 transition-opacity duration-150"
                style={{
                  ...getPointPosition(hoveredPoint.x, hoveredPoint.y),
                  opacity: 0.6,
                }}
              />
            )}
          </div>
        </div>

        {/* Bottom Label */}
        <div className="text-center">
          <span className="text-sm font-light text-muted-foreground tracking-wider uppercase">
            {dailyAxes.yNegativeLabel}
          </span>
        </div>
      </div>

      {/* Coordinate Display */}
      {(selectedPoint || hoveredPoint) && (
        <div className="text-center space-y-1 animate-fade-in">
          <p className="text-xs text-muted-foreground font-light tracking-wide">
            {selectedPoint ? "Selected Position" : "Preview"}
          </p>
          <p className="text-sm font-light text-foreground tracking-wider">
            ({(selectedPoint || hoveredPoint)?.x.toFixed(1)},{" "}
            {(selectedPoint || hoveredPoint)?.y.toFixed(1)})
          </p>
        </div>
      )}
    </div>
  );
}
