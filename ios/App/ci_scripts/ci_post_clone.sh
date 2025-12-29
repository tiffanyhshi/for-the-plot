#!/bin/sh

# Xcode Cloud build script
# This runs after Xcode Cloud clones your repository

set -e

# Fix encoding for CocoaPods
export LANG=en_US.UTF-8

echo "📍 Current directory: $(pwd)"
echo "📂 Listing repository files:"
ls -la

# Install pnpm
echo "📦 Installing pnpm..."
npm install -g pnpm

# Install node dependencies (required for Capacitor pods)
echo "📦 Installing node dependencies..."
cd "$CI_PRIMARY_REPOSITORY_PATH"
pnpm install --frozen-lockfile
echo "✅ Node dependencies installed!"

# Install CocoaPods
echo "📦 Installing CocoaPods..."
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

