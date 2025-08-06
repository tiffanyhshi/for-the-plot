# iOS Assets Generation

This project includes automated scripts to generate all required iOS app icons and splash screens with consistent branding.

## 🎯 Generated Assets

### App Icons

- **15 different sizes** for iPhone and iPad (20px to 1024px)
- **Purple target/bullseye design** matching the app theme
- **Automatically optimized** for all iOS device types

### Splash Screens

- **3 universal splash screens** (2732x2732px)
- **Gradient background** with centered logo
- **"For The Plot" branding** text

## 🚀 Quick Start

### Generate All Assets

```bash
pnpm assets:generate
```

### Generate Individual Asset Types

```bash
# App icons only
pnpm icons:generate

# Splash screens only
pnpm splash:generate
```

## 📋 Prerequisites

The scripts require **Python 3** and **Pillow (PIL)**:

```bash
pip3 install Pillow
```

## 📁 Generated Files

### App Icons (`ios/App/App/Assets.xcassets/AppIcon.appiconset/`)

- `AppIcon-20.png` (20x20)
- `AppIcon-20@2x.png` (40x40)
- `AppIcon-20@3x.png` (60x60)
- `AppIcon-29.png` (29x29)
- `AppIcon-29@2x.png` (58x58)
- `AppIcon-29@3x.png` (87x87)
- `AppIcon-40.png` (40x40)
- `AppIcon-40@2x.png` (80x80)
- `AppIcon-40@3x.png` (120x120)
- `AppIcon-60@2x.png` (120x120)
- `AppIcon-60@3x.png` (180x180)
- `AppIcon-76.png` (76x76)
- `AppIcon-76@2x.png` (152x152)
- `AppIcon-83.5@2x.png` (167x167)
- `AppIcon-1024.png` (1024x1024)

### Splash Screens (`ios/App/App/Assets.xcassets/Splash.imageset/`)

- `splash-2732x2732.png` (3x scale)
- `splash-2732x2732-1.png` (2x scale)
- `splash-2732x2732-2.png` (1x scale)

## 🔧 After Generation

1. **Open Xcode** and clean build folder (`⌘+Shift+K`)
2. **Build and run** your iOS app
3. **Check icons** appear correctly in simulator/device

> **💡 Tip**: You may need to delete the app from device/simulator and reinstall to see the new icon changes immediately.

## 🎨 Customization

To modify the icon design, edit these files:

- `scripts/generate-app-icons.py` - App icon design and colors
- `scripts/generate-splash-screens.py` - Splash screen design and layout

### Color Scheme

- **Primary Purple**: `#8B5CF6`
- **Background**: `#FFFFFF` (white)
- **Gradient**: `#F8FAFC` to `#E2E8F0`
- **Text**: `#1E293B`

## 🛠️ Script Files

- `scripts/generate-assets.py` - Main script that runs both generators
- `scripts/generate-app-icons.py` - App icon generator
- `scripts/generate-splash-screens.py` - Splash screen generator

All scripts are automatically configured with the correct paths and iOS requirements.
