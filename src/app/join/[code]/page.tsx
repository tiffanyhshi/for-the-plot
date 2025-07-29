"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function JoinGroupPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const router = useRouter();

  useEffect(() => {
    const handleRedirect = async () => {
      const resolvedParams = await params;
      // Redirect to the API endpoint which handles the logic
      router.replace(`/api/group/join/${resolvedParams.code}`);
    };

    handleRedirect();
  }, [params, router]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-slate-600 dark:text-slate-400">Joining group...</p>
      </div>
    </div>
  );
}
