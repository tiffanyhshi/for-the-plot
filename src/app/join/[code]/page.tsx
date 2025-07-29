"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { SignInModal } from "@/components/auth/sign-in-modal";

export default function JoinGroupPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [groupCode, setGroupCode] = useState<string>("");

  useEffect(() => {
    const handleRedirect = async () => {
      const resolvedParams = await params;
      setGroupCode(resolvedParams.code);

      const requiresAuth = searchParams.get("requiresAuth");

      if (requiresAuth && status === "unauthenticated") {
        setShowSignInModal(true);
      } else if (status === "authenticated" || !requiresAuth) {
        // Redirect to the API endpoint which handles the logic
        router.replace(`/api/group/join/${resolvedParams.code}`);
      }
    };

    handleRedirect();
  }, [params, router, searchParams, status]);

  // Handle successful authentication
  useEffect(() => {
    if (status === "authenticated" && groupCode) {
      setShowSignInModal(false);
      // Redirect to API endpoint to complete the join
      router.replace(`/api/group/join/${groupCode}`);
    }
  }, [status, groupCode, router]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-slate-600 dark:text-slate-400">
          {showSignInModal
            ? "Please sign in to join the group..."
            : "Joining group..."}
        </p>
      </div>

      {/* Sign In Modal */}
      <SignInModal
        isOpen={showSignInModal}
        onClose={() => {
          setShowSignInModal(false);
          router.push("/");
        }}
        title="Join Group"
        description="Sign in to join this group and start tracking alignments with your friends."
        callbackUrl={`/join/${groupCode}`}
      />
    </div>
  );
}
