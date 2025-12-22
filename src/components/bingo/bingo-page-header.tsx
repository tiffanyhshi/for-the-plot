import { Sparkles } from "lucide-react";

interface BingoPageHeaderProps {
  username?: string;
}

export function BingoPageHeader({ username }: BingoPageHeaderProps) {
  return (
    <div className="mb-8 text-center space-y-6 relative z-10">
      <div className="flex items-center justify-center gap-4">
        <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tight text-ink">
          2026 bingo
        </h1>
        <Sparkles
          className="w-8 h-8 md:w-10 md:h-10"
          strokeWidth={2}
          style={{ color: "#E54B01" }}
        />
      </div>

      {/* Decorative line */}
      <div className="flex justify-center">
        <svg width="160" height="6" viewBox="0 0 160 6">
          <path
            d="M 0 3 Q 40 0, 80 3 T 160 3"
            stroke="#BC94AF"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {username && (
        <p className="text-sm md:text-base font-bold lowercase text-ink/70">
          @{username}&rsquo;s bingo card
        </p>
      )}
    </div>
  );
}

