import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service - 2026 Bingo",
  description: "Terms of Service for 2026 Bingo app",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-ink">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-paper rounded-[28px] border-[4px] border-ink shadow-folk-modal p-8">
          <h1 className="text-3xl sm:text-4xl font-black uppercase text-ink mb-8 text-center">
            Terms of Service
          </h1>

          <div className="prose prose-slate max-w-none space-y-6 text-ink">
            <p className="text-sm font-bold mb-6">
              <strong>Last updated:</strong> {new Date().toLocaleDateString()}
            </p>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">1. Acceptance of Terms</h2>
              <p className="font-medium">
                By accessing or using 2026 Bingo (&quot;the App&quot;), you agree to be bound by
                these Terms of Service. If you do not agree to these terms, please do not use the
                App.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">2. Description of Service</h2>
              <p className="font-medium mb-4">
                2026 Bingo is a goal-tracking and social networking application that allows users
                to:
              </p>
              <ul className="space-y-2 font-medium">
                <li>• Create and track personal goals</li>
                <li>• Share progress with friends</li>
                <li>• View and interact with friends&apos; goals</li>
                <li>• Upload progress photos</li>
                <li>• Receive notifications about friend activity</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">3. User Accounts</h2>
              <div className="space-y-4 font-medium">
                <div>
                  <h3 className="font-black text-lg mb-2">3.1 Account Creation</h3>
                  <p>
                    You must sign in using Google or Apple to use the App. You agree to provide
                    accurate information and maintain the security of your account.
                  </p>
                </div>
                <div>
                  <h3 className="font-black text-lg mb-2">3.2 Account Responsibility</h3>
                  <p>
                    You are responsible for all activities that occur under your account. Notify us
                    immediately of any unauthorized use.
                  </p>
                </div>
                <div>
                  <h3 className="font-black text-lg mb-2">3.3 Account Termination</h3>
                  <p>
                    We reserve the right to suspend or terminate accounts that violate these terms.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">4. User Content</h2>
              <div className="space-y-4 font-medium">
                <div>
                  <h3 className="font-black text-lg mb-2">4.1 Your Content</h3>
                  <p>
                    You retain ownership of content you create (goals, photos, comments). By posting
                    content, you grant us a license to display and distribute it within the App.
                  </p>
                </div>
                <div>
                  <h3 className="font-black text-lg mb-2">4.2 Content Guidelines</h3>
                  <p className="mb-2">You agree not to post content that:</p>
                  <ul className="space-y-1 ml-4">
                    <li>• Is illegal, harmful, or offensive</li>
                    <li>• Infringes on others&apos; rights</li>
                    <li>• Contains malware or spam</li>
                    <li>• Impersonates others</li>
                    <li>• Violates privacy or confidentiality</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-black text-lg mb-2">4.3 Content Removal</h3>
                  <p>
                    We reserve the right to remove content that violates these terms or is otherwise
                    objectionable.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">5. Privacy</h2>
              <p className="font-medium">
                Your use of the App is also governed by our{" "}
                <a href="/privacy" className="underline font-black" style={{ color: "#E54B01" }}>
                  Privacy Policy
                </a>
                . Please review it to understand how we collect and use your information.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">6. Acceptable Use</h2>
              <div className="space-y-3 font-medium">
                <p className="mb-2">You agree not to:</p>
                <ul className="space-y-2 ml-4">
                  <li>• Use the App for any illegal purpose</li>
                  <li>• Harass, abuse, or harm other users</li>
                  <li>• Attempt to gain unauthorized access to the App</li>
                  <li>• Interfere with the App&apos;s operation</li>
                  <li>• Use automated systems to access the App</li>
                  <li>• Reverse engineer or attempt to extract source code</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">7. Intellectual Property</h2>
              <p className="font-medium">
                The App and its original content (excluding user content) are protected by
                copyright, trademark, and other intellectual property laws. You may not copy,
                modify, or distribute our content without permission.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">8. Disclaimers</h2>
              <div className="space-y-3 font-medium">
                <p>
                  <strong>
                    THE APP IS PROVIDED &quot;AS IS&quot; WITHOUT WARRANTIES OF ANY KIND.
                  </strong>
                </p>
                <p>
                  We do not guarantee that the App will be error-free, secure, or uninterrupted. Use
                  the App at your own risk.
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">9. Limitation of Liability</h2>
              <p className="font-medium">
                To the maximum extent permitted by law, we shall not be liable for any indirect,
                incidental, special, consequential, or punitive damages resulting from your use of
                the App.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">10. Changes to Terms</h2>
              <p className="font-medium">
                We may modify these Terms at any time. We will notify you of material changes by
                posting the new Terms and updating the &quot;Last updated&quot; date. Continued use
                of the App after changes constitutes acceptance.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">11. Termination</h2>
              <p className="font-medium">
                You may stop using the App at any time. We may terminate or suspend your access
                immediately, without notice, for any reason, including violation of these Terms.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">12. Governing Law</h2>
              <p className="font-medium">
                These Terms shall be governed by and construed in accordance with the laws of the
                United States, without regard to conflict of law principles.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">13. Contact Information</h2>
              <p className="font-medium mb-4">
                If you have questions about these Terms, please contact us at:
              </p>
              <div className="p-4 rounded-[18px] border-[3px] border-ink">
                <p className="font-black">2026 Bingo Support</p>
                <p className="font-medium">Email: fortheplot.social at gmail dot com</p>
                <p className="mt-2">
                  <a href="/support" className="underline font-black" style={{ color: "#E54B01" }}>
                    Visit our Support page
                  </a>
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-black uppercase mb-4">14. Entire Agreement</h2>
              <p className="font-medium">
                These Terms, together with our Privacy Policy, constitute the entire agreement
                between you and us regarding the App.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
