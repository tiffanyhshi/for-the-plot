export function BingoInstructions() {
  return (
    <div className="mt-6 max-w-2xl mx-auto bg-paper/50 border-[3px] border-ink rounded-[20px] p-6 md:p-8">
      <h3 className="text-2xl md:text-3xl font-black uppercase text-ink mb-4 tracking-tight text-center">
        how to play
      </h3>
      <div className="space-y-3">
        <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#F4B83F">
            <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
          </svg>
          <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
            drop in 25 <span className="font-black italic">short</span> goals.
            keep it short + sweet.
          </p>
        </div>
        <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#BC94AF"
            strokeWidth="3"
          >
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <path d="M 8 12 L 11 15 L 16 9" />
          </svg>
          <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
            click a square for the backstory + to add progress pics.
          </p>
        </div>
        <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#E54B01">
            <circle cx="12" cy="12" r="10" />
            <path
              d="M 7 12 L 10 15 L 17 8"
              fill="none"
              stroke="#F4F0E6"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
            do the thing → mark it{" "}
            <span className="font-black uppercase">done</span>.
            (we&rsquo;re celebrating accordingly.)
          </p>
        </div>
        <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#C46C46"
            strokeWidth="3"
          >
            <path d="M 4 16 L 4 20 L 20 20 L 20 16" />
            <path d="M 12 4 L 12 16 M 8 12 L 12 16 L 16 12" />
          </svg>
          <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
            accountability loves company.
            <br />
            drop your bingo card in the group chat.
          </p>
        </div>
      </div>
    </div>
  );
}

