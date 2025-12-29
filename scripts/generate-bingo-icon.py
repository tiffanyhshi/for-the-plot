#!/usr/bin/env python3
"""
Generate app icon for 2026 Bingo
Matches the bingo cell aesthetic with "2026" stamp
"""

from PIL import Image, ImageDraw, ImageFont
import os

# Colors from your design system
PAPER = "#F4F0E6"  # Background
INK = "#121313"    # Border/text
ORANGE = "#E54B01" # Stamp
SPARKLE_GOLD = "#F4B83F"   # Sparkle (was pink)
MAUVE = "#BC94AF"  # Background color

def create_app_icon(size=1024):
    """Create the main app icon"""
    # Create image with mauve background
    img = Image.new('RGB', (size, size), MAUVE)
    draw = ImageDraw.Draw(img)
    
    # Calculate proportions
    margin = size * 0.1
    
    # No border - just rounded corners for the background
    # (Border removed per user request)
    
    # Draw the "DONE" stamp circle (centered, slightly tilted)
    # BIGGER: increased from 0.45 to 0.55 of the image size
    stamp_size = int(size * 0.55)
    stamp_x = int(size * 0.225)  # Adjusted for new size
    stamp_y = int(size * 0.12)   # Adjusted for new size
    
    # Create a separate image for the stamp to rotate it
    stamp_img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    stamp_draw = ImageDraw.Draw(stamp_img)
    
    # Stamp shadow (slightly offset)
    shadow_offset = int(size * 0.012)
    stamp_draw.ellipse([
        stamp_x + shadow_offset, 
        stamp_y + shadow_offset, 
        stamp_x + stamp_size + shadow_offset, 
        stamp_y + stamp_size + shadow_offset
    ], fill=INK)
    
    # Stamp circle (orange background with border)
    stamp_draw.ellipse([stamp_x, stamp_y, stamp_x + stamp_size, stamp_y + stamp_size], 
                      fill=ORANGE, outline=INK, width=int(size * 0.015))
    
    # Try to load font
    try:
        # BIGGER fonts for the larger stamp
        font_size_stamp = int(size * 0.13)  # Bigger DONE text
        font_size_bingo = int(size * 0.085)  # Even smaller for 2026 BINGO (was 0.10), shorter height
        
        font_paths = [
            "/tmp/Inter-Black.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
            "/Library/Fonts/Arial Bold.ttf",
        ]
        
        stamp_font = None
        bingo_font = None
        
        for path in font_paths:
            if os.path.exists(path):
                try:
                    stamp_font = ImageFont.truetype(path, font_size_stamp)
                    bingo_font = ImageFont.truetype(path, font_size_bingo)
                    print(f"✅ Using font: {os.path.basename(path)}")
                    break
                except:
                    continue
        
        if not stamp_font:
            stamp_font = ImageFont.load_default()
            bingo_font = ImageFont.load_default()
            
    except:
        stamp_font = ImageFont.load_default()
        bingo_font = ImageFont.load_default()
    
    # Draw "DONE" text on stamp (MAXIMUM FAT - even more layers)
    text_done = "DONE"
    bbox = stamp_draw.textbbox((0, 0), text_done, font=stamp_font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    
    # Center text on stamp
    text_x = stamp_x + (stamp_size - text_width) // 2
    text_y = stamp_y + (stamp_size - text_height) // 2 - int(size * 0.01)
    
    # Draw "DONE" with MAXIMUM FATNESS - 8x8 grid = 64 layers!
    for x_offset in range(8):
        for y_offset in range(8):
            stamp_draw.text((text_x + x_offset, text_y + y_offset), text_done, fill=PAPER, font=stamp_font)
    
    # Draw sparkle next to stamp (top right)
    sparkle_size = int(size * 0.08)
    sparkle_x = stamp_x + stamp_size - int(sparkle_size * 0.3)
    sparkle_y = stamp_y - int(sparkle_size * 0.3)
    
    # Draw 4-point star sparkle
    center_x = sparkle_x + sparkle_size // 2
    center_y = sparkle_y + sparkle_size // 2
    points = [
        (center_x, sparkle_y),  # top
        (center_x + sparkle_size * 0.15, center_y - sparkle_size * 0.1),
        (sparkle_x + sparkle_size, center_y),  # right
        (center_x + sparkle_size * 0.1, center_y + sparkle_size * 0.15),
        (center_x, sparkle_y + sparkle_size),  # bottom
        (center_x - sparkle_size * 0.1, center_y + sparkle_size * 0.15),
        (sparkle_x, center_y),  # left
        (center_x - sparkle_size * 0.15, center_y - sparkle_size * 0.1),
    ]
    stamp_draw.polygon(points, fill=SPARKLE_GOLD)
    
    # Rotate the stamp image the other way (+8 degrees)
    stamp_img = stamp_img.rotate(8, resample=Image.BICUBIC, expand=False)
    
    # Composite the rotated stamp onto the main image
    img.paste(stamp_img, (0, 0), stamp_img)
    draw = ImageDraw.Draw(img)
    
    # Draw "2026 BINGO" text below the stamp (lighter weight, moved down)
    text_2026_bingo = "2026 BINGO"
    bbox_text = draw.textbbox((0, 0), text_2026_bingo, font=bingo_font)
    text_width = bbox_text[2] - bbox_text[0]
    
    text_x = (size - text_width) // 2
    text_y = int(size * 0.75)  # Moved down from 0.7 to 0.75
    
    # Draw "2026 BINGO" with less thickness (5x5 instead of 7x7)
    for x_offset in range(5):
        for y_offset in range(5):
            draw.text((text_x + x_offset, text_y + y_offset), text_2026_bingo, fill=INK, font=bingo_font)
    
    # Add a small sparkle in the corner
    corner_sparkle_size = int(size * 0.05)
    corner_x = int(size * 0.85)
    corner_y = int(size * 0.15)
    
    # Small 4-point star
    cx = corner_x + corner_sparkle_size // 2
    cy = corner_y + corner_sparkle_size // 2
    corner_points = [
        (cx, corner_y),
        (cx + corner_sparkle_size * 0.15, cy - corner_sparkle_size * 0.1),
        (corner_x + corner_sparkle_size, cy),
        (cx + corner_sparkle_size * 0.1, cy + corner_sparkle_size * 0.15),
        (cx, corner_y + corner_sparkle_size),
        (cx - corner_sparkle_size * 0.1, cy + corner_sparkle_size * 0.15),
        (corner_x, cy),
        (cx - corner_sparkle_size * 0.15, cy - corner_sparkle_size * 0.1),
    ]
    draw.polygon(corner_points, fill=SPARKLE_GOLD)
    
    return img

def generate_ios_icons():
    """Generate all required iOS icon sizes"""
    
    # iOS icon sizes (according to Apple Human Interface Guidelines)
    sizes = {
        # App Icon (required)
        'AppIcon-1024.png': 1024,  # App Store
        
        # iPhone sizes
        'AppIcon-180.png': 180,    # iPhone 60pt @3x
        'AppIcon-120.png': 120,    # iPhone 60pt @2x
        'AppIcon-87.png': 87,      # iPhone Settings 29pt @3x
        'AppIcon-80.png': 80,      # iPhone Spotlight 40pt @2x
        'AppIcon-58.png': 58,      # iPhone Settings 29pt @2x
        
        # iPad sizes
        'AppIcon-167.png': 167,    # iPad Pro 83.5pt @2x
        'AppIcon-152.png': 152,    # iPad 76pt @2x
        'AppIcon-76.png': 76,      # iPad 76pt @1x
        'AppIcon-40.png': 40,      # iPad Spotlight 40pt @1x
        'AppIcon-29.png': 29,      # iPad Settings 29pt @1x
        
        # Other
        'AppIcon-60.png': 60,      # Notification 20pt @3x
        'AppIcon-20.png': 20,      # Notification 20pt @1x
    }
    
    # Create output directory
    output_dir = 'ios-app-icons'
    os.makedirs(output_dir, exist_ok=True)
    
    print("🎨 Generating 2026 Bingo app icons...")
    
    # Generate base 1024px icon
    base_icon = create_app_icon(1024)
    
    # Generate all sizes
    for filename, size in sizes.items():
        if size == 1024:
            icon = base_icon
        else:
            # Resize from base icon
            icon = base_icon.resize((size, size), Image.Resampling.LANCZOS)
        
        filepath = os.path.join(output_dir, filename)
        icon.save(filepath, 'PNG')
        print(f"✅ Generated {filename} ({size}x{size})")
    
    print(f"\n🎉 Done! Icons saved to {output_dir}/")
    print(f"\n📱 Next steps:")
    print(f"1. Open Xcode: pnpm cap:open:ios")
    print(f"2. Click on 'App' in left sidebar → 'Assets.xcassets' → 'AppIcon'")
    print(f"3. Drag and drop the icons from {output_dir}/ to the appropriate slots")
    print(f"4. Make sure to use AppIcon-1024.png for the App Store slot")

if __name__ == "__main__":
    generate_ios_icons()

