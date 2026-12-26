import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Support - 2027 Bingo",
  description: "Get help and support for 2027 Bingo app",
};

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white/90 dark:bg-purple-950/90 backdrop-blur-xl rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">Support & Help</h1>

          <div className="prose prose-slate dark:prose-invert max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Getting Help</h2>
              <p>
                Need help with 2027 Bingo? We&apos;re here to assist you! Whether you&apos;re having
                technical issues, have questions about features, or want to provide feedback, there
                are several ways to get support.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Contact Support</h2>
              <div className="bg-slate-100 dark:bg-slate-800 rounded-lg p-6 mb-4">
                <h3 className="text-lg font-medium mb-3">Email Support</h3>
                <p className="mb-2">For technical issues, bug reports, or general questions:</p>
                <p className="font-medium text-purple-600 dark:text-purple-400">
                  fortheplot.social at gmail dot com
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                  We typically respond within 24-48 hours.
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Common Questions</h2>

              <div className="space-y-6">
                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">How do I add goals to my bingo card?</h3>
                  <p>
                    Click on any empty cell in your bingo grid to open a modal where you can add
                    your goal, description, and mark it as complete. You can also upload progress
                    photos to track your journey.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">How do I add friends?</h3>
                  <p>
                    Open the menu (top left) and tap &quot;Friend Requests&quot;. You can send a
                    friend request by entering someone&apos;s username. Once they accept,
                    you&apos;ll see their goals and activity in your feed.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">Can I make my bingo card private?</h3>
                  <p>
                    Yes! In the menu, go to &quot;Edit Profile&quot; and you can toggle your profile
                    to private. Only people you accept as friends will be able to see your goals.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">How do progress photos work?</h3>
                  <p>
                    When editing a goal, you can upload photos to document your progress. These
                    photos appear in a gallery below the upload button and are visible to your
                    friends when they view your card.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">What&apos;s the feed for?</h3>
                  <p>
                    The feed shows updates from your friends - when they add new goals, mark goals
                    complete, or upload progress photos. It&apos;s a great way to stay motivated and
                    cheer each other on!
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Reporting Issues</h2>
              <p className="mb-4">When reporting a bug or technical issue, please include:</p>
              <ul>
                <li>What device and browser you&apos;re using</li>
                <li>What you were trying to do when the issue occurred</li>
                <li>Any error messages you saw</li>
                <li>Screenshots if applicable</li>
              </ul>
              <p className="mt-4">
                This information helps us diagnose and fix issues more quickly.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Feature Requests</h2>
              <p>
                Have an idea for a new feature or improvement? We&apos;d love to hear from you! Send
                your suggestions to the email above. While we can&apos;t implement every request, we
                carefully consider all feedback.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Account Issues</h2>
              <p className="mb-4">For account-related concerns such as:</p>
              <ul>
                <li>Problems signing in with Google or Apple</li>
                <li>Account deletion requests</li>
                <li>Data export requests</li>
                <li>Privacy concerns</li>
              </ul>
              <p className="mt-4">
                Please contact us directly via email and we&apos;ll assist you promptly.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Privacy & Data</h2>
              <p>
                Questions about how we handle your data? Check out our{" "}
                <a href="/privacy" className="text-purple-600 dark:text-purple-400 hover:underline">
                  Privacy Policy
                </a>{" "}
                for detailed information about data collection, usage, and your rights.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
