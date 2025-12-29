#!/bin/sh

# Xcode Cloud build script
# This runs after Xcode Cloud clones your repository

set -e

echo "Installing CocoaPods..."
cd ios/App
pod install

echo "✅ CocoaPods installed successfully!"

