import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export default withAuth(
  function middleware(req: NextRequest) {
    // Redirect root path to /your-bingo
    if (req.nextUrl.pathname === "/") {
      return NextResponse.redirect(new URL("/your-bingo", req.url));
    }
    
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
  matcher: ["/", "/protected/:path*"],
};
