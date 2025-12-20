"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";
import { LogOut, User } from "lucide-react";

interface DashboardHeaderProps {
  userName?: string;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  const { signOut, isAuthenticated } = useAuth();

  const handleSignOut = () => {
    signOut();
  };

  return (
    <header className="border-b border-sage-200 dark:border-sage-700 bg-stone-50/80 dark:bg-sage-950/80 backdrop-blur-sm">
      <div className="container mx-auto px-6 py-6 max-w-5xl">
        <div className="flex items-center justify-between">
          {/* Logo/Title */}
          <div className="flex items-center space-x-4">
            <h1 className="font-serif text-2xl md:text-3xl text-foreground">
              For The Plot
            </h1>
          </div>

          {/* User Actions */}
          {isAuthenticated && (
            <div className="flex items-center space-x-6">
              {userName && (
                <div className="hidden sm:flex items-center space-x-3">
                  <div className="w-8 h-8 bg-stone-200 dark:bg-sage-800 border border-sage-200 dark:border-sage-700 flex items-center justify-center">
                    <User className="w-4 h-4 text-sage-600 dark:text-sage-300" />
                  </div>
                  <span className="text-sm font-light text-foreground tracking-wide">
                    {userName}
                  </span>
                </div>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-foreground"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
