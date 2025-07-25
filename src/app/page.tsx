import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  LogIn,
  Target,
  Users,
  TrendingUp,
  CheckCircle,
  Sparkles,
  BarChart3,
  Shield,
} from "lucide-react";
import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200/60 dark:border-slate-800/60 backdrop-blur-xl bg-white/80 dark:bg-slate-950/80 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-xl text-slate-900 dark:text-white">For The Plot</span>
          </div>
          <Link href="/api/auth/signin">
            <Button variant="outline" size="sm" className="border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800 transition-all duration-200">
              <LogIn className="w-4 h-4 mr-2" />
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6">
        {/* Hero Section */}
        <section className="py-20 text-center">
          <div className="mx-auto max-w-4xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-full text-blue-700 dark:text-blue-300 text-sm font-medium mb-8">
              <Sparkles className="w-4 h-4" />
              Track your daily alignment
            </div>
            
            <h1 className="text-5xl md:text-6xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
              Discover your
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"> alignment patterns</span>
            </h1>
            
            <p className="text-xl text-slate-600 dark:text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
              Track your position on the classic alignment chart daily. Connect with friends to discover how your group aligns and evolves together.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/api/auth/signin">
                <Button className="bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 px-8 py-3 text-lg font-medium">
                  <LogIn className="w-5 h-5 mr-2" />
                  Get Started Free
                </Button>
              </Link>
              <Button variant="outline" className="border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800 px-8 py-3 text-lg">
                Learn More
              </Button>
            </div>
          </div>
        </section>

        {/* Demo Chart Section */}
        <section className="py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
              The Alignment Chart
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Position yourself on the classic 2-axis chart and see how you align with your friends
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto">
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 p-8">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="relative aspect-square bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                  {/* Background grid */}
                  <div className="absolute inset-0 opacity-20" style={{backgroundImage: "radial-gradient(circle, rgba(100, 116, 139, 0.15) 1px, transparent 1px)", backgroundSize: "20px 20px"}}></div>
                  
                  {/* Quadrant backgrounds */}
                  <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20"></div>
                  <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-gradient-to-bl from-purple-50/50 to-transparent dark:from-purple-950/20"></div>
                  <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-gradient-to-tr from-green-50/50 to-transparent dark:from-green-950/20"></div>
                  <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-gradient-to-tl from-orange-50/50 to-transparent dark:from-orange-950/20"></div>

                  {/* Quadrant Labels */}
                                      <div className="absolute top-4 left-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📚</span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Structured</span>
                    </div>
                  </div>
                                      <div className="absolute top-4 right-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🎨</span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Creative</span>
                    </div>
                  </div>
                                      <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🏠</span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Introverted</span>
                    </div>
                  </div>
                                      <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 rounded-lg shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🎉</span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Extroverted</span>
                    </div>
                  </div>
                  
                  {/* Grid Lines */}
                  <div className="absolute top-0 left-1/2 w-0.5 h-full bg-slate-300 dark:bg-slate-600"></div>
                                     <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-300 dark:bg-slate-600"></div>
                   
                   {/* Demo Points */}
                   <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-md"></div>
                   <div className="absolute bottom-1/4 left-1/4 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-md"></div>
                   <div className="absolute top-3/4 right-1/4 w-3 h-3 bg-purple-500 rounded-full border-2 border-white shadow-md"></div>
                   <div className="absolute top-1/2 left-2/3 w-3 h-3 bg-orange-500 rounded-full border-2 border-white shadow-md"></div>
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-slate-700 dark:text-slate-300">Sarah - Creative Extrovert</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-slate-700 dark:text-slate-300">Mike - Structured Introvert</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      <span className="text-slate-700 dark:text-slate-300">Alex - Creative Introvert</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span className="text-slate-700 dark:text-slate-300">Jamie - Balanced</span>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      <strong>Today&apos;s group alignment:</strong> Your team is showing diverse perspectives with strong creative energy!
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
              Everything you need to track alignment
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Simple, powerful tools to understand and visualize how you and your friends align over time
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Daily Check-ins */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-200 p-6">
              <div className="mb-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center mb-4">
                  <Target className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  Daily Check-ins
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Submit your position on the alignment chart every day. Track how your perspective evolves over time.
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                Ready to use
              </div>
            </Card>

            {/* Group Insights */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-200 p-6">
              <div className="mb-4">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-950/30 rounded-xl flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  Group Insights
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Create or join groups to see how everyone aligns. Discover patterns and diversity in your team.
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                Ready to use
              </div>
            </Card>

            {/* Pattern Analytics */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-200 p-6">
              <div className="mb-4">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-950/30 rounded-xl flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  Pattern Analytics
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Visualize trends and changes in alignment over time. Understand your group&apos;s dynamics.
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                Ready to use
              </div>
            </Card>

            {/* Privacy First */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-200 p-6">
              <div className="mb-4">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-950/30 rounded-xl flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  Privacy First
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Your data stays private. Only share with groups you choose to join. No tracking or ads.
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                Built-in
              </div>
            </Card>

            {/* Real-time Sync */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-200 p-6">
              <div className="mb-4">
                <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-950/30 rounded-xl flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  Real-time Sync
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  See group updates instantly. Know when friends submit their daily alignment positions.
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                Always on
              </div>
            </Card>

            {/* Cross Platform */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-200 p-6">
              <div className="mb-4">
                <div className="w-12 h-12 bg-pink-100 dark:bg-pink-950/30 rounded-xl flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-pink-600 dark:text-pink-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  Cross Platform
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Access from any device. Responsive design that works perfectly on mobile, tablet, and desktop.
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                Everywhere
              </div>
            </Card>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-12 text-center text-white">
            <h2 className="text-3xl font-bold mb-4">
              Ready to discover your alignment?
            </h2>
            <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
              Join thousands of users tracking their daily alignment. Connect with friends and discover patterns together.
            </p>
            <Link href="/api/auth/signin">
              <Button className="bg-white text-blue-600 hover:bg-slate-100 shadow-lg hover:shadow-xl transition-all duration-200 px-8 py-3 text-lg font-medium">
                <LogIn className="w-5 h-5 mr-2" />
                Start Tracking Today
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Target className="w-3 h-3 text-white" />
            </div>
            <span className="font-semibold text-slate-900 dark:text-white">For The Plot</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            Track your alignment. Connect with friends. Discover patterns.
          </p>
        </div>
      </footer>
    </div>
  );
}
 