#!/bin/sh

# Xcode Cloud post-clone script for Capacitor apps
# See: https://capacitorjs.com/docs/deployment/app-store
# Xcode Cloud docs: https://developer.apple.com/documentation/xcode/writing-custom-build-scripts

set -e
export LANG=en_US.UTF-8

echo "🚀 Xcode Cloud: Installing dependencies..."

cd "$CI_WORKSPACE"

# Install Node.js using Homebrew (Xcode Cloud provides Homebrew)
echo "📦 Installing Node.js..."
brew install node@20

# node@20 is keg-only, so we must manually add it to PATH
# Check both Apple Silicon and Intel Mac paths
if [ -d "/opt/homebrew/opt/node@20/bin" ]; then
  export PATH="/opt/homebrew/opt/node@20/bin:$PATH"
  export LDFLAGS="-L/opt/homebrew/opt/node@20/lib"
  export CPPFLAGS="-I/opt/homebrew/opt/node@20/include"
elif [ -d "/usr/local/opt/node@20/bin" ]; then
  export PATH="/usr/local/opt/node@20/bin:$PATH"
  export LDFLAGS="-L/usr/local/opt/node@20/lib"
  export CPPFLAGS="-I/usr/local/opt/node@20/include"
fi

# Verify Node.js is available
echo "🔍 Verifying Node.js installation..."
which node
which npm

echo "✅ Node.js $(node --version)"
echo "✅ npm $(npm --version)"

# Install pnpm (your project uses pnpm)
echo "📦 Installing pnpm..."
npm install -g pnpm

# Verify pnpm
which pnpm
echo "✅ pnpm $(pnpm --version)"

# Install JavaScript dependencies (Capacitor needs these for pods)
echo "📦 Installing npm dependencies..."
pnpm install --frozen-lockfile

# Install CocoaPods dependencies
echo "📦 Installing CocoaPods..."
cd ios/App
pod install

echo "✅ Build dependencies installed!"

