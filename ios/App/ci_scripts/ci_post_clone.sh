#!/bin/sh

# Xcode Cloud build script
# This runs after Xcode Cloud clones your repository
# See: https://developer.apple.com/documentation/xcode/writing-custom-build-scripts

set -e

# Fix encoding for CocoaPods
export LANG=en_US.UTF-8

echo "🚀 Starting build script..."
echo "📍 Current directory: $(pwd)"

# Navigate to repository root
cd "$CI_PRIMARY_REPOSITORY_PATH"
echo "📂 Repository root: $(pwd)"

# Setup PATH for local development tools (asdf, Homebrew, etc.)
# Xcode Cloud will ignore these if they don't exist
if [ -f "$HOME/.asdf/asdf.sh" ]; then
  echo "🔧 Loading asdf..."
  . "$HOME/.asdf/asdf.sh"
fi

# Add common tool paths
export PATH="$HOME/.gem/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

# Check Node.js
echo "🔍 Node.js location: $(which node || echo 'not found')"
echo "📦 Node.js version: $(node --version || echo 'N/A')"
echo "📦 npm version: $(npm --version || echo 'N/A')"

# Install pnpm
echo "📦 Installing pnpm globally..."
npm install -g pnpm@latest
echo "✅ pnpm installed: $(pnpm --version)"

# Install node dependencies (required for Capacitor pods)
echo "📦 Installing node dependencies..."
pnpm install --frozen-lockfile
echo "✅ Node dependencies installed!"

# Check Ruby/CocoaPods
echo "🔍 Ruby location: $(which ruby || echo 'not found')"
echo "💎 Ruby version: $(ruby --version || echo 'N/A')"
echo "🔍 CocoaPods location: $(which pod || echo 'not found')"
echo "📦 CocoaPods version: $(pod --version || echo 'N/A')"

# Install CocoaPods dependencies
echo "📦 Installing CocoaPods..."
cd "$CI_PRIMARY_REPOSITORY_PATH/ios/App"
echo "📍 Now in: $(pwd)"

if [ -f "Podfile" ]; then
  echo "✅ Found Podfile, installing pods..."
  pod install
  echo "✅ CocoaPods installed successfully!"
  echo "📦 Installed pods:"
  ls -la Pods/ | grep -E "^d" | head -15
else
  echo "❌ Podfile not found!"
  exit 1
fi

echo "🎉 Build script completed successfully!"

