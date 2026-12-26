import { Sparkles, User } from "lucide-react";
import { getActiveBingoYear } from "@/lib/bingo-config";

interface BingoPageHeaderProps {
  title?: string;
  year?: number;
  username?: string;
  userImage?: string | null;
  subtitle?: string;
}

export function BingoPageHeader({
  title,
  year,
  username,
  userImage,
  subtitle,
}: BingoPageHeaderProps) {
  const displayTitle = title ?? `${year ?? getActiveBingoYear()} bingo`;

  return (
    <div className="mb-6 md:mb-8 text-center space-y-4 md:space-y-6 relative z-10">
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <h1 className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tight text-ink">
          {displayTitle}
        </h1>
        <Sparkles
          className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 flex-shrink-0"
          strokeWidth={2}
          style={{ color: "#E54B01" }}
        />
      </div>

      {/* Decorative line */}
      <div className="flex justify-center">
        <svg width="120" height="6" viewBox="0 0 160 6" className="sm:w-[160px]">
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
        <div className="flex items-center justify-center gap-3 px-2">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#BC94AF] border-[2px] sm:border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden shadow-folk-button flex-shrink-0">
            {userImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={userImage} alt={username} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-paper" strokeWidth={3} />
            )}
          </div>
          <p className="text-xs sm:text-sm md:text-base font-bold lowercase text-ink/70">
            @{username}&rsquo;s bingo card
          </p>
        </div>
      )}

      {subtitle && (
        <p className="text-xs sm:text-sm font-black lowercase text-[#C46C46]">{subtitle}</p>
      )}
    </div>
  );
}
