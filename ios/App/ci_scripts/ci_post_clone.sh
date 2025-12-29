#!/bin/sh

# Xcode Cloud build script
# This runs after Xcode Cloud clones your repository

set -e

# Fix encoding for CocoaPods
export LANG=en_US.UTF-8

echo "📍 Current directory: $(pwd)"
echo "📂 Listing files:"
ls -la

echo "Installing CocoaPods..."
cd "$CI_PRIMARY_REPOSITORY_PATH/ios/App"
echo "📍 Now in: $(pwd)"

if [ -f "Podfile" ]; then
  echo "✅ Found Podfile, installing pods..."
  pod install
  echo "✅ CocoaPods installed successfully!"
else
  echo "❌ Podfile not found!"
  exit 1
fi

