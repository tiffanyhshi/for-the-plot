import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    // If accessing /app routes and not authenticated, redirect to signin
    if (req.nextUrl.pathname.startsWith("/app") && !req.nextauth.token) {
      return NextResponse.redirect(new URL("/api/auth/signin", req.url))
    }
    
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow access to non-app routes without auth
        if (!req.nextUrl.pathname.startsWith("/app")) {
          return true
        }
        
        // Require auth for /app routes
        return !!token
      },
    },
  }
)

export const config = {
  matcher: ["/app/:path*"]
} 