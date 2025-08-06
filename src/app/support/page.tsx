import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Support - For The Plot",
  description: "Get help and support for For The Plot app",
};

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white/90 dark:bg-purple-950/90 backdrop-blur-xl rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">
            Support & Help
          </h1>

          <div className="prose prose-slate dark:prose-invert max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Getting Help</h2>
              <p>
                Need help with For The Plot? We&apos;re here to assist you!
                Whether you&apos;re having technical issues, have questions
                about features, or want to provide feedback, there are several
                ways to get support.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Contact Support</h2>
              <div className="bg-slate-100 dark:bg-slate-800 rounded-lg p-6 mb-4">
                <h3 className="text-lg font-medium mb-3">Email Support</h3>
                <p className="mb-2">
                  For technical issues, bug reports, or general questions:
                </p>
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
                  <h3 className="font-semibold mb-2">How do I join a group?</h3>
                  <p>
                    You can join a group in two ways: enter a group code in the
                    &quot;Join Group&quot; section on the main page, or click on
                    a shareable group link that someone shared with you.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">
                    I can&apos;t submit my daily alignment
                  </h3>
                  <p>
                    Make sure you&apos;re signed in and haven&apos;t already
                    submitted today. You can only submit one alignment per day.
                    If you&apos;re still having issues, try refreshing the page
                    or signing out and back in.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">
                    How do I change my profile color?
                  </h3>
                  <p>
                    Click the edit button (pencil icon) in your profile section
                    at the top of the main page. You can then select from the
                    available colors and save your changes.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">
                    Why isn&apos;t my group showing my submission?
                  </h3>
                  <p>
                    Group data updates when you submit your alignment. Make sure
                    you&apos;ve submitted today&apos;s alignment and refresh the
                    page. If the issue persists, contact support.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="font-semibold mb-2">
                    Can I change my submission after submitting?
                  </h3>
                  <p>
                    No, daily alignments are final once submitted. This ensures
                    consistency and fairness within groups. You&apos;ll be able
                    to submit a new alignment tomorrow.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Reporting Issues</h2>
              <p className="mb-4">
                When reporting a bug or technical issue, please include:
              </p>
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
                Have an idea for a new feature or improvement? We&apos;d love to
                hear from you! Send your suggestions to the email above. While
                we can&apos;t implement every request, we carefully consider all
                feedback.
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
                Please contact us directly via email and we&apos;ll assist you
                promptly.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Privacy & Data</h2>
              <p>
                Questions about how we handle your data? Check out our{" "}
                <a
                  href="/privacy"
                  className="text-purple-600 dark:text-purple-400 hover:underline"
                >
                  Privacy Policy
                </a>{" "}
                for detailed information about data collection, usage, and your
                rights.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
