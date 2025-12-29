#!/bin/sh

# Xcode Cloud post-clone script for Capacitor apps
# See: https://capacitorjs.com/docs/deployment/app-store
# Xcode Cloud docs: https://developer.apple.com/documentation/xcode/writing-custom-build-scripts

set -e
export LANG=en_US.UTF-8

echo "🚀 Xcode Cloud: Installing dependencies..."

cd "$CI_WORKSPACE"

# Install Node.js using Homebrew (Xcode Cloud provides Homebrew)
# This is the standard approach for Xcode Cloud + Node.js projects
echo "📦 Installing Node.js..."
brew install node@20

# Add Node.js to PATH
export PATH="/opt/homebrew/opt/node@20/bin:$PATH"

echo "✅ Node.js $(node --version)"
echo "✅ npm $(npm --version)"

# Install pnpm (your project uses pnpm)
echo "📦 Installing pnpm..."
npm install -g pnpm

# Install JavaScript dependencies (Capacitor needs these for pods)
echo "📦 Installing npm dependencies..."
pnpm install --frozen-lockfile

# Install CocoaPods dependencies
echo "📦 Installing CocoaPods..."
cd ios/App
pod install

echo "✅ Build dependencies installed!"

