import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogIn, Target, Users, TrendingUp } from "lucide-react";
import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 sm:py-16">
        {/* Header */}
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="secondary" className="mb-4 text-lg px-4 py-2">
            🎯 For The Plot
          </Badge>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
            Where do you align
            <span className="text-purple-600 dark:text-purple-400">
              {" "}
              today?
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-8">
            Track your daily alignment on the classic 2-axis chart. Share with
            friends and see how your group aligns together! 📊✨
          </p>
        </div>

        {/* Features */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12 sm:mb-16 max-w-4xl mx-auto">
          <Card className="text-center hover:shadow-lg transition-all hover:scale-105">
            <CardHeader className="pb-4">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <CardTitle className="text-lg">Daily Check-ins</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Submit your position on the alignment chart every day 🎯
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-all hover:scale-105">
            <CardHeader className="pb-4">
              <div className="w-12 h-12 bg-pink-100 dark:bg-pink-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-pink-600 dark:text-pink-400" />
              </div>
              <CardTitle className="text-lg">Friend Groups</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create or join groups to see how everyone aligns 👥
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-all hover:scale-105 sm:col-span-2 lg:col-span-1">
            <CardHeader className="pb-4">
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <CardTitle className="text-lg">Track Patterns</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                See how your alignment changes over time 📈
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Demo Chart */}
        <Card className="max-w-md mx-auto mb-12 sm:mb-16">
          <CardHeader className="text-center">
            <CardTitle>The Alignment Chart</CardTitle>
            <CardDescription>
              Tap where you align today (-10 to +10 on each axis)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative aspect-square bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
              {/* Quadrant Labels */}
              <div className="absolute top-2 left-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                📚 Structured
              </div>
              <div className="absolute top-2 right-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                🎨 Creative
              </div>
              <div className="absolute bottom-2 left-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                🏠 Introverted
              </div>
              <div className="absolute bottom-2 right-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                🎉 Extroverted
              </div>

              {/* Center lines */}
              <div className="absolute top-0 left-1/2 w-px h-full bg-gray-300 dark:bg-gray-600"></div>
              <div className="absolute top-1/2 left-0 w-full h-px bg-gray-300 dark:bg-gray-600"></div>

              {/* Demo point */}
              <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-purple-500 rounded-full shadow-lg animate-pulse"></div>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="text-center">
          <Card className="max-w-sm mx-auto bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Ready to start? 🚀</CardTitle>
              <CardDescription>
                Sign in with Google to begin tracking your daily alignment
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/api/auth/signin">
                <Button className="w-full" size="lg">
                  <LogIn className="w-5 h-5 mr-2" />
                  Log in with Google
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="mt-16 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>Built with ❤️ using Next.js, Tailwind CSS, and shadcn/ui</p>
        </div>
      </div>
    </div>
  );
}
