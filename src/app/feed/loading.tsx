import { Loader2 } from "lucide-react";

export default function FeedLoading() {
  return (
    <div className="min-h-screen bg-ink flex flex-col">
      <div className="px-4 pt-6 pb-4 flex justify-center">
        <div className="flex gap-2 max-w-md w-full">
          <div className="flex-1 h-11 rounded-[16px] border-[3px] border-ink/40 bg-paper/10 animate-pulse" />
          <div className="flex-1 h-11 rounded-[16px] border-[3px] border-ink/40 bg-paper/10 animate-pulse" />
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-24 gap-4">
        <Loader2 className="w-8 h-8 text-paper animate-spin" strokeWidth={3} aria-hidden />
        <div className="w-full max-w-lg space-y-4">
          <div className="h-40 rounded-[20px] border-[3px] border-ink/30 bg-paper/10 animate-pulse" />
          <div className="h-40 rounded-[20px] border-[3px] border-ink/30 bg-paper/10 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
