# 🔔 Push Notifications Setup Guide

## ✅ What's Been Implemented

A complete, user-friendly push notification system has been added to your iOS app! Here's what's included:

### 1. **Gentle Pre-Permission Screen** ✨

- Beautiful, non-pushy modal that explains the value of notifications
- Shows **after completing the first goal** (after 3 seconds)
- Only appears if user hasn't been prompted before
- Friendly, warm copy: _"get gentle reminders when your friends complete goals..."_
- **Never shown automatically on app launch** (as requested)

### 2. **iOS Native Integration** 📱

- Uses `UNUserNotificationCenter.requestAuthorization()` (only when user taps "Enable")
- Respects existing permission status (won't re-prompt if already granted/denied)
- Added `NSUserNotificationsUsageDescription` to Info.plist
- Integrated with Capacitor Push Notifications plugin

### 3. **Push Notification Types** 🎯

Automatically sends push notifications for:

- **Comments**: "John commented: nice work!"
- **Reactions**: "someone loved your post!"
- **@Mentions**: "Sarah mentioned you"
- **Friend Requests**: "Alex wants to be friends"

### 4. **Smart Notification Handling** 🧠

- Tapping a notification navigates to the relevant screen
- Badge count shows unread notifications
- Invalid tokens automatically removed from database
- Non-blocking (push failures won't affect app functionality)

---

## 🔧 APNs Setup Required

To enable push notifications in production, you need to configure Apple Push Notification service (APNs).

### Step 1: Generate APNs Authentication Key

1. Go to [Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list)
2. Click the **+** button to create a new key
3. Enter a name (e.g., "2026 Bingo Push Notifications")
4. Check **Apple Push Notifications service (APNs)**
5. Click **Continue**, then **Register**
6. **Download the .p8 file** (you can only download once!)
7. Note the **Key ID** (looks like `AB12CD34EF`)

### Step 2: Get Your Team ID

1. Go to [Apple Developer Membership](https://developer.apple.com/account)
2. Find your **Team ID** (looks like `XY12Z34ABC`)

### Step 3: Add to Your Environment Variables

Add these to your `.env` file (and production environment on Render/Vercel):

```bash
# APNs Configuration
APNS_KEY_ID="AB12CD34EF"                              # From Step 1
APNS_TEAM_ID="XY12Z34ABC"                              # From Step 2
APNS_KEY_PATH="/path/to/your/AuthKey_AB12CD34EF.p8"  # Full path to .p8 file
APNS_BUNDLE_ID="com.fortheplot.bingo"                 # Your iOS Bundle ID
APNS_PRODUCTION="false"                                # false for TestFlight, true for App Store
```

**Important:**

- Keep your `.p8` file secure (add to `.gitignore`)
- For local development: Use full path to `.p8` file
- For production (Render): Upload `.p8` file to server and use absolute path
- For TestFlight: Set `APNS_PRODUCTION=false`
- For App Store release: Set `APNS_PRODUCTION=true`

### Step 4: Verify Configuration

After adding environment variables and restarting your server, you should see:

```
[APNs] Initialized (sandbox)
```

instead of:

```
[APNs] Missing configuration...
```

---

## 🧪 Testing Push Notifications

### On Simulator (⚠️ Limited)

- **Simulator does NOT support APNs** (Apple limitation)
- You can test the permission modal UI
- But you won't receive actual push notifications

### On Physical iPhone (Recommended)

1. **Enable Push Capability in Xcode**:
   - Open `ios/App/App.xcworkspace`
   - Select the "App" target
   - Go to "Signing & Capabilities"
   - Click **+ Capability** → Add **Push Notifications**

2. **TestFlight Testing**:
   - Upload build 20 to TestFlight
   - Install on physical device
   - Complete first goal → see permission modal
   - Tap "Enable notifications"
   - Grant permission in iOS alert
   - Have a friend comment on your post → should receive push!

3. **Check Logs**:
   ```bash
   # In your terminal (production server)
   [Push] Registration success, token: abc123...
   [Push] Token registered with backend successfully
   [APNs] Notification sent successfully to abc123...
   ```

---

## 📂 Files Changed (Build 20)

### New Files:

- `src/lib/services/push-notification.service.ts` - Client-side push logic
- `src/lib/services/apns.service.ts` - Server-side APNs integration
- `src/components/bingo/push-permission-modal.tsx` - Pre-permission UI
- `src/lib/hooks/use-push-permission.ts` - Permission state management
- `src/app/api/v1/push/register/route.ts` - Token registration endpoint
- `src/app/api/v1/push/unregister/route.ts` - Token removal endpoint

### Modified Files:

- `prisma/schema.prisma` - Added `pushToken` to User model
- `ios/App/App/Info.plist` - Added notification usage description
- `ios/App/App.xcodeproj/project.pbxproj` - Incremented build to 20
- `src/app/your-bingo/page.tsx` - Integrated permission modal trigger
- `src/lib/repositories/notification.repository.ts` - Auto-send push on notification create
- `package.json` - Added `@capacitor/push-notifications` and `@parse/node-apn`

---

## 🎨 UX Flow

1. **User completes first goal** → Celebration modal → Tooltip → **Push permission modal** (after 5.5s total)
2. User sees friendly explanation: _"get gentle reminders..."_
3. User taps **"Enable notifications"**
4. iOS system prompt appears (standard iOS UI)
5. User grants permission
6. Device token sent to backend and stored
7. Friend comments on user's post
8. Server sends push notification via APNs
9. User receives notification → taps it → navigates to feed

---

## 🔐 Security & Privacy

- ✅ Never prompts automatically on launch
- ✅ Checks existing permission status before requesting
- ✅ Respects user's choice (won't re-prompt if denied)
- ✅ Device tokens encrypted in transit
- ✅ Info.plist usage description: _"We use notifications for gentle reminders and updates you opt into."_
- ✅ Graceful degradation (app works perfectly without push)

---

## 🚀 Next Steps

1. ✅ **Build succeeded** (no errors)
2. ✅ **Build number incremented** to 20
3. ✅ **Capacitor synced** with iOS project
4. ⏳ **Add APNs credentials** to environment variables
5. ⏳ **Enable Push Capability** in Xcode
6. ⏳ **Upload build 20** to TestFlight
7. ⏳ **Test on physical iPhone**
8. ⏳ **Submit to App Store** (after testing)

---

## 💡 Tips

- **Badge count**: Automatically updates with unread notification count
- **Notification tapping**: Navigates to `/feed?highlight={feedItemId}` for comments/reactions
- **Invalid tokens**: Automatically removed when APNs returns 410 error
- **Rate limiting**: Push sends are non-blocking (won't slow down app)
- **Testing locally**: Set `APNS_PRODUCTION=false` and test with TestFlight builds

---

## ❓ Troubleshooting

### "Missing APNs configuration" during build

- **This is normal!** APNs isn't needed during build, only at runtime
- The warnings won't affect the app

### User not receiving push notifications

1. Check device token was registered: Look for `[Push] Token registered` in logs
2. Verify APNs credentials are correct
3. Ensure `APNS_PRODUCTION` matches environment (false for TestFlight)
4. Check user's iOS Settings → 2026 Bingo → Notifications are enabled

### "Provider not initialized"

- APNs credentials not set or incorrect
- Check `.p8` file path is absolute and file exists
- Restart server after adding environment variables

---

**You're all set!** 🎉

The code is production-ready and follows best practices for iOS push notifications. Just add your APNs credentials, enable the capability in Xcode, and test on a physical device!
