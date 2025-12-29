# iOS App Store Release Checklist

## ✅ Current Status

### App Configuration

- ✅ **App Name**: "2026 Bingo"
- ✅ **Bundle ID**: `com.tiffanyshi.fortheplot` (configurable via `CAPACITOR_APP_ID`)
- ✅ **Capacitor Setup**: Version 7.4.2 installed

### Privacy & Permissions

- ✅ **Camera Usage**: "2026 Bingo needs access to your camera to take progress photos for your goals."
- ✅ **Photo Library Usage**: "2026 Bingo needs access to your photo library to upload progress photos for your goals."
- ✅ **Photo Library Add**: "2026 Bingo needs access to save progress photos to your photo library."
- ✅ **PrivacyInfo.xcprivacy**: Present in ios/App/App/

### Authentication

- ✅ **Google Sign-In**: Configured with iOS client ID
- ✅ **Apple Sign-In**: Configured with client ID and redirect URI
- ✅ **OAuth Scopes**: Profile and email

### Assets

- ✅ **App Icon**: AppIcon.appiconset configured
- ✅ **Splash Screen**: Launch screens present
- ✅ **PWA Icons**: Various sizes (192, 512, maskable)

### Build Configuration

- ✅ **Orientation**: Portrait + Landscape supported
- ✅ **iOS Deployment Target**: Set in Xcode
- ✅ **Pods**: Installed and up to date

---

## ⚠️ REQUIRED BEFORE RELEASE

### 1. **Version & Build Numbers** (CRITICAL)

You need to set these in Xcode:

- Open: `pnpm cap:open:ios`
- Select "App" target → General tab
- Set **Version** (e.g., "1.0.0")
- Set **Build** (e.g., "1")

### 2. **Bundle Identifier** (CRITICAL)

- Verify in Xcode: `com.tiffanyshi.fortheplot`
- Must match Apple Developer Account App ID
- Cannot be changed after first release

### 3. **Production Server URL** (CRITICAL)

Update `capacitor.config.ts`:

```typescript
server: {
  url: "https://your-production-domain.com", // NOT localhost
  cleartext: false, // MUST be false for production
}
```

### 4. **Environment Variables for Production**

Create `.env.production` or set in CI:

```bash
CAPACITOR_SERVER_URL=https://your-production-domain.com
CAPACITOR_APP_ID=com.tiffanyshi.fortheplot
GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
APPLE_CLIENT_ID=com.tiffanyshi.fortheplot
APPLE_REDIRECT_URI=https://your-production-domain.com/api/callbacks/sign_in_with_apple
NEXTAUTH_URL=https://your-production-domain.com
```

### 5. **Apple Developer Account Requirements**

- [ ] **App ID**: Create in Apple Developer Console matching bundle ID
- [ ] **Provisioning Profiles**: Distribution profile for App Store
- [ ] **Certificates**: iOS Distribution certificate
- [ ] **App Store Connect**: Create app listing
- [ ] **Sign in with Apple**: Enable in Capabilities tab in Xcode
- [ ] **Push Notifications**: Enable if using (you have it configured)

### 6. **App Store Assets Required**

- [ ] **App Icon**: 1024x1024px (no transparency, no alpha channel)
- [ ] **Screenshots**: Required for all device sizes:
  - 6.7" iPhone (1290 x 2796)
  - 6.5" iPhone (1284 x 2778)
  - 5.5" iPhone (1242 x 2208)
  - 12.9" iPad Pro (2048 x 2732)
- [ ] **App Preview Videos**: Optional but recommended

### 7. **App Store Listing** (in App Store Connect)

- [ ] **App Name**: "2026 Bingo"
- [ ] **Subtitle**: (max 30 characters)
- [ ] **Description**: What your app does
- [ ] **Keywords**: For search optimization
- [ ] **Support URL**: Where users get help
- [ ] **Privacy Policy URL**: Required!
- [ ] **Category**: Lifestyle or Productivity
- [ ] **Age Rating**: Get via questionnaire

### 8. **Privacy Policy** (REQUIRED)

You MUST have a privacy policy that covers:

- What data you collect (email, name, photos, goals)
- How you use it
- Third-party services (Google Auth, Apple Sign-In)
- User data deletion process

### 9. **Xcode Project Settings**

Before archiving:

- [ ] **Signing & Capabilities**: Use Distribution profile
- [ ] **Deployment Target**: iOS 13.0+ (check Capacitor requirements)
- [ ] **Enable Bitcode**: OFF (Apple deprecated it)
- [ ] **App Transport Security**: Allow HTTPS only (already set)

### 10. **Testing Before Submission**

- [ ] Test on real device (not simulator)
- [ ] Test photo uploads (camera + library)
- [ ] Test Google Sign-In on device
- [ ] Test Apple Sign-In on device
- [ ] Test all orientations
- [ ] Test offline behavior
- [ ] TestFlight beta testing recommended

---

## 🚀 Release Process

### Step 1: Build for Production

```bash
# 1. Build Next.js for production
NODE_ENV=production pnpm build

# 2. Sync to Capacitor
pnpm cap:sync

# 3. Open Xcode
pnpm cap:open:ios
```

### Step 2: Archive in Xcode

1. Select "Any iOS Device" (not simulator)
2. Product → Archive
3. Wait for build to complete
4. Organizer opens automatically

### Step 3: Validate

1. Click "Validate App"
2. Fix any issues
3. Re-archive if needed

### Step 4: Distribute

1. Click "Distribute App"
2. Choose "App Store Connect"
3. Upload to App Store Connect
4. Wait for processing (10-30 minutes)

### Step 5: Submit for Review

1. Go to App Store Connect
2. Add screenshots, description, etc.
3. Answer App Privacy questions
4. Submit for Review
5. Review takes 1-3 days typically

---

## 📱 Commands Reference

```bash
# Development with local server
pnpm cap:dev

# Production build
NODE_ENV=production pnpm cap:prod

# Just open Xcode
pnpm cap:open:ios

# Sync without opening
pnpm cap:sync

# Copy web assets only
pnpm cap:copy
```

---

## ⚠️ Common Issues

### Issue: "Server URL is localhost"

**Fix**: Update `capacitor.config.ts` server URL to production domain

### Issue: "Google Sign-In not working on device"

**Fix**: Ensure `GOOGLE_IOS_CLIENT_ID` is iOS client (not web client)

### Issue: "Apple Sign-In capability missing"

**Fix**: In Xcode → Signing & Capabilities → + Capability → Sign in with Apple

### Issue: "Missing Privacy Policy"

**Fix**: Create privacy policy page, host it, add URL to App Store Connect

### Issue: "Camera permissions not working"

**Fix**: Check Info.plist usage descriptions are present (✅ already done)

---

## 📋 Pre-Flight Checklist

Before submitting to App Store:

- [ ] Version and build numbers set
- [ ] Bundle ID matches Apple Developer App ID
- [ ] Production server URL configured (NOT localhost)
- [ ] All environment variables set for production
- [ ] Privacy policy URL ready
- [ ] Screenshots prepared for all device sizes
- [ ] 1024x1024 app icon ready
- [ ] Tested on real device
- [ ] Google Sign-In works on device
- [ ] Apple Sign-In works on device
- [ ] Photo uploads work on device
- [ ] Distribution certificate and profile configured
- [ ] App Store Connect app listing created
- [ ] Support URL ready
- [ ] App description written
- [ ] Keywords chosen
- [ ] Age rating completed

---

## 🆘 Need Help?

**Apple Documentation**:

- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [App Store Connect Help](https://developer.apple.com/help/app-store-connect/)
- [TestFlight Beta Testing](https://developer.apple.com/testflight/)

**Capacitor Documentation**:

- [iOS Guide](https://capacitorjs.com/docs/ios)
- [Deploying to iOS](https://capacitorjs.com/docs/ios/deploying-to-app-store)
