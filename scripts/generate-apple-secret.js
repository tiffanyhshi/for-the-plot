const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

// Load environment variables
require("dotenv").config({ path: ".env" });

function generateAppleClientSecret() {
  try {
    // Required Apple credentials
    const teamId = process.env.APPLE_TEAM_ID;
    const keyId = process.env.APPLE_KEY_ID;
    const serviceId = process.env.APPLE_CLIENT_ID;
    const privateKey = process.env.APPLE_PRIVATE_KEY;

    // Validation
    if (!teamId) {
      console.error("❌ Missing APPLE_TEAM_ID in .env");
      console.log("   Get this from: Apple Developer → Membership → Team ID");
      return;
    }

    if (!keyId) {
      console.error("❌ Missing APPLE_KEY_ID in .env");
      console.log(
        "   Get this from: Apple Developer → Keys → Your Key → Key ID",
      );
      return;
    }

    if (!serviceId) {
      console.error("❌ Missing APPLE_CLIENT_ID in .env");
      console.log("   This should be your Apple Sign-In Service ID");
      return;
    }

    if (!privateKey) {
      console.error("❌ Missing APPLE_PRIVATE_KEY in .env");
      console.log("   This should be your .p8 private key content as a string");
      return;
    }

    // Generate JWT
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: teamId,
      iat: now,
      exp: now + 6 * 30 * 24 * 60 * 60, // 6 months
      aud: "https://appleid.apple.com",
      sub: serviceId,
    };

    const token = jwt.sign(payload, privateKey, {
      algorithm: "ES256",
      header: {
        kid: keyId,
        typ: "JWT",
      },
    });

    console.log("✅ Apple Client Secret generated successfully!");
    console.log("");
    console.log("Add this to your .env:");
    console.log("APPLE_CLIENT_SECRET=" + token);
    console.log("");
    console.log(
      "⚠️  This token expires in 6 months. You'll need to regenerate it.",
    );

    return token;
  } catch (error) {
    console.error("❌ Error generating Apple Client Secret:", error.message);
    console.log("");
    console.log("Common issues:");
    console.log("- Make sure your .p8 file is valid");
    console.log("- Check that your Team ID and Key ID are correct");
    console.log(
      "- Ensure the Service ID matches your Apple Sign-In configuration",
    );
  }
}

// Show current environment status
function showEnvironmentStatus() {
  console.log("🔍 Checking Apple Sign-In Environment Variables...");
  console.log("");

  const vars = {
    APPLE_TEAM_ID: process.env.APPLE_TEAM_ID,
    APPLE_KEY_ID: process.env.APPLE_KEY_ID,
    APPLE_CLIENT_ID: process.env.APPLE_CLIENT_ID,
    APPLE_PRIVATE_KEY: process.env.APPLE_PRIVATE_KEY
      ? "***PRESENT***"
      : undefined,
  };

  Object.entries(vars).forEach(([key, value]) => {
    const status = value ? "✅" : "❌";
    console.log(`${status} ${key}: ${value || "NOT SET"}`);
  });

  console.log("");
}

// Main execution
if (require.main === module) {
  showEnvironmentStatus();
  generateAppleClientSecret();
}

module.exports = { generateAppleClientSecret };
