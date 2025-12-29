#!/bin/zsh
# Xcode Cloud post-clone script (Capacitor / pnpm)
# Installs a pinned Node + pinned pnpm, then JS deps + CocoaPods.
set -euo pipefail

export LANG="en_US.UTF-8"

echo "🚀 Xcode Cloud: post-clone starting…"

# Xcode Cloud sets this; fall back to repo root if running locally.
REPO_ROOT="${CI_PRIMARY_REPOSITORY_PATH:-$(pwd)}"
cd "$REPO_ROOT"

# --- Pin versions for stability ---
NODE_VERSION="20.18.1"
PNPM_VERSION="9.15.5"

echo "📍 Repo root: $REPO_ROOT"
echo "🔒 Node version: $NODE_VERSION"
echo "🔒 pnpm version: $PNPM_VERSION"

# --- Install & load nvm ---
echo "📦 Installing nvm…"
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

export NVM_DIR="$HOME/.nvm"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  echo "❌ nvm.sh not found at $NVM_DIR/nvm.sh"
  exit 1
fi
. "$NVM_DIR/nvm.sh"

# --- Install & use Node ---
echo "📦 Installing Node.js $NODE_VERSION…"
nvm install "$NODE_VERSION"
nvm use "$NODE_VERSION"

echo "✅ node: $(node -v)"
echo "✅ npm : $(npm -v)"

# --- Install pnpm (NO corepack; avoids signature issues) ---
echo "📦 Installing pnpm@$PNPM_VERSION (global)…"
npm install -g "pnpm@$PNPM_VERSION"

# Ensure global bin is on PATH (extra safety in CI shells)
export PATH="$(npm bin -g):$PATH"

echo "✅ pnpm: $(pnpm -v)"

# --- Install JS dependencies ---
echo "📦 Installing JS dependencies (pnpm install)…"
pnpm install --frozen-lockfile

echo "✅ JS dependencies installed!"

# --- CocoaPods ---
IOS_APP_DIR="$REPO_ROOT/ios/App"
if [ ! -d "$IOS_APP_DIR" ]; then
  echo "❌ iOS App directory not found: $IOS_APP_DIR"
  echo "   If your Capacitor iOS path differs, update IOS_APP_DIR."
  exit 1
fi

echo "📦 Installing CocoaPods (pod install)…"
cd "$IOS_APP_DIR"

# Safer for CI: updates specs if needed.
pod install --repo-update

echo "✅ CocoaPods installed!"
echo "🎉 post-clone complete."
