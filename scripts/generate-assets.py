#!/usr/bin/env python3
"""
Generate all iOS assets for "For The Plot" app
Creates app icons and splash screens with consistent branding
"""

import subprocess
import sys
import os

def check_dependencies():
    """Check if required dependencies are installed"""
    try:
        from PIL import Image, ImageDraw, ImageFont
        return True
    except ImportError:
        print("❌ Error: PIL (Pillow) is required but not installed.")
        print("📦 Install it with: pip install Pillow")
        return False

def run_script(script_name):
    """Run a Python script and return success status"""
    try:
        script_path = os.path.join(os.path.dirname(__file__), script_name)
        result = subprocess.run([sys.executable, script_path], 
                              capture_output=True, text=True)
        
        if result.returncode == 0:
            print(result.stdout)
            return True
        else:
            print(f"❌ Error running {script_name}:")
            print(result.stderr)
            return False
    except Exception as e:
        print(f"❌ Failed to run {script_name}: {e}")
        return False

def main():
    """Generate all iOS assets"""
    print("🎯 Generating iOS assets for 'For The Plot'")
    print("=" * 50)
    
    # Check dependencies
    if not check_dependencies():
        return False
    
    success = True
    
    # Generate app icons
    print("\n1️⃣ Generating App Icons...")
    if not run_script("generate-app-icons.py"):
        success = False
    
    # Generate splash screens
    print("\n2️⃣ Generating Splash Screens...")
    if not run_script("generate-splash-screens.py"):
        success = False
    
    if success:
        print("\n🎉 All iOS assets generated successfully!")
        print("\n📱 Next steps:")
        print("   1. Open Xcode and clean build folder (⌘+Shift+K)")
        print("   2. Build and run your iOS app")
        print("   3. Check that new icons appear correctly")
        print("\n💡 Tip: You may need to delete the app from device/simulator")
        print("   and reinstall to see the new icon changes.")
    else:
        print("\n❌ Some assets failed to generate. Check errors above.")
        return False
    
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1) 