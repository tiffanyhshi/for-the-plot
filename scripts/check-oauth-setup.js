const dotenv = require("dotenv");

// Load environment variables
dotenv.config({ path: ".env" });

function checkGoogleOAuthSetup() {
  console.log("🔍 Checking Google OAuth Configuration...\n");

  const webClientId = process.env.GOOGLE_CLIENT_ID;
  const webClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const webPublicClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const iosClientId = process.env.GOOGLE_IOS_CLIENT_ID;
  const iosPublicClientId = process.env.NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID;

  // Check web client setup
  console.log("🌐 Web Client (for NextAuth backend + web frontend):");
  console.log(
    `${webClientId ? "✅" : "❌"} GOOGLE_CLIENT_ID: ${webClientId || "NOT SET"}`,
  );
  console.log(
    `${webClientSecret ? "✅" : "❌"} GOOGLE_CLIENT_SECRET: ${webClientSecret ? "***SET***" : "NOT SET"}`,
  );
  console.log(
    `${webPublicClientId ? "✅" : "❌"} NEXT_PUBLIC_GOOGLE_CLIENT_ID: ${webPublicClientId || "NOT SET"}`,
  );

  if (webClientId && !webClientId.includes(".apps.googleusercontent.com")) {
    console.log(
      "⚠️  Web client ID should end with .apps.googleusercontent.com",
    );
  }

  // Check if web client IDs match
  if (webClientId && webPublicClientId && webClientId !== webPublicClientId) {
    console.log(
      "❌ GOOGLE_CLIENT_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID should be the same for web!",
    );
  }

  console.log("\n📱 iOS Client (for Capacitor mobile):");
  console.log(
    `${iosClientId ? "✅" : "❌"} GOOGLE_IOS_CLIENT_ID: ${iosClientId || "NOT SET"}`,
  );
  console.log(
    `${iosPublicClientId ? "✅" : "❌"} NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID: ${iosPublicClientId || "NOT SET"}`,
  );

  if (iosClientId && !iosClientId.includes(".apps.googleusercontent.com")) {
    console.log(
      "⚠️  iOS client ID should end with .apps.googleusercontent.com",
    );
  }

  // Check if iOS client IDs match
  if (iosClientId && iosPublicClientId && iosClientId !== iosPublicClientId) {
    console.log(
      "❌ GOOGLE_IOS_CLIENT_ID and NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID should be the same!",
    );
  }

  // Check if they're using the same client for both
  if (webClientId && iosClientId && webClientId === iosClientId) {
    console.log("\n❌ ERROR: You're using the same client ID for web and iOS!");
    console.log("   You need separate OAuth clients:");
    console.log("   - Web client for backend + web frontend authentication");
    console.log("   - iOS client for mobile authentication");
  }

  console.log("\n📋 Summary:");
  const hasWebClient = webClientId && webClientSecret && webPublicClientId;
  const hasIosClient = iosClientId && iosPublicClientId;
  const clientsAreDifferent = webClientId !== iosClientId;
  const webClientsMatch = webClientId === webPublicClientId;
  const iosClientsMatch = iosClientId === iosPublicClientId;

  if (
    hasWebClient &&
    hasIosClient &&
    clientsAreDifferent &&
    webClientsMatch &&
    iosClientsMatch
  ) {
    console.log("✅ Google OAuth setup looks correct!");
  } else {
    console.log("❌ Google OAuth setup needs attention:");
    if (!hasWebClient)
      console.log("   - Missing complete web client credentials");
    if (!hasIosClient)
      console.log("   - Missing complete iOS client credentials");
    if (!clientsAreDifferent)
      console.log("   - Web and iOS clients should be different");
    if (!webClientsMatch) console.log("   - Web client IDs should match");
    if (!iosClientsMatch) console.log("   - iOS client IDs should match");

    console.log("\n💡 To fix this:");
    console.log(
      "1. Go to Google Cloud Console → APIs & Services → Credentials",
    );
    console.log("2. Create separate OAuth clients for Web and iOS");
    console.log(
      "3. Use the web client ID for GOOGLE_CLIENT_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID",
    );
    console.log(
      "4. Use the iOS client ID for GOOGLE_IOS_CLIENT_ID and NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID",
    );
  }
}

// Main execution
if (require.main === module) {
  checkGoogleOAuthSetup();
}

module.exports = { checkGoogleOAuthSetup };
