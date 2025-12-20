"use client";

/**
 * Doodle Layer - Folk illustration decorative motifs
 * Flat SVG shapes with thick strokes for poster vibe
 */

export function DoodleLayer() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Sparkle top left */}
      <svg
        className="absolute top-8 left-12 w-6 h-6 text-gold"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      {/* Sparkle top right */}
      <svg
        className="absolute top-20 right-16 w-5 h-5 text-paper"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      {/* Squiggle left side */}
      <svg
        className="absolute top-1/3 left-4 w-12 h-32 text-rust"
        viewBox="0 0 20 80"
      >
        <path
          d="M 10 0 Q 5 20, 10 40 T 10 80"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Squiggle right side */}
      <svg
        className="absolute bottom-1/4 right-8 w-16 h-24 text-olive"
        viewBox="0 0 30 60"
      >
        <path
          d="M 15 0 Q 25 15, 15 30 T 15 60"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Dot bottom left */}
      <svg
        className="absolute bottom-12 left-20 w-4 h-4 text-gold"
        viewBox="0 0 20 20"
      >
        <circle cx="10" cy="10" r="8" fill="currentColor" />
      </svg>

      {/* Circle outline bottom right */}
      <svg
        className="absolute bottom-16 right-12 w-8 h-8 text-paper"
        viewBox="0 0 40 40"
      >
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      </svg>

      {/* Small sparkles scattered */}
      <svg
        className="absolute top-1/2 left-1/4 w-4 h-4 text-gold opacity-60"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      <svg
        className="absolute bottom-1/3 right-1/3 w-3 h-3 text-rust opacity-70"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      {/* Wavy accent line behind title area */}
      <svg
        className="absolute top-4 left-1/2 -translate-x-1/2 w-64 h-3 text-olive opacity-20"
        viewBox="0 0 200 8"
      >
        <path
          d="M 0 4 Q 50 0, 100 4 T 200 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

