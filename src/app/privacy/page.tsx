import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy - For The Plot",
  description: "Privacy policy for For The Plot app",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white/90 dark:bg-purple-950/90 backdrop-blur-xl rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">
            Privacy Policy
          </h1>

          <div className="prose prose-slate dark:prose-invert max-w-none">
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              <strong>Last updated:</strong> {new Date().toLocaleDateString()}
            </p>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Overview</h2>
              <p>
                For The Plot (&quot;we,&quot; &quot;our,&quot; or
                &quot;us&quot;) is committed to protecting your privacy. This
                Privacy Policy explains how we collect, use, and protect your
                information when you use our app.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">
                Information We Collect
              </h2>

              <h3 className="text-lg font-medium mb-2">Account Information</h3>
              <ul className="mb-4">
                <li>Email address (for account identification)</li>
                <li>Name (from your Google or Apple account)</li>
                <li>
                  Profile picture (if provided by your authentication provider)
                </li>
              </ul>

              <h3 className="text-lg font-medium mb-2">App Usage Data</h3>
              <ul className="mb-4">
                <li>
                  Daily alignment submissions (your position on the alignment
                  chart)
                </li>
                <li>Group memberships and group activity</li>
                <li>
                  Session information (device type, login times, IP address)
                </li>
              </ul>

              <h3 className="text-lg font-medium mb-2">
                Technical Information
              </h3>
              <ul>
                <li>
                  Device information (for app functionality and push
                  notifications)
                </li>
                <li>Session tokens (for maintaining your login)</li>
                <li>Error logs and crash reports (for app improvement)</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">
                How We Use Your Information
              </h2>
              <ul>
                <li>
                  <strong>App Functionality:</strong> To provide core features
                  like alignment tracking and group participation
                </li>
                <li>
                  <strong>Account Management:</strong> To maintain your account
                  and preferences
                </li>
                <li>
                  <strong>Communication:</strong> To send app notifications and
                  updates
                </li>
                <li>
                  <strong>Improvement:</strong> To analyze usage patterns and
                  improve the app experience
                </li>
                <li>
                  <strong>Security:</strong> To protect against fraud and ensure
                  app security
                </li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Data Sharing</h2>
              <p className="mb-4">
                <strong>We do not sell your personal data.</strong> We may share
                your information only in these limited circumstances:
              </p>
              <ul>
                <li>
                  <strong>With Group Members:</strong> Your alignment data is
                  visible to other members of groups you join
                </li>
                <li>
                  <strong>Service Providers:</strong> With trusted third-party
                  services that help us operate the app
                </li>
                <li>
                  <strong>Legal Requirements:</strong> When required by law or
                  to protect our rights
                </li>
                <li>
                  <strong>Business Transfer:</strong> In the event of a merger
                  or acquisition
                </li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Data Retention</h2>
              <p>
                We retain your data for as long as your account is active. When
                you delete your account, we will delete your personal data
                within 30 days, except where we are required to retain it for
                legal purposes.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Your Rights</h2>
              <p className="mb-4">You have the right to:</p>
              <ul>
                <li>Access your personal data</li>
                <li>Correct inaccurate data</li>
                <li>Delete your account and data</li>
                <li>Export your data</li>
                <li>Opt out of certain communications</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Security</h2>
              <p>
                We implement appropriate security measures to protect your
                information against unauthorized access, alteration, disclosure,
                or destruction. However, no method of transmission over the
                internet is 100% secure.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">
                Children&apos;s Privacy
              </h2>
              <p>
                Our app is not intended for children under 13. We do not
                knowingly collect personal information from children under 13.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">
                Changes to This Policy
              </h2>
              <p>
                We may update this Privacy Policy from time to time. We will
                notify you of any changes by posting the new Privacy Policy on
                this page and updating the &quot;Last updated&quot; date.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Contact Us</h2>
              <p>
                If you have any questions about this Privacy Policy, please
                contact us at:
              </p>
              <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <p className="font-medium">For The Plot Support</p>
                <p>Email: fortheplot.social at gmail dot com</p>
                <p className="mt-2">
                  <a
                    href="/support"
                    className="text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    Visit our Support page
                  </a>
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
