#!/usr/bin/env python3
"""
Generate iOS splash screens for "For The Plot" app
Creates splash screens with gradient background and centered logo
"""

import os
from PIL import Image, ImageDraw, ImageFont
import math

# Splash screen configuration
PRIMARY_COLOR = "#8B5CF6"  # Purple
SECONDARY_COLOR = "#7C3AED"  # Darker purple
BACKGROUND_GRADIENT_START = "#F8FAFC"  # Light gray
BACKGROUND_GRADIENT_END = "#E2E8F0"  # Slightly darker gray
TEXT_COLOR = "#1E293B"  # Dark gray
OUTPUT_DIR = "ios/App/App/Assets.xcassets/Splash.imageset/"

# Splash screen sizes (iOS uses 2732x2732 for universal)
SPLASH_SIZES = [
    ("splash-2732x2732.png", 2732),      # 3x
    ("splash-2732x2732-1.png", 2732),    # 2x (same size, different file)
    ("splash-2732x2732-2.png", 2732),    # 1x (same size, different file)
]

def create_gradient_background(size):
    """Create a subtle gradient background"""
    img = Image.new('RGB', (size, size), BACKGROUND_GRADIENT_START)
    draw = ImageDraw.Draw(img)
    
    # Create vertical gradient
    for y in range(size):
        # Calculate gradient position (0.0 to 1.0)
        ratio = y / size
        
        # Interpolate between start and end colors
        start_rgb = tuple(int(BACKGROUND_GRADIENT_START[i:i+2], 16) for i in (1, 3, 5))
        end_rgb = tuple(int(BACKGROUND_GRADIENT_END[i:i+2], 16) for i in (1, 3, 5))
        
        current_rgb = tuple(int(start_rgb[i] + (end_rgb[i] - start_rgb[i]) * ratio) for i in range(3))
        color = f"#{current_rgb[0]:02x}{current_rgb[1]:02x}{current_rgb[2]:02x}"
        
        draw.line([(0, y), (size, y)], fill=color)
    
    return img

def create_target_logo(size, logo_size):
    """Create the target logo for splash screen"""
    img = Image.new('RGBA', (logo_size, logo_size), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    
    center = logo_size // 2
    max_radius = center - 4
    
    # Draw the purple circular background
    draw.ellipse([4, 4, logo_size-4, logo_size-4], fill=PRIMARY_COLOR)
    
    # Draw concentric circles for target effect
    num_rings = 4
    for i in range(num_rings):
        radius = max_radius * (num_rings - i) / num_rings
        
        # Alternate between white and purple
        if i % 2 == 0:
            color = "#FFFFFF"
        else:
            color = PRIMARY_COLOR
            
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
    
    draw.ellipse([center_left, center_top, center_right, center_bottom], fill=PRIMARY_COLOR)
    
    return img

def create_splash_screen(size):
    """Create a complete splash screen"""
    # Create gradient background
    img = create_gradient_background(size)
    
    # Create logo (about 1/6 of screen size)
    logo_size = size // 6
    logo = create_target_logo(size, logo_size)
    
    # Calculate logo position (centered)
    logo_x = (size - logo_size) // 2
    logo_y = (size - logo_size) // 2 - size // 20  # Slightly above center
    
    # Paste logo onto background
    img.paste(logo, (logo_x, logo_y), logo)
    
    # Add app name text below logo
    draw = ImageDraw.Draw(img)
    
    # Try to use a system font (this will vary by system)
    try:
        # Calculate font size based on screen size
        font_size = size // 40
        font = ImageFont.truetype("Arial", font_size)
    except:
        # Fallback to default font
        font = ImageFont.load_default()
    
    text = "For The Plot"
    
    # Get text bounding box
    text_bbox = draw.textbbox((0, 0), text, font=font)
    text_width = text_bbox[2] - text_bbox[0]
    text_height = text_bbox[3] - text_bbox[1]
    
    # Calculate text position (centered below logo)
    text_x = (size - text_width) // 2
    text_y = logo_y + logo_size + size // 30
    
    # Draw text
    draw.text((text_x, text_y), text, fill=TEXT_COLOR, font=font)
    
    return img

def generate_splash_screens():
    """Generate all required splash screen sizes"""
    # Create output directory if it doesn't exist
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    print("🌟 Generating iOS splash screens for 'For The Plot'...")
    
    for filename, size in SPLASH_SIZES:
        print(f"Creating {filename} ({size}x{size})")
        
        # Create the splash screen
        splash = create_splash_screen(size)
        
        # Save the splash screen
        output_path = os.path.join(OUTPUT_DIR, filename)
        splash.save(output_path, "PNG", quality=100)
        
        print(f"✅ Saved {output_path}")
    
    print(f"\n🎉 Generated {len(SPLASH_SIZES)} splash screens successfully!")
    print(f"📁 Splash screens saved to: {OUTPUT_DIR}")

if __name__ == "__main__":
    try:
        generate_splash_screens()
    except ImportError:
        print("❌ Error: PIL (Pillow) is required. Install it with:")
        print("   pip install Pillow")
    except Exception as e:
        print(f"❌ Error generating splash screens: {e}") 