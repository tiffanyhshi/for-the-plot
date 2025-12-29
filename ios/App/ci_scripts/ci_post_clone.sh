#!/bin/sh

# Xcode Cloud post-clone script for Capacitor apps
# Exits immediately on any error, undefined variable, or pipe failure
set -euo pipefail

export LANG=en_US.UTF-8

echo "🚀 Xcode Cloud: Installing dependencies..."

# Pin Node.js version for stability
NODE_VERSION="20.18.1"

cd "$CI_WORKSPACE"

# Install nvm (Node Version Manager)
echo "📦 Installing nvm..."
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

# Load nvm into current shell
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Install and use pinned Node.js version
echo "📦 Installing Node.js $NODE_VERSION..."
nvm install "$NODE_VERSION"
nvm use "$NODE_VERSION"

# Verify Node.js
echo "✅ Node.js $(node --version)"
echo "✅ npm $(npm --version)"

# Install pnpm
echo "📦 Installing pnpm..."
npm install -g pnpm@latest

echo "✅ pnpm $(pnpm --version)"

# Install JavaScript dependencies (Capacitor needs these for CocoaPods)
echo "📦 Installing dependencies..."
pnpm install --frozen-lockfile

echo "✅ Dependencies installed!"

# Install CocoaPods
echo "📦 Installing CocoaPods..."
cd ios/App
pod install

echo "✅ Build complete!"

