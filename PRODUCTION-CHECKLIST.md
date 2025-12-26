# iOS Production Release Checklist

## ✅ Completed Pre-Production Tasks

### Legal & Compliance

- ✅ Privacy Policy updated for Bingo features (`/privacy`)
- ✅ Terms of Service created (`/terms`)
- ✅ Support page updated (`/support`)
- ✅ Privacy manifest included for Google Sign-In SDKs

### Technical Configuration

- ✅ App version bumped to 1.0.0
- ✅ Console logs cleaned up
- ✅ Linting warnings fixed
- ✅ Build successful (no errors)
- ✅ Camera/photo permissions added to Info.plist
- ✅ App name set to "2026 Bingo"
- ✅ Bundle ID configured: `com.tiffanyshi.fortheplot`

## 📋 Pre-Submission Steps

### 1. Environment Configuration

Before building for production:

```bash
# Set production environment variables
export CAPACITOR_SERVER_URL=https://your-production-domain.com
export NODE_ENV=production
export NEXT_PUBLIC_API_URL=https://your-production-domain.com
```

### 2. Database & Backend

- [ ] Production database migrations applied
- [ ] Production API endpoints tested
- [ ] SSL certificate valid and active
- [ ] Environment variables set in production
- [ ] Database backups configured

### 3. Authentication

- [ ] Google Sign-In configured for production (iOS client ID)
- [ ] Apple Sign-In configured (service ID, key file)
- [ ] Callback URLs whitelisted in console
- [ ] Test sign-in flow on production

### 4. Xcode Project Setup

Open project:

```bash
cd /Users/tiffanyshi/Desktop/Code/for-the-plot
pnpm build
npx cap sync ios
npx cap open ios
```

In Xcode:

- [ ] Set Team/Signing identity
- [ ] Set Version to `1.0.0`
- [ ] Set Build number to `1`
- [ ] Verify Bundle ID: `com.tiffanyshi.fortheplot`
- [ ] Check all required capabilities are enabled
- [ ] Verify provisioning profile is valid

### 5. App Icons

Current location: `ios/App/App/Assets.xcassets/AppIcon.appiconset/`

Required sizes (check in Xcode):

- [ ] 1024x1024 (App Store)
- [ ] 180x180
- [ ] 167x167
- [ ] 152x152
- [ ] 120x120
- [ ] All other required sizes

### 6. Build & Archive

1. In Xcode:
   - Select "Any iOS Device (arm64)"
   - Product → Clean Build Folder
   - Product → Archive
   - Wait for archiving to complete (5-10 min)

2. In Organizer:
   - Window → Organizer
   - Select your archive
   - Click "Distribute App"
   - Choose "App Store Connect"
   - Upload to App Store
   - Automatic signing (recommended)
   - Upload

### 7. TestFlight Testing (Highly Recommended)

Before App Review:

- [ ] Upload build to TestFlight
- [ ] Add internal testers
- [ ] Test complete user flow:
  - [ ] Sign in with Google
  - [ ] Sign in with Apple
  - [ ] Create goals
  - [ ] Upload progress photos
  - [ ] Add friends
  - [ ] View feed
  - [ ] Mark goals complete
- [ ] Fix any discovered issues
- [ ] Upload new build if needed
- [ ] Repeat until stable

### 8. App Store Connect Setup

#### App Information

- [ ] App name: "2026 Bingo"
- [ ] Subtitle: "Track goals with friends"
- [ ] Primary category: Lifestyle
- [ ] Secondary category: Social Networking
- [ ] Age rating: 4+

#### Pricing

- [ ] Price: Free
- [ ] Available in: All territories (or select specific)

#### App Privacy

Configure in App Store Connect:

- [ ] Data collection: Yes
- [ ] Data types collected:
  - Contact info (email)
  - User content (goals, photos)
  - Identifiers (user ID)
  - Usage data
- [ ] Data use: App functionality
- [ ] Data linked to user: Yes
- [ ] Data tracking: No

#### Version Information

Copy from `APP-STORE-SUBMISSION.md`:

- [ ] Description (4000 chars)
- [ ] Keywords (100 chars)
- [ ] Promotional text (170 chars)
- [ ] Support URL
- [ ] Privacy Policy URL

#### Screenshots

Prepare for these devices:

- [ ] 6.7" iPhone (1290 x 2796) - 2-5 screenshots
- [ ] 6.5" iPhone (1242 x 2688) - 2-5 screenshots
- [ ] 5.5" iPhone (1242 x 2208) - 2-5 screenshots
- [ ] 12.9" iPad Pro (2048 x 2732) - 2-5 screenshots

Recommended screenshot content:

1. Main bingo grid with filled goals
2. Goal detail with progress photos
3. Social feed with activity
4. Friend connections
5. Profile/sharing

### 9. App Review Information

In App Store Connect:

- [ ] Contact email: fortheplot.social@gmail.com
- [ ] Contact phone: [Your phone]
- [ ] Demo account created
- [ ] Demo account credentials provided
- [ ] Review notes added (see `APP-STORE-SUBMISSION.md`)

### 10. Submit for Review

Final checks before submission:

- [ ] All required fields filled
- [ ] Screenshots uploaded for all devices
- [ ] App icon correct in preview
- [ ] Description reads well
- [ ] URLs are accessible
- [ ] Demo account works
- [ ] Build is selected
- [ ] Export compliance answered

Then:

- [ ] Click "Submit for Review"
- [ ] Monitor status in App Store Connect
- [ ] Respond to any reviewer questions

## 🚨 Common Issues & Solutions

### Build Errors

- **Error**: "No provisioning profile"
  - **Solution**: In Xcode, enable automatic signing

- **Error**: "Bundle ID not found"
  - **Solution**: Register Bundle ID in Apple Developer portal

- **Error**: "Invalid archive"
  - **Solution**: Clean build folder, archive again

### Rejection Reasons

- **Missing privacy policy**: ✅ Already added at `/privacy`
- **Missing terms**: ✅ Already added at `/terms`
- **App crashes**: Test thoroughly in TestFlight first
- **Login broken**: Test both Google and Apple Sign-In
- **Missing permissions**: ✅ Already added to Info.plist

### Post-Submission

- Review typically takes 24-48 hours
- Check email and App Store Connect for updates
- Be ready to respond to questions
- Have a plan for quick fixes if needed

## 📱 Testing Checklist

### Core Features

- [ ] Sign in with Google works
- [ ] Sign in with Apple works
- [ ] Create new goal
- [ ] Edit existing goal
- [ ] Mark goal complete
- [ ] Upload progress photo
- [ ] View photo gallery
- [ ] Delete progress photo
- [ ] Send friend request
- [ ] Accept friend request
- [ ] View friend's card
- [ ] View feed
- [ ] Like/comment on feed items
- [ ] Share bingo card
- [ ] Sign out
- [ ] App doesn't crash on any screen

### Edge Cases

- [ ] Very long goal names
- [ ] Special characters in goals
- [ ] Upload large images
- [ ] Poor network connection
- [ ] Airplane mode
- [ ] Background/foreground transitions
- [ ] Notifications (if enabled)

## 🎯 Launch Day

After approval:

1. [ ] App goes live
2. [ ] Test on actual App Store
3. [ ] Monitor crash reports
4. [ ] Monitor reviews
5. [ ] Respond to user feedback
6. [ ] Plan for version 1.1 improvements

## 📞 Support Contacts

- **Email**: fortheplot.social@gmail.com
- **Privacy Policy**: https://yourdomain.com/privacy
- **Terms**: https://yourdomain.com/terms
- **Support**: https://yourdomain.com/support

## 📚 Resources

- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
- [TestFlight Guide](https://developer.apple.com/testflight/)

---

**Version**: 1.0.0  
**Last Updated**: December 23, 2025
