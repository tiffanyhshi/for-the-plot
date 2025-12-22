"use client";

/**
 * Doodle Layer - Folk illustration decorative motifs
 * Flat SVG shapes with thick strokes for poster vibe
 * Colors: Whimsical Charm palette (poppy, mauve, butter, lavenderGray, terracotta, pink sparkles)
 */

export function DoodleLayer() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[20px] sm:rounded-[28px]">
      {/* Sparkle top left - butter yellow */}
      <svg
        className="absolute top-3 left-3 sm:top-8 sm:left-12 w-3 h-3 sm:w-6 sm:h-6 opacity-80 sm:opacity-100"
        viewBox="0 0 24 24"
        fill="#F4B83F"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      {/* Sparkle top right - pink sparkle - hide on small mobile */}
      <svg
        className="hidden sm:block absolute top-20 right-16 w-5 h-5"
        viewBox="0 0 24 24"
        fill="#FBADDD"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      {/* Squiggle left side - poppy orange - smaller and less intrusive on mobile */}
      <svg
        className="absolute top-1/3 -left-1 sm:left-4 w-6 h-16 sm:w-12 sm:h-32 opacity-60 sm:opacity-100"
        viewBox="0 0 20 80"
      >
        <path
          d="M 10 0 Q 5 20, 10 40 T 10 80"
          fill="none"
          stroke="#E54B01"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {/* Squiggle right side - mauve - hide on mobile */}
      <svg
        className="hidden sm:block absolute bottom-1/4 right-8 w-16 h-24"
        viewBox="0 0 30 60"
      >
        <path
          d="M 15 0 Q 25 15, 15 30 T 15 60"
          fill="none"
          stroke="#BC94AF"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {/* Dot bottom left - butter - hide on small mobile */}
      <svg
        className="hidden sm:block absolute bottom-12 left-20 w-4 h-4"
        viewBox="0 0 20 20"
      >
        <circle cx="10" cy="10" r="8" fill="#F4B83F" />
      </svg>

      {/* Circle outline bottom right - terracotta */}
      <svg
        className="absolute bottom-8 right-4 sm:bottom-16 sm:right-12 w-5 h-5 sm:w-8 sm:h-8 opacity-60 sm:opacity-100"
        viewBox="0 0 40 40"
      >
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke="#C46C46"
          strokeWidth="2"
        />
      </svg>

      {/* Small sparkles scattered - hide on mobile */}
      <svg
        className="hidden sm:block absolute top-1/2 left-1/4 w-4 h-4 opacity-60"
        viewBox="0 0 24 24"
        fill="#FBADDD"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      <svg
        className="hidden sm:block absolute bottom-1/3 right-1/3 w-3 h-3 opacity-70"
        viewBox="0 0 24 24"
        fill="#E54B01"
      >
        <path d="M12 0 L13.5 10.5 L24 12 L13.5 13.5 L12 24 L10.5 13.5 L0 12 L10.5 10.5 Z" />
      </svg>

      {/* Wavy accent line behind title area - ink - subtle on mobile */}
      <svg
        className="absolute top-1 sm:top-4 left-1/2 -translate-x-1/2 w-32 h-1 sm:w-64 sm:h-3 opacity-10 sm:opacity-20"
        viewBox="0 0 200 8"
      >
        <path
          d="M 0 4 Q 50 0, 100 4 T 200 4"
          fill="none"
          stroke="#121313"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

