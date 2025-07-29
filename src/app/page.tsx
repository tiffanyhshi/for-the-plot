"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlignmentChart } from "@/components/alignment-chart";
import { LogIn, Target } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useDailyAxes } from "@/lib/hooks/use-alignment";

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

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { data: dailyAxes } = useDailyAxes();
  const [name, setName] = useState("");
  const [selectedPoint, setSelectedPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/app");
    }
  }, [status, router]);

  const handleSavePosition = () => {
    if (!name.trim() || !selectedPoint) return;
    // For now, just show an alert - we'll implement saving later
    alert(
      `${name}'s position (${selectedPoint.x}, ${selectedPoint.y}) saved! Sign in to compare with friends.`,
    );
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center mx-auto mb-4">
            <div className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400 border-2 border-current border-t-transparent rounded-full" />
          </div>
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b border-purple-200/60 dark:border-purple-800/60 backdrop-blur-xl bg-white/90 dark:bg-purple-950/90 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-xl text-slate-900 dark:text-white">
              For The Plot
            </span>
          </div>
          <Link href="/api/auth/signin">
            <Button
              variant="outline"
              size="sm"
              className="border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800 transition-all duration-200 text-slate-600 dark:text-slate-400"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-8">
            <div className="space-y-8">
              {/* Input Section */}
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Where do you align today?
                </h2>
                <p className="text-slate-600 dark:text-slate-400">
                  Click anywhere on the chart to plot your position. Sign in to
                  save your daily alignment and compare with friends.
                </p>
                <div className="flex gap-4">
                  <Input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="max-w-xs"
                  />
                  <Button
                    onClick={handleSavePosition}
                    disabled={!name.trim() || !selectedPoint}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 text-white"
                  >
                    Plot My Position
                  </Button>
                </div>

                {/* Color Selection */}
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    Pick your color:
                  </span>
                  <div className="flex gap-2">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${
                          selectedColor === color
                            ? "ring-2 ring-offset-2 ring-purple-500 scale-110"
                            : ""
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setSelectedColor(color)}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Chart */}
              <AlignmentChart
                onPointSelect={(x, y) => setSelectedPoint({ x, y })}
                selectedPoint={selectedPoint}
                selectedColor={selectedColor}
                dailyAxes={dailyAxes}
              />
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
