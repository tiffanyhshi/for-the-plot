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

# --- Install JS deps (skip Prisma postinstall for iOS build) ---
echo "📦 Installing JS dependencies…"
# Skip postinstall scripts to avoid Prisma binary download (not needed for iOS)
pnpm install --frozen-lockfile --ignore-scripts

# --- Generate Prisma Client (types only, no binaries) ---
echo "📦 Generating Prisma Client (types only)…"
# Generate client but don't download query engine (we don't need it for iOS build)
export PRISMA_GENERATE_SKIP_AUTOINSTALL=true
export PRISMA_CLI_BINARY_TARGETS=""
npx prisma generate || echo "⚠️  Prisma generate failed (OK for iOS build)"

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
