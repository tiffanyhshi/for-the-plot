const dotenv = require("dotenv");

// Load environment variables
dotenv.config({ path: ".env" });

function testAuthSetup() {
  console.log("🔍 Testing Authentication Endpoint Setup...\n");

  // Check environment variables
  const webClientId = process.env.GOOGLE_CLIENT_ID;
  const iosClientId = process.env.GOOGLE_IOS_CLIENT_ID;
  const appleClientId = process.env.APPLE_CLIENT_ID;

  console.log("📋 Environment Variables:");
  console.log(`✅ Web Client ID: ${webClientId ? "SET" : "MISSING"}`);
  console.log(`✅ iOS Client ID: ${iosClientId ? "SET" : "MISSING"}`);
  console.log(`✅ Apple Client ID: ${appleClientId ? "SET" : "MISSING"}\n`);

  // Show authentication flow paths
  console.log("🔄 Authentication Flow Paths:\n");

  console.log("1. 🌐 Web Authentication (Browser):");
  console.log("   NextAuth → /api/auth/signin/google");
  console.log("   ↓ Uses GOOGLE_CLIENT_ID (web client)");
  console.log("   ↓ Server-side session management\n");

  console.log("2. 📱 iOS Authentication (Capacitor):");
  console.log("   GoogleAuth.signIn() → Native iOS OAuth");
  console.log("   ↓ Uses GOOGLE_IOS_CLIENT_ID (iOS client)");
  console.log("   ↓ POST /api/login with idToken");
  console.log("   ↓ Verifies against BOTH client IDs");
  console.log("   ↓ Returns JWT token + sets cookie\n");

  console.log("3. 🍎 Apple Sign-In (iOS only):");
  console.log("   SignInWithApple.authorize() → Native iOS");
  console.log("   ↓ Uses APPLE_CLIENT_ID");
  console.log("   ↓ POST /api/login with Apple idToken");
  console.log("   ↓ Verifies with Apple's servers\n");

  // Show API endpoints
  console.log("🛣️ API Endpoints:");
  console.log("• POST /api/login - Custom login (mobile apps)");
  console.log("• POST /api/logout - Custom logout (mobile apps)");
  console.log("• GET/POST /api/auth/[...nextauth] - NextAuth (web)");
  console.log("• POST /api/callbacks/sign_in_with_apple - Apple callback\n");

  // Show token verification logic
  console.log("🔐 Token Verification Logic (/api/login):");
  console.log("1. Receives { provider, idToken } from mobile app");
  console.log("2. For Google: Tries iOS client ID first, then web client ID");
  console.log("3. For Apple: Verifies against Apple's servers");
  console.log("4. Creates/finds user in database");
  console.log("5. Returns JWT token + sets httpOnly cookie\n");

  // Show current client IDs (partial)
  if (webClientId && iosClientId) {
    console.log("🆔 Client ID Configuration:");
    console.log(`Web Client: ...${webClientId.slice(-20)}`);
    console.log(`iOS Client: ...${iosClientId.slice(-20)}`);
    console.log(
      `Different clients: ${webClientId !== iosClientId ? "✅ YES" : "❌ NO"}\n`,
    );
  }

  console.log("🎯 Testing Tips:");
  console.log("• Web: Test in browser at /");
  console.log("• iOS: Test in iOS Simulator or device");
  console.log('• Check server logs for "Login error" or "Token verification"');
  console.log("• Use pnpm check:oauth to verify OAuth setup");
}

// Main execution
if (require.main === module) {
  testAuthSetup();
}

module.exports = { testAuthSetup };
