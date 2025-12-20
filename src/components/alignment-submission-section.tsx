"use client";


import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlignmentChart } from "./alignment-chart";
import { Target } from "lucide-react";

interface DailyAxes {
  xNegativeLabel: string;
  xPositiveLabel: string;
  yNegativeLabel: string;
  yPositiveLabel: string;
}

interface AlignmentSubmissionSectionProps {
  hasSubmittedToday?: boolean;
  selectedPoint: { x: number; y: number } | null;
  selectedColor: string;
  dailyAxes?: DailyAxes;
  isSubmitting?: boolean;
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

  if (hasSubmittedToday) {
    return (
      <Card className="animate-slide-in">
        <CardContent className="p-8 md:p-10">
          <div className="text-center space-y-6">
            <div className="w-16 h-16 bg-sage-100 dark:bg-sage-800/50 border border-sage-200 dark:border-sage-700 flex items-center justify-center mx-auto">
              <Target className="w-8 h-8 text-sage-600 dark:text-sage-400" />
            </div>
            <div>
              <h3 className="font-serif text-2xl text-foreground mb-3">
                Already Plotted Today
              </h3>
              <p className="text-muted-foreground font-light leading-relaxed max-w-md mx-auto">
                You&apos;ve successfully submitted your alignment for today. Come back tomorrow for your next plot.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="animate-slide-in">
      <CardContent className="p-8 md:p-10">
        <div className="space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h3 className="font-serif text-2xl md:text-3xl text-foreground">
              Plot Your Daily Alignment
            </h3>
            {dailyAxes && (
              <div className="space-y-3">
                <p className="text-muted-foreground font-light leading-relaxed max-w-2xl mx-auto">
                  Today&apos;s chart. Click anywhere to place your position.
                </p>

              </div>
            )}
          </div>

          {/* Chart Container */}
          <div className="relative">
            <div className="bg-stone-100 dark:bg-sage-900/30 border border-sage-200 dark:border-sage-700 p-6 md:p-8">
              <AlignmentChart
                onPointSelect={onPointSelect}
                selectedPoint={selectedPoint}
                selectedColor={selectedColor}
                dailyAxes={dailyAxes}
              />
            </div>
          </div>

          {/* Submit Section */}
          {selectedPoint && (
            <div className="text-center space-y-6 animate-fade-in">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground font-light">
                  Position selected
                </p>
                <div className="text-lg font-light text-foreground tracking-wide">
                  ({selectedPoint.x.toFixed(1)}, {selectedPoint.y.toFixed(1)})
                </div>
              </div>

              <Button
                variant="primary"
                onClick={onSubmit}
                disabled={isSubmitting}
                className="px-8 py-3"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent animate-spin mr-2" />
                    Plotting...
                  </>
                ) : (
                  <>
                    <Target className="w-4 h-4 mr-2" />
                    Plot My Position
                  </>
                )}
              </Button>
            </div>
          )}

          {!selectedPoint && dailyAxes && (
            <div className="text-center">
              <p className="text-muted-foreground font-light">
                Tap anywhere on the chart to select your position
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
