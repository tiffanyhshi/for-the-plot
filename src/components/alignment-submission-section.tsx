"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlignmentChart } from "@/components/alignment-chart";
import {
  CheckCircle,
  Target,
  Sparkles,
  Calendar,
  Loader2,
  Check,
} from "lucide-react";

interface DailyAxes {
  xNegativeLabel: string;
  xPositiveLabel: string;
  yNegativeLabel: string;
  yPositiveLabel: string;
}

interface SelectedPoint {
  x: number;
  y: number;
}

interface AlignmentSubmissionSectionProps {
  hasSubmittedToday: boolean;
  selectedPoint: SelectedPoint | null;
  selectedColor: string;
  dailyAxes?: DailyAxes | null;
  isSubmitting: boolean;
  onPointSelect: (x: number, y: number) => void;
  onSubmit: () => void;
}

export function AlignmentSubmissionSection({
  hasSubmittedToday,
  selectedPoint,
  selectedColor,
  dailyAxes,
  isSubmitting,
  onPointSelect,
  onSubmit,
}: AlignmentSubmissionSectionProps) {
  const getCurrentDate = () => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (hasSubmittedToday) {
    return (
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 border border-green-200 dark:border-green-800">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                Today&apos;s alignment submitted!
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Check back tomorrow for a new prompt drop.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg pb-8">
      <CardHeader>
        <div className="text-center py-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-full text-blue-700 dark:text-blue-300 text-sm font-medium mb-6">
            <Calendar className="w-4 h-4" />
            Daily Check-in
          </div>
          <CardTitle className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Where are you at{" "}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              today?
            </span>
          </CardTitle>
          <CardDescription className="text-lg text-slate-600 dark:text-slate-400">
            {getCurrentDate()}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="px-8">
        <div className="flex flex-col lg:flex-row gap-6 h-full">
          <div className="grid lg:grid-cols-3 gap-6 items-stretch flex-1">
            {/* Chart */}
            <div className="lg:col-span-2 ">
              <AlignmentChart
                onPointSelect={onPointSelect}
                selectedPoint={selectedPoint}
                selectedColor={selectedColor}
                dailyAxes={dailyAxes}
              />
            </div>

            {/* Submission Panel */}
            <div className="flex flex-col lg:justify-between h-full gap-6 lg:gap-0">
              {selectedPoint ? (
                <Card className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-green-100 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">
                          Ready to Submit
                        </CardTitle>
                        <CardDescription>
                          Selected position for today
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Position Display */}
                    <div className="space-y-4">
                      {/* X Axis Slider */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400 mb-1">
                          <span>
                            {dailyAxes?.xNegativeLabel || "Structured"}
                          </span>
                          <span>{dailyAxes?.xPositiveLabel || "Creative"}</span>
                        </div>
                        <div className="relative">
                          <div className="h-2 bg-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800 rounded-full">
                            <div
                              className="absolute top-1/2 w-4 h-4 bg-white dark:bg-slate-100 rounded-full border-2 border-slate-300 dark:border-slate-600 shadow-lg transform -translate-y-1/2"
                              style={{
                                left: `${((selectedPoint.x + 10) / 20) * 100}%`,
                                transform: "translateX(-50%) translateY(-50%)",
                              }}
                            />
                          </div>
                        </div>
                        <div className="text-center">
                          <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {((selectedPoint.x + 10) / 2).toFixed(1)}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-400 ml-1">
                            / 10
                          </span>
                        </div>
                      </div>

                      {/* Y Axis Slider */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400 mb-1">
                          <span>
                            {dailyAxes?.yNegativeLabel || "Introverted"}
                          </span>
                          <span>
                            {dailyAxes?.yPositiveLabel || "Extroverted"}
                          </span>
                        </div>
                        <div className="relative">
                          <div className="h-2 bg-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800 rounded-full">
                            <div
                              className="absolute top-1/2 w-4 h-4 bg-white dark:bg-slate-100 rounded-full border-2 border-slate-300 dark:border-slate-600 shadow-lg transform -translate-y-1/2"
                              style={{
                                left: `${((selectedPoint.y + 10) / 20) * 100}%`,
                                transform: "translateX(-50%) translateY(-50%)",
                              }}
                            />
                          </div>
                        </div>
                        <div className="text-center">
                          <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {((selectedPoint.y + 10) / 2).toFixed(1)}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-400 ml-1">
                            / 10
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button
                      onClick={onSubmit}
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Submit Today&apos;s Alignment
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/50 dark:bg-slate-800/30 py-12">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center mb-4">
                      <Target className="w-6 h-6 text-slate-600 dark:text-slate-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                      Select Your Position
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
                      Click anywhere on the chart to set your alignment for
                      today
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* How it works card */}
              <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-950/30 rounded-lg flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <CardTitle className="text-base text-slate-900 dark:text-slate-100">
                      How it works
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pb-4">
                    Plot your daily position on a 2-axis alignment chart with
                    different themes each day. Track your personal streak and
                    join groups with friends to compare results. If at least 50%
                    of a group submits on the same day, the group earns a streak
                    too. New prompt drops every day.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
