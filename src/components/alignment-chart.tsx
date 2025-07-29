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

const COLORS = [
  "#3B82F6", // blue
  "#10B981", // green
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#F59E0B", // amber
  "#EF4444", // red
  "#6366F1", // indigo
  "#14B8A6", // teal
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
    <div className={cn("relative px-8", className)}>
      {/* Chart Container */}
      <div
        className={cn(
          "relative aspect-square bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden",
          disabled
            ? "cursor-default"
            : "cursor-crosshair hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-lg transition-all duration-200",
        )}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Background grid */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(100, 116, 139, 0.15) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        ></div>

        {/* Quadrant backgrounds */}
        <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20"></div>
        <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-gradient-to-bl from-purple-50/50 to-transparent dark:from-purple-950/20"></div>
        <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-gradient-to-tr from-green-50/50 to-transparent dark:from-green-950/20"></div>
        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-gradient-to-tl from-pink-50/50 to-transparent dark:from-pink-950/20"></div>

        {/* Axis Lines with Labels and Arrowheads */}
        {/* X-axis line */}
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-300 dark:bg-slate-600 pointer-events-none"></div>

        {/* Y-axis line */}
        <div className="absolute top-0 left-1/2 w-0.5 h-full bg-slate-300 dark:bg-slate-600 pointer-events-none"></div>

        {/* Extended axis lines with labels */}
        {/* X-axis negative (left) */}
        <div className="absolute top-1/2 left-0 w-1/2 h-px pointer-events-none">
          {/* Line segments with gap for label */}
          <div className="absolute left-0 top-0 w-4 h-px bg-slate-400/60 dark:bg-slate-500/60"></div>
          <div
            className="absolute right-0 top-0 h-px bg-slate-400/60 dark:bg-slate-500/60"
            style={{ width: "calc(50% - 16px)" }}
          ></div>
          {/* Label with background */}
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xs italic text-slate-500 dark:text-slate-400 transition-colors duration-200 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-900/50 px-1">
            {dailyAxes.xNegativeLabel}
          </div>
        </div>

        {/* X-axis positive (right) */}
        <div className="absolute top-1/2 right-0 w-1/2 h-px pointer-events-none">
          {/* Line segments with gap for label */}
          <div className="absolute right-0 top-0 w-4 h-px bg-slate-400/60 dark:bg-slate-500/60"></div>
          <div
            className="absolute left-0 top-0 h-px bg-slate-400/60 dark:bg-slate-500/60"
            style={{ width: "calc(50% - 16px)" }}
          ></div>
          {/* Label with background */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs italic text-slate-500 dark:text-slate-400 transition-colors duration-200 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-900/50 px-1">
            {dailyAxes.xPositiveLabel}
          </div>
        </div>

        {/* Y-axis positive (top) */}
        <div className="absolute top-0 left-1/2 w-px h-1/2 pointer-events-none">
          {/* Line segments with gap for label */}
          <div className="absolute top-0 left-0 w-px h-4 bg-slate-400/60 dark:bg-slate-500/60"></div>
          <div
            className="absolute bottom-0 left-0 w-px bg-slate-400/60 dark:bg-slate-500/60"
            style={{ height: "calc(50% - 16px)" }}
          ></div>
          {/* Label with background */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 text-xs italic text-slate-500 dark:text-slate-400 transition-colors duration-200 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-900/50 px-1">
            {dailyAxes.yPositiveLabel}
          </div>
        </div>

        {/* Y-axis negative (bottom) */}
        <div className="absolute bottom-0 left-1/2 w-px h-1/2 pointer-events-none">
          {/* Line segments with gap for label */}
          <div className="absolute bottom-0 left-0 w-px h-4 bg-slate-400/60 dark:bg-slate-500/60"></div>
          <div
            className="absolute top-0 left-0 w-px bg-slate-400/60 dark:bg-slate-500/60"
            style={{ height: "calc(50% - 16px)" }}
          ></div>
          {/* Label with background */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs italic text-slate-500 dark:text-slate-400 transition-colors duration-200 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-900/50 px-1">
            {dailyAxes.yNegativeLabel}
          </div>
        </div>

        {/* Data points */}
        {points.map((point, index) => {
          // Generate a deterministic RGB color based on user ID
          const generateRGBColor = (id: string) => {
            const hash = id.charCodeAt(0) * 137;
            const r = (hash % 155) + 100; // 100-255 range
            const g = ((hash * 2) % 155) + 100;
            const b = ((hash * 3) % 155) + 100;
            return `rgb(${r}, ${g}, ${b})`;
          };

          const pointColor =
            (point.user && "color" in point.user
              ? point.user.color
              : undefined) ||
            point.color ||
            (point.user?.id ? generateRGBColor(point.user.id) : "#3B82F6");
          const firstName = point.user?.name?.split(" ")[0] || "Anonymous";

          return (
            <div
              key={index}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
              style={{
                left: `${coordinateToPixel(point.x)}%`,
                top: `${coordinateToPixel(point.y, true)}%`,
              }}
            >
              {/* Point circle */}
              <div
                className="w-3 h-3 rounded-full shadow-lg hover:scale-110 transition-transform duration-200"
                style={{
                  backgroundColor: pointColor,
                }}
                title={point.user?.name || "Anonymous"}
              />

              {/* First name label */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded text-xs font-medium text-slate-700 dark:text-slate-300 shadow-sm whitespace-nowrap">
                {firstName}
              </div>

              {/* Hover tooltip with full name */}
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                {point.user?.name || "Anonymous"}
              </div>
            </div>
          );
        })}

        {/* Selected point */}
        {selectedPoint && (
          <div
            className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg pointer-events-none animate-pulse"
            style={{
              left: `${coordinateToPixel(selectedPoint.x)}%`,
              top: `${coordinateToPixel(selectedPoint.y, true)}%`,
              backgroundColor: selectedColor,
            }}
          />
        )}

        {/* Hover point */}
        {hoverPoint && !disabled && (
          <div
            className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-400 bg-white/80 pointer-events-none"
            style={{
              left: `${coordinateToPixel(hoverPoint.x)}%`,
              top: `${coordinateToPixel(hoverPoint.y, true)}%`,
            }}
          >
            {/* Preview dot */}
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: selectedColor }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
