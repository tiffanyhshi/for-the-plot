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
import { CheckCircle, ArrowRight, RefreshCw } from "lucide-react";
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

  const getPromptEmoji = () => {
    const prompts = ["🤔", "💭", "✨", "🎯", "📍", "🎪", "🌟", "🚀"];
    const today = new Date().getDate();
    return prompts[today % prompts.length];
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-purple-500" />
          <p className="text-gray-600 dark:text-gray-400">
            Loading your alignment...
          </p>
        </div>
      </div>
    );
  }

  if (todaysSubmission?.hasSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="max-w-md mx-auto text-center">
          <CardHeader>
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-2xl">All set for today! ✅</CardTitle>
            <CardDescription>
              You submitted your alignment at ({todaysSubmission.submission?.x},{" "}
              {todaysSubmission.submission?.y})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Redirecting to group view...
            </p>
            <Button
              onClick={() => router.push("/app/group")}
              className="w-full"
            >
              <ArrowRight className="w-4 h-4 mr-2" />
              View Group Chart
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-4 text-lg px-4 py-2">
            {getPromptEmoji()} For The Plot
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Where are you at today?
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-1">
            {getCurrentDate()}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Hey {session?.user?.name?.split(" ")[0]}! 👋
          </p>
        </div>

        {/* Alignment Chart */}
        <Card className="max-w-lg mx-auto mb-8">
          <CardHeader className="text-center">
            <CardTitle>Tap where you align today</CardTitle>
            <CardDescription>
              Choose your position on the 2-axis alignment chart
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AlignmentChart
              onPointSelect={(x, y) => setSelectedPoint({ x, y })}
              selectedPoint={selectedPoint}
              className="mb-4"
            />

            {selectedPoint && (
              <div className="text-center mb-4">
                <Badge variant="outline" className="text-sm">
                  Selected: ({selectedPoint.x}, {selectedPoint.y})
                </Badge>
              </div>
            )}

            <Button
              onClick={handleSubmit}
              disabled={!selectedPoint || submitMutation.isPending}
              className="w-full"
              size="lg"
            >
              {submitMutation.isPending ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Submit Today&apos;s Alignment
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Info */}
        <div className="text-center max-w-md mx-auto">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            💡 Once you submit, you&apos;ll see how your group aligns today!
          </p>
        </div>
      </div>
    </div>
  );
}
