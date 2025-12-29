#!/bin/zsh
set -euo pipefail

export LANG="en_US.UTF-8"

echo "🚀 Xcode Cloud: post-clone starting…"

REPO_ROOT="${CI_PRIMARY_REPOSITORY_PATH:-$(pwd)}"
cd "$REPO_ROOT"

NODE_VERSION="20.18.1"
PNPM_VERSION="9.15.5"

echo "📍 Repo root: $REPO_ROOT"

# --- Install nvm ---
echo "📦 Installing nvm…"
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"

# --- Install Node ---
echo "📦 Installing Node $NODE_VERSION…"
nvm install "$NODE_VERSION"
nvm use "$NODE_VERSION"

echo "✅ node $(node -v)"
echo "✅ npm  $(npm -v)"

# --- Install pnpm (NO corepack) ---
echo "📦 Installing pnpm@$PNPM_VERSION…"
npm install -g "pnpm@$PNPM_VERSION"
export PATH="$(npm bin -g):$PATH"

echo "✅ pnpm $(pnpm -v)"

# --- Install JS deps ---
echo "📦 Installing JS dependencies…"
pnpm install --frozen-lockfile

# --- Build web + sync Capacitor ---
echo "🏗️ Building web app…"
pnpm build

echo "🔁 Syncing Capacitor iOS…"
npx cap sync ios

# --- CocoaPods ---
echo "📦 Installing CocoaPods…"
cd ios/App
pod install --repo-update

echo "🎉 post-clone complete."
