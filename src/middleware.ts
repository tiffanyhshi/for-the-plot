import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware() {
    // Let components handle authentication UI instead of redirecting
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: () => {
        // Always allow access - components will handle auth state
        return true;
      },
    },
  },
);

export const config = {
  matcher: ["/protected/:path*"],
};
