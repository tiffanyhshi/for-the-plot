"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlignmentChart } from "@/components/alignment-chart";
import {
  CheckCircle,
  RefreshCw,
  Target,
  Sparkles,
  Calendar,
  Users,
} from "lucide-react";
import {
  useTodaysSubmission,
  useSubmitAlignment,
} from "@/lib/hooks/use-alignment";

export default function AppPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [selectedPoint, setSelectedPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const { data: todaysSubmission, isLoading } = useTodaysSubmission();
  const submitMutation = useSubmitAlignment();

  useEffect(() => {
    if (todaysSubmission?.hasSubmitted) {
      // Redirect to group view after a short delay to show success state
      const timer = setTimeout(() => {
        router.push("/app/group");
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [todaysSubmission?.hasSubmitted, router]);

  const handleSubmit = async () => {
    if (!selectedPoint) return;
    await submitMutation.mutateAsync(selectedPoint);
  };

  const getCurrentDate = () => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            Loading your alignment...
          </p>
        </div>
      </div>
    );
  }

  if (todaysSubmission?.hasSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 flex items-center justify-center p-6">
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 w-full max-w-md text-center">
          <CardHeader className="pb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
              Perfect! You&apos;re all set
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400 text-lg">
              You submitted your alignment at{" "}
              <span className="font-mono bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-900 dark:text-white">
                ({todaysSubmission.submission?.x}, {todaysSubmission.submission?.y})
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => router.push("/app/group")}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 w-full py-3 text-lg font-medium"
            >
              <Users className="w-5 h-5 mr-2" />
              View Group Alignment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200/60 dark:border-slate-800/60 backdrop-blur-xl bg-white/80 dark:bg-slate-950/80 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-xl text-slate-900 dark:text-white">For The Plot</span>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300">
              {session?.user?.name?.split(" ")[0]}
            </Badge>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-6xl">
        {/* Page Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-full text-blue-700 dark:text-blue-300 text-sm font-medium mb-6">
            <Calendar className="w-4 h-4" />
            Daily Check-in
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4 leading-tight">
            Where are you at
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"> today?</span>
          </h1>
          
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            {getCurrentDate()}
          </p>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Alignment Chart */}
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center">
                  <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                    Alignment Chart
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Click anywhere to set your position for today
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <AlignmentChart
                onPointSelect={(x, y) => setSelectedPoint({ x, y })}
                selectedPoint={selectedPoint}
                className="mb-6"
              />
            </CardContent>
          </Card>

          {/* Submission Panel */}
          <div className="space-y-6">
            {selectedPoint ? (
              <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-green-100 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                        Selected Position
                      </CardTitle>
                      <CardDescription className="text-slate-600 dark:text-slate-400">
                        Ready to submit your alignment
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-6 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">X-Axis</p>
                      <p className="text-3xl font-bold text-slate-900 dark:text-white">{selectedPoint.x}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {selectedPoint.x > 0 ? "Creative" : "Structured"}
                      </p>
                    </div>
                    <div className="text-center p-6 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Y-Axis</p>
                      <p className="text-3xl font-bold text-slate-900 dark:text-white">{selectedPoint.y}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {selectedPoint.y > 0 ? "Extroverted" : "Introverted"}
                      </p>
                    </div>
                  </div>
                  
                  <Button
                    onClick={handleSubmit}
                    disabled={submitMutation.isPending}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 w-full py-3 text-lg font-medium"
                  >
                    {submitMutation.isPending ? (
                      <>
                        <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Submit Today&apos;s Alignment
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white dark:bg-slate-900 border-dashed border-2 border-slate-300 dark:border-slate-600 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200">
                <CardContent className="pt-6 text-center py-12">
                  <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Target className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                    Select Your Position
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400">
                    Click anywhere on the alignment chart to set your position for today
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Info Card */}
            <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200">
              <CardContent className="pt-6">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/40 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">How it works</h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      Position yourself on the classic 2-axis alignment chart. The X-axis represents your creative vs structured approach, while the Y-axis shows your introverted vs extroverted energy. After submitting, you&apos;ll see how your group aligns today.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
 