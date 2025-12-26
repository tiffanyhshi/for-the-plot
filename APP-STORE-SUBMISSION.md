# iOS App Store Submission Guide

## Pre-Submission Checklist

### ✅ Legal & Policy Documents

- [x] Privacy Policy updated and published (`/privacy`)
- [x] Terms of Service created and published (`/terms`)
- [x] Support page available (`/support`)
- [x] Privacy manifest included (`ios/App/App/PrivacyInfo.xcprivacy`)

### ✅ App Configuration

- [x] App version updated to 1.0.0
- [x] Bundle ID configured: `com.tiffanyshi.fortheplot`
- [x] App name: "2026 Bingo"
- [x] Camera and photo library permissions added to Info.plist
- [x] Google Sign-In SDK updated to 7.1+ (includes privacy manifest)

### 📝 Required for Submission

#### 1. App Store Connect Setup

- [ ] Create app in App Store Connect
- [ ] Configure app information
- [ ] Set pricing (Free)
- [ ] Select availability regions

#### 2. Version & Build Numbers

In Xcode project settings:

- **Version**: 1.0.0
- **Build**: 1 (increment for each submission)

To update in Xcode:

1. Open `ios/App/App.xcworkspace` in Xcode
2. Select the App target
3. Go to General tab
4. Set Version to `1.0.0`
5. Set Build to `1`

#### 3. App Icons

Required icon sizes for App Store:

- 1024x1024 (App Store)
- 180x180 (iPhone)
- 167x167 (iPad Pro)
- 152x152 (iPad)
- 120x120 (iPhone)
- 87x87 (iPhone)
- 80x80 (iPad)
- 76x76 (iPad)
- 60x60 (iPhone)
- 58x58 (iPhone)
- 40x40 (All devices)
- 29x29 (All devices)
- 20x20 (All devices)

Current icon location: `ios/App/App/Assets.xcassets/AppIcon.appiconset/`

#### 4. Screenshots Required

Prepare screenshots for App Store:

- **6.7" iPhone** (1290 x 2796): iPhone 15 Pro Max, 14 Pro Max
- **6.5" iPhone** (1242 x 2688): iPhone 11 Pro Max, XS Max
- **5.5" iPhone** (1242 x 2208): iPhone 8 Plus
- **12.9" iPad Pro** (2048 x 2732)

Recommended: 2-5 screenshots showing:

1. Main bingo card with goals
2. Goal detail modal with progress photos
3. Social feed showing friend activity
4. Friend suggestions/connections
5. Profile/settings

#### 5. App Store Metadata

**App Name**: 2026 Bingo

**Subtitle** (30 chars max):
"Track goals with friends"

**Description**:

```
2026 is your year. Track your goals, share your progress, and cheer on your friends.

WHAT YOU CAN DO:
• Set up to 24 personal goals for 2026
• Track progress with photos and notes
• Share your card with friends
• Follow friends and see their wins
• Get motivated by your feed

HOW IT WORKS:
Fill your bingo card with goals you actually want to achieve. Big or small, serious or fun. Mark them done as you go. Share with friends to keep each other accountable.

FEATURES:
• Beautiful, colorful bingo grid interface
• Progress photo uploads for each goal
• Social feed to see friend activity
• Friend suggestions based on mutual connections
• Privacy controls for your card

Whether you're running a marathon or trying one new recipe, 2026 Bingo makes goal-tracking fun and social. Start your year right.
```

**Keywords** (100 chars max):

```
goals,bingo,habits,tracker,2026,friends,social,progress,resolutions,accountability
```

**Promotional Text** (170 chars max):

```
Make 2026 your best year yet! Track goals, share progress, and stay motivated with friends. The most fun way to keep your resolutions.
```

**Support URL**:

```
https://yourdomain.com/support
```

**Marketing URL** (optional):

```
https://yourdomain.com
```

**Privacy Policy URL**:

```
https://yourdomain.com/privacy
```

**Categories**:

- Primary: Lifestyle
- Secondary: Social Networking

**Age Rating**:

- 4+ (No objectionable content)

**Content Rights**:

- ✓ Third-party content used with permission
- ✓ All content owned or licensed

#### 6. App Review Information

**Contact Information**:

- First Name: [Your First Name]
- Last Name: [Your Last Name]
- Phone: [Your Phone Number]
- Email: fortheplot.social@gmail.com

**Demo Account** (if login required):

- Username: demo@example.com
- Password: [Create a demo account]
- Notes: "Use Google Sign-In with provided credentials"

**Notes for Review**:

```
2026 Bingo is a goal-tracking and social networking app. Users can:
1. Sign in with Google or Apple
2. Create a bingo card with personal goals
3. Add friends and view their goals
4. Upload progress photos
5. Interact with friends via a social feed

Test Account: [Provide email/password]

Key Features to Test:
- Sign in with Google/Apple
- Create goals on bingo card
- Upload progress photo
- Add a friend (use test account)
- View social feed
```

#### 7. Build Preparation

**Before building for submission:**

1. **Update environment for production**:

   ```bash
   # Ensure production API URL is set
   export CAPACITOR_SERVER_URL=https://yourproduction.com
   export NODE_ENV=production
   ```

2. **Build the app**:

   ```bash
   pnpm build
   npx cap sync ios
   ```

3. **Open in Xcode**:

   ```bash
   npx cap open ios
   ```

4. **In Xcode**:
   - Select "Any iOS Device (arm64)" as build target
   - Product → Archive
   - Wait for archive to complete
   - Window → Organizer
   - Select your archive
   - Click "Distribute App"
   - Choose "App Store Connect"
   - Follow prompts to upload

#### 8. TestFlight (Recommended)

Before submitting for review:

1. Upload build to TestFlight
2. Add internal testers
3. Test all core features
4. Fix any crashes or bugs
5. Repeat until stable

#### 9. Common Rejection Reasons to Avoid

- [ ] Missing privacy policy
- [ ] Missing terms of service
- [ ] Incomplete App Store information
- [ ] Missing required icons
- [ ] App crashes on launch
- [ ] Login doesn't work
- [ ] Missing permission descriptions
- [ ] Third-party SDK privacy issues

#### 10. Post-Submission

After submitting for review:

- Review typically takes 24-48 hours
- Monitor App Store Connect for status updates
- Respond promptly to any reviewer questions
- Be prepared to fix issues and resubmit

## Production Checklist

- [ ] All console.logs removed (already done)
- [ ] Error handling in place
- [ ] Google Sign-In configured for production
- [ ] Apple Sign-In configured
- [ ] Database migrations applied
- [ ] API endpoints secured
- [ ] SSL certificate valid
- [ ] Privacy policy accessible
- [ ] Terms of service accessible
- [ ] Support email responding
- [ ] TestFlight testing complete
- [ ] Version numbers set
- [ ] App icons complete
- [ ] Screenshots prepared
- [ ] App Store metadata written
- [ ] Build archived and uploaded

## Important URLs

- Privacy Policy: https://yourdomain.com/privacy
- Terms of Service: https://yourdomain.com/terms
- Support: https://yourdomain.com/support
- Support Email: fortheplot.social@gmail.com

## Technical Details

**Minimum iOS Version**: 13.0 (check in Xcode)
**Device Compatibility**: iPhone, iPad
**Supported Orientations**: Portrait (recommended)
**Languages**: English
**App Size**: ~50MB (estimate after upload)

## Resources

- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
- [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)

---

**Last Updated**: December 23, 2025
