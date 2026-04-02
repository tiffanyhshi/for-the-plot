"use client";

import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { useState } from "react";

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60, // 1 minute
            refetchOnWindowFocus: false,
            // Retry failed requests, but not for auth errors (401)
            retry: (failureCount, error) => {
              // Don't retry auth errors - user needs to log in
              if (error instanceof Error && error.message.includes("401")) {
                return false;
              }
              // Retry up to 3 times for other errors (connection issues, etc.)
              return failureCount < 3;
            },
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
          },
        },
      }),
  );

  // Note: Push notification permission is now handled by the PushPermissionModal
  // We don't automatically request permission on app launch

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#F4F0E6",
              color: "#121313",
              border: "3px solid #121313",
              borderRadius: "18px",
              padding: "16px",
              fontWeight: "bold",
              fontSize: "15px",
              textTransform: "lowercase",
              boxShadow: "3px 3px 0px 0px rgba(18, 19, 19, 1)",
            },
            className: "folk-toast",
          }}
          theme="light"
        />
      </QueryClientProvider>
    </SessionProvider>
  );
}
