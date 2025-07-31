# iOS App Setup Guide

Your Capacitor iOS app has been successfully created! It's configured as a webview wrapper that will load your web app.

## What's Created

- `ios/` directory with your native iOS project
- `capacitor.config.ts` configured to load your web app
- Scripts added to `package.json` for easy development

## Prerequisites You Need to Install

### 1. Install Xcode

- Download from Mac App Store or Apple Developer
- You need the full Xcode, not just command line tools

### 2. Install CocoaPods

```bash
sudo gem install cocoapods
```

### 3. Set Xcode Command Line Tools

```bash
sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer
```

## Environment Configuration

The app uses environment variables for configuration. Create a `.env.local` file:

```bash
# Development (default)
CAPACITOR_SERVER_URL=http://localhost:3000
CAPACITOR_APP_ID=com.tiffanyshi.fortheplot
CAPACITOR_APP_NAME=For The Plot

# Google OAuth Configuration (required for authentication)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
NEXTAUTH_SECRET=your-nextauth-secret
NEXTAUTH_URL=http://localhost:3000

# Apple Sign-In Configuration (required for iOS)
APPLE_CLIENT_ID=your-apple-service-id
NEXT_PUBLIC_APPLE_CLIENT_ID=your-apple-service-id
APPLE_REDIRECT_URI=https://your-domain.com/api/callbacks/sign_in_with_apple
NEXT_PUBLIC_APPLE_REDIRECT_URI=https://your-domain.com/api/callbacks/sign_in_with_apple

# For production, change to your deployed URL:
# CAPACITOR_SERVER_URL=https://your-deployed-app.com
# NEXTAUTH_URL=https://your-deployed-app.com
```

## How to Use

### Development Mode

1. Start your Next.js dev server:

   ```bash
   pnpm dev
   ```

2. Open iOS app in development mode:

   ```bash
   pnpm cap:dev
   ```

3. The app will load your local dev server in a webview

### Production Mode

1. Set your production URL in `.env.local`:

   ```bash
   CAPACITOR_SERVER_URL=https://your-deployed-app.com
   ```

2. Open in production mode:
   ```bash
   pnpm cap:prod
   ```

## Available Scripts

- `pnpm cap:dev` - Sync in development mode and open Xcode
- `pnpm cap:prod` - Sync in production mode and open Xcode
- `pnpm cap:copy` - Copy web assets to native app
- `pnpm cap:sync` - Sync native dependencies and copy assets
- `pnpm cap:open:ios` - Open iOS project in Xcode
- `pnpm cap:run:ios` - Build and run on iOS device/simulator

## Next Steps

1. Install the prerequisites above
2. Create `.env.local` with your configuration (see Environment Configuration above)
3. Run `pnpm cap:dev` to sync and open in Xcode
4. Build and run your app!

The app will behave like a native iOS app but display your web application inside.

## 🔔 Push Notifications

The app now includes daily reminder notifications! When running on the iOS device:

1. **Automatic Setup**: Push notifications initialize when the app loads
2. **Permission Request**: iOS will prompt for notification permissions on first launch
3. **User Settings**: Available in Edit Profile → Daily Reminders section
4. **Testing**: Use the "Test" button to verify notifications work

**Note**: Notifications only work on actual devices, not in the web browser or simulator.

## 🍎 Apple Sign-In

The app includes both Google and Apple Sign-In for iOS:

### Setup Requirements:

1. **Apple Developer Account**: You need an active Apple Developer Program membership
2. **App ID Configuration**:
   - Enable "Sign In with Apple" capability in your App ID
   - Configure your Bundle ID in Apple Developer Console
3. **Service ID Setup**:
   - Create a Service ID in Apple Developer Console
   - Configure domains and redirect URLs
   - Use this Service ID as your `APPLE_CLIENT_ID`

### Authentication Flow:

- **Web Browser**: Uses Google Sign-In via NextAuth
- **iOS App**: Shows both Google and Apple Sign-In buttons
- **Automatic Detection**: The app automatically detects the platform and shows appropriate options

### Required Environment Variables:

```bash
APPLE_CLIENT_ID=your-apple-service-id
NEXT_PUBLIC_APPLE_CLIENT_ID=your-apple-service-id
APPLE_REDIRECT_URI=https://your-domain.com/api/callbacks/sign_in_with_apple
NEXT_PUBLIC_APPLE_REDIRECT_URI=https://your-domain.com/api/callbacks/sign_in_with_apple
```

**Note**: Apple Sign-In is only shown on iOS devices and requires proper Apple Developer setup.

### Apple Callback Endpoint

A callback endpoint has been created at `/api/callbacks/sign_in_with_apple` that:

- Returns a 200 status code (required by Apple)
- Logs all callback data for debugging
- Handles both GET and POST requests
- This satisfies Apple's redirect URI requirement

You can check the server logs to see when Apple hits this callback during the sign-in process.
