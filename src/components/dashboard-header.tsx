"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Target, LogOut } from "lucide-react";

interface DashboardHeaderProps {
  userName?: string | null;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  return (
    <header className="border-b border-purple-200/60 dark:border-purple-800/60 backdrop-blur-xl bg-white/90 dark:bg-purple-950/90 sticky top-0 z-50">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-xl text-slate-900 dark:text-white">
              For The Plot
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
            >
              {userName?.split(" ")[0]}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
        </div>
      </div>
    </header>
  );
} 