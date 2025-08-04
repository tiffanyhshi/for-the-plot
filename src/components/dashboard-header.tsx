"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Target, LogOut } from "lucide-react";
import { useAuth } from "@/lib/hooks/use-auth";

interface DashboardHeaderProps {
  userName?: string | null;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  const { signOut, isLoading } = useAuth();
  return (
    <header className="border-b border-purple-200/60 dark:border-purple-800/60 backdrop-blur-xl bg-white/90 dark:bg-purple-950/90 sticky top-0 z-50 safe-area-inset-top">
      <div className="container mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between min-h-[60px]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
          </div>
          <span className="font-semibold text-lg sm:text-xl text-slate-900 dark:text-white truncate">
            For The Plot
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <Badge
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs sm:text-sm px-2 py-1"
          >
            {userName?.split(" ")[0]}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => signOut()}
            disabled={isLoading}
            className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 px-2 sm:px-3 h-8 sm:h-9 disabled:opacity-50"
          >
            {isLoading ? (
              <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 sm:mr-2" />
            )}
            <span className="hidden sm:inline">
              {isLoading ? "Signing Out..." : "Sign Out"}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
}
