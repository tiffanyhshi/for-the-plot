#!/usr/bin/env python3
"""
Generate iOS app icons for "For The Plot" app
Creates all required icon sizes with purple target/bullseye design
"""

import os
from PIL import Image, ImageDraw
import math

# App icon configuration
ICON_COLOR = "#8B5CF6"  # Purple color matching the app theme
BACKGROUND_COLOR = "#FFFFFF"  # White background
OUTPUT_DIR = "ios/App/App/Assets.xcassets/AppIcon.appiconset/"

# Required icon sizes for iOS
ICON_SIZES = [
    ("AppIcon-20.png", 20),
    ("AppIcon-20@2x.png", 40),
    ("AppIcon-20@3x.png", 60),
    ("AppIcon-29.png", 29),
    ("AppIcon-29@2x.png", 58),
    ("AppIcon-29@3x.png", 87),
    ("AppIcon-40.png", 40),
    ("AppIcon-40@2x.png", 80),
    ("AppIcon-40@3x.png", 120),
    ("AppIcon-60@2x.png", 120),
    ("AppIcon-60@3x.png", 180),
    ("AppIcon-76.png", 76),
    ("AppIcon-76@2x.png", 152),
    ("AppIcon-83.5@2x.png", 167),
    ("AppIcon-1024.png", 1024),
]

def create_target_icon(size):
    """Create a target/bullseye icon with the specified size"""
    # Create image with transparent background initially
    img = Image.new('RGBA', (size, size), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    
    # Calculate center and maximum radius
    center = size // 2
    max_radius = center - 2  # Leave small margin
    
    # Draw the purple circular background
    draw.ellipse([2, 2, size-2, size-2], fill=ICON_COLOR)
    
    # Draw concentric circles for target effect
    num_rings = 4
    for i in range(num_rings):
        radius = max_radius * (num_rings - i) / num_rings
        
        # Alternate between purple and white
        if i % 2 == 0:
            color = "#FFFFFF"
        else:
            color = ICON_COLOR
            
        # Calculate circle bounds
        left = center - radius
        top = center - radius
        right = center + radius
        bottom = center + radius
        
        if radius > 0:
            draw.ellipse([left, top, right, bottom], fill=color)
    
    # Draw center dot
    center_radius = max_radius * 0.15
    center_left = center - center_radius
    center_top = center - center_radius
    center_right = center + center_radius
    center_bottom = center + center_radius
    
    draw.ellipse([center_left, center_top, center_right, center_bottom], fill=ICON_COLOR)
    
    # Convert to RGB (remove alpha channel) with white background
    final_img = Image.new('RGB', (size, size), BACKGROUND_COLOR)
    final_img.paste(img, (0, 0), img)
    
    return final_img

def generate_icons():
    """Generate all required app icon sizes"""
    # Create output directory if it doesn't exist
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    print("🎯 Generating iOS app icons for 'For The Plot'...")
    
    for filename, size in ICON_SIZES:
        print(f"Creating {filename} ({size}x{size})")
        
        # Create the icon
        icon = create_target_icon(size)
        
        # Save the icon
        output_path = os.path.join(OUTPUT_DIR, filename)
        icon.save(output_path, "PNG", quality=100)
        
        print(f"✅ Saved {output_path}")
    
    print(f"\n🎉 Generated {len(ICON_SIZES)} app icons successfully!")
    print(f"📁 Icons saved to: {OUTPUT_DIR}")
    
    # Also create a preview image
    preview_size = 512
    preview_icon = create_target_icon(preview_size)
    preview_path = "ios/App/preview-icon.png"
    preview_icon.save(preview_path, "PNG", quality=100)
    print(f"🖼️  Preview icon saved to: {preview_path}")

if __name__ == "__main__":
    try:
        generate_icons()
    except ImportError:
        print("❌ Error: PIL (Pillow) is required. Install it with:")
        print("   pip install Pillow")
    except Exception as e:
        print(f"❌ Error generating icons: {e}") 