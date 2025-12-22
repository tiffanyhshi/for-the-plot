#!/bin/sh

set -e

echo "🚀 Running post-clone script for Xcode Cloud..."

# Install pnpm if not already installed
if ! command -v pnpm &> /dev/null
then
    echo "📦 Installing pnpm..."
    npm install -g pnpm
fi

# Install Node.js dependencies first (needed for Capacitor pods)
echo "📦 Installing Node.js dependencies..."
pnpm install --frozen-lockfile

# Navigate to the iOS directory
cd ios/App

# Install CocoaPods if not already installed
if ! command -v pod &> /dev/null
then
    echo "📦 Installing CocoaPods..."
    gem install cocoapods
fi

# Install pods
echo "📦 Installing CocoaPods dependencies..."
pod install

echo "✅ Post-clone script completed successfully!"

