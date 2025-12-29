#!/bin/bash

# Script to copy generated app icons to Xcode project

echo "📱 Copying app icons to Xcode project..."

SOURCE_DIR="ios-app-icons"
DEST_DIR="ios/App/App/Assets.xcassets/AppIcon.appiconset"

# Check if source directory exists
if [ ! -d "$SOURCE_DIR" ]; then
    echo "❌ Error: $SOURCE_DIR not found"
    echo "Run 'python3 scripts/generate-bingo-icon.py' first"
    exit 1
fi

# Check if destination directory exists
if [ ! -d "$DEST_DIR" ]; then
    echo "❌ Error: $DEST_DIR not found"
    echo "Make sure Capacitor iOS project is set up"
    exit 1
fi

# Copy 1024x1024 App Store icon
cp "$SOURCE_DIR/AppIcon-1024.png" "$DEST_DIR/AppIcon-512@2x.png"
echo "✅ Copied 1024x1024 App Store icon"

# Copy other sizes
cp "$SOURCE_DIR/AppIcon-180.png" "$DEST_DIR/AppIcon-60@3x.png"
cp "$SOURCE_DIR/AppIcon-120.png" "$DEST_DIR/AppIcon-60@2x.png"
cp "$SOURCE_DIR/AppIcon-87.png" "$DEST_DIR/AppIcon-29@3x.png"
cp "$SOURCE_DIR/AppIcon-80.png" "$DEST_DIR/AppIcon-40@2x.png"
cp "$SOURCE_DIR/AppIcon-58.png" "$DEST_DIR/AppIcon-29@2x.png"
cp "$SOURCE_DIR/AppIcon-40.png" "$DEST_DIR/AppIcon-40@1x.png"
cp "$SOURCE_DIR/AppIcon-20.png" "$DEST_DIR/AppIcon-20@1x.png"

echo "✅ Copied iPhone icons"

# iPad icons
cp "$SOURCE_DIR/AppIcon-167.png" "$DEST_DIR/AppIcon-83.5@2x.png" 2>/dev/null || echo "⚠️  iPad Pro icon skipped"
cp "$SOURCE_DIR/AppIcon-152.png" "$DEST_DIR/AppIcon-76@2x.png" 2>/dev/null || echo "⚠️  iPad icon skipped"
cp "$SOURCE_DIR/AppIcon-76.png" "$DEST_DIR/AppIcon-76@1x.png" 2>/dev/null || echo "⚠️  iPad icon skipped"

echo ""
echo "🎉 Done! App icons copied to Xcode project"
echo ""
echo "Next steps:"
echo "1. Open Xcode: pnpm cap:open:ios"
echo "2. Clean build: Product → Clean Build Folder (⇧⌘K)"
echo "3. Run the app to see your new icon!"

