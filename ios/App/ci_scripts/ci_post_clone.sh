#!/bin/zsh
set -euo pipefail

export LANG=en_US.UTF-8

echo "🚀 Xcode Cloud: Installing dependencies..."

NODE_VERSION="20.18.1"

cd "${CI_PRIMARY_REPOSITORY_PATH:-.}"

echo "📦 Installing nvm..."
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  . "$NVM_DIR/nvm.sh"
else
  echo "❌ nvm.sh not found at $NVM_DIR/nvm.sh"
  exit 1
fi

echo "📦 Installing Node.js $NODE_VERSION..."
nvm install "$NODE_VERSION"
nvm use "$NODE_VERSION"

echo "✅ Node.js $(node --version)"
echo "✅ npm $(npm --version)"

echo "📦 Installing pnpm..."
corepack enable
corepack prepare pnpm@latest --activate

echo "✅ pnpm $(pnpm --version)"

echo "📦 Installing JS dependencies..."
pnpm install --frozen-lockfile

echo "✅ JS dependencies installed!"

echo "📦 Installing CocoaPods..."
cd ios/App
pod install --repo-update

echo "✅ Build complete!"
